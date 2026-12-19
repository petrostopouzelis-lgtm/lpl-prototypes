// Builds a report PDF for any product in reports/ from a data file.
//
//   node reports/tools/build-pdf.js <data.json> [out.pdf] [--fill=none|typical|long] [--watermark] [--strict] [--png=<dir>]
// The data file's report.product picks the report (3rs, ...); a TEIQue file from the live platform
// ("schema": "teique-platform/1") is made by the Full Form generator. Default output: reports/out/<product>-<data name>.pdf
// Defaults make a finished report (no filler where wording is missing). --strict: exit 3 if a "Text needed" or
// "Cover needed" marker is left in the PDF. Exit codes: 0 done, 1 refused or failed, 2 layout warning,
// 3 strict markers, 64 usage.
//
// Uses the 360 report's PDF builder (teique-360/tools/build-pdf.js): it serves the repository folder, opens
// reports/report.html in a headless Chrome or Edge and prints it. Node 16 or newer; CHROME_PATH picks the browser, REPORT_NO_SANDBOX=1 runs it without its sandbox.
const path = require('path'), fs = require('fs');
const args = process.argv.slice(2), files = args.filter(a => !a.startsWith('--'));
const fail = (msg, code) => { console.error(msg); process.exit(code); };
if (!files[0]) fail('usage: node reports/tools/build-pdf.js <data.json> [out.pdf] [--fill=none|typical|long] [--watermark] [--strict] [--png=<dir>]', 64);
let data;
try { data = JSON.parse(fs.readFileSync(files[0], 'utf8')); }
catch (e) { fail(e.code === 'ENOENT' ? `Data file not found: ${files[0]}` : `The data file ${files[0]} is not valid JSON: ${e.message}`, 1); }
// The live platform's TEIQue data (teique-platform/1, from the bridge in teique_dev) is made by the Full Form
// generator, which converts it itself (teique-ff/src/platform.js).
if (data && data.schema === 'teique-platform/1') {
  if (!files[1]) process.argv.splice(process.argv.indexOf(files[0]) + 1, 0, path.join(__dirname, '..', 'out', `teique-${path.basename(files[0], '.json')}.pdf`));
  process.env.REPORT_ROOT = path.join(__dirname, '..', '..');
  process.env.REPORT_PAGE = 'teique-ff/report.html';
  require('../../teique-360/tools/build-pdf.js');
  return;
}
const product = data && data.report && data.report.product;
if (!product || typeof product !== 'string') fail(`The data file ${files[0]} has no report.product (which report to build, e.g. "3rs").`, 1);
if (!/^[a-z0-9-]+$/.test(product) || !fs.existsSync(path.join(__dirname, '..', product, 'report.js')))
  fail(`Unknown report.product "${product}". Known: ${fs.readdirSync(path.join(__dirname, '..')).filter(d => fs.existsSync(path.join(__dirname, '..', d, 'report.js'))).join(', ')}`, 1);
if (!files[1]) process.argv.splice(process.argv.indexOf(files[0]) + 1, 0, path.join(__dirname, '..', 'out', `${product}-${path.basename(files[0], '.json')}.pdf`));
process.env.REPORT_ROOT = path.join(__dirname, '..', '..');
process.env.REPORT_PAGE = 'reports/report.html';
require('../../teique-360/tools/build-pdf.js');
