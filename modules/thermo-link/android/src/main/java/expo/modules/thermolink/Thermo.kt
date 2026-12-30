package expo.modules.thermolink

import android.Manifest
import android.bluetooth.BluetoothAdapter
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.util.Log
import androidx.core.content.ContextCompat
import org.json.JSONArray
import org.json.JSONObject

/**
 * The one place that knows what the thermometer and the cook are doing. It lives as long as the
 * process, not as long as the screen. Everything runs on the main thread.
 */
class Thermo private constructor(private val context: Context) : ThermometerLink.Listener {
  val handler = Handler(Looper.getMainLooper())
  private val prefs = context.getSharedPreferences("thermo", Context.MODE_PRIVATE)
  private val link = ThermometerLink(context, handler, this)
  private val alarm = AlarmPlayer(context)
  private val notices = Notices(context)
  private var filter = GlitchFilter()

  var onState: (() -> Unit)? = null
  var cook: Cook? = null; private set
  var fahrenheit = prefs.getBoolean("fahrenheit", false); private set
  var early = prefs.getBoolean("early", true); private set

  private var device: Found? = null
  private var channel: Int? = null
  private var core: Double? = null
  private var outside: Double? = null
  private var readAt = 0L
  private var outsideAt = 0L
  private var probeState: ProbeState? = null
  private var probeBattery: Int? = null
  private var baseBattery: Int? = null

  private var visible = false
  private var demo: DemoThermometer? = null
  private var demoFrom = 0L
  private var savedAt = 0L
  private var warnedSilent = false
  private var warnedHot = false
  private var warnedBattery = false
  private var wake: PowerManager.WakeLock? = null

  init {
    prefs.getString("device", null)?.let { device = Found(it, prefs.getString("deviceName", "")!!, 0) }
    ContextCompat.registerReceiver(context, object : BroadcastReceiver() {
      override fun onReceive(c: Context, i: Intent) {
        when (i.getIntExtra(BluetoothAdapter.EXTRA_STATE, -1)) {
          BluetoothAdapter.STATE_ON -> if (permitted()) link.onBluetoothChanged(true)
          BluetoothAdapter.STATE_OFF -> link.onBluetoothChanged(false)
        }
      }
    }, IntentFilter(BluetoothAdapter.ACTION_STATE_CHANGED), ContextCompat.RECEIVER_EXPORTED)
  }

  /** Demo time runs faster than the clock on the wall. */
  private fun now(): Long {
    val real = System.currentTimeMillis()
    return if (demo == null) real else demoFrom + (real - demoFrom) * DemoThermometer.SPEED
  }

  fun permitted() = listOf(Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_CONNECT)
    .all { context.checkSelfPermission(it) == PackageManager.PERMISSION_GRANTED }

  // --- Connection --------------------------------------------------------------------------

  /** Reconnects to the known thermometer, or looks for one. Safe to call repeatedly. */
  fun connect() {
    if (demo != null || !permitted()) return
    val known = device
    if (known != null) link.hold(known) else if (link.status != LinkStatus.SEARCHING) link.search()
    changed()
  }

  fun pick(address: String) {
    val chosen = link.found[address] ?: return
    device = chosen
    prefs.edit().putString("device", chosen.address).putString("deviceName", chosen.name).apply()
    clearReadings()
    link.hold(chosen)
    changed()
  }

  fun forget() {
    if (cook != null) return
    device = null
    prefs.edit().remove("device").remove("deviceName").apply()
    clearReadings()
    link.release()
    connect()
  }

  fun setVisible(value: Boolean) {
    visible = value
    cook?.takeIf { it.phase == Phase.RINGING }?.let { if (value) notices.clearAlarm() else notices.alarm(it, fahrenheit) }
    handler.removeCallbacks(rest)
    if (value) { connect(); startTicking() } else handler.postDelayed(rest, 60_000)
  }

  /** Nobody is looking and nothing is cooking: let the thermometer sleep. */
  private val rest = Runnable { if (!visible && cook == null) { link.release(); if (demo != null) stopDemo() } }

