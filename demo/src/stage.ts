import type { Player } from '@sweetamp/core';
import { applyLayout, type LayoutId } from '@sweetamp/ui';
import { narrow } from './film';

/*
 * The buttons over the player. They act on the current one, since some pages
 * replace it; all but the layout press the player's own buttons and show
 * whatever state those are in.
 */
export const all = (selector: string) => [...document.querySelectorAll<HTMLButtonElement>(selector)];
export const press = (group: HTMLButtonElement[], chosen?: HTMLButtonElement) =>
  group.forEach((button) => button.setAttribute('aria-pressed', String(button === chosen)));

const stage = document.querySelector<HTMLElement>('.stage')!;
const layouts = all('[data-layout]');
const toggles = all('[data-press]');

let player: Player;
let root: HTMLElement;
let two = true;
let layout = narrow ? 'pip' : 'side-by-side';
let observer: MutationObserver | undefined;

function setLayout(): void {
  if (two) applyLayout(root, layout as LayoutId);
  stage.dataset.shape = two && layout === 'side-by-side' ? 'wide' : 'one';
  press(layouts, layouts.find((button) => button.dataset.layout === layout));
}

const own = (id: string) => root.querySelector<HTMLButtonElement>(`[data-control="${id}"]`);
const isOn = (id: string) => own(id)?.getAttribute('aria-pressed') === 'true';
const start = async () => {
  if (player.state === 'idle') await player.play().catch(() => {});
};

export function connect(nextPlayer: Player, nextRoot: HTMLElement, streams: number): void {
  player = nextPlayer;
  root = nextRoot;
  two = streams > 1;
  for (const button of layouts) button.disabled = !two;
  // The controls set their own layout when the manifest arrives; this comes after.
  player.on('manifest:resolve:ok', setLayout);
  setLayout();

  observer?.disconnect();
  observer = new MutationObserver(() => {
    for (const button of toggles) button.setAttribute('aria-pressed', String(isOn(button.dataset.press!)));
  });
  observer.observe(root, { subtree: true, childList: true, attributeFilter: ['aria-pressed'] });
}

for (const button of layouts) {
  button.addEventListener('click', () => {
    layout = button.dataset.layout!;
    setLayout();
    void start();
  });
}

for (const button of toggles) {
  const id = button.dataset.press!;
  button.addEventListener('click', () => {
    const next = !isOn(id);
    void start().then(() => { if (isOn(id) !== next) own(id)?.click(); });
  });
}

document.querySelector('[data-keys]')?.addEventListener('click', () => {
  root.dispatchEvent(new KeyboardEvent('keydown', { key: '?', bubbles: true }));
});
