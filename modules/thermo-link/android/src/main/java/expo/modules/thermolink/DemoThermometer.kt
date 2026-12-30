package expo.modules.thermolink

import kotlin.math.exp
import kotlin.math.roundToInt
import kotlin.math.sin

/** A pretend thermometer in a pretend roast. It produces real frames, so everything after the radio is exercised. */
class DemoThermometer {
  val variant = Variant.fromName("FM2201+")!!
  private val shells = DoubleArray(16) { 6.0 }
  private var air = 178.0
  private var seconds = 0.0

  /** Cooks a 7 cm thick cylinder of beef for a while, in the oven or resting on the counter. */
  fun pass(time: Double, inOven: Boolean) {
    val n = shells.size
    val dx = 0.035 / n
    repeat((time / 5).roundToInt().coerceAtLeast(1)) {
      seconds += 5
      air += ((if (inOven) 178.0 else 22.0) - air) * 5 / 90
      val s = shells[n - 1]
      val steam = 0.0138 * 0.25 * (610.78 * exp(17.27 * s / (s + 237.3)) - 9000)
      var inner = 0.0
      for (j in 0 until n) {
        val flow = if (j < n - 1) 0.45 * (shells[j + 1] - shells[j]) / dx * (j + 1) else (if (inOven) 20 else 9) * (air - s - steam) * n
        shells[j] += (flow - inner) / ((j + 0.5) * dx) * 5 * 1.4e-7 / 0.45
        inner = flow
      }
    }
  }

  fun reset() { shells.fill(6.0); air = 178.0; seconds = 0.0 }

  fun frame(): ByteArray =
    byteArrayOf(0, 0, 1, 80) + le(shells[0]) + le(air + 2 * sin(seconds / 60)) + byteArrayOf(-60)

  private fun le(t: Double): ByteArray {
    val v = (t * 10).roundToInt()
    return byteArrayOf(v.toByte(), (v shr 8).toByte())
  }

  companion object { const val SPEED = 60 }
}
