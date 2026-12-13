# Muon paradox: improvement plan

## Audience and voice

- **General public, not dumbed down.** Real numbers, real formulas (γ = 1/√(1 − v²/c²) is shown, not hidden), real experiments with citations. Plain English explains them; nothing is simplified until it's wrong.
- **Tongue-in-cheek framing: "The Earth is flat. (If you're a muon.)"** Flat-earthers are right, in one frame of reference. Relativity says every inertial frame is equally valid for doing physics, and in a fast muon's frame the Earth's thickness along the motion really is measured shorter by γ. The joke lands because the physics is exact. The page never winks so hard that it undercuts the science, and it always states the honest fine print (see "Measured vs seen" in Phase 5).
- **Free play first.** The page opens in the sandbox. The guided argument is an optional "Take the tour" button.

## What the page has to prove

By the end, a viewer should be convinced of three things, in this order:

1. **Without relativity, essentially no muons reach the ground.** At 0.998c a muon covers about 660 m per lifetime. The trip is 15 km, about 23 lifetimes. Newton predicts roughly 1 survivor in 8 billion.
2. **Every ordinary way out is closed by a measurement.** Faster-than-light muons, muons made lower down, muons that simply live longer, a thinner atmosphere: each one is tested and fails.
3. **Time dilation and length contraction are one fact seen from two frames.** Earth sees slow muon clocks over the full 15 km. The muons see normal clocks over a 950 m atmosphere. Both give the same number of lifetimes, about 1.44, so both predict the same count, and that count matches the detectors.

And the punchline that ties them together: **in the muons' frame the whole Earth is a pancake.** At 0.998c (γ ≈ 15.8) it is 12,742 km across but only about 805 km thick. A typical sea-level muon (about 4 GeV, γ ≈ 38) measures it about 340 km thick. A 1 TeV muon (γ ≈ 9,500) measures it about 1.3 km thick: flatter than a sheet of paper is, relative to its width.

Each phase below is judged against those three points. Graphics have to serve the argument: if a visual is beautiful but doesn't make one of the three points clearer, it waits.

---

## Phase 0: TypeScript port ✅

Port the single HTML file to Vite + strict TypeScript, with exactly the same behaviour.

- [x] Modules: `physics` (pure, tested), `config`, `state`, `scene/*` (stage, earth, muons, ruler, speed lines, frame view, camera rig), `ui/*` (HUD, input, format), `audio`
- [x] Unit tests for γ, both frames' accounts and the Newtonian prediction (Vitest)
- [x] `npm run dev`, `npm run build`, `npm test`, `npm run typecheck`

---

## Phase 1: Put the invariant at the centre ✅

Small changes that sharpen point 3 and set up the flat-Earth punchline, without restructuring anything.

- [x] **The trip in muon lifetimes.** A new card at the top: "The trip lasts 1.44 muon lifetimes". The number stays put when you flip frames, while the equation under it swaps ingredients (50.1 μs ÷ 34.7 μs in Earth's frame, 3.17 μs ÷ 2.20 μs in the muons' frame). Compare shows both. With relativity off it turns orange and reads 22.8.
- [x] **Muon reach.** A cyan column beside the altitude ruler, with a tick for every lifetime's worth of travel, plus matching ticks on the gauge. It lives in the Earth group, so it contracts with the atmosphere: the tick pattern is identical in both frames.
- [x] **Flatness meter.** Earth's width, thickness and ratio in the current frame, with a flattening ellipse and an everyday comparison (1p coin, pancake, CD, sheet of A4).
- [x] **Energy slider, 1 GeV to 1 TeV.** γ = E ÷ mc². Ticks at the textbook 0.998c, a typical sea-level 4 GeV and 1 TeV. Shows β to as many 9s as needed and how far below light speed the muons are (600 km/s at 0.998c, 1.7 m/s at 1 TeV).
- [x] **Earth's clock, done properly.** In the muons' frame the ground clock runs slow by γ and starts βH/c ahead (relativity of simultaneity), so both frames agree it reads 50.1 μs when the muons land. Each clock says which one is running slow in the current frame.
- [x] **Show the maths (M).** Formulas with current numbers under each readout.
- [x] **Expected vs counted.** "Expected 35.4 ± 5.2", plus a verdict at the end of each run (within 1σ, 2σ, …; with relativity off, "as Newton predicts, real detectors count far more").
- [x] **Colour-blind-safe states.** Flying cyan dot, decayed orange burst, landed yellow ring.
- [x] **Hero number settles on the exact γ.**
- [x] **Compare.** Each half is now centred on the shower (same camera and zoom, offset view), and one muon is ringed in both halves so you can watch the same muon's fate in each frame.
- [x] Page title: "The Earth is flat (if you're a muon)".
- [x] Fixed: depth-precision flicker on the extremely flattened planet at TeV energies.

