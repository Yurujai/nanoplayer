import type { BarControlDecl, Translate } from '@sweetamp/core';
import { createButton } from './dom.js';
import type { SettingsMenu } from './settings-menu.js';

const text = (v: string | (() => string)) => (typeof v === 'function' ? v() : v);

/**
 * The buttons plugins add to the bar, and the overflow into the settings menu.
 *
 * The bar is scarce: on a phone four or five controls fit, and three plugins
 * with a button each would make it unusable. What does not fit **does not
 * disappear**: it goes to a "More options" panel, still reachable by keyboard
 * and screen reader.
 */
export class PluginControls {
  /** Where the buttons go: between the spacer and the settings gear. */
  readonly element: HTMLElement;
  readonly #controls: BarControlDecl[] = [];
  readonly #buttons = new Map<string, { element: HTMLButtonElement; icon: string }>();
  #removeOverflow: (() => void) | null = null;
  /** What the overflow panel shows: redrawn only when that changes. */
  #overflowShown = '';

  constructor(
    private readonly doc: Document,
    /** A getter: the menu is created after this, to sit to its right in the row. */
    private readonly menu: () => SettingsMenu,
    private readonly t: Translate,
    /** Room other controls may still take, as the volume slider opening on hover. */
    private readonly reserve: () => number = () => 0,
    private readonly say: (message: string) => void = () => {},
  ) {
    this.element = doc.createElement('span');
    this.element.className = 'sa__plugins';
  }

  add(control: BarControlDecl): () => void {
    this.#controls.push(control);
    this.render();
    return () => {
      const i = this.#controls.indexOf(control);
      if (i >= 0) this.#controls.splice(i, 1);
      this.#buttons.get(control.id)?.element.remove();
      this.#buttons.delete(control.id);
      this.render();
    };
  }

  render(): void {
    const available = this.#controls
      .filter((c) => c.available?.() ?? true)
      .sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100));
    const fit = this.#howManyFit();

    // The same button is updated, never replaced: a screen reader does not speak
    // the new state of a button that is gone, and the keyboard lost its place
    // (tests: "keeps the button", "keeps focus").
    const shown = available.slice(0, fit).map((c) => this.#button(c));
    const focused = this.doc.activeElement;
    if (shown.length !== this.element.children.length || shown.some((b, i) => b !== this.element.children[i])) {
      this.element.replaceChildren(...shown);
      if (focused instanceof HTMLElement && shown.includes(focused as HTMLButtonElement)) focused.focus();
    }

    const overflow = available.slice(fit);
    const showing = JSON.stringify(overflow.map((c) => [c.id, text(c.label), c.pressed?.()]));
    if (showing === this.#overflowShown) return;
    this.#overflowShown = showing;
    if (overflow.length === 0) {
      this.#removeOverflow?.();
      this.#removeOverflow = null;
      return;
    }
    // Put in the place of the previous one, not after removing it: that threw
    // whoever had it open back to the first menu.
    this.#removeOverflow = this.menu().addPanel({
      id: '__overflow',
      label: this.t('ui.more'),
      priority: 900,
      actions: true,
      options: overflow.map((c) => ({
        value: c.id, label: text(c.label), ...(c.pressed ? { pressed: c.pressed } : {}),
      })),
      getValue: () => '',
      onSelect: (id) => {
        const control = this.#controls.find((c) => c.id === id);
        if (control) this.#activate(control);
      },
    });
  }

  #button(c: BarControlDecl): HTMLButtonElement {
    const icon = text(c.icon);
    let known = this.#buttons.get(c.id);
    if (!known) {
      const element = createButton(this.doc, text(c.label), icon);
      element.dataset['control'] = c.id;
      element.addEventListener('click', () => this.#activate(c, element));
      known = { element, icon };
      this.#buttons.set(c.id, known);
    }
    if (known.icon !== icon) {
      known.element.innerHTML = icon;
      known.icon = icon;
    }
    known.element.setAttribute('aria-label', text(c.label));
    if (c.pressed) known.element.setAttribute('aria-pressed', String(c.pressed()));
    return known.element;
  }

  /** A focused button speaks its own state; pressed from anywhere else, nobody would. */
  #activate(c: BarControlDecl, button?: HTMLButtonElement): void {
    const before = c.pressed?.();
    c.onActivate();
    this.render();
    const now = c.pressed?.();
    if (now === before || (button && this.doc.activeElement === button)) return;
    this.say(this.t(now ? 'ui.status.on' : 'ui.status.off', { name: text(c.label) }));
  }

  /** Free width in the row, measured from what the other controls really take. */
  #howManyFit(): number {
    const row = this.element.parentElement;
    if (!row) return 0;
    const buttonWidth = this.element.getBoundingClientRect().height || 40;
    // The gaps count too: leaving them out overflowed a 300 px row by 13 px.
    const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
    let taken = this.reserve() + gap * (row.children.length - 1);
    for (const child of row.children) {
      // The chapter title shrinks to nothing; buttons should not give way to it.
      if (child === this.element || child.classList.contains('sa__spacer')
        || child.classList.contains('sa__segment')) continue;
      taken += child.getBoundingClientRect().width;
    }
    return Math.max(0, Math.floor((row.getBoundingClientRect().width - taken) / buttonWidth));
  }
}
