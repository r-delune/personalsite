# Provides studio projects tooling.
"""Associate worksheet tunes with existing Ableton sets; never modifies sets."""
import argparse, gzip, hashlib, json, os, re, sqlite3, sys
from pathlib import Path
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
def locators(path):
    try:
        with open(path, 'rb') as handle: compressed = handle.read(2) == b'\x1f\x8b'
        with (gzip.open(path, 'rb') if compressed else open(path, 'rb')) as handle:
            xml = ET.parse(handle).getroot()
        return [{'name': element.find('Name').get('Value', ''), 'beats': float(element.find('Time').get('Value'))}
                for element in xml.findall('.//Locators/Locators/Locator') if element.find('Name') is not None and element.find('Time') is not None]
    except Exception: return None
parser = argparse.ArgumentParser()
parser.add_argument('--library', type=Path, default=Path.cwd() / '.local-tracks/studio/library.json')
parser.add_argument('--database', type=Path, default=Path.home() / '.roam-studio/samples.db')
parser.add_argument('--projects-root', type=Path, default=Path.home() / 'Desktop/ROAM3/PROJECTS2026')
parser.add_argument('--only')
parser.add_argument('--locators', type=Path)
parser.add_argument('--inspect', type=Path)
args = parser.parse_args()
if args.inspect:
    try:
        data = args.inspect.read_bytes()
        xml = ET.fromstring(gzip.decompress(data) if data[:2] == b'\x1f\x8b' else data)
        tempo = xml.find('.//MasterTrack/DeviceChain/Mixer/Tempo/Manual')
        if tempo is None:
            tempo = xml.find('.//MainTrack/DeviceChain/Mixer/Tempo/Manual')
        bpm = float(tempo.get('Value')) if tempo is not None else None
        errors = []
        target = xml.find('.//MasterTrack/DeviceChain/Mixer/Tempo/AutomationTarget')
        if target is None:
            target = xml.find('.//MainTrack/DeviceChain/Mixer/Tempo/AutomationTarget')
        events = []
        if target is not None:
            for envelope in xml.findall('.//AutomationEnvelope'):
                parameter = envelope.find('EnvelopeTarget/PointeeId')
                if parameter is not None and parameter.get('Value') == target.get('Id'):
                    for event in envelope.findall('.//FloatEvent'):
                        beat, value = float(event.get('Time')), float(event.get('Value'))
                        curves = {key: float(event.get(key)) for key in ('CurveControl1X', 'CurveControl1Y', 'CurveControl2X', 'CurveControl2Y') if event.get(key) is not None}
                        events.append({'beat': beat, 'bpm': value, **({'curve': curves} if curves else {})})
        loop = xml.find('.//Transport/Loop')
        def loop_value(name):
            element = loop.find(name) if loop is not None else xml.find('.//Transport/' + name)
            return float(element.get('Value')) if element is not None else None
        start, length = loop_value('LoopStart'), loop_value('LoopLength')
        loop_end = start + length if start is not None and length is not None else None
        print(json.dumps({'inspectionVersion': 2, 'locators': locators(args.inspect) or [], 'bpm': bpm, 'tempoMap': sorted(events, key=lambda e: e['beat']), 'loop': {'start': start, 'end': loop_end}, 'errors': errors}))
    except Exception as error:
        print(json.dumps({'locators': [], 'bpm': None, 'errors': [str(error)]}))
    sys.exit(0)
if args.locators:
    print(json.dumps(locators(args.locators)))
    sys.exit(0)
library = json.loads(args.library.read_text())
connection = sqlite3.connect(args.database.as_uri() + '?mode=ro&immutable=1', uri=True)
linked = {}
for sid, path, primary in connection.execute('select song_id,project_path,is_primary from song_projects where coalesce(is_rejected,0)=0'):
    if path.lower().endswith('.als'):
        linked.setdefault(sid, []).append((path, primary))
