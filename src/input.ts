import { LINE_HEIGHT, prefixWidth } from './measure';
import type { InputMode, WordCommit } from './types';

const IDLE_TIMEOUT_MS = 1800;

export type InputBarOptions = {
  parent: HTMLElement;
  onWordCommitted: (w: WordCommit) => void;
  mode: InputMode;
  placeholder?: string;
  scrollingInput?: boolean;
};

export class InputBar {
  root: HTMLDivElement;
  input: HTMLInputElement;
  private mode: InputMode;
  private onWordCommitted: (w: WordCommit) => void;
  private idleTimerId: number | null = null;
  private prevValue = '';

  constructor(opts: InputBarOptions) {
    this.mode = opts.mode;
    this.onWordCommitted = opts.onWordCommitted;

    this.root = document.createElement('div');
    this.root.className = 'input-bar';
    if (opts.scrollingInput) this.root.classList.add('scrolling');
    this.root.innerHTML = `
      <div class="input-bubble">
        <input class="input-field" autocomplete="off" spellcheck="false"
               placeholder="${opts.placeholder ?? 'Type a sentence.'}"/>
      </div>
    `;
    opts.parent.appendChild(this.root);
    this.input = this.root.querySelector('.input-field') as HTMLInputElement;

    this.input.addEventListener('keydown', this.handleKeyDown);
    this.input.addEventListener('input', this.handleInput);
  }

  setMode(mode: InputMode) {
    this.mode = mode;
    this.input.value = '';
    this.prevValue = '';
    this.clearIdleTimer();
  }

  focus() {
    this.input.focus();
  }

  destroy() {
    this.input.removeEventListener('keydown', this.handleKeyDown);
    this.input.removeEventListener('input', this.handleInput);
    this.clearIdleTimer();
    this.root.remove();
  }

  private handleInput = () => {
    const v = this.input.value;
    if (this.mode === 'letter') {
      // Every newly typed non-space char commits immediately and is replaced with a space,
      // so the next char appears further right but pending letters don't accumulate.
      let next = v;
      for (let i = 0; i < v.length; i++) {
        const ch = v[i];
        if (ch === ' ') continue;
        const wasPresent = i < this.prevValue.length && this.prevValue[i] !== ' ';
        if (wasPresent) continue;
        this.emitCharAt(v, i);
        next = next.slice(0, i) + ' ' + next.slice(i + 1);
      }
      if (next !== v) {
        this.input.value = next;
        this.input.setSelectionRange(next.length, next.length);
      }
      this.prevValue = next;
    } else {
      this.prevValue = v;
    }
    this.resetIdleTimer();
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      this.clearInput();
      return;
    }
    if (this.mode === 'word' && e.key === ' ') {
      e.preventDefault();
      this.onSpace();
    }
  };

  private onSpace() {
    const v = this.input.value;
    let end = v.length;
    let start = end;
    while (start > 0 && v[start - 1] !== ' ') start--;
    let next: string;
    if (start === end) {
      next = v + ' ';
    } else {
      this.emitWord(v, start, end);
      next = v.slice(0, start) + ' '.repeat(end - start) + ' ' + v.slice(end);
    }
    this.input.value = next;
    this.input.setSelectionRange(next.length, next.length);
    this.prevValue = next;
    this.resetIdleTimer();
  }

  private onIdleFire = () => {
    this.idleTimerId = null;
    const v = this.input.value;
    if (!v) return;
    if (this.mode === 'word') {
      let i = 0;
      while (i < v.length) {
        while (i < v.length && v[i] === ' ') i++;
        const start = i;
        while (i < v.length && v[i] !== ' ') i++;
        const end = i;
        if (start === end) break;
        this.emitWord(v, start, end);
      }
    }
    this.clearInput();
  };

  private clearInput() {
    this.input.value = '';
    this.prevValue = '';
    this.clearIdleTimer();
  }

  private resetIdleTimer() {
    this.clearIdleTimer();
    if (!this.input.value) return;
    this.idleTimerId = window.setTimeout(this.onIdleFire, IDLE_TIMEOUT_MS);
  }

  private clearIdleTimer() {
    if (this.idleTimerId !== null) {
      clearTimeout(this.idleTimerId);
      this.idleTimerId = null;
    }
  }

  private emitWord(sentence: string, start: number, end: number) {
    const text = sentence.slice(start, end);
    const xLeftLocal = prefixWidth(sentence.slice(0, start));
    const xRightLocal = prefixWidth(sentence.slice(0, end));
    const origin = this.getCaretOrigin();
    this.onWordCommitted({
      text,
      x: origin.x + xLeftLocal,
      y: origin.y,
      w: xRightLocal - xLeftLocal,
      h: LINE_HEIGHT,
    });
  }

  private emitCharAt(sentence: string, index: number) {
    const ch = sentence[index];
    if (!ch) return;
    const xLeftLocal = prefixWidth(sentence.slice(0, index));
    const xRightLocal = prefixWidth(sentence.slice(0, index + 1));
    const origin = this.getCaretOrigin();
    this.onWordCommitted({
      text: ch,
      x: origin.x + xLeftLocal,
      y: origin.y,
      w: xRightLocal - xLeftLocal,
      h: LINE_HEIGHT,
    });
  }

  private getCaretOrigin(): { x: number; y: number } {
    const r = this.input.getBoundingClientRect();
    return {
      x: r.left + window.scrollX,
      y: r.top + window.scrollY + (r.height - LINE_HEIGHT) / 2,
    };
  }
}
