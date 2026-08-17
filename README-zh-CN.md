# 3×3 魔方求解器

<!-- repo-languages:start -->
[English](README.md) | 简体中文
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

一个使用 React 与 TypeScript 构建的可交互 3×3 魔方录入与求解工具。逐格填写六个面的颜色，检查该状态在物理上是否可能，并在可操作的 Three.js 魔方上观看完整复原过程。

**[打开在线应用](https://shenzhepei.github.io/rubiks-cube-solver/)**

![3×3 魔方求解器界面](docs/app.webp)

## 功能

- 完整英文与简体中文界面；首次访问默认使用英文，主动选择会保存在本地
- 六面 54 色块录入，固定中心色并实时统计各颜色数量
- 检查块唯一性、朝向与置换奇偶性，识别物理上不可能的状态
- 使用成熟的 `cubejs` 两阶段求解器，并在 Web Worker 中运行
- Three.js 分层转动动画，支持旋转视角、缩放、播放、单步与速度控制
- 由 React 状态驱动并使用响应式 SCSS 样式的操作界面
- 一键生成合法随机打乱状态
- 适配桌面与移动端布局

## 颜色约定

录入器采用标准 `URFDLB` 面顺序：顶面白色、右面红色、前面绿色、底面黄色、左面橙色、后面蓝色。录入实体魔方时，请保持白色中心朝上、绿色中心朝向自己。

## 本地开发

需要 Node.js 24 或更高版本，以及 pnpm 10.33.2。

```bash
corepack enable
pnpm install
pnpm dev
```

运行检查：

```bash
pnpm test:coverage
pnpm build
```

## 架构

React 界面和 Three.js 渲染器运行在主线程。求解表初始化和搜索在 Web Worker 中运行，使场景保持流畅。TypeScript 类型覆盖魔方状态、渲染命令与 Worker 消息，SCSS 负责响应式视觉样式。每次求解前都会先验证状态，并检查 `cubejs` 解析出的块模型。

## 许可证

[MIT](LICENSE)
