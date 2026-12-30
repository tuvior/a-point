package expo.modules.thermolink

import org.junit.Assert.*
import org.junit.Test

class ProtocolTest {
  private fun hex(s: String) = s.split(" ").map { it.toInt(16).toByte() }.toByteArray()
  private fun v(name: String) = Variant.fromName(name)!!
  private fun assertHex(expected: String, actual: ByteArray?) =
    assertEquals(expected, actual?.joinToString(" ") { "%02X".format(it) })

  @Test fun picksDialectFromName() {
    assertEquals(Dialect.A, v("FM210").dialect)
    assertEquals(Dialect.A, v("FM310+").dialect)
    assertEquals(Dialect.B, v("FM310").dialect)
    assertEquals(Dialect.B, v("FM100-7").dialect)
    assertEquals("FM2201+", v("FM2201+_coded").name)
    assertNull(Variant.fromName("Galaxy Buds"))
    assertNull(Variant.fromName(null))
  }

  /** Frames recorded from a real probe while its tip, then its handle, was held in a hand. */
  @Test fun broadcastingProbe() {
    val name = Variant.probeName(hex("02 09 33 4F 94 B5"))
    assertEquals("Probe 5215413", name)
    assertNull(Variant.probeName(hex("01 01 16 09 DE 34")))
    val probe = v(name!!)
    assertEquals(Dialect.BROADCAST, probe.dialect)
    val inside = FrameParser.parse(probe, hex("01 01 16 09 DE 34"))!!.probes.single()
    assertEquals(25.26, inside.core!!, 1e-9)
    assertNull(inside.ambient)
    assertEquals(22, inside.batteryPercent)
    assertEquals(true, inside.charging)
    assertEquals(52, inside.offIn)
    val unplugged = FrameParser.parse(probe, hex("01 00 52 08 FE 24"))!!.probes.single()
    assertEquals(82, unplugged.batteryPercent)
    assertEquals(false, unplugged.charging)
    assertNull(FrameParser.parse(probe, hex("01 00 00 08 DD 3C"))!!.probes.single().batteryPercent)
    val outside = FrameParser.parse(probe, hex("02 09 A9 4F 94 B5"))!!.probes.single()
    assertEquals(24.73, outside.ambient!!, 1e-9)
    assertNull(outside.core)
    assertNull(outside.offIn)
    assertNull(FrameParser.parse(probe, hex("03 09 A9 4F 94 B5")))
    assertNull(probe.setTarget(1, 54.0, false))
    assertNull(probe.setUnit(false))
  }

  @Test fun batteryLevelHoldsStill() {
    val level = SteadyLevel()
    assertEquals(76, level.add(76))
    listOf(73, 76, 73, 73, 76, 73, 73, 73, 73).forEach { assertEquals(76, level.add(it)) }
    assertEquals(73, level.add(73))
    assertEquals(100, level.add(100))
    assertEquals(85, level.add(85))
  }

  @Test fun oldProbeReading() {
    // 1569 * 0.0625 - 50.0625 = 48.0, ambient 1820 tenths, battery 64 * 0.03125 = 2.0 V
    val p = FrameParser.parse(v("FM210"), hex("00 00 01 40 21 06 1C 07 C4"))!!.probes.single()
    assertEquals(48.0, p.core!!, 1e-9)
    assertEquals(182.0, p.ambient!!, 1e-9)
    assertEquals(100, p.batteryPercent)
  }

  @Test fun newProbeReading() {
    val p = FrameParser.parse(v("FM2201+"), hex("00 00 01 50 E0 01 1C 07 C4"))!!.probes.single()
    assertEquals(48.0, p.core!!, 1e-9)
    assertEquals(80, p.batteryPercent)
  }

  @Test fun negativeTemperature() {
    val p = FrameParser.parse(v("FM2201+"), hex("00 00 01 50 CE FF 1C 07 C4"))!!.probes.single()
    assertEquals(-5.0, p.core!!, 1e-9)
  }

  @Test fun severalSensorsUseTheColdestAndSkipMissing() {
    // T 50.0, T3 48.0, T4 absent, T5 52.0, T6 60.0
    val p = FrameParser.parse(v("FM310+"), hex("00 00 01 50 F4 01 1C 07 C4 E0 01 00 00 08 02 58 02"))!!.probes.single()
    assertEquals(48.0, p.core!!, 1e-9)
  }

  @Test fun emptyReadingIsIgnored() = assertNull(FrameParser.parse(v("FM210"), hex("00 00 01 40 00 00 1C 07 C4")))

  @Test fun baseStatus() {
    val f = FrameParser.parse(v("FM210"), hex("00 01 1E 0F 01 02 00 00"))!!
    assertEquals(100, f.baseBatteryPercent)
    assertEquals(listOf(ProbeState.CONNECTED, ProbeState.UNREACHABLE, ProbeState.NONE, ProbeState.NONE), f.probes.map { it.state })
  }

  @Test fun combinedFrames() {
    for ((type, size, step) in listOf(Triple(5, 41, 9), Triple(5, 73, 17), Triple(7, 45, 10))) {
      val b = ByteArray(size)
      b[1] = type.toByte(); b[2] = 0x1E; b[3] = 0x0F
      val at = 5 + step // channel 2
      b[at] = 1; b[at + 1] = 0x50; b[at + 2] = 0xE0.toByte(); b[at + 3] = 0x01; b[at + 4] = 0x1C; b[at + 5] = 0x07
      val f = FrameParser.parse(v("FM2201+"), b)!!
      assertEquals(100, f.baseBatteryPercent)
      assertEquals(ProbeState.NONE, f.probes[0].state)
      assertNull(f.probes[0].core)
      assertEquals("frame $type/$size", 48.0, f.probes[1].core!!, 1e-9)
      assertEquals(182.0, f.probes[1].ambient!!, 1e-9)
    }
  }

  @Test fun dialectB() {
    assertEquals(48.0, FrameParser.parse(v("FM310"), hex("AA 04 01 01 01 E0 00"))!!.probes.single().core!!, 1e-9)
    assertEquals(77, FrameParser.parse(v("FM310"), hex("AA 02 00 4D"))!!.baseBatteryPercent)
  }

  @Test fun garbageNeverThrows() {
    for (name in listOf("FM210", "FM2201+", "FM310")) for (size in 0..80) for (head in listOf(0, 0xAA, 0xFF)) for (type in 0..10) {
      val b = ByteArray(size) { 0xFF.toByte() }
      if (size > 0) b[0] = head.toByte()
      if (size > 1) b[1] = type.toByte()
      if (size > 2) b[2] = 1
      FrameParser.parse(v(name), b)
    }
  }

  @Test fun commands() {
    assertHex("01 03 01 02 1C", v("FM2201").setTarget(1, 54.0, false))
    assertHex("01 03 01 1C 02", v("FM2201+").setTarget(1, 54.0, false))
    assertHex("01 03 01 0A 05", v("FM2201+").setTarget(1, 54.0, true)) // 129 F
    assertHex("01 08 01 01 02 1C", v("FM2209+").setTarget(1, 54.0, false))
    assertHex("55 31 00 11 01 02 1C B6", v("FM310").setTarget(1, 54.0, false))
    assertHex("55 31 01 11 01 99", v("FM310").clearTarget(1))
    assertHex("55 31 00 20 01 A7", v("FM310").setUnit(true))
    assertNull(v("FM210").setTarget(1, 54.0, false))
    assertNull(v("FM210").setUnit(false))
    assertHex("02 04", v("FM2201").dismissAlarm())
  }
}
