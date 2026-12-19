# Report generator v3: what Oscar needs to know

2026-12-19. For Oscar (teique_dev). The bridge is in teique_dev PR 679 (code) and PR 678 (design doc). This file
lists the decisions behind it and every fault we found in teique_dev's current reports while matching the new
reports to them. None of these faults are fixed in teique_dev by us: the new reports print the server's text as it
is, typos included, so that the text keeps a single owner.

## 1. Rules the new reports follow

- **The text always comes from the server.** The designs (Figma) decide the styling and layout only.
  - Text that depends on the scores travels in the data file. The providers in `common/models/reportv3/providers/`
    read it from the same place the old page reads it (the `rc_*` builder, `report_components`, the PHP of each
    report module) and the generator prints it before anything in its own wording files.
  - Fixed text (titles, introductions, table headings) is in the generator's wording files
    (`reports/<product>/text.json`, `teique-ff/text/library.json`). These were matched word for word, typos
    included, against teique_dev main @ 3b7ecb40 on 2026-12-19. Section 4 lists where the server has no text for
    something the layout prints.
- **Every language comes from the server.**
  - Score-dependent text: the `rc_*` builder, translated by `Translations::t_rc()`, for every language that is not
    English. The old TEIQue page did this for Russian only and printed every other language in English.
  - Fixed text: `ServerStrings` looks every English line of the report up in the dictionary
    (`translations.source_en` + `translation_values`, as `Translations::t()` does). It sends the lines it finds as
    `strings`. A line with no translation stays English, as on the old pages.
  - The list of lines is `reports/strings.json`, made by `node reports/tools/strings.js`. A line is named by its
    place in the wording file, never by its words, so a translated word can never replace a code.
  - Lines the dictionary does not have yet can go to the translators the way the coach cabinet's do:
    `php yii report-v3/publish-strings` counts them, and `php yii report-v3/publish-strings write` runs
    `Translations::publishFrom('report-generator', …)` with keys `report.<file>.<place>`.
  - The reports that were English only on the old server (DISC, CDC, Big Five, the team reports, RoleSync,
    Compatibility, Coaching Aid, 3Rs) are no longer refused in another language. They print what the dictionary
    has and English for the rest.
- **Co-branding on every report.** The partner logo is chosen as before (`manager_settings.logo2` of the account
  holder, `user.referal_id`, else of the person themselves). It now appears on every kind of report, not only the
  database-built ones. It sits beside LPL's logo in every page header, behind a thin rule.
  - The bridge sends the image itself (`Provider::imageData()`: PNG, JPEG, GIF, WebP or SVG, up to 2 MB). The
    generator never calls the web server.
- **Off by default.** `report.generatorV3` is an empty list. A kind is switched on by adding it, and any failure
  falls back to the old `makePdf()` (unless `report.generatorV3Fallback` is false).
- **Not built:** TEIQue 360 (still WIP), Mini and Global (left for later).

## 2. Faults in teique_dev's logic (they change numbers or what is shown)

