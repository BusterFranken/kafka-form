import { FONT, splitIntoChars } from './measure';
import type { FieldRect, WordCommit } from './types';

const GRAVITY = 1800;
const STUCK_MS = 260;
const FIELD_MAX_STACK_PX = 60;

type FallingWord = {
  id: number;
  text: string;
  x: number;
  y: number;
  w: number;
  h: number;
  vy: number;
  stuckUntil: number;
  el: HTMLDivElement;
  skipFieldId?: string;
};

type PiledSprite = {
  x: number;
  w: number;
  h: number;
  topY: number;
  text: string;
  el: HTMLDivElement;
};

type FieldPile = {
  rect: FieldRect;
  lineY: number;
  sprites: PiledSprite[];
};

export type LandOutcome =
  | { kind: 'field'; fieldId: string; word: string }
  | { kind: 'pile'; word: string };

export type PhysicsOptions = {
  parent: HTMLElement;
  onLanded?: (outcome: LandOutcome) => void;
};

export class PhysicsWorld {
  private parent: HTMLElement;
  private layer: HTMLDivElement;
  private pileLayer: HTMLDivElement;
  private falling: FallingWord[] = [];
  private fields: FieldRect[] = [];
  private fieldPiles: Map<string, FieldPile> = new Map();
  private floorPile: PiledSprite[] = [];
  private rafId: number | null = null;
  private lastT = 0;
  private nextId = 1;
  private onLanded?: (outcome: LandOutcome) => void;

  constructor(opts: PhysicsOptions) {
    this.parent = opts.parent;
    this.onLanded = opts.onLanded;

    this.pileLayer = document.createElement('div');
    this.pileLayer.className = 'physics-pile-layer';
    this.parent.appendChild(this.pileLayer);

    this.layer = document.createElement('div');
    this.layer.className = 'physics-layer';
    this.parent.appendChild(this.layer);
  }

  setFields(fields: FieldRect[]) {
    this.fields = fields;
    for (const f of fields) {
      let p = this.fieldPiles.get(f.id);
      if (!p) {
        this.fieldPiles.set(f.id, { rect: f, lineY: f.y + f.h, sprites: [] });
      } else {
        p.rect = f;
        p.lineY = f.y + f.h;
      }
    }
  }

  resetPile() {
    this.floorPile = [];
    this.fieldPiles.clear();
    this.pileLayer.innerHTML = '';
  }

  spawn(word: WordCommit) {
    const el = document.createElement('div');
    el.className = 'word-sprite stuck';
    el.textContent = word.text;
    el.style.font = FONT;
    el.style.width = `${word.w}px`;
    el.style.height = `${word.h}px`;
    this.layer.appendChild(el);
    const f: FallingWord = {
      id: this.nextId++,
      text: word.text,
      x: word.x,
      y: word.y,
      w: word.w,
      h: word.h,
      vy: 0,
      stuckUntil: performance.now() + STUCK_MS,
      el,
    };
    this.falling.push(f);
    this.renderSprite(f);
    this.ensureLoop();
  }

  start() { this.ensureLoop(); }

  stop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  destroy() {
    this.stop();
    this.falling.forEach((f) => f.el.remove());
    this.falling = [];
    this.pileLayer.remove();
    this.layer.remove();
  }

