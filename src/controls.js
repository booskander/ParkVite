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
