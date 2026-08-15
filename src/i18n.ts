import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { languageStorageKey, resolveLanguage } from './language';

const en = {
  meta: {
    title: "Restore Path · 3×3 Rubik's Cube Solver",
    description: "Enter a 3×3 Rubik's Cube state, validate it, and watch a Three.js solution animation.",
  },
  language: { label: 'Language', english: 'English', chinese: '简体中文' },
  stage: { aria: '3D Rubik\'s Cube', brand: 'Restore Path', product: 'CUBE SOLVER', hint: 'Drag to orbit · Scroll to zoom' },
  status: { building: 'Building solver tables', step: 'Step {{current}} / {{total}}', noMoves: 'No moves needed', waiting: 'Waiting for input', solving: 'SOLVING', solved: 'SOLVED', ready: 'READY' },
  editor: { eyebrow: '3 × 3 STATE INPUT', title: 'Restore your cube', reset: 'Reset', instruction: 'Choose a color, then select stickers', palette: 'Color selection', net: 'Unfolded six-face cube', sticker: '{{face}} sticker {{index}}, {{color}}' },
  faces: { U: 'Top', R: 'Right', F: 'Front', D: 'Bottom', L: 'Left', B: 'Back' },
  colors: { U: 'White', R: 'Red', F: 'Green', D: 'Yellow', L: 'Orange', B: 'Blue' },
  validation: {
    incomplete: 'Enter all 54 stickers.',
    count: '{{face}} currently has {{count}} stickers; it needs 9.',
    centers: 'The six center stickers must keep their fixed face colors.',
    duplicate: 'Some corner or edge pieces are duplicated or missing. Check adjacent face colors.',
    corner: 'A corner orientation is impossible. Check its three colors.',
    edge: 'An edge orientation is impossible. Check its two colors.',
    parity: 'Corner and edge permutation parity do not match, so legal turns cannot produce this state.',
    solved: 'The cube is already solved.',
    valid: 'The state is valid and ready to solve.',
    illegal: 'The colors do not form a legal 3×3 cube.',
    unavailable: 'The solver could not process this state. Check the colors and try again.',
  },
  actions: { scramble: 'Random scramble', calculating: 'Calculating', solve: 'Solve cube' },
  timeline: { aria: 'Solution playback controls', progress: 'Solution progress', speed: 'Speed', animationSpeed: 'Animation speed', afterSolve: 'Moves appear after solving', previous: 'Previous move', pause: 'Pause', play: 'Play', next: 'Next move' },
  moves: { U: 'Top layer', R: 'Right layer', F: 'Front layer', D: 'Bottom layer', L: 'Left layer', B: 'Back layer', clockwise: 'clockwise', counterclockwise: 'counterclockwise', half: '180°' },
} as const;

type TranslationShape<T> = { [K in keyof T]: T[K] extends string ? string : TranslationShape<T[K]> };

const zhCN: TranslationShape<typeof en> = {
  meta: { title: '复原轨迹 · 3×3 魔方求解器', description: '录入 3×3 魔方颜色，验证状态并观看 Three.js 逐步复原动画。' },
  language: { label: '语言', english: 'English', chinese: '简体中文' },
  stage: { aria: '三维魔方', brand: '复原轨迹', product: 'CUBE SOLVER', hint: '拖动旋转 · 滚轮缩放' },
  status: { building: '正在构建求解表', step: '步骤 {{current}} / {{total}}', noMoves: '无需转动', waiting: '等待录入', solving: 'SOLVING', solved: '复原完成', ready: 'READY' },
  editor: { eyebrow: '3 × 3 状态录入', title: '还原你的魔方', reset: '重置', instruction: '选择颜色，再点选色块', palette: '颜色选择', net: '魔方六面展开图', sticker: '{{face}}第 {{index}} 格，{{color}}' },
  faces: { U: '顶面', R: '右面', F: '前面', D: '底面', L: '左面', B: '后面' },
  colors: { U: '白色', R: '红色', F: '绿色', D: '黄色', L: '橙色', B: '蓝色' },
  validation: { incomplete: '需要完整录入 54 个色块。', count: '{{face}}颜色当前为 {{count}} 块，需要 9 块。', centers: '六个中心块必须与各面的固定颜色一致。', duplicate: '存在重复或缺失的角块、棱块，请检查相邻面的颜色组合。', corner: '角块朝向不可能，请检查角块的三个颜色。', edge: '棱块朝向不可能，请检查棱块的两个颜色。', parity: '角块与棱块的置换奇偶性不一致，此状态无法由合法转动得到。', solved: '魔方已经复原。', valid: '状态有效，可以开始求解。', illegal: '颜色组合无法构成合法的 3×3 魔方。', unavailable: '求解器无法处理此状态，请再次检查颜色。' },
  actions: { scramble: '随机打乱', calculating: '正在计算', solve: '开始复原' },
  timeline: { aria: '复原播放控制', progress: '复原进度', speed: '速度', animationSpeed: '动画速度', afterSolve: '求解后显示步骤', previous: '上一步', pause: '暂停', play: '播放', next: '下一步' },
  moves: { U: '顶层', R: '右层', F: '前层', D: '底层', L: '左层', B: '后层', clockwise: '顺时针', counterclockwise: '逆时针', half: '180°' },
};

const storedLanguage = typeof window === 'undefined' ? null : window.localStorage.getItem(languageStorageKey);

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, 'zh-CN': { translation: zhCN } },
  lng: resolveLanguage(storedLanguage),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  initAsync: false,
});

function applyLanguage(language: string): void {
  if (typeof document === 'undefined') return;
  const resolved = resolveLanguage(language);
  document.documentElement.lang = resolved;
  document.title = i18n.t('meta.title');
  document.querySelector<HTMLMetaElement>('meta[name="description"]')?.setAttribute('content', i18n.t('meta.description'));
  window.localStorage.setItem(languageStorageKey, resolved);
}

i18n.on('languageChanged', applyLanguage);
applyLanguage(i18n.language);

export default i18n;
