# TEIQue Full Form and Short Form reports

The TEIQue Full Form (TEIQue-FF) report generator, built on the TEIQue 360° report's engine. It turns one person's
20 TEIQue scores into the A4 report, in one of these **versions**, which share the page design and differ in wording.
The two Short Form versions (TEIQue-SF, 2026-12-13) take five scores only: global trait EI and the four factors.

| Version | Source of every word (`2025/Samples/Sample Reports 28-11-2025/`) | What differs from Personal |
|---|---|---|
| `personal` | `TEIQue-FF Personal_Counselling Report [SAMPLE].pdf` | (the base) |
| `corporate` | `TEIQue-FF Corporate Report [SAMPLE].pdf` | Introduction, Scores card, a "Factor and Facets" text above the uses, a lead line on every facet page, definitions, interpretations |
| `leadership` | `TEIQue-FF Leadership Report [SAMPLE].pdf` | Introduction, structure paragraph, a third Scores paragraph, definitions, interpretations in "Possible Positive" / "Possible Negative" parts, "Emotion Perception (self and others)" |
| `developmental` | `TEIQue-FF Developmental Report [SAMPLE].pdf` | **Its own template** (Figma 442:695 to 442:837): introduction, wheel, summary, then each factor (a paragraph beside the wheel, a card of pointers) and each facet (name beside the wheel, then headed suggestion cards). 34 pages for the sample (the sample has 35: here every facet starts a page, as in Figma) |
| `recruitment` | `TEIQue-FF Recruitment Report [SAMPLE].pdf` | **Its own template** (Figma 273:1469): introduction, summary, Global Trait EI with the auxiliary facets, then one page per factor with all its facets, a small wheel per row. **Seven score levels** (1–15 very low … 86–99 very high, from its introduction); the opening sentence ("The Happiness score is low.") is built from the level; average levels without their own text get the sample's standard average sentence. 10 pages, as the sample |
| `sf_personal` | `TEIQue-SF Personal_Counselling Report [SAMPLE].pdf` | **Short Form**, five scores: the Personal pages without the facets. Its own introduction ("Introduction to Your TEIQue-SF Report"), a factor wheel (one sector per factor, `C.factorWheel`), a summary graph of global and the factors, then Global Score and the four factor pages with their own definitions and interpretations. 13 pages, as the sample. Platform product `short` |
| `tsique` | `TSIQue-FF Personal_Counselling Report [SAMPLE].pdf` | **TSIQue** (trait social intelligence), its own structure: Global, three factors (Social acting, cognizing, relating) and 13 facets (`T.MODELS.tsique` in `../teique-360/src/model.js`; the charts switch with `T.useModel`). The Personal pages; facet pages carry "High scores / Advantages / Caveats / Low scores" above the card. Colours from the sample: acting yellow, cognizing orange, relating blue. 25 pages, as the sample. Platform product `tsique` (columns `tot_tsi` … `soc_rel`). No TSIQue cover in the design system: the generated cover is the default, the Personal cover the fallback |
| `sf_corporate` | `TEIQue-SF Corporate Report [SAMPLE].pdf` | **Short Form**, as `sf_personal` with the Corporate pages: no Scores card on the structure page (the sample has none), "Factor and Facets" above the uses. 13 pages, as the sample. Platform product `c_short` |

Pick the version in the page viewer's **Version** menu (`report.html?version=corporate`), with the **Version** buttons
in the Report Hub, with `--version=` on the PDF builder, or in the data file (`report.version`).

Started 2026-11-27 (Personal; Corporate and Leadership the same day).
Page design: Figma file `OABrZx0GBrroCvGFQfj89Z`, page "TEIQue + TSIQue" (frame list in `../teique-360/brief/TEIQUE-360-FIGMA-NOTES.md`).

## Where things are

