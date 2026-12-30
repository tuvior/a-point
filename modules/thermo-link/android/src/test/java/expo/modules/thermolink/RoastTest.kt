package expo.modules.thermolink

import kotlin.math.exp
import kotlin.math.pow
import kotlin.math.sin
import kotlin.random.Random
import java.util.stream.IntStream
import org.junit.Assert.*
import org.junit.Test

/**
 * A finer, separate roast simulator that breaks the app's assumptions on purpose: the crust dries out over time,
 * conduction depends on temperature, the oven cycles, the outside sensor is off, and the tip is not in the centre.
 */
private class Oven(seed: Int) {
  private val r = Random(seed)
  private fun between(a: Double, b: Double) = a + (b - a) * r.nextDouble()
  private val n = 40
  val radius = 0.014 * (0.06 / 0.014).pow(r.nextDouble())
  private val shape = between(1.0, 2.7)
  private val alpha = between(1.2e-7, 1.6e-7)
  private val h = between(10.0, 32.0)
  val oven = between(110.0, 235.0)
  private val moist = between(2000.0, 25000.0)
  private val dryEnd = 0.04 * 10.0.pow(r.nextDouble())
  private val dryAfter = between(0.5e6, 3e6)
  private val warmUp = between(0.1, 8.0)
  private val sensor = between(0.85, 1.0)
  private val tip = r.nextInt(6)
  private val restAir = between(0.3, 0.7)
  private val foil = r.nextDouble() < 0.4
  val target = listOf(50.0, 54.0, 57.0, 60.0, 63.0, 68.0, 74.0).random(r)
  val t = DoubleArray(n) { 0.0 }.also { a -> val t0 = between(4.0, 18.0); a.fill(t0) }
  private var taken = 0.0
  private var time = 0.0
  private val dx = radius / n
  private val vol = DoubleArray(n) { ((it + 1.0).pow(shape) - it.toDouble().pow(shape)) / shape }
  private val face = DoubleArray(n) { (it + 1.0).pow(shape - 1) }
  val centre get() = t[tip]
  fun read() = Math.round((centre + r.nextDouble(-0.15, 0.15)) * 10) / 10.0
  fun air() = oven - (oven - 60) * exp(-time / 60 / warmUp) + 4 * sin(time / 420)
  fun outside(resting: Boolean) = if (resting) 25.0 else t[n - 1] + (air() - t[n - 1]) * sensor + r.nextDouble(-2.0, 2.0)

  /** Explicit steps, small enough to be stable. */
  fun run(seconds: Double, resting: Boolean) {
    val dt = 0.35 * dx * dx / (alpha * 1.15)
    val steps = maxOf(1, Math.ceil(seconds / dt).toInt())
    val d = seconds / steps
    repeat(steps) {
      val air = if (resting) 22.0 else air()
      val film = if (resting) h * restAir else h
      val wet = if (resting && foil) 0.0 else maxOf(dryEnd, 1 - (1 - dryEnd) * taken / dryAfter)
      val s = t[n - 1]
      val steam = 0.0138 * wet * (610.78 * exp(17.27 * s / (s + 237.3)) - moist)
      val into = film * (air - s - steam)
      if (!resting) taken += maxOf(0.0, film * (air - s)) * d
      var inner = 0.0
      for (j in 0 until n) {
        val k = 0.45 * (1 + 0.0015 * (t[j] - 40))
        val flow = if (j < n - 1) k * (t[j + 1] - t[j]) / dx * face[j] else into * face[j]
        val change = (flow - inner) / (vol[j] * dx) * d * (alpha / 0.45)
        inner = flow
        t[j] += change
      }
      time += d
    }
  }
}

class RoastTest {
  private class Result(val early: Double, val atTarget: Double, val predicted: Double?, val actual: Double, val low: Double, val eta: Guess?)
  private class Guess(val ready: Eta.Ready, val at: Double, val out: Double) {
    val error get() = (ready.at / 60_000.0 - out) / (out - at)
    val inside get() = out * 60_000 in (ready.from - 60_000.0)..(ready.to + 60_000.0)
    val width get() = (ready.to - ready.from) / 60_000.0 / (ready.at / 60_000.0 - at)
  }

  private fun roast(seed: Int, early: Boolean): Triple<Cook, Oven, Guess?>? {
    val o = Oven(seed)
    val c = Cook("beef", "x", o.target, 0).also { it.early = early }
    var s = 0
    var guess: Pair<Eta.Ready, Double>? = null
    while (s < 9 * 3600) {
      val e = c.add(o.read(), o.outside(false), s * 1000L)
      if (e == Event.TAKE_OUT) return Triple(c, o, guess?.let { Guess(it.first, it.second, s / 60.0) })
      // The guess made when the meat was half way there.
      val ready = c.eta as? Eta.Ready
      if (guess == null && ready != null && o.centre > (o.target + 12) / 2) guess = ready to s / 60.0
      o.run(20.0, false); s += 20
    }
    return null
  }

  private fun peakAfter(o: Oven): Double {
    var peak = o.centre
    repeat(400) { o.run(20.0, true); peak = maxOf(peak, o.centre) }
    return peak
  }

