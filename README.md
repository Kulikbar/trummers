# Trummer's Staff Reference Guide

A mobile-first staff reference for Trummer's on Main (Clifton, VA). Static HTML, CSS and JavaScript on GitHub Pages at `https://kulikbar.github.io/trummers/`. No frameworks and no build step. Every file sits in the repo root, and GitHub Pages serves from the root of `main`.

Servers use it on their phones during service. A wrong fact or a wrong allergen status reaches a guest, so accuracy outranks polish.

Last checked against the repo on 11 December 2026 (commit `ae62a48`). Structure, fields, URL params and the file list were read from the code. Kitchen notes, content rules and design decisions were carried over from the earlier project notes.

---

## Rule Zero: don't hand-maintain derivable facts

Counts, ID ranges and list membership are not recorded here. They go stale within weeks of a menu change and then mislead whoever trusts them.

To see what is in the data, open `validate.html` on the live site. It reports live counts and checks every cross-file reference.

This file covers structure, conventions and decisions: things that don't change when a menu does. If this file and the code disagree, the code is right and this file needs fixing.

---

## Files

| Group | Files |
| --- | --- |
| Hubs | `index.html`, `wines.html`, `bar.html`, `food.html` |
| Wine sections | `sparkling.html`, `whites.html`, `reds.html` |
| Bar sections | `whisky.html`, `cocktails.html`, `beer.html`, `afters.html` |
| Kitchen sections | `dinner.html`, `dessert.html` |
| Tasting menu | `tasting.html` |
| Wine recommender | `recommend.html` (reads `wines.json`, linked from `wines.html`) |
| Allergy briefing | `allergies.html` (reads `food.json` and `tasting.json`, linked from `food.html`) |
| Shared styles | `site.css` (linked by all 17 pages) |
| Shared code | `shared.js` (loaded by the nine section pages, the four hubs, `allergies.html` and `recommend.html`) |
| Data check | `validate.html` (manager-facing, not linked from the hubs) |
| Data | `wines.json`, `bar.json`, `food.json`, `tasting.json`, `sections.json` |
| Home-screen icon | `icon-32.png` (browser tab), `icon-180.png` (iPhone), `icon-192.png` and `icon-512.png` (Android), `site.webmanifest` (name, colours, opens full screen) |

### Not in the repo

- **Service notes.** Earlier notes describe `service_notes.html` and `service_notes.json` (86s, specials, VIPs, notes). Neither file is in the repo. Treat the feature as unbuilt until the files are committed.
- **`spirits.html`** (back bar: gin, rum, tequila, mezcal, vodka, liqueurs). Shelved pending bartender inventory.
- **`brunch.html`.** Shelved pending the brunch menu.

### How pages work

- Every page fetches its JSON on load and renders from it. A content change is a JSON edit only.
- Each JSON file is a flat array of records, except `tasting.json`, which is one object with a `courses` array, and `sections.json`, which holds the paragraph under each section heading, keyed by page and then by category (a page with one intro uses the key `_page`). The section pages fetch it alongside their data through `loadWithSections()` in `shared.js`.
- A record's `file` field decides which page renders it. A record with an unknown `file` value renders nowhere.
- Card deep links use `?open=ID` on sparkling, whites, reds, cocktails, beer, dinner, dessert and tasting. Whisky and afters use a `#card-ID` hash.

---

## validate.html: run after every data change

A read-only page that loads the data files and checks them against each other. Open `https://kulikbar.github.io/trummers/validate.html` after any data change. It only works from the live URL, because browsers block a local file from reading other local files.

Current checks:

- Pairing links resolve
- Tasting menu pairings resolve
- Pairings hold only an ID and a note
- Glass pairings have a glass price
- Coravin pours filed as glass pours
- BTG bottle prices consistent
- Coravin flags and prices paired
- Every record has a page
- Open verification flags
- No dangling feature fields
- Beer records routed to beer
- No duplicate IDs
- Allergen keys and values (all ten keys present, each with a word that key accepts)
- Pairing count within cap
- Required fields present
- Field types (every field is the kind of value the pages expect, and no record carries a field no page reads)
- Section intros match the sections (every section has an intro in `sections.json`, none is orphaned)

**Adding a check:** push an object onto the `CHECKS` array with `{ name, why, severity, run }`. `run(D)` receives the parsed files and returns `{where, what, fix}` objects. An empty array means pass. Write a real `why`: whoever reads a failure needs to know why the rule exists before acting on it.

**`_verify` fields.** A record can carry a `_verify` string: a question for the sommelier or kitchen that nobody has answered yet. Nothing on the site displays it. The "Open verification flags" check lists them so they don't sit in the data forever. Delete the field once the question is answered.

---

## Wine

### Pages

- `wines.html`: hub with search across all three sections. Results link to `?open=ID` on the right section page.
- `sparkling.html`, `whites.html`, `reds.html`: section pages with category pills, icon filters and price filters.
- `recommend.html`: two taps to three bottles. See "Recommend page" below.

### wines.json fields

```json
{
  "id": "875",
  "cat": "Grüner Veltliner",
  "type": "white",
  "producer": "Bründlmayer",
  "name": "Ried Berg Vogelsang 1ÖTW DAC",
  "region": "Kamptal, Austria",
  "vintage": "2023",
  "abv": 13.0,
  "price": 96,
  "cert": "CS",
  "btg": false,
  "coravin": true,
  "coravin_price": 26,
  "icons": ["⚖️", "🍋", "🧂", "🌿"],
  "notes": ["White pepper", "Green apple", "Wet stone"],
  "tableside": "...",
  "pairings": ["Wiener Schnitzel", "White asparagus"],
  "story": "...",
  "trivia": ["...", "...", "..."],
  "file": "whites"
}
```

- `file` must be `sparkling`, `whites` or `reds`.
- Optional fields: `btg`, `bottle_price`, `coravin`, `coravin_price`, `lf` (large format), `_verify`.
- `abv` is a number (`13`, `12.5`), or `null` when the strength is not known. The pages add the percent sign. `price` is a number with no dollar sign.
- `name` does not include the vintage; that lives in `vintage` and the pages add it. `name` may include the region, on purpose. For some wines the place is the whole name (a wine listed simply as "Napa Valley") or part of the wine's real name (Brunello di Montalcino, Chablis), so it is not stripped. If the repeat on the card ever needs fixing, hide the region line in the page code when the name already contains it; do not edit the names.
- `type` is unreliable. Many records lack it and the rest mix capitalised and lower-case values. Don't build on it until it is cleaned up.

