/**
 * How the streams are laid out. Purely visual, so it lives in the UI: CSS does
 * the work from the `data-role` the player puts on each stream box.
 */
import type { Translate } from '@sweetamp/core';

export type LayoutId = 'side-by-side' | 'presenter' | 'presentation' | 'pip';

export interface LayoutDef {
  id: LayoutId;
  label: string;
}

const LAYOUTS: readonly LayoutId[] = ['side-by-side', 'pip', 'presenter', 'presentation'];

/** Every layout arranges two streams: with one there is nothing to choose. */
const MIN_STREAMS = 2;

export function layoutsFor(streamCount: number, t: Translate): LayoutDef[] {
  if (streamCount < MIN_STREAMS) return [];
  return LAYOUTS.map((id) => ({ id, label: t(`ui.layout.${id}`) }));
}

export function applyLayout(root: HTMLElement, layout: LayoutId): void {
  clearLayout(root);
  root.classList.add(`sa--layout-${layout}`);
}

export function clearLayout(root: HTMLElement): void {
  root.classList.remove(...LAYOUTS.map((id) => `sa--layout-${id}`));
}

/** Read from the page, as `applyLayout` can be called without the menu knowing. */
export function currentLayout(root: HTMLElement): LayoutId {
  return LAYOUTS.find((id) => root.classList.contains(`sa--layout-${id}`)) ?? 'side-by-side';
}
