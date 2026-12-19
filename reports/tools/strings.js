#!/usr/bin/env node
// The fixed English wording of every report, listed for the server: reports/strings.json.
//
//   node reports/tools/strings.js          writes reports/strings.json
//   node reports/tools/strings.js --check  exits 1 when reports/strings.json is out of date
//
// Why: the report text always comes from the server. The words that depend on the person's scores already travel
// in the data file (the bridge in teique_dev reads them from the old report builders, translated). The fixed words
// (titles, introductions, table headings) are in each report's wording file, copied from LPL's documents. For a
// report in another language the bridge looks each of these English lines up in the server's translation
// dictionary (`translations.source_en` + `translation_values`, the same tables `Translations::t()` reads) and sends
// back the ones it finds as `strings`: { "<place>": "<translated text>" }. The generator puts them in place of the
// English (reports/src/common.js, RP.serverText; teique-ff/src/content.js). A line with no translation stays in
// English, as on the old pages.
//
// A line is named by its place in the wording file ("intro.paragraphs.0"), never by its words, so a translated
// "Low" can never replace a "Low" that is a code. Places that hold codes, ids, colours, notes for LPL or HTML are
// left out (SKIP_KEYS, SKIP_PLACES, and values that are not words).
//
// The file has one section per wording file: "<product>" for reports/<product>/text.json and "teique-ff" for
// teique-ff/text/library.json (all TEIQue Full Form, Short Form and TSIQue versions).
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(ROOT, 'reports', 'strings.json');

// keys whose whole branch is not printed wording: notes for LPL, scoring rules, ids and codes
const SKIP_KEYS = new Set(['product', 'source', 'flags', 'proofreading', 'scoring', 'audit', 'codes', 'order', 'id', 'ids',
  'key', 'keys', 'code', 'where', 'on', 'param', 'params', 'color', 'colors', 'colour', 'colours', 'icon', 'icons', 'plane_ids', 'model']);
// places, per wording file, that hold codes the report compares against (a regular expression on the place)
const SKIP_PLACES = {
  // the formations: copied from the old module's facets.json / facets2.json, English files the server never translates
  'coaching-aid': [/^formations\.(two|three)\./],
  'disc': [/\.letter$/],
  'big-five': [/^pages\.numerals\./],
  'scanin': [/^plane\.quadrants\./],
  'compatibility': [/^summary\.pages\./],
};

const isWords = v => typeof v === 'string' && /\p{L}{2}/u.test(v) && !/^[a-z0-9_\-]+$/.test(v) && !/^data:/.test(v) && !/^#[0-9a-f]{3,8}$/i.test(v);

function collect(section, lib) {
  const out = {};
  const skip = SKIP_PLACES[section] || [];
  (function walk(node, at) {
    if (typeof node === 'string') {
      const place = at.join('.');
      if (isWords(node) && !skip.some(re => re.test(place))) out[place] = node;
      return;
    }
    if (!node || typeof node !== 'object') return;
    for (const k of Object.keys(node)) {
      if (k.startsWith('_') || SKIP_KEYS.has(k) || /_html$/.test(k)) continue;
      walk(node[k], at.concat(k));
    }
  })(lib, []);
  return out;
}

function build() {
  const all = {};
  const dir = path.join(ROOT, 'reports');
  for (const id of fs.readdirSync(dir).sort()) {
    const f = path.join(dir, id, 'text.json');
    if (fs.existsSync(f)) all[id] = collect(id, JSON.parse(fs.readFileSync(f, 'utf8')));
  }
  all['teique-ff'] = collect('teique-ff', JSON.parse(fs.readFileSync(path.join(ROOT, 'teique-ff', 'text', 'library.json'), 'utf8')));
  return all;
}

const text = JSON.stringify(build(), null, 1) + '\n';
if (process.argv.includes('--check')) {
  const now = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  if (now !== text) { console.error('reports/strings.json is out of date: run node reports/tools/strings.js'); process.exit(1); }
  console.log('reports/strings.json is up to date');
} else {
  fs.writeFileSync(OUT, text);
  const counts = Object.entries(JSON.parse(text)).map(([k, v]) => `${k} ${Object.keys(v).length}`);
  console.log('reports/strings.json: ' + counts.join(', '));
}