  private fun List<Double>.at(q: Double) = sorted()[((size - 1) * q).toInt()]

  @Test fun ringingEarlyLandsCloserToTheTarget() {
    val all = IntStream.range(0, 160).parallel().mapToObj { seed ->
      val plain = roast(seed, false) ?: return@mapToObj null
      val (c, o, eta) = roast(seed, true) ?: return@mapToObj null
      val out = o.centre
      val peak = peakAfter(o)
      Result(peak - o.target, peakAfter(plain.second) - o.target, c.rise?.likely, peak - out, o.target - c.takeOutAt, eta)
    }.toList().filterNotNull()
    fun show(name: String, v: List<Double>) = println("$name n=${v.size}: 5%% %.1f  10%% %.1f  median %.1f  90%% %.1f  max %.1f".format(v.at(.05), v.at(.1), v.at(.5), v.at(.9), v.max()))
    show("CARRY overshoot when rung at the target", all.map { it.atTarget })
    show("CARRY overshoot when rung early", all.map { it.early })
    show("CARRY real rise", all.map { it.actual })
    show("CARRY predicted minus real", all.mapNotNull { r -> r.predicted?.let { it - r.actual } })
    show("CARRY eta error, share of time left", all.mapNotNull { it.eta?.error })
    show("CARRY eta range, share of time left", all.mapNotNull { it.eta?.width })
    println("CARRY eta inside its range: ${all.count { it.eta?.inside == true }} of ${all.count { it.eta != null }}, late ${all.count { it.eta?.let { g -> g.out * 60_000 > g.ready.to + 60_000 } == true }}")
    println("CARRY no prediction: ${all.count { it.predicted == null }}, short by over 1: ${all.count { it.early < -1 }}, over 2: ${all.count { it.early < -2 }}")
    assertTrue(all.size > 130)
    assertTrue(all.map { it.early }.at(.5) < all.map { it.atTarget }.at(.5) - 2)
    assertTrue("at most one in ten falls short by more than a degree", all.count { it.early < -1 } <= all.size / 10)
  }

  @Test fun startingTheAppHalfWayIsNotTrustedBlindly() {
    val short = IntStream.range(0, 60).parallel().mapToObj { seed ->
      val o = Oven(seed)
      while (o.centre < o.target * 0.55) { o.run(60.0, false) }
      val c = Cook("beef", "x", o.target, 0)
      var s = 0
      while (s < 6 * 3600 && c.add(o.read(), o.outside(false), s * 1000L) == null) { o.run(20.0, false); s += 20 }
      peakAfter(o) - o.target
    }.toList()
    println("CARRY started half way: median %.1f, 10%% %.1f, short by over 1: ${short.count { it < -1 }} of ${short.size}".format(short.at(.5), short.at(.1)))
    assertTrue(short.count { it < -1 } <= 8)
  }

  @Test fun restingEndsWhenTheTargetIsReallyMeasured() {
    val c = Cook("beef", "x", 54.0, 0)
    c.add(54.0, 180.0, 0); assertEquals(Event.TAKE_OUT, c.add(54.0, 180.0, 2000))
    c.silence()
    assertEquals(Phase.DONE, c.phase)
  }

  @Test fun aRoastTakenOutTooSoonIsSentBack() {
    val (c, o) = (0..40).firstNotNullOf { seed -> roast(seed, true)?.takeIf { it.first.takeOutAt < it.first.target - 3 } }
    c.silence()
    assertEquals(Phase.RESTING, c.phase)
    val from = 9 * 3600 * 1000L
    assertNull(c.add(o.centre, 25.0, from))
    assertEquals(Event.FELL_SHORT, c.add(o.centre - 2, 25.0, from + 2000))
    assertEquals(Phase.COOKING, c.phase)
    assertEquals("no more early ringing", c.target, c.takeOutAt, 0.0)
  }

  @Test fun meatLeftInTheHeatRingsAgain() {
    val (c, _) = (0..40).firstNotNullOf { seed -> roast(seed, true)?.takeIf { it.first.takeOutAt < it.first.target - 3 } }
    c.silence()
    val from = 9 * 3600 * 1000L
    c.add(c.target, 230.0, from)
    assertEquals(Event.TAKE_OUT, c.add(c.target, 230.0, from + 2000))
  }

  @Test fun aPanGivesNoPrediction() {
    val o = Oven(3)
    val c = Cook("beef", "x", 54.0, 0)
    for (s in 0..1800 step 20) { c.add(o.read(), 30.0, s * 1000L); o.run(20.0, false) }
    assertNull(c.rise)
    assertEquals(54.0, c.takeOutAt, 0.0)
  }

  @Test fun aRestartKeepsThePrediction() {
    val (c, _) = roast(5, true)!!
    val again = Cook("beef", "x", c.target, 0, c.samples.toMutableList())
    val last = c.samples.last()
    again.add(last.core, last.outside, last.at + 20_000)
    assertEquals(c.rise!!.likely, again.rise!!.likely, 1.5)
  }
}
