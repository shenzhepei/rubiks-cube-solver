import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Face, Move } from '../../cube-state';
import type { CubeSolverController } from './useCubeSolver';

interface SolutionTimelineProps {
  solver: CubeSolverController;
}

export function SolutionTimeline({ solver }: SolutionTimelineProps) {
  const { t } = useTranslation();
  const moveName = (move: Move): string => {
    const suffix = move.endsWith('2')
      ? t('moves.half')
      : move.endsWith("'")
        ? t('moves.counterclockwise')
        : t('moves.clockwise');
    return `${t(`moves.${move[0] as Face}`)} ${suffix}`;
  };

  return (
    <section className="timeline" aria-label={t('timeline.aria')}>
      <div className="timeline-top">
        <div>
          <span className="timeline-label">{t('timeline.progress')}</span>
          <strong>{solver.stepIndex} / {solver.solution.length}</strong>
        </div>
        <label className="speed-control">{t('timeline.speed')}
          <input
            type="range"
            min="1"
            max="5"
            value={solver.speed}
            aria-label={t('timeline.animationSpeed')}
            onChange={(event) => solver.setSpeed(Number(event.target.value))}
          />
        </label>
      </div>

      <div className="move-strip">
        {solver.solution.length ? solver.solution.map((move, index) => (
          <button
            key={`${move}-${index}`}
            className={`move-chip ${index < solver.stepIndex ? 'done' : ''} ${index === solver.stepIndex ? 'active' : ''}`}
            title={moveName(move)}
            onClick={() => void solver.seek(index)}
          >
            <span>{index + 1}</span>{move}
          </button>
        )) : (
          <span className="empty-moves">
            {solver.hasSolved ? t('status.noMoves') : t('timeline.afterSolve')}
          </span>
        )}
      </div>

      <div className="transport">
        <button
          className="icon-button"
          title={t('timeline.previous')}
          aria-label={t('timeline.previous')}
          disabled={solver.animating || solver.stepIndex === 0}
          onClick={() => void solver.goBack()}
        >
          <ChevronLeft />
        </button>
        <button
          className="play-button"
          title={solver.playing ? t('timeline.pause') : t('timeline.play')}
          aria-label={solver.playing ? t('timeline.pause') : t('timeline.play')}
          disabled={solver.animating || solver.solution.length === 0 || solver.stepIndex >= solver.solution.length}
          onClick={() => solver.playing ? solver.pause() : void solver.playAll()}
        >
          {solver.playing ? <Pause /> : <Play />}
        </button>
        <button
          className="icon-button"
          title={t('timeline.next')}
          aria-label={t('timeline.next')}
          disabled={solver.animating || solver.stepIndex >= solver.solution.length}
          onClick={() => void solver.goForward()}
        >
          <ChevronRight />
        </button>
      </div>
    </section>
  );
}
