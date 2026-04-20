import './styles.css';
import { FONT, walkWords, prefixWidth } from './measure';
import { Game } from './game';

const app = document.getElementById('app')!;

if (window.location.hash === '#harness') {
  renderHarness();
} else {
  new Game(app);
}

function renderHarness() {
  app.innerHTML = `
    <div class="harness">
      <h2>PreText measurement verification</h2>
      <p class="hint">Type text. Red rules below should align exactly with the word boundaries above.</p>
      <div class="measure-wrap">
        <input class="measure-input" id="measureInput" value="hello world foo bar" autocomplete="off" spellcheck="false"/>
        <div class="measure-rules" id="measureRules"></div>
      </div>
      <div class="measure-meta" id="measureMeta"></div>
      <p class="hint"><a href="#">back to game</a> (reload after clicking)</p>
    </div>
  `;

  const input = document.getElementById('measureInput') as HTMLInputElement;
  const rules = document.getElementById('measureRules') as HTMLDivElement;
  const meta = document.getElementById('measureMeta') as HTMLDivElement;

  function render() {
    const text = input.value;
    const words = walkWords(text);
    const total = prefixWidth(text);
    rules.innerHTML = words
      .map(
        (w) => `
          <div class="rule rule-left" style="left:${w.xLeft}px"></div>
          <div class="rule rule-right" style="left:${w.xRight}px"></div>
          <div class="rule-label" style="left:${w.xLeft}px;width:${w.xRight - w.xLeft}px">${w.text}</div>
        `,
      )
      .join('');
    meta.textContent = `font: ${FONT} • total width: ${total.toFixed(2)}px • words: ${words.length}`;
  }

  input.addEventListener('input', render);
  render();
}
