/**
 * Pure utilities for multi-screen offsets, physics, and state sanitization.
 */

/**
 * Calculates the X pixel offset for a given screen ID, including optional bezel gaps.
 * @param {number} screenId - 1-indexed screen ID
 * @param {number} width - Single screen width in pixels
 * @param {number} [bezelPixels=0] - Physical/visual bezel gap between screens in pixels
 * @returns {number}
 */
export function calculateOffset(screenId, width, bezelPixels = 0) {
  return (screenId - 1) * (width + bezelPixels);
}

/**
 * Calculates total virtual world width including inter-screen bezel gaps.
 * @param {number} screens - Number of screens in the cluster
 * @param {number} screenWidth - Single screen width in pixels
 * @param {number} [bezelPixels=0] - Bezel gap between adjacent screens in pixels
 * @returns {number}
 */
export function calculateVirtualWidth(screens, screenWidth, bezelPixels = 0) {
  const safeScreens = Math.max(1, screens);
  return safeScreens * screenWidth + Math.max(0, safeScreens - 1) * bezelPixels;
}

/**
 * Normalizes a 3D velocity vector to a specific target speed.
 * @param {number} vx
 * @param {number} vy
 * @param {number} vz
 * @param {number} targetSpeed
 * @returns {{ vx: number, vy: number, vz: number }}
 */
export function normalizeVelocity(vx, vy, vz, targetSpeed) {
  const mag = Math.sqrt(vx * vx + vy * vy + vz * vz);
  if (mag === 0) return { vx: targetSpeed, vy: 0, vz: 0 };
  return {
    vx: (vx / mag) * targetSpeed,
    vy: (vy / mag) * targetSpeed,
    vz: (vz / mag) * targetSpeed
  };
}

/**
 * Rounds a number to 2 decimal places for compact network serialization.
 * @param {number} value
 * @returns {number}
 */
export function round2(value) {
  return Math.round(value * 100) / 100;
}

/**
 * Creates a sanitized network payload containing only fields clients need to render.
 * @param {any} state
 * @returns {any}
 */
export function sanitizeState(state) {
  return {
    tick: state.tick ?? 0,
    timestamp: state.timestamp ?? Date.now(),
    settings: { ...state.settings },
    camera: {
      x: round2(state.camera?.x ?? 0),
      y: round2(state.camera?.y ?? 0),
      z: round2(state.camera?.z ?? 0)
    },
    objects: (state.objects || []).map((obj) => ({
      id: obj.id,
      x: round2(obj.x),
      y: round2(obj.y),
      z: round2(obj.z),
      radius: obj.radius,
      color: obj.color
    }))
  };
}

/**
 * Advances one object by a single physics step and resolves 3D bounding-box collisions.
 * @param {any} obj
 * @param {{ speed: number, gravity: boolean }} settings
 * @param {{ worldWidth: number, worldHeight: number, halfDepth: number }} bounds
 */
export function stepObjectPhysics(obj, settings, bounds) {
  const { speed, gravity } = settings;
  const { worldWidth, worldHeight, halfDepth } = bounds;

  if (!gravity) {
    const normalized = normalizeVelocity(obj.vx, obj.vy, obj.vz, speed);
    obj.vx = normalized.vx;
    obj.vy = normalized.vy;
    obj.vz = normalized.vz;
  } else {
    obj.vy += 0.5;
  }

  obj.x += obj.vx;
  obj.y += obj.vy;
  obj.z += obj.vz;

  // X-Axis Bounce (Left/Right Walls)
  if (obj.x < obj.radius) {
    obj.x = obj.radius;
    obj.vx *= -1;
  } else if (obj.x > worldWidth - obj.radius) {
    obj.x = worldWidth - obj.radius;
    obj.vx *= -1;
  }

  // Y-Axis Bounce (Floor/Ceiling) — damp floor bounce only when gravity is enabled
  if (obj.y < obj.radius) {
    obj.y = obj.radius;
    obj.vy *= -1;
  } else if (obj.y > worldHeight - obj.radius) {
    obj.y = worldHeight - obj.radius;
    obj.vy *= gravity ? -0.9 : -1;
  }

  // Z-Axis Bounce (Front/Back Glass)
  if (obj.z < -halfDepth + obj.radius) {
    obj.z = -halfDepth + obj.radius;
    obj.vz *= -1;
  } else if (obj.z > halfDepth - obj.radius) {
    obj.z = halfDepth - obj.radius;
    obj.vz *= -1;
  }
}
