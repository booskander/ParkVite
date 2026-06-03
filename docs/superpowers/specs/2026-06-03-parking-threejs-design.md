# ParkEasy 3D — Three.js Parking Building Simulation

**Date:** 2026-06-03
**Author:** Skander Hannachi
**Inspired by:** `Rapport_veille_2088988.pdf` (ParkEasy / ParkVite smart parking concept)

## Goal

Build a single-page Three.js application that visually simulates a multi-floor parking building and surfaces the headline features of the ParkEasy smart-parking concept (occupancy sensors, license-plate recognition, live dashboard, guidance to free spots). The app is a visual concept demo — not a functional product, not a driving simulator, no backend.

## Success criteria

- A 3-floor parking structure (~72 spaces) renders at 60 fps on a typical laptop.
- User can fly through every floor with WASD + mouse (free-fly camera).
- Each spot has a visible occupancy sensor (green free / red occupied) that updates in real time.
- HUD shows live free/total counter per floor.
- "Add car" makes a car appear in a random free spot, briefly displays a generated license plate ("LPR" demo), and flips the sensor red.
- "Reserve next free spot" highlights a target spot with glowing animated arrows on the floor pointing to it from the entry gate.
- Mass actions ("Fill 50%", "Empty all", "Remove last") work and keep the HUD + sensors consistent with the underlying state.

## Tech stack

- **Three.js r160+** via npm (uses standard `three/examples/jsm/controls/PointerLockControls.js` — no custom controls).
- **Vite** as dev server and bundler (vanilla JS, no framework).
- No external 3D assets — everything is procedurally generated from primitive geometries (`BoxGeometry`, `CylinderGeometry`, `PlaneGeometry`).
- License plates rendered to a `CanvasTexture` at runtime.
- DOM-based HUD overlay (regular HTML/CSS on top of the canvas) — simpler than a 3D HUD and easier to style.

Where a standard Three.js example or template fits, prefer it over custom code.

## File layout

```
threejs/
├── index.html              # canvas + HUD shell
├── package.json            # three, vite
├── vite.config.js
├── docs/superpowers/specs/ # this spec
└── src/
    ├── main.js             # scene, renderer, animation loop, wiring
    ├── building.js         # procedural floors, ramps, columns, walls
    ├── parking.js          # ParkingLot model: spots, occupancy, event emitter
    ├── car.js              # car mesh + canvas-texture license plate
    ├── controls.js         # PointerLockControls free-fly setup
    ├── guidance.js         # animated glowing arrows toward a target spot
    ├── hud.js              # DOM HUD: counters, buttons, LPR log
    └── style.css
```

### Unit responsibilities

- **`parking.js`** — single source of truth. Owns the list of spots (`{id, floor, position, rotation, isOccupied, car}`). Exposes `addCarRandom()`, `removeLast()`, `fill(ratio)`, `empty()`, `findNearestFreeFromGate()`, `reserve(spotId)`. Emits events: `spotChanged(spot)`, `carAdded(car, spot)`, `carRemoved(car, spot)`. Knows nothing about Three.js — pure data + math.
- **`building.js`** — pure rendering: given dimensions, produces a `THREE.Group` of meshes (floors, ramps, columns, half-walls, painted markings). Stateless after creation.
- **`car.js`** — `createCar({ color, plate })` returns a `THREE.Group`. `generatePlate()` returns `"ABC-123"`-style strings. `makePlateTexture(plate)` returns a `CanvasTexture`.
- **`controls.js`** — wraps `PointerLockControls`, owns the velocity vector, handles WASD / Shift / Space / C keys. Exposes `update(dt)` for the loop.
- **`guidance.js`** — `showArrowsTo(spot)` spawns a chain of arrow meshes along the path from the entry gate to a target spot, with a pulsing emissive shader-material. `clear()` removes them.
- **`hud.js`** — subscribes to `ParkingLot` events; updates per-floor counters and LPR log; wires button clicks to lot methods. Pure DOM, no Three.js.
- **`main.js`** — composes the above: creates scene, lighting, building, lot, controls, hud, guidance; runs the animation loop.

### Why these boundaries

`ParkingLot` being the source of truth means the 3D sensor pucks and the HUD counter both react to the same event. Adding a car is one call (`lot.addCarRandom()`); both UIs update from the same emit. No drift, no two-way sync.

`building.js` and `car.js` are pure mesh factories — they can be unit-tested or swapped without touching state code.

## Visual design

### Building

