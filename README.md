<div align="center">

<img src="docs/images/icon.png" width="112" alt="">

# À point

*How you order a steak in French when you want it just right.*

</div>

À point is an Android app for the Outdoorchef Gourmet Check Dual BT thermometer. It estimates how long your meat still needs and tells you to take it out a little early, because it keeps cooking while it rests.

<table>
  <tr>
    <td width="25%"><img src="docs/images/choose.png" alt="Choosing beef, medium rare, with the target at 54°"></td>
    <td width="25%"><img src="docs/images/cooking.png" alt="Cooking: 41° inside, 181° outside, 8 to 16 minutes left"></td>
    <td width="25%"><img src="docs/images/alarm.png" alt="The alarm: take it out at 48°, resting takes it to about 54°"></td>
    <td width="25%"><img src="docs/images/resting.png" alt="Resting: 52° and climbing to 54°"></td>
  </tr>
  <tr>
    <td align="center">Pick a target</td>
    <td align="center">Watch it cook</td>
    <td align="center">Take it out</td>
    <td align="center">Let it rest</td>
  </tr>
</table>

![Beef, burger, pork, lamb, poultry and fish](docs/images/meats.png)

## Why

The original app was bad and seems to be discontinued. Outdoorchef's newer apps, Easy Check BBQ and Gourmet Check Pro, don't support this thermometer.

## Install

You need Android 12 or newer on the phone, and [Node.js](https://nodejs.org) 22.13 or newer, JDK 17 and the [Android SDK](https://developer.android.com/studio) on the computer, with `JAVA_HOME` and `ANDROID_HOME` set. Connect the phone over USB with debugging turned on, then run:

```sh
npm install
npm run apk
adb install -r android/app/build/outputs/apk/release/app-release.apk
```

Open the app and shake the thermometer to turn it on.

## Development

```sh
npm run android         # debug build on a connected phone
npm run typecheck
npm run test:protocol   # Kotlin unit tests, run npm run apk once before
```

The interface is React Native (Expo). Bluetooth, the time estimate and the alarm are in a Kotlin module in `modules/thermo-link`, so they keep running when the screen is off. Each meat has its own file in `src/meats`.

## How the early alarm works

During a cook, the app simulates 960 roasts of different sizes and shapes, using the outside temperature from the probe. It keeps the ones that match your meat and uses them to predict how much hotter it will get after you take it out.

![Temperature curves of the 960 simulated roasts fanning out in the oven. The few that match the meat carry on after it comes out at 42°, and predict its climb to 54°.](docs/images/early-alarm.png)

This has only been tested on simulated cooks so far, where the meat typically ended up 2.4 °C over the target instead of 6.5 °C. The details are in [docs/carryover.md](docs/carryover.md).

## Bluetooth protocol

You can't connect to the thermometer. It broadcasts its readings about once a second, as 6 bytes of manufacturer data (ID `0x000F`, service UUID `b7ff26b2-e7bd-11e6-bf01-fe55135034f3`), and alternates between two frames:

| Byte | Inside frame | Outside frame |
|---|---|---|
| 0 | `01` | `02` |
| 1 | `01` while charging, otherwise `00` | Outside temperature, high byte |
| 2 | Battery in percent | Outside temperature, low byte |
| 3 | Inside temperature, high byte | Probe ID, high byte |
| 4 | Inside temperature, low byte | Probe ID, middle byte |
| 5 | Minutes until it switches itself off | Probe ID, low byte |

Temperatures are signed, big-endian and in hundredths of a degree Celsius. For example:

```
01 00 58 10 04 2C   not charging, battery 88%, inside 41.00 °C, off in 44 minutes
02 46 B4 12 D6 87   outside 181.00 °C, probe 1234567
```

There is also untested code for Outdoorchef's FM thermometers, the ones made for Easy Check BBQ. Both protocols are described in [docs/protocol.md](docs/protocol.md).
