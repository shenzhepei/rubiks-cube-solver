import {
  Check,
  ChevronLeft,
  ChevronRight,
  Languages,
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
import { useTranslation } from 'react-i18next';
import {
  FACE_META,
  FACE_ORDER,
  SOLVED_STATE,
  cloneState,
  countsFor,
  faceletsToColors,
  invertMove,
  parseMoves,
  validateFacelets,
  type CubeState,
  type Face,
  type Move,
} from './cube-state';
import { CubeVisualizer } from './cube-visualizer';
import type { AppLanguage } from './language';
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
  const { i18n, t } = useTranslation();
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

  const faceName = (face: Face): string => t(`faces.${face}`);
  const colorName = (face: Face): string => t(`colors.${face}`);
  const moveName = (move: Move): string => {
    const suffix = move.endsWith('2')
      ? t('moves.half')
      : move.endsWith("'")
        ? t('moves.counterclockwise')
        : t('moves.clockwise');
    return `${t(`moves.${move[0] as Face}`)} ${suffix}`;
  };

  const translatedValidation = (): string => {
    if (validation.code === 'count' && validation.face) {
      return t('validation.count', { face: faceName(validation.face), count: validation.count });
    }
    return t(`validation.${validation.code}`);
  };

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
      setSolveError(t('validation.unavailable'));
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
    ? t('status.building')
    : solution.length
      ? t('status.step', { current: Math.min(stepIndex + 1, solution.length), total: solution.length })
      : hasSolved
        ? t('status.noMoves')
        : t('status.waiting');
  const moveLabel = solving
    ? t('status.solving')
    : stepIndex < solution.length
      ? moveName(solution[stepIndex])
      : hasSolved
        ? t('status.solved')
        : t('status.ready');
  const validationMessage = solveError || translatedValidation();
  const validationInvalid = Boolean(solveError) || !validation.valid;

  return (
    <main className="workspace">
      <section className="stage" aria-label={t('stage.aria')}>
        <div className="brand">
          <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
          <div><strong>{t('stage.brand')}</strong><span>{t('stage.product')}</span></div>
        </div>
        <div ref={canvasHost} className="canvas-host" />
        <div className="stage-hud" aria-live="polite">
          <span>{stepLabel}</span>
          <strong>{moveLabel}</strong>
        </div>
        <div className="view-hint">{t('stage.hint')}</div>
      </section>

      <aside className="editor">
        <header className="editor-header">
          <div>
            <p className="eyebrow">{t('editor.eyebrow')}</p>
            <h1>{t('editor.title')}</h1>
          </div>
          <label className="language-switcher" title={t('language.label')}>
            <Languages aria-hidden="true" />
            <select
              aria-label={t('language.label')}
              value={i18n.language}
              onChange={(event) => void i18n.changeLanguage(event.target.value as AppLanguage)}
            >
              <option value="en">{t('language.english')}</option>
              <option value="zh-CN">{t('language.chinese')}</option>
            </select>
          </label>
          <button
            className="icon-button"
            title={t('editor.reset')}
            aria-label={t('editor.reset')}
            onClick={() => commitState(SOLVED_STATE)}
          >
            <RotateCcw />
          </button>
        </header>

        <section className="input-section" aria-labelledby="input-title">
          <div className="section-heading">
            <h2 id="input-title">{t('editor.instruction')}</h2>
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

          <div className="palette" aria-label={t('editor.palette')}>
            {FACE_ORDER.map((face) => (
              <button
                key={face}
                className={`swatch ${face === selectedColor ? 'selected' : ''}`}
                title={`${faceName(face)} · ${colorName(face)}`}
                aria-label={`${faceName(face)} · ${colorName(face)}`}
                aria-pressed={face === selectedColor}
                onClick={() => setSelectedColor(face)}
              >
                <span style={customProperty('--swatch', FACE_META[face].hex)} />
              </button>
            ))}
          </div>

          <div className="cube-net" aria-label={t('editor.net')}>
            {FACE_ORDER.map((face, faceIndex) => (
              <div key={face} className={`face face-${face.toLowerCase()}`}>
                <span className="face-label">{face} · {faceName(face)}</span>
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
                        aria-label={t('editor.sticker', { face: faceName(face), index: index + 1, color: colorName(color) })}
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
            <Shuffle /><span>{t('actions.scramble')}</span>
          </button>
          <button
            className={`primary-button ${solving ? 'loading' : ''}`}
            disabled={!validation.valid || solving}
            onClick={() => void handleSolve()}
          >
            <Sparkles /><span>{solving ? t('actions.calculating') : t('actions.solve')}</span>
          </button>
        </div>

        <section className="timeline" aria-label={t('timeline.aria')}>
          <div className="timeline-top">
            <div>
              <span className="timeline-label">{t('timeline.progress')}</span>
              <strong>{stepIndex} / {solution.length}</strong>
            </div>
            <label className="speed-control">{t('timeline.speed')}
              <input
                type="range"
                min="1"
                max="5"
                value={speed}
                aria-label={t('timeline.animationSpeed')}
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
                title={moveName(move)}
                onClick={(event) => void handleMoveClick(event)}
              >
                <span>{index + 1}</span>{move}
              </button>
            )) : (
              <span className="empty-moves">{hasSolved ? t('status.noMoves') : t('timeline.afterSolve')}</span>
            )}
          </div>

          <div className="transport">
            <button
              className="icon-button"
              title={t('timeline.previous')}
              aria-label={t('timeline.previous')}
              disabled={animating || stepIndex === 0}
              onClick={() => void goBack()}
            >
              <ChevronLeft />
            </button>
            <button
              className="play-button"
              title={playing ? t('timeline.pause') : t('timeline.play')}
              aria-label={playing ? t('timeline.pause') : t('timeline.play')}
              disabled={animating || solution.length === 0 || stepIndex >= solution.length}
              onClick={() => playing ? setPlayingState(false) : void playAll()}
            >
              {playing ? <Pause /> : <Play />}
            </button>
            <button
              className="icon-button"
              title={t('timeline.next')}
              aria-label={t('timeline.next')}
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
