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