| Where | What | Suggested fix |
|---|---|---|
| DISC, `common/modules/disc/views/default/report.php` :2587-2588 | The coach example always uses the Influence score and the word "Influence" (`$i`). With no score under 70 the sentence breaks. We print it as the server does. | `$p_par` / `$p_text` |
| DISC, report.php :153 | The DIC list is "D, DI, ID, CD, CD": CD appears twice, so its strategies print twice. | probably "DC" |
| DISC, report.php :2775/2820/2861/2905 | Three-letter styles never get the HIGH tips. | |
| DISC, scoring | 7 of 10 items may be reversed twice (once by QuestionId and once by Number); the profile is read with an unordered `->one()`; the `opp` table has a typo (`'I'`/`'C'`). | check the reversal list |
| DISC, report.php :337 | "Impulse Control" here, "Impulse control" elsewhere: the facet text lookup by that name may fail. | |
| Big Five, `_neur/_extra/_open/_agree.php:145`, `_cons.php:144` | `wstrenght2` (misspelt key): the second workplace strength never prints. | `wstrength2` |
| Big Five, `_open.php` | No title4/text7/text8, so the 4th Linking part never prints (High Openness has text for it). | |
| Big Five, answers | `answerValues` has no ORDER BY. | order by id |
| Big Five, `index.php:802-822` and the partials (~:74) | Always adds "th" ("1th", "22th"). | ordinal suffix |
| Big Five, `index.php:1026-1312` | The summary cards always describe the high end ("Low Score: Anxious, irritable…"). | |
| 3Rs, `common/modules/iq/views/default/report.php` :141 | Percentile = round(score×100/145): 100 gives the 69th; always adds "th". | |
| 3Rs, report.php :115-117 | The dot position (score/2 %) is wrong except at 100. | |
| RoleSync, `rolesync/views/default/view.php` :197 | "Overview - Logistic Position Group" is fixed text: every customer sees it whatever their job profile. We print it as the server does. **Most visible.** | `$preset->name` |
| RoleSync, view.php :494-505 | Facets are grouped under the importance labels by their supply, not their importance. | |
| RoleSync, view.php :222/:350/:396 | Ranking and pages stop after 19 candidates; `uasort` with a bool comparator. | real comparator, no cut |
| Group Sort | The candidates of each group are shuffled each time the page is made. | stable order |
| Team Selection, `common/models/TeamReports.php:392` | `'conflict'=>"#f2832c'"` has a stray apostrophe, so the conflict number prints black. | `"#f2832c"` |
| Team Selection, `index.php:101/:108` | The contents list names pages that are never made, so every later page number is 2 too high. | |
| Compatibility | The report queue never builds it; N is fixed at 9880; a flat profile divides by zero. | |
| Compatibility, report.php :254-282 | The contents page numbers are hard-coded and wrong. | |
| CDC, `index.php:492` | The bold label looks for "Development Phase development priority:" but every text says "Priority in this Development Phase:", so it is never bold. | |
| CDC, `models/CDC.php:7` | The note for the value 33 is never printed. | |
| Coaching Aid, Veracity Index | Two copies of the rule disagree: `common/models/AidReports.php:140` uses ≥95 / ≥85, `UserReports.php:315` uses >95 / >85. A score of exactly 95 or 85 is rated differently in the two reports. The new Coaching Aid follows AidReports. | one shared rule |
| Coaching Aid | `sittingOf` / `normsFor` find the assignment without product or order (ids of different kinds overlap). The bridge looks it up properly. | make `sittingOf` public and fix the lookup |
| Coaching Aid | The formations are sorted with a bool comparator (`cmp2`). | real comparator |
| Scan-In, `BelimpReport::makePdf()` | Calls `$this->checkError()`, which the model does not have. | |
| `frontend/views/report_all/__param.php` | `%text_X%` assignment bug in the report_components builder. | |
| Old queue | `Report_allController::actionPdf()` did not compute the validity code before printing, so central responding never reached the report. The bridge computes it first. | |

## 3. Typos and wording slips in the server's text (printed as they are)

**DISC**, `common/modules/disc/views/default/report.php`:
- :247 "Stediness" → "Steadiness"
- :1560 "Evidencev" → "Evidence"
- :2777 "a accommodating" → "an accommodating"
- :2783 "ISet up" → "Set up"
- :434 "It’d be to ensure" → "It’d be wise to ensure"
- :431, :459 "concur goals" → "conquer goals"
- :430 "strict rules methodologies" → "strict rules and methodologies"
- :468 "For a outgoing" → "For an outgoing"
- :1200 "intensity of each style in your style" → "…in your profile"
- :2795 "action:</b>Don’t" needs a space
- :2532 "…focused adaptation" needs a full stop
- tips titles for I, S, C end with ":", the D titles do not (:2821/2833/2862/2875/2906/2919)
- contents entries differ from the page titles (:912/920/955/962, "Coach(optional)" needs a space)
- :885 the cover says "TEIQue DISC®" without the hyphen

**Big Five**, `common/modules/big_five_report/views/default/`:
- partials ~:74 "deemed to be Average." (capital mid-sentence)
- `index.php:1031/1307/1312` final full stops missing
- `index.php:690-740` contents page numbers hard-coded, off by one in places

**3Rs**: "3RsTest" in the text vs "3RS" in the header; :212-213 the DOI is split over two lines and prints
"10.1016/j. paid.2019.109784".

**CDC**, `common/modules/cdc_report/views/default/index.php`:
- :442/450/458 "Career`s" (backtick) → "Career’s"
- :307 "the five terms", but section a) lists six
- :531/:685 "Section 1" / "Sections 2 and 3", but the parts are headed a), b), c)
- :529/589/633 "9. Glossary I/II/III" mixed case; the other section titles are in capitals
- Question for LPL: the cover and header say "TEIQue Personal Report", Figma says "TEIQue Corporate Report".

