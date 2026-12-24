export const CONFIG = {
  // Standard Liquid Galaxy setups often use 1080x1920 (Portrait) screens
  SCREENS: 3,
  SCREEN_WIDTH: 1080,
  SCREEN_HEIGHT: 1920,
  BEZEL_PX: 0,

  // The "World" encompasses all screens side-by-side.
  WORLD_WIDTH: 1080 * 3,
  WORLD_HEIGHT: 1920,

  // Auto-detect server URL including non-default ports (e.g. 8111 on physical LG rigs)
  SERVER_URL:
    window.location.hostname === 'localhost'
      ? ''
      : `${window.location.protocol}//${window.location.hostname}${window.location.port ? ':' + window.location.port : ''}`
};

/**
 * Helper to determine which screen this browser instance represents.
 * Uses the URL query parameter ?screen=X (e.g. ?screen=2)
 * Default to Screen 1 (Master/Left) if not specified.
 */
export function getScreenId() {
  const urlParams = new URLSearchParams(window.location.search);
  return Math.max(1, parseInt(urlParams.get('screen'), 10) || 1);
}

/**
 * Returns bezel compensation in virtual pixels (?bezel=24 overrides CONFIG.BEZEL_PX).
 */
export function getBezelPx() {
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.has('bezel')) {
    return Math.max(0, parseInt(urlParams.get('bezel'), 10) || 0);
  }
  return CONFIG.BEZEL_PX || 0;
}