## Phase 2: "Take the tour" ✅

The page still opens in free play. "Take the tour" (or T) starts a ten-step, mock-serious proof that the Earth is flat, then hands back to free play. Every number in the script is computed from `physics.ts`.

1. **Theorem: the Earth is flat.**
2. **Exhibit A: the muon.** Made about 15 km up; 2.20 μs lifetime; 0.998c.
3. **Lemma 1: they can't reach the ground.** Relativity off: 657 m per lifetime, 22.8 lifetimes, 1 in 8.1 billion.
4. **Lemma 2: they do.** About 1 per cm² per minute at sea level. Frisch & Smith (1963): about 563 an hour at the summit of Mount Washington, about 27 an hour expected at sea level without relativity, about 408 counted.
5. **Something has to give.** Speed (would need about 15.8c), distance (Frisch & Smith compared the same speed-selected muons at two heights), lifetime (CERN storage ring, 1977: γ = 29.3 muons lived 64.4 μs, within 0.2% of relativity), or the assumption that clocks and rulers agree for everyone.
6. **Earth's account: slow clocks.**
7. **The muons' account: a thin atmosphere.** Includes the ground clock that started 49.9 μs ahead.
8. **Same answer, two stories.** Compare, with the ringed muon.
9. **Q.E.D.** Whole-planet camera in the muons' frame: 805 km thick at 0.998c, about 1.3 km at 1 TeV.
10. **The fine print.** Flat only for the muons; only along the motion; measured, not seen (Terrell–Penrose rotation).