### By the glass

- BTG-prefix records have `price` as the glass price and `bottle_price` as glass price times four.
- Exception: `BTG-002` is a split, sold by the glass only, so it has no `bottle_price`. `validate.html` encodes this as `BTG_NO_BOTTLE`.
- Section pages show both glass and bottle prices for any wine with `btg: true` and a `bottle_price`.

### Coravin

- Coravin records have `"coravin": true` and a `coravin_price`.
- The Coravin filter exists on `whites.html` and `reds.html`, and `?coravin=true` switches it on.
- Coravin prices display in purple (`#b894e0`).
- **A Coravin pour is a glass, not a bottle.** In `food.json` it goes in `wine_pairings_btg` with `"coravin": true`, never in `wine_pairings_bottle`.

### Recommend page

`recommend.html` turns what a guest says into picks. The server taps a wine type, then either what the guest wants ("Big and bold") or what they usually drink ("Cabernet"). The page shows three bottles, labelled Easy yes, Step up and Splurge, and a glass pour when one fits. Each pick has its tableside line, its style words with the matching ones brighter, a link to the full card and a "Show another" button. A price cap sits above the picks.

- **No data of its own.** Each chip is a scoring rule in the page's `ASKS` object over fields every wine already has: points per style icon, points per section (`cat`) and points for a name match. A new wine joins the picks as soon as it is in `wines.json` with its icons. So the icons on a record now decide what gets recommended, not only how it filters.
- **Picking.** Wines scoring at least 60% of the best score for the chip, measured across the whole list, form the pool. A weaker fit is never used to fill a slot, so a chip can show fewer than three bottles, and a price cap can leave one pick or none. The pool is cut into three price bands and each band shows its best fit. The Easy yes leads with the cheapest of the near-best fits in the lowest band. A glass pour (by the glass or Coravin) has to clear the same 60% bar.
- **Unusual wines stay out of everyday chips.** `isUnusual()` catches orange and natural wines (the 🍊 icon or a Natural & Orange section) and retsina by name. They appear only under "Something unusual". This exists because the retsina is tagged herbal and mineral, which made it the cheapest match for "Mineral and savory". If another wine needs the same treatment, add it to `isUnusual()`.
- **Still rosé** (the Rosé section on the sparkling page) appears only under the Rosé chip.
- Large format bottles are never picked. A wine counts as large format if it has `lf: true`, sits in a Large Format section or carries the 🏺 icon.
- A wine with both a by-the-glass record and a bottle record (same producer, vintage and name up to the first comma) is offered as a bottle once, from the bottle record.
- The Prosecco chip skips pink and red bubbles, except Secco, which is made the way Prosecco is.
- Under the Rosé chip each pick's style line starts with Still or Sparkling, because that chip mixes the two.
- By-the-glass records are offered as bottles at `bottle_price` and as pours at `price`. Coravin pours use `coravin_price`.
- The rules are a judgment call and have not been reviewed by a sommelier. On 2026-12-18 every wine each chip can show was read against its tasting notes and the weights were tuned. A chip can only be as right as the icons on the records. Nothing in the data records sweetness, which is fine for now: every Riesling on the list is dry (confirmed December 2026). If an off-dry or sweet wine is ever added, the Riesling chip will offer it like any other until a rule says otherwise. To tune a chip, edit its weights in `ASKS`. To add a chip, add an entry. Nothing else changes.
- The page keeps the current picks in `sessionStorage`, so opening a full card and going back lands on the same wines.
- It carries its own short style words (`STYLE_WORDS`), separate from the `ICON_LABELS` filter labels on the three section pages. A new icon needs adding in both places.

### Cert tags

`Co/b` organic or biodynamic · `CS` sustainable · `PR` practicing

### Icons

**Sparkling:** ☁️⚖️💪 body · 🦴 Bone dry · 🍋 High acidity · 🍑 Fruit-forward · 🥐 Toasty/brioche · 🧈 Creamy mousse · 🌸 Floral · 🧂 Minerality · 🏺 Large format · 🍷 BTG

**Whites:** ☁️⚖️💪 body · 🍋 High acidity · 🍑 Fruit-forward · 🌿 Herbal · 🧂 Minerality · 🍄 Earthy · 🪵 Oak/toasty · 🧈 Creamy · 🌸 Floral · 🍊 Natural/orange · 🏺 Large format · 🍷 BTG

**Reds:** ☁️⚖️💪 body · 🍒 Red fruit · 🍑 Ripe · 🌿 Herbal · 🧂 Minerality · 🍄 Earthy · 🪵 Oak · 🌶️ Spice · 🌸 Floral · ☕ Firm tannins · 🧈 Silky tannins · 🏺 Large format · 🍷 BTG

---

## Bar

### Pages

- `bar.html`: hub with cross-section search.
- `whisky.html`: bourbon, single barrel and barrel proof, rye, scotch, Irish, other.
- `cocktails.html`: house cocktails, alcohol free, dessert cocktails, classics.
- `beer.html`: beer and cider.
- `afters.html`: amaro, vermouth, dessert wine, port, brandy.

### bar.json fields

Every record: `id`, `cat`, `type`, `producer`, `name`, `abv`, `price`, `allocated`, `icons`, `notes`, `tableside`, `pairings`, `story`, `trivia`, `file`.

- Whisky, afters and beer records carry `origin` (a string, may be empty) and `style` (a list, may be empty). The line under the name is built from them by `barDetail()` in `shared.js`: origin, then ABV, then each style entry. Change the ABV and the line follows.
- Cocktail records carry a hand-written `detail` string instead, because their line is not made of those parts.

- Whisky records add `mash_bill` and `why`.
- Cocktail records add `na`, `star`, `glass` and `ingredients`.
- Classic cocktail records add `tagline`, `recipe_method` and `one_liner`.

`file` values: `spirits` (whisky page), `bar` (afters page), `cocktails`, `beer`.

Categories: Bourbon · Single Barrel & Barrel Proof · Rye · Single Malt Scotch · Irish · Other · Beer & Cider · Afters · House Cocktails · Alcohol Free · Dessert Cocktails · Classic Cocktails.

