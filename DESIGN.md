---
name: À point
description: The meat is the interface. A cookbook doneness plate that recolours with the probe.
colors:
  ground: "#4B1020"
  raised: "#64182C"
  line: "#A85D6D"
  cream: "#FBEDE8"
  soft: "#EDC3BE"
  rose: "#F2A7A6"
  blush: "#F7B9B5"
  white: "#FFFFFF"
  heat-25: "#661A33"
  heat-80: "#7E2233"
  heat-140: "#9E2C2A"
  heat-200: "#B93C1F"
  heat-280: "#C24A16"
  red-5: "#8E0F2B"
  red-45: "#B3122F"
  red-51: "#CB2C48"
  red-57: "#DB5468"
  red-62: "#C4766C"
  red-68: "#A66F60"
  red-82: "#8A5F4C"
  pork-5: "#D9697A"
  pork-50: "#E28590"
  pork-60: "#EDB0AC"
  pork-66: "#F1CDBF"
  pork-75: "#EBD3BD"
  pork-85: "#DDBFA2"
  pale-5: "#E58E8C"
  pale-50: "#EFA79C"
  pale-65: "#F4CBB6"
  pale-74: "#F8E3CC"
  pale-90: "#EFD2AC"
  salmon-5: "#EE5A36"
  salmon-42: "#F26F49"
  salmon-50: "#F68C68"
  salmon-57: "#F7A98C"
  salmon-65: "#F3C0A9"
  salmon-82: "#E3B497"
typography:
  hero:
    fontFamily: "Gabarito"
    fontSize: "132px"
    fontWeight: 800
    lineHeight: "140px"
    letterSpacing: "-5px"
  display:
    fontFamily: "Gabarito"
    fontSize: "64px"
    fontWeight: 800
    lineHeight: "68px"
    letterSpacing: "-1.5px"
  outside:
    fontFamily: "Gabarito"
    fontSize: "44px"
    fontWeight: 700
    lineHeight: "48px"
    letterSpacing: "-1px"
  headline:
    fontFamily: "Gabarito"
    fontSize: "32px"
    fontWeight: 700
    lineHeight: "37px"
  title:
    fontFamily: "Gabarito"
    fontSize: "24px"
    fontWeight: 700
    lineHeight: "29px"
  label:
    fontFamily: "Gabarito"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: "23px"
  body:
    fontFamily: "Gabarito"
    fontSize: "17px"
    fontWeight: 500
    lineHeight: "23px"
  small:
    fontFamily: "Gabarito"
    fontSize: "15px"
    fontWeight: 500
    lineHeight: "20px"
rounded:
  inset: "12px"
  choice: "14px"
  control: "16px"
  action: "18px"
spacing:
  tight: "8px"
  row: "12px"
  stack: "16px"
  gutter: "24px"
  section: "36px"
components:
  button-solid:
    backgroundColor: "{colors.cream}"
    textColor: "{colors.ground}"
    typography: "{typography.label}"
    rounded: "{rounded.action}"
    padding: "12px 22px"
    height: "60px"
  button-outline:
    textColor: "{colors.cream}"
    typography: "{typography.label}"
    rounded: "{rounded.action}"
    padding: "12px 22px"
    height: "60px"
  button-dark:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.cream}"
    typography: "{typography.label}"
    rounded: "{rounded.action}"
    padding: "12px 22px"
    height: "60px"
  button-disabled:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.soft}"
  icon-button:
    size: "48px"
  icon-button-filled:
    backgroundColor: "{colors.raised}"
    rounded: "{rounded.control}"
    size: "48px"
  meat-chip:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.cream}"
    typography: "{typography.label}"
    rounded: "{rounded.choice}"
    padding: "0 16px"
    height: "48px"
  meat-chip-selected:
    backgroundColor: "{colors.cream}"
    textColor: "{colors.ground}"
  doneness-stop:
    textColor: "{colors.cream}"
    rounded: "{rounded.choice}"
    padding: "5px 6px"
    height: "56px"
  doneness-stop-selected:
    backgroundColor: "{colors.cream}"
    textColor: "{colors.ground}"
  segment:
    textColor: "{colors.cream}"
    typography: "{typography.label}"
    rounded: "{rounded.choice}"
    height: "52px"
  segment-selected:
    backgroundColor: "{colors.cream}"
    textColor: "{colors.ground}"
  slider-thumb:
    backgroundColor: "{colors.white}"
    rounded: "{rounded.control}"
    width: "44px"
    height: "50px"
  notice:
    backgroundColor: "{colors.blush}"
    textColor: "{colors.ground}"
    typography: "{typography.body}"
    rounded: "{rounded.action}"
    padding: "10px 10px 10px 14px"
  notice-action:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.cream}"
    typography: "{typography.label}"
    rounded: "{rounded.inset}"
    padding: "0 16px"
    height: "44px"
  device-row:
    textColor: "{colors.cream}"
    rounded: "{rounded.action}"
    padding: "0 18px"
    height: "64px"
