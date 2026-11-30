# Provides studio roam aliases tooling.
"""Read-only song/render aliases; never imports the Roam application."""
import json, sqlite3, sys
from pathlib import Path
path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path.home() / '.roam-studio/samples.db'
connection = sqlite3.connect(path.as_uri() + '?mode=ro&immutable=1', uri=True)
connection.row_factory = sqlite3.Row
songs = {row['id']: dict(row, aliases=[], renderIds=[]) for row in connection.execute('select id,name from songs')}
for row in connection.execute('select sr.song_id,r.id,r.filename from song_renders sr join renders r on r.id=sr.render_id where coalesce(sr.is_rejected,0)=0'):
    if row['song_id'] in songs:
        songs[row['song_id']]['aliases'].append(row['filename'])
        songs[row['song_id']]['renderIds'].append(row['id'])
print(json.dumps(list(songs.values())))
