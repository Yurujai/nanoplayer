/**
 * Settings menu with stacked panels, following the WAI-ARIA menu button
 * pattern: `role="menu"` with `menuitem`/`menuitemradio`, arrow keys and a
 * roving tabindex inside, focus in on open and back to the gear on close, and
 * Escape going back one panel before closing. Panels are declared, never
 * drawn by whoever adds them, so the accessibility holds for third-party plugins.
 */
import type { Translate } from '@sweetamp/core';
import { ICONS } from './icons.js';

export interface SettingsOption {
  value: string;
  label: string;
  /** Turned on and off by itself, rather than chosen among the others. */
  pressed?: () => boolean;
}

/** A list of options with one ticked. */
export interface SettingsChoicePanel {
  id: string;
  /** What the main menu reads. */
  label: string;
  options: readonly SettingsOption[];
  /** Current value, to tick the option and summarise it in the main menu. */
  getValue: () => string;
  onSelect: (value: string) => void;
  /** Each option does something of its own: there is none to tick among them. */
  actions?: boolean;
  /** Asked each time the main menu is drawn; without it, always offered. */
  isAvailable?: () => boolean;
  /** Lower goes first. Defaults to 100. */
  priority?: number;
}

/** Related choices under one entry, one level deeper. */
export interface SettingsGroupPanel {
  id: string;
  label: string;
  panels: readonly SettingsChoicePanel[];
  /** When set, the group ends with a reset item. */
  onReset?: () => void;
  priority?: number;
}

/** An entry that does something rather than choose. */
export interface SettingsAction {
  id: string;
  label: string;
  /** Runs once the menu has closed and focus is back on the gear, so it may move it. */
  onActivate: () => void;
  priority?: number;
}

export type SettingsPanel = SettingsChoicePanel | SettingsGroupPanel | SettingsAction;

const isGroup = (p: SettingsPanel): p is SettingsGroupPanel => 'panels' in p;
const isAction = (p: SettingsPanel): p is SettingsAction => 'onActivate' in p;

/**
 * Labels are titles from the manifest, written by whoever uploads the video:
 * as markup, one could run code in the page (test: "a label is text, never markup").
 */
function span(doc: Document, text: string, className = '', hidden = false): HTMLElement {
  const el = doc.createElement('span');
  if (className) el.className = className;
  if (hidden) el.setAttribute('aria-hidden', 'true');
  el.textContent = text;
  return el;
}

/** Less room than this above the controls, and the menu covers the player instead. */
const MIN_MENU_HEIGHT = 160;
const MENU_GAP = 8;

export class SettingsMenu {
  readonly #button: HTMLButtonElement;
  readonly #popup: HTMLElement;
  readonly #t: Translate;
  readonly #panels = new Map<string, SettingsPanel>();

  #open = false;
  /** Ids from the main panel down to the open one; empty is the main panel. */
  #path: string[] = [];
  #unsubscribe: Array<() => void> = [];