  override fun onLinkChanged() = changed()

  override fun onLinkReady(variant: Variant) {
    link.write(variant.setUnit(fahrenheit))
    cook?.let { if (it.phase == Phase.COOKING) link.write(variant.setTarget(channel ?: 1, it.target, fahrenheit)) }
  }

  override fun onFrame(variant: Variant, bytes: ByteArray) {
    val frame = FrameParser.parse(variant, bytes) ?: return
    frame.baseBatteryPercent?.let { baseBattery = it }
    if (frame.alarmDismissed) silence()
    for (p in frame.probes) {
      // This app follows one probe: the first that reports, for as long as it keeps reporting.
      if (channel == null && p.state == ProbeState.CONNECTED) channel = p.channel
      if (p.channel != channel) continue
      p.state?.let { probeState = it }
      p.batteryPercent?.let { probeBattery = it }
      if (p.ambient != null) { outside = p.ambient; outsideAt = now() }
      // Broadcasting probes send the two temperatures in turn.
      if (p.core != null) reading(p.core, outside.takeIf { now() - outsideAt <= STALE_AFTER })
    }
    changed()
  }

  private fun reading(value: Double, ambient: Double?) {
    val at = now()
    if (!filter.accept(value, at)) return
    core = value
    outside = ambient
    readAt = at
    if (warnedSilent) { warnedSilent = false; notices.clearProblem() }
    if (value >= 100 && !warnedHot) {
      warnedHot = true
      notices.problem("The probe is too hot", "${notices.degrees(value, fahrenheit)}. Take it out.")
    } else if (value < 95) warnedHot = false
    val c = cook ?: return
    val event = c.add(value, ambient, at)
    if (event != null) Log.i("ThermoLink", "$event at $value, outside $ambient, target ${c.target}, rise ${c.rise}")
    when (event) {
      Event.TAKE_OUT -> ring(c)
      Event.REACHED -> { save(); notices.rested(c, fahrenheit) }
      Event.FELL_SHORT -> { save(); notices.fellShort(c, fahrenheit) }
      null -> {}
    }
    if (at - savedAt > 60_000) save()
  }

  private fun clearReadings() {
    channel = null; core = null; outside = null; readAt = 0; outsideAt = 0; probeState = null; probeBattery = null; baseBattery = null
    filter = GlitchFilter()
  }

  // --- Cooking -----------------------------------------------------------------------------

  fun startCook(meat: String, label: String, target: Double) {
    cook = Cook(meat, label, target, now()).also { it.early = early }
    warnedSilent = false; warnedBattery = false
    save()
    variant()?.let { link.write(it.setTarget(channel ?: 1, target, fahrenheit)) }
    beginService()
    changed()
  }

  fun changeTarget(label: String, target: Double) {
    val c = cook ?: return
    alarm.stop(); notices.clearAlarm()
    c.retarget(label, target, core)
    save()
    variant()?.let { link.write(it.setTarget(channel ?: 1, target, fahrenheit)) }
    changed()
  }

  private fun ring(c: Cook) {
    save()
    alarm.start()
    // On screen the app says it itself; a notification would only cover the message.
    if (!visible) notices.alarm(c, fahrenheit)
    handler.removeCallbacks(tireOut)
    handler.postDelayed(tireOut, 15 * 60_000)
    changed()
  }

  /** After a quarter of an hour the noise stops; the notification stays. */
  private val tireOut = Runnable { alarm.stop() }

  fun silence() {
    val c = cook ?: return
    if (c.phase != Phase.RINGING) return
    c.silence()
    Log.i("ThermoLink", "alarm stopped at $core, now ${c.phase}")
    handler.removeCallbacks(tireOut)
    alarm.stop(); notices.clearAlarm()
    link.write(variant()?.dismissAlarm())
    save()
    changed()
  }

