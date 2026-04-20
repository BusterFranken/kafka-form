import { InputBar } from './input';
import { PhysicsWorld } from './physics';
import { FormView } from './forms';
import { LevelManager } from './levels';
import type { InputMode } from './types';

type ModeOverride = InputMode | 'default';

export class Game {
  private parent: HTMLElement;
  private levelManager = new LevelManager();
  private inputBar: InputBar | null = null;
  private physics: PhysicsWorld;
  private formView: FormView | null = null;
  private completionOverlay: HTMLDivElement | null = null;
  private fieldRectRefreshTimer: number | null = null;
  private modeOverride: ModeOverride = 'default';

  private controls: HTMLDivElement;
  private levelSelect: HTMLSelectElement;
  private modeSelect: HTMLSelectElement;

  constructor(parent: HTMLElement) {
    this.parent = parent;
    this.parent.classList.add('game-root');

    const options = this.levelManager.all()
      .map((l, i) => `<option value="${l.id}">${i + 1}. ${l.form.title.split('—')[0].trim()}</option>`)
      .join('');

    this.controls = document.createElement('div');
    this.controls.className = 'controls';
    this.controls.innerHTML = `
      <select class="level-selector" id="levelSelector">${options}</select>
      <select class="level-selector mode-selector" id="modeSelector">
        <option value="default">Default mode</option>
        <option value="word">Fall as words</option>
        <option value="letter">Fall as letters</option>
      </select>
      <button class="control-btn" id="resetPileBtn">CLEAR PILE</button>
    `;
    this.parent.appendChild(this.controls);

    this.levelSelect = this.controls.querySelector('#levelSelector') as HTMLSelectElement;
    this.levelSelect.addEventListener('change', () => {
      const id = this.levelSelect.value;
      const picked = this.levelManager.setCurrent(id);
      if (picked) {
        this.physics.resetPile();
        this.renderLevel();
      }
    });

    this.modeSelect = this.controls.querySelector('#modeSelector') as HTMLSelectElement;
    this.modeSelect.addEventListener('change', () => {
      this.modeOverride = this.modeSelect.value as ModeOverride;
      this.physics.resetPile();
      this.renderLevel();
    });

    (this.controls.querySelector('#resetPileBtn') as HTMLButtonElement).addEventListener('click', () => {
      this.physics.resetPile();
      this.inputBar?.focus();
    });

    this.physics = new PhysicsWorld({
      parent: this.parent,
      onLanded: (outcome) => {
        if (outcome.kind === 'field') {
          this.formView?.fillField(outcome.fieldId, outcome.word);
        }
      },
    });

    this.renderLevel();
    window.addEventListener('resize', this.refreshFieldRects);
  }

  destroy() {
    window.removeEventListener('resize', this.refreshFieldRects);
    if (this.fieldRectRefreshTimer !== null) {
      clearInterval(this.fieldRectRefreshTimer);
    }
    this.physics.destroy();
    this.inputBar?.destroy();
    this.formView?.destroy();
    this.completionOverlay?.remove();
    this.controls.remove();
  }

  private effectiveMode(): InputMode {
    if (this.modeOverride === 'default') return this.levelManager.current().mode;
    return this.modeOverride;
  }

  private renderLevel() {
    this.completionOverlay?.remove();
    this.completionOverlay = null;
    this.formView?.destroy();
    this.inputBar?.destroy();

    const level = this.levelManager.current();
    this.levelSelect.value = level.id;
    const mode = this.effectiveMode();

    this.formView = new FormView({
      parent: this.parent,
      config: level.form,
      onAllFilled: () => this.handleAllFilled(),
    });

    this.inputBar = new InputBar({
      parent: this.parent,
      mode,
      scrollingInput: level.scrollingInput,
      onWordCommitted: (w) => this.physics.spawn(w),
      placeholder:
        mode === 'letter'
          ? 'Type one letter at a time.'
          : 'Type a sentence. Each word falls when you press space.',
    });

    requestAnimationFrame(() => this.refreshFieldRects());
    if (this.fieldRectRefreshTimer !== null) clearInterval(this.fieldRectRefreshTimer);
    this.fieldRectRefreshTimer = window.setInterval(() => this.refreshFieldRects(), 500);

    setTimeout(() => this.inputBar?.focus(), 50);
  }

  private refreshFieldRects = () => {
    if (!this.formView) return;
    this.physics.setFields(this.formView.fieldRects());
  };

  private handleAllFilled() {
    const level = this.levelManager.current();
    const overlay = document.createElement('div');
    overlay.className = 'completion-overlay';
    const nextLabel = level.next === 'tutorial' && level.id !== 'tutorial' ? 'RESTART CYCLE' : 'CONTINUE';
    overlay.innerHTML = `
      <div class="completion-box">
        <div class="completion-stamp">RECEIVED</div>
        <div class="completion-message">${level.completionMessage}</div>
        <button class="completion-button">${level.next ? nextLabel : 'END'}</button>
      </div>
    `;
    this.parent.appendChild(overlay);
    this.completionOverlay = overlay;

    const btn = overlay.querySelector('.completion-button') as HTMLButtonElement;
    btn.addEventListener('click', () => {
      const next = this.levelManager.advance();
      if (next) {
        this.physics.resetPile();
        this.renderLevel();
      } else {
        overlay.querySelector('.completion-message')!.textContent =
          'No further forms available. End of procedure.';
        btn.disabled = true;
      }
    });
  }
}
