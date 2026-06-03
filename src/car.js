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