---

# Design System: À point

## Overview

**Creative North Star: "The Doneness Plate"**

The meat is the interface. One whole slice, drawn like the doneness plates in a cookbook, shows how done the inside is, and the air around it shows how hot the oven or grill is. The inside temperature sits in the core of the slice as the largest thing on the screen, so it reads from across the kitchen.

Everything is flat colour with a hard edge. Stepped rings run from burgundy through rose to brown, seams of fat grow in from a cream fat line, the side of the slab shows below, and two bands of heat follow the outline on a deep burgundy ground. There is one slice for the whole app: it stays while screens come and go, and flows from one state to the next. Each meat has its own silhouette, crust and colour ramp. The rest of the interface is quiet: one typeface, cream actions, thin outlines. The design refuses the dark ring gauge that thermometer apps usually ship.

The voice is short labels: a state, a number, an action. "Resting", "Climbing to 54°", "Change target". The drawing carries the nuance: a range is a bar, an old reading is faded or hollow.

Concept seed: 0d5f0782190df4e2, whole slice.

**Key Characteristics:**

- A full-width slice carries the inside temperature, and its colour comes from the reading.
- The heat field around the slice carries the outside temperature, in colour and in size.
- Flat stepped colour with no shadows.
- Gabarito throughout, in three weights.
- A full blush screen means one thing: take it out now.
- Estimates are drawn as ranges, and stale readings are faded or hollow.
- Copy is short labels.

## Colors

A warm, dark burgundy kitchen with cream for action, and data colours taken from meat and heat.

### Primary

