import type { CubeModel } from './cube-state';

interface SolveRequest {
  id: number;
  facelets: string;
  libraryBase: string;
}

interface WorkerCubeStatic {
  fromString(facelets: string): CubeModel;
  initSolver(): void;
}

interface SolverWorkerScope {
  Cube: WorkerCubeStatic;
  importScripts(...urls: string[]): void;
  onmessage: ((event: MessageEvent<SolveRequest>) => void) | null;
  postMessage(message: { id: number; solution?: string; error?: string }): void;
}

const workerScope = self as unknown as SolverWorkerScope;
let ready = false;
let libraryBase = '';

function initialize(): void {
  if (ready) return;
  workerScope.importScripts(`${libraryBase}cube.js`, `${libraryBase}solve.js`);
  workerScope.Cube.initSolver();
  ready = true;
}

workerScope.onmessage = ({ data }): void => {
  try {
    libraryBase = data.libraryBase;
    initialize();
    const cube = workerScope.Cube.fromString(data.facelets);
    workerScope.postMessage({ id: data.id, solution: cube.solve() });
  } catch (error) {
    workerScope.postMessage({
      id: data.id,
      error: error instanceof Error ? error.message : '求解失败',
    });
  }
};
