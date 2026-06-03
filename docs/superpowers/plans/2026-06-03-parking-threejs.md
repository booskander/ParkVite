# ParkEasy 3D — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Three.js single-page app that visualizes a 3-floor parking building with occupancy sensors, generated license plates, a live HUD dashboard, and floor-arrow guidance to free spots.

**Architecture:** Vanilla Three.js (r160) + Vite. A `ParkingLot` data model is the single source of truth; the 3D scene and DOM HUD both subscribe to its events. Free-fly camera via `PointerLockControls` (a stock Three.js example). All meshes built from primitive geometries; license plates drawn to `CanvasTexture`. Vitest covers the data model and plate-generation logic; visuals are verified manually in the browser.

**Tech Stack:** Three.js r160, Vite 5, Vitest 1, vanilla JS (ES modules), HTML/CSS.

**Spec:** `docs/superpowers/specs/2026-06-03-parking-threejs-design.md`

---

## File map

| Path | Responsibility |
|---|---|
| `index.html` | Canvas + HUD overlay DOM shell |
| `package.json` | Deps + scripts |
| `vite.config.js` | Vite defaults |
| `src/main.js` | Boot: scene, renderer, lights, animation loop, wires everything together |
| `src/parking.js` | `ParkingLot` data model + event emitter (no Three.js imports) |
| `src/parking.test.js` | Vitest tests for the data model |
| `src/building.js` | Pure mesh factory: floors, ramps, columns, walls, painted markings |
| `src/car.js` | `createCar`, `generatePlate`, `makePlateTexture` |
| `src/car.test.js` | Vitest tests for `generatePlate` |
| `src/controls.js` | `PointerLockControls` wrapper + WASD/Shift/Space/C key handling |
| `src/guidance.js` | `GuidanceSystem`: animated emissive arrows toward a target spot |
| `src/hud.js` | DOM HUD: counters, buttons, LPR log; subscribes to lot events |
| `src/style.css` | HUD styling |

---

### Task 0: Project scaffold

**Files:**
- Create: `package.json`, `vite.config.js`, `index.html`, `src/main.js`, `src/style.css`, `.gitignore`

- [ ] **Step 1: Initialize git**

The project folder isn't a git repo yet. Run:

```powershell
git init
```

Expected: `Initialized empty Git repository in C:/Users/Skander/entreprenariat/threejs/.git/`

- [ ] **Step 2: Initialize npm and install deps**

```powershell
npm init -y
npm install three
npm install -D vite vitest jsdom
```

- [ ] **Step 3: Add npm scripts**

Edit `package.json` so the `"scripts"` block reads:

```json
"scripts": {
  "dev": "vite",
  "build": "vite build",
  "preview": "vite preview",
  "test": "vitest run"
}
```

Also add `"type": "module"` at the top level if not already present.

- [ ] **Step 4: Create `.gitignore`**

```
node_modules
dist
.DS_Store
*.log
```

- [ ] **Step 5: Create `vite.config.js`**

```js
import { defineConfig } from 'vite';

export default defineConfig({
  root: '.',
  server: { port: 5173, open: true },
  test: {
    environment: 'jsdom',
  },
});
```

- [ ] **Step 6: Create `index.html`**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>ParkEasy 3D</title>
    <link rel="stylesheet" href="/src/style.css" />
  </head>
  <body>
    <canvas id="scene"></canvas>
    <div id="hud"></div>
    <div id="lock-overlay">
      <div class="lock-card">
        <h1>ParkEasy 3D</h1>
        <p>Click to enter</p>
        <p class="hint">WASD move &middot; Mouse look &middot; Shift boost &middot; Space / C up/down &middot; Esc release</p>
      </div>
    </div>
    <script type="module" src="/src/main.js"></script>
  </body>
