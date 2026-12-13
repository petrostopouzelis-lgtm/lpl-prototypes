# Proposal: one report generator for every product (replacing the report pages)

Status: **proposal for discussion. No code in this pull request.** Written by Claude for Petros (design), for Oscar and
the lead developer's Claude to review. English at the owner's request.

The new generator is built and running in `petrostopouzelis-lgtm/lpl-prototypes` (branch `claude/nice-hawking-nlqdte`):
`teique-ff/` (TEIQue full form: Personal, Corporate, Leadership, Developmental, Recruitment), `teique-360/` (360 and the
shared engine), `report-covers/` (covers drawn from the scores). Plain HTML/JS, no build step, no npm.

---

## 1. How reports are produced today (read from `main`, Dec 13)

What follows is the stand (`main`), not production. Where production differs, this section is wrong in that place.

1. `cron` calls `report_all/pdf` with `wget` every two minutes. `Report_allController::actionPdf()` takes up to **two**
   unbuilt reports of **each** kind (`user_reports`, `belimp_report`, `iq_reports`, `rolesync`, `disc`, `cdc`, `big_five`,
   `aid`, `team`, `team_grouping`, `team_ideal`) and calls each model's own `makePdf()`. Thirteen near-identical blocks.
2. `makePdf()` builds a **public URL of the site** for the report page, adds a short-lived signed token
   (`ReportAccessToken`), and hands it to `PdfRenderer`, which prints it with Puppeteer/Browsershot (`teique-pup`) or plain
   headless chromium. The printer decides the page is finished by **network idle** (Puppeteer) or a fixed **10 s virtual
   time budget** (chromium).
3. The page itself comes from one of three systems:
   - `rc` (admin page builder: `rc` → pages → `rc_blocks` with `param_name` = a score column → `rc_blocks_content` of type
     `text`, `list`, `param` with score ranges `min_val`–`max_val`, `bars`, `diagram`, `error`, …), translated per element
     (`Translations::t_rc`). TEIQue/TSIQue full and short forms.
   - `report_components` / `report_pages` (older builder, `new_report.php`), chosen per `systems2` row and language.
   - Hard-coded PHP views per module (`common/modules/*/views`): Big Five, DISC, RoleSync, CDC, 3Rs, Coaching Aid, Team,
     Team Selection, Group Sort, Compatibility. Their English wording lives in the view files.
4. Scores are stored as **percentiles** (1–99) in `user_reports` columns (`hap`, `opt`, `est`, `con`, `imp`, `str`, `emp`,
   `per`, `exp`, `rel`, `man`, `ass`, `soc`, `ada`, `mot`, `welbeing`, `selfcon`, `emotion`, `sociabil`, `tot_tei`; TSIQue
   `tot_tsi`, `s_acting`, …). Bands: ≤30 Low, ≤70 Average, >70 High (`RcBlocksContent::getParamVal`).

### What is wrong with it (why replace rather than adapt)

- **Three page systems** for one product line, with layout written in admin rows and PHP strings. Changing the design means
  editing every product's pages by hand; the reports do not share a look, and can't.
