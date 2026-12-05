# Agronomist chat

The advisor shows a Mongolian greeting and five suggested questions. A guest who sends a question gets the login modal. The question is not added to the transcript until a user exists. A real reply needs the chat API.

## Sub-features

- `chat-open` opens the advisor from the desktop nav.
- `chat-suggest` shows the five starter questions.
- `chat-gate` opens login and does not append the question.
- `chat-reply` is the signed-in model reply. It is blocked without a real API.

## How to get to it (user POV)

- Choose `💬 Зөвлөх` in the desktop nav.
- On a phone-width window, choose `Зөвлөх` in the bottom tab bar. This harness stays at 1280×900, so use the desktop button.
- Choose `💬 AI зөвлөх` in the footer. That control is a span; the harness drives the nav button.

## Driving it with plantai-drive

Preconditions:

- Doctor printed `status=ok` for this run's URL.
- `open` has just loaded a logged-out guest.
- `chat-reply` needs a logged-in user plus `JWT_SECRET`, `ANTHROPIC_API_KEY`, and `BLOB_READ_WRITE_TOKEN` on a server that mounts `/api/chat`. This Vite launch has none of those. Stop after the login gate.

- **Open advisor.** Choose `💬 Зөвлөх`. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs click --role button --name "💬 Зөвлөх"`. The heading reads `💬 AI Агрономч зөвлөх` and the greeting `Сайн байна уу! Би таны агрономч зөвлөх.` is visible. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs expect-role --role heading --name "💬 AI Агрономч зөвлөх"` and `node .cursor/skills/verify-plantai/scripts/drive.mjs expect --text "Сайн байна уу! Би таны агрономч зөвлөх."`.
- **Suggestions.** The starter question is a button. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs expect-role --role button --name "Төмсний фитофтороос хэрхэн сэргийлэх вэ?"`.
- **Login gate.** Choose that question. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs click --role button --name "Төмсний фитофтороос хэрхэн сэргийлэх вэ?"`. The heading `Нэвтрэх` is visible. The question stays a button and is not posted as a user bubble; the composer placeholder is still empty of that sentence as a sent message because the greeting remains. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs expect-role --role heading --name "Нэвтрэх"` and `node .cursor/skills/verify-plantai/scripts/drive.mjs expect --text "Сайн байна уу! Би таны агрономч зөвлөх."`.
- **Proof.** Run `node .cursor/skills/verify-plantai/scripts/drive.mjs screenshot --path .cursor/skills/verify-plantai/artifacts/advisor/login-gate.png` and `node .cursor/skills/verify-plantai/scripts/drive.mjs snapshot --path .cursor/skills/verify-plantai/artifacts/advisor/login-gate.aria.txt`. The snapshot contains `Нэвтрэх` and `Сайн байна уу! Би таны агрономч зөвлөх.`
- **Dismiss.** Click the backdrop. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs click --selector ".overlay" --position 8,8`. The login heading is gone and the nav button `Нэвтрэх` remains. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs expect-absent-role --role heading --name "Нэвтрэх"`.
- **Signed-in reply.** Unmet on this launch. Report `chat-reply` as not verified. Do not accept `Сервер алдаа` or `Холболтын алдаа: интернэт холболтоо шалгана уу` as the agronomist's answer.

## Gotchas

- `sendChat` checks `user` before it appends the message. A guest transcript stays on the greeting. Do not assert that the question text disappeared; the suggestion button still shows it.
- The composer placeholder is `Асуултаа бичнэ үү...`. The send control's accessible name is `➤`.
- The footer is hidden while the chat tab is open (`tab !== "chat"`).
- A completed reply is `POST /api/chat` with model `claude-sonnet-5`. The unit file `plantai-deploy/tests/chat.test.mjs` covers that handler with a fake `fetch`. It does not prove this screen.
- `🗑 Цэвэрлэх` exists only after `chat.length > 0`. It is absent for a guest.
