package expo.modules.thermolink

import kotlin.math.abs

/** The wire formats. See docs/protocol.md. No Android types here, so they can be unit tested. */

/** A and B are FM thermometers, which connect. A BROADCAST probe only advertises its readings. */
enum class Dialect { A, B, BROADCAST }

class Variant private constructor(val name: String, val dialect: Dialect) {
  val newProbe = name.contains("+")
  private val takesTargets = dialect == Dialect.B || (dialect == Dialect.A && name.length >= 6)
  private val littleEndianTarget = name.contains("B") || newProbe

  fun hello() = bytes(0x03, 0x01)

  fun setUnit(fahrenheit: Boolean): ByteArray? {
    val u = if (fahrenheit) 1 else 0
    return when {
      dialect == Dialect.B -> withSum(0x55, 0x31, 0x00, 0x20, u)
      dialect == Dialect.BROADCAST || name == "FM210" -> null
      else -> bytes(0x01, 0x01, u)
    }
  }

  fun setTarget(channel: Int, celsius: Double, fahrenheit: Boolean): ByteArray? {
    if (!takesTargets) return null
    // Only the little-endian variants store the target in the unit they display.
    val degrees = if (fahrenheit && dialect == Dialect.A && littleEndianTarget) celsius * 1.8 + 32 else celsius
    val tenths = Math.round(degrees).toInt() * 10
    val hi = tenths shr 8 and 0xFF
    val lo = tenths and 0xFF
    return when {
      dialect == Dialect.B -> withSum(0x55, 0x31, 0x00, 0x11, channel, hi, lo)
      name.contains("FM2209+") -> bytes(0x01, 0x08, channel, FOOD_CUSTOM, hi, lo)
      littleEndianTarget -> bytes(0x01, 0x03, channel, lo, hi)
      else -> bytes(0x01, 0x03, channel, hi, lo)
    }
  }

  fun clearTarget(channel: Int): ByteArray? = when {
    !takesTargets -> null
    dialect == Dialect.B -> withSum(0x55, 0x31, 0x01, 0x11, channel)
    else -> bytes(0x02, 0x03, channel)
  }

  fun dismissAlarm(): ByteArray? = if (dialect == Dialect.A && takesTargets) bytes(0x02, 0x04) else null

  companion object {
    private const val FOOD_CUSTOM = 1

    fun fromName(advertised: String?): Variant? {
      val name = advertised?.replace("_coded", "")?.trim() ?: return null
      return when {
        name.startsWith("FM2") || (name.startsWith("FM3") && name.contains("+")) -> Variant(name, Dialect.A)
        name.startsWith("FM3") || name.startsWith("FM100") -> Variant(name, Dialect.B)
        name.startsWith(PROBE) -> Variant(name, Dialect.BROADCAST)
        else -> null
      }
    }

    private const val PROBE = "Probe "

    /** The name of a broadcasting probe, with the number printed on it. Only every other advertisement carries it. */
    fun probeName(b: ByteArray): String? =
      if (b.size != 6 || b[0].toInt() != 2) null
      else PROBE + b.drop(3).fold(0) { id, byte -> (id shl 8) or (byte.toInt() and 0xFF) }

    private fun bytes(vararg v: Int) = ByteArray(v.size) { v[it].toByte() }
    private fun withSum(vararg v: Int) = bytes(*v, v.sum() and 0xFF)
  }
}

enum class ProbeState { NONE, CONNECTED, UNREACHABLE }

/** What one notification told us. A null field means the frame did not say. */
data class ProbeUpdate(
  val channel: Int,
  val state: ProbeState? = null,
  val core: Double? = null,
  val ambient: Double? = null,
  val batteryPercent: Int? = null,
  val charging: Boolean? = null,
  /** Minutes until the thermometer switches itself off. */
  val offIn: Int? = null,
)

data class Frame(
  val probes: List<ProbeUpdate> = emptyList(),
  val baseBatteryPercent: Int? = null,
  val alarmDismissed: Boolean = false,
  val fahrenheit: Boolean? = null,
)

/** Holds the battery level still while the reading jitters by a few percent. */
class SteadyLevel {
  private var shown: Int? = null
  private var other: Int? = null
  private var times = 0

  fun add(value: Int): Int {
    val now = shown
    times = if (value == other) times + 1 else 1
    other = value
    if (now == null || abs(value - now) > 3 || times >= 5) shown = value
    return shown!!
  }
}

object FrameParser {
  /** Returns null for anything that is not a complete, known frame. */
  fun parse(variant: Variant, b: ByteArray): Frame? =
    when (variant.dialect) { Dialect.A -> parseA(variant, b); Dialect.B -> parseB(b); Dialect.BROADCAST -> parseBroadcast(b) }