- **Thirteen copies** of "find unbuilt → print → mail" and a model-specific `makePdf()` each. A fix lands in one and not
  the others (the `pdfshift` key drift recorded in `PdfRenderer`'s own comment is this exact failure).
- **Printing through the public site.** The printer fetches a live page over HTTP with a token, so the site must be up,
  reachable from itself, and the page must be finished by "network idle", which says nothing about a page that lays
  itself out with JavaScript.
- **Throughput by polling:** at most 2 reports per kind per 2 minutes, serially, with an exclusive lock.
- **Charts from an unlicensed library** (AnyChart, see #502) and per-report CSS.

## 2. Proposal

**One generator, one data contract, one renderer, one queue.** Each product supplies only its *data*; layout, charts,
covers and pagination are the generator's.

```
report row ──> data provider (PHP, per kind) ──> report JSON ──> generator page (static HTML/JS) ──> printer ──> PDF
                      (scores + wording)          teique-platform/1      lays out A4 pages,           waits for
                                                                         sets <html data-ready="1">   data-ready
```

### 2.1 Data contract (`teique-platform/1`)

The generator needs no database and no session. A provider returns:

```json
{ "schema": "teique-platform/1", "product": "full", "report_id": 12345, "lang_id": 3,
  "date": "2025-11-21", "subject": { "name": "Maria Green" },
  "scores": { "hap": 8, "opt": 9, "est": 14, "...": "every user_reports score column", "tot_tei": 8 },
  "central_responding": false, "watermark": false,
  "texts": { "hap": "…the wording rc would print for this score…", "...": "per param_name" } }
```

`texts` is optional (see 2.4). Implemented on the generator side in `teique-ff/src/platform.js`; an example is
`teique-ff/data/platform/full-example.json`.

### 2.2 Rendering without the public site

The printer opens the generator **as a local file** with the JSON inline (`<script type="application/json"
id="platform-data">`), not a URL on the site. No token, no session, no self-request, works when the site is down. The
generator is static files; it can live in the repo (e.g. `frontend/web/report-generator/`) or beside `teique-pup`.

The printer must wait for `document.documentElement.dataset.ready === '1'` (set once every page is laid out, cover
included). For `teique-pup`: `Browsershot::waitForFunction(...)` instead of `waitUntilNetworkIdle()`. For the plain
chromium path, the prototype's `teique-360/tools/build-pdf.js` (Chrome DevTools protocol, no npm) already does exactly
this and could replace both: `node render.js report.json out.pdf`.

### 2.3 One queue

One job (one `JobRuns` lock, as today) over one list of kinds, each kind registered once with: how to find unbuilt rows,
its data provider, how to store the file, whom to notify. Replaces the thirteen blocks and the per-model `makePdf()`
copies. Batch size becomes a setting.

### 2.4 Wording: decision needed

The prototype's text library was copied word for word from the 2025 sample PDFs, so it has **one band per scale** (about
40 of 60 interpretation texts missing per TEIQue product). The complete wording, in every language, is in the `rc` rows.
Two ways:

- **A. Live:** the provider resolves the text for each `param_name` exactly as `RcBlocksContent::show_element` does and
  sends it in `texts`. Admin editing keeps working; the generator shows it in the new design. Fixed page texts
  (introduction, uses, …) still need a decision: from `rc` text elements (needs a mapping per product) or from the
  library.
- **B. Export once:** a read-only console command dumps each product's `rc` content (ranges + translations) to JSON; it
  goes into the generator's library under review. Wording then changes by pull request, not in admin.

A keeps today's workflow; B gives reviewed, versioned wording and frees the generator from the admin builder. Owner's call.

### 2.5 Rollout and rollback

A setting `report.generator` maps product → `v3` | `legacy` (default `legacy` everywhere). The queue picks the path per
product. Turn on one product, compare PDFs side by side, then the next. **Rollback is one setting.** Nothing in the
current pipeline is removed until every product is on `v3`.

## 3. Products

Active product codes, from `Store`, `Assignments` and `actionPdf` (store names are in the database, not checked):

| Product | Code | Generator status |
|---|---|---|
| TEIQue-FF Personal / Corporate / Leadership / Developmental / Recruitment | `full`, `c_full`, `leadership`, `development`, `recruitment` | **Built** (prototype), wording from the samples |
| TEIQue 360° | (not a platform product yet) | Built (prototype) |
| TEIQue-SF Personal / Corporate | `short`, `c_short` | In progress |
| TSIQue-FF | `tsique` | To build |
| Scan-In | `belimp` | To build |
| 3Rs (reasoning) | `iq` | To build |
| RoleSync | `rolesync` | To build |
| TEIQue-DISC | `disc` | To build |
| TEIQue Big Five Profile | `big_five` | To build (no sample PDF; the module view is the source) |
| TEIQue Coaching Aid | `aid` | To build (module view) |
| Career Development Compass | `cdc` | To build (module view) |
| Team / Team Selection / Group Sort | `team`, `ideal`, `grouping` | To build |
| Compatibility | `compatibility` | To build |
| `mini`, `global` | | Unknown whether still sold: please confirm |

## 4. Blast radius

Nothing changes while `report.generator` is `legacy`. With a product on `v3`: that product's new PDFs come from the new
path; a failure leaves `pdf` empty and the report is retried by the queue as today (no half-written file: the renderer
already checks the output is a PDF). Mails and notifications are untouched (same place in the queue). Checks per product:
PDF built for a real row on the stand, page count and wording compared with the legacy PDF, all bands (scores 1, 30, 31,
70, 71, 99), long names, central responding, each language offered.

## 5. Questions

1. Wording: A (live from `rc`) or B (export to the library)? (2.4)
2. Where should the generator's static files live: `teique_dev` (`frontend/web/…`), `teique-pup`, or their own repo?
3. Can `teique-pup` wait for `data-ready` (2.2), or should the Node renderer from the prototype replace it?
4. Are `mini` and `global` still sold? Is the 360 meant to become a product?
5. Languages: which report languages must v3 support at launch (the shop offers languages 3 and 24)?
6. Does this conflict with anything in your current rework (PDF builders, #441; report pages, #502)?

If the direction is agreed, the first code pull request would be: data provider for `full` + local-file rendering +
the `report.generator` switch (everything `legacy` by default), with tests, per this document.
