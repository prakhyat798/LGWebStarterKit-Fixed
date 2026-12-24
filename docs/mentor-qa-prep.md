# Mentor Presentation & Technical Q&A Guide

Use this guide before presenting in a Google Meet or mentor interview (**no AI assistance allowed during mentor technical Q&A!**).

---

## 1. 3-Minute Live Demo Script

1. **Start at `SCREENS=5`:**
   - PowerShell: `$env:SCREENS="5"; npm start`
   - Linux/macOS: `SCREENS=5 npm start`
2. **Open `http://localhost:3000/rig`:**
   - Point out the top badge: `5 Screens · 5400×1920` and `Frame-Locked · Tick #...`.
   - Click **Clean Showcase** (or keep controls visible) and show balls moving smoothly across **all 5 portrait screens simultaneously**.
3. **Demonstrate the 4 Fixes:**
   - **Ball Color + Add Ball:** Change **Ball Color** to bright pink/blue — existing balls update live; click **Add Ball +** (uses chosen color) and **Random +** (multi-color).
   - **Controller Reload Sync:** Open `http://localhost:3000/controller` in another tab/phone — reload it and show the sliders/color/gravity **immediately match** the live server state instead of resetting to defaults.
   - **Bezel Gap Compensation (`ON` vs `OFF`):** Toggle **Bezel Gap** and watch the 3D Aquarium wireframe lines stay geometrically straight right across the gap.
   - **2D vs 3D Mode at High Speed:** Set `Speed = 40`, toggle **2D Mode** and **3D Mode** — show zero split-frame tearing across screen borders.

---

## 2. Answering the 5 Core Mentor Interview Questions

### Q1 — The Sync Mystery: _"Why does physics live on the server, and why did the original kit still tear across 5 screens?"_

- **Server-Authoritative Model:** Only `server/index.js` calculates positions and bounces. Clients are "dumb renderers" — if clients ran physics independently, floating-point drift and differing frame rates would make Screen 1 and Screen 5 diverge within seconds.
- **Why tearing still happened in `/rig` before our fix:** Running 5 separate WebSocket connections + 5 independent `requestAnimationFrame()` loops meant browsers could schedule `Screen 1` on tick `N` while `Screen 2` painted tick `N+1`. Putting `/rig` on **1 shared WebSocket + 1 parent `rAF` tick** forces all 5 canvases to paint the exact same `state.tick`.

### Q2 — The Bezel Challenge: _"How do 2D and 3D renderers know which slice to draw, and how do bezels affect them?"_

- **2D (`sketch.js`):** Translates canvas origin left by `globalOffsetX = (screenId - 1) * (SCREEN_WIDTH + bezelPx)` and culls off-screen balls (`obj.x + radius < globalOffsetX || obj.x - radius > globalOffsetX + SCREEN_WIDTH`).
- **3D (`scene.js`):** Computes virtual wall width including gaps `virtualWorldWidth = SCREENS * SCREEN_WIDTH + (SCREENS - 1) * bezelPx`, sets `PerspectiveCamera` aspect to `virtualWorldWidth / WORLD_HEIGHT`, and calls `camera.setViewOffset(virtualWorldWidth, WORLD_HEIGHT, offsetX, 0, SCREEN_WIDTH, SCREEN_HEIGHT)`.
- **Why the original 3D view looked stretched at 5 screens:** Upstream `scene.js` passed single-screen aspect (`1080/1920`) instead of full wall aspect (`5400/1920`), compressing the horizontal FOV by 5× when `setViewOffset` sliced `1/5` of the width.

### Q3 — Engineering Pillars (SOLID / DRY / YAGNI): _"What did you clean up structurally?"_

- **DRY (Don't Repeat Yourself):** Upstream tested `normalizeVelocity` and `calculateOffset` in `server/utils.js` while duplicating inline velocity/bounce math inside `server/index.js`. We moved `stepObjectPhysics`, `sanitizeState`, `calculateVirtualWidth`, and `round2` into `server/utils.js` so server code and unit tests share one source of truth.
- **Single Sanitization Path:** Replaced raw `gameState` emissions in `connection` and `reset-ball` with `sanitizeState(gameState)` so internal velocities never leak to clients.

### Q4 — Performance & Memory Pitfalls: _"How do you avoid memory leaks and network overhead?"_

- **Three.js VRAM Safety:** Removing a sphere calls `mesh.geometry.dispose()` and `mesh.material.dispose()` before deleting from `meshes`.
- **Network Bandwidth:** `sanitizeState()` rounds coordinates to 2 decimals (`round2`) and omits internal `vx, vy, vz`. In `/rig`, 1 shared WebSocket replaces 6 sockets (cutting 6× polling/serialization overhead to 1×).
- **Offline Rig Safety:** Replaced `unpkg.com` CDN Three.js with local `/vendor/three/` Express static serving so air-gapped physical Liquid Galaxy rigs never fail to boot 3D mode.

### Q5 — Future Architect (GSoC 2027): _"How does this prepare Liquid Galaxy for Google Earth Pro closing in June 2027?"_

- This exact `Node.js + Socket.IO + HTML5/WebGL` architecture replaces legacy Google Earth Pro + KML polling with modern browser rendering across 3/5/7 Chromium displays — ready to host **CesiumJS / 3D Tiles**, **live drone telemetry**, or **interactive offline classroom tools** controlled from a **Flutter mobile app** over port `8111`.
