import type { FieldRect, FormConfig } from './types';

export type FormViewOptions = {
  parent: HTMLElement;
  config: FormConfig;
  onAllFilled: () => void;
};

type FieldEntry = {
  slot: HTMLElement;
  words: string[];
};

export class FormView {
  root: HTMLDivElement;
  private fields: Map<string, FieldEntry> = new Map();
  private onAllFilled: () => void;
  private config: FormConfig;
  private completed = false;

  constructor(opts: FormViewOptions) {
    this.onAllFilled = opts.onAllFilled;
    this.config = opts.config;
    this.root = document.createElement('div');
    this.root.className = 'form-view';

    const bodyHtml = this.injectFieldSlots(this.config.body);
    this.root.innerHTML = `
      <div class="form-header">
        <div class="form-title">${this.config.title}</div>
        ${this.config.subtitle ? `<div class="form-subtitle">${this.config.subtitle}</div>` : ''}
      </div>
      <div class="form-body">${bodyHtml}</div>
    `;
    opts.parent.appendChild(this.root);

    for (const f of this.config.fields) {
      const slot = this.root.querySelector(`[data-field-id="${f.id}"]`) as HTMLElement | null;
      if (!slot) {
        console.warn(`field slot not found in body: ${f.id}`);
        continue;
      }
      this.fields.set(f.id, { slot, words: [] });
    }
  }

  private injectFieldSlots(body: string): string {
    let out = body;
    for (const f of this.config.fields) {
      const marker = `{{field:${f.id}}}`;
      const replacement = `<span class="form-field-slot" data-field-id="${f.id}" style="width:${f.width}px"></span>`;
      out = out.split(marker).join(replacement);
    }
    return out;
  }

  fieldRects(): FieldRect[] {
    const out: FieldRect[] = [];
    for (const [id, entry] of this.fields) {
      const r = entry.slot.getBoundingClientRect();
      out.push({
        id,
        x: r.left + window.scrollX,
        y: r.top + window.scrollY,
        w: r.width,
        h: r.height,
      });
    }
    return out;
  }

  fillField(id: string, text: string) {
    const entry = this.fields.get(id);
    if (!entry) return;
    entry.words.push(text);
    entry.slot.classList.add('filled');
    if (!this.completed && [...this.fields.values()].every((v) => v.words.length > 0)) {
      this.completed = true;
      this.onAllFilled();
    }
  }

  destroy() {
    this.root.remove();
  }
}
