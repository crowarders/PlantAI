---
name: verify-plantai
description: "Drive the local PlantAI web app (Vite + React Mongolian plant assistant) in headless Chrome and prove a user-facing feature. Use when launching PlantAI, smoke-checking a local instance, or verifying encyclopedia, calendar, scan, advisor, or account behavior."
---

# Verify PlantAI

PlantAI's primary surface is the web UI in `plantai-deploy` (React 18, Vite 5). Vercel serverless routes under `plantai-deploy/api/` and the Capacitor Android app are separate surfaces. This skill drives the web UI. It does not deploy, and it does not talk to production `https://plant-ai-five.vercel.app`.

The dev server has no database. Guest state is `localStorage` in a per-run Chrome profile. Encyclopedia and calendar data ship in the JS bundle, so a fresh profile is a usable guest with no seed step. `npm run dev` does not mount `/api/*`. Flows that need a signed-in user or an AI reply stop at the login gate unless a real API is running. Do not invent a session or a model response.

Run every command from the repo root with the Launch variables exported. Commands exit non-zero when the assertion fails and print the visible button and heading names.

## Launch

Install app dependencies and the harness once per checkout. The harness uses system Google Chrome and does not download a Playwright browser.

```bash
cd plantai-deploy
npm ci
cd ..
PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install --prefix .cursor/skills/verify-plantai
```

Optional, not part of bringing the UI up: `npm test` and `npm run build` inside `plantai-deploy`. There is no lint script. `npm test` mocks `fetch` and checks `api/chat.js` only.

Pick a free app port and a different Chrome debugging port. Two verification runs need different `RUN_ID`, `PLANT_PORT`, and `PLANT_CDP_PORT`. Reusing a live `PLANT_VERIFY_DIR` makes `launch` refuse.

```bash
export RUN_ID="${RUN_ID:-verify}"
export PLANT_PORT="${PLANT_PORT:-4173}"
export PLANT_CDP_PORT="${PLANT_CDP_PORT:-9333}"
export PLANT_URL="http://127.0.0.1:${PLANT_PORT}"
export PLANT_VERIFY_DIR="/tmp/plantai-verify-${RUN_ID}"
```

Start Vite and wait until the guest home screen is actually rendered (hero heading `PlantAI` and the desktop nav button `📚 Лавлах` at 1280×900), not merely until the port accepts TCP:

```bash
node .cursor/skills/verify-plantai/scripts/drive.mjs launch
```

Ready output includes `status=ready`, `url=http://127.0.0.1:4173` (or the chosen port), `heading=PlantAI`, and `pid=` of the `npm` process group. Vite's own log is `$PLANT_VERIFY_DIR/vite.log` and contains `Local: http://127.0.0.1:<port>/`.

`launch` fails if that port is already taken, or if `$PLANT_VERIFY_DIR/vite.pid` is still alive. It does not attach to a server it did not start.

Tear down with Cleanup. A failed launch kills the process group it spawned.

## Doctor

Read-only check. Run it before driving whenever the page looks wrong. It does not click, type, or clear storage.

```bash
node .cursor/skills/verify-plantai/scripts/drive.mjs doctor
```

Success prints `status=ok`, the URL, the recorded pid, `title=PlantAI - Ургамлын өвчин оношлогоо`, and `heading=PlantAI`. Doctor fails unless all of these are true:

- `$PLANT_VERIFY_DIR/vite.pid` exists and that process is alive
- `/proc/net/tcp` shows `PLANT_PORT` in state `LISTEN`, and the socket inode belongs to that pid or a descendant (a foreign listener is a refusal, not a pass). Do not require `ss`; this environment does not ship it
- `GET $PLANT_URL` returns 200 and the PlantAI document title
- a temporary headless Chrome window at 1280×900 shows the `PlantAI` h1 and the `📚 Лавлах` button, then that temporary window is closed

Doctor does not prove `/api/*`. Those routes 404 under Vite.

## Drive

Open one persistent headless Chrome pointed at this run's profile, clear `localStorage`, and reload as a logged-out guest. Later commands reconnect to that browser. Do not call `browser.close` yourself; `close` and `cleanup` stop the process this run started.

```bash
node .cursor/skills/verify-plantai/scripts/drive.mjs open
```

Viewport is 1280×900, which is above the 640px breakpoint, so the desktop nav (`.nav-desk`) is the entry point. The bottom tab bar and `.nav-mob` are `display: none` at this width and are not in the accessibility tree. Drive mobile labels only after resizing; this harness does not resize.

