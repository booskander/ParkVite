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
