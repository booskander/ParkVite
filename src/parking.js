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
        // Car geometry's long axis is along +x by default, so rotate by +/-pi/2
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
