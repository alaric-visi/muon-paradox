# Art direction

A short guide so new elements look like they belong.

## Mood

Night-side space photography meets a physics diagram: a real, photographic Earth against black space, with thin, glowing, clearly technical overlays. It should feel like an instrument, not a game. Glow is used to mark what matters, never as decoration.

## Colour roles

Every colour means one thing, everywhere: in 3D, in the HUD and in the spacetime diagram.

| Role | Colour | Used for |
|---|---|---|
| Muons, their clocks, "relativity working" | cyan `#5ff2ff` | flying muons, muon clock, reach ticks, γ, the invariant number |
| Decay | orange `#ff8a3d` | decays, failing checks, Newton/suspect values |
| Landing, detection | yellow `#fff07a` | landed muons, detector flashes, impact rings |
| Earth's measurements | warm sand `#ffcf9a` | altitude ruler, altitude rings, light lines on the diagram |
| Earth's clock and "now" | white | Earth clock, Earth's simultaneity line, Earth velocity arrow |
| The muons' "now" | violet `#b48cff` | muons' simultaneity line on the diagram |
| Atmosphere | blue → violet | shells, diagram strip |

Cyan, orange and yellow were chosen to stay distinct with red–green colour blindness; states also differ by shape (dot, burst, ring).

## Light

- The sun is fixed and high over the landing site (Mount Washington), with the terminator crossing the usual views so the night side's city lights show.
- Bloom threshold is high (0.62): only emissive things (muons, decays, detector flashes, glints) bloom. The Earth itself should never look hazy.
- Tone mapping: ACES Filmic, exposure 1.05.

## Type

- Space Grotesk for numbers and headings (tabular figures for anything that ticks).
- Inter for body text.
- In-scene labels are canvas sprites in the role colour, with a dark shadow; keep them short ("10 km", "muons 0.998c ↓").

## Motion

- Frame flips ease over about 2 s, with time slowed while flipping, and the ÷γ number settling on the exact value.
- Nothing moves just to move. Speed lines appear only in the muons' frame, where the air really is streaming past.
- Respect `prefers-reduced-motion`: flips snap, the run starts paused.

## Honesty rules for visuals

- Anything not to scale says so (the atmosphere is drawn hundreds of times too thick).
- "Measured" and "seen" are kept distinct: the pancake is what the muons measure; the muon's-eye view shows what they would photograph (round).
- Every number on screen is computed from `physics.ts`, never typed in.

## Credits

- Earth imagery: NASA Visible Earth, *Blue Marble* (day) and *Black Marble* (night lights), public domain, via the example images of the three-globe project. Processed into `public/textures/` (city lights extracted from the night image).
