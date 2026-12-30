package expo.modules.thermolink

import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothGatt
import android.bluetooth.BluetoothGattCallback
import android.bluetooth.BluetoothGattCharacteristic
import android.bluetooth.BluetoothGattDescriptor
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothProfile
import android.bluetooth.BluetoothStatusCodes
import android.bluetooth.le.BluetoothLeScanner
import android.bluetooth.le.ScanCallback
import android.bluetooth.le.ScanFilter
import android.bluetooth.le.ScanResult
import android.bluetooth.le.ScanSettings
import android.content.Context
import android.os.Build
import android.os.Handler
import android.os.ParcelUuid
import android.os.SystemClock
import android.util.Log
import java.util.UUID

enum class LinkStatus { IDLE, BLUETOOTH_OFF, SEARCHING, CONNECTING, CONNECTED, RECONNECTING }

data class Found(val address: String, val name: String, val rssi: Int)

/**
 * Finds the thermometer and keeps the connection up until told to stop. All methods and callbacks
 * run on [handler]'s thread. Callers must hold the Bluetooth permissions.
 */
@SuppressLint("MissingPermission")
class ThermometerLink(private val context: Context, private val handler: Handler, private val listener: Listener) {
  interface Listener {
    fun onLinkChanged()
    fun onLinkReady(variant: Variant)
    fun onFrame(variant: Variant, bytes: ByteArray)
  }

  var status = LinkStatus.IDLE; private set
  val found = LinkedHashMap<String, Found>()

  private val adapter: BluetoothAdapter? get() = context.getSystemService(BluetoothManager::class.java)?.adapter
  private var wanted: Found? = null
  private var everConnected = false
  private var attempt = 0
  private var gatt: BluetoothGatt? = null
  private var lastFrameAt = 0L
  private val writes = ArrayDeque<ByteArray>()
  private var writing = false

  // --- Searching ---------------------------------------------------------------------------

  private var scan: ScanCallback? = null
  private var legacyScan = false

  /** Looks for any known thermometer. Results land in [found]. */
  fun search() {
    release()
    found.clear()
    if (!bluetoothOn()) return
    set(LinkStatus.SEARCHING)
    startScan(null)
    handler.postDelayed(rotateScan, SCAN_ROUND)
  }

  // Some phones miss devices in one scan mode, so alternate between the two.
  private val rotateScan = object : Runnable {
    override fun run() {
      if (status != LinkStatus.SEARCHING) return
      stopScan()
      legacyScan = !legacyScan
      if (!bluetoothOn()) return
      startScan(null)
      handler.postDelayed(this, SCAN_ROUND)
    }
  }