current_root = args.projects_root
current = [p for p in current_root.rglob('*.als') if not any(x.lower()=='backup' for x in p.parts) and not p.is_symlink()]
# Include current siblings of rename-safe/library and Roam links on other volumes.
for track in library['tracks']:
    for known_path in [track.get('project', {}).get('path') if track.get('project') else None, *[p for p, _ in linked.get(track.get('roamSongId'), [])]]:
        if known_path and Path(known_path).parent.exists():
            current.extend(p for p in Path(known_path).parent.glob('*.als') if not any(x.lower()=='backup' for x in p.parts) and not p.is_symlink())
current = list(dict.fromkeys(current))
extra = []
hashes = {}
def fingerprint(path):
    if path not in hashes: hashes[path] = hashlib.sha256(Path(path).read_bytes()).hexdigest()
    return hashes[path]
# Inodes follow actual project renames in the current working collection.
for path in current:
    info = path.stat()
    extra.append((path, f'{info.st_dev}:{info.st_ino}'))
def norm(value): return re.sub('[^a-z0-9]', '', value.lower())
def base(value):
    value = re.sub(r'\([^)]*\)|\[[^]]*\]', '', value)
    value = re.split(r'[_\s-]+(?:dn|cm\d|safe|mycm|recovered)', value, flags=re.I)[0]
    return norm(value)