</html>
```

- [ ] **Step 7: Create `src/style.css`**

```css
* { box-sizing: border-box; }
html, body { margin: 0; height: 100%; background: #0c0d10; color: #e6e7eb; font-family: ui-sans-serif, system-ui, sans-serif; overflow: hidden; }
canvas#scene { display: block; width: 100vw; height: 100vh; }
#hud { position: fixed; inset: 0; pointer-events: none; z-index: 20; }
#hud .panel { pointer-events: auto; background: rgba(15,16,20,0.78); backdrop-filter: blur(6px); border: 1px solid rgba(255,255,255,0.08); border-radius: 10px; padding: 12px 14px; }
#hud .top-left { position: absolute; top: 16px; left: 16px; min-width: 220px; }
#hud .top-left h2 { margin: 0 0 8px; font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase; color: #9aa0aa; }
#hud .floor-row { display: flex; justify-content: space-between; font-variant-numeric: tabular-nums; padding: 3px 0; font-size: 14px; }
#hud .floor-row .count { color: #22c55e; }
#hud .buttons { position: absolute; bottom: 22px; left: 50%; transform: translateX(-50%); display: flex; gap: 8px; }
#hud .buttons button { font: inherit; font-size: 13px; padding: 8px 14px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.12); background: rgba(30,32,40,0.85); color: #e6e7eb; cursor: pointer; }
#hud .buttons button:hover { background: rgba(55,60,75,0.95); }
#hud .lpr-log { position: absolute; top: 16px; right: 16px; width: 280px; max-height: 60vh; overflow: hidden; }
#hud .lpr-log h2 { margin: 0 0 8px; font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase; color: #9aa0aa; }
#hud .lpr-entry { font-size: 12px; padding: 4px 0; border-top: 1px solid rgba(255,255,255,0.06); font-family: ui-monospace, monospace; }
#hud .lpr-entry:first-of-type { border-top: none; }
#lock-overlay { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; background: rgba(8,9,12,0.72); backdrop-filter: blur(4px); transition: opacity 200ms; z-index: 10; }
#lock-overlay.hidden { opacity: 0; pointer-events: none; }
.lock-card { text-align: center; padding: 26px 36px; border-radius: 14px; background: rgba(20,22,28,0.85); border: 1px solid rgba(255,255,255,0.08); }
.lock-card h1 { margin: 0 0 6px; font-size: 22px; }
.lock-card .hint { color: #9aa0aa; font-size: 12px; margin-top: 10px; }
```

- [ ] **Step 8: Create stub `src/main.js`**

```js
console.log('ParkEasy 3D booting...');
```

- [ ] **Step 9: Verify dev server starts**

```powershell
npm run dev
```

Expected: Vite prints a local URL (http://localhost:5173). Open it — you should see the centered "Click to enter" card on a dark background, no errors in the browser console. Stop the dev server (Ctrl+C).

- [ ] **Step 10: Commit**

```powershell
git add .
git commit -m "chore: scaffold Vite + Three.js project shell"
```

---

### Task 1: ParkingLot data model (TDD)

**Files:**
- Create: `src/parking.js`
- Create: `src/parking.test.js`

Layout convention used everywhere below: 3 floors numbered 0..2. Each floor has 24 spots numbered 0..23. Spots 0..11 are the "north" row, 12..23 are the "south" row. Spot IDs are strings `"f{floor}-s{index}"`.

- [ ] **Step 1: Write failing tests**

Create `src/parking.test.js`:

```js
import { describe, it, expect, vi } from 'vitest';
import { ParkingLot } from './parking.js';

describe('ParkingLot', () => {
  it('generates 3 floors * 24 spots = 72 spots, all free at start', () => {
    const lot = new ParkingLot({ floors: 3, spotsPerFloor: 24 });
    expect(lot.spots.length).toBe(72);
    expect(lot.spots.every((s) => !s.isOccupied)).toBe(true);
    expect(lot.freeCount()).toBe(72);
  });

  it('positions north-row spots with negative z and south-row spots with positive z', () => {
    const lot = new ParkingLot({ floors: 1, spotsPerFloor: 24 });
    const north = lot.spots.find((s) => s.indexInFloor === 0);
    const south = lot.spots.find((s) => s.indexInFloor === 12);
    expect(north.position.z).toBeLessThan(0);
    expect(south.position.z).toBeGreaterThan(0);
  });

  it('stacks floors vertically by floorHeight', () => {
    const lot = new ParkingLot({ floors: 3, spotsPerFloor: 24, floorHeight: 3 });
    const f0 = lot.spots.find((s) => s.floor === 0);
    const f2 = lot.spots.find((s) => s.floor === 2);
    expect(f2.position.y - f0.position.y).toBeCloseTo(6);
  });

  it('addCarRandom occupies a free spot and emits carAdded', () => {
    const lot = new ParkingLot({ floors: 1, spotsPerFloor: 24 });
    const spy = vi.fn();
    lot.on('carAdded', spy);
    const result = lot.addCarRandom();
    expect(result).not.toBeNull();
    expect(result.spot.isOccupied).toBe(true);
    expect(result.spot.car).toBe(result.car);
    expect(lot.freeCount()).toBe(23);
    expect(spy).toHaveBeenCalledOnce();
  });

  it('addCarRandom returns null when full and does not emit', () => {
    const lot = new ParkingLot({ floors: 1, spotsPerFloor: 2 });
    lot.addCarRandom();
    lot.addCarRandom();
    const spy = vi.fn();
    lot.on('carAdded', spy);
    expect(lot.addCarRandom()).toBeNull();
    expect(spy).not.toHaveBeenCalled();
  });

  it('removeLast undoes the most recent add and emits carRemoved', () => {
    const lot = new ParkingLot({ floors: 1, spotsPerFloor: 24 });
    const { spot } = lot.addCarRandom();
    const spy = vi.fn();
    lot.on('carRemoved', spy);
    const removed = lot.removeLast();
    expect(removed.spot).toBe(spot);
    expect(spot.isOccupied).toBe(false);
    expect(spot.car).toBeNull();
    expect(lot.freeCount()).toBe(24);
    expect(spy).toHaveBeenCalledOnce();
  });

  it('removeLast returns null when nothing to remove', () => {
    const lot = new ParkingLot({ floors: 1, spotsPerFloor: 24 });
    expect(lot.removeLast()).toBeNull();
  });

  it('fill(ratio) brings occupancy close to the ratio', () => {
    const lot = new ParkingLot({ floors: 1, spotsPerFloor: 24 });
    lot.fill(0.5);
    expect(lot.spots.filter((s) => s.isOccupied).length).toBe(12);
  });

  it('fill never exceeds capacity', () => {
    const lot = new ParkingLot({ floors: 1, spotsPerFloor: 4 });
    lot.fill(2.0);
    expect(lot.spots.filter((s) => s.isOccupied).length).toBe(4);
  });

  it('empty() removes all cars and emits one carRemoved per car', () => {
    const lot = new ParkingLot({ floors: 1, spotsPerFloor: 24 });
    lot.fill(0.5);
    const spy = vi.fn();
    lot.on('carRemoved', spy);
    lot.empty();
    expect(lot.freeCount()).toBe(24);
    expect(spy).toHaveBeenCalledTimes(12);
  });

  it('freeCountByFloor returns per-floor counts', () => {
    const lot = new ParkingLot({ floors: 3, spotsPerFloor: 24 });
    lot.spots[0].isOccupied = true; // floor 0
    lot.spots[24].isOccupied = true; // floor 1
    lot.spots[25].isOccupied = true; // floor 1
    expect(lot.freeCountByFloor()).toEqual([23, 22, 24]);
  });

  it('findNearestFreeFromGate returns a free spot when one exists', () => {
    const lot = new ParkingLot({ floors: 3, spotsPerFloor: 24 });
    lot.fill(0.5);
    const spot = lot.findNearestFreeFromGate();
    expect(spot).not.toBeNull();
    expect(spot.isOccupied).toBe(false);
  });

  it('findNearestFreeFromGate returns null when full', () => {
    const lot = new ParkingLot({ floors: 1, spotsPerFloor: 2 });
    lot.addCarRandom();
    lot.addCarRandom();
    expect(lot.findNearestFreeFromGate()).toBeNull();
  });
});
```

- [ ] **Step 2: Run tests, confirm they fail**

```powershell
npm test
```

Expected: All 12 tests fail with "ParkingLot is not a constructor" or similar.

- [ ] **Step 3: Implement `ParkingLot`**

Create `src/parking.js`:

```js
const GATE_POSITION = { x: -22, y: 0, z: 12 }; // near floor 0, south side

export class ParkingLot {
  constructor({ floors = 3, spotsPerFloor = 24, floorHeight = 3, spotSize = { w: 2.5, d: 5 }, laneGap = 6 } = {}) {
    this.floors = floors;
    this.spotsPerFloor = spotsPerFloor;
    this.floorHeight = floorHeight;
    this.spots = [];
    this.history = []; // stack of spot ids for removeLast
    this.listeners = new Map(); // event -> Set<fn>

    const half = spotsPerFloor / 2; // 12 per row
    const rowZ = (laneGap + spotSize.d) / 2; // center of each row from middle
    for (let f = 0; f < floors; f++) {
      for (let i = 0; i < spotsPerFloor; i++) {
        const isNorth = i < half;
        const col = isNorth ? i : i - half;
        const x = (col - (half - 1) / 2) * spotSize.w;
        const z = isNorth ? -rowZ : rowZ;
        const y = f * floorHeight;
        // Car geometry's long axis is along +x by default, so rotate by ±π/2
        // to point nose-in toward the outer wall (away from the lane).
        // North row (z<0) noses point -z; south row (z>0) noses point +z.
        this.spots.push({
          id: `f${f}-s${i}`,
          floor: f,
          indexInFloor: i,
          position: { x, y, z },
          rotationY: isNorth ? -Math.PI / 2 : Math.PI / 2,
          isOccupied: false,
          car: null,
        });
      }
    }
  }

  on(event, fn) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event).add(fn);
    return () => this.listeners.get(event).delete(fn);
  }

  emit(event, payload) {
    const set = this.listeners.get(event);
    if (set) for (const fn of set) fn(payload);
  }

  freeCount() {
    return this.spots.reduce((n, s) => n + (s.isOccupied ? 0 : 1), 0);
  }

  freeCountByFloor() {
    const counts = new Array(this.floors).fill(0);
    for (const s of this.spots) if (!s.isOccupied) counts[s.floor]++;
    return counts;
  }

  addCarRandom() {
    const free = this.spots.filter((s) => !s.isOccupied);
    if (free.length === 0) return null;
    const spot = free[Math.floor(Math.random() * free.length)];
    const car = { id: `car-${Date.now()}-${Math.floor(Math.random() * 1000)}`, plate: null, color: null };
    spot.isOccupied = true;
    spot.car = car;
    this.history.push(spot.id);
    this.emit('carAdded', { spot, car });
    this.emit('spotChanged', spot);
    return { spot, car };
  }

  removeLast() {
    const id = this.history.pop();
    if (!id) return null;
    const spot = this.spots.find((s) => s.id === id);
    if (!spot || !spot.isOccupied) return null;
    const car = spot.car;
    spot.isOccupied = false;
    spot.car = null;
    this.emit('carRemoved', { spot, car });
    this.emit('spotChanged', spot);
    return { spot, car };
  }

  fill(ratio) {
    const target = Math.min(this.spots.length, Math.floor(this.spots.length * ratio));
    while (this.spots.filter((s) => s.isOccupied).length < target) {
      if (!this.addCarRandom()) break;
    }
  }

  empty() {
    while (this.removeLast()) { /* loop */ }
  }

  findNearestFreeFromGate() {
    let best = null;
    let bestDist = Infinity;
    for (const s of this.spots) {
      if (s.isOccupied) continue;
      const dx = s.position.x - GATE_POSITION.x;
      const dy = s.position.y - GATE_POSITION.y;
      const dz = s.position.z - GATE_POSITION.z;
      const d = dx * dx + dy * dy * 4 + dz * dz; // weight vertical to prefer lower floors
      if (d < bestDist) { bestDist = d; best = s; }
    }
    return best;
  }
}

