# Can the new generator replace teique_dev's report pages? (2026-12-18)

A check of the new report generator (this repo: `teique-360/`, `teique-ff/`, `reports/`, `report-covers/`) against
what teique_dev makes today, before it replaces teique_dev's report pages and PDF job. Three checks were run:
what each product covers next to teique_dev, whether the numbers match teique_dev's formulas, and a stress test
(271 builds with good, extreme, long, broken and missing data).

## Update, 2026-12-19 (later): ready for Oscar

Petros's rulings applied: text only from the server (designs for layout only), every language from the server,
co-branding, 3Rs clean cover; TEIQue 360 (WIP), Mini and Global left out.

- Every product's wording was matched word for word to teique_dev main, typos included. The score-dependent text
  the server sends is printed first everywhere (TEIQue all versions incl. Developmental and Recruitment, Scan-In, DISC).
- Languages: translated rc text, plus the dictionary's translations of the fixed wording (`reports/strings.json`).
- Partner logo in every page header.
- The PDF builder runs on Node 16+.
- The runtime is copied into teique_dev (`tools/export-runtime.js`).
- Faults and typos for Oscar: `docs/for-oscar.md` (also in PR 678).
- PRs 678 and 679 are updated, still drafts.

## Update, 2026-12-19: the bridge exists

The bridge (blocks 1 to 3 below) is now built in teique_dev, as two draft pull requests that must not be merged until
LPL agrees: the code, https://github.com/London-Psychometric-Laboratory/teique_dev/pull/679 (off by default), and the
design document update, https://github.com/London-Psychometric-Laboratory/teique_dev/pull/678. It takes everything from
where the old system takes it:

- **Wording:** from the same database tables (`rc_*`, `report_pages`), picked by the same rules and printed by the same
  old code (`show_element()`), so it is LPL's current wording, translations and placeholders included. Our generator
  uses it for the TEIQue interpretation cards and for Scan-In results its library lacks, which fills most of the
  "Text needed" gaps in block 1 without anyone writing new copy (Developmental and Recruitment still need theirs).
- **Scores:** from the same columns and the same model methods, including the norm tables in block 2 (read live, not
  exported). Where the old code is faulty the bridge does it right and says so: hard-coded norm counts, random
  member order and a random DISC example, queries with no order, validity worked out after the PDF, a language taken
  from another kind's assignment.
- **Plumbing:** the old queue, storage, notice and e-mail stay; only the "draw the PDF" call changes per kind, behind a
  setting that is empty by default. Any failure makes that report the old way, so switching a kind on can never leave
  a customer without a report. Rollback: take the kind off the list.
- **Still needed from LPL:** agree the design, say where the generator lives on the server (Node 16 or newer), run the
  read-only wording export once on production, confirm the RoleSync preset values, decide on the DISC scoring points
  (design document, 6.4 and 6.6). GitHub did not run the automated checks on the pull request because of a billing
  problem on LPL's GitHub account; the full suite passes locally (5988 tests).

## Short answer

The generator itself is ready: every product builds, the numbers match teique_dev's formulas (or differ on
purpose, with a flag), and bad data is now refused with a plain message instead of a wrong report. It cannot go
live on its own yet, because some of what a report needs still lives only in teique_dev's database, and nothing
yet carries the platform's data into the generator. Those are the "Blocks going live" items below.

## What was checked and works

- **All 18 reports build**: TEIQue 360; TEIQue-FF Personal, Corporate, Leadership, Developmental, Recruitment;
  TEIQue-SF Personal and Corporate; TSIQue; 3Rs; Scan-In; DISC; Big Five; CDC; Coaching Aid; Compatibility;
  Group Sort; Team Selection; Team; RoleSync.
- **Same results as teique_dev**: band cut points, percentages, rankings, averages and rounding follow
  teique_dev's code. Where the new generator differs on purpose (for example RoleSync groups facets by the
  job profile's importance, as its introduction says), each product's `text.json` flags say why.
- **Stress test**: 271 builds. No hangs, the same input always gives the same PDF, every page is A4, fonts are
  embedded, nothing prints "undefined", "NaN" or a `{placeholder}`. 2 to 16 seconds and 1.5 to 7 MB per report.
- **Wording**: every report's text is LPL's, word for word (audits: 0 missing, 0 invented, for all 11 products
  in `reports/`).

