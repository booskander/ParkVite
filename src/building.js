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
  const width = half * spotSize.w + 6;
  const depth = laneGap + 2 * spotSize.d + 2;
  const slabThickness = 0.25;

  for (let f = 0; f <= floors; f++) {
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(width, slabThickness, depth),
      f === 0 ? CONCRETE_DARK : CONCRETE
    );
    slab.position.set(0, f * floorHeight - slabThickness / 2, 0);
    group.add(slab);
  }

  for (let f = 0; f < floors; f++) {
    const y = f * floorHeight + 0.005;
    const rowZ = (laneGap + spotSize.d) / 2;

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

    for (let i = -Math.floor(half / 2); i < Math.ceil(half / 2); i++) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.12), PAINT_YELLOW);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(i * spotSize.w, y, 0);
      group.add(dash);
    }
  }

  const colHeight = floors * floorHeight;
  const colGeom = new THREE.BoxGeometry(0.6, colHeight, 0.6);
  for (let col = -half / 2; col <= half / 2; col += 3) {
    for (const z of [-(laneGap / 2 + spotSize.d + 0.2), (laneGap / 2 + spotSize.d + 0.2)]) {
      const c = new THREE.Mesh(colGeom, CONCRETE);
      c.position.set(col * spotSize.w, colHeight / 2, z);
      group.add(c);
    }
  }

  const wallHeight = 1.0;
  const wallThickness = 0.15;
  const wallMat = CONCRETE;
  for (let f = 0; f < floors; f++) {
    const y = f * floorHeight + wallHeight / 2;
    const wallN = new THREE.Mesh(new THREE.BoxGeometry(width, wallHeight, wallThickness), wallMat);
    wallN.position.set(0, y, -depth / 2);
    group.add(wallN);
    const wallS = new THREE.Mesh(new THREE.BoxGeometry(width, wallHeight, wallThickness), wallMat);
    wallS.position.set(0, y, depth / 2);
    group.add(wallS);
    const wallWLeft = new THREE.Mesh(new THREE.BoxGeometry(wallThickness, wallHeight, depth / 2 - 2), wallMat);
    wallWLeft.position.set(-width / 2, y, -depth / 4 - 1);
    group.add(wallWLeft);
    const wallWRight = new THREE.Mesh(new THREE.BoxGeometry(wallThickness, wallHeight, depth / 2 - 2), wallMat);
    wallWRight.position.set(-width / 2, y, depth / 4 + 1);
    group.add(wallWRight);
  }

  for (let f = 0; f < floors - 1; f++) {
    const ramp = makeRamp(spotSize.d * 1.6, 3.0, floorHeight);
    ramp.position.set(width / 2 + 1, f * floorHeight, 0);
    group.add(ramp);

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

  const gate = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 4.0), PAINT_YELLOW);
  gate.rotation.x = -Math.PI / 2;
  gate.position.set(-width / 2 - 1.0, 0.01, depth / 2 - 4);
  group.add(gate);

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
  const long = new THREE.PlaneGeometry(t, d);
  const longA = new THREE.Mesh(long, PAINT_WHITE);
  longA.position.set(-w / 2, 0, 0);
  group.add(longA);
  const longB = longA.clone();
  longB.position.set(w / 2, 0, 0);
  group.add(longB);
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
