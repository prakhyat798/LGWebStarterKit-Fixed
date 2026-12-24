import { CONFIG, getBezelPx, getScreenId } from '../common/config.js';
import { fitToWindow } from '../common/viewport.js';

const params = new URLSearchParams(window.location.search);
const isEmbedded = params.get('embedded') === '1';

/** @type {HTMLCanvasElement} */
const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('canvas'));
const ctx = canvas.getContext('2d');
/** @type {HTMLElement} */
const debugEl = /** @type {HTMLElement} */ (document.getElementById('debug'));

// Setup Screen & Bezel Compensation
const screenId = getScreenId();
const bezelPx = getBezelPx();
debugEl.innerText = `Screen: ${screenId}`;

// Set Canvas Size to FIXED Liquid Galaxy Resolution
canvas.width = CONFIG.SCREEN_WIDTH;
canvas.height = CONFIG.SCREEN_HEIGHT;

// Apply Virtual Viewport Scaling
fitToWindow(canvas);

// Include bezel pixels when screens have physical or simulated gaps between them
const globalOffsetX = (screenId - 1) * (CONFIG.SCREEN_WIDTH + bezelPx);

let gameState = { objects: [], settings: {} };
let lastTick = -1;
let updateCount = 0;

function applyState(state) {
  if (!state) return;
  if (typeof state.tick === 'number' && state.tick < lastTick) {
    return;
  }
  if (typeof state.tick === 'number') {
    lastTick = state.tick;
  }
  gameState = state;
}

function renderFrame() {
  if (!ctx) return;

  // Clear background with subtle motion trail
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const { objects, settings } = gameState;
  if (!objects) return;

  ctx.save();
  ctx.translate(-globalOffsetX, 0);

  objects.forEach((obj) => {
    if (
      obj.x + obj.radius < globalOffsetX ||
      obj.x - obj.radius > globalOffsetX + CONFIG.SCREEN_WIDTH
    ) {
      return;
    }

    ctx.beginPath();
    ctx.arc(obj.x, obj.y, obj.radius, 0, Math.PI * 2);

    const objectColor = obj.color || settings.color || '#00ff00';
    ctx.fillStyle = objectColor;
    ctx.shadowBlur = 20;
    ctx.shadowColor = objectColor;

    ctx.fill();
    ctx.closePath();
  });

  ctx.restore();

  // Draw Debug Border (visualize screen edges)
  ctx.strokeStyle = '#0088ff';
  ctx.lineWidth = 10;
  ctx.strokeRect(0, 0, canvas.width, canvas.height);
}

if (isEmbedded) {
  // Synchronized frame-locked mode driven by parent /rig/ showcase (zero tearing)
  /** @type {any} */ (window).__LG_RENDER_FRAME__ = (state) => {
    applyState(state);
    renderFrame();
  };
} else {
  // Standalone multi-tab / multi-machine mode
  const socket = /** @type {any} */ (window).io({ transports: ['websocket', 'polling'] });
  socket.on('state-update', (state) => {
    applyState(state);
    if (updateCount % 180 === 0) {
      console.log('Received State:', state);
    }
    updateCount++;
  });

  const drawLoop = () => {
    requestAnimationFrame(drawLoop);
    renderFrame();
  };
  drawLoop();
}
