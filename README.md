# The Earth is flat (if you're a muon)

An interactive 3D explainer of the **cosmic-ray muon paradox** in special relativity, built with **Three.js**, **TypeScript**, and **Vite**.

> Flip between Earth's frame (**time dilation**) and the muons' frame (**length contraction**, in which the Earth really is measured flat), test alternatives to relativity against real experiments, read the trip off a Lorentz-boosted spacetime diagram, and see what a muon would actually photograph.

![Side-by-side comparison of Earth's frame and the muons' frame](docs/screenshots/compare-frames.png)

---

## The Paradox

Cosmic rays hitting the upper atmosphere (~15 km up) create muons with a rest mean lifetime of only **2.20 μs** (`τ₀ = 2.1969811 μs`). Even at `0.998c`, Newtonian physics says a muon travels just **0.66 km** per lifetime—making the 15 km descent **22.8 lifetimes**, with survival odds of roughly **1 in 7.8 billion**. Yet detectors at sea level count muons arriving constantly.

Special relativity resolves the paradox with **one invariant count of muon lifetimes (1.44 lifetimes at `0.998c`)**, told in two different ways depending on your reference frame:

| Quantity (at `0.998c`, `E ≈ 1.67 GeV`, `γ ≈ 15.8`) | Earth's frame | Muons' frame |
|---|---|---|
| **Atmosphere depth** | `15.0 km` | `948 m` (`15 km ÷ γ`) |
| **Muon mean lifetime** | `34.8 μs` (`γτ₀`, dilated) | `2.20 μs` (`τ₀`, normal) |
| **Trip duration** | `50.1 μs` (Earth clocks) | `3.17 μs` (muon clocks) |
| **Trip in muon lifetimes** | **1.44** | **1.44** |
| **Earth shape along motion** | Round (`12,742 km` thick) | Contracted (`805 km` thick) |

At higher cosmic-ray energies (**1 TeV**, `γ ≈ 9,464`), the muons' frame measures the entire 12,742 km-wide Earth as only **1.35 km** thick—and the 15 km atmosphere as just **1.6 m** deep.

---

## Screenshots & Modes

### Earth's frame vs. Muons' frame
In **Earth's frame**, the 150 simulated muons stream downward through the full 15 km atmosphere while their internal clocks tick `γ` times slower. In **Compare** mode (above), both frames run side-by-side with the same 150 muons, identical random decay times, and one highlighted muon tracked in both halves.

