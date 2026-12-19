// Builds a TEIQue 360 report PDF from a data file.
//
//   node tools/build-pdf.js <data.json> [out.pdf] [--fill=none|typical|long] [--watermark] [--no-extras] [--scales=pair]
//                           [--marks] [--strict] [--png=<dir>]
//
// No npm packages. It serves this folder on a local port, opens report.html in a
// headless Chrome or Edge already installed on the machine, waits for the page to
// finish laying itself out, and prints it to PDF. Node 16 or newer (Node 22+ talks to the browser over WebSocket, older Node over a pipe).
// Set CHROME_PATH to choose the browser.
//
// The defaults make a finished report: no grey filler where wording is still missing (--fill=typical or long
// adds it, for judging layouts) and no "+ Added" review tags (--marks shows them; --no-marks is still accepted
// and changes nothing). The page viewer and the hub keep their own on-screen defaults.
// --strict: the PDF is still written, but any "Text needed" or "Cover needed" marker left in it gives exit code 3.
//
// Exit codes, for a server or job queue:
//   0   PDF written, nothing to report
//   1   failed, no PDF: bad data (each problem printed), file missing or not valid JSON, browser crash, timeout
//   2   PDF written, with layout warnings (for example a block taller than a page)
//   3   PDF written, with --strict, and markers left in it (wins over 2)
//   64  usage error: no data file, an unknown option or a bad option value
const fs = require('fs'), path = require('path'), http = require('http'), os = require('os');
const { spawn } = require('child_process');

// Other report projects reuse this builder: REPORT_ROOT is the folder to serve (default: this project),
// REPORT_PAGE the page to print inside it, REPORT_SAMPLE the default data file.
// The repository folder is served (not just this project), so the report can load the cover generator in
// ../report-covers/ and the design system's logo.
const root = path.resolve(process.env.REPORT_ROOT || path.join(__dirname, '..', '..'));
const reportPage = process.env.REPORT_PAGE || 'teique-360/report.html';
const args = process.argv.slice(2), flags = args.filter(a => a.startsWith('--')), files = args.filter(a => !a.startsWith('--'));
const flag = name => { const f = flags.find(x => x === '--' + name || x.startsWith('--' + name + '=')); return f ? (f.includes('=') ? f.slice(f.indexOf('=') + 1) : true) : null; };

// Usage errors stop before anything starts (exit 64), so a typo such as --strcit is never silently ignored.
// A data file is required, except where a wrapper names a default one (teique-ff/tools/build-pdf.js sets REPORT_SAMPLE).
const USAGE = `usage: node ${path.relative(process.cwd(), process.argv[1]) || 'build-pdf.js'} <data.json> [out.pdf] [--fill=none|typical|long] [--watermark] [--no-extras] [--scales=pair] [--marks] [--strict] [--png=<dir>] [--version=<name>]`;
const OPTIONS = { fill: ['none', 'typical', 'long'], watermark: null, 'no-extras': null, scales: ['pair', 'single'], marks: null, 'no-marks': null, strict: null, png: 'any', version: 'value' };
if (flags.includes('--help')) { console.log(USAGE); process.exit(0); }
const usageError = msg => { console.error(msg + '\n' + USAGE); process.exit(64); };
flags.forEach(f => {
  const name = f.slice(2).split('=')[0], val = f.includes('=') ? f.slice(f.indexOf('=') + 1) : null;
  if (!(name in OPTIONS)) usageError(`Unknown option: ${f}`);
  const allowed = OPTIONS[name];
  if (allowed === null && val !== null) usageError(`Option --${name} takes no value: ${f}`);
  if (allowed === 'value' && !val) usageError(`Option --${name} needs a value: --${name}=<value>`);
  if (Array.isArray(allowed) && !allowed.includes(val)) usageError(`Option --${name} must be one of ${allowed.join(', ')}: ${f}`);
});
if (files.length > 2) usageError(`Too many file names: ${files.slice(2).join(' ')}`);
if (!files[0] && !process.env.REPORT_SAMPLE) usageError('No data file given.');
const dataFile = path.resolve(files[0] || process.env.REPORT_SAMPLE);
const outFile = path.resolve(files[1] || path.join(path.dirname(path.join(root, reportPage)), 'out', path.basename(dataFile, '.json') + '.pdf'));

