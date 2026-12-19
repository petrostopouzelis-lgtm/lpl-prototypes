# TEIQue 360 report: integration notes for the dashboard team

Draft, written before the dashboard stack is known. Everything here runs today from this folder with no build step and no npm packages.

## What exists

| Piece | File | What it does |
|---|---|---|
| Web report | `web.html` | The "View report" page: all sections, hover values, rater-group switches, PDF button |
| Print layout and page viewer | `report.html` | The same content on A4 pages; printing it gives the PDF. On screen it has a viewer bar, which never prints |
| PDF generator | `tools/build-pdf.js` | Opens `report.html` in headless Chrome or Edge and saves the PDF |
| Charts | `src/charts/*.js` | Functions that take report data and return an SVG string |
| Content | `src/report/content.js` | Turns data + text library into sections and blocks; used by both outputs |
| Text | `text/library.json` | All wording, keyed by scale and band |
| Data format | `data/DATA-FORMAT.md` | The JSON the dashboard must supply for each report |

## How a report gets its data

Both pages take a `data` query parameter with the URL of the report JSON:

```
web.html?data=/api/reports/123/360.json&pdf=/api/reports/123/360.pdf
report.html?data=/api/reports/123/360.json
```

- Without `data`, both pages show the built-in sample.
- `pdf` is the address of the finished PDF for the Download button. Without it, the button opens `report.html` with the browser's print dialog.
- The JSON must follow `data/DATA-FORMAT.md`. In particular, **every score arrives as a ready percentile**; the report never averages scores.

## Making PDFs

```
node tools/build-pdf.js <data.json> [out.pdf] [--strict] [--watermark] [--scales=pair] [--png=<dir>]
```

- Needs Node 16 or newer (22+ uses its built-in WebSocket, older versions a pipe to the browser) and Chrome, Chromium or Edge on the machine. `REPORT_NO_SANDBOX=1` starts the browser without its sandbox where a service account cannot run it. Set `CHROME_PATH` if the browser is somewhere unusual.
- It starts a local server on a free port, loads `report.html`, waits until the page reports it has finished laying out (at most 120 seconds), and prints with zero margins at A4.
- **The defaults make a finished report:** no grey filler where wording is still missing, and no "+ Added" design-review tags. For layout reviews, `--fill=typical` (or `long`) adds the filler and `--marks` the tags. `--no-marks` is still accepted and changes nothing. The page viewer (`report.html` on screen) and the hub keep their own defaults (filler and tags on).
- **`--strict`** is for production: the PDF is still written, but if any yellow "Text needed" or "Cover needed" marker is left in it the tool lists them and exits with code 3, so the job can hold the PDF back.
- **The data is checked before anything is drawn** (`T.checkData` in `src/model.js`, also used by `web.html` and the hub). A missing field, a score that is null, empty, text or outside 1 to 99, a missing name or a report date that is not a real `YYYY-MM-DD` date stops the build: no PDF, every problem printed on its own line with the field and the value found, exit code 1. For example:

  ```
  Failed: The data file 360-123.json has 1 problem:
    - self.empathy (Empathy) is -5; scores are percentiles from 1 to 99.
  ```

  Smaller oddities (a group that adds up differently from `others.responded`, a score that is not a whole number) are printed as `data note:` lines and the PDF is still made.
- A few seconds and about 5 MB per report on a laptop (not timed precisely). Most of the size is card and header shadows, which Chrome stores as images.
- A data file that is missing or not valid JSON gives one line (`Data file not found: <file>` or `Not valid JSON: <file>: <parser message>`) and exit code 1.

| Exit code | Meaning |
|---|---|
| 0 | PDF written, nothing to report |
| 1 | Failed, no PDF: the data file is missing, not valid JSON or breaks the data format; the browser crashed; or the page took longer than 120 seconds |
| 2 | PDF written, with layout warnings (for example a block taller than a page) |
| 3 | PDF written with `--strict`, and "Text needed" or "Cover needed" markers are left in it (wins over 2) |
| 64 | Usage error: no data file, an unknown option (a typo such as `--strcit` is never ignored) or a bad option value |

The same tool builds the TEIQue Full Form (`../teique-ff/tools/build-pdf.js`, which also takes `--version=`) and the other report products (`../reports/tools/build-pdf.js`), with the same defaults, `--strict` and exit codes (except that the Full Form's builder, given no data file, builds its sample). The data check above is the 360's; the other reports have their own.

**From LPL's platform (teique_dev).** The bridge in teique_dev (`common/models/reportv3/ReportV3.php`, 2026-12-19) runs one command for every kind of report it makes: `node <checkout>/reports/tools/build-pdf.js data.json out.pdf --strict`, with `CHROME_PATH` set to the platform's own print browser (`pdf.chromiumBinary`). That command picks the report from the file: `report.product` for the products in `reports/`, and `"schema": "teique-platform/1"` for TEIQue Full Form, Short Form and TSIQue reports, which go to the Full Form generator. Exit 0 or 2 and a file starting `%PDF`: the platform stores it like its own. Anything else, including 3 (a "Text needed" marker left): the platform logs the reason and makes that report the old way.


**Server or browser?** The generator is built for a server or a job queue. Making the PDF in the user's browser would need either the print dialog (already wired to the Download button as a fallback) or a different library, and would not guarantee identical output. If the dashboard already runs Playwright or Puppeteer, replace the small protocol client in `build-pdf.js` with it; the page it loads stays the same.

## Using the charts in a React or other app

Each chart is a plain function: `TEIQ.charts.wheel(view)` returns an SVG string. `view = TEIQ.view(data)`.

```js
import './src/model.js'; import './src/svg.js'; import './src/charts/radial.js';
const svg = TEIQ.charts.gauge(TEIQ.view(data), 'empathy');
// React: <div dangerouslySetInnerHTML={{ __html: svg }} />
```

- The files attach to a global `TEIQ` object (and `module.exports` it in Node). Converting them to ES modules is mechanical if the app's bundler prefers that.
- Charts available: `wheel`, `gauge`, `strip`, `summary`, `gap`, `map`, `raters`.
- Every mark carries a `<title>` with its values. `web.html` turns those into its own tooltip; a React wrapper can do the same.

## Fonts and images

- `fonts/` holds Inter and Manrope (variable fonts, SIL Open Font License), copied from this machine. Both pages load them from there, so no network access is needed.
- `assets/` holds the back cover and header logo exported from the Figma file. The cover is drawn from the person's scores by the cover generator (`../report-covers/`, via `src/cover-art.js`), title, name and date included.

## Not done, and decisions that change the integration

1. **App shell.** `web.html` has a stand-in top bar and section list. The real sidebar and top bar from the design system should wrap `<main>`.
2. **Text.** The library holds only the wording of the 2010 sample report: one band per scale. The other bands show as a yellow "Text needed" marker. Do not ship until those are gone (`grep -c "needed" text/library.json`).
3. **Languages.** One library file per language would work (`library.<lang>.json`), but chart labels in `src/model.js` and a few fixed words in the charts would need to move into the library first.
4. **Short form (TEIQue-360-S).** Not handled: the pages assume all 15 facets.
5. **Action plan.** Printed as empty boxes; it is left out of the web view.
6. **Anonymity rule, rater names, the wheel's scale.** See `data/DATA-FORMAT.md` and `brief/TEIQUE-360-FIGMA-NOTES.md`. The Rater Groups page prints rater names when the data has them, as the 2010 report does.
7. **Which score picks the wording.** `settings.textFollows` is `"self"` (default, as in the 2010 report) or `"others"`.