Many bottles are sold under the producer alone, with no separate `name`. That is valid. Having neither is not.

### Behaviour

- Hub search covers producer, name, category and type. It routes by category: whisky to `whisky.html#card-ID`, afters to `afters.html#card-ID`, beer to `beer.html?open=ID`, cocktails to `cocktails.html?open=ID`.
- Whisky cards show tableside, tasting notes, mash bill, why this bottle, pairings, story and trivia. `?allocated=true` switches on the allocated filter. Section anchors: `#sec-bourbon`, `#sec-sbp`, `#sec-rye`, `#sec-scotch`, `#sec-irish`, `#sec-other`.
- Cocktail section anchors: `#sec-house`, `#sec-na`, `#sec-dessert`, `#sec-classics`. Classics render the `one_liner` only.
- The beer "Local" badge is computed from the producer, not stored in `icons`. The list lives in `LOCAL_PRODUCERS` in `beer.html`: ANXO, Aslin, Solace Brewing, Honor Brewing, Evolution, Ocelot, Denizens. `?local=true` switches on the local filter.
- "Allocated" is not written into `detail` strings. The star badge shows it.
- Serve instructions are not written into individual amaro and vermouth records. The section intro covers them: amaro and vermouth on the rocks with a lemon twist, port and brandy neat, dessert wines chilled.

### Icons

**Cocktails:** 🍋 Citrus · 🌸 Floral · 🌶️ Spicy · 🍓 Fruity · 🏔️ Smoky · 🥃 Spirit-Forward · 🥚 Egg White · 🍾 Large Format · ☕ Rich & Coffee · 🍯 Honey & Sweet

**Whisky:** 🌶️ Spice · 🔥 High Proof · 🍯 Sweet · 🏔️ Smoky · 🍎 Fruit · 🍞 Malty · 🍫 Dark · 🪵 Oak · 🛢️ Cask Finish · ⭐ Allocated

**Beer:** 🌾 Wheat & Hefe · 🍺 IPA · 🍂 Pale Ale · 🌑 Dark & Stout · 🍋 Sour · ⛪ Trappist · 🌿 Farmhouse · 🍎 Cider · 🫧 Lager · 🍾 Large Format · 📍 Local

**Afters:** 🌿 Herbal · 🍊 Bitter · 🍯 Sweet · 🦴 Dry · 🌸 Floral · 🍎 Fruit · 🍫 Chocolate · 🌑 Dark & Rich · 🍷 Fortified · 🥃 Neat · 🛢️ Aged · 🪵 Oak · 🌶️ Intense

Whisky price tiers: under $20 · $20 to $40 · $40 to $75 · $75 and up.

**NA wines:** Virginia ABC treats wine under 0.5% ABV as legal to serve to guests under 21. House policy is not confirmed. Check with management before telling staff.

---

## Kitchen

### Pages

- `food.html`: hub with tonight's rotisserie banner, tasting menu banner, section cards and search.
- `dinner.html`: dinner menu with allergen filters, section navigation and pairings.
- `dessert.html`: dessert menu with after dinner drink pairings.
- `allergies.html`: allergy briefing across dinner, dessert and the tasting menu. `?a=vegetarian` opens it on one allergen or diet.

### food.json fields

Every record: `id`, `menu` (`dinner` or `dessert`), `cat`, `name`, `price`, `description`, `tableside`, `ingredients`, `allergens`, `key_terms`, `sourcing`, `chef_notes`, `file`.

Pairing fields:

- `wine_pairings_btg`: `{id, note}`, plus `"coravin": true` for Coravin pours. `id` is a `wines.json` ID.
- `wine_pairings_bottle`: `{id, note}`. `id` is a `wines.json` ID.
- `wine_pairings_whisky`: `{id, note}`. `id` is a `bar.json` ID.
- `afters_pairings` (desserts): `{id, note}`. `id` is a `bar.json` ID, and the record's `file` decides whether the link goes to afters, whisky or cocktails.

A pairing holds nothing else. The name, price and link are looked up from `wines.json` or `bar.json` when the card opens (`winePairing()` and `barPairing()` in `shared.js`), so a price or name change is made once, at the source.

Dinner sections: Appetizers · Bread Service · Spit Roasted · Daily Offerings · Sea · Land · Pasta & Rice · To Accompany.

Dish IDs are not a contiguous range. Menu turnover leaves gaps and appends new IDs above the old ceiling. Read the file.

### Allergens

Each record's `allergens` object has ten keys: `shellfish`, `dairy`, `nuts`, `peanuts`, `gluten`, `eggs`, `soy`, `sesame`, then the two diet keys `vegetarian` and `vegan`. Each value is an object:

```json
"dairy": { "status": "modifiable", "note": "Kitchen can leave off the feta." }
```

Allergen keys take one of four words. The diet keys take the same four meanings with `yes` and `no` at the ends:

| Allergen status | Diet status | Badge | Meaning | Strict filter | Modifiable filter |
| --- | --- | --- | --- | --- | --- |
| `contains` | `no` | Contains (filled red), or No | Cannot be served | Hidden | Hidden |
| `check` | `check` | Ask kitchen (filled amber) | Nobody has confirmed it. Ask before promising. | Hidden | Shown |
| `modifiable` | `modifiable` | Can adapt (blue outline) | The kitchen can do it. A server can promise it. | Hidden | Shown |
| `safe` | `yes` | Safe (green outline), or Yes | Fine as served | Shown | Shown |

- The four badges differ by fill and wording as well as colour. `check` and `modifiable` must never look alike: one means ask first, the other means yes.
- Any other status string, or a missing key, shows as "Ask kitchen". `validate.html` flags both.
- **If the kitchen has not confirmed a dish, the status is `check`, never `safe`.** A note that says "expected" or "confirm with kitchen" does not belong on a `safe` status.
- `nuts` means tree nuts and is labelled "Tree nuts" on cards. `peanuts` is separate.
- Sesame was added in December 2026. Every dish started as `check` except the two with tahini (d16, d23), which are `contains`.
- Fish is not tracked. That was a decision, not an oversight: the fish dishes are obvious from the menu. It does mean hidden fish (fish sauce, dashi, anchovy) is not flagged anywhere.
- `dinner.html` and `dessert.html` build the badges and the open-card list with `allergyDots()` and `allergenList()` in `shared.js`. `tasting.html` does not load `shared.js` and repeats the small template. `validate.html` and `allergies.html` keep their own key lists. A new allergen key has to be added in all five places and in the data.