// A missing or broken data file is a one-line message and exit 1, before the browser starts.
if (!fs.existsSync(dataFile) || !fs.statSync(dataFile).isFile()) { console.error('Data file not found: ' + dataFile); process.exit(1); }
let dataJson;
try { dataJson = JSON.parse(fs.readFileSync(dataFile, 'utf8')); }
catch (e) { console.error(`Not valid JSON: ${dataFile}: ${e.message}`); process.exit(1); }

function findBrowser() {
  const c = [process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
  const hit = c.find(p => p && fs.existsSync(p));
  if (!hit) throw new Error('No Chrome or Edge found. Set CHROME_PATH.');
  return hit;
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.ttf': 'font/ttf', '.svg': 'image/svg+xml' };
function serve() {
  return new Promise(resolve => {
    const server = http.createServer((req, res) => {
      const url = decodeURIComponent(req.url.split('?')[0]);
      // the data file is served from a fixed address, wherever it lives on disk
      const file = url === '/__data.json' ? dataFile : path.join(root, url);
      // REPORT_TRACE=<file>: every file the page asks for is added to that list (tools/export-runtime.js checks with it)
      if (process.env.REPORT_TRACE && url !== '/__data.json') fs.appendFileSync(process.env.REPORT_TRACE, url + '\n');
      if (url !== '/__data.json' && !file.startsWith(root)) { res.writeHead(403); return res.end(); }
      fs.readFile(file, (err, buf) => {
        if (err) { res.writeHead(404); return res.end('not found'); }
        res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream' });
        res.end(buf);
      });
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

// Minimal Chrome DevTools Protocol client over the built-in WebSocket.
function connect(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl), pending = new Map();
    let id = 0;
    ws.onopen = () => resolve({
      send: (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); }),
      close: () => ws.close()
    });
    ws.onerror = e => reject(new Error('Could not connect to the browser: ' + (e.message || e.type)));
    ws.onmessage = m => { const msg = JSON.parse(m.data); const p = pending.get(msg.id); if (p) { pending.delete(msg.id); msg.error ? p.rej(new Error(msg.error.message)) : p.res(msg.result); } };
  });
}

// The same client over a pipe (Chrome's --remote-debugging-pipe: commands in on fd 3, replies out on fd 4, each
// message ending in a NUL byte), for Node before 22, which has no built-in WebSocket. REPORT_CDP=pipe forces it.
function connectPipe(browser) {
  const pending = new Map(), toBrowser = browser.stdio[3], fromBrowser = browser.stdio[4];
  let id = 0, buf = Buffer.alloc(0);
  fromBrowser.on('data', chunk => {
    buf = Buffer.concat([buf, chunk]);
    let end;
    while ((end = buf.indexOf(0)) >= 0) {
      const msg = JSON.parse(buf.slice(0, end).toString('utf8'));
      buf = buf.slice(end + 1);
      const p = pending.get(msg.id);
      if (p) { pending.delete(msg.id); msg.error ? p.rej(new Error(msg.error.message)) : p.res(msg.result); }
    }
  });
  browser.on('exit', code => { pending.forEach(p => p.rej(new Error('The browser exited with code ' + code))); pending.clear(); });
  return {
    send: (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); toBrowser.write(JSON.stringify({ id: i, method, params, sessionId }) + '\0'); }),
    close: () => { try { toBrowser.end(); } catch (e) { /* the browser is gone */ } }
  };
}

