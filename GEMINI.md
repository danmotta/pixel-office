# Pixel Office — Engineering & Visual QA Guardrails

## Pixel-Art Perspective & Layout QA
- **Projection Consistency:** Keep all campus sprites strictly orthogonal **Top-Down 3/4** (`imageSmoothingEnabled = false`, `NearestNeighbor` atlas packing). Never mix 45° isometric assets into the canvas.
- **No Overlapping Labels/Props:** Keep room nameplate pills straddling the top wall border (`pillY = y - 7`, compact auto-width) and anchor wall-mounted props / tall floor furniture in non-overlapping Y bands (`y + 24..28`). Place corridor furniture on room seams away from doorways.
- **Visual Verification:** After modifying `scripts/pack-topdown-atlas.ps1`, sprite maps, or canvas room layout, inspect the updated atlas and a `1280x800` runtime screenshot via `read_file` to confirm there are no overlaps or clipping.

## MCP Server, Bundle & Chrome Extension Invariants
- **Bundle & Stdout Caps:** Keep `dist/office-app.html` strictly under `2 MiB` (inline base64 atlases + esbuild bundle). Never write non-JSON logs to `stdout` in `dist/mcp-server.mjs`.
- **Background Tab Throttling (Gemini Web):** Chrome throttles `setInterval` in background tabs to `>= 60s`. Keep `GEMINI_OFFLINE_MS >= 5 min`, refresh open Gemini tabs via `chrome.alarms`, and keep `lastHeartbeatAt` (liveness) separate from `lastActivityAt` (idle/sleep detection).
- **Asset Licensing:** Before pushing updated binary sprite atlases to a public GitHub repo, distinguish CC0 packs (e.g., Kenney) from non-CC0 itch.io packs (e.g., LimeZu) and warn the user if non-CC0 assets are staged for public redistribution.

## Build & Verification Gate
- Before packaging a release ZIP or committing/pushing changes, run:
  1. `npm.cmd run build`
  2. `node scripts/verify-ui.mjs` (syntax check, atlas key parity, `< 2 MiB` bundle cap, and ephemeral HTTP bridge smoke tests)
- Do **not** run `git push` until the user has reviewed the local build (`http://127.0.0.1:4748` and `/mini`) and explicitly approved pushing.