The filter buttons on `dinner.html` cycle through three states: strict, modifiable, off. `?filter=gluten-free` and `?filter=vegetarian` switch a filter on.

### Pairing cap

Soft cap of four pairings per dinner dish across glass, bottle and whisky (`PAIRING_CAP` in `validate.html`). Bread service and sides carry no pairings.

### Price maintenance

A price lives in one place: `wines.json` or `bar.json`. Pairing cards on the dinner and dessert pages read it from there, so there are no copies in `food.json` to keep in step.

- BTG glass price: update `price` and `bottle_price` in `wines.json`.
- Coravin price: update `coravin_price` in `wines.json`.
- Everything else: update `price` on the record.

Then run `validate.html`.

--- | --- |
| Tuesday | `d18` |
| Wednesday | `d19` |
| Thursday | `d20` |
| Friday, Saturday | `d21` |
| Sunday, Monday | No feature |

If the rotation changes, edit `ROTISSERIE_DAYS` in `shared.js` and bump `?v=`. A change to the dish itself is a `food.json` edit only.

### Kitchen notes

- Prime Rib: 10 oz or 16 oz. Always confirm with the guest.
- Joyce Farm Chicken: half or whole. Always confirm.
- Whole Roasted Fish: typically branzino. Confirm with the kitchen each evening.
- Butcher Salad: typically shredded chicken and steak, subject to change.
- Short rib: braised before service.
- Salmon: chef's preference is medium rare. Always confirm temperature.
- Scallops: 6 oz per guest regardless of count.
- Belgian Seafood Stew: internal name Waterzooi, not on the printed menu.
- Daily rotisserie features come with duck fat potatoes, so the sides are not vegetarian.

Chef credits: `dinner.html` credits Executive Chef Zack Ridenhour. `dessert.html` credits Pastry Chef Amanda Siever.

---

## Tasting menu

Changes monthly. `tasting.json` holds the current menu only: no archive and no reference to earlier menus.

### tasting.json fields

Top level: `theme`, `date`, `price`, `pairing_price`, `intro`, `courses`, and optional `accent` (three hex colours for the browse card on `food.html`, falling back to gold).

Each course: `id`, `course` (number), `section` (the technique), `name`, `description`, `tableside`, `ingredients`, `allergens`, `key_terms`, `sourcing`, `chef_notes`, `pairing`, and optional `story`, `trivia`, `_verify`.

`pairing`: `{wine_id, name, producer, grapes, region, vintage, note, in_list, bin, file}`.

- `in_list: true` means the wine is on the list and needs a valid `bin` and `file` for the link.
- `in_list: false` means tasting-menu-only. It renders with a "Tasting menu only" tag and no link.
- A course without a pairing renders as "no pairing".

### Page features

- Printed menu block: the menu as a guest reads it. Tapping a course jumps to its card.
- Course rail: sticky numbered strip built from `course` and `section`.
- Allergen check: a verdict for the whole menu per allergen. A tasting menu is a fixed sequence, so the question is whether the table can be seated on it at all. Tapping an allergen marks affected courses and does not hide them.
- Wine flight panel: all pours in course order with bin links.
- URL params: `?open=ID`, `?flight=true`, `?allergen=nuts`.

### Rule: nothing theme-specific in the HTML

A monthly change is a `tasting.json` edit only. The rail and flight render from the data and do not assume a course count.

### Monthly rollover

1. Replace `theme`, `date`, `intro` and all `courses`.
2. Optionally set `accent`.
3. For each pairing, check `wine_id` and `bin` against the current `wines.json`. Set `in_list: false` for tasting-only bottles.
4. Fill `allergens` for every course with valid status values.
5. Add `story` and `trivia` where the kitchen supplied them.
6. Commit, then run `validate.html`.

---

## Shared code

`shared.js` holds the code that is identical across the nine section pages: the filter panel handler, `scrollToEl()`, `applyScrollMargins()`, `esc()`, `foldText()`, `abvText()`, `binText()`, `styleLine()`, the allergen badges and list, the rotisserie rotation, the pairing lookups (`loadPairingSources()`, `winePairing()`, `barPairing()`), `barDetail()`, `loadWithSections()`, the section anchors (`PAGE_ANCHORS`) and the hub chip builder (`hubChips()`). Each section page, each hub and `allergies.html` loads it with `<script src="shared.js?v=9"></script>` before its own inline script.

- **Card kit.** Every card on the nine section pages is built from shared pieces: `sectionHead()`, `cardShell()`, `priceRight()`, `tablesideLine()`, `pills()`, `detailBlock()`, `fold()`, `triviaItems()` and `toggleSec()`. On top of those sit three complete cards: `wineCard()` (with `wineListHtml()` for the whole list), `barCard()` for whisky, afters and beer, and `dishCard()` for dinner and dessert. `cocktails.html` assembles its two card types from the pieces. A change to how a card looks is made in `shared.js` once. A page still owns its filters, its search and which records it shows.
- Only identical code belongs there. `buildFilters`, `clearAll`, `normalize`, `toggleCard` and the filtering half of `render` differ per page and stay inline. If a change needs an `if (page === 'reds')` branch, the function does not belong in `shared.js`.
- After editing `shared.js`, bump the `?v=` number on all fifteen script tags, or browsers serve the cached copy.
- Every JSON value written into an `innerHTML` template goes through `esc()`, so a stray `<`, `&` or quote in the data shows as text. Do not use it for `textContent`, search or lookups. The hubs and `allergies.html` load `shared.js` for it. `tasting.html` and `validate.html` do not load `shared.js` and carry their own copy of `esc()`. Messages in `validate.html` go through `msg()`, which escapes everything and then allows `<code>` back in.
- If `shared.js` fails to load, the section pages do not render, because their templates call `esc()`.

### Shared styles

`site.css` holds every CSS rule that is identical across the pages that use it, plus the `:root` variables that have one value site-wide. Each page links it with `<link rel="stylesheet" href="site.css?v=7">` before its own inline `<style>`.

- A rule stays inline in a page only when it is unique to that page or differs from the shared version. An inline rule with the same selector as one in `site.css` is a deliberate override, so check it before deleting it.
- Change a shared style in `site.css`, not in a page. After editing it, bump the `?v=` number on all 17 link tags.