| Path | What |
|---|---|
| `report.html` | **Page viewer**: every PDF page as it prints, with a data-file switcher. Printing it gives the PDF |
| `src/content.js` | Builds the pages' content (`T.ff.build`) from a data file and the text library |
| `src/ff.css` | Styles this report adds to the 360's page styles |
| `text/library.json` | All report wording, one block per version under `versions` (`text/library.js` is the same, for double-click use). **Generated**: edit `tools/build-library.py`, not the JSON |
| `data/` | Sample data: `sample-ff.json`, `sample-ff-corporate.json`, `sample-ff-leadership.json` (each sample report's own name and scores, read from its score wheels); tests: `edge-extremes.json` (1, 99, every band, a long name), `edge-watermark.json` |
| `reference/` | What was read out of each 2025 sample: `<version>-text-layer.json` (its text) and `<version>-cards-ocr.json` (OCR of its text cards, which are pictures) |
| `tools/build-pdf.js` | `node teique-ff/tools/build-pdf.js` makes `out/sample-ff.pdf`; give a data file to build another, `--version=` to pick the wording |
| `tools/audit-text.py` | Checks a built PDF against its version's sample, both ways (see below) |
| `tools/build-library.py` | Makes `text/library.json` from `reference/`, with every proofreading correction listed |
| `tools/extract-sample.py`, `tools/ocr-cards.py` | How `reference/` was made (pypdf; RapidOCR for the cards). Needed again for the other versions |
| `tools/wrap-json.js` | After adding or editing a data file: writes the `data/*.js` scripts and `data/files.js` |

Shared with `../teique-360/` (not copied): the score model and colours (`src/model.js`), the SVG helpers, the charts
(`src/charts/radial.js`, `linear.js`), the paginator (`src/report/paginate.js`), the page styles (`src/report/report.css`),
the fonts and the back cover. The covers are the design system's (`../design-system/assets/report-covers/`). The charts gained a one-score mode for this report
(`C.wheel(v, {single})`, `C.gauge(v, id, {single})`, `C.summary(v, {single})`); the 360 report draws exactly as before.

The **Report Hub** (`../teique-360/hub.html`) makes this report too: pick "TEIQue Full Form" under Report.

## Running it

- Open `report.html` by double-click, or serve the **repo folder** (the page loads `../teique-360/`): `py -m http.server 4360` in the repo root, then `http://localhost:4360/teique-ff/report.html`.
- PDF: `node teique-ff/tools/build-pdf.js [data.json] [out.pdf] [--version=personal|corporate|leadership] [--fill=none|typical|long] [--watermark] [--png=<dir>]`. Needs Node 22+ and Chrome or Edge (`CHROME_PATH` to choose).
- Wording check, per version: build its sample (`node teique-ff/tools/build-pdf.js teique-ff/data/sample-ff-corporate.json`), then `python teique-ff/tools/audit-text.py corporate`. It must print 0 missing and 0 pieces not in the sample.
- After editing `tools/build-library.py`: run it. After adding or editing a data file: `node teique-ff/tools/wrap-json.js`.

## Data file

```json
{ "schema": "teique-ff/1",
  "report": { "form": "TEIQue-FF", "version": "personal (or corporate, leadership)", "language": "en", "norm": "UK", "date": "2025-11-21", "id": "SAMPLE-FF-0001" },
  "subject": { "name": "Maria Green" },
  "settings": { "watermark": false },
  "self": { "global": 8, "wellbeing": 8, "happiness": 8, "...": "all 20 scales, percentiles 1 to 99" } }
```

Scale ids are the 360's: `global`, the factors `wellbeing`, `self_control`, `emotionality`, `sociability`, and the 15 facets.

**Checked before any page is made** (`T.ff.versionOf`, `T.ff.check` in `src/content.js`, 2026-12-18). A problem stops the
report with a message naming the field (the PDF builder prints it and exits 1); nothing is guessed:
- The version is `--version` (or the viewer's or hub's Version), else `report.version`, else the first version of
  `report.form` (Personal; SF Personal for `TEIQue-SF`). An unknown version or `report.form`, or a `report.version` its
  `report.form` cannot make, is an error. A version is never picked from which scores happen to be there (before, a Full
  Form file missing one score was quietly made as a Short Form report).
- A `TEIQue-FF` file makes the Full Form versions and the Short Form ones (its global and factor scores); a `TEIQue-SF`
  file only the Short Form ones; a `TSIQue` file only the TSIQue. Asking the PDF builder or the viewer for one its form
  cannot make is an error; the hub's Version buttons instead switch to that form's version (Corporate -> SF Corporate).
- Every score the version needs (`T.ff.needs`): present, a number, 1 to 99. `subject.name`: not empty.
  `report.date`: required, a real date written YYYY-MM-DD (it is printed on the cover and every page).
- Platform data (`src/platform.js`): an empty column (null, "") is missing, not 0; scores outside 0 to 100 are refused
  (0 and 100 still print as 1 and 99); `subject.name` and `date` are checked the same way.

**Platform data with the live wording** (2026-12-19). The bridge in teique_dev (`common/models/reportv3`, behind the
off-by-default setting `report.generatorV3`) sends a report as `teique-platform/1` (format at the top of
`src/platform.js`), and `node reports/tools/build-pdf.js <file> out.pdf --strict` makes it with this generator. Besides
the stored scores it sends `texts`: the live report's score-dependent wording for this person, read from teique_dev's
report builder exactly as the live report page reads it (the `rc_*` tables, or `report_pages.param_value` for products
built by the second builder: same range rule, same translation, same `XXX` → score). Where `texts` has wording for a
scale, that wording fills the scale's interpretation card instead of the library's, so the bands the samples never
showed (open item 1) are filled from the live system without anyone writing new copy. The Developmental and Recruitment
versions lay their wording out in parts the live wording does not mark, so they keep the library's (and show "Text
needed" where it has none; with `--strict` such a report is held back and the platform makes it the old way).

## The pages (28, as in the sample)

Cover (drawn from the scores by the cover generator) · Contents · Introduction · Structure of the TEIQue (15-4-1 tree, "Scores" card with three example wheels) ·
Uses of the TEIQue report (15 circles) · Wheel chart and quote · Summary graph · Global Score · each factor page followed by
its facets · Independent Facets (Adaptability, Self-Motivation) · back cover.

Each scale page: title, lead line (Global and factors; every page in Corporate), the definition beside the score wheel,
"Your Score", and the card with the interpretation for the person's band (Low 1–30, Average 31–70, High 71–99, the
360's bands). A page whose text would not fit first tries slightly smaller type (11pt), so every version keeps the
sample's 28 pages.

## Wording: where it comes from

- Everything on the pages is the version's sample text, word for word: the text layer for titles, introduction,
  definitions and lead lines; the card pictures (OCR, then proofread line by line against the pictures) for the
  interpretations and the score explanation. `tools/build-library.py` lists every correction made to the OCR.
- **Covers drawn from the scores** (2026-11-28; the only cover since 2026-12-13): the cover generator in
  `../report-covers/` draws each cover from the person's scores, with the title line "TEIQue <Version> Report • Full Form",
  the name and date (via `../teique-360/src/cover-art.js`). Petros, 2026-12-13: the generated covers replace the old
  design-system picture covers, so those pictures, `tools/clean-covers.py` and the viewer's and hub's Cover option are gone.
  If the generator cannot run, the cover page shows a "Cover needed" marker. Report types the generator has no
  structure for yet get their covers later (Petros: after the report generation).
- From Figma, not the sample: "Your Score", "Your TEIQue Wheel Chart", "Your TEIQue Summary Graph",
  the header "TEIQue Personal" (and, on the same pattern, "TEIQue Corporate", "TEIQue Leadership"; the samples say
  "TEIQue Report"), the factor titles in the contents ("Well-Being Factor"), (the cover's "Full Form" went with the 2026 template cover).
- Left out because they are only in one of the two: Figma's sign-off under the introduction ("Sincerely, Konstantinos V.
  Petrides", not in the sample) and Figma's structure page title ("The Structure of Trait Emotional Intelligence"; the sample's
  "Structure of the TEIQue" is used). The back cover is the 360's (Figma's "Get to Know Thyself"); the sample's says
  "Reflection of your essence".

