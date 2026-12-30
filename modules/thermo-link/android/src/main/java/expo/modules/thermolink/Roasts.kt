package expo.modules.thermolink

import kotlin.math.exp
import kotlin.math.ln
import kotlin.math.pow
import kotlin.math.sqrt

/** How much hotter the centre gets after the meat leaves the heat, in degrees. `low` is the cautious guess. */
data class Rise(val low: Double, val likely: Double)

/** Seconds until the meat can come out, as the likeliest value and the range most roasts agree on, and the centre temperature by then. */
data class Wait(val from: Double, val likely: Double, val to: Double, val takeOutAt: Double)

/**
 * Many imaginary roasts cooked next to the real one. Each solves the heat equation for its own size, shape,
 * air flow and surface moisture, driven by the measured outside temperature. The ones whose centre matches the
 * probe say what cannot be measured: how hot the outer layers are, and so how far the centre will still climb.
 * See docs/carryover.md for the sources and the limits.
 */
class Roasts(start: Double) {
  // Diffusion time (radius squared over diffusivity, seconds), Biot number, shape (1 slab, 2 cylinder, 3 ball), moisture.
  private val count = TAUS * BIOTS.size * SHAPES.size * MOISTURE.size
  private val tau = DoubleArray(count)
  private val biot = DoubleArray(count)
  private val shape = IntArray(count)
  private val wet = DoubleArray(count)
  private val temp = DoubleArray(count * N) { start }
  private val skin = DoubleArray(count) { start }
  private val error = DoubleArray(count)
  private var errorWeight = 0.0
  private var outsideMean = Double.NaN
  private var seconds = 0.0
  private var lowest = start
  private var core = start

  var rise: Rise? = null; private set
  /** Typical distance between the best roasts and the probe, in degrees. */
  var misfit = 0.0; private set

  init {
    var i = 0
    for (t in 0 until TAUS) for (b in BIOTS) for (s in SHAPES.indices) for (w in MOISTURE) {
      tau[i] = exp(ln(900.0) + (ln(33_000.0) - ln(900.0)) * t / (TAUS - 1)); biot[i] = b; shape[i] = s; wet[i] = w; i++
    }
  }

  /** The probe has read `core` after another `dt` seconds with `outside` degrees around the meat. */
  fun advance(dt: Double, core: Double, outside: Double) {
    val steps = maxOf(1, (dt / 60).toInt())
    val keep = exp(-dt / 1500)
    for (i in 0 until count) {
      repeat(steps) { skin[i] = step(temp, i * N, skin[i], shape[i], dt / steps / tau[i], biot[i], wet[i], outside) }
      val e = temp[i * N] - core
      error[i] = error[i] * keep + e * e
    }
    errorWeight = errorWeight * keep + 1
    val blend = 1 - exp(-dt / 240)
    outsideMean = if (outsideMean.isNaN()) outside else outsideMean + (outside - outsideMean) * blend
    seconds += dt
    lowest = minOf(lowest, core)
    this.core = core
  }

  /** Works out the rise and the seconds until `target` is within its reach. Null when the roasts cannot be trusted. */
  fun forecast(target: Double, early: Boolean): Wait? {
    rise = null
    if (seconds < 480 || core - lowest < 5 || outsideMean < core + 15) return null
    val best = error.min() / errorWeight
    misfit = sqrt(best)
    if (misfit > 1.0) return null

    val weight = DoubleArray(count) { exp(-0.5 * (error[it] / errorWeight - best) / (0.5 * 0.5)) }
    val chosen = (0 until count).filter { weight[it] > 0.002 }
    val climb = DoubleArray(count)
    for (i in chosen) climb[i] = climbAfter(i)
    val low = quantile(chosen, climb, weight, 0.15)
    val likely = quantile(chosen, climb, weight, 0.5)
    rise = Rise(low.coerceAtMost(15.0), likely)
    if (!early && core >= target) return Wait(0.0, 0.0, 0.0, target)

    // Cook the likeliest roasts on, and see when each one can come out.
    val share = if (early && likely > 0.1) low / likely else 0.0
    // An even draw by weight, so unlikely roasts still widen the range.
    val total = chosen.sumOf { weight[it] }
    var sum = 0.0
    val sample = chosen.filter { val before = (sum / total * 60).toInt(); sum += weight[it]; (sum / total * 60).toInt() > before }
    val time = DoubleArray(count)
    val out = DoubleArray(count)
    for (i in sample) timeUntil(i, target, climb[i] * share).let { time[i] = it.first; out[i] = it.second }
    val middle = quantile(sample, time, weight, 0.5)
    if (middle >= FOREVER) return null
    return Wait(quantile(sample, time, weight, 0.1), middle, quantile(sample, time, weight, 0.9), quantile(sample, out, weight, 0.5))
  }

