import { createIcons, Check, ChevronLeft, ChevronRight, Pause, Play, RotateCcw, Shuffle, Sparkles } from 'lucide';
import './styles.css';
import { CubeVisualizer } from './cube-visualizer.js';
import {
  FACE_META,
  FACE_ORDER,
  SOLVED_STATE,
  cloneState,
  countsFor,
  faceletsToColors,
  formatMove,
  invertMove,
  parseMoves,
  validateFacelets,
} from './cube-state.js';
import { SolverClient } from './solver-client.js';

const app = document.querySelector('#app');
const Cube = window.Cube;

app.innerHTML = `
  <main class="workspace">
    <section class="stage" aria-label="三维魔方">
      <div class="brand">
        <span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i></span>
        <div><strong>复原轨迹</strong><span>CUBE SOLVER</span></div>
      </div>
      <div id="canvas-host" class="canvas-host"></div>
      <div class="stage-hud" aria-live="polite">
        <span id="step-label">等待录入</span>
        <strong id="move-label">READY</strong>
      </div>
      <div class="view-hint">拖动旋转 · 滚轮缩放</div>
    </section>

    <aside class="editor">
      <header class="editor-header">
        <div>
          <p class="eyebrow">3 × 3 状态录入</p>
          <h1>还原你的魔方</h1>
        </div>
        <button class="icon-button" id="reset-button" title="重置" aria-label="重置">
          <i data-lucide="rotate-ccw"></i>
        </button>
      </header>

      <section class="input-section" aria-labelledby="input-title">
        <div class="section-heading">
          <h2 id="input-title">选择颜色，再点选色块</h2>
          <div id="count-summary" class="count-summary"></div>
        </div>
        <div id="palette" class="palette" aria-label="颜色选择"></div>
        <div id="cube-net" class="cube-net" aria-label="魔方六面展开图"></div>
      </section>

      <div id="validation" class="validation" role="status">
        <i data-lucide="check"></i><span>状态有效，可以开始求解。</span>
      </div>

      <div class="action-row">
        <button id="scramble-button" class="secondary-button"><i data-lucide="shuffle"></i><span>随机打乱</span></button>
        <button id="solve-button" class="primary-button"><i data-lucide="sparkles"></i><span>开始复原</span></button>
      </div>

      <section id="timeline" class="timeline" aria-label="复原播放控制">
        <div class="timeline-top">
          <div>
            <span class="timeline-label">复原进度</span>
            <strong id="progress-text">0 / 0</strong>
          </div>
          <label class="speed-control">速度
            <input id="speed" type="range" min="1" max="5" value="3" aria-label="动画速度" />
          </label>
        </div>
        <div id="move-strip" class="move-strip"><span class="empty-moves">求解后显示步骤</span></div>
        <div class="transport">
          <button id="prev-button" class="icon-button" title="上一步" aria-label="上一步" disabled><i data-lucide="chevron-left"></i></button>
          <button id="play-button" class="play-button" title="播放" aria-label="播放" disabled><i data-lucide="play"></i><i class="hidden" data-lucide="pause"></i></button>
          <button id="next-button" class="icon-button" title="下一步" aria-label="下一步" disabled><i data-lucide="chevron-right"></i></button>
        </div>
      </section>
    </aside>
  </main>
`;

createIcons({ icons: { Check, ChevronLeft, ChevronRight, Pause, Play, RotateCcw, Shuffle, Sparkles } });

const elements = {
  palette: document.querySelector('#palette'),
  cubeNet: document.querySelector('#cube-net'),
  countSummary: document.querySelector('#count-summary'),
  validation: document.querySelector('#validation'),
  solve: document.querySelector('#solve-button'),
  scramble: document.querySelector('#scramble-button'),
  reset: document.querySelector('#reset-button'),
  timeline: document.querySelector('#timeline'),
  moveStrip: document.querySelector('#move-strip'),
  progress: document.querySelector('#progress-text'),
  stepLabel: document.querySelector('#step-label'),
  moveLabel: document.querySelector('#move-label'),
  prev: document.querySelector('#prev-button'),
  play: document.querySelector('#play-button'),
  next: document.querySelector('#next-button'),
  speed: document.querySelector('#speed'),
};

