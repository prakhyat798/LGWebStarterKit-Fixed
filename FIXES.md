# Sync & Production Hardening Fixes (Over Upstream `VSBDev/LGWebStarterKit`)

This fork preserves the full architecture and `.agent/skills/` pipeline of [`VSBDev/LGWebStarterKit`](https://github.com/VSBDev/LGWebStarterKit) while resolving **multi-screen synchronization, 3D projection, offline asset, and controller state bugs** observed when scaling to 5-screen setups and real Liquid Galaxy rigs.

## Summary of Fixes

1. **Zero-Tear Unified 5-Screen Showcase (`/rig`)**
   - Added `http://localhost:<PORT>/rig` rendering all `SCREENS` (`3`, `5`, `7`) side-by-side in true `9:16` portrait ratio on a single display with **3D/2D Mode** switcher, **Bezel Gap ON/OFF**, **Clean Showcase** toggle, and an integrated controller dock.
   - In `/rig/`, all screen iframes run in **`embedded=1` frame-locked mode**: a single shared WebSocket and single parent `requestAnimationFrame()` loop drive every screen on the exact same server tick — eliminating cross-screen frame tearing observed when running 5 independent Socket.IO + `rAF` loops.

2. **Tick-Stamped State Sanitization & Physics Fixes (`server/index.js`, `server/utils.js`)**
   - Added monotonic `tick` and `timestamp` to every `state-update` payload and dropped stale out-of-order frames on standalone clients.
   - Unified all broadcasts (`connection`, `60Hz` loop, `update-settings`, `reset-ball`, `spawn-ball`) through `sanitizeState()` so internal velocity vectors (`vx, vy, vz`) are never leaked.
   - Fixed unconditional `0.9` floor-bounce energy damping so elastic bounce (`-1`) holds when `gravity === false`.
   - Replaced `id: Date.now()` with a monotonic `nextObjectId` counter to avoid millisecond ID collisions.
   - Imported and tested shared `stepObjectPhysics`, `calculateOffset`, `calculateVirtualWidth`, `round2`, and `sanitizeState` in `server/utils.js` / `server/utils.test.js`.

3. **Controller Late-Join & Ball Color Sync (`public/controller/index.html`, `server/index.js`)**
   - `/controller` now listens to initial `state-update` (and server emits `settings-changed` on connect), fixing the issue where reloading or opening `/controller` on a phone showed stale hardcoded defaults (`Speed=5`, `Zoom=2.5`).
   - Picking **Ball Color** updates active balls live (matching README spec) and **Add Ball +** uses the chosen color, alongside a dedicated **Add Random Color Ball +** button.
   - Fixed `SERVER_URL` port detection (`PORT` env var supported for `PORT=8111` physical LG rig firewalls) and removed unused `CONFIG` import + missing `/favicon.ico` 404.

4. **5-Screen 3D Projection & Bezel Compensation (`public/3d/scene.js`, `public/2d/sketch.js`)**
   - Fixed `PerspectiveCamera` aspect ratio from single-screen (`SCREEN_WIDTH / SCREEN_HEIGHT`) to full virtual wall (`virtualWorldWidth / WORLD_HEIGHT`) so 3D spheres stay round instead of squishing across multi-screen clusters.
   - Adapted vertical FOV (`55°` for `5+` screens vs `75°` for `3`) and scaled camera horizontal sway proportionally to `WORLD_WIDTH` so outer screens stay well-framed.
   - Wired `BEZEL_PX` / `?bezel=24` into both `2d/sketch.js` and `3d/scene.js` (`setViewOffset`) so diagonal 3D lines remain geometrically straight across bezel gaps, and fixed `.screen-slot` border box-sizing so no bottom black strip appears.

5. **100% Offline 3D Assets & Cross-Platform Repo Hygiene**
   - Added `three@0.182.0` to `dependencies` and served `/vendor/three/` locally instead of relying on `unpkg.com` (works on air-gapped physical LG rigs and matches `@types/three`).
   - Added `LICENSE` (MIT), `.gitattributes` (`eol=lf`), relative `.agent/skills/` paths (replacing hardcoded author macOS paths), and verified `npm run lint`, `npm run check-types`, and `npm test` pass with 0 errors.