## Fixed in this check

- **Bad data is refused** (before, it printed): a missing, empty, text or out-of-range score; a missing name;
  a date that is not a real YYYY-MM-DD date; two people with the same name in the team reports (teams list
  people by name). The message names the field, for example "self.empathy (Empathy) is null; it must be a
  number, a percentile from 1 to 99."
- **TEIQue-FF no longer switches version silently**: a file without the scores a version needs used to come out
  as another version; now it is refused and the message says which scores are missing.
- **Nothing is cut off**: a RoleSync ranking with 42 candidates lost its last 10 rows, and a 360 with many raters
  lost its last rater groups; long tables now continue on the next page with their headings repeated. Very long
  names wrap inside tables, on the 3Rs and DISC covers and in the generated covers' name pill.
- **Safer PDF tool for a server** (`tools/build-pdf.js`): it makes a finished report by default (no grey filler,
  no review tags); `--strict` stops a report that still has a "Text needed" or "Cover needed" marker
  (exit 3); clear exit codes (0 done, 1 refused or failed, 2 layout warning, 3 markers, 64 wrong command) and
  plain error messages. See `teique-360/INTEGRATION.md`.
- **Rounding** in RoleSync and Group Sort now matches teique_dev exactly (halves go up).
- **Report Hub**: a file the generator refuses shows the reason instead of waiting forever.

## Blocks going live (needs LPL or the platform)

1. **Wording that is only in teique_dev's database** (`rc_blocks_content`, `translations`). The samples did not
   show every score band, so these texts are still missing ("Text needed" in the report): TEIQue-FF Personal 40
   of 60 interpretations, TSIQue 34 of 51, Developmental 38 of 57, Recruitment 121 of 140, SF 10 of 15, Scan-In
   10 of 21 domain results and 20 of 21 master-plane results, two Team Selection pages, the Coaching Aid's 153
   questions. An export of those tables fills them in; no new wording is needed.
2. **Scores teique_dev works out from norm tables** in its database: the Compatibility indices (`comp_norms`), the
   Big Five percentiles (`big_five_norms`), the DISC percentiles (`disc` table), the team indices of Group Sort,
   Team Selection and Team, and the Full Form band cut points. The generator takes these as finished numbers; the
   platform has to send them (or the tables are exported so the generator can work them out).
3. **A bridge from the platform to the generator**: something that reads a report's row and answers from the
   platform and writes the generator's data file, and a job that runs the PDF tool and stores and emails the PDF
   (teique_dev today: a cron job every 2 minutes, PdfRenderer with Puppeteer, storage, email). Only the Full Form
   has a first reader (`teique-ff/src/platform.js`). The plan is `report-generator-v3-proposal.md`
   (teique_dev PR 525).
4. **Decisions for LPL**:
   - Coach co-branding: teique_dev can print a coach's own logo (`ManagerSettings.logo2`); the new reports do not
     yet.
   - Languages: teique_dev offers German; the new reports are English only.
   - teique_dev's "mini" and "global" reports have no new version: are they still sold?
   - Team Selection and Group Sort: teique_dev has newer method paragraphs than the 2025 samples; which to use.
   - RoleSync: teique_dev's ranking stops at 19 candidates; the new report ranks everyone (flag in
     `reports/rolesync/text.json`).
   - Scores must be whole numbers, as teique_dev stores them (teique_dev cuts decimals off; the generator would
     round), and names within one team report must be different.
5. **3Rs cover**: it uses the 2025 sample's cover picture until LPL's clean illustration arrives.

## Found in teique_dev (not ours to fix, for Oscar)

- Its report queue never builds the Compatibility report.
- RoleSync drops candidates after the 19th from the ranking.
- Group Sort shuffles each group's candidates every time the page is made.

## How to repeat the check

- Every product: `node reports/tools/build-pdf.js <data.json>`, `node teique-360/tools/build-pdf.js <data.json>`,
  `node teique-ff/tools/build-pdf.js <data.json> --version=<v>`; wording: `python3 reports/tools/audit.py <id>`.
- The data checks are described in `reports/README.md` ("Data checks and exit codes"),
  `teique-360/data/DATA-FORMAT.md` and `teique-ff/README.md` ("Data file").