  private fun climbAfter(i: Int): Double {
    val t = temp.copyOfRange(i * N, i * N + N)
    var s = skin[i]
    var peak = t[0]
    repeat(20) {
      s = step(t, 0, s, shape[i], 0.02, biot[i] * RESTING_AIR, wet[i], ROOM)
      if (t[0] > peak) peak = t[0]
    }
    return peak - temp[i * N]
  }

  private fun timeUntil(i: Int, target: Double, climbNow: Double): Pair<Double, Double> {
    val t = temp.copyOfRange(i * N, i * N + N)
    var s = skin[i]
    val offset = core - t[0]
    // The climb is fed by the heat stored outside the centre, so it changes along with that.
    val perStored = (climbNow / maxOf(0.5, stored(t, shape[i])))
    val dt = minOf(60.0, tau[i] / 100)
    var time = 0.0
    while (time < FOREVER) {
      if (t[0] + offset + perStored * stored(t, shape[i]) >= target) return time to t[0] + offset
      s = step(t, 0, s, shape[i], dt / tau[i], biot[i], wet[i], outsideMean)
      time += dt
    }
    return FOREVER to target
  }

  private fun stored(t: DoubleArray, shape: Int): Double {
    var sum = 0.0
    var all = 0.0
    for (j in 0 until N) { sum += VOLUME[shape][j] * t[j]; all += VOLUME[shape][j] }
    return maxOf(0.0, sum / all - t[0])
  }

  private fun quantile(ids: List<Int>, value: DoubleArray, weight: DoubleArray, q: Double): Double {
    val sorted = ids.sortedBy { value[it] }
    val goal = sorted.sumOf { weight[it] } * q
    var sum = 0.0
    for (i in sorted) { sum += weight[i]; if (sum >= goal) return value[i] }
    return value[sorted.last()]
  }

  private val upper = DoubleArray(N)

  /** One implicit step of the heat equation from the centre to the surface. Returns the surface temperature. */
  private fun step(t: DoubleArray, at: Int, skinBefore: Double, shape: Int, a: Double, biot: Double, wet: Double, air: Double): Double {
    // The surface balances heat from the air, heat into the meat, and heat lost to evaporating water.
    val outer = t[at + N - 1]
    var s = skinBefore
    repeat(3) {
      val p = 610.78 * exp(17.27 * s / (s + 237.3))
      val dry = wet * LATENT * (p - AIR_MOISTURE)
      val slope = 1 + wet * LATENT * p * 4098.2 / ((s + 237.3) * (s + 237.3))
      s = (s + (2 * N * (outer - s) + biot * (air - s - dry)) / (2 * N + biot * slope)).coerceIn(0.0, 300.0)
    }
    val g = FLOW[shape]
    val v = VOLUME[shape]
    var diagonal = 1 + a * g[0] / v[0]
    upper[0] = -a * g[0] / v[0] / diagonal
    t[at] = t[at] / diagonal
    for (j in 1 until N) {
      val lo = -a * g[j - 1] / v[j]
      val up = if (j < N - 1) -a * g[j] / v[j] else 0.0
      val edge = if (j == N - 1) 2 * N * a / v[j] else 0.0
      diagonal = 1 - lo - up + edge - lo * upper[j - 1]
      upper[j] = up / diagonal
      t[at + j] = (t[at + j] + edge * s - lo * t[at + j - 1]) / diagonal
    }
    for (j in N - 2 downTo 0) t[at + j] -= upper[j] * t[at + j + 1]
    return s
  }

  companion object {
    private const val N = 14
    private const val TAUS = 16
    private val BIOTS = doubleArrayOf(0.35, 0.7, 1.3, 2.4)
    private val SHAPES = doubleArrayOf(1.0, 1.7, 2.5)
    private val MOISTURE = doubleArrayOf(0.03, 0.08, 0.16, 0.3, 0.5)
    private const val LATENT = 0.0138 // degrees of air temperature that evaporation costs per pascal
    private const val AIR_MOISTURE = 10_000.0 // pascal, a guess for a closed oven with meat in it
    private const val RESTING_AIR = 0.5 // still air on the counter moves about half the heat of an oven
    private const val ROOM = 22.0
    private const val FOREVER = 12 * 3600.0
    private val VOLUME = Array(3) { s -> DoubleArray(N) { j -> (((j + 1.0) / N).pow(SHAPES[s]) - (j.toDouble() / N).pow(SHAPES[s])) / SHAPES[s] } }
    private val FLOW = Array(3) { s -> DoubleArray(N - 1) { j -> ((j + 1.0) / N).pow(SHAPES[s] - 1) * N } }
  }
}
