# Photo scan

Photo scan lets a farmer attach a picture for disease diagnosis, soil analysis, weed identification, or pest identification, optionally pick a crop, and then run the AI. Logged out, the AI buttons open the login modal and do not call the model.

## Sub-features

- `scan-disease-ready` attaches a photo on the disease tab and shows the crop chips plus `🔬 Оношлогоо хийх`.
- `scan-disease-gate` opens login when a guest runs diagnosis.
- `scan-soil` switches to the soil prompt.
- `scan-weed` switches to the weed prompt and selects the potato field type.
- `scan-pest` switches to the pest prompt.
- `scan-ai-result` is the signed-in model result. It is blocked without a real API.

## How to get to it (user POV)

- The app opens on `🔬 Ургамлын өвчин оношлогоо`.
- Choose `🌍 Хөрсний шинжилгээ`, `🍃 Хог ургамал таних`, or `🐛 Хортон шавж таних` in the mode row under the hero.
- Choose the matching footer line (`🔬 Өвчин оношлогоо`, `🌍 Хөрс шинжилгээ`, `🍃 Хог ургамал таних`, `🐛 Хортон шавж таних`). Those are spans; the harness drives the mode buttons.
- On a phone-width window the bottom tab `Оношлох` returns to this group. This harness stays at 1280×900.

## Driving it with plantai-drive

Preconditions:

- Doctor printed `status=ok` for this run's URL.
- `open` has just loaded a logged-out guest, so the disease tab is showing.
- The fixture file `.cursor/skills/verify-plantai/fixtures/leaf.png` exists. It only proves the picker, not a disease.
- `scan-ai-result` additionally needs a logged-in user, which this Vite launch cannot create. Stop at the login gate and report that precondition. Do not continue into a fake diagnosis.

- **Attach a photo.** On the disease tab, provide the fixture. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs upload --file .cursor/skills/verify-plantai/fixtures/leaf.png`. The status reads `✅ Зураг бэлэн`, the crop chip `🌾 Буудай` is visible, and the button `🔬 Оношлогоо хийх` is visible. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs expect --text "✅ Зураг бэлэн"`, `node .cursor/skills/verify-plantai/scripts/drive.mjs expect-role --role button --name "🌾 Буудай"`, and `node .cursor/skills/verify-plantai/scripts/drive.mjs expect-role --role button --name "🔬 Оношлогоо хийх"`.
- **Select a crop.** Choose `🥔 Төмс`. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs click --role button --name "🥔 Төмс"`. The selected chip's computed background is `rgba(74, 222, 128, 0.1)`. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs expect-style --role button --name "🥔 Төмс" --prop background-color --value "rgba(74, 222, 128, 0.1)"`.
- **Login gate.** Choose `🔬 Оношлогоо хийх`. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs click --role button --name "🔬 Оношлогоо хийх"`. The login heading `Нэвтрэх` is visible and no diagnosis heading `Оношлогооны үр дүн` appears. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs expect-role --role heading --name "Нэвтрэх"` and `node .cursor/skills/verify-plantai/scripts/drive.mjs expect-absent --text "Оношлогооны үр дүн"`.
- **Dismiss login.** Click the backdrop. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs click --selector ".overlay" --position 8,8`. The login heading is gone. The nav button `Нэвтрэх` stays. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs expect-absent-role --role heading --name "Нэвтрэх"`.
- **Soil.** Choose `🌍 Хөрсний шинжилгээ`. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs click --role button --name "🌍 Хөрсний шинжилгээ"`. The prompt reads `Хөрсний зургаа оруулна уу`. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs expect --text "Хөрсний зургаа оруулна уу"`.
- **Weed.** Choose `🍃 Хог ургамал таних`. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs click --role button --name "🍃 Хог ургамал таних"`. The prompt reads `Хог ургамлын зургаа оруулна уу` and the field question is visible. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs expect --text "Хог ургамлын зургаа оруулна уу"` and `node .cursor/skills/verify-plantai/scripts/drive.mjs expect --text "Ямар талбайд ургаж байна вэ?" --exact false`.
- **Weed field.** Choose `🥔 Төмс`. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs click --role button --name "🥔 Төмс"`. That chip's background is `rgb(22, 163, 74)`. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs expect-style --role button --name "🥔 Төмс" --prop background-color --value "rgb(22, 163, 74)"`.
- **Pest.** Choose `🐛 Хортон шавж таних`. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs click --role button --name "🐛 Хортон шавж таних"`. The prompt reads `Хортон шавжийн зургаа оруулна уу`. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs expect --text "Хортон шавжийн зургаа оруулна уу"`.
- **Proof of the pest prompt.** The pest prompt is the screen left open by the previous step. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs screenshot --path .cursor/skills/verify-plantai/artifacts/scan/pest-prompt.png` and `node .cursor/skills/verify-plantai/scripts/drive.mjs snapshot --path .cursor/skills/verify-plantai/artifacts/scan/pest-prompt.aria.txt`. The snapshot contains `PlantAI` and `Хортон шавжийн зургаа оруулна уу`. The guest login gate is the `Нэвтрэх` heading asserted above, not a diagnosis card.
- **Signed-in AI result.** Unmet on this launch: there is no local user store. Report `scan-ai-result` as not verified. Do not accept a fallback card titled `Оношлогоо тодорхойлогдсонгүй` as a successful diagnosis.

## Gotchas

- `diagnose`, `analyzeSoil`, `analyzeWeed`, and `analyzePest` return immediately with `setModal("login")` when `user` is null. They do not `fetch` until a session exists. The login heading is the guest result.
- Completing a result needs `JWT_SECRET`, `ANTHROPIC_API_KEY`, and `BLOB_READ_WRITE_TOKEN` on a server that actually mounts `plantai-deploy/api/`. Vite does not. `VITE_API_BASE` is read only by the Capacitor build.
- After a weed or pest photo is attached, the mode tab and the action button share one accessible name (`🍃 Хог ургамал таних` or `🐛 Хортон шавж таних`). Pass `--nth 1` for the action button. The disease action is `🔬 Оношлогоо хийх` and the soil action is `🌍 Хөрс шинжлэх`, so those names stay unique. This guest recipe never attaches a weed or pest photo, so those mode buttons stay unique.
- Crop chips do not set `aria-pressed`. On the disease tab the selected chip background is `rgba(74, 222, 128, 0.1)` and the idle chip is `rgb(12, 22, 12)`. On the weed tab the selected field chip background is `rgb(22, 163, 74)`. Those are different controls that share the name `🥔 Төмс` only across tabs, and only one tab is mounted.
- `upload` targets the single non-`capture` file input on the mounted tab. Switching tabs unmounts the previous input and its preview.
- The guest copy under a ready photo says a login is required (`Оношлогоо хийхийн тулд`, `Шинжилгээ хийхийн тулд`, or `Таних функцийг ашиглахын тулд`). That sentence is not itself a completed scan.
- The 10×10 fixture must not be described as a recognized disease.
