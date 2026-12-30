import { create, type Manifest } from '@sweetamp/core';
import { attachControls } from '@sweetamp/ui';
import '@sweetamp/plugin-captions';
import '@sweetamp/plugin-chapters';
import '@sweetamp/plugin-pip';
import '@sweetamp/plugin-audio-tracks';
import '@sweetamp/plugin-media-session';
import '@sweetamp/plugin-quality';
import '@sweetamp/plugin-transcript';
import '@sweetamp/plugin-thumbnails';
import '@sweetamp/plugin-cast';
import '@sweetamp/plugin-h5p';
import '@sweetamp/plugin-sign-language';

/** Shows each file as served, so the page and the example cannot drift apart. */
async function show(file: string, into: string): Promise<Manifest> {
  const manifest = await (await fetch(file)).json() as Manifest;
  document.getElementById(into)!.textContent = JSON.stringify(manifest, null, 2);
  return manifest;
}

void show('live.json', 'live-json');
void show('example.json', 'example-json').then((example) => {
  const player = create('#player', { manifest: example });
  attachControls(player, { label: example.title ?? 'Example player' });
});