  /** Inside and outside take turns, in hundredths of a degree, big-endian. */
  private fun parseBroadcast(b: ByteArray): Frame? {
    if (b.size != 6) return null
    fun degrees(at: Int) = plausible(((b.u8(at) shl 8) or b.u8(at + 1)).toShort() / 100.0, 600.0)
    return when (b.u8(0)) {
      1 -> Frame(listOf(ProbeUpdate(1, ProbeState.CONNECTED, core = degrees(3),
        // The first reading after switching on can say 0.
        batteryPercent = b.u8(2).takeIf { it in 1..100 }, charging = b.u8(1) == 1, offIn = b.u8(5))))
      2 -> Frame(listOf(ProbeUpdate(1, ProbeState.CONNECTED, ambient = degrees(1))))
      else -> null
    }
  }

  private fun parseB(b: ByteArray): Frame? {
    if (b.size < 4 || b.u8(0) != 0xAA) return null
    return when (b.u8(2)) {
      0 -> Frame(baseBatteryPercent = b.u8(3).coerceAtMost(100))
      1 -> {
        if (b.size < 6) return null
        val tenths = ((b.u8(4) shl 8) or b.u8(5)).toShort()
        Frame(listOf(ProbeUpdate(b.u8(3), ProbeState.CONNECTED, plausible(tenths / 10.0))))
      }
      else -> null
    }
  }

  private fun parseA(v: Variant, b: ByteArray): Frame? {
    if (b.size < 3 || b.u8(0) != 0) return null
    val type = b.u8(1)
    return when {
      type == 0 && (b.size == 9 || b.size == 17) -> {
        if (b.u16(4) == 0) return null
        val extra = if (b.size == 17) listOf(9, 11, 13, 15) else emptyList()
        Frame(listOf(ProbeUpdate(
          channel = b.u8(2),
          state = ProbeState.CONNECTED,
          core = core(v, b, 4, extra),
          ambient = plausible(b.s16(6) / 10.0, 600.0),
          batteryPercent = battery(b.u8(3), percent = v.newProbe),
        )))
      }
      type == 1 && b.size == 8 ->
        Frame((1..4).map { ProbeUpdate(it, state(b.u8(3 + it))) }, baseBattery(b.u16(2)))
      type == 4 && b.size == 6 && (2..5).all { b.u8(it) == 0 } -> Frame(alarmDismissed = true)
      type == 5 && (b.size == 41 || b.size == 73) -> {
        val step = if (b.size == 73) 17 else 9
        val extra = if (b.size == 73) listOf(9, 11, 13, 15) else emptyList()
        Frame(blocks(b, step) { at -> core(v, b, at + 2, extra.map { at + it }) to battery(b.u8(at + 1), percent = false) },
          baseBattery(b.u16(2)), fahrenheit = b.u8(4) == 1)
      }
      type == 7 && b.size == 45 ->
        Frame(blocks(b, 10) { at -> core(v, b, at + 2, emptyList()) to battery(b.u8(at + 1), percent = v.newProbe) },
          baseBattery(b.u16(2)), fahrenheit = b.u8(4) == 1)
      type == 9 && b.size == 3 -> Frame(fahrenheit = b.u8(2) != 0)
      else -> null
    }
  }

  private fun blocks(b: ByteArray, step: Int, read: (Int) -> Pair<Double?, Int>): List<ProbeUpdate> =
    (0..3).map { i ->
      val at = 5 + i * step
      val state = state(b.u8(at))
      if (state != ProbeState.CONNECTED) return@map ProbeUpdate(i + 1, state)
      val (core, battery) = read(at)
      ProbeUpdate(i + 1, state, core, plausible(b.s16(at + 4) / 10.0, 600.0), battery)
    }

  /** The coldest sensor is the closest to the centre of the meat. */
  private fun core(v: Variant, b: ByteArray, at: Int, extra: List<Int>): Double? {
    val main = if (v.newProbe) b.s16(at) / 10.0 else b.u16(at) * 0.0625 - 50.0625
    val others = extra.filter { b.u16(it) != 0 }.mapNotNull { plausible(b.s16(it) / 10.0) }
    return (listOfNotNull(plausible(main)) + others).minOrNull()
  }

  private fun plausible(t: Double, max: Double = 300.0) = t.takeIf { it in -40.0..max }

  private fun state(v: Int) = when (v) { 1 -> ProbeState.CONNECTED; 2 -> ProbeState.UNREACHABLE; else -> ProbeState.NONE }

  private fun battery(raw: Int, percent: Boolean): Int {
    if (percent) return raw.coerceAtMost(100)
    val volts = raw * 0.03125
    return when { volts >= 2.0 -> 100; volts >= 1.7 -> 50; volts >= 1.5 -> 25; else -> 10 }
  }

  private fun baseBattery(mv: Int) = when { mv >= 3870 -> 100; mv >= 3700 -> 75; mv >= 3600 -> 50; else -> 10 }

  private fun ByteArray.u8(i: Int) = this[i].toInt() and 0xFF
  private fun ByteArray.u16(i: Int) = u8(i) or (u8(i + 1) shl 8)
  private fun ByteArray.s16(i: Int) = u16(i).toShort().toInt()
}
