# Carryover and the time estimate

Meat keeps heating inside after it leaves the oven, because the outer layers are hotter than the centre. The app predicts that climb, rings early by a cautious share of it, and then keeps measuring until the target is really reached.

## What the sources say

- Heat equation, effective shape (slab 1, cylinder 2, ball 3), and a surface that loses heat to evaporating water: Douglas Baldwin, [Heat Transfer in Meat](https://douglasbaldwin.com/roasting.html), equations 2 to 4. Thermal diffusivity there is 0.12 to 0.16 mm²/s. The same text also prints 1–2×10⁻⁸ m²/s, which is ten times lower and looks like a slip.
- Measured, one roast: boneless rib roast, 175 °C oven, out at 52 °C, peaked at 60 °C. Same source, figure 1.
- Measured, preliminary work: top round, 149 °C oven, cooked to 66 °C. About 3 °C rise for open roasts, 5 °C in foil, 10 °C in polyester bags. Helen Marshall Young, [Oven roasting vs. oven braising](https://vtechworks.lib.vt.edu/bitstreams/b4e6cf64-1917-4fa0-a81c-6902133e453d/download), Virginia Tech, 1972.
- The commonly quoted 3 to 14 °C range (Wikipedia, citing a textbook) is a rule of thumb. No larger set of measurements was found that could be read.

## How it works

`Roasts.kt` runs 960 imaginary roasts of different size, shape, air flow and surface moisture, driven by the measured outside temperature. The ones whose centre matches the probe give the climb and the time left. Size mostly sets how long the climb takes; how hot and dry the surface is sets how high it goes. The user is never asked for a weight.

There is no prediction, and the alarm rings at the target, when the outside sensor is not in hot air (a pan), when the cook was too short, or when no imaginary roast fits.

## How good it is

Only tested against simulated cooks (`RoastTest.kt`), from a separate simulator that breaks the model's assumptions. **Not yet checked against a real roast.** Over 156 random cooks:

| | Rung at the target | Rung early |
|---|---|---|
| Typical overshoot | 6.5 °C | 2.4 °C |
| One in ten overshoots more than | 12.2 °C | 6.5 °C |
| More than 1 °C short | 0 | 8 of 156 |

The true time was inside the displayed range in 119 of 156 cooks, and later than it in 5.