- **Burgundy Ground** (#4B1020): the background of every screen except the alarm, the ink on cream and blush, and the fill of unselected meat chips and the Stop alarm button. Also the splash and system background.
- **Fat Cream** (#FBEDE8): main text and icons on the ground, the main button, every selected state, and the fat line of the slice. On the ground it has 13.2:1 contrast.

### Secondary

- **Blush** (#F7B9B5): fills the whole screen while the alarm rings, and the notice strip. Ink on it is Burgundy Ground (9.0:1).
- **Rose** (#F2A7A6): the measured curve, its dotted continuation, and the ring of a stale curve point.

### Neutral

- **Raised Burgundy** (#64182C): filled icon buttons and disabled buttons.
- **Dusty Line** (#A85D6D): 2px outlines of unselected choices and secondary buttons, the target line, and the bar that shows how uncertain the take-out time is. Use it for lines and bars, not for text.
- **Soft Pink** (#EDC3BE): secondary text on the ground (9.4:1).
- **White** (#FFFFFF): the slider thumb, the live point on the curve, and the core number on dark meat.

### Doneness Ramps

Colour at a temperature is interpolated between stops. The number in each token name is degrees Celsius.

- **Red** (beef, burger, lamb): 5 #8E0F2B, 45 #B3122F, 51 #CB2C48, 57 #DB5468, 62 #C4766C, 68 #A66F60, 82 #8A5F4C.
- **Pork**: 5 #D9697A, 50 #E28590, 60 #EDB0AC, 66 #F1CDBF, 75 #EBD3BD, 85 #DDBFA2.
- **Pale** (poultry): 5 #E58E8C, 50 #EFA79C, 65 #F4CBB6, 74 #F8E3CC, 90 #EFD2AC.
- **Salmon** (fish): 5 #EE5A36, 42 #F26F49, 50 #F68C68, 57 #F7A98C, 65 #F3C0A9, 82 #E3B497.
- **Sides of the slab**: beef #CF9A7C, burger #35170F, pork #CE9A6C, lamb #C99476, poultry #A06A28, fish #98A2AC.
- **Crusts**: beef #5E2E22, burger #4A241B, pork #B07646, lamb #6A3524, poultry #C98A3F, fish #C9CDD2.

### Heat Ramp

- **Plum to Ember** (25 #661A33, 80 #7E2233, 140 #9E2C2A, 200 #B93C1F, 280 #C24A16): the air around the slice. The near band uses the outside temperature. The far band uses 62% of its rise above 25°C, so in a hot oven it is the cooler of the two.

### Named Rules

**The Take It Out Rule.** A full blush screen means "take it out now". It never means "ready to eat": resting and ready stay on Burgundy Ground.

**The Measured Colour Rule.** Doneness and heat colours come from a temperature through a ramp. They are never picked by hand to decorate a control or a background.

**The Best Ink Rule.** The number on a live slice is White or Burgundy Ground, whichever has more contrast with the core colour at that moment. On a faded slice it takes the ink of the screen behind it: Fat Cream on the ground, Burgundy Ground on blush.

## Typography

**Display Font:** Gabarito ExtraBold (800)
**Body Font:** Gabarito Medium (500) and Bold (700)

One rounded, sturdy family does everything. The three weights are embedded in the app and addressed by family name: `Gabarito_500Medium`, `Gabarito_700Bold`, `Gabarito_800ExtraBold`. Sizes are density-independent pixels, written as px in the frontmatter.

### Hierarchy

- **Hero** (800, 132/140, -5): the number in the core of the slice. Scales with slice width: 132 at a slice width of 390.
- **Display** (800, 64/68, -1.5): "Take it out" on the alarm screen only.
- **Outside** (700, 44/48, -1): the outside temperature, and the target while choosing it.
- **Headline** (700, 32/37): the state in one line, such as time left, "Resting" or "Ready to eat".
- **Title** (700, 24/29): the target's doneness under the word "Target", the Settings title, and the line under Display.
- **Label** (700, 18/23): buttons, chips, segments, setting names and battery.
- **Body** (500, 17/23): the one detail line under a headline, notices, and the words above Outside numbers.
- **Small** (500, 15/20): chart labels, doneness names and signal strength.

System font scaling is honoured up to 1.5 times. Display stops at 1.2, and the hero number does not scale because it is already sized to the slice.

### Named Rules

**The Short Label Rule.** Text is a state, a number or an action. A headline gets at most one detail line, and none when there is nothing to add ("Almost there", "Not getting hotter"). Labels take no full stop. No disclaimers, advice or food safety notes.

**The About Rule.** Time left is a rounded range or carries "about" or "at least": "2 to 17 min left", "About 11 min left", "1 to 2½ h left". From an hour on, half hours are the finest step. It fits on one line. The clock time carries "around". One word is enough; no sentence explains the estimate.

## Layout

Android phone, portrait, one column. The gutter is 24px, and the slice, the heat field and the meat chip row break out of it to the screen edges.

The cooking and choosing screens share one frame, the Stage. Outside temperature is top left, with probe battery and settings top right. The slice sits below, and words, controls and actions are pushed to the bottom, within reach of the thumb. Controls always fit: the slice takes the height they leave, up to the screen width or 38% of the screen height, and down to 60% of that size when a notice or large text needs the room. Words start 24px below the slice, clear of the heat field. On the alarm screen its width is capped at half the screen height.

Spacing steps are 8px between sibling choices, 12px within a group or button row, 16px between blocks, 24px for the gutter and 36px between settings groups. A headline and its detail are 4px apart. Screens add 20px below their last control on top of the system inset. Everything but the alarm screen scrolls when content is taller than the phone.

Main buttons are at least 60px high. Other controls are 44px or more.

## Elevation & Depth

There are no shadows. Depth is tonal: ground, far heat, near heat, then the slice. The slice is a slab seen from slightly above: 12 units of its side show below the cut face, in one flat colour. Selection is a solid cream fill, not a lift.

### Named Rules

**The Flat Plate Rule.** Surfaces are flat fills with hard edges. The one gradient is the slider track, because there it is a scale of temperatures.

## Shapes

Two shape languages meet. Meat is organic: a smooth closed outline through 10 to 12 points, specific to each meat, and reused at larger scales for the heat bands (1.36 and 1.72 wide, flatter below) and the search waves. Controls are soft rectangles whose radius grows with their role: 12px button inside a notice, 14px choices, 16px icon buttons and thumb, 18px actions, notices and device rows.

The rings of the slice follow the outline at 0.945, 0.875, 0.805, 0.73, 0.65 and 0.56. No edge is an exact copy of the next: each wanders in and out by 1 to 8%. The fat line lies behind it, slightly larger, and shifted for pork and lamb so that it is thicker on one side. Marks on the cut face are drawn per meat as tapered shapes: seams start wide at the fat line and end in a point (beef, lamb, pork), flecks are thin at both ends (all but burger), and burger has faint round crumbs. They stay clear of the number.

Outlines are 2px. Icons are drawn on a 24px grid with a 2.4px round stroke and no fill.

## Components

### Buttons

Large, plain and hard to miss with messy hands.

- **Shape:** soft rectangle (18px radius), at least 60px high, 12px by 22px padding, centred Label text.
- **Solid:** Fat Cream with Burgundy Ground text. The main action; grows to fill a button row.
- **Outline:** transparent with a 2px Dusty Line border and Fat Cream text. The secondary action, such as "Stop" or "Cancel".
- **Dark:** Burgundy Ground with Fat Cream text. For the blush alarm screen.
- **Pressed:** Android ripple, clipped to the shape: burgundy at 20% on solid, cream at 20% elsewhere.
- **Disabled:** Raised Burgundy with Soft Pink text. The title names the state: "Waiting for the probe", "Connecting".

### Icon Buttons

48px square with a 24px cream icon and a round ripple (26px radius, cream at 27%). Bare in headers; filled with Raised Burgundy (16px radius) for the plus and minus steps. Each has a spoken label.

### Meat Chips

A horizontally scrolling row that runs to the screen edges. Chips are at least 48px high with a 14px radius and 16px side padding, less with large text, so that the next chip is always cut by the screen edge and shows there is more. The selected chip scrolls to the middle. Unselected chips are solid Burgundy Ground so they hold on any heat colour. The selected chip is Fat Cream with burgundy text.

### Doneness Stops and Segments

Outlined choices with a 14px radius and a 2px Dusty Line border. Selected: fill and border turn Fat Cream, text turns burgundy. Doneness stops (at least 56px high) stack the name in Small over the temperature in Label, and four of them stand two by two with large text. Segments (at least 52px high) share the row equally in Settings.

### Target Slider

A 28px rounded track painted with the meat's own ramp across its target range, inside a 56px touch area. The thumb is a white 44px by 50px block (16px radius) with a 6px Burgundy Ground border that cuts it out of the track. Plus and minus sit at the ends for single degrees. Dragging recolours the slice live; then it returns to the reading.

### Notices

A blush strip with a warning triangle, the problem as a short label in burgundy Body text, and the fix as a dark button inside it (12px radius, 44px high): "Alarm volume is at zero", "Turn up". Only the most important problem shows. A lost reading is not a notice; it takes the headline.

### Questions

There are no dialogs. A question takes the place of the headline and the buttons, with the old headline as its detail: "Stop this cook?" over "8 to 16 min left". The slice and the curve stay. The answer that changes nothing is solid and lies where the finger just was, so a double tap ends nothing; the other is outlined. The back gesture means no.

### Device Rows

Outlined rows, at least 64px high with an 18px radius. Thermometer name in Label. When there are several, signal strength in words in Small: "Very close", "Nearby", "Far away".

### Battery

An outlined battery whose inside fills with the charge, next to the percentage in Label. While charging, a bolt replaces the fill.

### The Slice (signature)

Side, fat line, crust, six rings, marks and one number. The core ring and the number are the measured temperature. Only while the target is being changed, and 1.2 seconds after, do they show the target instead. The outer rings illustrate that the edge is always further along; they are not measurements. A stale slice drops to 35% opacity.

The slice, the heat field and the alarm's blush are one Skia canvas behind all screens (`src/slice/Plate.tsx`). Each meat is a data file in `src/meats/`; the numbers shared by all slices are in `src/slice/look.ts`, the timings in `src/slice/motion.ts`, and `src/slice/draw.ts` draws them. A screen leaves room for the slice and calls `useSlice` with where it goes and what it shows.

### The Heat Field (signature)

Two bands that follow the slice's outline. The far band also fills the top of the screen behind the outside temperature. Both end just under the slice, so no headline straddles an edge. The near band grows from 1.10 wide in a cool room to 1.36 at 200°C, and the far band with it. Without a current outside reading the field falls back to plum. Before a cook the top left then names the state, "Connecting" over "Shake the handle"; during one the last outside temperature stays at half strength.

### The Curve (signature)

The cook so far as a solid 4px Rose line with a White live point (8px radius). The target is a 2px Dusty Line with its label above it. The way ahead is dotted Rose to a small cream point (6px radius) on a 12px Dusty Line bar whose length is the range of likely take-out times. Once the meat is out, a hollow cream point marks where. Labels sit under the points they describe: start time, take-out time, or when and at what temperature it came out. 19% of the screen height, between 132px and 190px.

### Alarm Screen (signature)

Blush starts in the core, crosses the rings, breaks out past the fat line and fills the screen in 900ms. When the alarm stops it drains back into the core. The palette is inside out: blush screen, burgundy ink, dark status bar, "Take it out" in Display. The slice pulses to 1.05 scale (260ms up, 900ms down, 500ms pause). "Stop alarm" is the only control.

### Motion

The slice is the one thing that moves, and only when something changes. With nothing changing no frame is drawn, because cooks last for hours.

- **Reshape:** a new meat is a spring on the mix of outlines, colours and crusts (460ms, damping ratio 0.72). The core follows the crust (640ms, 0.66).
- **Travel:** the slice springs to its place on the next screen (520ms, 0.86). Words and controls settle in from 14px below in 280ms and can be pressed at once.
- **Cook:** a new reading flows through the rings in 700ms. While a finger drags the target, the slice follows in 90ms. Each digit that changed rolls up when it rose and down when it fell (260ms).
- **Heat:** a new outside temperature takes 1200ms.
- **Loops:** the alarm pulse uses cubic-bezier(0.16, 1, 0.3, 1). The search waves leave the slice every 2200ms with a quadratic ease-out while the app looks for a thermometer.

When animations are off in the system settings every change is immediate and neither loop runs.

## Do's and Don'ts

### Do:

- **Do** make the inside temperature the largest thing on the cooking and alarm screens.
- **Do** pair every colour state with a word or a number. The slice carries its number, the heat field its outside temperature, the blush screen "Take it out".
- **Do** draw an uncertain time as a range: a bar as wide as the doubt, with dots leading to the likely moment.
- **Do** fade a stale slice to 35%, make the last curve point hollow, fade the last outside temperature, and name the state: "Reconnecting", "Probe out of range" or "No reading".
- **Do** write labels: state, number, action.
- **Do** put the fix inside the notice that reports the problem.
- **Do** give a new meat its own outline, crust, side, fat offset, marks and ramp.
- **Do** draw the cut like a cookbook illustration: few, deliberate, tapered marks with crisp edges.

### Don't:

- **Don't** use a full blush screen for "ready", success or decoration.
- **Don't** add disclaimers, advice, food safety notes, or text that explains what the screen already shows.
- **Don't** put a dash or placeholder where a number is missing. Leave the number off: the slice shows the target's doneness and pulses while the app is looking.
- **Don't** draw the dotted forecast without its range bar, or keep it when readings are stale.
- **Don't** add shadows, or gradients that do not show a temperature scale.
- **Don't** put a ring gauge or dial around the temperature.
- **Don't** set text in Dusty Line (#A85D6D). It has 3.2:1 contrast on the ground; use Soft Pink (#EDC3BE).
- **Don't** draw muscle fibres, noise textures or blurred rings on the slice. The user found that unsettling.
- **Don't** add a second typeface.
