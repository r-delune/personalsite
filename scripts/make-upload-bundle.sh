#!/usr/bin/env bash
# Package the working tree, including uncommitted files. Requires Python 3.
set -euo pipefail
cd "$(dirname "$0")/.."
python3 - "${1:-../personalsite-upload.zip}" <<'PY'
import fnmatch
import json
import os
from pathlib import Path
import stat
import sys
import tempfile
import zipfile

root = Path.cwd()
output = Path(sys.argv[1]).resolve()
if output.is_relative_to(root):
    raise SystemExit('Output must be outside the source tree')
# Only these roots are uploadable. New root files require explicit review.
roots = {'src', 'scripts', 'tests', 'public', 'inputs'}
root_files = {'.gitignore', '.env.example', 'LICENSE', 'package.json', 'pnpm-lock.yaml',
              'astro.config.mjs', 'tsconfig.json', 'README.md', 'SPEC.md',
              'ROADMAP.md', 'DECISIONS.md', 'LAUNCH.md', 'EXPERIENCE-REVIEW.md'}
blocked_dirs = {'.git', '.github', 'node_modules', '.pnpm-store', 'dist', '.astro',
                '.wrangler', '.local-tracks', '.photo-pipeline', '.mix-ingest',
                '_to_delete', 'artifacts', 'review', 'coverage', '.cache',
                '__pycache__', '.pytest_cache', '.agents', '.codex', 'skills',
                'workflows', 'test-results', 'playwright-report'}
audio = {'.mp3', '.m4a', '.wav', '.flac', '.aiff', '.aac', '.aif', '.aifc',
         '.caf', '.ogg', '.oga', '.opus', '.wma', '.alac', '.mp4', '.webm', '.mov'}
patterns = ['codex-*', 'claude-*', 'agents.md', 'claude.md', 'skill.md',
            '*prompt*', 'spec-codex.md', 'spec.claude.md', 'review*.md',
            'visual-phase-report.md', 'prep-*.md', '.dev.vars*', '*.log',
            '*.zip', '*.pem', '*.key', '.ds_store']
mixes = json.loads((root / 'src/content/mixes.json').read_text())
tracklists = {m['tracklistFile'] for m in mixes if m.get('tracklistFile')}
for name in tracklists:
    p = Path(name)
    if p.is_absolute() or '..' in p.parts or not name.startswith('inputs/mixes/') or p.name != 'tracklist.txt':
        raise SystemExit(f'Unreviewed fixture input: {name}')

# Reviewed non-private visual mapping imported by the current source.
fixture_inputs = tracklists | {'inputs/signatures.json'}
cv_path = root / 'src/content/cv.json'
source_cv = json.loads(cv_path.read_text())
placeholder_contact = {
    'email': 'you@example.com',
    'linkedin': 'https://example.com/linkedin',
    'github': 'https://example.com/github',
    'consultancy': 'https://example.com/consultancy',
}
cv_pdf = 'public/cv/brian-dillon-cv.pdf'

def permitted(name):
    p = Path(name)
    if any(part.lower() in blocked_dirs for part in p.parts): return False
    if any(part.startswith('.env') and part != '.env.example' for part in p.parts): return False
    if any(fnmatch.fnmatch(part.lower(), pattern) for part in p.parts for pattern in patterns): return False
    if p.suffix.lower() in audio: return False
    if name == cv_pdf: return False
    if name.startswith('public/photos/'): return False
    if p.parts[0] == 'inputs': return name in fixture_inputs
    if len(p.parts) == 1: return name in root_files
    return p.parts[0] in roots