export const GATE = GATE_POSITION;
```

- [ ] **Step 4: Run tests, confirm all pass**

```powershell
npm test
```

Expected: 12 tests pass.

- [ ] **Step 5: Commit**

```powershell
git add src/parking.js src/parking.test.js
git commit -m "feat(parking): ParkingLot data model with events"
```

---

### Task 2: License-plate generator (TDD)

**Files:**
- Create: `src/car.js`
- Create: `src/car.test.js`

- [ ] **Step 1: Write failing tests**

Create `src/car.test.js`:

```js
import { describe, it, expect } from 'vitest';
import { generatePlate } from './car.js';

describe('generatePlate', () => {
  it('returns a 3-letter / 3-digit plate separated by a dash', () => {
    for (let i = 0; i < 100; i++) {
      const plate = generatePlate();
      expect(plate).toMatch(/^[A-Z]{3}-\d{3}$/);
    }
  });

  it('returns different plates on repeated calls (probabilistic)', () => {
    const set = new Set();
    for (let i = 0; i < 50; i++) set.add(generatePlate());
    expect(set.size).toBeGreaterThan(10);
  });
});
```

- [ ] **Step 2: Run tests, confirm they fail**

```powershell
npm test
```

Expected: Both tests fail with "generatePlate is not a function" or import error.

- [ ] **Step 3: Implement `generatePlate` + plate texture + `createCar`**

Create `src/car.js`:

```js
import * as THREE from 'three';

