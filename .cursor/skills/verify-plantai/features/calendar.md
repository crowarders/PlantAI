# Planting calendar

The calendar shows this month's sow, grow, and harvest lists for the bundled Mongolian crop schedule, a 12-month grid, and a written tip for each crop. It does not call the API.

## Sub-features

- `cal-open` opens the calendar from the desktop nav.
- `cal-month` shows the current local month in the work list heading.
- `cal-crop` shows the potato row and its planting tip.
- `cal-back` returns to the diagnose home screen.

## How to get to it (user POV)

- Choose `🌤 Хуанли` in the desktop nav.
- On a phone-width window, choose `Хуанли` in the bottom tab bar. This harness stays at 1280×900, so use the desktop button.
- Choose `🌤 Тариалалтын хуанли` in the footer. That control is a span, not a button; the harness drives the nav button.

## Driving it with plantai-drive

Preconditions:

- Doctor printed `status=ok` for this run's URL.
- `open` has just loaded a logged-out guest.
- No API key is required. The month number is the browser's local month, not a fixture.

- **Open calendar.** Choose `🌤 Хуанли`. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs click --role button --name "🌤 Хуанли"`. The heading reads `🌤 Тариалалтын хуанли`. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs expect-role --role heading --name "🌤 Тариалалтын хуанли"`.
- **This month.** The work list heading contains `Энэ сард (` and `-р сар) хийх ажил`. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs expect --text "Энэ сард (" --exact false` and `node .cursor/skills/verify-plantai/scripts/drive.mjs expect --text "-р сар) хийх ажил" --exact false`.
- **Potato tip.** The potato row and its tip are on the page. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs expect --text "🥔 Төмс"` and `node .cursor/skills/verify-plantai/scripts/drive.mjs expect --text "5-р сарын дунд үеэс хөрс 8°C дулаарсны дараа суулгана" --exact false`.
- **Proof.** Run `node .cursor/skills/verify-plantai/scripts/drive.mjs screenshot --path .cursor/skills/verify-plantai/artifacts/calendar/month.png` and `node .cursor/skills/verify-plantai/scripts/drive.mjs snapshot --path .cursor/skills/verify-plantai/artifacts/calendar/month.aria.txt`. The snapshot contains `PlantAI`, `🌤 Тариалалтын хуанли`, and `🥔 Төмс`.
- **Back.** Choose `← Буцах`. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs click --role button --name "← Буцах"`. The diagnose prompt is back. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs expect --text "Ургамлын зургаа оруулна уу"`.

## Gotchas

- Month cells with no sow, grow, or harvest phase render an em dash, not a blank page. December is outside every crop's sow, grow, and harvest arrays in the bundle, so all three lists are `—` in December. That is a populated off-season board. Do not fail the calendar for it.
- Do not hard-code the month number. Assert the two stable pieces of the heading.
- The phase legend and the grid are color, not text. The crop name and the tip sentence are the text proof.
- `🥔 Төмс` is also a weed-crop chip, but that chip is not mounted on the calendar tab. One match is expected here.
