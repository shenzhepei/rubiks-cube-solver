declare module 'cubejs' {
  import type { CubeModel } from './cube-state';

  export default class Cube implements CubeModel {
    cp: number[];
    co: number[];
    ep: number[];
    eo: number[];

    static fromString(facelets: string): Cube;
    static initSolver(): void;

    asString(): string;
    isSolved(): boolean;
    move(sequence: string): void;
    solve(): string;
  }
}