const LETTERS = 'ABCDEFGHIJKLMNPQRSTUVWXYZ';
const PALETTE = ['#e94e4e', '#4e8be9', '#f5b400', '#3aa55a', '#a259c4', '#e07a3b', '#2c2f36', '#dfe1e6'];

export function generatePlate() {
  let p = '';
  for (let i = 0; i < 3; i++) p += LETTERS[Math.floor(Math.random() * LETTERS.length)];
  p += '-';
  for (let i = 0; i < 3; i++) p += Math.floor(Math.random() * 10);
  return p;
}

export function pickColor() {
  return PALETTE[Math.floor(Math.random() * PALETTE.length)];
}

export function makePlateTexture(plate) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 80;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f1f3f6';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#1a1c20';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, canvas.width - 6, canvas.height - 6);
  ctx.fillStyle = '#1a1c20';
  ctx.font = 'bold 50px ui-monospace, "SF Mono", Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(plate, canvas.width / 2, canvas.height / 2 + 2);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCar({ color = pickColor(), plate = generatePlate() } = {}) {
  const group = new THREE.Group();
  group.userData = { color, plate };

  const bodyMat = new THREE.MeshStandardMaterial({ color, metalness: 0.4, roughness: 0.55 });
  const cabinMat = new THREE.MeshStandardMaterial({ color: 0x1a1c20, metalness: 0.2, roughness: 0.4, transparent: true, opacity: 0.85 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111114, roughness: 0.9 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.9, 1.8), bodyMat);
  chassis.position.y = 0.55;
  chassis.castShadow = true;
  group.add(chassis);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.7, 1.6), cabinMat);
  cabin.position.set(-0.1, 1.25, 0);
  group.add(cabin);

  const wheelGeom = new THREE.CylinderGeometry(0.35, 0.35, 0.3, 16);
  const wheelOffsets = [
    [1.3, 0.35, 0.85], [1.3, 0.35, -0.85],
    [-1.3, 0.35, 0.85], [-1.3, 0.35, -0.85],
  ];
  for (const [x, y, z] of wheelOffsets) {
    const w = new THREE.Mesh(wheelGeom, wheelMat);
    w.rotation.x = Math.PI / 2;
    w.position.set(x, y, z);
    group.add(w);
  }

  // license plate at the rear
  const plateGeom = new THREE.PlaneGeometry(0.7, 0.22);
  const plateMat = new THREE.MeshBasicMaterial({ map: makePlateTexture(plate) });
  const plateMesh = new THREE.Mesh(plateGeom, plateMat);
  plateMesh.position.set(-2.11, 0.55, 0);
  plateMesh.rotation.y = Math.PI / 2;
  group.add(plateMesh);

  return group;
}
```

- [ ] **Step 4: Run tests, confirm they pass**

```powershell
npm test
```

Expected: All 14 tests (Task 1 + Task 2) pass.

- [ ] **Step 5: Commit**

```powershell
git add src/car.js src/car.test.js
git commit -m "feat(car): plate generator, plate texture, and low-poly car mesh"
```

---

### Task 3: Three.js scene boot + lighting + resize

**Files:**
- Modify: `src/main.js`

- [ ] **Step 1: Replace `src/main.js` with the scene boot**

```js
import * as THREE from 'three';

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x14161c);
scene.fog = new THREE.Fog(0x14161c, 60, 180);

const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 500);
camera.position.set(-30, 6, 25);
camera.lookAt(0, 3, 0);

// Lighting
const hemi = new THREE.HemisphereLight(0xc8d4ff, 0x1a1a22, 0.55);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d8, 0.7);
sun.position.set(40, 60, 20);
scene.add(sun);