  private ensureLoop() {
    if (this.rafId !== null) return;
    this.lastT = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  private tick = (t: number) => {
    const dt = Math.min(0.05, (t - this.lastT) / 1000);
    this.lastT = t;
    const now = t;
    const maxY = window.innerHeight - 2;
    const survivors: FallingWord[] = [];

    for (const f of this.falling) {
      if (now < f.stuckUntil) {
        this.renderSprite(f);
        survivors.push(f);
        continue;
      }
      if (f.el.classList.contains('stuck')) {
        f.el.classList.remove('stuck');
        f.el.classList.add('falling');
      }
      f.vy += GRAVITY * dt;
      f.y += f.vy * dt;

      const hitField = this.checkFieldCollision(f);
      if (hitField) {
        this.shatterOnField(f, hitField);
        continue;
      }

      if (f.y + f.h >= maxY) {
        this.shatterOnFloor(f, maxY);
        continue;
      }

      this.renderSprite(f);
      survivors.push(f);
    }

    this.falling = survivors;

    if (this.falling.length === 0) {
      this.rafId = null;
      return;
    }
    this.rafId = requestAnimationFrame(this.tick);
  };

  private checkFieldCollision(f: FallingWord): FieldRect | null {
    const wb = f.y + f.h;
    const wl = f.x;
    const wr = f.x + f.w;
    for (const field of this.fields) {
      if (f.skipFieldId === field.id) continue;
      const lineY = field.y + field.h;
      if (wb < lineY) continue;
      if (wr <= field.x) continue;
      if (wl >= field.x + field.w) continue;
      return field;
    }
    return null;
  }

  private shatterOnField(f: FallingWord, field: FieldRect) {
    const pile = this.fieldPiles.get(field.id)!;
    this.shatter(f, pile.lineY, pile.sprites, 'field');
    this.onLanded?.({ kind: 'field', fieldId: field.id, word: f.text });
    this.crumbleIfTooTall(pile);
  }

  private shatterOnFloor(f: FallingWord, maxY: number) {
    this.shatter(f, maxY, this.floorPile, 'floor');
    this.onLanded?.({ kind: 'pile', word: f.text });
  }

  private shatter(
    f: FallingWord,
    surfaceBottomY: number,
    pile: PiledSprite[],
    where: 'field' | 'floor',
  ) {
    const chars = splitIntoChars(f.text);
    for (const c of chars) {
      if (c.width <= 0) continue;
      const cx = f.x + c.xOffset;
      const cw = c.width;
      const landY = this.findLandingY(surfaceBottomY, cx, cw, f.h, pile);
      const el = this.spawnLetterSprite(c.ch, cx, landY, cw, f.h, where);
      pile.push({ x: cx, w: cw, h: f.h, topY: landY, text: c.ch, el });
    }
    f.el.remove();
  }

  private findLandingY(
    surfaceBottomY: number,
    x: number,
    w: number,
    h: number,
    pile: PiledSprite[],
  ): number {
    let minTop = surfaceBottomY;
    for (const s of pile) {
      if (s.x + s.w <= x) continue;
      if (s.x >= x + w) continue;
      if (s.topY < minTop) minTop = s.topY;
    }
    return minTop - h;
  }

  private spawnLetterSprite(
    ch: string,
    x: number,
    y: number,
    w: number,
    h: number,
    where: 'field' | 'floor',
  ): HTMLDivElement {
    const el = document.createElement('div');
    el.className = `word-sprite piled piled-${where}`;
    el.textContent = ch;
    el.style.font = FONT;
    el.style.width = `${w}px`;
    el.style.height = `${h}px`;
    el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    this.pileLayer.appendChild(el);
    return el;
  }

  private crumbleIfTooTall(pile: FieldPile) {
    const threshold = pile.lineY - FIELD_MAX_STACK_PX;
    const remaining: PiledSprite[] = [];
    const crumbled: PiledSprite[] = [];
    for (const s of pile.sprites) {
      if (s.topY < threshold) crumbled.push(s);
      else remaining.push(s);
    }
    if (crumbled.length === 0) return;
    pile.sprites = remaining;
    for (const s of crumbled) {
      s.el.remove();
      const el = document.createElement('div');
      el.className = 'word-sprite falling';
      el.textContent = s.text;
      el.style.font = FONT;
      el.style.width = `${s.w}px`;
      el.style.height = `${s.h}px`;
      this.layer.appendChild(el);
      const f: FallingWord = {
        id: this.nextId++,
        text: s.text,
        x: s.x,
        y: pile.lineY + 1,
        w: s.w,
        h: s.h,
        vy: 60,
        stuckUntil: 0,
        el,
        skipFieldId: pile.rect.id,
      };
      this.falling.push(f);
      this.renderSprite(f);
    }
    this.ensureLoop();
  }

  private renderSprite(f: FallingWord) {
    f.el.style.transform = `translate3d(${f.x}px, ${f.y}px, 0)`;
  }
}