Role queries are exact. If more than one control matches, the command fails until you pass `--nth` (0-based DOM order). Placeholder and text queries are exact unless you pass `--exact false`.

| Action | Command |
| --- | --- |
| Click a control | `node .cursor/skills/verify-plantai/scripts/drive.mjs click --role button --name "📚 Лавлах"` |
| Click a non-button label | `node .cursor/skills/verify-plantai/scripts/drive.mjs click --text "Бүртгүүлэх" --nth 1` |
| Click the backdrop of an open modal | `node .cursor/skills/verify-plantai/scripts/drive.mjs click --selector ".overlay" --position 8,8` |
| Fill a placeholder | `node .cursor/skills/verify-plantai/scripts/drive.mjs fill --placeholder "🔍 Өвчин, таримал хайх..." --value "Гельминтоспориоз"` |
| Clear a field | `node .cursor/skills/verify-plantai/scripts/drive.mjs fill --placeholder "🔍 Өвчин, таримал хайх..." --value ""` |
| Attach the fixture photo on the active scan tab | `node .cursor/skills/verify-plantai/scripts/drive.mjs upload --file .cursor/skills/verify-plantai/fixtures/leaf.png` |
| Assert visible text | `node .cursor/skills/verify-plantai/scripts/drive.mjs expect --text "1 өвчин"` |
| Assert a substring | `node .cursor/skills/verify-plantai/scripts/drive.mjs expect --text "Helminthosporium sativum" --exact false` |
| Assert text is gone | `node .cursor/skills/verify-plantai/scripts/drive.mjs expect-absent --text "Гельминтоспориоз"` |
| Assert a role | `node .cursor/skills/verify-plantai/scripts/drive.mjs expect-role --role heading --name "📚 Мэдлэгийн сан"` |
| Assert a role is gone | `node .cursor/skills/verify-plantai/scripts/drive.mjs expect-absent-role --role heading --name "Нэвтрэх"` |
| Assert computed style | `node .cursor/skills/verify-plantai/scripts/drive.mjs expect-style --role button --name "🥔 Төмс" --prop background-color --value "rgba(74, 222, 128, 0.1)"` |
| Key press | `node .cursor/skills/verify-plantai/scripts/drive.mjs press --key Enter` |

The file input used by `upload` is `input[type="file"][accept="image/*"]:not([capture])` on the mounted tab. Diagnose, soil, weed, and pest each mount one such input. The command fails if the count is not 1.

Stable names used by the feature map:

- Desktop nav buttons: `💬 Зөвлөх`, `🌤 Хуанли`, `📚 Лавлах`, `📋 Түүх`, `Нэвтрэх`, `Бүртгүүлэх`, `🚁 АгроКонсол 🔒` (the lock suffix is present while logged out)
- Scan mode buttons: `🔬 Ургамлын өвчин оношлогоо`, `🌍 Хөрсний шинжилгээ`, `🍃 Хог ургамал таних`, `🐛 Хортон шавж таних`
- Home h1: `PlantAI`. Wordmark in the nav is the same string but not a heading
- Login modal heading: `Нэвтрэх`. Register modal heading: `Бүртгүүлэх`. Placeholders: `Имэйл`, `Нууц үг`, and on register also `Нэр` and `Нууц үг (8+)`
- There is no dialog role and no close button. Dismiss a modal by clicking `.overlay` at `8,8`

Follow `features/<feature>.md` for the journey. Start each feature with `open` unless that file says to continue from the previous screen.

## Evidence

Proof artifacts live in `.cursor/skills/verify-plantai/artifacts/<feature-id>/`. `screenshot` and `snapshot` refuse any path outside `.cursor/skills/verify-plantai/artifacts/`. Cleanup never deletes that directory.

For a UI proof, capture both the action and the resulting state:

