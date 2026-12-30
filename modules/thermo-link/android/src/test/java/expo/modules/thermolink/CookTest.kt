package expo.modules.thermolink

import kotlin.math.abs
import kotlin.math.exp
import org.junit.Assert.*
import org.junit.Test

class CookTest {
  private val min = Cook.MINUTE

  private fun run(cook: Cook, minutes: Int, ambient: Double?, from: Int = 0, temp: (Double) -> Double) {
    for (s in from * 60..minutes * 60 step 2) cook.add(temp(s / 60.0), ambient, s * 1000L)
  }

  @Test fun alarmNeedsTwoReadings() {
    val c = Cook("beef", "Medium rare", 54.0, 0)
    assertNull(c.add(53.0, null, 0))
    assertNull(c.add(54.0, null, 2000))
    assertNull(c.add(53.5, null, 4000))
    assertNull(c.add(54.0, null, 6000))
    assertEquals(Event.TAKE_OUT, c.add(54.1, null, 8000))
    assertEquals(Phase.RINGING, c.phase)
    assertNull("rings once", c.add(54.2, null, 10000))
    c.silence()
    assertEquals(Phase.DONE, c.phase)
  }

  @Test fun raisingTheTargetRearmsTheAlarm() {
    val c = Cook("beef", "Rare", 50.0, 0)
    c.add(50.0, null, 0); c.add(50.0, null, 1)
    c.silence()
    c.retarget("Medium", 60.0, 50.0)
    assertEquals(Phase.COOKING, c.phase)
    c.add(60.0, null, 2)
    assertEquals(Event.TAKE_OUT, c.add(60.0, null, 3))
  }

  @Test fun noEstimateAtFirstOrWhenNotHeating() {
    val c = Cook("beef", "x", 54.0, 0)
    run(c, 3, 180.0) { 10 + it }
    assertEquals(Eta.Measuring, c.eta)
    val still = Cook("beef", "x", 54.0, 0)
    run(still, 30, 180.0) { 30.0 }
    assertEquals(Eta.Steady, still.eta)
  }

  @Test fun steadyRiseInAPanIsStraight() {
    val c = Cook("beef", "x", 54.0, 0)
    run(c, 14, 30.0) { 10 + 2 * it } // 2 degrees a minute, reaches 54 at 22 min
    val at = (c.eta as Eta.Ready).at / min.toDouble()
    assertTrue("was $at", abs(at - 22) < 1)
  }

  @Test fun slowingRoastIsNotUnderestimated() {
    val temp = { m: Double -> 100 - 94 * exp(-m / 60) } // reaches 54 at about 42.9 min
    val c = Cook("beef", "x", 54.0, 0)
    run(c, 25, 180.0, temp = temp)
    val at = (c.eta as Eta.Ready).at / min.toDouble()
    assertTrue("was $at", abs(at - 42.9) < 3)
  }

  @Test fun singleGlitchIsDropped() {
    val f = GlitchFilter()
    assertTrue(f.accept(40.0, 0))
    assertFalse(f.accept(95.0, 1000))
    assertTrue(f.accept(40.2, 2000))
    assertFalse(f.accept(60.0, 3000))
    assertTrue("a real jump is confirmed", f.accept(61.0, 4000))
  }
}
