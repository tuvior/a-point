# Product

<!-- impeccable:product-schema 1 -->

## Platform

android

## Stack

React Native, as the user asked. Delegated: Expo with a locally built development/release APK, plus a local Kotlin Expo module that owns Bluetooth, the foreground service and the alarm. Chosen because connection and alarms are the user's main complaints and must keep working while the phone is locked.

## Users

One person: the owner of a single-probe wireless meat thermometer from the FM series, using their own Android phone at home. They are cooking, so they glance at the phone from a distance, pick it up with messy hands, or leave it locked in a pocket or on the counter while they do something else.

## Product Purpose

Replace the vendor's app for the thermometer. It shows the meat's core temperature, warns when the target is reached, and says roughly how long is left. Success means starting a cook takes seconds, the connection looks after itself, and the alarm always goes off.

## Positioning

Talks directly to the thermometer over Bluetooth with no account, cloud, ads or tracking. Time remaining comes from how fast this piece of meat is actually heating, not from the vendor's fixed formula.

## Operating Context

- The probe sits in the meat, in an oven, pan or grill. A charging base relays its readings to the phone.
- Cooks last from about ten minutes to several hours, mostly with the phone locked.
- The vendor app's failures, in the user's words chosen from a list: connection, alarms, bad information, clunky to use.

## Capabilities and Constraints

Confirmed for version 1:
- Find, connect and reconnect to the thermometer automatically.
- Live inside and outside (oven or grill) temperature. The user's probe has both sensors.
- Target temperature with an alarm that works with the phone locked. It rings early by the climb expected while resting, then follows the meat until the target is measured (docs/carryover.md). Can be set to ring at the target.
- Meat and doneness presets, plus a custom target.
- Time remaining, live graph of the current cook, probe and base battery.

Not requested: cook history. Do not add it without asking.

Technical facts:
- Bluetooth LE service ff00, notifications on ff01, writes on ff02. Protocol details are in docs/protocol.md.
- The exact model is not known. The user says it has one probe. The app must recognise the variant from the advertised name.
- Not yet tested against the real thermometer.

Open decisions: app name; interface language (English assumed); Celsius assumed as the default unit, with Fahrenheit available.

## Evidence on Hand

- Decompiled vendor app in com.easycheck.thermoex_5212f5ff/ (git-ignored). Used to learn the protocol only. Its artwork and code are not to be reused.
- No photos, logo or brand assets exist for this app.

## Product Principles

1. The temperature is readable from across the kitchen.
2. The alarm is never silently lost. If the app cannot guarantee it, it says so.
3. Never show a number that is stale or guessed as if it were live and certain.
4. One cook, few taps. Nothing stands between opening the app and seeing the temperature.

## Accessibility & Inclusion

No specific needs stated. The usage scene requires large touch targets, high contrast, and states that do not rely on colour alone.

## Copy

The user wants short labels: state, number, action. No disclaimers, no advice, no explanations of what is already visible, and no food safety notes.