def upload_bytes(path):
    data = path.read_bytes()
    rel = path.relative_to(root).as_posix()
    if rel == 'src/content/cv.json':
        cv = json.loads(data)
        # pdf is optional in the content schema; omitting it hides its link.
        cv['contact'] = placeholder_contact
        return (json.dumps(cv, ensure_ascii=False, indent=2) + '\n').encode('utf8')
    if rel == 'src/layouts/Shell.astro':
        # This layout also contains personal profile links outside the CV block.
        original = source_cv['contact']['linkedin'].encode('utf8')
        return data.replace(original, placeholder_contact['linkedin'].encode('utf8'))
    if path.suffix.lower() == '.png':
        if data[:8] != b'\x89PNG\r\n\x1a\n':
            raise ValueError(f'Invalid PNG: {path}')
        out = bytearray(data[:8])
        pos = 8
        while pos < len(data):
            if pos + 12 > len(data):
                raise ValueError(f'Truncated PNG: {path}')
            size = int.from_bytes(data[pos:pos+4], 'big')
            end = pos + size + 12
            kind = data[pos+4:pos+8]
            if end > len(data):
                raise ValueError(f'Invalid PNG chunk size: {path}')
            if kind not in {b'eXIf', b'tEXt', b'zTXt', b'iTXt', b'tIME'}:
                out.extend(data[pos:end])
            pos = end
            if kind == b'IEND':
                if pos != len(data):
                    raise ValueError(f'Trailing PNG data: {path}')
                return bytes(out)
        raise ValueError(f'Missing PNG end: {path}')
    if path.suffix.lower() not in {'.jpg', '.jpeg'}:
        return data
    # Remove JPEG EXIF/XMP/IPTC/comments without decoding or recompressing pixels.
    # Retain colour profiles and scan data. Originals stay untouched.
    if data[:2] != b'\xff\xd8':
        raise ValueError(f'Invalid JPEG: {path}')
    out = bytearray(data[:2])
    pos = 2
    while pos < len(data):
        start = pos
        if data[pos] != 0xff:
            raise ValueError(f'Invalid JPEG marker: {path}')
        while pos < len(data) and data[pos] == 0xff:
            pos += 1
        if pos >= len(data):
            raise ValueError(f'Truncated JPEG: {path}')
        marker = data[pos]
        pos += 1
        if marker in {0xda, 0xd9}:  # Scan data or end: preserve the remainder.
            out.extend(data[start:])
            return bytes(out)
        if marker == 0x01 or 0xd0 <= marker <= 0xd7:
            out.extend(data[start:pos])
            continue
        if pos + 2 > len(data):
            raise ValueError(f'Truncated JPEG segment: {path}')
        size = int.from_bytes(data[pos:pos+2], 'big')
        end = pos + size
        if size < 2 or end > len(data):
            raise ValueError(f'Invalid JPEG segment size: {path}')
        if marker not in {0xe1, 0xed, 0xfe}:
            out.extend(data[start:end])
        pos = end
    raise ValueError(f'Missing JPEG scan: {path}')

files = []
for base, dirs, names in os.walk(root, followlinks=False):
    dirs[:] = sorted(d for d in dirs if d.lower() not in blocked_dirs and not (Path(base)/d).is_symlink())
    for name in sorted(names):
        p = Path(base)/name
        rel = p.relative_to(root).as_posix()
        if permitted(rel):
            if p.is_symlink() or not stat.S_ISREG(p.stat().st_mode):
                raise SystemExit(f'Refusing non-regular input: {rel}')
            files.append((p, rel))
missing = fixture_inputs - {rel for _, rel in files}
if missing: raise SystemExit(f'Missing required fixture tracklists: {sorted(missing)}')
# No changes to originals, and a failed archive check never replaces the output.
with tempfile.NamedTemporaryFile(dir=output.parent, suffix='.zip', delete=False) as temp:
    temp_path = Path(temp.name)
try:
    with zipfile.ZipFile(temp_path, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for p, rel in files:
            info = zipfile.ZipInfo.from_file(p, 'personalsite/' + rel)
            info.compress_type = zipfile.ZIP_DEFLATED
            archive.writestr(info, upload_bytes(p))
    with zipfile.ZipFile(temp_path) as archive:
        entries = archive.infolist()
        archived_cv = json.loads(archive.read('personalsite/src/content/cv.json'))
        if archived_cv['contact'] != placeholder_contact:
            raise SystemExit('Archived CV contact details were not sanitized')
        if 'personalsite/' + cv_pdf in archive.namelist():
            raise SystemExit('Private CV PDF must not be archived')
        for item in entries:
            rel = item.filename.removeprefix('personalsite/')
            if not permitted(rel) or '.git/' in item.filename or item.filename.startswith('/') or '..' in Path(item.filename).parts:
                raise SystemExit(f'Forbidden archive path: {item.filename}')
            print(f'{item.file_size:10d} {item.filename}')
        if archive.testzip(): raise SystemExit('Archive integrity check failed')
    os.replace(temp_path, output)
except BaseException:
    temp_path.unlink(missing_ok=True)
    raise
print(f'Archive checks PASS: {len(entries)} files; no git, private env, dependencies, agent/prompt docs, workflows or audio.')
print('CV checks PASS: placeholder contacts; PDF and download field omitted; source files unchanged.')
print(f'Bundle: {output} ({output.stat().st_size:,} bytes)')
print('20 largest files (uncompressed bytes):')
for item in sorted(entries, key=lambda i: i.file_size, reverse=True)[:20]:
    print(f'{item.file_size:10d} {item.filename}' + (' [OVER 1 MiB]' if item.file_size > 1024*1024 else ''))
PY
