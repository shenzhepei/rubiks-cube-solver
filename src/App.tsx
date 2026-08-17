import { CubeEditor } from './features/solver/CubeEditor';
import { CubeStage } from './features/solver/CubeStage';
import { useCubeSolver } from './features/solver/useCubeSolver';

export function App() {
  const solver = useCubeSolver();

  return (
    <main className="workspace">
      <CubeStage solver={solver} />
      <CubeEditor solver={solver} />
    </main>
  );
}
