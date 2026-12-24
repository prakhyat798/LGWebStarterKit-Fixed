import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import path from 'path';
import { fileURLToPath } from 'url';
import { sanitizeState, stepObjectPhysics } from './utils.js';

// --- Configuration ---
const PORT = parseInt(process.env.PORT || process.argv[2], 10) || 3000;
const TICK_RATE = 60; // Updates per second

// --- Path resolution (ESM) ---
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_PATH = path.join(__dirname, '../public');
const THREE_BUILD_PATH = path.join(__dirname, '../node_modules/three/build');

// --- Rig Configuration ---
// Allow 'SCREENS' and 'BEZEL_PX' environment variables to define the rig (Default: 3 screens, 0px bezel)
const SCREENS = Math.max(1, parseInt(process.env.SCREENS, 10) || 3);
const BEZEL_PX = Math.max(0, parseInt(process.env.BEZEL_PX, 10) || 0);
const SCREEN_WIDTH = 1080;
const SCREEN_HEIGHT = 1920;
const WORLD_WIDTH = SCREEN_WIDTH * SCREENS;
const WORLD_HEIGHT = SCREEN_HEIGHT;
const HALF_DEPTH = 500;

console.log(`LG Web Starter Kit (Sync-Hardened) starting...`);
console.log(`- Port: ${PORT}`);
console.log(`- Screens: ${SCREENS}`);
console.log(`- Bezel Compensation: ${BEZEL_PX}px`);
console.log(`- Resolution: ${SCREEN_WIDTH}x${SCREEN_HEIGHT} (Portrait)`);
console.log(`- World Size: ${WORLD_WIDTH}x${WORLD_HEIGHT}`);

// --- Express & Socket Setup ---
const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: '*' }
});

// Serve Dynamic Config to Clients
// Allows all screens and controllers to adapt automatically to SCREENS & port
app.get('/common/config.js', (req, res) => {
  res.setHeader('Content-Type', 'application/javascript');
  res.send(`
export const CONFIG = {
  SCREENS: ${SCREENS},
  SCREEN_WIDTH: ${SCREEN_WIDTH},
  SCREEN_HEIGHT: ${SCREEN_HEIGHT},
  BEZEL_PX: ${BEZEL_PX},
  WORLD_WIDTH: ${WORLD_WIDTH},
  WORLD_HEIGHT: ${WORLD_HEIGHT},
  SERVER_URL:
    window.location.hostname === 'localhost'
      ? ''
      : \`\${window.location.protocol}//\${window.location.hostname}\${window.location.port ? ':' + window.location.port : ''}\`
};

export function getScreenId() {
  const urlParams = new URLSearchParams(window.location.search);
  return Math.max(1, parseInt(urlParams.get('screen'), 10) || 1);
}

export function getBezelPx() {
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.has('bezel')) {
    return Math.max(0, parseInt(urlParams.get('bezel'), 10) || 0);
  }
  return CONFIG.BEZEL_PX || 0;
}
`);
});

// Serve Three.js locally so 3D mode works 100% offline on physical LG rigs
app.use('/vendor/three', express.static(THREE_BUILD_PATH));

// Serve static files
app.use(express.static(PUBLIC_PATH));

// Routes
app.get('/', (req, res) => res.redirect('/rig'));
app.get('/2d', (req, res) => res.sendFile(path.join(PUBLIC_PATH, '2d/index.html')));
app.get('/3d', (req, res) => res.sendFile(path.join(PUBLIC_PATH, '3d/index.html')));
app.get('/controller', (req, res) => res.sendFile(path.join(PUBLIC_PATH, 'controller/index.html')));
app.get('/rig', (req, res) => res.sendFile(path.join(PUBLIC_PATH, 'rig/index.html')));

// --- Authoritative Game State ---
let nextObjectId = 2;

let gameState = {
  tick: 0,
  timestamp: Date.now(),
  settings: {
    speed: 5,
    color: '#00ff00',
    shape: 'circle',
    gravity: false,
    cameraZoom: SCREENS >= 5 ? 1.5 : 2.5
  },
  objects: [
    {
      x: WORLD_WIDTH / 2,
      y: WORLD_HEIGHT / 2,
      z: 0,
      vx: 5,
      vy: 5,
      vz: 5,
      radius: 50,
      color: '#00ff00',
      id: 1
    }
  ],
  camera: { x: 0, y: 0, z: 0 }
};

function emitState() {
  io.emit('state-update', sanitizeState(gameState));
}

// --- Physics Loop (Server Side) ---
let serverFrame = 0;

setInterval(() => {
  updatePhysics();
  emitState();
}, 1000 / TICK_RATE);

function updatePhysics() {
  gameState.tick += 1;
  gameState.timestamp = Date.now();

  // Scale horizontal camera orbit proportionally to rig width so 5+ screen rigs stay framed
  serverFrame += 0.005;
  const maxSwayX = Math.min(1500, Math.round(WORLD_WIDTH * 0.16));
  gameState.camera.x = Math.sin(serverFrame) * maxSwayX;
  gameState.camera.y = Math.cos(serverFrame * 0.7) * 650;

  const bounds = { worldWidth: WORLD_WIDTH, worldHeight: WORLD_HEIGHT, halfDepth: HALF_DEPTH };
  gameState.objects.forEach((obj) => {
    stepObjectPhysics(obj, gameState.settings, bounds);
  });
}

// --- Socket Events ---
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  // Immediately synchronize BOTH state and controller settings for late-joiners/reloads
  socket.emit('state-update', sanitizeState(gameState));
  socket.emit('settings-changed', gameState.settings);

  socket.on('update-settings', (newSettings) => {
    if (!newSettings || typeof newSettings !== 'object') return;
    gameState.settings = { ...gameState.settings, ...newSettings };

    // Live-update ball color to match controller brush color as documented
    if (typeof newSettings.color === 'string') {
      gameState.objects.forEach((obj) => {
        obj.color = newSettings.color;
      });
    }

    io.emit('settings-changed', gameState.settings);
    emitState();
    console.log('Settings updated:', gameState.settings);
  });

  socket.on('reset-ball', () => {
    nextObjectId = 2;
    gameState.objects = [
      {
        x: WORLD_WIDTH / 2,
        y: WORLD_HEIGHT / 2,
        z: 0,
        vx: 5,
        vy: 5,
        vz: 5,
        radius: 50,
        color: gameState.settings.color || '#00ff00',
        id: 1
      }
    ];
    emitState();
  });

  socket.on('spawn-ball', (options = {}) => {
    const useRandom = Boolean(options && options.random);
    const ballColor = useRandom
      ? '#' +
        Math.floor(Math.random() * 16777215)
          .toString(16)
          .padStart(6, '0')
      : gameState.settings.color || '#00ff00';

    const newBall = {
      x: WORLD_WIDTH / 2,
      y: WORLD_HEIGHT / 2,
      z: 0,
      vx: (Math.random() - 0.5) * 10 || 5,
      vy: (Math.random() - 0.5) * 10 || 5,
      vz: (Math.random() - 0.5) * 10 || 5,
      radius: 50,
      color: ballColor,
      id: nextObjectId++
    };

    gameState.objects.push(newBall);
    emitState();
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

httpServer.listen(PORT, () => {
  console.log(`LG Starter Kit running on http://localhost:${PORT}`);
  console.log(`- Unified Rig Showcase: http://localhost:${PORT}/rig`);
  console.log(`- 2D View: http://localhost:${PORT}/2d?screen=1`);
  console.log(`- 3D View: http://localhost:${PORT}/3d?screen=1`);
  console.log(`- Controller: http://localhost:${PORT}/controller`);
});