// Ground (just a wide dark plane for now so we have a reference)
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(400, 400),
  new THREE.MeshStandardMaterial({ color: 0x0e0f12, roughness: 1.0 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.01;
scene.add(ground);

// Resize
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Animation loop
const clock = new THREE.Clock();
function tick() {
  const dt = clock.getDelta();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
tick();
```

- [ ] **Step 2: Verify in the browser**

```powershell
npm run dev
```

Open the printed URL. Expected: a dark scene with a barely-visible dark ground plane and the "Click to enter" overlay on top. No errors in console. Stop server (Ctrl+C).

- [ ] **Step 3: Commit**

```powershell
git add src/main.js
git commit -m "feat(scene): renderer, lighting, ground plane, resize handler"
```

---

### Task 4: Building geometry

**Files:**
- Create: `src/building.js`
- Modify: `src/main.js`

- [ ] **Step 1: Create `src/building.js`**

```js
import * as THREE from 'three';

const CONCRETE = new THREE.MeshStandardMaterial({ color: 0x6c6f76, roughness: 0.92, metalness: 0.05 });
const CONCRETE_DARK = new THREE.MeshStandardMaterial({ color: 0x4b4e54, roughness: 0.95 });
const PAINT_YELLOW = new THREE.MeshStandardMaterial({ color: 0xf5b400, roughness: 0.6, emissive: 0x000000 });
const PAINT_WHITE = new THREE.MeshBasicMaterial({ color: 0xeef0f3 });
const RAILING = new THREE.MeshStandardMaterial({ color: 0xb44a2a, roughness: 0.5 });

/**
 * Builds the parking structure mesh and returns a Group.
 * Layout must match ParkingLot: 3 floors, 24 spots/floor, 2 rows of 12 (north/south),
 * central drive lane, ramp on the east short side (positive x).
 */
export function createBuilding({ floors = 3, spotsPerFloor = 24, floorHeight = 3, spotSize = { w: 2.5, d: 5 }, laneGap = 6 } = {}) {
  const group = new THREE.Group();

  const half = spotsPerFloor / 2;
  const width = half * spotSize.w + 6; // spots width + padding (x axis)
  const depth = laneGap + 2 * spotSize.d + 2; // both rows + lane + padding (z axis)
  const slabThickness = 0.25;

  // Slabs (floors) + ceiling above the top floor
  for (let f = 0; f <= floors; f++) {
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(width, slabThickness, depth),
      f === 0 ? CONCRETE_DARK : CONCRETE
    );
    slab.position.set(0, f * floorHeight - slabThickness / 2, 0);
    group.add(slab);
  }

  // Painted spot outlines + lane stripes on each driving floor (0..floors-1)
  for (let f = 0; f < floors; f++) {
    const y = f * floorHeight + 0.005;
    const rowZ = (laneGap + spotSize.d) / 2;

    // Spot outlines for both rows
    for (let row = 0; row < 2; row++) {
      const isNorth = row === 0;
      for (let col = 0; col < half; col++) {
        const x = (col - (half - 1) / 2) * spotSize.w;
        const z = isNorth ? -rowZ : rowZ;
        const outline = makeSpotOutline(spotSize.w * 0.95, spotSize.d * 0.95);
        outline.rotation.x = -Math.PI / 2;
        outline.position.set(x, y, z);
        group.add(outline);
      }
    }

    // Central lane dashed line
    for (let i = -Math.floor(half / 2); i < Math.ceil(half / 2); i++) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.12), PAINT_YELLOW);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(i * spotSize.w, y, 0);
      group.add(dash);
    }
  }

  // Columns: a grid at the edges of the spot rows
  const colHeight = floors * floorHeight;
  const colGeom = new THREE.BoxGeometry(0.6, colHeight, 0.6);
  for (let col = -half / 2; col <= half / 2; col += 3) {
    for (const z of [-(laneGap / 2 + spotSize.d + 0.2), (laneGap / 2 + spotSize.d + 0.2)]) {
      const c = new THREE.Mesh(colGeom, CONCRETE);
      c.position.set(col * spotSize.w, colHeight / 2, z);
      group.add(c);
    }
  }

  // Half-walls around the perimeter (skip the east short side where the ramp is)
  const wallHeight = 1.0;
  const wallThickness = 0.15;
  const wallMat = CONCRETE;
  for (let f = 0; f < floors; f++) {
    const y = f * floorHeight + wallHeight / 2;
    // North wall (negative z)
    const wallN = new THREE.Mesh(new THREE.BoxGeometry(width, wallHeight, wallThickness), wallMat);
    wallN.position.set(0, y, -depth / 2);
    group.add(wallN);
    // South wall (positive z)
    const wallS = new THREE.Mesh(new THREE.BoxGeometry(width, wallHeight, wallThickness), wallMat);
    wallS.position.set(0, y, depth / 2);
    group.add(wallS);
    // West short side (negative x) — has the entry gate, so split into two pieces
    const wallWLeft = new THREE.Mesh(new THREE.BoxGeometry(wallThickness, wallHeight, depth / 2 - 2), wallMat);
    wallWLeft.position.set(-width / 2, y, -depth / 4 - 1);
    group.add(wallWLeft);
    const wallWRight = new THREE.Mesh(new THREE.BoxGeometry(wallThickness, wallHeight, depth / 2 - 2), wallMat);
    wallWRight.position.set(-width / 2, y, depth / 4 + 1);
    group.add(wallWRight);
  }

  // Ramp on the east short side connecting floors
  for (let f = 0; f < floors - 1; f++) {
    const ramp = makeRamp(spotSize.d * 1.6, 3.0, floorHeight);
    ramp.position.set(width / 2 + 1, f * floorHeight, 0);
    group.add(ramp);

    // Railings along the outer edge of the ramp
    for (const sign of [-1, 1]) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(spotSize.d * 1.6, 0.05, 0.08),
        RAILING
      );
      rail.position.set(width / 2 + 1, f * floorHeight + floorHeight / 2 + 0.7, sign * 1.55);
      rail.rotation.z = Math.atan2(floorHeight, spotSize.d * 1.6);
      group.add(rail);
    }
  }

  // Entry gate marker (a yellow stripe at the west short side, ground floor)
  const gate = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 4.0), PAINT_YELLOW);
  gate.rotation.x = -Math.PI / 2;
  gate.position.set(-width / 2 - 1.0, 0.01, depth / 2 - 4);
  group.add(gate);

  // Soft interior lights (one per floor at the center)
  for (let f = 0; f < floors; f++) {
    const light = new THREE.PointLight(0xffeaa6, 0.55, 38, 1.6);
    light.position.set(0, f * floorHeight + floorHeight - 0.5, 0);
    group.add(light);
  }

  group.userData = { width, depth, floorHeight };
  return group;
}

function makeSpotOutline(w, d) {
  const t = 0.05;
  const group = new THREE.Group();
  // Two long edges
  const long = new THREE.PlaneGeometry(t, d);
  const longA = new THREE.Mesh(long, PAINT_WHITE);
  longA.position.set(-w / 2, 0, 0);
  group.add(longA);
  const longB = longA.clone();
  longB.position.set(w / 2, 0, 0);
  group.add(longB);
  // One short edge (back of spot)
  const short = new THREE.PlaneGeometry(w, t);
  const shortA = new THREE.Mesh(short, PAINT_WHITE);
  shortA.position.set(0, 0, -d / 2);
  group.add(shortA);
  return group;
}

function makeRamp(length, width, rise) {
  const group = new THREE.Group();
  const slope = new THREE.Mesh(
    new THREE.BoxGeometry(length, 0.2, width),
    CONCRETE_DARK
  );
  slope.position.set(0, rise / 2, 0);
  slope.rotation.z = -Math.atan2(rise, length);
  group.add(slope);
  return group;
}
```

- [ ] **Step 2: Wire it into `src/main.js`**

Add this import at the top of `src/main.js`:

```js
import { createBuilding } from './building.js';
```

And add this block after the ground mesh is added to the scene:

```js
const building = createBuilding({ floors: 3, spotsPerFloor: 24, floorHeight: 3 });
scene.add(building);
```

- [ ] **Step 3: Verify in the browser**

```powershell
npm run dev
```

Expected: you see a 3-floor parking structure with slabs, columns, half-walls, painted spot outlines, and a ramp on one side. Camera is positioned so the building is visible. Stop server.

- [ ] **Step 4: Commit**

```powershell
git add src/building.js src/main.js
git commit -m "feat(building): procedural 3-floor parking structure"
```

---

### Task 5: Sensor pucks per spot, reacting to lot state

**Files:**
- Modify: `src/main.js`

- [ ] **Step 1: Add sensor puck management to `src/main.js`**

Add these imports near the top:

```js
import { ParkingLot } from './parking.js';
```

Then add this block after `scene.add(building);`:

```js
const lot = new ParkingLot({ floors: 3, spotsPerFloor: 24, floorHeight: 3 });

