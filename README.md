# Rubik's Cube Solver

<!-- repo-languages:start -->
English | [简体中文](README-zh-CN.md)
<!-- repo-languages:end -->

<!-- repo-badges:start -->
[![Node.js 24](https://img.shields.io/badge/Node.js-24-339933?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![pnpm 10.33.2](https://img.shields.io/badge/pnpm-10.33.2-F69220?style=flat-square&logo=pnpm&logoColor=white)](https://pnpm.io)
[![React 19.2.8](https://img.shields.io/badge/React-19.2.8-61DAFB?style=flat-square&logo=react&logoColor=white)](https://react.dev)
[![Three.js 0.185.1](https://img.shields.io/badge/Three.js-0.185.1-000000?style=flat-square&logo=threedotjs&logoColor=white)](https://threejs.org)
[![Vite 8.2.1](https://img.shields.io/badge/Vite-8.2.1-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev)
[![TypeScript 7.0.2](https://img.shields.io/badge/TypeScript-7.0.2-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Sass 1.102.0](https://img.shields.io/badge/Sass-1.102.0-CC6699?style=flat-square&logo=sass&logoColor=white)](https://sass-lang.com)
[![Test Coverage](https://img.shields.io/codecov/c/github/shenzhepei/rubiks-cube-solver?style=flat-square&logo=codecov)](https://codecov.io/gh/shenzhepei/rubiks-cube-solver)
[![License](https://img.shields.io/github/license/shenzhepei/rubiks-cube-solver?style=flat-square)](https://github.com/shenzhepei/rubiks-cube-solver/blob/HEAD/LICENSE)
[![Sponsor](https://img.shields.io/github/sponsors/shenzhepei?style=flat-square&logo=githubsponsors&label=Sponsor)](https://github.com/sponsors/shenzhepei)
<!-- repo-badges:end -->

An interactive React and TypeScript 3×3 Rubik's Cube editor and solver. Enter the color of every sticker, validate whether the state is physically reachable, and watch the solution play on a manipulable Three.js cube.

**[Open the live app](https://shenzhepei.github.io/rubiks-cube-solver/)**

![Rubik's Cube Solver interface](docs/app.webp)

## Features

- Complete English and Simplified Chinese interface with an English first-visit default and locally persisted choice
- Six-face 54-sticker editor with fixed center colors and live color counts
- Physical state validation for cubie uniqueness, orientation, and permutation parity
- Two-phase solving powered by the established `cubejs` solver in a Web Worker
- Three.js layer-turn animation with orbit, zoom, playback, stepping, and speed controls
- React state-driven interface styled with responsive SCSS
- Valid random scrambles for quick exploration
- Responsive desktop and mobile layouts

## Color convention

The editor uses the standard `URFDLB` facelet order: white on top, red on the right, green in front, yellow on the bottom, orange on the left, and blue at the back. Hold the cube with the white center facing up and the green center facing you when transcribing a physical cube.

## Development

Requires Node.js 24 or later and pnpm 10.33.2.

```bash
corepack enable
pnpm install
pnpm dev
```

Run the checks:

```bash
pnpm test:coverage
pnpm build
```

## Architecture

The React interface and Three.js renderer run on the main thread. Solver table initialization and search run in a Web Worker, keeping the scene responsive. TypeScript contracts cover cube state, renderer commands, and worker messages, while SCSS owns the responsive visual system. State validation happens before any solve request and checks the cubie representation derived by `cubejs`.

## License

[MIT](LICENSE)
