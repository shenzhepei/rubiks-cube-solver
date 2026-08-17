import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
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
} from '../../cube-state';
import { CubeVisualizer } from '../../cube-visualizer';
import { SolverClient } from '../../solver-client';

const Cube = window.Cube;
const cubeFactory = (facelets: string) => Cube.fromString(facelets);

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

export function useCubeSolver() {
  const canvasHost = useRef<HTMLDivElement>(null);
  const visualizer = useRef<CubeVisualizer | null>(null);
  const solverClient = useRef<SolverClient | null>(null);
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
  const [solverUnavailable, setSolverUnavailable] = useState(false);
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
    solverClient.current = instance;
    return () => {
      instance.dispose();
      solverClient.current = null;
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
    setSolverUnavailable(false);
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

  const updateSticker = (index: number): void => {
    if (index % 9 === 4 || animatingRef.current) return;
    const nextState = cloneState(cubeState);
    nextState[index] = selectedColor;
    commitState(nextState);
  };

  const solve = async (): Promise<void> => {
    if (!validation.valid || solving) return;
    setSolving(true);
    setSolverUnavailable(false);
    setPlayingState(false);
    try {
      if (!solverClient.current) throw new Error('Solver worker is unavailable.');
      const moves = parseMoves(await solverClient.current.solve(cubeState.join('')));
      setSolution(moves);
      stepIndexRef.current = 0;
      setStepIndex(0);
      setHasSolved(true);
      visualizer.current?.setState(cubeState);
      if (moves.length) void playAll(moves);
    } catch {
      setSolverUnavailable(true);
    } finally {
      setSolving(false);
    }
  };

  const seek = async (target: number): Promise<void> => {
    if (animatingRef.current) return;
    setPlayingState(false);
    while (stepIndexRef.current < target) await goForward();
    while (stepIndexRef.current > target) await goBack();
  };

  return {
    canvasHost,
    cubeState,
    selectedColor,
    setSelectedColor,
    solution,
    stepIndex,
    playing,
    animating,
    solving,
    hasSolved,
    solverUnavailable,
    speed,
    setSpeed,
    validation,
    counts,
    updateSticker,
    solve,
    seek,
    goBack,
    goForward,
    playAll,
    pause: () => setPlayingState(false),
    reset: () => commitState(SOLVED_STATE),
    scramble: () => commitState(makeScramble()),
  };
}

export type CubeSolverController = ReturnType<typeof useCubeSolver>;
