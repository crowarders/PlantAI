# Knowledge library

The library lets a logged-out farmer search the bundled disease list and the bundled pest list, see a zero-result count, and hit the free-tier paywall that hides entries after the first 10.

## Sub-features

- `encyc-open` opens the library from the desktop nav.
- `encyc-disease-match` filters diseases by name and shows the matching crop and pathogen.
- `encyc-empty` shows a zero count for a query that matches nothing.
- `encyc-paywall` shows the free-tier lock after the search is cleared.
- `encyc-pest-match` switches to pests and filters by pest name.
- `encyc-back` returns to the diagnose home screen.

## How to get to it (user POV)

- Choose `📚 Лавлах` in the desktop nav.
- On a phone-width window, choose `Лавлах` in the bottom tab bar. This harness stays at 1280×900, so use the desktop button.
- The footer has no library link. Diagnose, soil, weed, pest, chat, and calendar are the footer links.

## Driving it with plantai-drive

Preconditions:

- Doctor printed `status=ok` for this run's URL.
- `open` has just loaded a logged-out guest.
- No API key is required.

- **Open library.** Choose `📚 Лавлах`. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs click --role button --name "📚 Лавлах"`. A heading named `📚 Мэдлэгийн сан` is visible. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs expect-role --role heading --name "📚 Мэдлэгийн сан"`.
- **Disease match.** Type `Гельминтоспориоз` into the disease search. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs fill --placeholder "🔍 Өвчин, таримал хайх..." --value "Гельминтоспориоз"`. The count reads `1 өвчин`, the card title is `Гельминтоспориоз`, the crop chip reads `🌾 Буудай`, and the pathogen line contains `Helminthosporium sativum`. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs expect --text "1 өвчин"`, `node .cursor/skills/verify-plantai/scripts/drive.mjs expect --text "Гельминтоспориоз"`, `node .cursor/skills/verify-plantai/scripts/drive.mjs expect --text "🌾 Буудай"`, and `node .cursor/skills/verify-plantai/scripts/drive.mjs expect --text "Helminthosporium sativum" --exact false`.
- **Proof of the match.** Capture this result, with the nav still showing `PlantAI`. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs screenshot --path .cursor/skills/verify-plantai/artifacts/encyclopedia/results.png` and `node .cursor/skills/verify-plantai/scripts/drive.mjs snapshot --path .cursor/skills/verify-plantai/artifacts/encyclopedia/results.aria.txt`. Both artifacts contain `Гельминтоспориоз` and the snapshot contains `PlantAI`.
- **Empty query.** Replace the query with `qqqq-nomatch`. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs fill --placeholder "🔍 Өвчин, таримал хайх..." --value "qqqq-nomatch"`. The count reads `0 өвчин` and `Гельминтоспориоз` is gone. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs expect --text "0 өвчин"` and `node .cursor/skills/verify-plantai/scripts/drive.mjs expect-absent --text "Гельминтоспориоз"`.
- **Clear and paywall.** Clear the search. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs fill --placeholder "🔍 Өвчин, таримал хайх..." --value ""`. The free list is capped and a button named `Эрх авах` is visible under a line that contains `Бүх`. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs expect --text "Бүх " --exact false` and `node .cursor/skills/verify-plantai/scripts/drive.mjs expect-role --role button --name "Эрх авах"`.
- **Pest match.** Choose `🐛 Хортон шавж`, then search `Гессийн ялаа`. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs click --role button --name "🐛 Хортон шавж"` and `node .cursor/skills/verify-plantai/scripts/drive.mjs fill --placeholder "🔍 Шавж, таримал хайх..." --value "Гессийн ялаа"`. The count reads `1 хортон шавж`, the card title is `Гессийн ялаа`, and the latin line contains `Mayetiola destructor`. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs expect --text "1 хортон шавж"`, `node .cursor/skills/verify-plantai/scripts/drive.mjs expect --text "Гессийн ялаа"`, and `node .cursor/skills/verify-plantai/scripts/drive.mjs expect --text "Mayetiola destructor" --exact false`.
- **Back.** Choose `← Буцах`. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs click --role button --name "← Буцах"`. The diagnose prompt `Ургамлын зургаа оруулна уу` is visible. Run `node .cursor/skills/verify-plantai/scripts/drive.mjs expect --text "Ургамлын зургаа оруулна уу"`.

## Gotchas

- Search is client-side over the bundled lists. A result here does not mean `/api/chat` or the photo diagnosis works.
- Logged-out users see 10 disease cards and 10 pest cards, then `Эрх авах`. A one-hit search still shows that hit because 1 is within the cap. Assert `1 өвчин`, not the absence of the paywall, on a narrow query.
- `Гельминтоспориоз` is the first wheat disease, so it is also on the unfiltered first page. Only the `qqqq-nomatch` step proves the row can disappear.
- `Фитофтор` is the wrong fixture query: it is the name of both a potato disease and a tomato disease, so the count is not 1.
- The pathogen and latin names sit in a longer line (`🍄 Мөөгөнцөр • Helminthosporium sativum`, `Хос далавчтан • Галлиц • Mayetiola destructor`). Match them with `--exact false`.
- The disease placeholder and the pest placeholder are different strings. Filling the disease placeholder after switching category fails because that input is gone.
- Below 640px the desktop nav is `display: none` and the bottom tab's accessible name is `📚Лавлах` with no space. Do not use that name at the harness viewport.
- The library does not use `aria-pressed` on `🦠 Өвчин` / `🐛 Хортон шавж`. The visible heading of the count (`өвчин` vs `хортон шавж`) is the state to assert.