### Filter panel

The search box and the category chips are always on screen. Everything else in the controls bar (style filters, price, allergens, the dinner filter guide) sits in `.controls-collapsible`, which starts folded so the first card is visible when a page opens.

- The Filters button calls `toggleFilters()` to open and close the panel.
- Once open, the panel folds itself when the page scrolls more than 120px either way, so it never rides down the list.
- Each page calls `window.recheckControls()` at the end of `render()`, which resets that 120px anchor after a filter changes the list.
- Active filters show as tags under the chips, so they stay visible when the panel is folded.

### Scrolling

- CSS sets `scroll-margin-top` on every `[id^="sec-"]` and `[id^="card-"]`.
- `scrollToEl(el)` scrolls with the sticky header height accounted for.
- Section anchor `<span>` elements must sit outside the `section-head` div.

---

## Design

`site.css` is the authority for colour, type and every shared component. A page's inline `<style>` holds only what is unique to that page.

**Colour.** Cream text on near-black with one accent, gold (`--accent`, `#c9a96e`). Gold marks page titles, section names, prices, whatever is active (chip, open card border, filter button) and the "Say at the table" label. The only other strong colours on the site are the four allergen badges.

A few quiet cues from the original design sit alongside: a dot on each card (coloured by category on the wine pages, `dotColor()` in each page), purple for Coravin (`--coravin`), green for organic and vegetarian badges (`--organic`), and a red, gold and green line across the top of the three home cards.

A per-section palette (rose for wine, amber for the bar, green for the kitchen) was tried in December 2026 and dropped as too loud on a phone in service. The `data-section` attribute is still on every page's `<html>` and does nothing now. To give a section its own accent again, add a `[data-section="wine"]{--accent:...}` rule to `site.css`.

| Token | Value |
| --- | --- |
| `--bg` | `#0e0c0a` |
| `--bg2` | `#161310` |
| `--bg3` | `#1e1a16` (open card) |
| `--card` | `#1a1612` |
| `--cream` | `#f0e8d8` (text) |
| `--muted` | `#b8ad9a` (secondary text, labels) |
| `--accent` | `#c9a96e` (gold) |
| `--accent-bg` | `#231e15` (the "Say at the table" panel) |
| `--border` | `rgba(201,169,110,0.15)` |
| `--border2` | `rgba(201,169,110,0.3)` |
| `--alg-contains`, `--alg-ask`, `--alg-adapt`, `--alg-safe` | `#f08a7a`, `#f0b952`, `#8fb8e8`, `#9ccfa8` (allergen badges only) |
| `--green`, `--red`, `--yellow` | `#5a9a6a`, `#c94a4a`, `#c9a020` (older allergen colours, still used by the filter buttons and the allergy briefing) |

`--gold`, `--gold2` and `--gold-dim` still exist as aliases for cream and muted so nothing breaks. Do not use them in new rules.

**Type.** Cormorant Garamond for titles, prices and tableside lines. Outfit for everything else.

| Token | Size | Used for |
| --- | --- | --- |
| `--fs-label` | 12px | Upper-case labels, badges |
| `--fs-small` | 14px | Secondary text, chips, buttons |
| `--fs-body` | 16px | Body text, search |
| `--fs-title` | 21px serif | Card titles |
| `--fs-page` | 30px serif | Page titles |

Section names are 26px serif, prices 24px serif, tableside lines 20px serif italic. Page-specific leftovers (allergen grid, pairing cards, the tasting and allergy pages, hub cards) still carry older sizes.

**Cards.** One look for every list card: wine, spirit, afters, beer, cocktail and dish cards are styled together in `site.css` by their class prefix.

- Closed: small upper-case line, serif name, one line of detail, badges, price on the right (bin number under it on wine).
- Open: "Say at the table" panel first, then the style words, tasting notes or ingredients, pairings, allergens. Story, trivia, key terms, sourcing and chef notes start folded.
- Style and allergen labels are words. The emoji in `icons` arrays and `ICON_LABELS` are keys only and are never shown.
- Wine section pages link back to `wines.html`, not `index.html`.

### Hub cards

`wines.html`, `bar.html` and `food.html` share one card (`.hub-card` in `site.css`): a coloured top line, the name with a live count, a quotation with its author on a separate line, then chips.

- **Chips are sections, not samples.** Each chip is a real section with its record count and links straight to it (`reds.html#sec-virginia`). They are built by `hubChips()` in `shared.js` from the records, in the order `sections.json` lists them. Nothing is typed into the hub.
- **Section anchors** live in `PAGE_ANCHORS` in `shared.js`. The section pages and the hub chips read the same table, so a new section needs one line there.
- **Red Wines is capped.** It shows six chips, Austrian Reds pinned and the rest chosen by bottle count, and a "+N more" chip opens the others in place.
- **Filter shortcuts** sit on the card they apply to: "Local only" under Beer (`beer.html?local=true`). On the wine hub, "By the glass" and "Coravin pours" list those wines across all three sections in the results area (`showPours()` in `wines.html`), with an "All sections" button back.
- **The kitchen hub** leads with the tasting menu card, whose top line takes the three `accent` colours from `tasting.json`, and ends with the Allergen check button.
- **Quotations must be sourced.** Checked December 2026: Churchill on Champagne (1946), Franklin on wine (letter to Morellet, 1779), Shakespeare (Othello, act 2 scene 3), George Jean Nathan (The Smart Set, 1923), Bourdain (Kitchen Confidential), Boris Johnson on cake. The whisky line is marked "attributed" because the usual wording could not be traced to a source. The beer line is kept with a note that Franklin did not say it.

### URL params

| Param | Page | Effect |
| --- | --- | --- |
| `?open=ID` | sparkling, whites, reds, cocktails, beer, dinner, dessert, tasting | Opens and scrolls to one card |
| `#card-ID` | whisky, afters | Opens and scrolls to one card |
| `?allocated=true` | whisky | Allocated filter on |
| `?coravin=true` | whites, reds | Coravin filter on |
| `?local=true` | beer | Local filter on |
| `?filter=gluten-free`, `?filter=vegetarian` | dinner | That filter on |
| `?a=NAME` | allergies | Opens on one allergen or diet |
| `?flight=true` | tasting | Opens the wine flight panel |
| `?allergen=NAME` | tasting | Opens the allergen check on one allergen |

