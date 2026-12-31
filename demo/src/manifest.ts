import { applyLayout, create, type Manifest } from 'sweetamp';
import './copy';

/** Shows each file as served, so the page and the example cannot drift apart. */
async function show(file: string, into: string): Promise<Manifest> {
  const manifest = await (await fetch(file)).json() as Manifest;
  document.getElementById(into)!.textContent = JSON.stringify(manifest, null, 2);
  return manifest;
}

void show('live.json', 'live-json');
void show('example.json', 'example-json').then((example) => {
  const root = document.querySelector<HTMLElement>('#player')!;
  const player = create(root, { manifest: example, lang: 'en', controls: { label: example.title ?? 'Example player' } });
  // In half a page, side by side would be two stamps.
  player.on('manifest:resolve:ok', () => applyLayout(root, 'pip'));
});