let state = cloneState();
let selectedColor = 'U';
let solution = [];
let stepIndex = 0;
let playing = false;
let animating = false;

const visualizer = new CubeVisualizer(document.querySelector('#canvas-host'));
const solver = new SolverClient();
visualizer.setState(state);

function renderPalette() {
  elements.palette.innerHTML = FACE_ORDER.map((face) => `
    <button class="swatch ${face === selectedColor ? 'selected' : ''}" data-color="${face}" title="${FACE_META[face].name}" aria-label="${FACE_META[face].name}" aria-pressed="${face === selectedColor}">
      <span style="--swatch:${FACE_META[face].hex}"></span>
    </button>
  `).join('');
}

function renderNet() {
  elements.cubeNet.innerHTML = FACE_ORDER.map((face, faceIndex) => `
    <div class="face face-${face.toLowerCase()}">
      <span class="face-label">${face} · ${FACE_META[face].name}</span>
      <div class="face-grid">
        ${Array.from({ length: 9 }, (_, index) => {
          const color = state[faceIndex * 9 + index];
          const center = index === 4;
          return `<button class="sticker ${center ? 'center' : ''}" data-index="${faceIndex * 9 + index}" ${center ? 'disabled' : ''} aria-label="${FACE_META[face].name}第 ${index + 1} 格，${FACE_META[color].color}" style="--sticker:${FACE_META[color].hex}"></button>`;
        }).join('')}
      </div>
    </div>
  `).join('');
}

function updateValidation() {
  const result = validateFacelets(state, Cube.fromString);
  const counts = countsFor(state);
  elements.countSummary.innerHTML = FACE_ORDER.map((face) => `<span class="mini-count ${counts[face] === 9 ? 'complete' : ''}" style="--dot:${FACE_META[face].hex}">${counts[face]}</span>`).join('');
  elements.validation.classList.toggle('invalid', !result.valid);
  elements.validation.querySelector('span').textContent = result.message;
  elements.solve.disabled = !result.valid;
  return result;
}

function clearSolution() {
  playing = false;
  solution = [];
  stepIndex = 0;
  elements.moveStrip.innerHTML = '<span class="empty-moves">求解后显示步骤</span>';
  updateTransport();
}

function commitState(nextState) {
  state = cloneState(nextState);
  clearSolution();
  renderNet();
  updateValidation();
  visualizer.setState(state);
}

function updateTransport() {
  elements.progress.textContent = `${stepIndex} / ${solution.length}`;
  elements.prev.disabled = animating || stepIndex === 0;
  elements.next.disabled = animating || stepIndex >= solution.length;
  elements.play.disabled = animating || solution.length === 0 || stepIndex >= solution.length;
  elements.play.querySelector('.lucide-play')?.classList.toggle('hidden', playing);
  elements.play.querySelector('.lucide-pause')?.classList.toggle('hidden', !playing);
  elements.play.setAttribute('aria-label', playing ? '暂停' : '播放');
  elements.play.title = playing ? '暂停' : '播放';
  elements.stepLabel.textContent = solution.length ? `步骤 ${Math.min(stepIndex + 1, solution.length)} / ${solution.length}` : '等待录入';
  elements.moveLabel.textContent = stepIndex < solution.length ? formatMove(solution[stepIndex]) : solution.length ? '复原完成' : 'READY';
  elements.moveStrip.querySelectorAll('.move-chip').forEach((chip, index) => {
    chip.classList.toggle('done', index < stepIndex);
    chip.classList.toggle('active', index === stepIndex);
  });
  elements.moveStrip.querySelector('.active')?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
}

