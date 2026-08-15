import Cube from 'cubejs';

declare global {
  interface Window {
    Cube: typeof Cube;
  }
}

export {};
