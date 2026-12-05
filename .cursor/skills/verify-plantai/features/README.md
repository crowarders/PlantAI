# PlantAI verification map

This directory is the maintained source for verifying the user-facing behavior of the PlantAI web app. Read the index before driving the app, then use the matching feature file as the recipe.

## Baseline preconditions

- Repo root is the working directory. `plantai-deploy/node_modules` is installed with `npm ci`.
- The harness dependencies are installed with `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install --prefix .cursor/skills/verify-plantai`.
- `PLANT_URL` is `http://127.0.0.1:$PLANT_PORT` on a Vite process started by `drive.mjs launch` for this `PLANT_VERIFY_DIR`.
- `drive.mjs doctor` prints `status=ok`, that URL, and `heading=PlantAI`.
- `drive.mjs open` has cleared `localStorage`, so the guest is logged out.
- Never drive an instance that was not started by this verification run, and never point `PLANT_URL` at production.

## Driving conventions

- Start every recipe from the logged-out home screen (`open`) unless its preconditions say to continue.
- Viewport is 1280×900. Use the desktop nav buttons, not the mobile tab bar.
- Prefer role, accessible name, and placeholder. Pass `--nth` when a name matches more than one control.
- Treat every command as literal. Keep quoted Mongolian labels unchanged.
- Run browser actions through `node .cursor/skills/verify-plantai/scripts/drive.mjs`.
- Restore the guest with `open` after a journey that leaves a modal or another tab open. Do not delete `artifacts/` during cleanup.

## Proof and skip reporting

- Capture the user action and the resulting state, not only the final screen.
- UI proof includes an ARIA snapshot and a screenshot that shows the `PlantAI` nav wordmark.
- Record the feature id and the entry point with the command transcript in `artifacts/<feature-id>/drive.log`.
- A journey that needs `JWT_SECRET`, `ANTHROPIC_API_KEY`, or `BLOB_READ_WRITE_TOKEN` is blocked on this Vite launch. Report the unmet precondition from that feature's Gotchas. Do not stub the API, do not mark the login gate as a completed diagnosis or chat reply, and do not report a skipped entry point as verified through a different path.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph describing the user-visible behavior. It then uses exactly four H2 sections in this order.

1. `Sub-features` lists short IDs with one line for each behavior.
2. `How to get to it (user POV)` lists every user entry point.
3. `Driving it with plantai-drive` starts with `Preconditions:` and uses labeled bullets that pair each user action with an exact command and observable result.
4. `Gotchas` lists traps that can waste or invalidate a verification run.

## Features

- [Knowledge library](./encyclopedia.md) covers disease search, empty search, the free-tier paywall, and pest search. No API key.
- [Planting calendar](./calendar.md) covers the month board and a crop tip. No API key.
- [Photo scan](./scan.md) covers disease, soil, weed, and pest pickers up to the login gate. The AI result needs a real API.
- [Agronomist chat](./advisor.md) covers the suggestion list and the login gate. A model reply needs a real API.
- [Account and plans](./account.md) covers history's logged-out state, register validation, and the pricing sheet. Creating a user needs a real API.

## Not in this seed

- Android shell (`plantai-deploy/android`, Capacitor). Same UI, different API origin.
- Admin approval at `/?admin=1` (`ADMIN_SECRET`, `BLOB_READ_WRITE_TOKEN`).
- AgroConsole handoff (`🚁 АгроКонсол 🔒` opens login while logged out; a VIP handoff calls `/api/auth/agroconsole-token`).
- Bank checkout after `Сонгох` (`/api/vip/info`, `/api/vip/request`, `BANK_NAME`, `BANK_ACCOUNT`, `BANK_HOLDER`, `NTFY_TOPIC`).
