/**
 * The drawing rules of the player's icons, shared so a plugin's icon matches
 * the bar's without copying numbers. Filled shapes with rounded corners and
 * details in a thick round stroke: over video, with light and changing
 * frames, a filled icon reads where a thin outline gets lost. Toggles show
 * their state by form, not colour: `solid` when on, `outline` when off.
 *
 * No masks: they need ids, and several players on a page would repeat them.
 * A shape with holes is drawn already rounded and cut with `cut`.
 */
const BOX = 'M5.5 5h13A3.5 3.5 0 0 1 22 8.5v7a3.5 3.5 0 0 1-3.5 3.5h-13A3.5 3.5 0 0 1 2 15.5v-7A3.5 3.5 0 0 1 5.5 5z';
const AD = 'M5 15.7 7.9 8.3H9.9L12.8 15.7H10.8L10.3 14.3H7.5L7 15.7ZM8.05 12.7H9.75L8.9 10.2Z'
  + 'M13.9 8.3H16A3.7 3.7 0 0 1 16 15.7H13.9ZM15.7 10V14H16A2 2 0 0 0 16 10Z';

export const icon = {
  /** The `<svg>`, hidden from screen readers: the button's label names it. */
  svg: (...parts: string[]): string =>
    `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${parts.join('')}</svg>`,
  /** An area; a stroke in the same colour rounds its corners. */
  solid: (d: string): string =>
    `<path d="${d}" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>`,
  /** A detail drawn as a line. */
  line: (d: string): string =>
    `<path d="${d}" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>`,
  /** The same shape as `solid`, for a toggle that is off. */
  outline: (d: string): string =>
    `<path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
  /** A pre-rounded shape with holes, cut with `evenodd`. */
  cut: (d: string): string => `<path d="${d}" fill="currentColor" fill-rule="evenodd"/>`,
  /** Audio description, which two plugins offer: a voice of the media's, or a text read out. */
  described: (on: boolean): string =>
    (on ? icon.svg(icon.cut(BOX + AD)) : icon.svg(icon.outline(BOX), icon.cut(AD))),
} as const;
