#!/usr/bin/env python3
"""Check the picture rounds' list, and pick the picture for new entries.

Each entry in questions-src/pictures.js is [answer, group, picture]. The picture is a file name on
Wikimedia Commons (e.g. 'Tour Eiffel Wikimedia Commons.jpg'), which the game loads when the question comes up.
To add one, write the Wikipedia page's title instead (or leave it out if it's the same as the answer),
and this tool swaps in that page's main picture:

    python3 tools/questions.py decode        # if questions-src/ isn't there yet
    python3 tools/check_pictures.py --pin    # fill in pictures for new entries, then check them all
    python3 tools/check_pictures.py          # just check: every picture file must exist
    python3 tools/check_pictures.py --page "CN Tower"   # list the pictures on a page, to pick a better one
    python3 tools/questions.py encode        # then re-encode the pack

Also reports pictures that look like a map, logo or signature, and answers that appear twice in a set.
Needs internet. On Windows, use `py` instead of `python3`.
"""
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'questions-src' / 'pictures.js'
WIKI = 'https://en.wikipedia.org/w/api.php'
COMMONS = 'https://commons.wikimedia.org/w/api.php'
IMAGE = re.compile(r'\.(jpe?g|png|svg|gif|webp|tiff?)$', re.I)
SUSPECT = re.compile(r'(^|[ _(,-])(map|maps|locator|location|logo|signature|coat of arms|seal of|icon|diagram|range map|distribution)([ _),.-]|$)', re.I)

STR = r"'((?:[^'\\]|\\.)*)'"
ENTRY = re.compile(r"\[\s*" + STR + r"\s*,\s*" + STR + r"(?:\s*,\s*" + STR + r")?\s*\]")
SET = re.compile(r"^\s*(\w+):\s*\[", re.M)


def unescape(s):
    return re.sub(r"\\(.)", r"\1", s)


def quote(s):
    return "'" + s.replace('\\', '\\\\').replace("'", "\\'") + "'"


def api(url, **params):
    params.update(format='json', formatversion='2')
    req = urllib.request.Request(url + '?' + urllib.parse.urlencode(params), headers={'User-Agent': 'SofaShowdownPictureCheck/1.0'})
    for wait in (2, 5, 10, 20, 40):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                time.sleep(0.5)   # be gentle: Wikipedia limits how fast you can ask
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise
            time.sleep(wait)
    sys.exit('Wikipedia keeps saying "too many requests": try again in a few minutes')


def entries(text):
    """Every entry with its set and position in the text: (set, answer, group, picture, start, end)."""
    starts = [(m.group(1), m.end()) for m in SET.finditer(text)]
    out = []
    for i, (name, start) in enumerate(starts):
        end = starts[i + 1][1] if i + 1 < len(starts) else len(text)
        for m in ENTRY.finditer(text, start, end):
            line_start = text.rfind('\n', 0, m.start()) + 1
            if text[line_start:m.start()].lstrip().startswith('//'):
                continue
            a, g, p = (unescape(x) if x else x for x in m.groups())
            out.append((name, a, g, p or a, m.start(), m.end()))
    return out


def page_images(titles):
    """{Wikipedia title: Commons file name or None} for up to 50 titles."""
    data = api(WIKI, action='query', redirects='1', prop='pageimages', piprop='name', titles='|'.join(titles))['query']
    follow = {x['from']: x['to'] for key in ('normalized', 'redirects') for x in data.get(key, [])}
    pages = {p['title']: p for p in data.get('pages', [])}
    out = {}
    for t in titles:
        final = t
        for _ in range(3):
            final = follow.get(final, final)
        out[t] = pages.get(final, {}).get('pageimage')
    return out


def files_exist(files):
    """{file name: True if it's on Commons} for up to 50 files."""
    data = api(COMMONS, action='query', prop='imageinfo', titles='|'.join('File:' + f for f in files))['query']
    follow = {x['from']: x['to'] for x in data.get('normalized', [])}
    pages = {p['title']: p for p in data.get('pages', [])}
    return {f: bool(pages.get(follow.get('File:' + f, 'File:' + f), {}).get('imageinfo')) for f in files}


def list_page(title):
    data = api(WIKI, action='query', redirects='1', prop='images', imlimit='200', titles=title)['query']
    for p in data.get('pages', []):
        for im in p.get('images', []):
            print(im['title'][5:])


def main():
    if '--page' in sys.argv:
        return list_page(sys.argv[sys.argv.index('--page') + 1])
    if not SRC.exists():
        sys.exit('questions-src/pictures.js is missing: run  python3 tools/questions.py decode  first')
    text = SRC.read_text(encoding='utf-8')
    items = entries(text)

    todo = sorted({p for *_, p, _, _ in items if not IMAGE.search(p)})
    if todo and '--pin' in sys.argv:
        found = {}
        for i in range(0, len(todo), 50):
            found.update(page_images(todo[i:i + 50]))
        for name, a, g, p, s, e in reversed(items):   # from the end, so earlier positions stay right
            if p in found and found[p]:
                text = text[:s] + f'[{quote(a)}, {quote(g)}, {quote(found[p].replace("_", " "))}]' + text[e:]
        SRC.write_text(text, encoding='utf-8')
        items = entries(text)
        print(f'Picked pictures for {sum(1 for f in found.values() if f)} of {len(todo)} new entries')

    problems = 0
    files = sorted({p for *_, p, _, _ in items if IMAGE.search(p)})
    ok = {}
    for i in range(0, len(files), 50):
        ok.update(files_exist(files[i:i + 50]))
    seen = {}
    for name, a, g, p, _, _ in items:
        if a.lower() in seen.setdefault(name, set()):
            print(f'  {name}: "{a}" is in the list twice'); problems += 1
        seen[name].add(a.lower())
        if not IMAGE.search(p):
            print(f'  {name}: "{a}" has no picture yet (run with --pin, or Wikipedia page "{p}" has none)'); problems += 1
        elif not ok.get(p):
            print(f'  {name}: "{a}": there is no file "{p}" on Wikimedia Commons'); problems += 1
        elif name != 'flags' and SUSPECT.search(p):
            print(f'  {name}: "{a}" picture may be a map or logo: {p}'); problems += 1
    for name in seen:
        print(f'{name}: {sum(1 for x in items if x[0] == name)} pictures')
    print('All good!' if not problems else f'{problems} to look at')
    sys.exit(1 if problems else 0)


if __name__ == '__main__':
    main()
