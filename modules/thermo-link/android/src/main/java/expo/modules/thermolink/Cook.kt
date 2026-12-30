package expo.modules.thermolink

import kotlin.math.abs
import kotlin.math.ln

/** Drops single wild readings: a big jump only counts once a second reading agrees with it. */
class GlitchFilter {
  private var last: Double? = null
  private var lastAt = 0L
  private var suspect: Double? = null

  fun accept(value: Double, at: Long): Boolean {
    val previous = last
    val jump = previous != null && at - lastAt < 15_000 && abs(value - previous) > 12
    val confirmed = suspect?.let { abs(value - it) <= 5 } ?: false
    if (jump && !confirmed) {
      suspect = value
      return false
    }
    suspect = null
    last = value
    lastAt = at
    return true
  }
}

/** RESTING: out of the heat and still climbing to the target. */
enum class Phase { COOKING, RINGING, RESTING, DONE }

enum class Event { TAKE_OUT, REACHED, FELL_SHORT }

sealed interface Eta {
  /** Not enough data yet. */
  data object Measuring : Eta
  /** The meat is not getting hotter, so there is nothing honest to say. */
  data object Steady : Eta
  data object Reached : Eta
  /** `from` and `to` are the range it will most likely fall in. */
  data class Ready(val at: Long, val from: Long, val to: Long) : Eta
}

data class Sample(val at: Long, val core: Double, val outside: Double? = null)