- the commands and their stdout/stderr (a `drive.log` in the feature's artifact directory)
- a PNG whose viewport includes the nav wordmark `PlantAI` and the resulting screen
- an ARIA snapshot (`snapshot`) of the same state

```bash
mkdir -p .cursor/skills/verify-plantai/artifacts/encyclopedia
node .cursor/skills/verify-plantai/scripts/drive.mjs screenshot --path .cursor/skills/verify-plantai/artifacts/encyclopedia/results.png
node .cursor/skills/verify-plantai/scripts/drive.mjs snapshot --path .cursor/skills/verify-plantai/artifacts/encyclopedia/results.aria.txt
```

Exercise the user path. Do not set React state, write `localStorage` from the harness, or call a test-only endpoint. `npm test` is a unit check of the chat proxy with `fetch` replaced; it is not UI proof.

Side effects worth checking when a journey is allowed to complete them:

- a saved diagnosis is a card on `📋 Түүх` whose title is the disease name, and `localStorage["plantai.hist.v1"]` in the run's Chrome profile
- registration writes a user through Vercel Blob (`users.json`). This Vite launch does not do that
- AI screens call `POST /api/chat`, which the dev server does not implement

Do not point the harness at production to finish a blocked step. Do not treat `Холболтын алдаа: интернэт холболтоо шалгана уу` as a successful login, registration, or diagnosis.

## Cleanup

Stop only the Vite process group and the Chrome profile recorded for this `PLANT_VERIFY_DIR`. Do not kill by process name.

```bash
node .cursor/skills/verify-plantai/scripts/drive.mjs cleanup
```

That sends `SIGTERM`, then `SIGKILL`, to the recorded Vite pid (process group) and to every process whose command line contains `$PLANT_VERIFY_DIR/chrome-profile`, then deletes `$PLANT_VERIFY_DIR` (`vite.pid`, `vite.log`, `chrome.pid`, the profile). It prints `artifacts=.cursor/skills/verify-plantai/artifacts`. Those files must still be on disk afterward.

`close` stops only the Chrome profile and leaves Vite running.

Run `cleanup` after a failed attempt too, so the port and profile are not left behind. Then confirm the evidence files still exist.

## Helpers

The harness is `.cursor/skills/verify-plantai/scripts/drive.mjs` (Node, Playwright connected to system `google-chrome`). From the repo root, with the Launch variables exported:

```bash
node .cursor/skills/verify-plantai/scripts/drive.mjs launch
node .cursor/skills/verify-plantai/scripts/drive.mjs doctor
node .cursor/skills/verify-plantai/scripts/drive.mjs open
node .cursor/skills/verify-plantai/scripts/drive.mjs click --role button --name "📚 Лавлах"
node .cursor/skills/verify-plantai/scripts/drive.mjs fill --placeholder "🔍 Өвчин, таримал хайх..." --value "Гельминтоспориоз"
node .cursor/skills/verify-plantai/scripts/drive.mjs expect --text "1 өвчин"
node .cursor/skills/verify-plantai/scripts/drive.mjs expect --text "Helminthosporium sativum" --exact false
node .cursor/skills/verify-plantai/scripts/drive.mjs expect-absent --text "Гельминтоспориоз"
node .cursor/skills/verify-plantai/scripts/drive.mjs expect-role --role heading --name "📚 Мэдлэгийн сан"
node .cursor/skills/verify-plantai/scripts/drive.mjs expect-absent-role --role heading --name "Нэвтрэх"
node .cursor/skills/verify-plantai/scripts/drive.mjs expect-style --role button --name "🥔 Төмс" --prop background-color --value "rgba(74, 222, 128, 0.1)"
node .cursor/skills/verify-plantai/scripts/drive.mjs upload --file .cursor/skills/verify-plantai/fixtures/leaf.png
node .cursor/skills/verify-plantai/scripts/drive.mjs click --selector ".overlay" --position 8,8
node .cursor/skills/verify-plantai/scripts/drive.mjs click --text "Бүртгүүлэх" --nth 1
node .cursor/skills/verify-plantai/scripts/drive.mjs press --key Enter
node .cursor/skills/verify-plantai/scripts/drive.mjs screenshot --path .cursor/skills/verify-plantai/artifacts/encyclopedia/results.png
node .cursor/skills/verify-plantai/scripts/drive.mjs snapshot --path .cursor/skills/verify-plantai/artifacts/encyclopedia/results.aria.txt
node .cursor/skills/verify-plantai/scripts/drive.mjs close
node .cursor/skills/verify-plantai/scripts/drive.mjs cleanup
```

`fixtures/leaf.png` is a 10×10 PNG used only to prove the photo picker reaches `✅ Зураг бэлэн`. It is not a real leaf and must not be treated as a diagnosis.

`click --text "Бүртгүүлэх" --nth 1` is the span inside the open login modal. `--nth 0` is the desktop nav button, which `.overlay` covers until the modal is dismissed.

Chrome is started with `--headless=new --no-sandbox --disable-dev-shm-usage` and a user-data-dir inside `$PLANT_VERIFY_DIR`. `--no-sandbox` is required for this verification browser in a container; it is not a change to the app.

Feature recipes are in `features/README.md`.
