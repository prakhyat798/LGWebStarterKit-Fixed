import * as THREE from 'three';
import { CONFIG, getBezelPx, getScreenId } from '../common/config.js';
import { fitToWindow } from '../common/viewport.js';

const params = new URLSearchParams(window.location.search);
const isEmbedded = params.get('embedded') === '1';

const debugEl = /** @type {HTMLElement} */ (document.getElementById('debug'));
const screenId = getScreenId();
const bezelPx = getBezelPx();
const screens = CONFIG.SCREENS || Math.max(1, Math.round(CONFIG.WORLD_WIDTH / CONFIG.SCREEN_WIDTH));

debugEl.innerText = `Screen: ${screenId} (3D Mode)`;

// --- Scene Setup ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x111111);
scene.fog = new THREE.FogExp2(0x111111, 0.00005);

// Use tighter vertical FOV on 5+ screen walls to prevent extreme rectilinear edge stretching
const verticalFov = screens >= 5 ? 55 : 75;
const virtualWorldWidth = CONFIG.WORLD_WIDTH + Math.max(0, screens - 1) * bezelPx;

// Aspect MUST match the full virtual wall (including bezels) so setViewOffset slices stay round
const camera = new THREE.PerspectiveCamera(
  verticalFov,
  virtualWorldWidth / CONFIG.WORLD_HEIGHT,
  1,
  10000
);

// --- The Liquid Galaxy Magic ---
// Offset includes bezel gaps so diagonal lines remain geometrically straight across monitors
const sliceWidth = CONFIG.SCREEN_WIDTH;
const offsetX = (screenId - 1) * (sliceWidth + bezelPx);
camera.setViewOffset(
  virtualWorldWidth,
  CONFIG.WORLD_HEIGHT,
  offsetX,
  0,
  sliceWidth,
  CONFIG.SCREEN_HEIGHT
);
camera.position.set(0, 0, 1500);
camera.lookAt(0, 0, 0);

// --- Renderer Setup ---
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(CONFIG.SCREEN_WIDTH, CONFIG.SCREEN_HEIGHT);
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
fitToWindow(renderer.domElement);

// --- World "Aquarium" Box ---
const BOX_DEPTH = 1000;
const worldGeo = new THREE.BoxGeometry(CONFIG.WORLD_WIDTH, CONFIG.WORLD_HEIGHT, BOX_DEPTH);

const worldMat = new THREE.MeshBasicMaterial({
  color: 0x0088ff,
  transparent: true,
  opacity: 0.1,
  side: THREE.BackSide,
  depthWrite: false
});
const worldMesh = new THREE.Mesh(worldGeo, worldMat);
worldMesh.position.set(0, 0, 0);
scene.add(worldMesh);

const wireframe = new THREE.LineSegments(
  new THREE.EdgesGeometry(worldGeo),
  new THREE.LineBasicMaterial({ color: 0x00aaff, linewidth: 2 })
);
scene.add(wireframe);

// --- Lighting ---
const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
scene.add(ambientLight);
const pointLight = new THREE.PointLight(0xffffff, 1);
pointLight.position.set(0, 0, 1000);
scene.add(pointLight);

// --- Background Reference Grid ---
const gridHelper = new THREE.GridHelper(CONFIG.WORLD_WIDTH, 20, 0x444444, 0x222222);
gridHelper.rotation.x = Math.PI / 2;
scene.add(gridHelper);

// --- Game Objects ---
const meshes = {};
let gameState = { objects: [], settings: {}, camera: { x: 0, y: 0, z: 0 } };
let lastTick = -1;
let updateCount = 0;

function updateScene() {
  const { objects, settings } = gameState;
  const currentIds = new Set(objects.map((o) => o.id));

  // Dispose removed geometries/materials cleanly to prevent VRAM leaks
  Object.keys(meshes).forEach((id) => {
    if (!currentIds.has(parseInt(id, 10))) {
      const mesh = meshes[id];
      scene.remove(mesh);
      if (mesh.geometry) mesh.geometry.dispose();
      if (mesh.material) mesh.material.dispose();
      delete meshes[id];
    }
  });

  objects.forEach((obj) => {
    let mesh = meshes[obj.id];

    if (!mesh) {
      const geometry = new THREE.SphereGeometry(obj.radius, 32, 32);
      const material = new THREE.MeshBasicMaterial({
        color: obj.color || settings.color || '#00ff00'
      });
      mesh = new THREE.Mesh(geometry, material);
      scene.add(mesh);
      meshes[obj.id] = mesh;
    }

    mesh.position.set(obj.x - CONFIG.WORLD_WIDTH / 2, -(obj.y - CONFIG.WORLD_HEIGHT / 2), obj.z);

    if (obj.color) {
      mesh.material.color.set(obj.color);
    } else if (settings.color) {
      mesh.material.color.set(settings.color);
    }
  });
}

function applyState(state) {
  if (!state) return;
  if (typeof state.tick === 'number' && state.tick < lastTick) {
    return;
  }
  if (typeof state.tick === 'number') {
    lastTick = state.tick;
  }
  gameState = state;
  updateScene();
}

function renderFrame() {
  if (gameState.camera) {
    camera.position.x = gameState.camera.x;
    camera.position.y = gameState.camera.y;
    camera.lookAt(0, 0, 0);
  }

  if (gameState.settings && gameState.settings.cameraZoom) {
    const vFOV = THREE.MathUtils.degToRad(camera.fov);
    const baseDist = CONFIG.WORLD_HEIGHT / 2 / Math.tan(vFOV / 2);
    camera.position.z = baseDist * gameState.settings.cameraZoom;
  }

  renderer.render(scene, camera);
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

  const animate = () => {
    requestAnimationFrame(animate);
    renderFrame();
  };
  animate();
}
