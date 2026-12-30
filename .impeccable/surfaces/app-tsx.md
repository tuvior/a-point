---
version: 1
slug: "app-tsx"
primary_target: "App.tsx"
related_targets: []
---

# Meat Thermo app

Mode: operate. Platform: Android phone, portrait. One user, cooking at home.
Job: see the inside temperature at a glance, set a target in seconds, be called when it is ready.
Constraints: inside and outside temperature both visible; stale readings never look live; alarm problems are shown; real data only, demo mode labelled.
Open: app name, app icon approval, interface language (English assumed).

## Direction contract

- **THESIS:** The meat is the interface. One whole slice shows how done it is; the air around it shows how hot the oven or grill is. Refuses the dark ring gauge every thermometer app ships.
- **OWN-WORLD:** Doneness colour plates from cookbooks: flat stepped rings from burgundy through rose to brown, cream fat line, deep burgundy ground, blush pink for "ready". Gabarito throughout. Each meat has its own silhouette and colour ramp. Heat around the slice steps from plum to ember with the outside sensor.
- **STORY:** Pick a meat, drag until the slice looks right, start. Glance at the middle for inside, at the surrounding field for outside, at one line for time left. The whole screen turns pink when it is ready.
- **FIRST VIEWPORT:** Cooking screen: outside temperature large at top left inside the heat field, probe battery and settings at top right; full-width slice with the inside temperature at 132 in its core; below it time left as the headline, clock time under it, the cook's curve to the target line, then Change target and Stop at the thumb.
- **FORM:** Whole slice, chosen by the user in chat from the second round (halves, whole, close-up) after steering the first round to the pick card. The outside temperature was added at the user's request. seed:0d5f0782190df4e2
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

Signature interaction: dragging the target recolours the slice live, so you choose doneness by looking at it.
