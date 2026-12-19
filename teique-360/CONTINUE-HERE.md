# TEIQue 360 report: continue here

Handoff for a new Claude session or account. Read this first, then `README.md` in this folder.
All paths below are relative to this folder, `teique-360/` in the `lpl-prototypes` repo.
Written 2026-11-14 at the end of the first working session (2026-11-10 to 2026-11-11).

## What the project is

Petros (designer, LPL / London Psychometric Laboratory) needs the **TEIQue 360 report** in two forms:

1. A **PDF generator** that turns one person's 360 score data (their own TEIQue scores plus their raters' scores) into a finished A4 report matching the LPL Figma designs.
2. The same report as a **web page** for the account dashboard's "View report" page.

The original brief is `brief/TEIQUE-360-HANDOFF.md`. Figma findings are in `brief/TEIQUE-360-FIGMA-NOTES.md`, with screenshots in `brief/figma-refs/`.

## Where things are

| Path | What |
|---|---|
| this folder | All the code. No npm packages, no build step |
| `hub.html` | **Report Hub**: load a data file, make the full report (PDF/HTML) or export charts (PNG/SVG). Logic in `src/hub/hub.js` |
| `report.html` | **Page viewer**: every PDF page as it prints, page by page or all at once, with a data-file switcher. Printing it gives the PDF |
| `web.html` | Web version of the report (stand-in app shell) |
| `chart-options.html` | Chart options Petros chose from (picks saved in the browser) |
| `tools/build-pdf.js` | `node tools/build-pdf.js data/sample-360.json` makes `out/sample-360.pdf` with headless Chrome |
| `text/library.json` | All report wording |
| `data/` | Made-up sample and edge-case data files; `DATA-FORMAT.md` |
| `out/sample-360.pdf` | The current sample report (37 pages). Other builds in `out/` are ignored by git |
| `brief/` | Brief, Figma notes, Figma screenshots |
| `reference/2010-sample-pages/` | Page images and extracted text of the 2010 TEIQue 360 sample report, the source of all wording |
| `brief/claude-memory/` | The two memory notes the first session kept (copy into the new account's memory if useful) |
| `reference/earlier-prototypes/` | Petros's own earlier chart files, found in the original folder; not part of this build |

The original working folder on Petros's machine was `Desktop/L.P.L/Design/web/cursor/003_INTERNAL TOOLS/teique/`; this repo folder replaces it.
The whole site's design system is in `../design-system/`.

## How to run it

- Needs Node 16 or newer (22+ over WebSocket, older over a pipe) and Chrome or Edge. Python is only used for the local preview server.
- Open `report.html` by double-click, or serve this folder: `py -m http.server 4360` inside it, then open `http://localhost:4360/report.html`.
- In the Claude desktop app, the first session had this preview config in `Design/web/.claude/launch.json`:
  `{ "name": "teique-360", "runtimeExecutable": "py", "runtimeArgs": ["-m", "http.server", "4360", "--bind", "127.0.0.1", "--directory", "<path to teique-360>"], "port": 4360 }`
- After editing `text/library.json` or any data file: `node tools/wrap-json.js`. Check charts: `node tools/check-charts.js`. Rebuild PDFs: see the README.

## Decisions Petros made (do not reopen)

1. **Contents:** only the 2010 TEIQue 360 report's pages and wording, copied word for word, in its order. Petros objected to wording Claude had drafted (an introduction): "only include the old report contents for now nothing else". **Do not write new report copy**; where wording is missing, show the yellow "Text needed" marker.
2. **Exception, at his request:** the summary graph, perception map and gap chart pages stay in (after the profile page). Their titles and captions are Claude's draft, kept under `extras` in the library.
3. **Score text follows the person's own score**, not the raters' average (as the 2010 report appears to). `settings.textFollows` in the data can switch it.
4. **Final chart picks:** 1D split petals (petal chart), 2D two rings (score wheel; since 2026-11-14 the rings are equal in width, clearly separated, with both scores the same size in the centre), 3A labelled rater-group strip, 4C summary bar + marker, 5A gap bars, 6A perception map with four quarters, 7A raters cards.
5. **"You" vs "others" styling:** others = the factor colour gradient; **you = a deeper shade of the same factor colour**. No grey ("random gray, doesn't match the vibe"), no black lines or dark marks in any chart.
6. **Gradients as in Figma:** bars and dots run from full colour (top) to light colour (bottom); petals from full colour at the hub to light at the tip; score wheel from light at 12 o'clock to full colour. Tracks are white pills with a soft inner shadow.
7. **Summary bars keep equal-width Low / Average / High tracks** (Low 1–30, Average 31–70, High 71–99 each fill their own third).
8. The wheel is the Figma "3 tiered" wheel (node 249:19485). Note: its rings are a plain quarter grid in Figma; the code uses a linear 0–100 scale with dashed rings at 30 and 70. Not yet confirmed by Petros.

9. **Every factor and facet shows its score wheel as well as its bar** (Petros, 2026-11-14): a small wheel sits to the left of each rater-group strip.
10. **Readability pass** (Petros, 2026-11-14): larger text in every chart and card, and negative space that looks intended. Claude's answer was one score per page with a large wheel (36 pages); two per page (31 pages) stays available as `scales=pair`. **Not yet confirmed by Petros**: he may prefer the shorter layout.
11. **Additions are tagged** (Petros, 2026-11-14): only what is wholly new compared with the 2010 report carries a small "+ Added" tag (the three extra pages, the raters cards, the score wheel on each factor and facet page); redrawn 2010 charts such as the petal chart are not tagged. The tags are on by default for review and must be switched off for a finished report. `AUDIT-2010.md` has the full wording audit.
12. **The report's name is "TEIQue 360°"**, with the degree sign (Petros, 2026-11-14). Use it wherever the name is shown.
13. **Contents page** after the cover (Petros, 2026-11-14).
15. **Covers drawn from the scores** (Petros, 2026-11-28): the report covers come from the cover generator in `../report-covers/` (built in another session, branch `claude/blissful-brown-o9j31u`, merged here). `src/cover-art.js` turns a report's data into the generator's data (facet scores, name, date, title line) and returns the A4 cover as a 300 dpi picture; the 360 and every Full Form version use it by default (360: the self scores, "TEIQue 360° Report • Full Form"). **2026-12-13 (Petros): the generated cover is now the only cover.** The template cover (`assets/cover-2026.jpg`), the Full Form's design-system picture covers (`teique-ff/assets/covers/`, `src/hub/covers.js`) and the Cover option are gone; if the generator cannot run, the cover page shows a "Cover needed" marker. Report types with no generator structure get covers after the report generation. The logo is `src/cover-logo.js`, a data URL, so a page opened from disk can still export the cover. `tools/build-pdf.js` now serves the repo folder (to reach `report-covers/`). When the cover session changes the generator, merge its branch again.
14. **Coloured cards** (Petros, 2026-11-28): always the factor's gradient fill at full opacity (full colour at the top to the light colour at the bottom), with white text unless contrast says otherwise. `T.colourCard(g)` in `src/model.js` gives the fill and the text colour. **2026-11-29: white text on every colour**, yellow and orange included (Petros, after seeing dark text on the factor chips). Used for the low/high scorers cards, the Full Form's Recruitment factor cards, the structure-tree chips and the factor chips; never a pale tint.

## Current state

- 2026-12-19: **the bridge from LPL's platform** (Petros: "see how the old generator was doing it (where it pulled wording from, where it got scores from, how it is bridged), and apply the same, of course if it's not done in a stupid way"). Built in teique_dev, branch `claude/report-generator-v3-bridge`, draft PR https://github.com/London-Psychometric-Laboratory/teique_dev/pull/679 (do not merge; off by default), design update draft PR https://github.com/London-Psychometric-Laboratory/teique_dev/pull/678 (base `claude/dokumentaciya`). The local clone is `/home/user/teique_dev` (composer deps and `phpunit.phar` 9.6.38 installed, both git-ignored; `sh tests/run.sh`). On this side: `../reports/tools/build-pdf.js` also makes `teique-platform/1` files (through the Full Form page); `../teique-ff/src/platform.js` reads `texts` (the live wording) and `../teique-ff/src/content.js` prints it in the interpretation cards; `../reports/scanin/report.js` uses the live result text where its library has none. Summary and what LPL still has to do: `../docs/replacement-readiness.md` (top section).

- 2026-12-18: **replacement check** (Petros: "check that our generator works properly so that it can replace whatever generating system is in place already"). Result and what still blocks going live: `../docs/replacement-readiness.md`. Changed for every report: data checks (`T.checkData` in `src/model.js` for the 360, `F.check` in `../teique-ff/src/content.js`, `RP.validate`/`RP.num` in `../reports/src/common.js`) refuse bad data with a plain message; `tools/build-pdf.js` defaults to a finished report (`--fill=none`, no "+ Added" tags unless `--marks`), has `--strict` and exit codes 0/1/2/3/64; the paginator takes `keep` (move whole unless taller than a page: the raters card) and `repeat` (a split table repeats its headings: `RP.table(..., { split: true })`). `tools/sync-coach-account.js` has not been run since: the coach account copy lacks the new paginator and CSS (matters only for groups with more than four raters).

- 2026-12-13, later: the **TSIQue** report (`../teique-ff/`, version `tsique`). The charts now draw other instruments: `T.MODELS` and `T.useModel(id)` in `src/model.js` swap `T.GLOBAL`, `T.GROUPS`, `T.FACETS`, `T.FACET_ORDER` (one report on a page at a time; `R.build` and `T.ff.build` set theirs). Summary graph names too long for the label column are set smaller. The cover generator's TSIQue structure and colours now follow LPL's sample (`../report-covers/src/theories.js`: acting yellow, cognizing orange, relating blue, with Negotiating), and `cover-art.js` takes `opt.theory`.

- 2026-12-13: the Full Form generator also makes the **TEIQue Short Form** (`sf_personal`, `sf_corporate`; see `../teique-ff/README.md`). Shared code added for it: `C.factorWheel` (radial.js, one sector per factor) and `C.summary({ factors: true })` (global and the four factors only); `cover-art.js` passes factor scores to the cover generator, which uses them where there are no facet scores. **Changed for every report:** a score of 1 now shows as a small dot in the summary and track bars (`S.trackFill`), as in the samples; before, it drew nothing. The hub checks a short form file for five scores only and names the form (Full or Short) in exports. Same day: `../teique-ff/src/platform.js` reads the live platform's `user_reports` row (`teique-platform/1`), and the plan to replace the live report pages is `../docs/report-generator-v3-proposal.md` (teique_dev PR 525).

- Fourth session (2026-11-27): the **TEIQue Full Form** report (`../teique-ff/`) now runs on this engine and is a second report type in the Report Hub. Shared code changed for it, with the 360 output unchanged (pixel-identical PDF): `build-pdf.js` takes `REPORT_ROOT`/`REPORT_PAGE`/`REPORT_SAMPLE`; the paginator takes `meta.logo`, `noToc`, `tocTitle` and `meta.tocSubNumbers`; the wheel, score wheel and summary graph have a one-score mode (`single`). Same day: the Full Form's Corporate and Leadership versions, with a Version picker in the hub; the paginator's "tighter type before moving" step also applies to `.can-tighten`, and `build-pdf.js` passes `--version`. 2026-11-28: **Petros: always use the design system's report covers** (`../design-system/assets/report-covers/`), as they are for now; editable covers (illustration plus live text) come after the generators. The 360 has no design-system cover and keeps the 2026 template. The hub's HTML export takes the Full Form covers from `src/hub/covers.js` (written by `tools/build-hub-embed.js`). See `../teique-ff/README.md`.

- Second session (2026-11-14, in the cloud from this repo): equal-ring score wheel and a wheel on every scale, see the README's "Changed 2026-11-14". The page viewer is also published as a private claude.ai page for Petros to review.

- All seven brief steps have a working version: data format and sample, chart options, final charts, A4 pages, PDF generator, web view, integration notes (`INTEGRATION.md`).
- Seven PDFs build without layout warnings: the sample, a long-text run with the watermark, and stress tests (one rater, missing groups, scores of 1 and 99, many groups with long names, big self/rater gaps).
- The sample's self scores, averages and raw scores are the ones printed in the 2010 sample, so every score lands in a band that report has wording for. Names and per-group scores are made up.

## Open items

1. **Missing wording (needs LPL):** the 2010 sample shows one band per scale, so 40 of 60 interpretation texts are missing, and development suggestions exist only for Empathy (low), Emotion Expression (low) and Self-Motivation (high).
2. Petros has not compared the pages with Figma yet.
3. Cover: done 2026-11-14 from Petros's template (`brief/cover-template-2026-11.pdf`). Its title lines ("TEIQue / 360 Report / Full Form") are still to be confirmed by him.
4. Anonymity rule (minimum group size) and whether rater names appear: undecided. The sample shows all groups and names, as the 2010 report does.
5. The wheel's scale (see decision 8).
6. The dashboard's real app shell and stack are unknown; `web.html` has a stand-in.
7. Short form (TEIQue-360-S), other languages, the Corporate sample PDF, a fillable action plan: not handled.
8. The options page still marks option F as "Recommended" for charts 1 and 2; the report uses D, as Petros chose.

## Not in this repo

- The two sample PDFs Petros attached at the start (`Sample TEIQue 360° report (2010).pdf` and `TEIQue-FF Personal_Counselling Report [SAMPLE].pdf`). The 2010 one is represented by `reference/2010-sample-pages/`; the 2025 one only supplied the scale definitions, already in the library.
- The other built PDFs and the page-image test folders in `out/` (regenerate with `tools/build-pdf.js`; `.gitignore` keeps them out of git).
- The fonts in `fonts/` are Inter and Manrope (SIL Open Font License), included.
- The full conversation transcript is a separate file, exported to `Downloads/session-export-1794648352539.zip` (121 MB, mostly screenshots).

## Working with Petros

- Short messages, often with typos; acts quickly on recommendations; likes to see options side by side and pick.
- Wants to review in the page viewer (`report.html`), not in long explanations.
- Report wording is LPL's psychometric content: never invent it.
