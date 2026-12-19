// The live platform's report data (LPL's teique_dev) -> this generator's report data.
//
// The platform keeps a TEIQue result as one `user_reports` row: percentile scores (1 to 99) in columns named by
// short codes (`hap`, `opt`, `est`, ..., `welbeing`, ..., `tot_tei`), the product it was bought as (`system_id`:
// `full`, `c_full`, `leadership`, ...), the person and the report language. This file maps that onto the report
// data the Full Form builder reads (data/DATA-FORMAT in README.md), so a platform page can hand its row over as-is.
//
// The contract a platform page sends (`teique-platform/1`), as JSON:
//   { "schema": "teique-platform/1",
//     "product": "full",                 systems2.type / user_reports.system_id (full, c_full, leadership,
//                                        development, recruitment; short and c_short: the short form, five scores;
//                                        tsique: the TSIQue, its 17 scores in its own columns, tot_tsi ... soc_rel)
//     "report_id": 12345,                user_reports.Id (shown nowhere; kept for logs)
//     "lang_id": 3,                      report language (3 = English, the only one built so far)
//     "date": "2025-11-21",              the report's date (UserReports::headerDate)
//     "subject": { "name": "Maria Green" },
//     "scores": { "hap": 8, "opt": 9, ..., "tot_tei": 8 },   user_reports columns, percentiles
//     "central_responding": false,       the live report's "error" element: central responding was detected
//     "validity": 0,                     optional: UserReports::geter() code (0 fine, 1 inconsistent, 2 central
//                                        responding, 3 and 4 possibly faking good); kept for the record
//     "watermark": false,
//     "texts": { "source": "rc", "id": 2, optional: the live report's score-dependent wording, read from the
//                "items": [ { "param": "hap",   platform's report builder for this person's scores by the bridge
//                             "block": "Happiness", (teique_dev common/models/reportv3): each item is one wording
//                             "paragraphs": ["..."] } ] }   element, in the live report's order
//   }
//
// Wording: where "texts" holds wording for a scale, that wording is printed in the scale's interpretation card
// instead of the library's (the live wording is LPL's current wording; the library is the copy taken from LPL's
// documents). The Developmental and Recruitment versions lay their wording out in parts (pointers, sections,
// lines) that the live wording does not mark, so they keep the library's; their "texts" are kept in the data.
//
//   T.ff.fromPlatform(json)  -> { data, version }   or throws with a readable reason
//   T.ff.PLATFORM_PRODUCTS   the platform products this generator builds, and with which version
(function (root) {
  const T = root.TEIQ, F = (T.ff = T.ff || {});

  // user_reports column -> scale id. The names are the platform's own (common/models/Config, `params` table).
  F.PLATFORM_KEYS = {
    tot_tei: 'global',
    welbeing: 'wellbeing', selfcon: 'self_control', emotion: 'emotionality', sociabil: 'sociability',
    hap: 'happiness', opt: 'optimism', est: 'self_esteem',
    con: 'emotion_regulation', imp: 'impulse_control', str: 'stress_management',
    emp: 'empathy', per: 'emotion_perception', exp: 'emotion_expression', rel: 'relationships',
    man: 'emotion_management', ass: 'assertiveness', soc: 'social_awareness',
    ada: 'adaptability', mot: 'self_motivation',
  };
  // platform product (systems2.type) -> the version of this generator that makes it
  F.PLATFORM_PRODUCTS = {
    full: 'personal', c_full: 'corporate', leadership: 'leadership', development: 'developmental', recruitment: 'recruitment',
    short: 'sf_personal', c_short: 'sf_corporate', tsique: 'tsique',
  };
  // TSIQue columns (user_reports, the platform's TSIQue params) -> TSIQue scale ids (T.MODELS.tsique)
  F.PLATFORM_TSIQUE_KEYS = {
    tot_tsi: 'global',
    s_acting: 'social_acting', com: 'communicative_confidence', net: 'networking', neg: 'negotiating', soc_con: 'social_confidence', man_ot: 'managing_others',
    s_cognizing: 'social_cognizing', und: 'understanding_others', soc_for: 'social_prediction', pers: 'perspective_taking', soc_att: 'social_attention',
    s_relating: 'social_relating', team: 'teamwork', soc_ada: 'social_adaptability', soc_int: 'social_interest', soc_rel: 'social_relationships',
  };
  // the short form (TEIQue-SF) scores global trait EI and the four factors only
  F.PLATFORM_SHORT_KEYS = ['tot_tei', 'welbeing', 'selfcon', 'emotion', 'sociabil'];

  // a problem with the platform data: shown in these words, without a stack trace, by the page (report.html),
  // so the PDF builder stops with it
  const fail = message => Object.assign(new Error(message), { dataError: true });
  // The live wording ("texts") per scale id: every item's paragraphs for that scale, in the live report's order,
  // a paragraph printed only once. Items for columns this report has no scale for are left out. null: none.
  // Each item may also bring "blocks": the same paragraphs marked { kind: 'p' | 'li' | 'h', text } (a list item, a
  // heading), so the Developmental and Recruitment layouts can put the server's words in their places; kept per scale
  // as "blocks", in order, a block printed only once.
  F.platformTexts = (texts, keys) => {
    if (!texts || typeof texts !== 'object' || !Array.isArray(texts.items)) return null;
    const out = {}, blocks = {};
    texts.items.forEach(it => {
      const id = it && keys[it.param];
      if (!id || !Array.isArray(it.paragraphs)) return;
      const list = (out[id] = out[id] || []);
      it.paragraphs.forEach(q => { if (typeof q === 'string' && q.trim() && !list.includes(q.trim())) list.push(q.trim()); });
      if (Array.isArray(it.blocks)) {
        const bl = (blocks[id] = blocks[id] || []);
        it.blocks.forEach(b => {
          const kind = b && ['p', 'li', 'h'].includes(b.kind) ? b.kind : 'p', text = b && typeof b.text === 'string' ? b.text.trim() : '';
          if (text && !bl.some(x => x.kind === kind && x.text === text)) bl.push({ kind, text });
        });
      }
    });
    Object.keys(out).forEach(id => { if (!out[id].length) delete out[id]; });
    Object.keys(blocks).forEach(id => { if (!blocks[id].length || !out[id]) delete blocks[id]; });
    return Object.keys(out).length ? { texts: out, blocks, source: `${texts.source || 'platform'}${texts.id ? ' ' + texts.id : ''}` } : null;
  };
  F.fromPlatform = (p, lib) => {
    if (!p || typeof p !== 'object') throw fail('No platform data');
    if (p.schema && p.schema !== 'teique-platform/1') throw fail(`Unknown platform data "${p.schema}"`);
    const version = F.PLATFORM_PRODUCTS[p.product];
    if (!version) throw fail(`The platform product "${p.product}" is not built by this generator yet`);
    if (lib && !lib.versions[version]) throw new Error(`The text library has no "${version}" version`);
    const self = {}, missing = [], bad = [];
    const short = F.PLATFORM_SHORT_KEYS && /^sf_/.test(version), tsique = version === 'tsique';
    Object.entries(tsique ? F.PLATFORM_TSIQUE_KEYS : F.PLATFORM_KEYS).filter(([code]) => !short || F.PLATFORM_SHORT_KEYS.includes(code)).forEach(([code, id]) => {
      // a column may come as a number or as its text ("8"); an empty column (null, "") is missing, not 0
      const raw = p.scores && typeof p.scores === 'object' ? p.scores[code] : undefined;
      const v = typeof raw === 'number' ? raw : typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : NaN;
      if (raw == null || raw === '') missing.push(code);
      // percentiles: the platform's 0 and 100 print as the report's 1 and 99; anything else is not a score
      else if (Number.isFinite(v) && v >= 0 && v <= 100) self[id] = Math.max(1, Math.min(99, Math.round(v)));
      else bad.push(`${code} (${JSON.stringify(raw)})`);
    });
    const problems = [];
    if (missing.length) problems.push('scores missing: ' + missing.join(', '));
    if (bad.length) problems.push('not a percentile from 0 to 100: ' + bad.join(', '));
    const name = p.subject && typeof p.subject === 'object' ? p.subject.name : undefined;
    if (typeof name !== 'string' || !name.trim()) problems.push('subject.name is missing');
    if (!(typeof p.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(p.date))) problems.push(p.date == null || p.date === '' ? 'date is missing (write it YYYY-MM-DD)' : `date ${JSON.stringify(p.date)} is not in the form YYYY-MM-DD`);
    if (problems.length) throw fail('The platform data cannot make this report: ' + problems.join('; ') + '.');
    const data = {
      schema: 'teique-ff/1',
      report: { form: tsique ? 'TSIQue' : short ? 'TEIQue-SF' : 'TEIQue-FF', version, language: p.lang_id === 3 || p.lang_id == null ? 'en' : String(p.lang_id),
        date: p.date || '', id: p.report_id != null ? String(p.report_id) : '', platform_product: p.product },
      subject: { name },
      settings: { watermark: !!p.watermark, central_responding: !!p.central_responding },
      self,
    };
    if (Number.isInteger(p.validity)) data.settings.validity = p.validity;
    // co-branding: the partner's logo as a data: address (the bridge reads the file), shown beside LPL's in the header
    if (typeof p.partner_logo === 'string' && /^data:image\//.test(p.partner_logo)) data.partner_logo = p.partner_logo;
    // the server's text for the fixed wording, in the report's language (content.js, F.serverText)
    if (p.strings && typeof p.strings === 'object' && !Array.isArray(p.strings)) data.strings = p.strings;
    const db = F.platformTexts(p.texts, tsique ? F.PLATFORM_TSIQUE_KEYS : F.PLATFORM_KEYS);
    if (db) { data.db_texts = db.texts; data.report.wording = db.source; if (Object.keys(db.blocks).length) data.db_blocks = db.blocks; }
    return { data, version };
  };
})(typeof window !== 'undefined' ? window : globalThis);