/** One cook: its target, its temperature history and when it will be ready. All times in ms, temperatures in Celsius. */
class Cook(
  val meat: String,
  label: String,
  target: Double,
  val startedAt: Long,
  val samples: MutableList<Sample> = mutableListOf(),
  phase: Phase = Phase.COOKING,
) {
  var label = label; private set
  var target = target; private set
  var phase = phase; private set
  var reachedAt: Long? = null; private set
  var eta: Eta = Eta.Measuring; private set
  /** Ring before the target, so the meat reaches it while it rests. */
  var early = true
  /** Where this cook peaked when it came out too soon. */
  var fellShortAt: Double? = null; private set
  private var hits = 0
  private var peak = 0.0
  private var outsideWhenRung: Double? = null

  private var roasts: Roasts? = null
  private var roastsAt = 0L
  private var forecastAt = 0L
  private var forecast: Wait? = null

  init {
    // After a restart, cook the imaginary roasts again from the saved history.
    for (s in samples) if (s === samples.first() || s.at - roastsAt >= (if (samples.last().at - samples.first().at > 180 * MINUTE) MINUTE else 20_000L)) follow(s.core, s.outside, s.at)
  }

  val rise: Rise? get() = roasts?.rise

  /** The temperature at which the alarm rings. */
  val takeOutAt: Double get() {
    val low = rise?.low ?: 0.0
    return if (early && fellShortAt == null && low >= 1) target - low else target
  }

  /** The temperature the alarm is expected to ring at. The climb shrinks as the meat evens out, so this is not `takeOutAt` yet. */
  val expectedTakeOutAt: Double get() = when {
    takeOutAt == target -> target
    phase == Phase.COOKING -> (forecast?.takeOutAt ?: target).coerceIn(takeOutAt, target)
    else -> takeOutAt
  }

  fun add(core: Double, outside: Double?, at: Long): Event? {
    if (samples.isEmpty() || at - samples.last().at >= SAMPLE_EVERY) samples += Sample(at, core, outside)
    if (samples.size == 1 || at - roastsAt >= 20_000) follow(core, outside, at)
    if (phase == Phase.COOKING) eta = estimate(core, outside, at)
    return when (phase) {
      Phase.COOKING -> {
        if (!twice(core >= takeOutAt - 0.05)) return null
        ring(core, outside, at)
      }
      Phase.RESTING -> {
        peak = maxOf(peak, core)
        val before = outsideWhenRung
        val stillHot = outside != null && before != null && outside > before * 0.8
        if (twice(core >= target - 0.05)) {
          if (stillHot) { fellShortAt = null; return ring(core, outside, at) }
          phase = Phase.DONE
          Event.REACHED
        } else if (core < peak - 1 && !stillHot) {
          fellShortAt = peak
          phase = Phase.COOKING
          eta = Eta.Steady
          Event.FELL_SHORT
        } else null
      }
      else -> { peak = maxOf(peak, core); null }
    }
  }

  private fun ring(core: Double, outside: Double?, at: Long): Event {
    phase = Phase.RINGING
    reachedAt = at
    peak = core
    outsideWhenRung = outside
    hits = 0
    return Event.TAKE_OUT
  }

  /** Two readings in a row, so one odd value cannot call you to the kitchen. */
  private fun twice(hit: Boolean): Boolean {
    hits = if (hit) hits + 1 else 0
    return hits >= 2
  }

  fun silence() { if (phase == Phase.RINGING) { hits = 0; phase = if (peak < target - 0.05) Phase.RESTING else Phase.DONE } }

  fun retarget(label: String, target: Double, core: Double?) {
    this.label = label
    this.target = target
    hits = 0
    eta = Eta.Measuring
    forecastAt = 0
    if (core == null || core < target) { phase = Phase.COOKING; reachedAt = null; fellShortAt = null }
  }

  private fun follow(core: Double, outside: Double?, at: Long) {
    val r = roasts
    if (outside == null) return
    if (r == null) {
      // Only from the start: a roast that is already half cooked has a hidden temperature profile.
      if (samples.first().at < at - MINUTE) return
      roasts = Roasts(core); roastsAt = at
      return
    }
    if (at <= roastsAt) return
    // Too long without readings to know what the meat went through.
    if (at - roastsAt > 15 * MINUTE) { roasts = null; return }
    r.advance((at - roastsAt) / 1000.0, core, outside)
    roastsAt = at
  }

  /**
   * The imaginary roasts give the time when they fit. Until then, or in a pan, this extrapolates from how fast
   * the meat has been heating lately. Heating slows as the centre
   * approaches the surrounding temperature, so with a usable ambient reading it follows that curve;
   * otherwise (a pan, or no ambient sensor) it goes straight.
   */
  private fun estimate(core: Double, ambient: Double?, now: Long): Eta {
    if (forecastAt == 0L || now - forecastAt >= MINUTE) { forecast = roasts?.forecast(target, early && fellShortAt == null); forecastAt = now }
    if (core >= takeOutAt) return Eta.Reached
    forecast?.let { val since = (now - forecastAt) / 1000.0; return smooth(now, it.from - since, it.likely - since, it.to - since) }
    val first = samples.first()
    val age = now - first.at
    if (age < 4 * MINUTE) return Eta.Measuring
    val window = (age / 4).coerceIn(4 * MINUTE, 12 * MINUTE)
    val recent = samples.takeLastWhile { now - it.at <= window }
    if (recent.size < 5) return Eta.Measuring
    val slope = slopePerMinute(recent)
    if (slope < 0.05) return if (age < 10 * MINUTE) Eta.Measuring else Eta.Steady
    if (core - samples.minOf { it.core } < 2) return Eta.Measuring

    val ceiling = ambient?.takeIf { it > target + 10 }?.coerceAtMost(maxOf(100.0, target + 10))
    val minutes = if (ceiling == null) (target - core) / slope
      else (ceiling - core) / slope * ln((ceiling - core) / (ceiling - target))
    if (minutes > 12 * 60) return Eta.Steady

    return smooth(now, minutes * 60 * 0.75, minutes * 60, minutes * 60 * 1.4)
  }

  /** Seconds to clock times, eased so they do not flicker with sensor noise. */
  private fun smooth(now: Long, from: Double, likely: Double, to: Double): Eta {
    val before = eta as? Eta.Ready
    fun ease(old: Long?, seconds: Double): Long {
      val at = now + (seconds.coerceAtLeast(0.0) * 1000).toLong()
      return if (old == null) at else old + (at - old) / 8
    }
    return Eta.Ready(ease(before?.at, likely), ease(before?.from, from), ease(before?.to, to))
  }

  private fun slopePerMinute(s: List<Sample>): Double {
    val t0 = s.first().at
    val xs = s.map { (it.at - t0) / MINUTE.toDouble() }
    val mx = xs.average()
    val my = s.sumOf { it.core } / s.size
    var num = 0.0
    var den = 0.0
    s.forEachIndexed { i, p -> num += (xs[i] - mx) * (p.core - my); den += (xs[i] - mx) * (xs[i] - mx) }
    return if (den == 0.0) 0.0 else num / den
  }

  companion object {
    const val MINUTE = 60_000L
    const val SAMPLE_EVERY = 5_000L
  }
}