- 3 floors, each ~30 m (deep) × 50 m (wide), ceiling height 3 m.
- Two rows of **12 spots per floor** (24 / floor × 3 = **72 spaces total**), central drive lane between rows.
- One short side: a two-lane sloped ramp (~15% grade) connecting floors, with low railings.
- Concrete columns every ~8 m in a regular grid.
- Outer walls are waist-high (1 m) so the levels are visible from outside and natural light reaches the interior.
- Lane markings and spot outlines baked into the floor as a tiled texture or painted with thin emissive lines.
- Color palette: muted concrete grey, painted-yellow markings, painted-white spot outlines.

### Spots

- Each spot has a painted outline on the ground.
- Each spot has a **sensor puck** — a low cylinder (~15 cm tall, 20 cm radius) at the head of the spot. Material uses `MeshStandardMaterial` with `emissive` set to green (`#22c55e`) when free, red (`#ef4444`) when occupied. Emissive intensity ~0.6 to make them pop in the low-light interior.

### Cars

- Low-poly: a body (chassis box), a cabin (smaller box on top, slightly tinted windows), 4 wheels (small dark cylinders).
- Dimensions ~4 m × 1.8 m × 1.5 m to fit a ~5 m × 2.5 m spot.
- Random color from an 8-color palette.
- License plate: a small plane (~30 cm × 10 cm) mounted on the rear, textured with the plate string via `CanvasTexture`.

### Lighting

- Hemisphere light for overall ambient (sky-blue / concrete-grey).
- A handful of point lights inside each floor at column positions to suggest fluorescent fixtures.
- Renderer with `sRGB` output encoding and modest tone mapping for a clean look.

## Interactions

### Free-fly camera

- Click canvas → `PointerLockControls` locks pointer.
- Move: `W/A/S/D`. Up/down: `Space` / `C`. Boost: `Shift`.
- Look: mouse.
- Release: `Esc`.
- No collisions — fly through walls if you want. Keeps the demo simple.
- Movement clamped to a generous bounding box around the building so you can't lose the camera at infinity.

### HUD

- **Top-left panel** — per-floor counter:
  ```
  Floor 1   18 / 24 free
  Floor 2   22 / 24 free
  Floor 3   24 / 24 free
  Total     64 / 72 free
  ```
- **Bottom-center button row:**
  - `+ Add car` — pick a random free spot, log `[LPR] Plate ABC-123 detected at gate`, instantiate car in spot, flip sensor red.
  - `– Remove last` — reverse the most recent add.
  - `Fill 50%` — fill spots until ~50% occupancy.
  - `Empty all` — remove all cars.
  - `Reserve next free spot` — find nearest free spot from gate, run guidance arrows.
- **Right side** — LPR event log: last 5 events, newest on top, fades out old entries.
- **Center overlay** when pointer not locked: "Click to enter — WASD move, mouse look, Shift boost, Space/C up/down".

### Add-car flow (detail)

1. User clicks `+ Add car`.
2. `lot.addCarRandom()` picks a random free spot.
3. HUD shows `[LPR] Plate XYZ-789 detected at gate` for ~2 s.
4. A new car mesh is added to the scene, positioned directly in the chosen spot (no driving animation).
5. Spot's sensor puck flips to red. HUD counters refresh.

### Reserve flow (detail)

1. User clicks `Reserve next free spot`.
2. `lot.findNearestFreeFromGate()` returns a spot.
3. `guidance.showArrowsTo(spot)` spawns ~10 arrow meshes along a simple path (entry → ramp → spot), with a pulsing emissive animation in the loop.
4. Arrows stay until the user clicks the button again to clear, or until that spot becomes occupied.

## Out of scope

These are intentionally excluded to keep the demo focused:

- Driving physics, collisions, car AI.
- Real ANPR/LPR — plates are random strings only.
- Backend / persistence — refresh resets state.
- Mobile / touch controls.
- Sound effects.
- Loading / saving lot configurations.
- Multi-vehicle types (everything is a sedan-ish box).
- Payment, reservation backend, user accounts.

If any of these become interesting later, they're additive and don't conflict with the design.

## Error handling

- WebGL unavailable → show a plain text fallback in `index.html` instead of the canvas.
- Window resize → update camera aspect + renderer size on `resize` event.
- All other operations work on in-memory data — no I/O, no error paths to worry about.

## Testing

Manual verification in the browser before declaring done:

- Building renders, all 3 floors visible, ramp connects them.
- Fly through every floor without hitting render glitches.
- All 72 spots start green; counters show `72/72 free`.
- `Add car` × 5 → 5 random sensors turn red, counter shows `67/72 free`, LPR log shows 5 entries.
- `Remove last` × 5 → all back to green.
- `Fill 50%` → ~36 sensors red, counter matches.
- `Empty all` → all green.
- `Reserve next free spot` → arrows visible on floor, animate, point to a free spot.
- Resize browser window → renderer adapts, no stretching.

No automated test suite — this is a visual demo, and the verification value comes from looking at it.

## Open questions

None — design is ready to implement.