![Earth's frame showing 15 km atmosphere and time-dilated muons](docs/screenshots/earth-frame.png)

### 1 TeV "Pancake Earth"
Crank the energy slider up to **1.00 TeV** in the muons' frame and zoom out (`?frame=1&cam=planet&energy=1000`): Lorentz contraction along the direction of motion flattens the planet into a disc (`1 : 9,464` aspect ratio), and you can generate a **Certificate of Flatness** PNG (`G`) for the current muon energy.

![Earth contracted to 1.35 km thick in a 1 TeV muon's frame](docs/screenshots/pancake-earth.png)

### Muon's-eye view (Penrose–Terrell rotation)
**Measured** and **seen** are not the same thing. Switching to camera **5 — Muon's eye** renders relativistic optical aberration looking ahead: light from the approaching Earth bunches forward into a smaller disc (`6.8°` across at `0.998c` from `10.5 km` up), yet the Earth still photographs **round**, not flattened.

![Muon's-eye view showing relativistic aberration and a still-round Earth](docs/screenshots/muon-eye.png)

### Interactive Minkowski Spacetime Diagram
Press **`D`** to open the live spacetime diagram synchronized with the 3D simulation. It plots worldlines for the atmosphere and muons, decay events, the invariant **1-lifetime hyperbola**, light cones, and both frames' **"now" simultaneity lines at birth**—showing how the ground clock starts ahead by `βH/c` (`49.9 μs` at `0.998c`) in the muons' frame. Flipping frames applies a full Lorentz transformation (or a Galilean shear when relativity is toggled off).

![Spacetime diagram synced with the 3D scene](docs/screenshots/spacetime-diagram.png)

### "Could it be something else?" (Experimental Check)
Press **`S`** to test single-knob Newtonian alternatives—**Faster muons**, **Shorter distances**, or **Longer lifetime**—against two real experiments:
- **Frisch & Smith (1963)** — 408 of 563 speed-selected (`0.995c`) muons surviving the `1,907 m` drop down Mount Washington (*Am. J. Phys.* 31, 342)
- **Bailey et al. (1977)** — `64.4 μs` lifetime of muons at `γ = 29.33` in CERN's storage ring (*Nature* 268, 301)

Every single-knob tweak that fits the mountain count breaks another measurement; **Special Relativity** matches all five checks with zero free parameters.

![Suspects board testing alternatives to relativity against real measurements](docs/screenshots/alternatives-board.png)

---

## Features

- **Real-time 3D WebGL scene** with NASA *Blue Marble* / *Black Marble* Earth imagery, night-side city lights, selective ACES Filmic bloom, altitude rings, lifetime reach ticks, and electron/neutrino decay bursts
- **Three view modes**: Earth's frame (`0`), Muons' frame (`1`), and draggable split-screen **Compare** (`2`)
- **Five camera presets**: `Wide`, `Side`, `Ride along`, `From the ground`, and `Muon's eye` (plus `planet` via URL parameter or tour)
- **Energy range (`1 GeV` – `1 TeV`)**: logarithmic slider with presets for textbook `0.998c` (`1.67 GeV`), typical sea-level `4 GeV`, and `1 TeV`
- **Guided 10-step Tour (`T`)**: mock-serious proof that "the Earth is flat", spotlighting live HUD panels and ending with the relativistic fine print
- **Relativity toggle & Maths mode (`M`)**: switch off relativity to see Newtonian predictions (`22.8` lifetimes at `0.998c`) and display live formulas under every readout
- **Interactive scrubbing & muon selection**: scrub the Run timeline, click any muon in 3D to ring it across both frames and the spacetime diagram, or toggle procedural Web Audio sound effects

---

## Controls & Shortcuts

| Key | Action |
|---|---|
| `F` | Flip between Earth's frame and the muons' frame |
| `C` | Toggle side-by-side **Compare** mode (drag the centre handle) |
| `1` – `5` | Switch camera: Wide, Side, Ride along, From the ground, Muon's eye |
| `Space` | Play or pause the run |
| `M` | Toggle live **Maths** formulas on readouts |
| `D` | Open / close the **Spacetime diagram** |
| `S` | Open / close the **Alternatives** suspects board |
| `T` | Start / step through the guided **Tour** (`←` / `→` to navigate) |
| `G` | Open the **Certificate of flatness** generator (downloadable PNG) |
| `H` | Clean view (hide secondary panels) |
| `Esc` | Close the active panel or dialog |
| `?` | Open Help, shortcuts, and Graphics quality settings (`Auto` / `High` / `Low`) |

**Mouse & touch:** drag to orbit, scroll/pinch to zoom, double-click/double-tap the scene to flip frames, and click a muon to highlight it.

---

## URL Parameters

Useful for sharing specific states, testing, or capturing deterministic views:

| Parameter | Effect |
|---|---|
| `#tour-3` | Open the guided tour at step 3 (`1`–`10`) |
| `?frame=1` | `0` Earth's frame, `1` muons' frame, `2` compare |
| `?cam=planet` | `wide`, `side`, `rider`, `ground`, `planet`, or `seen` (muon's eye) |
| `?energy=1000` | Muon energy in GeV (`1` to `1000`) |
| `?rel=0` | Turn relativity off (Newtonian physics) |
| `?t=0.5` | Pause at fraction `0`–`1` of the descent |
| `?seed=7` | Deterministic PRNG seed for reproducible muon decays and starfield |
| `?still` | Freeze grain, easing, and resolution for deterministic screenshots |
| `?fps` | Show frame-rate and resolution overlay for profiling |

Example: `/?frame=1&cam=planet&energy=1000` opens directly on the 1 TeV pancake Earth.

---

## Getting Started

### Prerequisites
- **Node.js** `>= 22.12.0` (or `^20.19.0`; `vite@8` and `vitest@5` require Node 20.19+ / 22.12+)

### Install & Run

```sh
npm ci             # or npm install
npm run dev        # start dev server at http://localhost:5173
npm run build      # typecheck (tsc) + production static build into dist/
npm run preview    # serve the built dist/ bundle at http://localhost:4173
```

`dist/` is a self-contained static site using relative asset paths (`base: './'`) and can be hosted on any static file server.

---

## Tests

```sh
npm test                    # unit tests (physics, suspects, spacetime) via Vitest
npx playwright install chromium   # once, for browser tests
npm run test:e2e            # Playwright smoke + layout overlap checks across 8 viewports
npm run test:visual         # Playwright screenshot comparisons of frozen scenes
npm run test:visual:update  # re-record local screenshot baselines
npm run test:all            # run unit tests + all Playwright suites
```

Screenshot baselines depend on GPU/font rendering and are git-ignored (`tests/*-snapshots`). On headless machines without a GPU, run Playwright with `PW_SWIFTSHADER=1`.

---

## Project Layout

```text
index.html              Markup for stage, HUD, tour, suspects board, spacetime diagram, and dialogs
src/main.ts             App wiring, animation loop, URL parameters, and adaptive quality
src/physics.ts          Constants, relativistic accounts, decay sampling, and aberration math (tested)
src/suspects.ts         Single-knob Newtonian alternatives vs. Frisch–Smith & CERN data (tested)
src/spacetime.ts        Lorentz transformations, Galilean shear, and simultaneity math (tested)
src/params.ts           URL parameter parsing and seeded PRNG (mulberry32)
src/audio.ts            Procedural Web Audio synthesis
src/scene/              Three.js renderer, Earth, muons, detectors, rulers, annotations, cameras, muon's-eye view
src/ui/                 HUD, tour, suspects board, spacetime canvas, certificate generator, input, layout
public/textures/        Processed NASA Blue Marble / Black Marble textures
tests/                  Playwright smoke, responsive layout, and visual regression tests
docs/screenshots/       Screenshots used in this README
```

Visual rules and colour roles are documented in [DESIGN.md](DESIGN.md); architecture notes and build history are in [PLAN.md](PLAN.md).

---

## Credits & License

- **Earth imagery:** NASA Visible Earth *Blue Marble* and *Black Marble* (public domain)
- **Experimental data:** Frisch & Smith, *Am. J. Phys.* 31, 342 (1963); Bailey et al., *Nature* 268, 301 (1977)
- **Fonts:** Inter and Space Grotesk (SIL Open Font License), self-hosted via Fontsource
- **License:** [MIT](LICENSE)