const PUCK_FREE = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x14532d, emissiveIntensity: 0.85, roughness: 0.5 });
const PUCK_OCCUPIED = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x7f1d1d, emissiveIntensity: 0.85, roughness: 0.5 });
const puckGeom = new THREE.CylinderGeometry(0.18, 0.18, 0.08, 16);
const puckMeshes = new Map(); // spot.id -> Mesh

for (const spot of lot.spots) {
  const puck = new THREE.Mesh(puckGeom, PUCK_FREE);
  // Puck sits at the head of the spot (nose-end of where the car parks):
  // further from the lane, closer to the outer wall.
  const headOffset = spot.position.z < 0 ? -2.0 : 2.0;
  puck.position.set(spot.position.x, spot.position.y + 0.05, spot.position.z + headOffset);
  scene.add(puck);
  puckMeshes.set(spot.id, puck);
}

function updatePuck(spot) {
  const mesh = puckMeshes.get(spot.id);
  if (mesh) mesh.material = spot.isOccupied ? PUCK_OCCUPIED : PUCK_FREE;
}

lot.on('spotChanged', updatePuck);
```

Also: for now, add a temporary line so you can verify the sensors flip without the HUD yet — add this just before `tick()`:

```js
// TEMP: smoke test sensor updates (remove in Task 8)
window.lot = lot;
```

- [ ] **Step 2: Verify in the browser**

```powershell
npm run dev
```

Expected: 72 small green emissive pucks visible inside the building, one per spot. Open the browser DevTools console and run:

```js
lot.addCarRandom();
```

Expected: one of the 72 pucks turns red. Run `lot.empty()` and they all return to green. Stop server.

- [ ] **Step 3: Commit**

```powershell
git add src/main.js
git commit -m "feat(sensors): per-spot occupancy pucks reacting to lot events"
```

---

### Task 6: Car meshes appearing/disappearing with lot events

**Files:**
- Modify: `src/main.js`

- [ ] **Step 1: Wire car meshes into `src/main.js`**

Add this import near the top:

```js
import { createCar, generatePlate, pickColor } from './car.js';
```

Add this block after the sensor-puck setup:

```js
const carMeshes = new Map(); // spot.id -> Group

lot.on('carAdded', ({ spot, car }) => {
  // Generate visuals at add-time so the LPR event has real data
  car.plate = generatePlate();
  car.color = pickColor();
  const mesh = createCar({ plate: car.plate, color: car.color });
  mesh.position.set(spot.position.x, spot.position.y, spot.position.z);
  mesh.rotation.y = spot.rotationY;
  scene.add(mesh);
  carMeshes.set(spot.id, mesh);
});

lot.on('carRemoved', ({ spot }) => {
  const mesh = carMeshes.get(spot.id);
  if (mesh) {
    scene.remove(mesh);
    mesh.traverse((o) => { if (o.material && o.material.map) o.material.map.dispose(); });
    carMeshes.delete(spot.id);
  }
});
```

- [ ] **Step 2: Verify in the browser**

```powershell
npm run dev
```

In the DevTools console:

```js
lot.addCarRandom();
lot.fill(0.5);
lot.empty();
```

Expected: cars appear inside occupied spots correctly aligned (facing the drive lane), with visible colored bodies and small license plates on the rear. `empty()` removes them all and pucks return to green. Stop server.

- [ ] **Step 3: Commit**

```powershell
git add src/main.js
git commit -m "feat(cars): spawn/despawn car meshes on lot events"
```

---

### Task 7: Free-fly camera with PointerLockControls

**Files:**
- Create: `src/controls.js`
- Modify: `src/main.js`

- [ ] **Step 1: Create `src/controls.js`**

```js
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';

const SPEED = 12;       // m/s
const BOOST = 28;       // m/s with Shift
const VERT_SPEED = 10;  // m/s