  fun stopCook() {
    val c = cook ?: return
    Log.i("ThermoLink", "cook ended in ${c.phase} at $core")
    silence()
    alarm.stop(); notices.clearAlarm(); notices.clearProblem()
    link.write(variant()?.clearTarget(channel ?: 1))
    cook = null
    save()
    endService()
    if (!visible) { handler.removeCallbacks(rest); handler.postDelayed(rest, 5_000) }
    changed()
  }

  fun setUnit(f: Boolean) {
    fahrenheit = f
    prefs.edit().putBoolean("fahrenheit", f).apply()
    link.write(variant()?.setUnit(f))
    cook?.let { if (it.phase == Phase.COOKING) link.write(variant()?.setTarget(channel ?: 1, it.target, f)) }
    changed()
  }

  fun setEarly(on: Boolean) {
    early = on
    prefs.edit().putBoolean("early", on).apply()
    cook?.early = on
    changed()
  }

  private fun variant() = demo?.variant ?: Variant.fromName(device?.name)

  // --- Demo --------------------------------------------------------------------------------

  fun startDemo() {
    if (cook != null) return
    link.release()
    clearReadings()
    demoFrom = System.currentTimeMillis()
    demo = DemoThermometer()
    demoAt = now()
    handler.post(demoTick)
  }

  fun stopDemo() {
    if (demo == null) return
    stopCook()
    demo = null
    handler.removeCallbacks(demoTick)
    clearReadings()
    if (visible) connect()
    changed()
  }

  private var demoAt = 0L

  private val demoTick = object : Runnable {
    override fun run() {
      val d = demo ?: return
      // The meat goes in when a cook starts, and comes out when the alarm is stopped.
      val c = cook
      val at = now()
      if (c == null) d.reset()
      else d.pass((at - demoAt) / 1000.0, inOven = c.phase == Phase.COOKING || c.phase == Phase.RINGING)
      demoAt = at
      onFrame(d.variant, d.frame())
      handler.postDelayed(this, 250)
    }
  }

  // --- Staying alive -----------------------------------------------------------------------

  private var ticking = false

  private fun startTicking() { if (!ticking) { ticking = true; handler.postDelayed(tick, 1000) } }

  private val tick = object : Runnable {
    override fun run() {
      val c = cook
      if (c != null) {
        watch(c)
        notices.updateCook(c, core.takeIf { !stale() }, now(), fahrenheit)
      }
      changed()
      if (c != null || visible) handler.postDelayed(this, 1000) else ticking = false
    }
  }

  private fun stale() = readAt == 0L || now() - readAt > if (demo != null) 120_000 else STALE_AFTER

  private fun watch(c: Cook) {
    if (c.phase == Phase.DONE) return
    val quietFor = now() - maxOf(readAt, c.startedAt)
    if (quietFor > WARN_AFTER && !warnedSilent) {
      warnedSilent = true
      notices.problem("No reading for 2 minutes", "The alarm can't ring. Move your phone closer.")
    }
    val battery = probeBattery
    if (battery != null && battery <= 15 && !warnedBattery) {
      warnedBattery = true
      notices.problem("Probe battery is low", "$battery% left")
    }
  }