(async () => {
  const server = await serve(), port = server.address().port;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'teique360-'));
  const usePipe = typeof WebSocket === 'undefined' || process.env.REPORT_CDP === 'pipe';
  const common = ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--user-data-dir=' + profile];
  // the browser's own sandbox needs privileges a service account often lacks; REPORT_NO_SANDBOX=1 turns it off
  if (process.env.REPORT_NO_SANDBOX === '1') common.push('--no-sandbox');
  const browser = usePipe
    ? spawn(findBrowser(), common.concat(['--remote-debugging-pipe', 'about:blank']), { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'] })
    : spawn(findBrowser(), common.concat(['--remote-debugging-port=0', 'about:blank']), { stdio: ['ignore', 'ignore', 'pipe'] });
  try {
    let cdp;
    if (usePipe) {
      browser.stderr.resume();
      cdp = connectPipe(browser);
    } else {
      const wsUrl = await new Promise((resolve, reject) => {
        let buf = '';
        const timer = setTimeout(() => reject(new Error('The browser did not start within 20 seconds')), 20000);
        browser.stderr.on('data', chunk => { buf += chunk; const m = buf.match(/DevTools listening on (ws:\/\/\S+)/); if (m) { clearTimeout(timer); resolve(m[1]); } });
        browser.on('exit', code => reject(new Error('The browser exited early with code ' + code)));
      });
      cdp = await connect(wsUrl);
    }
    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    const call = (method, params) => cdp.send(method, params, sessionId);
    const evaluate = async expression => (await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.value;

    // production defaults: no filler, no review tags (see the top of this file)
    // the live platform's TEIQue data (teique-platform/1) goes in as `platform`: the page converts it (teique-ff/src/platform.js)
    const query = new URLSearchParams({ [dataJson && dataJson.schema === 'teique-platform/1' ? 'platform' : 'data']: '/__data.json', fill: flag('fill') || 'none' });
    if (flag('watermark')) query.set('watermark', '1');
    if (flag('no-extras')) query.set('extras', '0');
    if (flag('scales')) query.set('scales', flag('scales'));
    if (!flag('marks')) query.set('marks', '0');
    if (flag('version')) query.set('version', flag('version'));   // TEIQue Full Form: the report version
    await call('Page.enable');
    await call('Page.navigate', { url: `http://127.0.0.1:${port}/${reportPage.split(path.sep).join('/')}?${query}` });
    const started = Date.now();
    while (!(await evaluate("document.documentElement.dataset.ready === '1'"))) {
      if (Date.now() - started > 120000) throw new Error('The report page did not finish within 120 seconds');
      await new Promise(r => setTimeout(r, 150));
    }
    const result = await evaluate('window.__REPORT');
    // a data file the page refused (TEIQue 360: T.checkData in src/model.js): its problems, one per line, no PDF
    if (result && result.problems) throw new Error(`The data file ${path.basename(dataFile)} has ${result.problems.length} problem${result.problems.length > 1 ? 's' : ''}:\n` + result.problems.map(t => '  - ' + t).join('\n'));
    if (!result || result.error) throw new Error('The report page failed: ' + (result && result.error));
    // what is left to write: the yellow "Text needed" and "Cover needed" markers (class "needed" in every report type)
    const markers = await evaluate("[...document.querySelectorAll('.needed')].map(n => n.textContent.replace(/\\s+/g, ' ').trim())");

    const pdf = await call('Page.printToPDF', { printBackground: true, preferCSSPageSize: true, marginTop: 0, marginBottom: 0, marginLeft: 0, marginRight: 0 });
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, Buffer.from(pdf.data, 'base64'));
    console.log(`${path.basename(outFile)}: ${result.pages} pages (${result.numbered} numbered), ${(fs.statSync(outFile).size / 1024).toFixed(0)} KB`);
    result.warnings.forEach(w => console.log('  warning: ' + w));
    (result.dataWarnings || []).forEach(w => console.log('  data note: ' + w));
    if (flag('strict') && markers.length) {
      console.log(`  strict: ${markers.length} marker${markers.length > 1 ? 's' : ''} left in the report:`);
      markers.forEach(m => console.log('    ' + m));
    }

    // optional: one PNG per page, for checking layouts
    const pngDir = flag('png');
    if (pngDir) {
      const dir = path.resolve(pngDir === true ? path.join(path.dirname(outFile), path.basename(outFile, '.pdf')) : pngDir);
      fs.mkdirSync(dir, { recursive: true });
      await call('Emulation.setDeviceMetricsOverride', { width: 794, height: 1123, deviceScaleFactor: 1, mobile: false });
      await call('Emulation.setEmulatedMedia', { media: 'print' });
      const boxes = await evaluate("[...document.querySelectorAll('.page')].map(p => { const r = p.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, width: r.width, height: r.height }; })");
      for (let i = 0; i < boxes.length; i++) {
        const shot = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: Object.assign({ scale: 1 }, boxes[i]) });
        fs.writeFileSync(path.join(dir, `page-${String(i + 1).padStart(2, '0')}.png`), Buffer.from(shot.data, 'base64'));
      }
      console.log(`  ${boxes.length} page images in ${dir}`);
    }
    cdp.close();
    if (result.warnings.length) process.exitCode = 2;
    if (flag('strict') && markers.length) process.exitCode = 3;
  } finally {
    browser.kill();
    server.close();
    setTimeout(() => { try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {} }, 500).unref();
  }
})().catch(e => { console.error('Failed: ' + e.message); process.exit(1); });
