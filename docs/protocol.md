# Bluetooth protocols

## The user's probe (broadcast)

Worked out on 2026-12-30 from the signals of the real probe, ID 5215413. It is not an FM thermometer and the decompiled vendor app does not mention its service.

- It never accepts a connection. It advertises about once a second, alternating two frames.
- Service UUID `b7ff26b2-e7bd-11e6-bf01-fe55135034f3`, manufacturer id `0x000F`, 6 bytes of data. All values are big-endian.
- `01 ?? ?? T T pct`: inside temperature, signed hundredths of a degree Celsius. Confirmed by holding the tip in a hand. The last byte is probably the battery percentage: it went from 53 to 51 in the first three minutes and was at 50 twelve minutes later. Not yet compared with a full charge.
- `02 A A id id id`: outside temperature in the same unit, then the printed probe ID. Confirmed by holding the handle.
- Unknown: bytes 1 and 2 of the first frame. They were `0116` to `011C` at first and `0006` to `000A` twelve minutes later.
- The Bluetooth address ends in the probe ID.
- Only room and hand temperature have been measured, so the scale is not confirmed at cooking temperatures.

# FM series

Worked out from the decompiled vendor app (com.easycheck.thermoex 1.3.57). Not confirmed against a real device. That app also supports a third kind that broadcasts service data `AE65`, which this app does not read.

## GATT

- Service `0000ff00-0000-1000-8000-00805f9b34fb`
- Notifications: characteristic `0000ff01-…`
- Writes: characteristic `0000ff02-…`
- No bonding or authentication. The vendor app requests MTU 64, then enables notifications, then writes `03 01`.

## Which dialect

The advertised name decides. A `_coded` suffix is dropped first.

| Name | Dialect |
|---|---|
| `FM2…`, or `FM3…` containing `+` | A |
| other `FM3…`, `FM100…` | B |

Within dialect A, a `+` in the name means "new probe": temperatures are signed tenths and battery is a percentage.

## Dialect A, thermometer to phone

16-bit values are little-endian. Channels are numbered from 1.

| Bytes | Length | Meaning |
|---|---|---|
| `00 00 ch bat T T A A rssi [T3 T3 T4 T4 T5 T5 T6 T6]` | 9 or 17 | One probe reading. T is core, A is ambient. `T = 00 00` means no valid reading. |
| `00 01 mV mV s1 s2 s3 s4` | 8 | Base battery and probe states |
| `00 03 unit P1 P1 …` | 11 or more | Targets stored in the base, `FFFF` for none |
| `00 04 00 00 00 00` | 6 | Alarm was dismissed on the base |
| `00 05 mV mV unit` + 4 blocks | 41 or 73 | Everything at once, blocks of 9 or 17 bytes: state, battery, T, A, target, unknown byte, then T3 to T6 in the long form |
| `00 06 unit` + 4 × (food, P, P) | 15 | Targets with food id |
| `00 07 mV mV unit` + 4 blocks | 45 | Everything at once, blocks of 10 bytes: state, battery, T, A, food id, target, unknown byte |
| `00 09 unit` | 3 | Display unit changed on the base, 0 for Celsius |
| `FF a b c d` | 5 | Reply to a command, all zero for success |

- Old probes: `core = u16 × 0.0625 − 50.0625`, battery volts `= byte × 0.03125`.
- New probes: `core = s16 / 10`, battery is a percentage. In the `00 05` frame the vendor app still uses the voltage formula.
- Ambient is `s16 / 10` for both.
- Probe state: 0 none, 1 connected, 2 not reachable.
- With several core sensors (T, T3 to T6), the vendor app takes the lowest. So do we, using only sensors that are present.
- Base battery thresholds in mV: 3870 full, 3700 three quarters, 3600 half, below that low.

## Dialect B, thermometer to phone

- `AA ?? 00 pct`: battery percentage
- `AA ?? 01 ch T T`: temperature, big-endian signed tenths. No ambient reading.

## Phone to thermometer

| Purpose | Dialect A | Dialect B (last byte is the sum of the others, modulo 256) |
|---|---|---|
| After connecting | `03 01` | `03 01` |
| Unit | `01 01 u` (not for `FM210`) | `55 31 00 20 u sum` |
| Set target | `01 03 ch hi lo`; names with `B` or `+` use `lo hi`; `FM2209+` uses `01 08 ch food hi lo` | `55 31 00 11 ch hi lo sum` |
| Clear target | `02 03 ch` | `55 31 01 11 ch sum` |
| Dismiss alarm | `02 04` | none |

Targets are tenths of a degree. Dialect A target commands are only sent when the name has at least 6 characters.