**Coaching Aid**:
- `facets.json` :114030 "Ther is" → "There is"; :112007 "consistente" → "consistent";
  :70858 "contexualizing" → "contextualizing"; :64349 "a emotionally" → "an emotionally"
- `index.php` :282 "AVERAGE (AVERAGE) commonality" → probably "(MIDDLE)"; :232 missing "?"; :499 "self- reported";
  :265/302/337 "high distinctiveness" printed for all three categories; :411 missing full stop; :100 the
  introduction names the parts differently from the page titles

**RoleSync**, `common/modules/rolesync/views/default/view.php`:
- :318 "Compatibity Overview:" → "Compatibility Overview:"
- :319 "{n} Candidates" has no singular ("1 Candidates")
- :286 "Sincerely" → "Sincerely," (as in the other reports)
- :504 "Moderately important" → "Moderately Important"
- :445 "Desired Level" vs :278 "Benchmark Level": one term

**Team**, `common/modules/team_report/views/default/`:
- `_front.php:12` "TEIQue Team Report™" vs `_header.php:3` "TraitEI Team Report™"
- `index.php:532,587,609,664` "ranging from 1% to 100%", but values are kept between 1 and 99 (same in
  `compatibility/report.php:870,918,983,1034`, `team_ideal_report/index.php:157`, `team_grouping_report/index.php:153`)

**Team Selection**, `common/modules/team_ideal_report/views/default/`:
- `index.php:175` "organization`s" (backtick) → "organization’s"
- `index.php:65`, `_header.php:3` "Team TraitEI Team Selection Report": "Team" twice

**Group Sort**, `common/modules/team_grouping_report/views/default/`:
- `index.php:511` "Potentional" → "Potential"
- `index.php:422` missing full stop; `:150` "is designed optimally to allocate" → "is designed to optimally allocate"
- `index.php:420` "into 1 groups" (LPL: leave as it is)
- `index.php:64`, `_header.php:3` "Team TraitEI Group Sort Report": "Team" twice
- `index.php:657` the Unsorted page prints raw scores with 2 decimals; the team pages print per-cent

**Compatibility**, `common/modules/compatibility/views/default/report.php`:
- "Scatter/Shape Compatibility" vs "Scatter/Shape compatibility" vs "Elevation Compatibility" (:267/274/869/917/982)
- :323-324 "mentor- mentee" → "mentor-mentee"
- :322 "partnerships, however, the reports" → "partnerships; however, the reports"

**All team reports**: "standard Team Trait EI reports" vs the product name "TraitEI Team Report";
"Team-Selection"/"Group-Sort" with hyphens.

## 4. Where the server has no text (the new layout prints the generator's own)

- **Cover titles** are drawn by the cover generator ("RoleSync Report", "Team Report"…). The server's covers say
  "TraitEI RoleSync™", "TEIQue Team Report™", and so on. Each product's `text.json` has a "cover title (picture)" flag.
- **Picture lettering**: the 3Rs chart ("Score Distribution", "Percentage of Population"), the DISC model chart and
  compatibility picture, and the CDC editorial plate. On the server these are images.
- **DISC facet definitions** come from the database (`rc_blocks` "<facet> left", category 8). The bridge sends them
  (`texts.facets`) and the generator prints them. The wording file keeps the 2025 sample's text only for the sample files.
- **RoleSync facet names** are in the database (`params`, `Config::getParams2()`). The new report uses the 2025
  sample's names; a teique_dev test fixture has other names ("Trait happiness"). Please confirm which the live
  database holds.
- **Coaching Aid's 153 questions** are in the database; the bridge sends them as `items`.
- **TEIQue 360** sends no text yet (WIP).

## 5. What to check when installing

1. Run the migration `m260901_160000_add_publication_to_translations` first (ServerStrings reads `translations.retired_at`).
2. Install Node 16 or newer and Chromium on the server (`pdf.chromiumBinary` is reused).
3. Point `report.generatorRoot` (env `REPORT_GENERATOR_ROOT`) at the generator folder, and `report.nodeBinary`
   (env `NODE_BINARY`) at node.
4. Make one report of each kind by hand, without touching its row: `php yii report-v3/build <kind> <id> out.pdf`.
5. Switch on one kind at a time: `report.generatorV3 = ['iq']`, and so on.
6. For another language: `php yii report-v3/publish-strings` shows how many lines the translators would get.