  private fun startScan(address: String?) {
    val scanner = adapter?.bluetoothLeScanner ?: return
    val settings = ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).setLegacy(legacyScan)
    if (!legacyScan) settings.setPhy(ScanSettings.PHY_LE_ALL_SUPPORTED)
    val callback = object : ScanCallback() {
      override fun onScanResult(type: Int, result: ScanResult) { handler.post { if (scan === this) onSeen(result) } }
      override fun onScanFailed(error: Int) { Log.w(TAG, "scan failed: $error") }
    }
    // A filter is required for scans to deliver results while the screen is off.
    begin(scanner, address?.let { ScanFilter.Builder().setDeviceAddress(it).build() }, settings.build(), callback)
  }

  private fun begin(scanner: BluetoothLeScanner, filter: ScanFilter?, settings: ScanSettings, callback: ScanCallback) {
    scan = callback
    runCatching { scanner.startScan(filter?.let(::listOf), settings, callback) }.onFailure { Log.w(TAG, "scan refused", it) }
  }

  private fun stopScan() {
    scan?.let { callback -> runCatching { adapter?.bluetoothLeScanner?.stopScan(callback) } }
    scan = null
  }

  private fun onSeen(result: ScanResult) {
    if (status == LinkStatus.SEARCHING) {
      val name = broadcast(result)?.let { Variant.probeName(it) } ?: result.scanRecord?.deviceName ?: result.device.name
      val variant = Variant.fromName(name) ?: return
      found[result.device.address] = Found(result.device.address, variant.name, result.rssi)
      listener.onLinkChanged()
    } else if (result.device.address == wanted?.address) {
      stopScan()
      open(result.device, auto = false)
    }
  }

  // --- Listening to a probe that only broadcasts ---------------------------------------------

  private fun broadcast(result: ScanResult): ByteArray? =
    result.scanRecord?.takeIf { it.serviceUuids?.contains(PROBE) == true }?.getManufacturerSpecificData(PROBE_MAKER)

  private fun listen(device: Found, variant: Variant) {
    stopScan()
    handler.removeCallbacks(listenAgain)
    val scanner = adapter?.bluetoothLeScanner ?: return
    begin(scanner, ScanFilter.Builder().setServiceUuid(PROBE).build(),
      ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build(), object : ScanCallback() {
        override fun onScanFailed(error: Int) { Log.w(TAG, "listening failed: $error") }
        override fun onScanResult(type: Int, result: ScanResult) {
          handler.post {
            if (scan !== this || result.device.address != device.address) return@post
            val bytes = broadcast(result) ?: return@post
            lastFrameAt = SystemClock.elapsedRealtime()
            everConnected = true
            set(LinkStatus.CONNECTED)
            Log.d(TAG, "frame " + bytes.joinToString(" ") { "%02X".format(it) })
            listener.onFrame(variant, bytes)
          }
        }
      })
    listenedAt = SystemClock.elapsedRealtime()
    handler.postDelayed(listenAgain, WATCH_EVERY)
  }

  private var listenedAt = 0L

  /** Starts over after a silence, and every few minutes because Android slows down long scans. */
  private val listenAgain = object : Runnable {
    override fun run() {
      val now = SystemClock.elapsedRealtime()
      val silent = now - lastFrameAt > SILENCE_LIMIT
      if (silent && status == LinkStatus.CONNECTED) set(LinkStatus.RECONNECTING)
      if (now - listenedAt > if (silent) SILENCE_LIMIT else LISTEN_ROUND) connect()
      else handler.postDelayed(this, WATCH_EVERY)
    }
  }

  // --- Connecting --------------------------------------------------------------------------

  /** Connects to this thermometer and reconnects whenever the link drops, until [release]. */
  fun hold(device: Found) {
    if (wanted?.address == device.address && status != LinkStatus.IDLE && status != LinkStatus.BLUETOOTH_OFF) return
    release()
    wanted = device
    everConnected = false
    attempt = 0
    connect()
  }

  fun release() {
    handler.removeCallbacks(rotateScan)
    handler.removeCallbacks(listenAgain)
    handler.removeCallbacks(retry)
    handler.removeCallbacks(watchdog)
    stopScan()
    closeGatt()
    wanted = null
    set(LinkStatus.IDLE)
  }

  fun onBluetoothChanged(on: Boolean) {
    if (!on) {
      handler.removeCallbacks(retry)
      handler.removeCallbacks(listenAgain)
      stopScan()
      closeGatt()
      if (status != LinkStatus.IDLE) set(LinkStatus.BLUETOOTH_OFF)
    } else if (status == LinkStatus.BLUETOOTH_OFF) {
      if (wanted != null) { attempt = 0; connect() } else search()
    }
  }

  private val retry = Runnable { connect() }

  private fun connect() {
    val device = wanted ?: return
    if (!bluetoothOn()) return
    val variant = Variant.fromName(device.name)
    if (variant?.dialect == Dialect.BROADCAST) {
      if (status != LinkStatus.CONNECTED) set(if (everConnected) LinkStatus.RECONNECTING else LinkStatus.CONNECTING)
      return listen(device, variant)
    }
    set(if (everConnected) LinkStatus.RECONNECTING else LinkStatus.CONNECTING)
    attempt++
    handler.removeCallbacks(retry)
    when (attempt % 3) {
      // Straight to the known address: fastest when it is in range.
      1 -> open(adapter!!.getRemoteDevice(device.address), auto = false)
      // Look for it first: recovers when the phone has forgotten the device.
      2 -> { startScan(device.address); handler.postDelayed({ if (scan != null) { stopScan(); retrySoon() } }, SCAN_ROUND) }
      // Let the Bluetooth chip wait for it to come back into range.
      else -> { open(adapter!!.getRemoteDevice(device.address), auto = true); handler.removeCallbacks(retry); handler.postDelayed(retry, AUTO_WAIT) }
    }
  }

  private fun retrySoon() {
    if (wanted == null) return
    set(if (everConnected) LinkStatus.RECONNECTING else LinkStatus.CONNECTING)
    handler.removeCallbacks(retry)
    handler.postDelayed(retry, 1_000)
  }

  private fun open(device: BluetoothDevice, auto: Boolean) {
    closeGatt()
    gatt = device.connectGatt(context, auto, Callback(), BluetoothDevice.TRANSPORT_LE, BluetoothDevice.PHY_LE_1M_MASK, handler)
    if (gatt == null) retrySoon()
    else if (!auto) handler.postDelayed(retry, DIRECT_WAIT)
  }

  private fun closeGatt() {
    writes.clear()
    writing = false
    gatt?.let { runCatching { it.disconnect() }; runCatching { it.close() } }
    gatt = null
  }

  private inner class Callback : BluetoothGattCallback() {
    override fun onConnectionStateChange(g: BluetoothGatt, code: Int, state: Int) {
      if (g !== gatt) return
      if (state == BluetoothProfile.STATE_CONNECTED && code == BluetoothGatt.GATT_SUCCESS) {
        handler.removeCallbacks(retry)
        handler.postDelayed(retry, SETUP_WAIT) // in case setup stalls halfway
        if (!g.requestMtu(64)) g.discoverServices()
      } else {
        Log.i(TAG, "link lost: $code")
        handler.removeCallbacks(watchdog)
        closeGatt()
        retrySoon()
      }
    }

    override fun onMtuChanged(g: BluetoothGatt, mtu: Int, code: Int) { if (g === gatt) g.discoverServices() }

    @Suppress("DEPRECATION")
    override fun onServicesDiscovered(g: BluetoothGatt, code: Int) {
      if (g !== gatt) return
      val notify = g.getService(SERVICE)?.getCharacteristic(NOTIFY)
      val cccd = notify?.getDescriptor(CCCD)
      if (notify == null || cccd == null) { closeGatt(); retrySoon(); return }
      g.setCharacteristicNotification(notify, true)
      if (Build.VERSION.SDK_INT >= 33) g.writeDescriptor(cccd, BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE)
      else { cccd.value = BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE; g.writeDescriptor(cccd) }
    }

    override fun onDescriptorWrite(g: BluetoothGatt, d: BluetoothGattDescriptor, code: Int) {
      if (g !== gatt) return
      if (code != BluetoothGatt.GATT_SUCCESS) { closeGatt(); retrySoon(); return }
      val variant = Variant.fromName(wanted?.name) ?: return
      handler.removeCallbacks(retry)
      attempt = 0
      everConnected = true
      lastFrameAt = SystemClock.elapsedRealtime()
      handler.removeCallbacks(watchdog)
      handler.postDelayed(watchdog, WATCH_EVERY)
      set(LinkStatus.CONNECTED)
      write(variant.hello())
      listener.onLinkReady(variant)
    }

    @Deprecated("Called on Android 12")
    @Suppress("DEPRECATION")
    override fun onCharacteristicChanged(g: BluetoothGatt, c: BluetoothGattCharacteristic) {
      if (Build.VERSION.SDK_INT < 33) frame(g, c.value ?: return)
    }

    override fun onCharacteristicChanged(g: BluetoothGatt, c: BluetoothGattCharacteristic, value: ByteArray) = frame(g, value)

    override fun onCharacteristicWrite(g: BluetoothGatt, c: BluetoothGattCharacteristic, code: Int) {
      if (g !== gatt) return
      // The vendor app leaves gaps between commands, so do the same.
      handler.postDelayed({ if (g === gatt) { writing = false; pump() } }, 200)
    }

    private fun frame(g: BluetoothGatt, value: ByteArray) {
      if (g !== gatt) return
      lastFrameAt = SystemClock.elapsedRealtime()
      Log.d(TAG, "frame " + value.joinToString(" ") { "%02X".format(it) })
      listener.onFrame(Variant.fromName(wanted?.name) ?: return, value)
    }
  }

  /** A link that claims to be up but has gone silent is rebuilt. */
  private val watchdog = object : Runnable {
    override fun run() {
      if (status != LinkStatus.CONNECTED) return
      if (SystemClock.elapsedRealtime() - lastFrameAt > SILENCE_LIMIT) {
        Log.i(TAG, "link silent, reconnecting")
        closeGatt()
        retrySoon()
      } else handler.postDelayed(this, WATCH_EVERY)
    }
  }

  // --- Writing -----------------------------------------------------------------------------

  fun write(command: ByteArray?) {
    if (command == null || status != LinkStatus.CONNECTED) return
    writes.addLast(command)
    pump()
  }

  @Suppress("DEPRECATION")
  private fun pump() {
    if (writing) return
    val g = gatt ?: return
    val c = g.getService(SERVICE)?.getCharacteristic(WRITE) ?: return
    val bytes = writes.removeFirstOrNull() ?: return
    val type = if (c.properties and BluetoothGattCharacteristic.PROPERTY_WRITE != 0) BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT
      else BluetoothGattCharacteristic.WRITE_TYPE_NO_RESPONSE
    writing = if (Build.VERSION.SDK_INT >= 33) g.writeCharacteristic(c, bytes, type) == BluetoothStatusCodes.SUCCESS
      else { c.writeType = type; c.value = bytes; g.writeCharacteristic(c) }
    if (!writing) { writes.addFirst(bytes); handler.postDelayed({ if (g === gatt) pump() }, 300) }
  }

  private fun bluetoothOn(): Boolean {
    if (adapter?.isEnabled == true) return true
    set(LinkStatus.BLUETOOTH_OFF)
    return false
  }

  private fun set(next: LinkStatus) {
    if (status == next) return
    status = next
    listener.onLinkChanged()
  }

  private companion object {
    const val TAG = "ThermoLink"
    val SERVICE: UUID = UUID.fromString("0000ff00-0000-1000-8000-00805f9b34fb")
    val NOTIFY: UUID = UUID.fromString("0000ff01-0000-1000-8000-00805f9b34fb")
    val WRITE: UUID = UUID.fromString("0000ff02-0000-1000-8000-00805f9b34fb")
    val CCCD: UUID = UUID.fromString("00002902-0000-1000-8000-00805f9b34fb")
    val PROBE: ParcelUuid = ParcelUuid.fromString("b7ff26b2-e7bd-11e6-bf01-fe55135034f3")
    const val PROBE_MAKER = 0x000F
    const val LISTEN_ROUND = 5 * 60_000L
    const val SCAN_ROUND = 8_000L
    const val DIRECT_WAIT = 12_000L
    const val AUTO_WAIT = 60_000L
    const val SETUP_WAIT = 10_000L
    const val WATCH_EVERY = 5_000L
    const val SILENCE_LIMIT = 30_000L
  }
}
