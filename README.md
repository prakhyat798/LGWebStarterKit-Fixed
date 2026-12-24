# Liquid Galaxy Web Starter Kit (Sync-Hardened Fork)

> **Fork Note:** Based on [`VSBDev/LGWebStarterKit`](https://github.com/VSBDev/LGWebStarterKit) by Victor Sanchez Belmar. Includes a unified single-screen **`/rig` showcase**, **frame-locked multi-screen sync**, **controller reload sync**, **live color picker fix**, **3D multi-screen aspect & bezel fixes**, and **offline local Three.js**. See **[FIXES.md](./FIXES.md)** for full details.

A professional, "Google Developer Expert" level starter kit for building high-performance Liquid Galaxy applications using standard Web Technologies.

This project demonstrates how to build synchronized multi-screen applications using **Node.js**, **Socket.io**, **Three.js**, and **HTML5 Canvas**. It serves as a reference implementation for maintaining frame-perfect state across multiple displays.

## 🚀 Key Features

- **Unified State Architecture**: A single "Authoritative Server" calculates physics (3D position, velocity) and broadcasts state to all clients 60 times per second.
- **Dual Visualizers**:
  - **2D Mode**: High-performance HTML5 Canvas implementation using coordinate shifting.
  - **3D Mode**: Advanced Three.js implementation using `camera.setViewOffset` for seamless panoramic rendering across screens.
- **"The Aquarium" 3D Demo**: Features a transparent glass box, synchronized camera orbiting (parallax), and dynamic view zooming.
- **Dynamic Rig Sizing**: Configurable for any number of screens (3, 5, 7, etc.) via environment variables.
- **Virtual Viewport**: Automatically scales the massive Liquid Galaxy resolution (e.g., 3240x1920) to fit inside your laptop screen for easy testing.
- **Mobile Controller**: A responsive UI to control:
  - Ball Speed & Color
  - Gravity Mode
  - **Live 3D Camera Zoom**
  - Reset Simulation

## 🛠️ Installation

1.  **Clone the repository**
2.  **Install dependencies**:
    ```bash
    npm install
    ```

## 🏁 Running the Project

### Standard Start (3 Screens)

The default mode assumes a standard 3-screen Liquid Galaxy rig.

```bash
npm start
```

### Custom Rig Size

You can configure the number of screens using `SCREENS`, server port using `PORT` (`8111` for physical Liquid Galaxy rigs), and bezel compensation using `BEZEL_PX`:

```bash
# Linux / macOS: 5-Screen Rig
SCREENS=5 npm start

# Physical LG Rig Firewall Port (Ubuntu)
PORT=8111 SCREENS=5 npm start
```

```powershell
# Windows PowerShell: 5-Screen Rig
$env:SCREENS="5"; npm start
```

See [`.env.example`](./.env.example) for all supported runtime variables.

### Documentation & Engineering Artifacts

- **[FIXES.md](./FIXES.md)** — Detailed breakdown of all multi-screen sync, 3D aspect, controller, and offline fixes over upstream.
- **[docs/architecture-map.md](./docs/architecture-map.md)** — Server-Authoritative data flow, physical rig layout, and `setViewOffset` bezel math.
- **[docs/mentor-qa-prep.md](./docs/mentor-qa-prep.md)** — 3-minute live demo script and technical Q&A guide.
- **[docs/reviews/2026-12-24-sync-hardening-review.md](./docs/reviews/2026-12-24-sync-hardening-review.md)** — Full OSS audit report (`lint`, `check-types`, `test`, `coverage`).
- **[docs/tech-debt.md](./docs/tech-debt.md)** — Logged trade-offs and GSoC 2027 evolution roadmap.

### Accessing the Views

Once the server is running (default port `3000`; set `PORT=8111` for physical LG rig firewalls), open your browser:

- **Unified Multi-Screen Showcase (All 3/5/7 Screens on One Screen)**: [http://localhost:3000/rig](http://localhost:3000/rig)
- **Controller**: [http://localhost:3000/controller](http://localhost:3000/controller)
- **2D Visualizer**:
  - Screen 1: [http://localhost:3000/2d?screen=1](http://localhost:3000/2d?screen=1)
  - Screen 2: [http://localhost:3000/2d?screen=2](http://localhost:3000/2d?screen=2)
  - Screen 3: [http://localhost:3000/2d?screen=3](http://localhost:3000/2d?screen=3)
- **3D Visualizer**:
  - Screen 1: [http://localhost:3000/3d?screen=1](http://localhost:3000/3d?screen=1)
  - Screen 2: [http://localhost:3000/3d?screen=2](http://localhost:3000/3d?screen=2)
  - ...etc

## 🏗️ Architecture Overview

The project follows a **Server-Authoritative** model to ensure synchronization.

### 1. The Server (`server/index.js`)

- **Physics Loop**: Runs at 60 ticks/second. Updates the position (`x, y, z`) of all objects and the camera (`orbit`).
- **Dynamic Config**: Intercepts requests to `/common/config.js` to serve custom dimensions based on the `SCREENS` env var.
- **Broadcaster**: Emits the full `gameState` object to all connected clients.

### 2. The Clients (`public/`)

- **Dumb Terminals**: The clients do not calculate physics. They simply interpolate and render the data received from the server. This guarantees that Screen 1 and Screen 3 see the ball at the exact same moment.
- **Config (`public/common/config.js`)**: Shared constants for resolution (Defaults to **1080x1920 Portrait** per screen).
- **Viewport Scaling**: A custom utility (`viewport.js`) scales the render canvas to fit your dev window while maintaining the strict 1:1 aspect ratio of the production screens.

### 3. The "Magic" (Multi-Screen Rendering)

- **2D**: Uses `globalOffsetX`. Screen 2 draws the world shifted left by 1080px.
- **3D**: Uses `camera.setViewOffset()`. This modifies the internal projection matrix to skew the view frustum. It allows 3 separate cameras to act as "slices" of one giant wide-angle lens.

## 📱 Controller Controls

- **Speed**: Multiplier for the ball's velocity vector.
- **Color**: Live hex code update for the ball material.
- **3D Camera Zoom**: Moves the camera closer/further from the center.
  - _Low value (0.5)_: Close-up action.
  - _High value (3.0+)_: Full view of the "Aquarium".
- **Gravity**: Enables Y-axis gravity simulation.

## 🤖 Expert Agent Pipeline

This repository is "Agent-Hardened" with a built-in 6-stage mentoring system designed to guide you from idea to a "Wow-Factor" graduation.

1.  **Initialize (`lg-init`)**: Setup your project identity, rig configuration, and repository hygiene.
2.  **Brainstorm (`lg-brainstormer`)**: Collaborative design focusing on visual impact and architecture.
3.  **Plan (`lg-plan-writer`)**: DetailedImplementation roadmap with built-in educational checkpoints.
4.  **Execute (`lg-exec`)**: Guided implementation in logical batches with verification steps.
5.  **Review (`lg-code-reviewer`)**: Professional OSS-grade audit for performance, memory, and sync.
6.  **Quiz (`lg-quiz-master`)**: The "TV Show" finale! A 5-question technical evaluation of your learning outcomes.

**⚠️ PROMINENT GUARDRAIL**: The **Skeptical Mentor** (`lg-skeptical-mentor`) is active throughout the journey to ensure you are building real understanding, not just copy-pasting code.

## 🎓 Educational Notes

- **Best Practices**: Code uses `geometry.dispose()` and `material.dispose()` in Three.js to prevent memory leaks—critical for long-running installations.
- **CSS Variables**: Styling uses `:root` variables for easy theming.
- **No Magic Numbers**: All dimensions are derived from the `CONFIG` object, making the system adaptable to different screen resolutions.

### 🛠️ Professional Quality Tools

This starter kit comes pre-configured with the same tools used by professional engineering teams at Google and top tech companies:

- **ESLint**: Enforces code quality and catches potential bugs (`npm run lint`).
- **Prettier**: Ensures consistent code formatting (`npm run format`).
- **JSDoc & TypeScript**: Provides type safety in `.js` files without a compile step (`npm run check-types`).
- **Vitest & Coverage**: Standardized unit testing for server logic (`npm run test`, `npm run coverage`).

Students are expected to keep `npm run check-types` passing at all times!