function renderSolution() {
  elements.moveStrip.innerHTML = solution.length
    ? solution.map((move, index) => `<button class="move-chip" data-step="${index}" title="${formatMove(move)}"><span>${index + 1}</span>${move}</button>`).join('')
    : '<span class="empty-moves">无需转动</span>';
  updateTransport();
}

function animationDuration() {
  return 820 - Number(elements.speed.value) * 130;
}

async function goForward() {
  if (animating || stepIndex >= solution.length) return;
  animating = true;
  updateTransport();
  await visualizer.turn(solution[stepIndex], animationDuration());
  stepIndex += 1;
  animating = false;
  updateTransport();
}

async function goBack() {
  if (animating || stepIndex <= 0) return;
  animating = true;
  updateTransport();
  await visualizer.turn(invertMove(solution[stepIndex - 1]), animationDuration());
  stepIndex -= 1;
  animating = false;
  updateTransport();
}

async function playAll() {
  if (!solution.length || stepIndex >= solution.length) return;
  playing = true;
  updateTransport();
  while (playing && stepIndex < solution.length) await goForward();
  playing = false;
  updateTransport();
}

elements.palette.addEventListener('click', (event) => {
  const button = event.target.closest('[data-color]');
  if (!button) return;
  selectedColor = button.dataset.color;
  renderPalette();
});

elements.cubeNet.addEventListener('click', (event) => {
  const button = event.target.closest('[data-index]');
  if (!button || button.disabled || animating) return;
  state[Number(button.dataset.index)] = selectedColor;
  clearSolution();
  renderNet();
  updateValidation();
  visualizer.setState(state);
});

elements.reset.addEventListener('click', () => commitState(SOLVED_STATE));

elements.scramble.addEventListener('click', () => {
  const faces = ['U', 'R', 'F', 'D', 'L', 'B'];
  const suffixes = ['', "'", '2'];
  const moves = [];
  while (moves.length < 22) {
    const face = faces[Math.floor(Math.random() * faces.length)];
    if (moves.at(-1)?.[0] === face) continue;
    moves.push(face + suffixes[Math.floor(Math.random() * suffixes.length)]);
  }
  const cube = Cube.fromString(SOLVED_STATE.join(''));
  cube.move(moves.join(' '));
  commitState(faceletsToColors(cube.asString()));
});

elements.solve.addEventListener('click', async () => {
  const result = updateValidation();
  if (!result.valid) return;
  elements.solve.disabled = true;
  elements.solve.classList.add('loading');
  elements.solve.querySelector('span').textContent = '正在计算';
  elements.stepLabel.textContent = '正在构建求解表';
  elements.moveLabel.textContent = 'SOLVING';
  try {
    solution = parseMoves(await solver.solve(state.join('')));
    stepIndex = 0;
    visualizer.setState(state);
    renderSolution();
    if (solution.length) playAll();
    else {
      elements.stepLabel.textContent = '无需转动';
      elements.moveLabel.textContent = '复原完成';
    }
  } catch {
    elements.validation.classList.add('invalid');
    elements.validation.querySelector('span').textContent = '求解器无法处理此状态，请再次检查颜色。';
  } finally {
    elements.solve.classList.remove('loading');
    elements.solve.querySelector('span').textContent = '开始复原';
    elements.solve.disabled = !validateFacelets(state, Cube.fromString).valid;
  }
});

elements.prev.addEventListener('click', goBack);
elements.next.addEventListener('click', goForward);
elements.play.addEventListener('click', () => {
  if (playing) {
    playing = false;
    updateTransport();
  } else playAll();
});

elements.moveStrip.addEventListener('click', async (event) => {
  const chip = event.target.closest('[data-step]');
  if (!chip || animating) return;
  playing = false;
  const target = Number(chip.dataset.step);
  while (stepIndex < target) await goForward();
  while (stepIndex > target) await goBack();
});

renderPalette();
renderNet();
updateValidation();
updateTransport();
