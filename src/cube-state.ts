export const FACE_ORDER = ['U', 'R', 'F', 'D', 'L', 'B'] as const;

export type Face = (typeof FACE_ORDER)[number];
export type CubeState = Face[];
export type Move = `${Face}${'' | "'" | '2'}`;

export interface CubeModel {
  cp: number[];
  co: number[];
  ep: number[];
  eo: number[];
  asString(): string;
  isSolved(): boolean;
  move(sequence: string): void;
  solve(): string;
}

export interface CubeStatic {
  fromString(facelets: string): CubeModel;
  initSolver(): void;
}

export type CubeFactory = (facelets: string) => CubeModel;

export interface ValidationResult {
  valid: boolean;
  message: string;
}

export const FACE_META: Record<Face, { name: string; color: string; hex: string }> = {
  U: { name: '顶面', color: '白色', hex: '#f3f0e8' },
  R: { name: '右面', color: '红色', hex: '#d94343' },
  F: { name: '前面', color: '绿色', hex: '#23a66f' },
  D: { name: '底面', color: '黄色', hex: '#f3c744' },
  L: { name: '左面', color: '橙色', hex: '#ed7d31' },
  B: { name: '后面', color: '蓝色', hex: '#3777d0' },
};

export const SOLVED_STATE: CubeState = FACE_ORDER.flatMap((face) => Array<Face>(9).fill(face));

export function cloneState(state: ReadonlyArray<Face> = SOLVED_STATE): CubeState {
  return [...state];
}

export function countsFor(state: ReadonlyArray<Face>): Record<Face, number> {
  return Object.fromEntries(
    FACE_ORDER.map((face) => [face, state.filter((item) => item === face).length]),
  ) as Record<Face, number>;
}

function permutationParity(permutation: ReadonlyArray<number>): number {
  let inversions = 0;
  for (let i = 0; i < permutation.length; i += 1) {
    for (let j = i + 1; j < permutation.length; j += 1) {
      if (permutation[i] > permutation[j]) inversions += 1;
    }
  }
  return inversions % 2;
}

export function validateFacelets(
  state: ReadonlyArray<Face>,
  cubeFactory: CubeFactory,
): ValidationResult {
  if (!Array.isArray(state) || state.length !== 54) {
    return { valid: false, message: '需要完整录入 54 个色块。' };
  }

  const counts = countsFor(state);
  const incorrect = FACE_ORDER.find((face) => counts[face] !== 9);
  if (incorrect) {
    return {
      valid: false,
      message: `${FACE_META[incorrect].name}颜色当前为 ${counts[incorrect]} 块，需要 9 块。`,
    };
  }

  const centersValid = FACE_ORDER.every((face, index) => state[index * 9 + 4] === face);
  if (!centersValid) {
    return { valid: false, message: '六个中心块必须与各面的固定颜色一致。' };
  }

  try {
    const cube = cubeFactory(state.join(''));
    const cornerSet = new Set(cube.cp);
    const edgeSet = new Set(cube.ep);
    if (cornerSet.size !== 8 || edgeSet.size !== 12) {
      return { valid: false, message: '存在重复或缺失的角块、棱块，请检查相邻面的颜色组合。' };
    }
    if (cube.co.reduce((sum, value) => sum + value, 0) % 3 !== 0) {
      return { valid: false, message: '角块朝向不可能，请检查角块的三个颜色。' };
    }
    if (cube.eo.reduce((sum, value) => sum + value, 0) % 2 !== 0) {
      return { valid: false, message: '棱块朝向不可能，请检查棱块的两个颜色。' };
    }
    if (permutationParity(cube.cp) !== permutationParity(cube.ep)) {
      return { valid: false, message: '角块与棱块的置换奇偶性不一致，此状态无法由合法转动得到。' };
    }
    return {
      valid: true,
      message: cube.isSolved() ? '魔方已经复原。' : '状态有效，可以开始求解。',
    };
  } catch {
    return { valid: false, message: '颜色组合无法构成合法的 3×3 魔方。' };
  }
}

export function faceletsToColors(facelets: string): CubeState {
  return [...facelets] as Face[];
}

export function parseMoves(sequence: string): Move[] {
  return (sequence.trim() ? sequence.trim().split(/\s+/) : []) as Move[];
}

export function invertMove(move: Move): Move {
  if (move.endsWith('2')) return move;
  return (move.endsWith("'") ? move.slice(0, -1) : `${move}'`) as Move;
}

export function formatMove(move: Move): string {
  const faceNames: Record<Face, string> = {
    U: '顶层',
    R: '右层',
    F: '前层',
    D: '底层',
    L: '左层',
    B: '后层',
  };
  const suffix = move.endsWith('2') ? ' 180°' : move.endsWith("'") ? ' 逆时针' : ' 顺时针';
  return `${faceNames[move[0] as Face]}${suffix}`;
}
