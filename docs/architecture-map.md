# Liquid Galaxy Web Architecture Map

## 1. Unified Authoritative Data Flow

```mermaid
flowchart LR
    Phone["Mobile / Web Controller<br/>(/controller)"] -->|update-settings / spawn-ball / reset-ball| Server["Authoritative Server<br/>server/index.js (60 Hz)<br/>physics + tick + sanitizeState()"]
    Server -->|settings-changed + state-update (tick #N)| Phone
    Server -->|Single WebSocket<br/>state-update (tick #N)| Rig["Unified Rig Showcase (/rig)<br/>Single Parent rAF Frame Clock"]
    Rig -->|__LG_RENDER_FRAME__(state) synchronous| S1["Screen 1 (?screen=1&embedded=1)"]
    Rig -->|__LG_RENDER_FRAME__(state) synchronous| S2["Screen 2 (?screen=2&embedded=1)"]
    Rig -->|__LG_RENDER_FRAME__(state) synchronous| S3["Screen 3 (?screen=3&embedded=1)"]
    Rig -->|__LG_RENDER_FRAME__(state) synchronous| S4["Screen 4 (?screen=4&embedded=1)"]
    Rig -->|__LG_RENDER_FRAME__(state) synchronous| S5["Screen 5 (?screen=5&embedded=1)"]
```

---

## 2. Standalone Physical Rig Deployment (`lg1..lg5`)

When deployed onto physical Ubuntu Liquid Galaxy hardware (Chromium fullscreen launched across cluster nodes via SSH):

```mermaid
flowchart TD
    M["lg1 Master Node<br/>Node.js Server (:8111)<br/>SCREENS=5 BEZEL_PX=24"] -->|GET /3d?screen=1| C1["lg1 Chromium (1080x1920)"]
    M -->|GET /3d?screen=2| C2["lg2 Chromium (1080x1920)"]
    M -->|GET /3d?screen=3| C3["lg3 Chromium (1080x1920)"]
    M -->|GET /3d?screen=4| C4["lg4 Chromium (1080x1920)"]
    M -->|GET /3d?screen=5| C5["lg5 Chromium (1080x1920)"]
    M -->|Serve /vendor/three/| Offline["100% Local Three.js (No CDN)"]
```

Each standalone screen validates monotonic `state.tick` (`if (state.tick < lastTick) return;`) to prevent out-of-order frame rendering.

---

## 3. Multi-Screen Projection & Bezel Geometry

- **2D Offset (`public/2d/sketch.js`):**
  $$x_{\text{offset}} = (\text{screenId} - 1) \times (\text{SCREEN\_WIDTH} + \text{BEZEL\_PX})$$
- **3D Frustum (`public/3d/scene.js`):**
  $$W_{\text{virtual}} = \text{SCREENS} \times \text{SCREEN\_WIDTH} + (\text{SCREENS} - 1) \times \text{BEZEL\_PX}$$
  - `PerspectiveCamera` aspect ratio **must** equal $W_{\text{virtual}} / H_{\text{world}}$ so `camera.setViewOffset(virtualWorldWidth, WORLD_HEIGHT, offsetX, 0, SCREEN_WIDTH, SCREEN_HEIGHT)` slices horizontal frustums cleanly without stretching spheres.
  - On 5+ screen walls, `vFOV` tightens from `75°` to `55°` to reduce wide-angle perspective distortion near outer screen edges.
