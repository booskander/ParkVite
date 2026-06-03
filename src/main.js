import * as THREE from 'three';
import { createBuilding } from './building.js';
import { ParkingLot } from './parking.js';
import { createCar, generatePlate, pickColor } from './car.js';
import { setupControls } from './controls.js';
import { setupHUD } from './hud.js';
import { GuidanceSystem } from './guidance.js';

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

const { update: updateControls, controls } = setupControls(camera, canvas);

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

const building = createBuilding({ floors: 3, spotsPerFloor: 24, floorHeight: 3 });
scene.add(building);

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

const guidance = new GuidanceSystem(scene);

const lockOverlay = document.getElementById('lock-overlay');
setupHUD(lot, {
  onReserve: () => {
    const spot = lot.findNearestFreeFromGate();
    if (!spot) return;
    guidance.showArrowsTo(spot);
  },
  onMenuOpen: () => {
    controls.unlock();
    lockOverlay?.classList.add('hidden');
  },
  onMenuClose: () => {
    if (!controls.isLocked) lockOverlay?.classList.remove('hidden');
  },
});

// Clear guidance if the targeted spot gets filled
lot.on('spotChanged', (spot) => {
  if (guidance.targetSpotId === spot.id && spot.isOccupied) {
    guidance.clear();
  }
});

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
  updateControls(dt);
  guidance.update(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
tick();
