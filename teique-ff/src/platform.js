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
//     "watermark": false }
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

  F.fromPlatform = (p, lib) => {
    if (!p || typeof p !== 'object') throw new Error('No platform data');
    if (p.schema && p.schema !== 'teique-platform/1') throw new Error(`Unknown platform data "${p.schema}"`);
    const version = F.PLATFORM_PRODUCTS[p.product];
    if (!version) throw new Error(`The platform product "${p.product}" is not built by this generator yet`);
    if (lib && !lib.versions[version]) throw new Error(`The text library has no "${version}" version`);
    const self = {}, missing = [];
    const short = F.PLATFORM_SHORT_KEYS && /^sf_/.test(version), tsique = version === 'tsique';
    Object.entries(tsique ? F.PLATFORM_TSIQUE_KEYS : F.PLATFORM_KEYS).filter(([code]) => !short || F.PLATFORM_SHORT_KEYS.includes(code)).forEach(([code, id]) => {
      const v = p.scores ? Number(p.scores[code]) : NaN;
      if (Number.isFinite(v)) self[id] = Math.max(1, Math.min(99, Math.round(v)));
      else missing.push(code);
    });
    if (missing.length) throw new Error('Scores missing from the platform data: ' + missing.join(', '));
    const data = {
      schema: 'teique-ff/1',
      report: { form: tsique ? 'TSIQue' : short ? 'TEIQue-SF' : 'TEIQue-FF', version, language: p.lang_id === 3 || p.lang_id == null ? 'en' : String(p.lang_id),
        date: p.date || '', id: p.report_id != null ? String(p.report_id) : '', platform_product: p.product },
      subject: { name: (p.subject && p.subject.name) || '' },
      settings: { watermark: !!p.watermark, central_responding: !!p.central_responding },
      self,
    };
    return { data, version };
  };
})(typeof window !== 'undefined' ? window : globalThis);