---

## Content rules

- Trivia and story claims need a source. Name origins, founding dates, ownership, winemakers and scores are the usual failures. If a claim can't be confirmed, leave it out.
- Tableside lines are things a server would say out loud.
- Tasting notes are flavour descriptors only.
- Story is producer background, not tasting notes repeated.
- Chef notes are institutional knowledge: service timing and modification limits.
- Whisky mash bill is factual and honest about undisclosed recipes.
- Whisky "why" says what makes this bottle distinct, briefly.
- Pairing notes lead with flavour logic. Say what the wine does to the food. No "classic pairing", "natural match", "beautifully", "genuinely", "one of the great".
- No em dashes anywhere in copy.
- Say "after dinner drinks", not "bar program".
- No "learn it cold", "know it cold", "moment earns it".
- No serve instructions in individual card detail fields.
- Don't state a wine's age in words ("now six years old"). It goes stale every January.

---

## Known issues

Found in the December 2026 review. Remove each line when it is fixed.

- **Wine facts still to check against the bottle.** Every wine card has had a fact pass (sparkling, whites and reds, December 2026). Where a fact could not be settled without the bottle or label, the entry carries a `_verify` flag. These are open until someone checks the bottle in the cellar. `validate.html` lists every open flag; do not quote a count from here. The in-person checklist is at https://claude.ai/artifact/XQgKNVf2N8zBc6gJ5V7x1E.
- **Allergen statuses waiting on the kitchen.** Every `safe` or `yes` whose note said "expected" or "confirm" is now `check`. Each one needs a kitchen answer before it can go back to `safe`. Shrimp and Grits (d12, pine nuts in the chili crisp) and Whole Roasted Fish (d17, species) also carry `_verify` flags.
- **Open `_verify` flags** on a few by-the-glass wines, George Dickel 12 (bar 107), two dishes and the fact-check wines above. See `validate.html`.

## Waiting on someone

- Management: NA wine service policy for guests under 21.
- Kitchen: Green Hill pork sourcing details.
- Kitchen or sommelier: review of the dinner wine pairings.
- Sommelier: review of the picks on `recommend.html`, chip by chip.

## Ideas not started

- Service notes page fed from a Google Sheet.
- Staff quiz mode.

---

## Changelog

