import {
  Check,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import {
  type CSSProperties,
  type MouseEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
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
  type CubeState,
  type Face,
  type Move,
} from './cube-state';
import { CubeVisualizer } from './cube-visualizer';
import { SolverClient } from './solver-client';

const Cube = window.Cube;
const cubeFactory = (facelets: string) => Cube.fromString(facelets);

function customProperty(name: string, value: string): CSSProperties {
  return { [name]: value } as CSSProperties;
}

function makeScramble(): CubeState {
  const suffixes = ['', "'", '2'] as const;
  const moves: Move[] = [];
  while (moves.length < 22) {
    const face = FACE_ORDER[Math.floor(Math.random() * FACE_ORDER.length)];
    if (moves.at(-1)?.[0] === face) continue;
    const suffix = suffixes[Math.floor(Math.random() * suffixes.length)];
    moves.push(`${face}${suffix}` as Move);
  }
  const cube = Cube.fromString(SOLVED_STATE.join(''));
  cube.move(moves.join(' '));
  return faceletsToColors(cube.asString());
}

export function App() {
  const canvasHost = useRef<HTMLDivElement>(null);
  const visualizer = useRef<CubeVisualizer | null>(null);
  const solver = useRef<SolverClient | null>(null);
  const stepIndexRef = useRef(0);
  const playingRef = useRef(false);
  const animatingRef = useRef(false);

  const [cubeState, setCubeState] = useState<CubeState>(() => cloneState());
  const [selectedColor, setSelectedColor] = useState<Face>('U');
  const [solution, setSolution] = useState<Move[]>([]);
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [animating, setAnimating] = useState(false);
  const [solving, setSolving] = useState(false);
  const [hasSolved, setHasSolved] = useState(false);
  const [solveError, setSolveError] = useState('');
  const [speed, setSpeed] = useState(3);

  const validation = useMemo(
    () => validateFacelets(cubeState, cubeFactory),
    [cubeState],
  );
  const counts = useMemo(() => countsFor(cubeState), [cubeState]);

  useEffect(() => {
    if (!canvasHost.current) return undefined;
    const instance = new CubeVisualizer(canvasHost.current);
    visualizer.current = instance;
    instance.setState(cubeState);
    return () => {
      instance.dispose();
      visualizer.current = null;
    };
  }, []);

  useEffect(() => {
    const instance = new SolverClient();
    solver.current = instance;
    return () => {
      instance.dispose();
      solver.current = null;
    };
  }, []);

  useEffect(() => {
    visualizer.current?.setState(cubeState);
  }, [cubeState]);

  useEffect(() => {
    document.querySelector('.move-chip.active')?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'center',
    });
  }, [stepIndex]);

  const setPlayingState = useCallback((value: boolean): void => {
    playingRef.current = value;
    setPlaying(value);
  }, []);

  const setAnimatingState = useCallback((value: boolean): void => {
    animatingRef.current = value;
    setAnimating(value);
  }, []);

  const clearSolution = useCallback((): void => {
    setPlayingState(false);
    setSolution([]);
    stepIndexRef.current = 0;
    setStepIndex(0);
    setHasSolved(false);
    setSolveError('');
  }, [setPlayingState]);

  const commitState = useCallback((nextState: ReadonlyArray<Face>): void => {
    clearSolution();
    setCubeState(cloneState(nextState));
  }, [clearSolution]);

  const animationDuration = 820 - speed * 130;

  const goForward = useCallback(async (moves: Move[] = solution): Promise<void> => {
    const current = stepIndexRef.current;
    if (animatingRef.current || current >= moves.length || !visualizer.current) return;
    setAnimatingState(true);
    await visualizer.current.turn(moves[current], animationDuration);
    stepIndexRef.current = current + 1;
    setStepIndex(current + 1);
    setAnimatingState(false);
  }, [animationDuration, setAnimatingState, solution]);

  const goBack = useCallback(async (): Promise<void> => {
    const current = stepIndexRef.current;
    if (animatingRef.current || current <= 0 || !visualizer.current) return;
    setAnimatingState(true);
    await visualizer.current.turn(invertMove(solution[current - 1]), animationDuration);
    stepIndexRef.current = current - 1;
    setStepIndex(current - 1);
    setAnimatingState(false);
  }, [animationDuration, setAnimatingState, solution]);

  const playAll = useCallback(async (moves: Move[] = solution): Promise<void> => {
    if (!moves.length || stepIndexRef.current >= moves.length) return;
    setPlayingState(true);
    while (playingRef.current && stepIndexRef.current < moves.length) {
      await goForward(moves);
    }
    setPlayingState(false);
  }, [goForward, setPlayingState, solution]);

  const handleSticker = (index: number): void => {
    if (index % 9 === 4 || animatingRef.current) return;
    const nextState = cloneState(cubeState);
    nextState[index] = selectedColor;
    commitState(nextState);
  };

  const handleSolve = async (): Promise<void> => {
    if (!validation.valid || solving) return;
    setSolving(true);
    setSolveError('');
    setPlayingState(false);
    try {
      if (!solver.current) throw new Error('Solver worker is unavailable.');
      const moves = parseMoves(await solver.current.solve(cubeState.join('')));
      setSolution(moves);
      stepIndexRef.current = 0;
      setStepIndex(0);
      setHasSolved(true);
      visualizer.current?.setState(cubeState);
      if (moves.length) void playAll(moves);
    } catch {
      setSolveError('求解器无法处理此状态，请再次检查颜色。');
    } finally {
      setSolving(false);
    }
  };

  const handleMoveClick = async (event: MouseEvent<HTMLButtonElement>): Promise<void> => {
    if (animatingRef.current) return;
    setPlayingState(false);
    const target = Number(event.currentTarget.dataset.step);
    while (stepIndexRef.current < target) await goForward();
    while (stepIndexRef.current > target) await goBack();
  };

  const stepLabel = solving
    ? '正在构建求解表'
    : solution.length
      ? `步骤 ${Math.min(stepIndex + 1, solution.length)} / ${solution.length}`
      : hasSolved
        ? '无需转动'
        : '等待录入';
  const moveLabel = solving
    ? 'SOLVING'
    : stepIndex < solution.length
      ? formatMove(solution[stepIndex])
      : hasSolved
        ? '复原完成'
        : 'READY';
  const validationMessage = solveError || validation.message;
  const validationInvalid = Boolean(solveError) || !validation.valid;

  return (
    <main className="workspace">
      <section className="stage" aria-label="三维魔方">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
          <div><strong>复原轨迹</strong><span>CUBE SOLVER</span></div>
        </div>
        <div ref={canvasHost} className="canvas-host" />
        <div className="stage-hud" aria-live="polite">
          <span>{stepLabel}</span>
          <strong>{moveLabel}</strong>
        </div>
        <div className="view-hint">拖动旋转 · 滚轮缩放</div>
      </section>

      <aside className="editor">
        <header className="editor-header">
          <div>
            <p className="eyebrow">3 × 3 状态录入</p>
            <h1>还原你的魔方</h1>
          </div>
          <button
            className="icon-button"
            title="重置"
            aria-label="重置"
            onClick={() => commitState(SOLVED_STATE)}
          >
            <RotateCcw />
          </button>
        </header>

        <section className="input-section" aria-labelledby="input-title">
          <div className="section-heading">
            <h2 id="input-title">选择颜色，再点选色块</h2>
            <div className="count-summary">
              {FACE_ORDER.map((face) => (
                <span
                  key={face}
                  className={`mini-count ${counts[face] === 9 ? 'complete' : ''}`}
                  style={customProperty('--dot', FACE_META[face].hex)}
                >
                  {counts[face]}
                </span>
              ))}
            </div>
          </div>

          <div className="palette" aria-label="颜色选择">
            {FACE_ORDER.map((face) => (
              <button
                key={face}
                className={`swatch ${face === selectedColor ? 'selected' : ''}`}
                title={FACE_META[face].name}
                aria-label={FACE_META[face].name}
                aria-pressed={face === selectedColor}
                onClick={() => setSelectedColor(face)}
              >
                <span style={customProperty('--swatch', FACE_META[face].hex)} />
              </button>
            ))}
          </div>

          <div className="cube-net" aria-label="魔方六面展开图">
            {FACE_ORDER.map((face, faceIndex) => (
              <div key={face} className={`face face-${face.toLowerCase()}`}>
                <span className="face-label">{face} · {FACE_META[face].name}</span>
                <div className="face-grid">
                  {Array.from({ length: 9 }, (_, index) => {
                    const absoluteIndex = faceIndex * 9 + index;
                    const color = cubeState[absoluteIndex];
                    const center = index === 4;
                    return (
                      <button
                        key={absoluteIndex}
                        className={`sticker ${center ? 'center' : ''}`}
                        disabled={center}
                        aria-label={`${FACE_META[face].name}第 ${index + 1} 格，${FACE_META[color].color}`}
                        style={customProperty('--sticker', FACE_META[color].hex)}
                        onClick={() => handleSticker(absoluteIndex)}
                      />
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className={`validation ${validationInvalid ? 'invalid' : ''}`} role="status">
          <Check /><span>{validationMessage}</span>
        </div>

        <div className="action-row">
          <button className="secondary-button" onClick={() => commitState(makeScramble())}>
            <Shuffle /><span>随机打乱</span>
          </button>
          <button
            className={`primary-button ${solving ? 'loading' : ''}`}
            disabled={!validation.valid || solving}
            onClick={() => void handleSolve()}
          >
            <Sparkles /><span>{solving ? '正在计算' : '开始复原'}</span>
          </button>
        </div>

        <section className="timeline" aria-label="复原播放控制">
          <div className="timeline-top">
            <div>
              <span className="timeline-label">复原进度</span>
              <strong>{stepIndex} / {solution.length}</strong>
            </div>
            <label className="speed-control">速度
              <input
                type="range"
                min="1"
                max="5"
                value={speed}
                aria-label="动画速度"
                onChange={(event) => setSpeed(Number(event.target.value))}
              />
            </label>
          </div>

          <div className="move-strip">
            {solution.length ? solution.map((move, index) => (
              <button
                key={`${move}-${index}`}
                className={`move-chip ${index < stepIndex ? 'done' : ''} ${index === stepIndex ? 'active' : ''}`}
                data-step={index}
                title={formatMove(move)}
                onClick={(event) => void handleMoveClick(event)}
              >
                <span>{index + 1}</span>{move}
              </button>
            )) : (
              <span className="empty-moves">{hasSolved ? '无需转动' : '求解后显示步骤'}</span>
            )}
          </div>

          <div className="transport">
            <button
              className="icon-button"
              title="上一步"
              aria-label="上一步"
              disabled={animating || stepIndex === 0}
              onClick={() => void goBack()}
            >
              <ChevronLeft />
            </button>
            <button
              className="play-button"
              title={playing ? '暂停' : '播放'}
              aria-label={playing ? '暂停' : '播放'}
              disabled={animating || solution.length === 0 || stepIndex >= solution.length}
              onClick={() => playing ? setPlayingState(false) : void playAll()}
            >
              {playing ? <Pause /> : <Play />}
            </button>
            <button
              className="icon-button"
              title="下一步"
              aria-label="下一步"
              disabled={animating || stepIndex >= solution.length}
              onClick={() => void goForward()}
            >
              <ChevronRight />
            </button>
          </div>
        </section>
      </aside>
    </main>
  );
}
