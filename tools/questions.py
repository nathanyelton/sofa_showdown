#!/usr/bin/env python3
"""Encode or decode the built-in question packs.

The packs (questions.js, christmas-questions.js, described-badly.js, music-songs.js,
pictures.js) are stored base64-encoded,
so nobody browsing the repo sees the answers by accident. The game decodes them when it loads.

    python3 tools/questions.py decode    # write editable copies to questions-src/
    python3 tools/questions.py encode    # turn questions-src/ back into the game's packs
    python3 tools/questions.py status    # show whether questions-src/ matches the packs

questions-src/ is ignored by git, so the plain text never gets committed.
On Windows, use `py` or `python` instead of `python3`.
"""
import base64
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'questions-src'
PACKS = ['questions.js', 'christmas-questions.js', 'described-badly.js', 'music-songs.js', 'pictures.js']
BEGIN, END = '/*BEGIN-PACK*/`', '`/*END-PACK*/'

HEADER = """// Sofa Showdown built-in pack: {name}
// Base64-encoded so the answers aren't spoiled for anyone browsing the repo. Don't edit it here:
//   python3 tools/questions.py decode   ->  edit questions-src/{name}
//   python3 tools/questions.py encode   ->  writes this file again
(function (b64) {{
  const bytes = Uint8Array.from(atob(b64.replace(/\\s+/g, '')), c => c.charCodeAt(0));
  new Function(new TextDecoder().decode(bytes))();
}})("""


def encode(text: str, name: str) -> str:
    b64 = base64.b64encode(text.encode('utf-8')).decode('ascii')
    lines = '\n'.join(b64[i:i + 100] for i in range(0, len(b64), 100))
    return HEADER.format(name=name) + BEGIN + '\n' + lines + '\n' + END + ');\n'


def decode(packed: str, name: str) -> str:
    if BEGIN not in packed:
        sys.exit(f'{name} is not an encoded pack (was it already decoded by hand?)')
    b64 = packed.split(BEGIN, 1)[1].split(END, 1)[0]
    return base64.b64decode(''.join(b64.split())).decode('utf-8')


def write(path: Path, text: str):
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(text)


def js_ok(text: str, name: str) -> bool:
    """Syntax-check the plain pack with Node, if it is installed."""
    node = shutil.which('node')
    if not node:
        return True
    with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf-8') as f:
        f.write(text)
    try:
        r = subprocess.run([node, '--check', f.name], capture_output=True, text=True)
    finally:
        Path(f.name).unlink()
    if r.returncode:
        print(f'  ✗ {name} has a JavaScript error, so it was not encoded:\n{r.stderr}')
        return False
    return True


def main(argv):
    cmd = argv[1] if len(argv) > 1 else 'status'
    force = '--force' in argv
    if cmd == 'decode':
        SRC.mkdir(exist_ok=True)
        for name in PACKS:
            plain = decode((ROOT / name).read_text(encoding='utf-8'), name)
            out = SRC / name
            if out.exists() and out.read_text(encoding='utf-8') != plain and not force:
                print(f'  ! questions-src/{name} has changes that are not encoded yet; kept it. '
                      f'Run "encode" first, or "decode --force" to throw those changes away.')
                continue
            write(out, plain)
            print(f'  ✓ questions-src/{name}')
        print('Edit the files in questions-src/, then run: python3 tools/questions.py encode')
    elif cmd == 'encode':
        if not SRC.is_dir():
            sys.exit('No questions-src/ folder. Run: python3 tools/questions.py decode')
        bad = False
        for name in PACKS:
            src = SRC / name
            if not src.exists():
                print(f'  - questions-src/{name} not found, left {name} as it is')
                continue
            text = src.read_text(encoding='utf-8')
            if not js_ok(text, name):
                bad = True
                continue
            write(ROOT / name, encode(text, name))
            print(f'  ✓ {name}')
        if bad:
            sys.exit(1)
    elif cmd == 'status':
        for name in PACKS:
            src = SRC / name
            if not src.exists():
                print(f'  {name}: no editable copy (run decode to make one)')
            elif src.read_text(encoding='utf-8') == decode((ROOT / name).read_text(encoding='utf-8'), name):
                print(f'  {name}: up to date')
            else:
                print(f'  {name}: questions-src/ has changes that are not encoded yet')
    else:
        sys.exit(__doc__)


if __name__ == '__main__':
    main(sys.argv)