## Open items

1. **Missing wording (needs LPL, or the live wording):** each sample shows one band per scale, so in every version 40 of
   60 interpretation texts are missing from the library. Reports made through the platform bridge take them from the live
   wording (see "Platform data with the live wording"); the library still lacks them. Filled: Personal, Low for 19 scales and Average for Impulse Control; Corporate, Low for 15 and
   Average for 5; Leadership, High for 17 and Average for 3. The report shows the "Text needed" marker for the rest.
2. Band thresholds (1–30, 31–70, 71–99) are the 360's. The Corporate sample states "1-30% = Low, 31-70% = Average,
   71-100% = High", which agrees. Confirm.
3. **Errors in the samples, copied as printed** (`flag` in the library): Leadership's Emotion Regulation page has an
   Emotion Management definition; Leadership's Emotion Management definition has "feelings.How" with no space.
4. Developmental and Recruitment, errors in the samples copied as printed (`flag` in the library): Developmental "should be
   allowed to overshadow" (Social Awareness, probably "should not"), "not always easy recognize", "Be especially weary"; Recruitment's
   average cards use "see the introduction on p. XX" and the Optimism card's average sentence is broken.
5. Short Form: each sample shows the Low band only, so 10 of 15 texts per version are missing; the Personal sample has no full
   stop in "facet scores For example" (Self-Control definition, copied as printed, `flag`). The Short Form's wheel and
   summary titles reuse the Full Form's Figma titles (the samples have none; no Short Form frames in Figma yet).
   A Short Form data file (`report.form` "TEIQue-SF", five scores) is only made as a Short Form version (see Data file).
6. TSIQue: the sample has text for one band per scale (34 of 51 missing). Copied as printed and flagged: "Negotating" (title and contents),
   "Communicative anxiety" in the Social acting definition and the contents (the facet is "Communicative confidence"), "Social
   Forecasting" in the contents (the page is "Social prediction"); the sample prints Perspective taking as 0% (the sample data uses 1).
   Its wheel and summary titles ("Your TSIQue Wheel Chart") follow the TEIQue Figma titles. In the hub, the chart cards still list
   TEIQue scales for a TSIQue file (the report itself is right).
7. Developmental and Recruitment: the sample has text for one band (Developmental) or one level (Recruitment) per scale, so
   38 of 57 and 121 of 140 texts are missing (the Recruitment average levels are covered by the standard sentence).
8. Next: the remaining reports in the samples folder (TSIQue, Scan-In, 3Rs, DISC, RoleSync, team and group reports...).
   Each needs its sample read with `extract-sample.py` and `ocr-cards.py`, then proofread.
