import { describe, it, expect } from 'vitest';
import {
  calculateOffset,
  calculateVirtualWidth,
  normalizeVelocity,
  round2,
  sanitizeState,
  stepObjectPhysics
} from './utils.js';

describe('LG Utilities', () => {
  it('should calculate correct screen offsets', () => {
    expect(calculateOffset(1, 1080)).toBe(0);
    expect(calculateOffset(2, 1080)).toBe(1080);
    expect(calculateOffset(3, 1080)).toBe(2160);
    expect(calculateOffset(5, 1080)).toBe(4320);
  });

  it('should handle bezel compensation in offsets and virtual width', () => {
    const bezel = 50;
    expect(calculateOffset(2, 1080, bezel)).toBe(1130);
    expect(calculateVirtualWidth(5, 1080, 24)).toBe(5496);
    expect(calculateVirtualWidth(1, 1080, 24)).toBe(1080);
  });

  it('should normalize 3D velocity vectors', () => {
    const { vx, vy, vz } = normalizeVelocity(10, 0, 0, 5);
    expect(vx).toBe(5);
    expect(vy).toBe(0);
    expect(vz).toBe(0);
  });

  it('should handle zero velocity normalization', () => {
    const { vx, vy, vz } = normalizeVelocity(0, 0, 0, 5);
    expect(vx).toBe(5);
    expect(vy).toBe(0);
    expect(vz).toBe(0);
  });

  it('should sanitize state without leaking internal velocity fields', () => {
    const raw = {
      tick: 42,
      timestamp: 1234567890,
      settings: { speed: 10, color: '#ff0000', gravity: false, cameraZoom: 1.5 },
      camera: { x: 12.3456, y: -4.5678, z: 0 },
      objects: [
        {
          id: 1,
          x: 100.129,
          y: 200.991,
          z: -50.555,
          vx: 7,
          vy: -3,
          vz: 2,
          radius: 50,
          color: '#ff0000'
        }
      ]
    };
    const clean = sanitizeState(raw);
    expect(clean.tick).toBe(42);
    expect(clean.camera).toEqual({ x: 12.35, y: -4.57, z: 0 });
    expect(clean.objects[0]).toEqual({
      id: 1,
      x: 100.13,
      y: 200.99,
      z: -50.55,
      radius: 50,
      color: '#ff0000'
    });
    expect(clean.objects[0].vx).toBeUndefined();
    expect(round2(1.236)).toBe(1.24);

    const minimal = sanitizeState({});
    expect(minimal.tick).toBe(0);
    expect(minimal.camera).toEqual({ x: 0, y: 0, z: 0 });
    expect(minimal.objects).toEqual([]);
  });

  it('should bounce cleanly across all 6 boundaries', () => {
    const bounds = { worldWidth: 3240, worldHeight: 1920, halfDepth: 500 };

    const leftWall = { x: 45, y: 500, z: 0, vx: -10, vy: 0, vz: 0, radius: 50 };
    stepObjectPhysics(leftWall, { speed: 10, gravity: false }, bounds);
    expect(leftWall.x).toBe(50);
    expect(leftWall.vx).toBe(10);

    const rightWall = { x: 3195, y: 500, z: 0, vx: 10, vy: 0, vz: 0, radius: 50 };
    stepObjectPhysics(rightWall, { speed: 10, gravity: false }, bounds);
    expect(rightWall.x).toBe(3190);
    expect(rightWall.vx).toBe(-10);

    const topWall = { x: 500, y: 45, z: 0, vx: 0, vy: -10, vz: 0, radius: 50 };
    stepObjectPhysics(topWall, { speed: 10, gravity: false }, bounds);
    expect(topWall.y).toBe(50);
    expect(topWall.vy).toBe(10);

    const backGlass = { x: 500, y: 500, z: -455, vx: 0, vy: 0, vz: -10, radius: 50 };
    stepObjectPhysics(backGlass, { speed: 10, gravity: false }, bounds);
    expect(backGlass.z).toBe(-450);
    expect(backGlass.vz).toBe(10);

    const frontGlass = { x: 500, y: 500, z: 455, vx: 0, vy: 0, vz: 10, radius: 50 };
    stepObjectPhysics(frontGlass, { speed: 10, gravity: false }, bounds);
    expect(frontGlass.z).toBe(450);
    expect(frontGlass.vz).toBe(-10);
  });

  it('should keep elastic bounce when gravity is false and damp floor bounce when gravity is true', () => {
    const bounds = { worldWidth: 3240, worldHeight: 1920, halfDepth: 500 };

    const elasticBall = { x: 500, y: 1865, z: 0, vx: 0, vy: 10, vz: 0, radius: 50 };
    stepObjectPhysics(elasticBall, { speed: 10, gravity: false }, bounds);
    expect(elasticBall.y).toBe(1870);
    expect(elasticBall.vy).toBe(-10);

    const gravityBall = { x: 500, y: 1865, z: 0, vx: 0, vy: 9.5, vz: 0, radius: 50 };
    stepObjectPhysics(gravityBall, { speed: 10, gravity: true }, bounds);
    expect(gravityBall.y).toBe(1870);
    expect(gravityBall.vy).toBeCloseTo(-9.0);
  });
});
