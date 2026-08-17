import { useTranslation } from 'react-i18next';
import type { Face, Move } from '../../cube-state';
import type { CubeSolverController } from './useCubeSolver';

interface CubeStageProps {
  solver: CubeSolverController;
}

export function CubeStage({ solver }: CubeStageProps) {
  const { t } = useTranslation();
  const stepLabel = solver.solving
    ? t('status.building')
    : solver.solution.length
      ? t('status.step', {
        current: Math.min(solver.stepIndex + 1, solver.solution.length),
        total: solver.solution.length,
      })
      : solver.hasSolved
        ? t('status.noMoves')
        : t('status.waiting');
  const move = solver.solution[solver.stepIndex];
  const moveLabel = solver.solving
    ? t('status.solving')
    : move
      ? formatMove(t, move)
      : solver.hasSolved
        ? t('status.solved')
        : t('status.ready');

  return (
    <section className="stage" aria-label={t('stage.aria')}>
      <div className="brand">
        <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
        <div><strong>{t('stage.brand')}</strong><span>{t('stage.product')}</span></div>
      </div>
      <div ref={solver.canvasHost} className="canvas-host" />
      <div className="stage-hud" aria-live="polite">
        <span>{stepLabel}</span>
        <strong>{moveLabel}</strong>
      </div>
      <div className="view-hint">{t('stage.hint')}</div>
    </section>
  );
}

function formatMove(t: (key: string) => string, move: Move): string {
  const suffix = move.endsWith('2')
    ? t('moves.half')
    : move.endsWith("'")
      ? t('moves.counterclockwise')
      : t('moves.clockwise');
  return `${t(`moves.${move[0] as Face}`)} ${suffix}`;
}