result = []
for track in library['tracks']:
    if args.only and track['id'] not in args.only.split(','): continue
    old = track.get('project') or {}
    identities = [(Path(v['relativePath']).stem, v.get('selected', False)) for v in track.get('versions', [])]
    identities += [(track['title'], False)] + [(name, False) for name in track.get('aliases', [])]
    known = {path: primary for path, primary in linked.get(track.get('roamSongId'), [])}
    candidates = {str(path): inode for path, inode in extra}
    if old.get('path') and os.path.isfile(old['path']) and not any(x.lower()=='backup' for x in Path(old['path']).parts):
        info = os.stat(old['path'])
        candidates[old['path']] = f'{info.st_dev}:{info.st_ino}'
    for path in known:
        if os.path.isfile(path) and not any(x.lower()=='backup' for x in Path(path).parts):
            info = os.stat(path); candidates[path] = f'{info.st_dev}:{info.st_ino}'
    # A chosen project may belong to the new working collection, independently of Roam's old links.
    ranked = []
    for path, inode in candidates.items():
        stem = Path(path).stem
        score = 0; reason = ''
        if old.get('identity') == inode: score, reason = 2000, 'Tracked project identity (rename-safe)'
        for name, selected in identities:
            if norm(stem) == norm(name) and len(norm(name)) >= 3:
                proposed = 1000 + (40 if selected else 0)
                if proposed > score: score, reason = proposed, 'Exact export/title stem'
            elif base(stem) == base(name) and len(base(name)) >= 3:
                proposed = 500 + (20 if selected else 0)
                if proposed > score: score, reason = proposed, 'Version-family stem'
        if path in known and score < 300: score, reason = 300 + (20 if known[path] else 0), 'Roam song/project link'
        if not score: continue
        if str(current_root) in path: score += 100
        if '/ARCHIVEUNUSED/' in path or '/SKIP FOR NOW/' in path: score -= 20
        info = os.stat(path)
        ranked.append((score, info.st_mtime_ns, path, inode, reason))
    ranked.sort(reverse=True)
    if not ranked:
        result.append({'id': track['id'], 'project': None, 'candidates': []}); continue
    association = ranked[0]
    anchor = Path(association[2])
    # Confidence selects a family; modification time selects its revision.
    ranked = [item for item in ranked if Path(item[2]).parent == anchor.parent or base(Path(item[2]).stem) == base(anchor.stem)]
    ranked.sort(key=lambda item: (item[1], item[0], item[2]), reverse=True)
    # Every other set in the chosen project folder is a candidate too (a render may name it),
    # but it never outranks the family as the default choice.
    siblings = []
    for sibling in anchor.parent.glob('*.als'):
        if any(item[2] == str(sibling) for item in ranked): continue
        sinfo = os.stat(sibling)
        siblings.append((association[0] - 1, sinfo.st_mtime_ns, str(sibling), f'{sinfo.st_dev}:{sinfo.st_ino}', 'Set in the same project folder'))
    ranked += sorted(siblings, key=lambda item: (item[1], item[2]), reverse=True)
    score, _, path, inode, reason = ranked[0]
    reason += '; newest saved set in project family'
    info = os.stat(path)
    unchanged = old.get('identity') == inode and old.get('bytes') == info.st_size and abs(old.get('mtimeMs', 0) - info.st_mtime_ns / 1000000) < .01
    selected_sha = old['sha256'] if unchanged and old.get('sha256') else fingerprint(path)
    # Freshness is separate from association confidence. A pinned identity must
    # not conceal a newer branch or recovery file, and dates are not proof.
    related = {item[2]: item[4] for item in ranked}
    for sibling in Path(path).parent.glob('*.als'):
        related.setdefault(str(sibling), 'Another set in the same project folder')
    for backup in (Path(path).parent / 'Backup').glob('*.als'):
        related.setdefault(str(backup), 'Recovery/backup in the selected project folder')
    newer, nearby, identical = [], [], []
    for candidate, relationship in related.items():
        if candidate == path or not os.path.isfile(candidate): continue
        modified = os.stat(candidate).st_mtime_ns
        if modified > info.st_mtime_ns + 1000000000:
            entry = {'path': candidate, 'modifiedAt': datetime.fromtimestamp(modified / 1e9, timezone.utc).isoformat(),
                     'isBackup': 'Backup' in Path(candidate).parts, 'reason': relationship}
            stem = Path(candidate).stem
            is_related = candidate in {item[2] for item in ranked} or any(base(stem) == base(name) and len(base(name)) >= 3 for name, _ in identities) or norm(stem).startswith(norm(Path(path).stem))
            if not is_related:
                nearby.append(entry)
            elif fingerprint(candidate) == selected_sha:
                identical.append(entry)
            else:
                entry['sha256'] = fingerprint(candidate)
                newer.append(entry)
    newer.sort(key=lambda item: item['modifiedAt'], reverse=True)
    result.append({'id': track['id'], 'project': {
        'path': path, 'name': old.get('name') if old.get('customName') else Path(path).stem, 'customName': old.get('customName', False), 'identity': inode,
        'sha256': selected_sha,
        'bytes': info.st_size, 'mtimeMs': info.st_mtime_ns / 1000000,
        'reason': reason, 'confidence': 'exact' if score >= 1000 else 'likely' if score >= 500 else 'Roam link — review',
        'locators': old.get('locators') if unchanged else locators(path), 'review': len(ranked) > 1 and ranked[1][0] >= score - 30,
        'freshness': {'checkedAt': datetime.now(timezone.utc).isoformat(), 'selectedModifiedAt': datetime.fromtimestamp(info.st_mtime_ns / 1e9, timezone.utc).isoformat(),
                      'scope': f'{current_root}; existing accessible Roam song/project links; sibling sets and selected-folder backups',
                      'status': 'newer-candidates' if newer else 'no-newer-found', 'newerCandidates': newer, 'otherNewerFilesNearby': nearby, 'newerDatedIdenticalCopies': identical,
                      'limitation': 'Dates and filenames cannot prove the final musical revision. Unmounted drives, cloud copies, unlinked locations and unsaved Live changes are not covered.'},
        'aliases': list(dict.fromkeys(old.get('aliases', []) + ([Path(old['path']).stem] if old.get('path') else []) + [Path(path).stem])),
    }, 'candidates': [{'path': item[2], 'modifiedAt': datetime.fromtimestamp(item[1]/1e9, timezone.utc).isoformat(), 'mtimeMs': item[1]/1e6, 'reason': item[4], 'score': item[0]} for item in ranked]})
print(json.dumps(result))