Done:
- [x] Tour card on the right of the stage (in-flow on phones), with step count, Back/Next, step dots, ✕ to exit
- [x] Keyboard: T to start, ← → to step, Esc to leave; screen-reader live region for the step text
- [x] Deep links `#tour-1` … `#tour-10` (also on hash change)
- [x] Each step sets frame, camera, energy, relativity and replays as needed; spotlights the relevant HUD panels
- [x] New whole-planet camera for the Q.E.D. and fine-print steps (the ÷γ hero is hidden there so it doesn't cover the pancake)
- [x] In Compare during the tour, the muons' half is centred in the space left of the card
- [x] "Explore" on the last step returns to free play at the textbook settings

Sources used in the script: Frisch & Smith, *Am. J. Phys.* 31, 342 (1963); Bailey et al., *Nature* 268, 301 (1977); sea-level muon flux and mean energy from standard references (e.g. HyperPhysics, LBL Cosmic Ray pages).

Still to do:
- [x] Step 5's suspects are interactive (Phase 3).

## Phase 3: Rule out the alternatives ✅

"Other explanations?" (or S) opens a wide panel along the bottom of the stage. Each suspect is one knob on Newton's sum, survival = exp(−distance ÷ (speed × lifetime)). You tune it until the real mountain count fits, then see what else it breaks. The 3D scene runs the suspect's rules live as you drag (relativity off), including the counts and the trip-in-lifetimes card.

| Suspect | Knob | Fits Frisch & Smith at | Breaks |
|---|---|---|---|
| Faster muons | speed × k | about ×9 (muons at about 9c) | measured speed below c; CERN lifetime |
| Shorter distances | distances ÷ k | about ÷9 (Mount Washington 212 m high) | surveyed height; CERN lifetime |
| Longer lifetime | lifetime × k | about ×9 (19.8 μs) | lifetime at rest 2.20 μs; CERN needs ×29.3, not ×9 |
| **Relativity** | none: γ is set by the measured speed | γ = 10.0 at 0.995c | nothing: passes all five |

The five measurements: Frisch & Smith's 408 of 563 surviving the 1,907 m drop (±2σ from counting statistics); muon speed below c; the surveyed height of Mount Washington; the muon lifetime at rest (2.20 μs); CERN's γ = 29.33 muons living 64.42 μs (Bailey et al. 1977).

Each fudge's verdict points out what the "right" fudge would be: shrinking distances by exactly γ, only for moving observers, is length contraction; a lifetime that grows with speed by exactly γ is time dilation.

Done:
- [x] `src/suspects.ts`: pure model and checks; `src/suspects.test.ts` sweeps every fudge from ×1 to ×40 (3,200 settings each) and asserts **none passes all five, while relativity does**
- [x] Fudges wired into the simulation, the scene (the distance suspect squashes Earth's frame), the trip-in-lifetimes card, clocks, counts, gauge ticks and reach column
- [x] Board UI: suspect buttons, log-scale knob, live checklist with model values, verdict, sources
- [x] Tour step 5 links to the board ("Test them yourself"), with "Back to the tour"
- [x] Keyboard: S opens and closes, Esc closes; header subtitle shortened so the two header buttons fit on one line

Simplification (stated on the board): one speed of 0.995c for the mountain muons; Frisch & Smith's analysis also allowed for energy lost on the way down.

## Phase 4: Spacetime diagram ✅

"Spacetime diagram" in the header (or D) opens a Minkowski diagram on the right of the stage, drawn in whichever frame the 3D scene shows and redrawn every frame.

- **Axes:** position along the motion across, time up, with equal scales so light always moves at 45°. Tick labels in km and μs. The view refits as you change frames (15 km across in Earth's frame, about 950 m in the muons').
- **The atmosphere** is the blue strip between the ground's and the top's worldlines, with a bracket showing its depth in the current frame (15.0 km, or 949 m).
- **The muons' worldline** (shared by all 150 in this 1D picture), solid up to now and dashed after, with a tick for every lifetime on the muons' own clocks. Decays appear as orange dots as they happen; landings as a yellow ring with a count.
- **One lifetime after birth, in any frame:** the hyperbola (ct)² − x² = (cτ)². It is the same curve in every frame, and the first tick always sits on it.
- **Relativity of simultaneity:** white and violet dashed lines are what Earth and the muons call "now" at the moment of birth. They meet the ground clock at 0 μs and 49.9 μs respectively.
- **Now:** the current moment as this frame slices it, with the muon clock and the ground clock readings (these match the HUD clocks).
- **Flipping frames** applies a genuine Lorentz boost, blending rapidity so every in-between picture is itself an inertial frame. With relativity off it becomes a Galilean shear, and the ticks fall every 2.20 μs: about 23 before the ground, against 1.44 with relativity.
- **Linking:** click a muon in the 3D view to ring it; its decay or landing is ringed on the diagram. (Default: the tagged muon.)
- "?" swaps the diagram for a short how-to-read-it; the legend sits underneath.
- Shares the right-hand slot with the tour (hidden while the tour or the suspects board is open), and Compare keeps the muons' half clear of it.

Code: `src/spacetime.ts` (boosts, fits, simultaneity; tested in `src/spacetime.test.ts`: interval invariance, vertical muon worldline, contracted trip and depth, ground clock at βH/c, Galilean limit) and `src/ui/spacetimeView.ts` (canvas drawing).

Ideas left for later:
- A tour step that opens the diagram.
- Hover an event on the diagram to highlight the muon in 3D (the reverse link).
- At ultra-relativistic speeds the worldline, the muons' "now" line and the light line all crowd towards 45°. Colour separates them, but an optional "zoomed rapidity" view could spread them out.

## Phase 5: Visual overhaul of the 3D scene ✅

- [x] **Art direction**: `DESIGN.md` (colour roles, light, type, motion, honesty rules, credits)
- [x] **Real Earth**: NASA Blue Marble by day, Black Marble city lights on the night side only, sun glint on water, blue limb; a faint graticule kept as an overlay. Custom shader with inverse-transpose normals, so the lighting stays right on the squashed pancake. Old procedural dots and blob clouds removed.
- [x] **Landing site**: the globe is turned so the shower lands on Mount Washington, NH (Frisch & Smith's mountain). The sun sits high over it, with the terminator crossing the usual views.
- [x] **Altitude rings** at 5 and 10 km around the shower. They contract with everything else, and their labels give the height in the current frame (5 km becomes 316 m).
- [x] **Velocity arrows** hand over during a flip: "muons 0.998c ↓" in Earth's frame, "Earth 0.998c ↑" in the muons' frame. Hidden for the close-up cameras.
- [x] **Muon comet tails** that shrink to nothing in the muons' own frame (they're at rest there)
- [x] **Detector array** on the ground: panels flash yellow as muons land (with a Geiger-style tick when sound is on)
- [x] **Muon's-eye view** (camera button 5): what a muon would actually photograph. A cube map rendered from the muon's position in Earth's frame, remapped by relativistic aberration, tan(θ′/2) = tan(θ/2) ÷ √((1+β)/(1−β)). The Earth stays a round disc (Penrose–Terrell), 6.8° across instead of 173° at 0.998c, or 41″ at 1 TeV. The caption gives real-Earth numbers. Stable at 1 TeV thanks to the half-angle form. Tested in `physics.test.ts`.
- [x] **Post-processing**: 4× multisampled HDR target through the whole chain (antialiasing had been lost once post-processing went in); bloom retuned (strength 0.8, threshold 0.62) so the Earth never looks hazy
- [x] **Adaptive resolution**: pixel ratio steps between 1 and 1.75 to hold about 40–57 fps

Left for later:
- Doppler colour shift and brightening in the muon's-eye view (the caption says it's omitted)
- Let the muon's-eye camera look around, not only straight ahead
- A proper volumetric atmosphere-scattering shader (the shells are now sun-aware, which goes a long way)

## Phase 6: UX, layout, accessibility, mobile ✅

Started from screenshots at real sizes. At 1280×720 the header wrapped and pushed the bottom of the HUD off-screen, and the camera buttons wrapped on top of the gauge. At 1024×768 the bottom row wrapped over the left-hand cards. On phones the camera buttons squashed together and the flatness meter was hidden.

Layout:
- [x] The stage height follows the measured header height (no more fixed 84 px guess)
- [x] Laptops (≤1400 px): header strapline and keyboard hints dropped, short camera labels (Ride, Ground)
- [x] ≤1180 px: short header labels (Diagram, Alternatives, Tour); frame blurb hidden; bottom row becomes clocks | counts with the control bar full width underneath
- [x] Short screens (≤820 px tall): everything tightened vertically
- [x] Phones: frame switch shares the full width, camera buttons scroll sideways, flatness meter shown as a compact row, energy slider on its own line
- [x] Checked with an automated panel-overlap test at 1920×1080, 1280×720, 1180×820, 1024×768, 860×1024 (touch) and 390×844 (touch): no overlaps

Interaction:
- [x] **Run scrubber** under the clocks: drag to any moment of the trip (pauses); follows the run while playing; screen readers hear Earth time, muon time and the counts
- [x] **Double-click / double-tap** the scene to flip frames (guarded so a double-tap doesn't flip twice)
- [x] **Clean view (H)** hides the secondary panels, leaving the trip-lasts card, frame switch and controls
- [x] **Help (? or the ? button)**: a native modal dialog with every shortcut and gesture; global shortcuts are paused while it's open

Accessibility:
- [x] Screen-reader narration (polite live region) on frame changes, energy changes (debounced) and relativity, plus a running description of the scene as the 3D canvas's label; run results were already announced
- [x] The muon's-eye caption no longer re-announces every frame
- [x] Reduced motion: runs start paused, flips and camera moves snap, no pulsing ring (CSS animations were already off)
- [x] Clean accessible names on the camera buttons; sensible Tab order (header → frame switch → cameras → scrubber → controls)

Performance and polish:
- [x] Fonts self-hosted (@fontsource Inter and Space Grotesk), no Google Fonts request; 3D labels redraw once fonts load
- [x] Modest hardware (≤4 cores or touch-first): starts at pixel ratio 1 and a 512 px cube map for the muon's-eye view; adaptive resolution does the rest

Left for later:
- Test with real screen readers (VoiceOver, NVDA); so far checked via the accessibility tree and live-region text
- Real-device check on a phone GPU

## Phase 7: Polish and ship ✅

- [x] **Sound design**: everything goes through one master bus with a gentle limiter, and the Sound button is the single mute. Three voices: a whoosh for frame flips, a soft falling blip for decays, and a Geiger tick for detector hits (decays are quieter, so arrivals stand out). All procedural, no audio files.
- [x] **Graphics quality** (in the ? help panel, remembered between visits): Auto (adaptive resolution), High (full resolution), Low (pixel ratio 1, no glow, lighter muon's-eye view)
- [x] **Profiling**: `?fps` overlay with frame rate, resolution and the render mode
- [x] **Flat Earth certificate** (G, the Certificate button on the flatness card, or the Q.E.D. tour step): a 1600×900 PNG with a low-angle shot of the pancake Earth at the current energy, its width, thickness and ratio, an everyday comparison, and the fine print (valid for muons only; measured, not seen). Download, or share where the device supports sharing files.
- [x] **Test hooks**: `?seed`, `?t`, `?frame`, `?cam`, `?energy`, `?rel=0`, `?still` give deterministic, frozen scenes
- [x] **Browser tests** (Playwright): smoke tests of every mode, every tour step, the suspects board's verdicts, diagram, help, clean view, certificate and scrubber; layout tests at 8 sizes; screenshot comparisons of 6 frozen scenes (recorded per machine)
- [x] Fixed (found by the tests): the energy slider couldn't sit exactly on 0.998c (steps of 0.001 in log energy), so the HUD said 806 km where the tour said 805 km. It now snaps to its marked presets exactly.
- [x] Fixed: at 1200–1400 px the control bar squeezed the energy slider to nothing; laptops now get the two-row bottom layout with a full-width control bar
- [x] README: running, testing, URL parameters, credits
- Hosting: handled by Mike (`npm run build`, then upload `dist/`)

## Decisions

- Audience: general public. Real physics, not dumbed down.
- Framing: a tongue-in-cheek proof that the Earth is flat, valid in the muons' frame.
- Opens in free play; the tour is optional.