  constructor(host: HTMLElement, t: Translate) {
    const doc = host.ownerDocument;
    this.#t = t;

    this.#button = doc.createElement('button');
    this.#button.type = 'button';
    this.#button.className = 'sa__btn sa__btn--settings';
    this.#button.innerHTML = ICONS.settings;
    this.#button.setAttribute('aria-label', this.#t('ui.settings.label'));
    this.#button.setAttribute('aria-haspopup', 'true');
    this.#button.setAttribute('aria-expanded', 'false');
    // Hidden until someone adds settings: a gear opening an empty menu is noise.
    this.#button.hidden = true;

    this.#popup = doc.createElement('div');
    this.#popup.className = 'sa__menu';
    this.#popup.hidden = true;

    const wrapper = doc.createElement('div');
    wrapper.className = 'sa__menu-anchor';
    wrapper.append(this.#button, this.#popup);
    host.appendChild(wrapper);

    this.#button.addEventListener('click', () => this.toggle());
    this.#popup.addEventListener('keydown', (ev) => this.#onKey(ev));

    // `pointerdown`, not `click`, so releasing over the gear does not reopen it.
    const outside = (ev: Event) => {
      if (!this.#open) return;
      const target = ev.target as Node;
      if (!wrapper.contains(target) && !this.#popup.contains(target)) this.close();
    };
    doc.addEventListener('pointerdown', outside, true);
    this.#unsubscribe.push(() => doc.removeEventListener('pointerdown', outside, true));
  }

  get button(): HTMLButtonElement {
    return this.#button;
  }

  get isOpen(): boolean {
    return this.#open;
  }

  get panelCount(): number {
    return this.#panels.size;
  }

  addPanel(panel: SettingsPanel): () => void {
    this.#panels.set(panel.id, panel);
    this.#button.hidden = this.#panels.size === 0;
    this.#refresh();
    return () => {
      // Another one may have taken its place.
      if (this.#panels.get(panel.id) !== panel) return;
      this.#panels.delete(panel.id);
      this.#button.hidden = this.#panels.size === 0;
      this.#refresh();
    };
  }

  toggle(): void {
    if (this.#open) this.close();
    else this.open();
  }

  open(): void {
    if (this.#open || this.#panels.size === 0) return;
    this.#open = true;
    this.#path = [];
    this.#popup.hidden = false;
    this.#button.setAttribute('aria-expanded', 'true');
    this.#render();
    this.#focusFirst();
  }

  close(): void {
    if (!this.#open) return;
    this.#open = false;
    this.#path = [];
    this.#popup.hidden = true;
    this.#button.setAttribute('aria-expanded', 'false');
    this.#button.focus();
  }

  destroy(): void {
    for (const off of this.#unsubscribe) off();
    this.#unsubscribe = [];
    this.#popup.remove();
    this.#button.remove();
  }

  /**
   * Placed in the player, not next to the gear: anchored to the gear it ran
   * off the left side of a narrow player, and the root's `overflow:hidden`
   * cut off whatever stuck out. Above the controls when there is room; in a
   * player too short for that, over the whole player, scrolling, rather than
   * clipped with options out of reach.
   */
  #place(): void {
    const root = this.#button.closest('.sa') as HTMLElement | null;
    if (!root) return;
    if (this.#popup.parentElement !== root) root.appendChild(this.#popup);
    const box = root.getBoundingClientRect();
    const row = (this.#button.closest('.sa__row') as HTMLElement | null) ?? this.#button;
    const above = row.getBoundingClientRect().top - box.top - MENU_GAP * 2;
    const sheet = above < MIN_MENU_HEIGHT;
    this.#popup.classList.toggle('sa__menu--sheet', sheet);
    this.#popup.style.bottom = sheet ? '' : `${box.bottom - row.getBoundingClientRect().top + MENU_GAP}px`;
    this.#popup.style.maxHeight = sheet ? '' : `${above}px`;
  }

  /** Drawn again while open, without the keyboard losing its place. */
  #refresh(): void {
    if (!this.#open) return;
    const before = this.#items();
    const index = before.findIndex((el) => el === this.#popup.ownerDocument.activeElement);
    const key = before[index]?.dataset['panel'];
    this.#render();
    if (index < 0) return;
    const items = this.#items();
    const same = key === undefined ? -1 : items.findIndex((el) => el.dataset['panel'] === key);
    const next = same >= 0 ? same : Math.min(index, items.length - 1);
    this.#setRovingIndex(this.#popup, next);
    items[next]?.focus();
  }

  #render(): void {
    // Each time: choosing a layout changes the player's height under the open menu.
    this.#place();
    const doc = this.#popup.ownerDocument;
    this.#popup.textContent = '';

    const menu = doc.createElement('div');
    menu.setAttribute('role', 'menu');
    menu.setAttribute('aria-label', this.#t('ui.settings.label'));

    const panel = this.#current();
    if (this.#path.length > 0 && !panel) { this.#path = []; return this.#render(); }

    if (!panel) {
      const sorted = [...this.#panels.values()]
        .filter((p) => !('isAvailable' in p) || p.isAvailable?.() !== false)
        .sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100));
      for (const p of sorted) menu.appendChild(this.#panelRow(p));
    } else {
      menu.appendChild(this.#backItem(panel.label));
      if (isGroup(panel)) {
        for (const p of panel.panels) menu.appendChild(this.#panelRow(p));
        if (panel.onReset) menu.appendChild(this.#resetItem(panel.onReset));
      } else {
        const current = panel.getValue();
        for (const option of panel.options) {
          const item = doc.createElement('button');
          item.type = 'button';
          item.className = 'sa__menu-item';
          item.dataset['panel'] = option.value;
          const checked = panel.actions ? option.pressed?.() : option.value === current;
          item.setAttribute('role', !panel.actions ? 'menuitemradio'
            : checked === undefined ? 'menuitem' : 'menuitemcheckbox');
          if (checked !== undefined) item.setAttribute('aria-checked', String(checked));
          item.append(span(doc, checked ? '✓' : '', 'sa__menu-tick', true), span(doc, option.label));
          item.addEventListener('click', () => {
            panel.onSelect(option.value);
            this.#back();
          });
          menu.appendChild(item);
        }
      }
    }

    this.#popup.appendChild(menu);
    this.#setRovingIndex(menu, 0);
  }

  /** The open panel, or `null` for the main one. An action never opens. */
  #current(): SettingsChoicePanel | SettingsGroupPanel | null {
    const [top, child] = this.#path;
    if (top === undefined) return null;
    const panel = this.#panels.get(top);
    if (!panel || isAction(panel)) return null;
    if (child === undefined) return panel;
    return isGroup(panel) ? (panel.panels.find((p) => p.id === child) ?? null) : null;
  }

  #enter(id: string): void {
    this.#path.push(id);
    this.#render();
    this.#focusFirst();
  }

  /** Focus lands on the entry just left, so keyboard users keep their place. */
  #back(): void {
    const left = this.#path.pop();
    this.#render();
    const items = this.#items();
    const index = Math.max(0, items.findIndex((el) => el.dataset['panel'] === left));
    this.#setRovingIndex(this.#popup, index);
    items[index]?.focus();
  }

  #backItem(label: string): HTMLElement {
    const doc = this.#popup.ownerDocument;
    const back = doc.createElement('button');
    back.type = 'button';
    back.className = 'sa__menu-back';
    back.setAttribute('role', 'menuitem');
    back.append(span(doc, '‹', 'sa__menu-chevron', true), span(doc, label));
    back.setAttribute('aria-label', `${this.#t('ui.settings.back')}: ${label}`);
    back.addEventListener('click', () => this.#back());
    return back;
  }

  #resetItem(onReset: () => void): HTMLElement {
    const item = this.#popup.ownerDocument.createElement('button');
    item.type = 'button';
    item.className = 'sa__menu-item';
    item.setAttribute('role', 'menuitem');
    item.textContent = this.#t('ui.settings.reset');
    item.addEventListener('click', () => {
      onReset();
      this.#render();
      const items = this.#items();
      this.#setRovingIndex(this.#popup, items.length - 1);
      items[items.length - 1]?.focus();
    });
    return item;
  }

  #panelRow(panel: SettingsPanel): HTMLElement {
    const doc = this.#popup.ownerDocument;
    if (isAction(panel)) {
      const item = doc.createElement('button');
      item.type = 'button';
      item.className = 'sa__menu-item';
      item.dataset['panel'] = panel.id;
      item.setAttribute('role', 'menuitem');
      item.textContent = panel.label;
      item.addEventListener('click', () => {
        this.close();
        panel.onActivate();
      });
      return item;
    }
    const current = isGroup(panel)
      ? undefined
      : panel.options.find((o) => o.value === panel.getValue());
    const item = doc.createElement('button');
    item.type = 'button';
    item.className = 'sa__menu-item sa__menu-item--parent';
    item.dataset['panel'] = panel.id;
    item.setAttribute('role', 'menuitem');
    item.setAttribute('aria-haspopup', 'true');
    // The space keeps the visible text matching the accessible name; e2e/a11y.mjs checks it.
    const value = span(doc, current?.label ?? '', 'sa__menu-value');
    value.append(span(doc, '›', 'sa__menu-chevron', true));
    item.append(span(doc, panel.label), ' ', value);
    // The current value is part of the accessible name, so it is known without opening the panel.
    item.setAttribute('aria-label', current ? `${panel.label}: ${current.label}` : panel.label);
    item.addEventListener('click', () => this.#enter(panel.id));
    return item;
  }

  #items(): HTMLElement[] {
    return [...this.#popup.querySelectorAll<HTMLElement>('[role^="menuitem"]')];
  }

  /** Only one item is tabbable; with all at tabindex 0, Tab would never leave the menu. */
  #setRovingIndex(root: HTMLElement, index: number): void {
    const items = [...root.querySelectorAll<HTMLElement>('[role^="menuitem"]')];
    items.forEach((el, i) => { el.tabIndex = i === index ? 0 : -1; });
  }

  #focusFirst(): void {
    this.#items()[0]?.focus();
  }

  #move(delta: number): void {
    const items = this.#items();
    if (items.length === 0) return;
    const current = items.findIndex((el) => el === this.#popup.ownerDocument.activeElement);
    const next = (current + delta + items.length) % items.length;
    this.#setRovingIndex(this.#popup, next);
    items[next]?.focus();
  }

  #onKey(ev: KeyboardEvent): void {
    switch (ev.key) {
      case 'ArrowDown': this.#move(1); break;
      case 'ArrowUp': this.#move(-1); break;
      case 'Home': this.#setRovingIndex(this.#popup, 0); this.#items()[0]?.focus(); break;
      case 'End': {
        const items = this.#items();
        this.#setRovingIndex(this.#popup, items.length - 1);
        items[items.length - 1]?.focus();
        break;
      }
      case 'Escape':
        if (this.#path.length > 0) this.#back();
        else this.close();
        break;
      case 'Tab':
        this.close();
        return;
      default:
        return;
    }
    ev.preventDefault();
    ev.stopPropagation();
  }
}
