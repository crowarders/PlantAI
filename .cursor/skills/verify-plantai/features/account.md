# Account and plans

A guest who opens history is asked to log in. Register rejects an empty form and a short password in the browser before any request. The pricing sheet shows the three plans and the monthly prices. Creating an account, signing in, and sending a payment request need the API.

## Sub-features

- `acct-history-gate` shows the logged-out history empty state.
- `acct-register-validate` shows the client-side register errors.
- `acct-pricing` opens the plan sheet from the library paywall and shows the monthly prices.
- `acct-register-server` creates a user. It is blocked without a real API.

## How to get to it (user POV)

- Choose `📋 Түүх` in the desktop nav, then `Нэвтрэх` on the history card.
- Choose `Нэвтрэх` or `Бүртгүүлэх` in the desktop nav.
- On a phone-width window, choose `Нэвтрэх` in the top bar or `Түүх` in the bottom tab bar. This harness stays at 1280×900.
- Choose `Эрх авах` on the library paywall to open plans. The nav `⭐ Эрх` button exists only after login.

## Driving it with plantai-drive

Preconditions:

- Doctor printed `status=ok` for this run's URL.
- `open` has just loaded a logged-out guest.
- `acct-register-server` needs `JWT_SECRET` and `BLOB_READ_WRITE_TOKEN` on a server that mounts `/api/auth/register`. This Vite launch does not. Do not treat a connection error as a created account.

- **History gate.** Choose `📋 Түүх`. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs click --role button --name "📋 Түүх"`. The heading reads `📋 Оношлогооны түүх` and the card reads `Нэвтрэнэ үү`. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs expect-role --role heading --name "📋 Оношлогооны түүх"` and `node .cursor/skills/verify-plantai/scripts/drive.mjs expect --text "Нэвтрэнэ үү"`.
- **Open login from the card.** The nav and the card each have a `Нэвтрэх` button. Choose the card, which is `--nth 1`. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs click --role button --name "Нэвтрэх" --nth 1`. The heading `Нэвтрэх` is visible. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs expect-role --role heading --name "Нэвтрэх"`.
- **Switch to register.** The login modal covers the nav, so the nav `Бүртгүүлэх` button cannot be clicked. Choose the `Бүртгүүлэх` span in the modal (`Шинэ?`). It is not a button. The nav button is `--nth 0` and the span is `--nth 1`. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs click --text "Бүртгүүлэх" --nth 1`. The heading reads `Бүртгүүлэх`. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs expect-role --role heading --name "Бүртгүүлэх"`.
- **Empty form.** The nav button and the submit button are both `Бүртгүүлэх`. Choose the submit button, `--nth 1`. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs click --role button --name "Бүртгүүлэх" --nth 1`. The error reads `Бүх талбарыг бөглөнө үү`. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs expect --text "Бүх талбарыг бөглөнө үү"`.
- **Short password.** Fill the three fields, then submit again. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs fill --placeholder "Нэр" --value "Батаа"`, `node .cursor/skills/verify-plantai/scripts/drive.mjs fill --placeholder "Имэйл" --value "bataa@example.mn"`, `node .cursor/skills/verify-plantai/scripts/drive.mjs fill --placeholder "Нууц үг (8+)" --value "short"`, and `node .cursor/skills/verify-plantai/scripts/drive.mjs click --role button --name "Бүртгүүлэх" --nth 1`. The error reads `Нууц үг 8+ тэмдэгт`. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs expect --text "Нууц үг 8+ тэмдэгт"`.
- **Pricing sheet.** Dismiss the modal, open the library, and choose `Эрх авах`. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs click --selector ".overlay" --position 8,8`, `node .cursor/skills/verify-plantai/scripts/drive.mjs click --role button --name "📚 Лавлах"`, and `node .cursor/skills/verify-plantai/scripts/drive.mjs click --role button --name "Эрх авах"`. The heading reads `Ургацаа хамгаалж, зардлаа хэмнэ`. The free card line is `✅ Өдөрт 3 оношлогоо`, so match `Өдөрт 3 оношлогоо` with `--exact false`. Monthly prices read `₮59,900` and `₮79,000`. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs expect-role --role heading --name "Ургацаа хамгаалж, зардлаа хэмнэ"`, `node .cursor/skills/verify-plantai/scripts/drive.mjs expect --text "Өдөрт 3 оношлогоо" --exact false`, `node .cursor/skills/verify-plantai/scripts/drive.mjs expect --text "₮59,900" --exact false`, and `node .cursor/skills/verify-plantai/scripts/drive.mjs expect --text "₮79,000" --exact false`.
- **Proof.** Run `node .cursor/skills/verify-plantai/scripts/drive.mjs screenshot --path .cursor/skills/verify-plantai/artifacts/account/pricing.png` and `node .cursor/skills/verify-plantai/scripts/drive.mjs snapshot --path .cursor/skills/verify-plantai/artifacts/account/pricing.aria.txt`. The snapshot contains `Ургацаа хамгаалж, зардлаа хэмнэ` and `₮59,900`.
- **Server registration.** Unmet on this launch. Report `acct-register-server` as not verified. A response of `Холболтын алдаа: интернэт холболтоо шалгана уу` means the request never reached a user store.

## Gotchas

- Login has no client-side required-field check. Submitting it under Vite reaches `fetch("/api/auth/login")`, gets a 404, and shows `Холболтын алдаа: интернэт холболтоо шалгана уу`. That string is a failed login.
- Register checks the empty form and the 8-character password before `fetch`. Those two errors are the local proof. A valid password would call the API.
- While the login modal is open, three controls can match `Нэвтрэх`: the nav button, the history card button, and the modal submit. History's card is `--nth 1` only before the modal opens.
- The register modal's `Нэвтрэх` and the login modal's `Бүртгүүлэх` are spans. An open `.overlay` covers the desktop nav, so the nav button is not clickable until the modal is dismissed. Use `click --text` with `--nth 1` for the in-modal span. The nav `Бүртгүүлэх` button is the logged-out entry when no modal is open, and that click also clears the form.
- The free card says `Өдөрт 3 оношлогоо`. The chat handler's default `FREE_DAILY_AI_LIMIT` is 30. Assert the rendered card, not the server default.
- `Насан турш` leaves Premium without a price (`priceOf` returns null), and that card's button becomes `Боломжгүй`. VIP lifetime is `₮1,500,000`. Stay on `Сараар` for the monthly assertion.
- `Сонгох` is two buttons (Premium and VIP). Do not click it in this guest recipe: `startCheckout` sends a guest to login, then a signed-in user to `/api/vip/info`.
- History cards for a signed-in user come from `localStorage["plantai.hist.v1"]`. A guest never sees them, even if a previous profile stored some. `open` clears storage.