  private fun beginService() {
    startTicking()
    // Android only allows this kind of service with Bluetooth permission. Only the demo gets here without it.
    if (!permitted()) return
    if (wake == null) wake = context.getSystemService(PowerManager::class.java)
      .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "thermo:cook").apply { acquire(24 * 3_600_000L) }
    runCatching { ContextCompat.startForegroundService(context, Intent(context, CookService::class.java)) }
      .onFailure { Log.w("ThermoLink", "service refused", it) }
  }

  private fun endService() {
    wake?.let { if (it.isHeld) it.release() }
    wake = null
    context.stopService(Intent(context, CookService::class.java))
  }

  fun cookNotification() = notices.cook(cook, core.takeIf { !stale() }, now(), fahrenheit)

  private fun save() {
    savedAt = now()
    val c = cook
    if (c == null || demo != null) { prefs.edit().remove("cook").apply(); return }
    val o = JSONObject().put("meat", c.meat).put("label", c.label).put("target", c.target)
      .put("startedAt", c.startedAt).put("phase", c.phase.name)
      .put("history", JSONArray().apply { c.samples.forEach { put(it.at); put(it.core); put(it.outside ?: NO_OUTSIDE) } })
    prefs.edit().putString("cook", o.toString()).apply()
  }

  /** Picks an interrupted cook up again after Android killed the app. */
  fun restore(): Boolean {
    if (cook != null) return true
    val o = prefs.getString("cook", null)?.let { runCatching { JSONObject(it) }.getOrNull() } ?: return false
    if (System.currentTimeMillis() - o.getLong("startedAt") > 24 * 3_600_000L) { prefs.edit().remove("cook").apply(); return false }
    val a = o.optJSONArray("history") ?: JSONArray()
    val samples = (0 until a.length() / 3).map { i -> Sample(a.getLong(i * 3), a.getDouble(i * 3 + 1), a.getDouble(i * 3 + 2).takeIf { it != NO_OUTSIDE }) }.toMutableList()
    // An alarm that was cut off mid-ring goes off again.
    val phase = Phase.valueOf(o.getString("phase")).let { if (it == Phase.RINGING) Phase.COOKING else it }
    cook = Cook(o.getString("meat"), o.getString("label"), o.getDouble("target"), o.getLong("startedAt"), samples, phase).also { it.early = early }
    beginService()
    connect()
    return true
  }

  // --- For the screen ----------------------------------------------------------------------

  private fun changed() { onState?.invoke() }

  fun state(): Map<String, Any?> = mapOf(
    "link" to when {
      demo != null -> "connected"
      !permitted() -> "needsPermission"
      else -> link.status.name.lowercase()
    },
    "demo" to (demo != null),
    "device" to if (demo != null) "Demo" else device?.name,
    "found" to link.found.values.map { mapOf("address" to it.address, "name" to it.name, "rssi" to it.rssi) },
    "fahrenheit" to fahrenheit,
    "early" to early,
    "core" to core,
    "outside" to outside,
    "stale" to stale(),
    "quietFor" to if (readAt == 0L) null else (now() - readAt).toDouble(),
    "probe" to probeState?.name?.lowercase(),
    "probeBattery" to probeBattery,
    "baseBattery" to baseBattery,
    "cook" to cook?.let { c ->
      mapOf(
        "meat" to c.meat,
        "label" to c.label,
        "target" to c.target,
        "phase" to c.phase.name.lowercase(),
        "elapsed" to ((c.reachedAt ?: now()) - c.startedAt).toDouble(),
        "eta" to when (c.eta) { Eta.Measuring -> "measuring"; Eta.Steady -> "steady"; Eta.Reached -> "reached"; is Eta.Ready -> "ready" },
        "remaining" to (c.eta as? Eta.Ready)?.let { (it.at - now()).coerceAtLeast(0).toDouble() },
        "soonest" to (c.eta as? Eta.Ready)?.let { (it.from - now()).coerceAtLeast(0).toDouble() },
        "latest" to (c.eta as? Eta.Ready)?.let { (it.to - now()).coerceAtLeast(0).toDouble() },
        "takeOutAt" to c.expectedTakeOutAt,
        "rise" to c.rise?.likely,
        "fellShortAt" to c.fellShortAt,
        "curve" to curve(c),
      )
    },
  )

  /** The history as [minutes, degrees, …], thinned to what a phone screen can show. */
  private fun curve(c: Cook): List<Double> {
    val step = maxOf(1, c.samples.size / 90)
    return c.samples.filterIndexed { i, _ -> i % step == 0 || i == c.samples.lastIndex }
      .flatMap { listOf((it.at - c.startedAt) / 60_000.0, it.core) }
  }

  companion object {
    private const val NO_OUTSIDE = -999.0
    private const val STALE_AFTER = 20_000L
    private const val WARN_AFTER = 120_000L
    @Volatile private var instance: Thermo? = null
    fun get(context: Context): Thermo = instance ?: synchronized(this) { instance ?: Thermo(context.applicationContext).also { instance = it } }
  }
}
