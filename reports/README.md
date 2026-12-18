# Other report products

## What it is

LPL's other active report products, rebuilt on the same engine as the TEIQue reports (`../teique-360/`,
`../teique-ff/`) so they all share one look, one viewer, one PDF builder and one wording check. Each product is a
folder here. The products and their 2025 samples (`2025/Samples/Sample Reports 28-11-2025/`):

| Folder | Product | Sample | Status |
|---|---|---|---|
| `3rs/` | 3Rs (Rapid Reasoning Response Test) | `3Rs Report[SAMPLE].pdf`, 8 pages | Done, audited both ways |
| `scanin/` | Scan-In™ | `Scan-InΓäó Report [SAMPLE].pdf`, 24 pages | Done, audited both ways; 10 of 21 domain results and 20 of 21 master-plane results have no wording in the sample (Text needed); the result rules are estimated from the sample, to confirm (see flags) |
| `disc/` | TEIQue-DISC® | `TEIQue-DISC®[SAMPLE].pdf`, 30 pages | Done, audited both ways (29 pages: the sample prints its back cover twice); example and tips logic revised from teique_dev, see flags; own cover picture from LPL (2026-12-17) |
| `rolesync/` | TraitEI RoleSync | `TraitEI - RoleSync Report [SAMPLE].pdf`, 12 pages | Done, audited both ways; facets grouped by the job profile's importance (teique_dev groups them by supply, a fault); the sample's job profile is a guess, to replace; RoleSync cover from the cover generator (the role's ideal outline over the candidates' shape) |
| `compatibility/` | TraitEI Compatibility | `TraitEI - Compatibility report[SAMPLE].pdf`, 10 pages | Done, audited both ways; the four indices come in the data (LPL's pair norms are in its database); cover from the cover generator, both people's shapes overlaid; the indices drawn as the standard score wheel |
| `team/` | TraitEI Team Report | `TraitEI - Team Report[SAMPLE].pdf`, 9 pages | Done, audited both ways; the indices come in the data (LPL's team norms are in its database); group cover from the cover generator |
| `team-selection/` | TraitEI Team Selection | `TraitEI - Team Selection Report[SAMPLE].pdf`, 8 pages | Done, audited both ways; two pages named in the sample's contents exist nowhere (no wording); group cover from the cover generator |
| `group-sort/` | TraitEI Group Sort | `TraitEI - Group Sort Report[SAMPLE].pdf`, 9 pages | Done, audited both ways; group cover from the cover generator |
| `cdc/` | Career Development Compass (CDC) | none: wording and logic from teique_dev's cdc_report | Done, 13 pages; the calculation ported from teique_dev and checked against it on 26,000+ birth and issue dates; audited against what teique_dev prints; cover and Editorial Plate picture from LPL's Figma file (2026-12-14), the rest on the engine's look |
| `big-five/` | TEIQue® Big Five | none: wording and logic from teique_dev's big_five_report | Done, 30 pages, styled as LPL's Figma file (trait icons, table, radar, wheel, score ring, cards); the five percentiles come in the data (LPL's Big Five norms are in its database); audited against what teique_dev prints |
| `coaching-aid/` | TEIQue® Coaching Aid | none: wording and logic from teique_dev's aid_report | Done, 11 pages; the commonality calculation ported from teique_dev and checked against it on 400 test profiles; audited against what teique_dev prints; its 7,992 + 91 rare-combination texts make text.js about 10 MB |

No samples exist for Big Five, Coaching Aid and CDC; their wording and logic are only in LPL's code
(`teique_dev/common/modules/{big_five_report,aid_report,cdc_report}/`), so they are checked against what that code prints.

## How to run it

- Open `report.html` (from disk, or any static server at the repo root). The bar switches the report, the data
  file, the filler for missing text and the watermark.
- PDF: `node reports/tools/build-pdf.js reports/<id>/data/sample.json` writes `reports/out/<id>-sample.pdf`
  (`--png=<dir>` also saves each page as a picture; `CHROME_PATH` picks the browser; Node 22 or newer).
- Wording check: `python3 reports/tools/audit.py <id>` (needs pypdf). Must print 0 missing and 0 pieces.
- After changing any `text.json` or data file: `node reports/tools/wrap.js` (writes the `.js` copies the pages load
  and `src/products.js`).

## Data checks and exit codes

Before a report is laid out, `RP.validate` and each product's `build` check the data, and stop with a plain
message naming the field (e.g. "The Global trait EI score (global) must be a number from 0 to 100; the data file
has null") instead of printing a wrong report:

- `subject.name` must be given; `report.date` must be a real date written YYYY-MM-DD.
- Every score the report prints must be a number in its range (0-100 for per-cent scores and indices; 3Rs 0-200;
  Scan-In raw scores 0-500). Missing, empty, text, true/false or out-of-range values are refused.
- Names must be unique within a report (two candidates or members called the same are refused: their pages and
  rings could not be told apart). Compatibility needs exactly two people.
- Scores should be whole numbers, as teique_dev stores them (teique_dev cuts decimals off, the report rounds).
- RoleSync needs either each facet's supply band or the candidate's facet score; Group Sort, Team Selection and
  Team need each member's facet scores for their cover (else the "Cover needed" page, which says what is missing).

`node reports/tools/build-pdf.js` makes a finished report by default (no grey filler where wording is missing;
`--fill=typical` adds it for judging layouts). Exit codes: 0 done; 1 the data could not be read or was refused (the
message says why); 2 the report was made but a block did not fit on a page (see the warning); 3 with `--strict`, the
report was made but still has "Text needed" or "Cover needed" markers (a server should not send it); 64 wrong command.
The command uses the 360 builder (`teique-360/tools/build-pdf.js`), so its options and the rest of its exit codes
are described in `teique-360/INTEGRATION.md`.

## Layout

```
report.html              the viewer and print page for every product (?r=<id>&file=<data name>, or ?data=<url>)
src/common.js            T.reports: the registry, the build entry point and the kit of shared helpers
src/reports.css          styles the products add to the TEIQue reports' styles (headed cards, chart cards, cover)
src/products.js          generated by tools/wrap.js
tools/wrap.js            text.json and data/*.json -> .js
tools/build-pdf.js       PDF (and page pictures) through teique-360/tools/build-pdf.js
tools/audit.py           the wording check, both ways
<id>/report.js           the product's module: T.reports.register('<id>', { name, build(data, lib, k) })
<id>/text.json           all its wording, copied word for word from the sample, with sources, proofreading and flags
<id>/style.css           optional: the product's own styles (loaded by the viewer when present)
<id>/data/sample.json    the sample report's own person and scores; other files: test cases (edge-*.json)
<id>/reference/          text-layer.json (the sample's text), cards-ocr.json (raw OCR of its pictures),
                         cards.json (the picture text as printed, proofread), anything else read off the sample
<id>/audit.json          what audit.py skips in the sample and which labels it accepts in the built report
out/<id>-sample.pdf      the sample data's PDF (kept in git); other PDFs here are ignored
```

## How a product is made

1. **Read the sample.** `python3 teique-ff/tools/extract-sample.py <sample.pdf> reports/<id>/reference/text-layer.json`
   gives its text layer (titles and running text, with positions and fonts). Most cards and many headings are
   pictures: `python3 teique-ff/tools/ocr-cards.py <sample.pdf> reports/<id>/reference/cards-ocr.json --ocrlib <dir with rapidocr_onnxruntime>`
   reads them (`--rgb` for coloured cards). Render pages with `pdftoppm -r 150` and check every OCR line by eye.
2. **Read LPL's code** for the product (`teique_dev/common/modules/<module>/views/default/`): the score logic
   (bands, cut points, which text goes with which score) and, often, the same wording as plain text, which helps
   proofread the OCR. Where the code and the sample differ, the sample is the wording; where the code's logic is
   wrong (it often is: see 3Rs), revise it and write a flag.
3. **Write `text.json`**: every word the report prints, word for word from the sample, with `source`,
   `proofreading` (each OCR correction) and `flags` (sample oddities copied as printed, and every logic decision,
   in plain language). Placeholders in `{braces}` for names and numbers. Missing wording is never written: the
   module shows `k.needed('what is missing')`, the "Text needed" marker.
4. **Write `data/sample.json`** with the sample's own person and scores (read off its charts and text), so the
   built report can be compared with the sample page by page. Shape: `{ report: { product: '<id>', date, ... },
   subject: { name }, ...the product's scores }`; team products put people in `members: [{ name, ... }]`.
   Add `edge-*.json` test files (extreme scores, long names, many members).
5. **Write `report.js`** with the kit (below), reusing the engine's charts (`T.charts`) and helpers where the sample's
   chart is the same kind; draw a new chart as SVG with `T.svg` when it is not. Build the PDF, compare every page
   with the sample, run the audit, fix, repeat.
6. **Write `reference/cards.json` and `audit.json`** so the audit covers the picture text too, and list in
   `audit.json` "labels" only page furniture (chart labels, the header title), each a short text, with why.

## The kit

`build(data, lib, k)` gets `k` from `src/common.js`:

| | |
|---|---|
| `k.esc(t)`, `k.fmt(t, vars)` | HTML escaping; `{placeholder}` filling |
| `k.P(t, cls)`, `k.paras(t)` | a paragraph; paragraphs from a string (split at blank lines) or a list |
| `k.head(title, html)` | the page title (h1, the section's colour; `html: true` if already marked up) |
| `k.card(body, heading)` | a white card with an optional blue heading above it; splits across pages by paragraph |
| `k.add(id, title, color, blocks, extra)` | a section: blocks flow down A4 pages, a new page when one is full. `extra`: `noToc`, `tocTitle`, `parent`, `mergeNext` (shares the page with the next section) |
| `k.needed(what, n)` | the "Text needed" marker (and filler paragraphs, per the viewer's setting) |
| `k.cover(titleHtml, alt, overlay)` | the cover: the cover generator's picture when the viewer passes one (a module's `cover(data, lib)` returns the generator's titles and theory); else the product's own cover picture (`<id>/cover.jpg`, put into text.js by wrap.js) with `overlay` (the title, name and copyright the module places on it); else a plain title page with a "Cover needed" marker |
| `k.finish(extra)` | adds the back cover and returns `{ sections, meta }` with the running header (`lib.header_html`), footer (`lib.footer.copyright`) and watermark |

A contents page is a section `{ id: 'toc', kind: 'contents', title, color, headHtml }` pushed onto `k.sections`;
the paginator fills it in. Section blocks are HTML strings or `{ html, split: '<selector>' }` for blocks that may
split across pages.

## Decisions

- **One engine for every report** (2026-12-13): same header (product name, logo, date and name), footer, page
  numbers, type, cards, back cover and paginator as the TEIQue reports, so all LPL reports look like one family
  and are maintained in one place. The samples' own differences in furniture (e.g. 3Rs prints name above date)
  follow the engine.
- **Covers** (Petros, 2026-12-13): the cover generator's covers only. Products the generator has no structure for
  get a plain title page with a "Cover needed" marker until their covers are made, after the report generation.
- **Team covers** (Petros, 2026-12-18: "for all the team reports use the group cover from our new cover generator"): Group Sort, Team Selection and Team use the generator's group cover (`RP.groupCover` in `src/common.js`): the team's shape with one ring per member, from the members' facet scores (`members[].facets`). Group Sort and Team Selection draw every candidate in the pool; Team draws the team's members. The name on the cover is the platform group's (`report.group`), else the person who ordered the report, as the old covers did. Without facet scores for at least two members the report shows the "Cover needed" page. The 2025 samples only print each candidate's Global score, so the sample data's facet scores are made up in line with those (each data file's `source` says so). The old covers (a hand holding a printed page) are not used.
- **RoleSync cover** (Petros, 2026-12-18: "the outline of the ideal shape for the selected preset in white stroke, placed over the results shape, and the results shape parts that are outside the outline are a bit whited out"): the candidates' average facet scores make the shape; the job profile's desired level on each facet (the middle of its band: low 15, average 50, high 85) makes the white outline; the shape is whitened (60%) where it reaches outside the outline. The average is used because one report covers every candidate. The sample's candidates have only ticks (under, desired, over), so the sample data's facet scores are made up inside the band each tick shows. The name on the cover is the group's (`group`), else the person who ordered the report.
- **3Rs cover** (Petros, 2026-12-14): the 3Rs has no generated cover; it keeps the sample's own cover picture (`3rs/cover.jpg`, out of the sample PDF unchanged), placed as the sample places it, with the title, name and copyright set in the sample's fonts, sizes, colours and places.
- **Big Five look** (Petros, 2026-12-14): the Big Five follows LPL's Figma file (LPL - Reports, page "TEIQue Big Five"): the trait icons beside every trait name, Figma's table, radar chart, wheel and score ring drawn from the scores, the coloured cards with their icons, page titles without numbers. The icons are Figma's pictures, in `big-five/icons/` (`tools/wrap.js` puts any `<id>/icons/*.png` into text.js as `lib.icons`). Where the Figma mock-up was placed by hand (some dots and petals; band labels 0-33/33-66/66-99) the report follows the scores and the report's real bands (30 and 70); see big-five/text.json flags.
- **3Rs** score logic revised from teique_dev's iq module (percentile from the IQ curve, levels from the chart's
  middle band, score marked at its true place on the axis): see `3rs/text.json` flags.

## Open items

- Going live in place of teique_dev's report pages: see `../docs/replacement-readiness.md` (wording and norm tables in LPL's database, a platform-to-generator bridge, LPL decisions).
- 3Rs: confirm the revised percentile and level cut points with LPL (`3rs/text.json` flags).
- Covers for the products the cover generator does not have yet (Scan-In has its generated cover since 2026-12-14).
- **CDC look** (Petros, 2026-12-14): the cover is LPL's Figma cover (its background picture as `cdc/cover.jpg`, the words set on it live) and the Editorial Plate is the picture from LPL's Figma file (`cdc/icons/plate.png`; teique_dev's cdc.png was not in its code). The Profile Snapshot keeps teique_dev's three layer cards although Figma's page has none, as gradient cards with the report cards' drop shadow. The rest of Figma's CDC pages follow an older draft of the wording (e.g. a 'Practical actions' section, 'Plate 1', 'TEIQue Corporate Report'), so the wording stays teique_dev's; see cdc/text.json flags.
- **Scan-In charts** (Petros, 2026-12-15): the normed-score bars, the master plane, the domain planes and the donuts follow LPL's Figma (LPL - Reports, Scan In) in the current report style: Figma's light-and-full domain colours, used for every chart and page title; bars in white tracks with a soft inner shadow; planes as white squares with an inner shadow inside cards with the report cards' drop shadow; Figma's dot tokens; Figma's wider donut, with a pale track added so short arcs' labels stay readable; Figma's 'Motivation Quarter' line under each plane. Kept from the sample: belief on the left of the bars and importance along the bottom of the planes (Figma swaps both); see scanin/text.json flags.
- **DISC cover** (Petros, 2026-12-17): DISC keeps its own cover picture, as the 3Rs does: `disc/cover.jpg` is LPL's clean export of the design system's DISC cover (no name box or legal lines in the picture). The report sets the top line, the name box (a white card with the report cards' drop shadow) and the copyright on it where the design system's cover has them, with the 2025 sample's wording ('TEIQue DISC® Report', '© K. V. Petrides {year}'); long names are set smaller, then on two lines.

### "TEIQue" colours (Petros, 2026-12-17)

The orange "ue" belongs to the blue wordmark only. Wherever "TEIQue" is set in any other colour (a trait or DISC colour, orange, dark text), the whole word is one colour: "ue" is not recoloured. Fixed in the Compatibility Signature Match Score title, the Big Five "Linking ... to Your TEIQue® Profile" titles, the DISC tip headings and the hub's report cards. A scan of every report in the hub finds no other case.

### Current report style, not the old samples' (Petros, 2026-12-18)

"pls dont follow the old designs for styling": the samples are in LPL's older report style (plain grid tables, three-colour bars, flat circles and hexagons, grey person pictures). The reports copy the samples' words, numbers and order, but draw everything in the current design-system style. The shared pieces are in `src/common.js` and `src/reports.css`:

- `RP.table(heads, rows, {title, cols, colour, cls})`: the design-system table as a white card (radius 15pt, our drop shadow `0 0 10pt rgba(0,0,0,.15)`), headings in Manrope in the brand colour with the soft header shadow, rows in Inter with thin light-grey lines.
- `RP.scoreBar(value, colour, label)`: a score bar with a gradient fill (light to full colour) on a light-grey track, the number beside it. Colours: `blue`, `orange`, `red` (`RP.COLOURS`), or a facet's own colours.
- `RP.wheel(value, colour, {caption, bands, labels})`: every circle is the same score wheel as the TEIQue reports (`T.charts.gauge`), with its name underneath (inside the ring it was too small to read).
- `RP.avatar(name, cls)`: a person is shown by their initials in a gradient circle (blue, or `orange` for the second person), as the platforms do when there is no photo.

Used by Group Sort, Team Selection, Team, RoleSync and Compatibility. The products redrawn earlier from Figma (Big Five, CDC, Scan-In, DISC, 3Rs, Coaching Aid) already use the same cards, fonts and gradients. Each restyled report has a "whole report (style)" flag that says so.

### Group cards (Petros, 2026-12-18)

Group reports are made from groups in the platforms, so where a report shows the candidates' group (Group Sort's Dataset Overview, RoleSync's Candidate Ranking) it is drawn like the coach account's group card: a card in the group's colour with a gradient head (white dot, group name, number of candidates) and the candidates' initials below (up to 10, then "+N"). It replaces the old grey folder. Shared: `RP.groupCard` in `src/common.js`, styles `.grp-*` in `src/reports.css`. The data may give the group's platform colour (`group_color`); otherwise brand blue, or the platform's grey for "Without group".
