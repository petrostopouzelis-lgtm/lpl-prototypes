// TEIQue structure, colours and score scales. Shared by every chart.
// Plain script: works by double-click in a browser (window.TEIQ) and in Node (require).
(function (root) {
  const T = (root.TEIQ = root.TEIQ || {});

  // Colours come from the Figma file "LPL - Reports": fill is the dark end of each
  // gradient, light the pale end, text the label colour.
  T.GLOBAL = { id: 'global', name: 'Global Score', fill: '#EC1C24', light: '#F26065', text: '#EC1C24' };
  T.GROUPS = [
    { id: 'wellbeing', name: 'Well-Being', scored: true, fill: '#F3792A', light: '#EBA97C', text: '#E47C2D',
      facets: ['happiness', 'optimism', 'self_esteem'] },
    { id: 'self_control', name: 'Self-Control', scored: true, fill: '#EBBB3D', light: '#F1CF77', text: '#EBBB3D',
      facets: ['emotion_regulation', 'impulse_control', 'stress_management'] },
    { id: 'emotionality', name: 'Emotionality', scored: true, fill: '#3AA756', light: '#75C188', text: '#3AA756',
      facets: ['empathy', 'emotion_perception', 'emotion_expression', 'relationships'] },
    { id: 'sociability', name: 'Sociability', scored: true, fill: '#7569A1', light: '#9E96BD', text: '#7569A1',
      facets: ['emotion_management', 'assertiveness', 'social_awareness'] },
    // The two independent facets count towards Global but belong to no factor.
    { id: 'independent', name: 'Independent Facets', scored: false, fill: '#B271A4', light: '#C99BBF', text: '#B271A4',
      facets: ['adaptability', 'self_motivation'] }
  ];
  // lines: how the name wraps on the wheel's label ring.
  T.FACETS = {
    happiness: { name: 'Happiness' },
    optimism: { name: 'Optimism' },
    self_esteem: { name: 'Self-Esteem' },
    emotion_regulation: { name: 'Emotion Regulation', lines: ['Emotion', 'Regulation'] },
    impulse_control: { name: 'Impulse Control', lines: ['Impulse', 'Control'] },
    stress_management: { name: 'Stress Management', lines: ['Stress', 'Management'] },
    empathy: { name: 'Empathy' },
    emotion_perception: { name: 'Emotion Perception', lines: ['Emotion', 'Perception'] },
    emotion_expression: { name: 'Emotion Expression', lines: ['Emotion', 'Expression'] },
    relationships: { name: 'Relationships' },
    emotion_management: { name: 'Emotion Management', lines: ['Emotion', 'Management'] },
    assertiveness: { name: 'Assertiveness' },
    social_awareness: { name: 'Social Awareness', lines: ['Social', 'Awareness'] },
    adaptability: { name: 'Adaptability' },
    self_motivation: { name: 'Self-Motivation', lines: ['Self-', 'Motivation'] }
  };
  T.FACET_ORDER = T.GROUPS.flatMap(g => g.facets);

  // Other instruments drawn by the same charts. T.useModel(id) swaps the structure the charts read (T.GLOBAL,
  // T.GROUPS, T.FACETS, T.FACET_ORDER) for the next report; a page shows one report at a time.
  // TSIQue: structure and names from the 2025 TSIQue-FF sample (factor pages and facet titles); colours from its
  // summary graph and wheel (Social acting yellow, Social cognizing orange, Social relating blue).
  T.MODELS = {
    teique: { GLOBAL: T.GLOBAL, GROUPS: T.GROUPS, FACETS: T.FACETS },
    tsique: {
      GLOBAL: { id: 'global', name: 'Global Score', fill: '#EC1C24', light: '#F26065', text: '#EC1C24' },
      GROUPS: [
        { id: 'social_acting', name: 'Social Acting', scored: true, fill: '#EBBB3D', light: '#F1CF77', text: '#EBBB3D',
          facets: ['communicative_confidence', 'networking', 'negotiating', 'social_confidence', 'managing_others'] },
        { id: 'social_cognizing', name: 'Social Cognizing', scored: true, fill: '#F3792A', light: '#EBA97C', text: '#E47C2D',
          facets: ['understanding_others', 'social_prediction', 'perspective_taking', 'social_attention'] },
        { id: 'social_relating', name: 'Social Relating', scored: true, fill: '#259DD5', light: '#66BAE2', text: '#259DD5',
          facets: ['teamwork', 'social_adaptability', 'social_interest', 'social_relationships'] },
      ],
      FACETS: {
        communicative_confidence: { name: 'Communicative Confidence', lines: ['Communicative', 'Confidence'] },
        networking: { name: 'Networking' },
        negotiating: { name: 'Negotiating' },
        social_confidence: { name: 'Social Confidence', lines: ['Social', 'Confidence'] },
        managing_others: { name: 'Managing Others', lines: ['Managing', 'Others'] },
        understanding_others: { name: 'Understanding Others', lines: ['Understanding', 'Others'] },
        social_prediction: { name: 'Social Prediction', lines: ['Social', 'Prediction'] },
        perspective_taking: { name: 'Perspective Taking', lines: ['Perspective', 'Taking'] },
        social_attention: { name: 'Social Attention', lines: ['Social', 'Attention'] },
        teamwork: { name: 'Teamwork' },
        social_adaptability: { name: 'Social Adaptability', lines: ['Social', 'Adaptability'] },
        social_interest: { name: 'Social Interest', lines: ['Social', 'Interest'] },
        social_relationships: { name: 'Social Relationships', lines: ['Social', 'Relationships'] },
      },
    },
  };
  T.model = 'teique';
  T.useModel = id => {
    const M = T.MODELS[id] || T.MODELS.teique;
    T.model = T.MODELS[id] ? id : 'teique';
    T.GLOBAL = M.GLOBAL; T.GROUPS = M.GROUPS; T.FACETS = M.FACETS; T.FACET_ORDER = M.GROUPS.flatMap(g => g.facets);
    return T;
  };
  T.groupOf = id => T.GROUPS.find(g => g.id === id || g.facets.includes(id)) || T.GLOBAL;
  T.nameOf = id => (T.FACETS[id] || T.GROUPS.find(g => g.id === id) || T.GLOBAL).name;

  // Neutral inks. "You" is always drawn in INK; others in the factor colour.
  T.INK = '#1F2733';
  T.MUTED = '#6B7380';
  T.FAINT = '#B7B6B7';
  T.RULE = '#E3E5E9';
  T.BLUE = '#42A2DA';

  // Coloured cards (Petros, 2026-11-28): the factor's gradient at full opacity, full colour at the top to the light
  // colour at the bottom (as the Figma bars), with white text. Petros, 2026-11-29: white on every factor colour,
  // yellow and orange included ("white text pls"), so the text is always white; T.contrast stays for checks.
  T.luminance = hex => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(x => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  T.contrast = (a, b) => { const x = T.luminance(a), y = T.luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  T.mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
  T.colourCard = g => {
    const ink = '#ffffff';
    return { background: `linear-gradient(180deg, ${g.fill}, ${g.light})`, color: ink, style: `background:linear-gradient(180deg, ${g.fill}, ${g.light});color:${ink}` };
  };

  // How "you" (the self score) is coloured in the petal chart and the score wheel.
  // Others always wear the factor colour. You wear a variation of that same colour, so every
  // mark still belongs to its factor (Petros, 2026-11-11: no unrelated grey).
  //   deep    a darker, richer shade of the factor colour
  //   hollow  white with an edge in the factor colour (solid against hollow)
  //   blue    the brand blue, the same for every factor
  T.YOU_STYLES = { deep: { name: 'Deeper shade' }, hollow: { name: 'White with a colour edge' }, blue: { name: 'Brand blue' } };
  T.YOU_DEFAULT = 'deep';
  // A darker shade of a colour: same hue, lightness scaled by lk, saturation by sk.
  T.shade = (hex, lk = 0.62, sk = 1.2) => {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    let h = 0, s = 0;
    if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = 60 * (mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4); if (h < 0) h += 360; }
    const L = l * lk, Sx = Math.min(1, s * sk), c = (1 - Math.abs(2 * L - 1)) * Sx, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = L - c / 2;
    const rgb = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
    return '#' + rgb.map(q => Math.round((q + m) * 255).toString(16).padStart(2, '0')).join('');
  };
  // The colours for "you" in one factor group g: fill and light (gradient ends), edge (strokes), text (numbers).
  T.youStyle = (key, g) => {
    key = T.YOU_STYLES[key] ? key : T.YOU_DEFAULT;
    const deep = T.shade(g.fill);
    if (key === 'blue') return { key, fill: '#42A2DA', light: '#8CC6E8', edge: '#42A2DA', text: '#2B86BF' };
    if (key === 'hollow') return { key, hollow: true, fill: '#ffffff', light: '#ffffff', edge: g.fill, text: deep };
    return { key, fill: deep, light: T.shade(g.fill, 0.82, 1.1), edge: deep, text: deep };
  };

  // Score bands. Scores are percentiles, 1 to 99.
  T.BANDS = [
    { id: 'low', label: 'Low', min: 1, max: 30 },
    { id: 'average', label: 'Average', min: 31, max: 70 },
    { id: 'high', label: 'High', min: 71, max: 99 }
  ];
  T.clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  T.bandOf = s => T.BANDS[s <= 30 ? 0 : s <= 70 ? 1 : 2];

  // Equal-thirds scale (decided 2026-11-10): each band fills its own equal-width track.
  // Returns the band index and the fraction of that band's track that is filled.
  T.thirds = s => {
    s = T.clamp(s, 1, 99);
    if (s <= 30) return { i: 0, f: (s - 1) / 29 };
    if (s <= 70) return { i: 1, f: (s - 30) / 40 };
    return { i: 2, f: (s - 70) / 29 };
  };
  // x position of a score on three tracks that start at x0, span width w, with a gap between.
  T.trackX = (s, x0, w, gap) => {
    const tw = (w - 2 * gap) / 3, t = T.thirds(s);
    return x0 + t.i * (tw + gap) + t.f * tw;
  };
  // Linear scale, used by the gauge and the wheel.
  T.lin = (s, a, b) => a + (T.clamp(s, 0, 100) / 100) * (b - a);

  // ---- Data check for a 360 report file (data/DATA-FORMAT.md). Without it a missing or broken score
  // printed straight into the report ("Empathy 24undefined", "You -5%"). Returns { errors, warnings }:
  // errors stop the report, warnings are shown and the report still builds. Every message is plain
  // text, starts with the field it is about (so the hub can make that bold) and quotes the value found.
  // Used by report.html, web.html and the hub (and by T.view below, as a safety net), so all of them refuse
  // the same files. The scales are always TEIQue's, whatever T.useModel last switched the charts to.
  const show = v => v === undefined ? 'missing' : v === null ? 'null' : typeof v === 'string' ? JSON.stringify(v)
    : typeof v === 'object' ? (Array.isArray(v) ? 'a list' : 'an object') : String(v);
  const has = v => v !== undefined && v !== null && v !== '';
  const wholeAtLeast = (v, min) => typeof v === 'number' && Number.isInteger(v) && v >= min;
  T.checkData = d => {
    const errors = [], warnings = [], M = T.MODELS.teique;
    if (!d || typeof d !== 'object' || Array.isArray(d)) return { errors: ['The file does not hold a report: expected an object with subject, report, self, others and groups.'], warnings };
    const keys = ['global'].concat(M.GROUPS.filter(g => g.scored).map(g => g.id), M.GROUPS.flatMap(g => g.facets));
    const label = k => (M.FACETS[k] || M.GROUPS.find(g => g.id === k) || M.GLOBAL).name;
    // all 20 scores, each a percentile from 1 to 99 (a number, not text)
    const scores = (obj, where) => {
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) { errors.push(`${where} is ${show(obj)}; it must hold the ${keys.length} scores.`); return; }
      keys.forEach(k => {
        const v = obj[k], f = `${where}.${k} (${label(k)})`;
        if (v === undefined) errors.push(`${f} is missing; every score must be a percentile from 1 to 99.`);
        else if (typeof v !== 'number' || !isFinite(v)) errors.push(`${f} is ${show(v)}; it must be a number, a percentile from 1 to 99.`);
        else if (v < 1 || v > 99) errors.push(`${f} is ${v}; scores are percentiles from 1 to 99.`);
        else if (!Number.isInteger(v)) warnings.push(`${f} is ${v}, not a whole number; the report prints it as given.`);
      });
    };
    // the person's name: on the cover and every page
    const sub = d.subject;
    if (!sub || typeof sub !== 'object') errors.push(`subject is ${show(sub)}; it must hold at least the person's name.`);
    else if (typeof sub.name !== 'string' || !sub.name.trim()) errors.push(`subject.name is ${show(sub.name)}; it must be the person's name as text (it goes on the cover and every page).`);
    // the date: on the cover and every page header; a real calendar date, so 2025-13-45 is refused
    const rep = d.report;
    if (!rep || typeof rep !== 'object') errors.push(`report is ${show(rep)}; it must hold at least the report date.`);
    else {
      const m = typeof rep.date === 'string' && rep.date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      const dt = m && new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
      if (!m || dt.getUTCFullYear() !== +m[1] || dt.getUTCMonth() !== +m[2] - 1 || dt.getUTCDate() !== +m[3])
        errors.push(`report.date is ${show(rep.date)}; it must be a real date written YYYY-MM-DD, for example 2026-10-14.`);
    }
    scores(d.self, 'self');
    if (has(d.self_raw) && (typeof d.self_raw !== 'object' || Array.isArray(d.self_raw))) errors.push(`self_raw is ${show(d.self_raw)}; leave it out or give the raw scores by scale.`);
    else if (d.self_raw) Object.keys(d.self_raw).forEach(k => {
      const v = d.self_raw[k];
      if (v != null && (typeof v !== 'number' || !isFinite(v))) errors.push(`self_raw.${k} is ${show(v)}; a raw score must be a number.`);
    });
    // the raters' average: scores and counts
    const o = d.others;
    if (!o || typeof o !== 'object' || Array.isArray(o)) errors.push(`others is ${show(o)}; it must hold the raters' average scores and counts.`);
    else {
      scores(o.scores, 'others.scores');
      if (!wholeAtLeast(o.responded, 1)) errors.push(`others.responded is ${show(o.responded)}; it must be the number of raters who responded, at least 1.`);
      if (has(o.invited) && !wholeAtLeast(o.invited, 0)) errors.push(`others.invited is ${show(o.invited)}; leave it out or give the number of raters invited.`);
      else if (wholeAtLeast(o.responded, 1) && has(o.invited) && o.responded > o.invited) warnings.push(`others: ${o.responded} responded but only ${o.invited} invited.`);
    }
    // rater groups: optional, but each one given needs a name and counts, and scores once anyone in it responded
    if (d.groups === undefined || (Array.isArray(d.groups) && !d.groups.length)) warnings.push('groups is empty; the rater-group charts will show you and all others only.');
    else if (!Array.isArray(d.groups)) errors.push(`groups is ${show(d.groups)}; it must be a list of rater groups.`);
    else {
      d.groups.forEach((g, i) => {
        const where = `groups[${i}]`;
        if (!g || typeof g !== 'object' || Array.isArray(g)) { errors.push(`${where} is ${show(g)}; it must be a rater group with an id, a label and counts.`); return; }
        ['id', 'label'].forEach(k => { if (typeof g[k] !== 'string' || !g[k].trim()) errors.push(`${where}.${k} is ${show(g[k])}; every rater group needs an id and a label as text.`); });
        const named = `${where}${typeof g.label === 'string' && g.label.trim() ? ` (${g.label})` : ''}`;
        if (!wholeAtLeast(g.responded, 0)) errors.push(`${where}.responded is ${show(g.responded)}; it must be the number of raters in ${named} who responded (0 or more).`);
        else if (g.responded > 0) scores(g.scores, where + '.scores');
        if (has(g.invited) && !wholeAtLeast(g.invited, 0)) errors.push(`${where}.invited is ${show(g.invited)}; leave it out or give the number of raters invited.`);
        else if (wholeAtLeast(g.responded, 0) && has(g.invited) && g.responded > g.invited) warnings.push(`${named}: ${g.responded} responded but only ${g.invited} invited.`);
        if (has(g.raters) && !Array.isArray(g.raters)) errors.push(`${where}.raters is ${show(g.raters)}; leave it out or give a list of raters.`);
        else (g.raters || []).forEach((r, j) => {   // printed on the Rater Groups page
          if (!r || typeof r !== 'object' || typeof r.name !== 'string' || !r.name.trim()) errors.push(`${where}.raters[${j}].name is ${show(r && typeof r === 'object' ? r.name : r)}; every rater listed needs a name as text.`);
        });
      });
      const sum = d.groups.reduce((s, g) => s + ((g && typeof g.responded === 'number' && g.responded) || 0), 0);
      if (o && wholeAtLeast(o.responded, 1) && sum !== o.responded) warnings.push(`The groups add up to ${sum} raters, but others.responded says ${o.responded}.`);
    }
    return { errors, warnings };
  };
  // Throws when the data cannot make a report. The error carries the list (e.problems) for the page to show.
  T.assertData = d => {
    const c = T.checkData(d);
    if (!c.errors.length) return c;
    const e = new Error(`The report data has ${c.errors.length} problem${c.errors.length > 1 ? 's' : ''}:\n` + c.errors.map(t => '- ' + t).join('\n'));
    e.name = 'DataError'; e.problems = c.errors; e.warnings = c.warnings;
    throw e;
  };

  // One normalised view of a report data file, so charts never touch the raw shape.
  // Applies the anonymity rule: a group with fewer raters than minGroupSize is not
  // shown on its own unless it is listed in alwaysShowGroups.
  // opt.hideGroups: group ids the reader has switched off (web view).
  // A file that fails the data check above stops here, so no page can print a broken score.
  T.view = (data, opt) => {
    T.assertData(data);
    const st = data.settings || {}, hide = (opt && opt.hideGroups) || [];
    const min = st.minGroupSize || 1, keep = st.alwaysShowGroups || [];
    const groups = (data.groups || []).map(g => ({ ...g, shown: (g.responded >= min || keep.includes(g.id)) && !hide.includes(g.id) }));
    return {
      data,
      self: data.self,
      others: data.others.scores,
      responded: data.others.responded,
      invited: data.others.invited,
      groups,
      shownGroups: groups.filter(g => g.shown && g.responded > 0),
      gap: id => data.others.scores[id] - data.self[id]
    };
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = T;
})(typeof window !== 'undefined' ? window : globalThis);
