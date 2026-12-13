// Builds a report PDF for any product in reports/ from a data file.
//
//   node reports/tools/build-pdf.js <data.json> [out.pdf] [--fill=none|typical|long] [--watermark] [--png=<dir>]
// The data file's report.product picks the report (3rs, ...). Default output: reports/out/<product>-<data name>.pdf
//
// Uses the 360 report's PDF builder (teique-360/tools/build-pdf.js): it serves the repository folder, opens
// reports/report.html in a headless Chrome or Edge and prints it. Needs Node 22 or newer; CHROME_PATH picks the browser.
const path = require('path'), fs = require('fs');
const args = process.argv.slice(2), files = args.filter(a => !a.startsWith('--'));
if (!files[0]) { console.error('usage: node reports/tools/build-pdf.js <data.json> [out.pdf] [--fill=...] [--watermark]'); process.exit(2); }
const product = JSON.parse(fs.readFileSync(files[0], 'utf8')).report.product;
if (!files[1]) process.argv.splice(process.argv.indexOf(files[0]) + 1, 0, path.join(__dirname, '..', 'out', `${product}-${path.basename(files[0], '.json')}.pdf`));
process.env.REPORT_ROOT = path.join(__dirname, '..', '..');
process.env.REPORT_PAGE = 'reports/report.html';
require('../../teique-360/tools/build-pdf.js');
