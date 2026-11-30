import {mkdtemp,mkdir,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
export async function fixture() {
  const root = await mkdtemp(join(tmpdir(), "mix-pipeline-test-"));
  await mkdir(join(root, "src/content"), { recursive: true });
  await mkdir(join(root, "src/fixtures"), { recursive: true });
  await writeFile(
    join(root, "src/content/mixes.json"),
    JSON.stringify([
      {
        id: "mix:test",
        slug: "test",
        title: "Test",
        cover: "/absent.svg",
        duration: 10,
        mood: "dusk",
      },
    ]),
  );
  return root;
}
