// Provides photo pipeline tooling.
import { spawnSync } from 'node:child_process';
import { homedir } from 'node:os';
import { join } from 'node:path';

// Respect explicit virtualenv selection; use the bundled runtime when the host's
// Pillow binary is unavailable (including mixed Intel/Apple Silicon installs).
const args = process.argv.slice(2);
const needsPillow = ['import', 'test'].includes(args[0]);
const candidates = process.env.PHOTO_PYTHON ? [process.env.PHOTO_PYTHON] : [
  'python3', join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3'),
];
const python = candidates.find(command => spawnSync(command, ['-c', needsPillow ? 'from PIL import Image' : 'import sys'], {stdio:'ignore'}).status === 0);
if (!python) {
  console.error('No compatible Python runtime found. Install scripts/photo-pipeline/requirements.txt and set PHOTO_PYTHON to that Python executable.');
  process.exit(1);
}
const command = args[0] === 'test'
  ? ['-m', 'unittest', 'discover', '-s', 'scripts/photo-pipeline', '-p', 'test_*.py']
  : ['scripts/photo-pipeline/pipeline.py', ...args];
const result = spawnSync(python, command, {stdio:'inherit'});
process.exit(result.status ?? 1);