**December 2026**
- Added `recommend.html`, a wine recommender linked from the wine hub: wine type, then what the guest likes or usually drinks, then three bottles at three prices and a glass pour. It scores wines from their existing style icons, section and name, so no data changed. Orange, natural and retsina wines only appear under "Something unusual". The matching rules still need a sommelier's review.
- Recommender review: every wine each of the 26 chips can show was read against its tasting notes. Ten chips were retuned (earthy and oaky wines no longer show under light or crisp asks, honeyed old Rieslings no longer show under Mineral and savory, a Pinot Noir no longer shows under Big and bold). Weak fits no longer fill a slot under a price cap. A magnum without the `lf` flag (LF-15) and a rosé listed twice (377 and BTG-016) no longer show as picks.
- Virginia Whites and Natural & Orange fact pass (whites phase 5 of 5): all 22 wines changed, 13 producers looked up. This finishes the white page. Corrected among others: Occhipinti's SP68 white spends about two weeks on its skins and is not 'zero intervention', and she founded the estate at 22; Hanna Glatzer is certified organic and not biodynamic, and her Traminer has a little sulfur; Strohmeier's Cat-Silver is a blend of all his grapes, red and white, not a field blend from one vineyard, and is named for the stones in his soils; Wenzel's Lockvogel is a decoy for cautious drinkers, not a hunting reference, and the Rust trivia on that card is fixed as on the Schröck card; Muster's Sgaminegg is a stony, flinty site, not clay and limestone; Tement is no longer called conventional on the Muster Sauvignon card; Petit Manseng reached Virginia in 1987, not the 1990s; Gray Ghost planted in 1986 and opened in 1994 and is named for a relative who rode with Mosby; Rappahannock's Chardonnay sees malolactic and ten months on lees; Paradise Springs' concrete wine is no longer described as an egg; Dogwood & Thistle and Walsh Family now have their own stories in place of regional generalities. Four wines flagged `_verify`: the certification badge on Schröck Amphore Amore and both Wenzel wines, and the ABV on Linden Hardscrabble (card 13.5%, winery 12.5%). Not rechecked: the Viognier trivia on Château O'Brien BTG-017 and the Muster winemaking details set by the earlier bottle check. Separately, Berthet-Rayne (737) got the Organic/Bio badge with a `_verify` flag for the 2020 label. Sources were web searches on 2026-12-12 and are not stored in the repo. Still to do: the red page.
- Austrian Reds, Natural & Orange Reds and Large Format fact pass (reds phase 1 of 6): all 24 cards checked against sources. Unsourced vintage, soil and score claims removed; Glatzer no longer described as biodynamic; Sattler Reserve no longer called entry-level. New flags on 7001 (ABV), 7003 (what the Clemens bottling is) and 7033 (organic badge). Phases 2 to 6 still to do.
- Pinot Noir fact pass (reds phase 2 of 6): all 42 cards checked against sources. Main corrections: Our Lady of Guadalupe is Dave Phinney's own vineyard; Memorious is named for the estate's Pinot seedlings; Brick House is on Ribbon Ridge; Jadot's vineyard holdings; Maison de la Villette is Vin de France from the south, not Loire. Unsourced vintage reports, scores and prices removed. 11 new flags (955, 995, 951, 923, 1005, 1001, 1009, 1537, 1519, 1035, BTG-007). Phases 3 to 6 follow.
- Cabernet, Merlot, Meritage, Zinfandel and Syrah fact pass (reds phase 3 of 6): all 39 cards checked against sources. Fixed among others Montelena's founding date, the PlumpJack screw cap story, who Jersey Girl and Mon Chevalier are named for, and the Gryphon card's claim about Lot No. 1. Removed prices, vintage-weather claims and serve instructions. Six new `_verify` flags (2521, 2009, 2049, 2047, 2038, 2062). Phases 4 to 6 follow.
- Other Red Blends, Other Reds and Virginia Reds fact pass (reds phase 4 of 6): all 35 cards checked against sources. Fixed among others the Monte Bello Paris Tasting story, what Hell's Kitchen and Gran Enemigo are named for, the Lost Mountain blend (Cabernet Sauvignon-led, not Cabernet Franc) and the Vale Meão ownership history. Removed prices, the ID-change notes on Musar and Hess, and a serve instruction. Ten new `_verify` flags (2525, 2533, 2511, 2527, 2711, 069, 085a, 2710, 2717, 2701). Phases 5 and 6 follow.
- French Reds and Spanish Reds fact pass (reds phase 5 of 6): all 28 cards checked against sources. Fixed among others the Saint Cosme founding date, the Com Tu soils and story, the Raúl Pérez soils, and the Elisabeth Chambellan card (it is a wine from Domaine du Père Caboche, not a producer). Removed prices, vintage-weather claims and a serve instruction. Nine new `_verify` flags (3045, 3041, 3011, 3019, 3035, O 1, 3023, 3037, 3031). Phase 6 follows.
- Italian Reds fact pass (reds phase 6 of 6): 16 cards rewritten from looked-up sources, with prices, stated ages and unsourced vintage and score claims removed. The by-the-glass Super Tuscan card was left as written with its open label flag. New label flags on 5053, 5033, 5057, 5007, 5027, 5021 and 5023. This completes the fact pass for every wine card.
- Wine name cleanup: the vintage (a year or NV) was removed from the 59 names that repeated it. The `vintage` field is unchanged and still shows on the card, in search and on pairing lines. No other field moved.
- Other Whites fact pass (whites phase 4 of 5): all 27 wines changed, 20 producers looked up. Corrected among others: Rust paid for free-city status in 1681 and has branded its barrels with an R since 1524, two facts the Schröck card had merged; Rotgipfler is named for its red shoot tips, not its grape clusters; Domaine de Beudon has been in the Granges family since 1971 and certified biodynamic since 1992; El Vínculo is written about with Alejandro Fernández in the past tense; Weinbach's Demeter date removed because sources give 2005 and 2010; Abraham's In der Låmm is the richer Pinot Blanc and the 'lamb-shaped parcel' story is gone; Clementine Carter's Roussanne is from Zaca Mesa; Mosbach's organic and Demeter claims and Donabaum's biodynamic claim removed as unconfirmed; Capolino Perlingieri is in Solopaca and its Greco is not from the Tufo zone; Berthet-Rayne is not the cheapest French white (Mosbach is). Typed prices and stated ages removed. Three wines flagged `_verify` for the certification badge (Schröck, Mosbach, Donabaum; Mosbach also for its vintage). Cut as not looked up or unconfirmed: the Altos las Hormigas name story, Mendoza irrigation, Citrusdal rainfall, Campania's native variety count, the southern Rhône blend and variety count, Swiss export share, bisses, the Zinfandel note, aroma chemistry on the Gewürztraminer and Muskateller cards, glycerol in Neuburger, the white Gran Reserva ageing rule, the Regaleali vineyard altitudes. Not checked: which Regaleali label the Chardonnay blend (739) is. Sources were web searches on 2026-12-12 and are not stored in the repo. Still to do: Virginia with Natural & Orange.
- Fact-check catch-up for sparkling and the first three whites phases: 43 wines changed. This covers the ten producers that the earlier passes did not look up (Cleto Chiarli, Argyle, Família Geisse, Weingut Strauss, the three Gobelsburg Heiligenstein cards, Louis Moreau, Louis Latour, Simonnet-Febvre, Pahlmeyer, Tement's Morillon, The Vice) and the general trivia and vintage notes. Corrected among others: Louis Moreau's Valmur is the firm, partly oak-raised wine and not the "elegant" one; Krug, Billecart-Salmon and Latour founding facts confirmed; TDN is not specific to Riesling; Kamptal DAC allows three Burgundy varieties from the 2024 vintage; Carneros was approved before Howell Mountain; Pouilly-Fuissé growers applied for premier crus in 2010, not decades ago; Chablis is more than 100 km from Beaune, not 100 miles. Austrian vintage notes were reworded to match a published vintage chart (2021 is rated stellar, not simply "cool"; 2023 was uneven, not simply "warm"). Cut as unconfirmed: Geisse altitude and critic claims, Argyle and Wagram vintage notes, the 1879 date for Puligny's name, Simonnet-Febvre's "no malolactic" and the 30% premier cru figure, the Cruzeau village, the Howell Mountain elevation, the Champagne 2014 "sleeper" lines, the Südsteiermark DAC date. Rule for the remaining sections: every producer gets a lookup, and nothing is left as written without one. Sources were web searches on 2026-12-12 and are not stored in the repo.
- Chardonnay fact pass (whites phase 3 of 5): 29 wines, 27 changed. 22 producers were looked up; corrected among others: RAEN's Lady Marjorie is a blend and not a single vineyard, Joseph Carr and The Calling buy fruit and own no vineyards, Reinisch farms organically and not biodynamically, the Jarvis cave took four years and not 25, Kistler had two founders and Steve Kistler has retired, Bründlmayer's Steinberg is gneiss and not limestone, Rombauer's Proprietor Selection is a barrel selection in American and French oak, Phinney's vineyard history. Price superlatives checked against the data, typed prices removed. One wine flagged `_verify` (Phinney ABV). Six producers and the general appellation trivia were not looked up in this pass; the catch-up pass above covers them. Sources were web searches on 2026-12-12 and are not stored in the repo. Still to do: Other Whites, Virginia with Natural & Orange.
- Riesling, Sauvignon Blanc and Large Format fact pass (whites phase 2 of 5): 38 wines checked by web search, 36 changed. Corrected: Alzinger farms sustainably and not biodynamically, F.X. Pichler's Klostersatz is a flat gravel site and the estate is organic, Prager's Klaus is amphibolite and gneiss and their most assertive Riesling, Tement's organic conversion began in 2005 and Armin Tement makes the wines, Pruh means quarry and is on limestone, Bründlmayer's Alte Reben is not the flagship and 2014 was not called excellent, Maison Millet's Sancerre is from the limestone of Bué. Typed prices and stated ages removed. One wine flagged `_verify` (Nikolaihof Klause am Berg Privat). Not looked up, left as written: the Smaragd lizard, TDN, the Graves classification dates, vintage weather notes, Weingut Strauss. Still to do: Chardonnay, Other Whites, Virginia with Natural & Orange.
- Grüner Veltliner fact pass (whites phase 1 of 5): every producer and vineyard claim on the 30 Grüner Veltliner wines was checked by web search or removed. 29 records changed. Corrected: Ott's Ried Stein is a Kamptal site, Domäne Wachau is a growers' cooperative and not a landowner, Rudi Pichler works in steel and not casks, Gobelsburg's Renner lies below the Gaisberg and not the castle, Hiedler's Kittmannsberg is not on primary rock, Wachau rock is gneiss and not granite. Two wines flagged `_verify` for the label (Hirsch Gaisberg village, Donabaum Weingärten). Not looked up, left as written: vintage weather notes, the Bründlmayer Sekt blend, rotundone, Kamptal DAC rules, the Achleiten's soils and growers. Still to do: Riesling with Sauvignon Blanc and Large Format, Chardonnay, Other Whites, Virginia with Natural & Orange.
- Sparkling page fact pass: every producer claim on the 47 sparkling-page wines was checked by web search or removed. 39 records changed. Wrong facts corrected (Delamotte and Salon ownership, Tarlant in Œuilly since 1780 not 1687, Barone Pizzini organic from 1998 not 1995, Gran Moraine's history and blend, Ferghettina's size, Heiligenstein's geology, Moët's production, Krug edition details), unconfirmed rankings and numbers softened or cut, and three wines flagged `_verify` for the label (Szigeti grape, Rappahannock and Walsh method). Not looked up, left as written: Krug's oak casks and Jacquesson, Cleto Chiarli 1860, Argyle 1987, Billecart-Salmon 1818. Whites and reds have not had this pass.
- Cards on all nine section pages are now built from one shared card kit in `shared.js`. Nothing changed on screen: every card, closed and open, was compared before and after and produced the same HTML and the same pixels.
- Hub pages redesigned to match the home page: one card per section page with live counts and a chip for every section, each linking straight to it. The Quick Access cards and footers are gone. Five hub quotations were replaced or re-attributed after checking sources.
- Escaping finished: the wine and kitchen hubs, the allergy briefing, the tasting menu and `validate.html` now show every data value as text, like the section pages.
- Small fixes: the price slider on the red and sparkling pages reads "All" only at the top of its range, em dashes removed from fixed page text and tab titles, and the validate check for the removed flight feature deleted.
- Every page carries `<meta name="robots" content="noindex, nofollow">`, asking search engines not to list staff notes and prices. The site is still public to anyone with the link. A new page needs the same tag.
- Home-screen icon added: a gold T in a double ring on the site's near-black. Every page links the icon files and `site.webmanifest`, so the site saves to a phone with a proper icon and opens without the browser bars. A new page needs the same five header lines as the others.
- Phase 4 of the restructure, the data: pairings in `food.json` hold only an ID and a note, with names and prices looked up at the source. The whisky, afters and beer detail line is built from `origin`, `abv` and `style`. Wine ABV is a number. `validate.html` checks field types and section intros. Section intros moved out of the HTML into `sections.json` and were corrected against the current menu. `wines.json` got a style pass: no em dashes, banned words or stated ages.
- Home page reworked as a homage to the original: the masthead, card names, quotations and gradient lines are back, around the search box, section buttons and Allergen check from the redesign. The Tonight panel was removed. Quotations were checked: Stevenson's is quoted as written in *The Silverado Squatters* (1883), Homer Simpson's as spoken in "Homer vs. the Eighteenth Amendment" (1997), and the M.F.K. Fisher line is marked "attributed" because no source for it could be confirmed.
- Colours went back to the single gold accent after the per-section palette proved too loud in use. The new layout stayed.
- Search results on the home page and hubs reset when the Back button restores the page.
- Phase 3 of the restructure, allergens: four distinct badges (Contains, Ask kitchen, Can adapt, Safe) on dinner, dessert and the tasting menu, and a sesame key on every dish and course.
- Phase 2 of the restructure, the new look: lighter secondary text and a five-step type scale (the per-section colours it shipped with were later dropped). Home page rebuilt around search and tonight's menu. Section pages got a compact header, one chip row, folded filters and a redesigned card. Emoji labels replaced with words. Tonight's rotisserie dish is read from `food.json`.
- Phase 1 of the restructure: shared styles moved into `site.css`, hub totals computed from the JSON, `esc()` added to `shared.js` and applied on the nine section pages. A stray CSS fragment in `sparkling.html` that dropped the list padding was removed.
- Tasting menu rolled over to The Holidays From All Around. Allergens on every course wait on the kitchen.
- Bottle checks applied to `wines.json`: fact-check flags answered, two 86'd wines removed, by the glass vintages and ABVs filled in.
- Whisky list matched to the printed menu: Stagg 26A, Cellar Aged 2025, Glenlivet 12, eight whiskies removed, thirteen added as short cards flagged `_verify` until checked against the bottle.
- Bar content pass on `bar.json`: facts corrected across whisky, after dinner drinks, cocktails and beer, em dashes and banned words removed, stale references to retired cocktails dropped. Copper Fox Amaro y Arroyo removed (out of stock).
- Food content pass on `food.json`: unconfirmed allergen statuses moved from `safe` to `check`, pairing notes and ingredient lists corrected, sourcing facts checked for Old Bay, Rohan duck, Riverence and lollipop kale.
- Wine fact check applied to `wines.json`: facts, contradictions between entries, stale ages, garbled text and spellings. Nigl is no longer marked biodynamic, Ott Ried Stein is filed under Kamptal and Le Lion is Lalande-de-Pomerol. Unsettled entries carry `_verify` flags.
- README rewritten from the repo. Added `allergies.html`, the allergen object format, `_verify` flags, the current local brewery list and the known issues list. Removed service notes from the live file list because the files are not in the repo.

**November 2026**
- Menu update across dinner, dessert, cocktails, beer, afters and by the glass.

**August 2026**
- Tasting menu added (`tasting.html`, `tasting.json`).
- `validate.html` added.
- Controls collapse stutter fixed on all nine section pages.
- Four Coravin pours moved from `wine_pairings_bottle` to `wine_pairings_btg`.
- Beer and cider records re-routed to `file: "beer"`.
- Wine flight feature removed.
- `shared.js` extracted from nine identical copies.