export function setupControls(camera, domElement) {
  const controls = new PointerLockControls(camera, domElement);
  const keys = new Set();

  const onKeyDown = (e) => keys.add(e.code);
  const onKeyUp = (e) => keys.delete(e.code);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  // Click-to-lock + overlay toggling.
  // Attach to overlay because it sits on top of the canvas; also keep
  // a canvas handler as a fallback for clicks in non-overlay regions.
  const overlay = document.getElementById('lock-overlay');
  overlay?.addEventListener('click', () => controls.lock());
  domElement.addEventListener('click', () => controls.lock());
  controls.addEventListener('lock', () => overlay?.classList.add('hidden'));
  controls.addEventListener('unlock', () => overlay?.classList.remove('hidden'));

  // Forward dir from the controls
  const forward = { x: 0, y: 0, z: 0 };
  const right = { x: 0, y: 0, z: 0 };
  function update(dt) {
    if (!controls.isLocked) return;
    const speed = (keys.has('ShiftLeft') || keys.has('ShiftRight')) ? BOOST : SPEED;
    let mx = 0, mz = 0, my = 0;
    if (keys.has('KeyW')) mz += 1;
    if (keys.has('KeyS')) mz -= 1;
    if (keys.has('KeyA')) mx -= 1;
    if (keys.has('KeyD')) mx += 1;
    if (keys.has('Space')) my += 1;
    if (keys.has('KeyC')) my -= 1;
    if (mx !== 0 || mz !== 0) {
      const len = Math.hypot(mx, mz);
      mx /= len; mz /= len;
    }
    controls.moveForward(mz * speed * dt);
    controls.moveRight(mx * speed * dt);
    camera.position.y += my * VERT_SPEED * dt;

    // Clamp position to a generous bounding box so you can't lose the camera
    camera.position.x = Math.max(-80, Math.min(80, camera.position.x));
    camera.position.y = Math.max(0.5, Math.min(40, camera.position.y));
    camera.position.z = Math.max(-50, Math.min(50, camera.position.z));
  }

  return { controls, update };
}
```

- [ ] **Step 2: Wire into `src/main.js`**

Add this import:

```js
import { setupControls } from './controls.js';
```

After the camera is created and positioned, add:

```js
const { update: updateControls } = setupControls(camera, canvas);
```

And update the `tick()` function so it calls `updateControls(dt)`:

```js
function tick() {
  const dt = clock.getDelta();
  updateControls(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
```

- [ ] **Step 3: Verify in the browser**

```powershell
npm run dev
```

Expected: click the canvas — pointer is locked, overlay hides. WASD moves through the parking building, mouse looks around, Shift speeds you up, Space/C lift you between floors, Esc unlocks and the overlay returns. Stop server.

- [ ] **Step 4: Commit**

```powershell
git add src/controls.js src/main.js
git commit -m "feat(controls): WASD free-fly via PointerLockControls"
```

---

### Task 8: HUD (counters, buttons, LPR log)

**Files:**
- Create: `src/hud.js`
- Modify: `src/main.js`

- [ ] **Step 1: Create `src/hud.js`**

```js
const MAX_LOG = 5;

export function setupHUD(lot, { onReserve } = {}) {
  const root = document.getElementById('hud');
  root.innerHTML = `
    <div class="panel top-left" id="hud-floors">
      <h2>Occupancy</h2>
    </div>
    <div class="panel lpr-log" id="hud-lpr">
      <h2>LPR events</h2>
      <div class="entries"></div>
    </div>
    <div class="buttons" id="hud-buttons">
      <button data-action="add">+ Add car</button>
      <button data-action="remove">– Remove last</button>
      <button data-action="fill">Fill 50%</button>
      <button data-action="empty">Empty all</button>
      <button data-action="reserve">Reserve next free spot</button>
    </div>
  `;

  const floorsEl = document.getElementById('hud-floors');
  const entriesEl = root.querySelector('#hud-lpr .entries');

  function renderFloors() {
    const counts = lot.freeCountByFloor();
    const total = counts.reduce((a, b) => a + b, 0);
    const rows = counts.map((c, i) => `
      <div class="floor-row"><span>Floor ${i + 1}</span><span class="count">${c} / ${lot.spotsPerFloor} free</span></div>
    `).join('');
    floorsEl.innerHTML = `<h2>Occupancy</h2>${rows}
      <div class="floor-row" style="margin-top:6px;border-top:1px solid rgba(255,255,255,0.08);padding-top:6px">
        <span><strong>Total</strong></span><span class="count"><strong>${total} / ${lot.spots.length} free</strong></span>
      </div>`;
  }

  function logEvent(text) {
    const entry = document.createElement('div');
    entry.className = 'lpr-entry';
    entry.textContent = text;
    entriesEl.prepend(entry);
    while (entriesEl.children.length > MAX_LOG) entriesEl.lastChild.remove();
  }

  lot.on('spotChanged', renderFloors);
  lot.on('carAdded', ({ car, spot }) => {
    logEvent(`[LPR] Plate ${car.plate} detected at gate → Floor ${spot.floor + 1}`);
  });
  lot.on('carRemoved', ({ car, spot }) => {
    logEvent(`[exit] ${car.plate || 'unknown'} left Floor ${spot.floor + 1}`);
  });

  document.getElementById('hud-buttons').addEventListener('click', (e) => {
    const action = e.target?.dataset?.action;
    if (!action) return;
    switch (action) {
      case 'add': lot.addCarRandom(); break;
      case 'remove': lot.removeLast(); break;
      case 'fill': lot.fill(0.5); break;
      case 'empty': lot.empty(); break;
      case 'reserve': onReserve?.(); break;
    }
  });

  renderFloors();
}
```

- [ ] **Step 2: Wire into `src/main.js`**

Add this import:

```js
import { setupHUD } from './hud.js';
```

After the car-mesh wiring, add:

```js
setupHUD(lot, {
  onReserve: () => {
    // Filled in Task 9
    console.log('reserve clicked');
  },
});
```

Remove the `window.lot = lot;` smoke-test line from Task 5.

HUD is z-index 20 (above the z-10 overlay), so buttons stay clickable even before the user locks pointer. Clicking the dark overlay area locks pointer; clicking HUD buttons does not.

- [ ] **Step 3: Verify in the browser**

```powershell
npm run dev
```

Expected:
- Top-left shows `Floor 1: 24 / 24 free`, etc.
- Bottom-center button row visible.
- Click `+ Add car` 5 times → 5 sensors turn red, counters drop, 5 LPR entries appear top-right with generated plates.
- Click `Fill 50%` → counters jump to ~half free.
- Click `Empty all` → everything resets.

Stop server.

- [ ] **Step 4: Commit**

```powershell
git add src/hud.js src/main.js
git commit -m "feat(hud): live counters, action buttons, LPR event log"
```

---

### Task 9: Guidance arrows on the floor

**Files:**
- Create: `src/guidance.js`
- Modify: `src/main.js`

- [ ] **Step 1: Create `src/guidance.js`**

```js
import * as THREE from 'three';
import { GATE } from './parking.js';

const ARROW_COUNT = 12;
const ARROW_COLOR = 0x38bdf8;

export class GuidanceSystem {
  constructor(scene) {
    this.scene = scene;
    this.arrows = [];
    this.targetSpotId = null;
    this.t = 0;
  }

  showArrowsTo(spot) {
    this.clear();
    this.targetSpotId = spot.id;

    const start = { x: GATE.x, y: spot.position.y + 0.02, z: GATE.z };
    const end = { x: spot.position.x, y: spot.position.y + 0.02, z: spot.position.z };

    for (let i = 0; i < ARROW_COUNT; i++) {
      const t = (i + 1) / (ARROW_COUNT + 1);
      const x = start.x + (end.x - start.x) * t;
      const z = start.z + (end.z - start.z) * t;
      const arrow = makeArrow();
      arrow.position.set(x, start.y + (end.y - start.y) * t, z);
      arrow.rotation.y = Math.atan2(end.x - start.x, end.z - start.z);
      arrow.userData.phase = i;
      this.scene.add(arrow);
      this.arrows.push(arrow);
    }
  }

  clear() {
    for (const a of this.arrows) {
      this.scene.remove(a);
      a.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    }
    this.arrows = [];
    this.targetSpotId = null;
  }

  update(dt) {
    this.t += dt;
    for (const a of this.arrows) {
      const phase = a.userData.phase ?? 0;
      const pulse = 0.5 + 0.5 * Math.sin(this.t * 4 - phase * 0.6);
      a.children[0].material.emissiveIntensity = 0.4 + 1.2 * pulse;
      a.position.y += Math.sin(this.t * 6 - phase) * 0.0005;
    }
  }
}

function makeArrow() {
  const group = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.6);
  shape.lineTo(0.45, -0.2);
  shape.lineTo(0.18, -0.2);
  shape.lineTo(0.18, -0.6);
  shape.lineTo(-0.18, -0.6);
  shape.lineTo(-0.18, -0.2);
  shape.lineTo(-0.45, -0.2);
  shape.closePath();
  const geom = new THREE.ShapeGeometry(shape);
  const mat = new THREE.MeshStandardMaterial({
    color: ARROW_COLOR,
    emissive: ARROW_COLOR,
    emissiveIntensity: 0.8,
    transparent: true,
    opacity: 0.95,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.rotation.x = -Math.PI / 2;
  group.add(mesh);
  return group;
}
```

- [ ] **Step 2: Wire into `src/main.js`**

Add this import:

```js
import { GuidanceSystem } from './guidance.js';
```

Add this after the HUD setup is wired:

```js
const guidance = new GuidanceSystem(scene);

setupHUD(lot, {
  onReserve: () => {
    const spot = lot.findNearestFreeFromGate();
    if (!spot) return;
    guidance.showArrowsTo(spot);
  },
});
```

(Note: this replaces the previous `setupHUD` call from Task 8 — remove the old one.)

Also clear guidance if the targeted spot gets filled:

```js
lot.on('spotChanged', (spot) => {
  if (guidance.targetSpotId === spot.id && spot.isOccupied) {
    guidance.clear();
  }
});
```

Update the animation loop to drive guidance:

```js
function tick() {
  const dt = clock.getDelta();
  updateControls(dt);
  guidance.update(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
```

- [ ] **Step 3: Verify in the browser**

```powershell
npm run dev
```

Expected:
- Click `Reserve next free spot` → ~12 cyan arrows appear from the entry gate to a free spot, pulsing rhythmically.
- Click `+ Add car` enough times to fill that spot — arrows disappear automatically when the target is taken.
- Click `Reserve` again → arrows point to a different free spot.

Stop server.

- [ ] **Step 4: Commit**

```powershell
git add src/guidance.js src/main.js
git commit -m "feat(guidance): pulsing floor arrows pointing to the next free spot"
```

---

### Task 10: Full manual verification + polish

**Files:** none new — verification + tiny tweaks if needed.

- [ ] **Step 1: Run the test suite**

```powershell
npm test
```

Expected: all 14 tests pass.

- [ ] **Step 2: Run the dev server and walk through the spec checklist**

```powershell
npm run dev
```

Verify every item from the spec's testing section:

1. Building renders, all 3 floors visible, ramp connects them.
2. Click canvas → free-fly works through every floor with WASD/Space/C.
3. All 72 pucks start green; HUD shows `72 / 72 free`.
4. `+ Add car` × 5 → 5 random pucks turn red, counter shows `67 / 72 free`, 5 LPR entries in the right log.
5. `– Remove last` × 5 → all pucks back to green.
6. `Fill 50%` → ~36 pucks red, counter matches, HUD per-floor counts add up to the total.
7. `Empty all` → all pucks green again.
8. `Reserve next free spot` → glowing pulsing arrows visible on the floor pointing to a real free spot. They disappear when that spot gets filled.
9. Resize browser window → renderer adapts without stretching.
10. Esc unlocks pointer, overlay returns, click anywhere on the canvas → pointer locks again.

For each failure, fix it in the relevant module and re-verify.

- [ ] **Step 3: Build the production bundle to catch any import / asset bugs**

```powershell
npm run build
npm run preview
```

Expected: build completes with no errors, preview server starts and the app behaves identically.

- [ ] **Step 4: Commit any fixes from this task**

If any fixes were made:

```powershell
git add -A
git commit -m "chore: polish + verification pass"
```

If nothing changed, skip the commit.

---

## Summary of deliverables

After Task 10, the project at `C:\Users\Skander\entreprenariat\threejs` should contain:

- A working Vite dev setup (`npm run dev`) that boots a 3-floor parking building.
- 72 occupancy sensors that flip green ↔ red live.
- An `Add car` action that generates a license plate, drops a car into a random free spot, and logs an LPR event.
- A live per-floor + total occupancy HUD.
- A `Reserve` action that draws pulsing floor arrows from the gate to the nearest free spot.
- WASD + mouse free-fly camera through the structure.
- Vitest unit tests covering the data model and plate generator (14 tests).
- 11 logical git commits, one per task.
