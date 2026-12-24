# Technical Debt & GSoC 2027 Evolution Roadmap

## Known Trade-Offs (Logged Intentionally)

1. **Full State Snapshot Broadcasts vs. Binary Delta Compression:**
   - Currently broadcasts compact JSON via `sanitizeState()` (`~250 bytes` at 4 objects) at 60 Hz.
   - _Next step:_ For 100+ entities or high-frequency telemetry (e.g., drone swarms, geospatial streams), send binary/delta diffs and run client-side dead-reckoning interpolation between server ticks.
2. **Environment Variable vs. Dynamic Rig Handshake (`SCREENS`):**
   - `SCREENS` is configured at server boot (`SCREENS=5`). Changing screen count requires a server restart.
   - _Next step:_ Allow dynamic screen registration (`register-screen`) or runtime rig reconfiguration endpoint.
3. **Standalone Multi-Machine Clock Alignment:**
   - Inside `/rig/` (`embedded=1`), a single parent `requestAnimationFrame()` eliminates cross-screen tearing completely (`0` frame skew).
   - Across 5 separate physical PCs (`lg1..lg5`), network jitter of `1–5 ms` can still cause occasional adjacent-tick compositing unless clients render against synchronized server timestamps (`timestamp + fixedRenderDelay`) with interpolation.
4. **Post–Google Earth Pro Geospatial Layer (June 2027 Horizon):**
   - `LGWebStarterKit` currently provides abstract 2D Canvas and 3D Three.js Aquarium views.
   - _Next step:_ Plug in **CesiumJS / MapLibre GL / Google Photorealistic 3D Tiles** using this same synchronized camera-frustum & controller architecture, plus a **Flutter mobile controller bridge** (`lg-server`/SSH).
5. **Runtime Config via `.env`:**
   - Currently reads `process.env.PORT`, `process.env.SCREENS`, and `process.env.BEZEL_PX` directly from the shell (`.env.example` provided for reference without adding a `dotenv` runtime dependency).
