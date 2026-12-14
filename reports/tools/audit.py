"""Checks a built report's wording against its 2025 sample, both ways, for any product in reports/.

    python3 reports/tools/audit.py <id> [built.pdf]
      built.pdf  default: reports/out/<id>-<audit.json sample_data>.pdf

1. Sample -> built report: every block of the sample's own text (reference/text-layer.json) and every text in
   its pictures (reference/cards.json, proofread) is in the built report, except audit.json "skip".
2. Built report -> sample: once all of that is taken out, what is left of the built report is only names, numbers,
   page furniture and the labels listed in audit.json "labels". Anything else is printed and fails the check.

Text is compared as lower-case letters and digits only, so line breaks, hyphenation, quote styles and spacing do
not count; words do. Needs pypdf.
"""
import json, os, re, sys
from pypdf import PdfReader

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
pid = sys.argv[1]
D = os.path.join(ROOT, pid)
audit = json.load(open(os.path.join(D, 'audit.json'), encoding='utf-8'))
pdf = next((a for a in sys.argv[2:] if a.endswith('.pdf')), os.path.join(ROOT, 'out', f"{pid}-{audit['sample_data']}.pdf"))
key = lambda t: re.sub(r'[^a-z0-9]', '', t.lower())
built = key(' '.join(p.extract_text() or '' for p in PdfReader(pdf).pages))
lib = json.load(open(os.path.join(D, 'text.json'), encoding='utf-8'))
# a product with no sample report (Big Five, Coaching Aid, CDC) has no text layer: its reference/cards.json then
# holds the text LPL's code prints for the sample data
layer_f = os.path.join(D, 'reference', 'text-layer.json')
layer = json.load(open(layer_f, encoding='utf-8')) if os.path.exists(layer_f) else {'pages': []}
cards_f = os.path.join(D, 'reference', 'cards.json')
cards = json.load(open(cards_f, encoding='utf-8'))['cards'] if os.path.exists(cards_f) else []
skip = set(audit.get('skip', {}).get('texts', []))
skip_pages = set(audit.get('skip', {}).get('pages', []))   # pages whose text is all chart furniture

sample = []
for page in layer['pages']:
    if page['page'] in skip_pages:
        continue
    for b in page['blocks']:
        t = b['text'].strip()
        if not t or t in skip or t == 'Page' or t.isdigit() or t.startswith('©'):
            continue
        sample.append((page['page'], t))
sample += [(c.get('page'), c['text']) for c in cards if c['text'] not in skip]

missing = [(p, t) for p, t in sample if key(t) not in built]
print(f'{pid} ({os.path.basename(pdf)})')
print(f'1. sample -> built: {len(sample)} texts checked, {len(missing)} missing')
for p, t in missing:
    print(f'   MISSING (page {p}): {t[:120]}')

rest = built
for t in sorted({key(t) for _, t in sample}, key=len, reverse=True):
    rest = rest.replace(t, ' ')
names = []
for d in os.listdir(os.path.join(D, 'data')):
    if d.endswith('.json'):
        x = json.load(open(os.path.join(D, 'data', d), encoding='utf-8'))
        names += [x.get('subject', {}).get('name', '')] + [m.get('name', '') for m in x.get('members', [])]
labels = audit.get('labels', {}).get('texts', []) + names + lib['footer']['copyright'].split('{year}') + ['page']
labels += ['Text needed', 'Cover needed: the cover generator has no cover for this report yet']
# labels first (some hold digits: "3RS Report"), then the numbers, then the labels again
lab = sorted({key(x) for x in labels if x}, key=len, reverse=True)
for t in lab:
    rest = rest.replace(t, ' ')
rest = re.sub(r'\d+', ' ', rest)
# ordinal endings set as superscripts (Big Five table: 28<sup>th</sup>) come out of the PDF on their own, often run
# together ('ththth'); a piece made only of them is the numbers' furniture
rest = re.sub(r'(?<![a-z])(?:st|nd|rd|th)+(?![a-z])', ' ', rest)
for t in lab:
    rest = rest.replace(t, ' ')
pieces = sorted({p for p in rest.split(' ') if p})
print(f'2. built -> sample: {len(pieces)} piece(s) of the built report are neither sample text nor a known label' + (':' if pieces else ''))
for p in pieces:
    print('   NOT IN SAMPLE: ' + p[:200])
sys.exit(1 if missing or pieces else 0)
