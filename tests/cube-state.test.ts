import { describe, expect, it } from 'vitest';
import Cube from 'cubejs';
import {
  FACE_ORDER,
  SOLVED_STATE,
  cloneState,
  countsFor,
  faceletsToColors,
  formatMove,
  invertMove,
  parseMoves,
  validateFacelets,
} from '../src/cube-state';
import type { CubeFactory } from '../src/cube-state';

const makeCube: CubeFactory = (facelets) => Cube.fromString(facelets);

describe('cube state helpers', () => {
  it('creates independent solved states and color counts', () => {
    const state = cloneState();
    state[0] = 'R';
    expect(SOLVED_STATE[0]).toBe('U');
    expect(countsFor(SOLVED_STATE)).toEqual(Object.fromEntries(FACE_ORDER.map((face) => [face, 9])));
    expect(faceletsToColors('URFDLB')).toEqual(FACE_ORDER);
  });

  it('parses, labels, and inverts moves', () => {
    expect(parseMoves("R U2 F'")).toEqual(['R', 'U2', "F'"]);
    expect(parseMoves('  ')).toEqual([]);
    expect(invertMove('R')).toBe("R'");
    expect(invertMove("U'")).toBe('U');
    expect(invertMove('F2')).toBe('F2');
    expect(formatMove("B'")).toBe('后层 逆时针');
    expect(formatMove('D2')).toBe('底层 180°');
  });
});

describe('facelet validation', () => {
  it('accepts solved and reachable scrambled states', () => {
    expect(validateFacelets(SOLVED_STATE, makeCube)).toEqual({ valid: true, message: '魔方已经复原。' });
    const cube = makeCube(SOLVED_STATE.join(''));
    cube.move("R U R' U' F2");
    expect(validateFacelets(faceletsToColors(cube.asString()), makeCube)).toEqual({ valid: true, message: '状态有效，可以开始求解。' });
  });

  it('rejects incomplete, malformed, and incorrectly counted input', () => {
    expect(validateFacelets([], makeCube).valid).toBe(false);
    const countedWrong = cloneState();
    countedWrong[0] = 'R';
    expect(validateFacelets(countedWrong, makeCube).message).toContain('需要 9 块');
    expect(validateFacelets(Array(54).fill('U'), makeCube).valid).toBe(false);
  });

  it('rejects changed centers', () => {
    const state = cloneState();
    [state[4], state[13]] = [state[13], state[4]];
    expect(validateFacelets(state, makeCube).message).toContain('中心块');
  });

  it('rejects a single flipped edge', () => {
    const state = cloneState();
    [state[7], state[19]] = [state[19], state[7]];
    expect(validateFacelets(state, makeCube).message).toContain('棱块朝向');
  });

  it('rejects a single twisted corner', () => {
    const state = cloneState();
    [state[8], state[9], state[20]] = [state[20], state[8], state[9]];
    expect(validateFacelets(state, makeCube).message).toContain('角块朝向');
  });

  it('rejects permutation parity mismatches and malformed cube data', () => {
    const parityCube = makeCube(SOLVED_STATE.join(''));
    [parityCube.ep[0], parityCube.ep[1]] = [parityCube.ep[1], parityCube.ep[0]];
    expect(validateFacelets(faceletsToColors(parityCube.asString()), makeCube).message).toContain('奇偶性');
    expect(validateFacelets(SOLVED_STATE, () => { throw new Error('bad data'); }).valid).toBe(false);
  });

  it('rejects duplicate cubies', () => {
    const duplicateCube = makeCube(SOLVED_STATE.join(''));
    duplicateCube.cp[1] = duplicateCube.cp[0];
    expect(validateFacelets(SOLVED_STATE, () => duplicateCube).message).toContain('重复或缺失');
  });
});
