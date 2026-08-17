import { Check, Languages, RotateCcw, Shuffle, Sparkles } from 'lucide-react';
import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { FACE_META, FACE_ORDER, type Face } from '../../cube-state';
import type { AppLanguage } from '../../language';
import { SolutionTimeline } from './SolutionTimeline';
import type { CubeSolverController } from './useCubeSolver';

interface CubeEditorProps {
  solver: CubeSolverController;
}

export function CubeEditor({ solver }: CubeEditorProps) {
  const { i18n, t } = useTranslation();
  const faceName = (face: Face): string => t(`faces.${face}`);
  const colorName = (face: Face): string => t(`colors.${face}`);
  const validationMessage = solver.solverUnavailable
    ? t('validation.unavailable')
    : solver.validation.code === 'count' && solver.validation.face
      ? t('validation.count', {
        face: faceName(solver.validation.face),
        count: solver.validation.count,
      })
      : t(`validation.${solver.validation.code}`);
  const validationInvalid = solver.solverUnavailable || !solver.validation.valid;

  return (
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
          onClick={solver.reset}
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
                className={`mini-count ${solver.counts[face] === 9 ? 'complete' : ''}`}
                style={customProperty('--dot', FACE_META[face].hex)}
              >
                {solver.counts[face]}
              </span>
            ))}
          </div>
        </div>

        <div className="palette" aria-label={t('editor.palette')}>
          {FACE_ORDER.map((face) => (
            <button
              key={face}
              className={`swatch ${face === solver.selectedColor ? 'selected' : ''}`}
              title={`${faceName(face)} · ${colorName(face)}`}
              aria-label={`${faceName(face)} · ${colorName(face)}`}
              aria-pressed={face === solver.selectedColor}
              onClick={() => solver.setSelectedColor(face)}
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
                  const color = solver.cubeState[absoluteIndex];
                  const center = index === 4;
                  return (
                    <button
                      key={absoluteIndex}
                      className={`sticker ${center ? 'center' : ''}`}
                      disabled={center}
                      aria-label={t('editor.sticker', {
                        face: faceName(face),
                        index: index + 1,
                        color: colorName(color),
                      })}
                      style={customProperty('--sticker', FACE_META[color].hex)}
                      onClick={() => solver.updateSticker(absoluteIndex)}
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
        <button className="secondary-button" onClick={solver.scramble}>
          <Shuffle /><span>{t('actions.scramble')}</span>
        </button>
        <button
          className={`primary-button ${solver.solving ? 'loading' : ''}`}
          disabled={!solver.validation.valid || solver.solving}
          onClick={() => void solver.solve()}
        >
          <Sparkles />
          <span>{solver.solving ? t('actions.calculating') : t('actions.solve')}</span>
        </button>
      </div>

      <SolutionTimeline solver={solver} />
    </aside>
  );
}

function customProperty(name: string, value: string): CSSProperties {
  return { [name]: value } as CSSProperties;
}
