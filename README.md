# Web DAW

A web-based digital audio workstation

## Why?

The goal of this project is to have fun with sound while learning about audio engineering and testing the limits of web browser performance.

## Tech Stack

| Area             | Technologies                                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------------- |
| Language         | TypeScript                                                                                        |
| Frontend         | React 19, Zustand (state management), Radix UI (accessible primitives), Tailwind CSS 4            |
| Audio            | Web Audio API via a custom `audio-engine` library (transport, scheduler, sampler instruments, FX) |
| Build / Monorepo | pnpm workspaces, Turborepo, Vite                                                                  |
| Testing          | Vitest, jsdom, hand-rolled `AudioContext` fakes                                                   |
| Code quality     | oxlint, Prettier (import sorting and Tailwind class plugins), Husky + lint-staged                 |
| CI               | GitHub Actions: format check, lint, typecheck, test and build on every PR, with Turborepo caching |
| Tooling          | SVGR + SVGO icon generation pipeline                                                              |

### Engineering highlights

- **Separated packages:** a framework-agnostic `audio-engine` library with no React dependency, consumed by the React `daw` app.
- **Tested audio code:** engine logic (scheduling, transport, tracks) is unit tested against fake `AudioContext` implementations.
- **Interactive timeline:** clips can be moved, resized and snapped to the beat grid, and edited in a per-clip piano roll.
- **Enforced quality gates:** formatting, linting, type checking, tests and builds run in CI and via pre-commit hooks.

See [architecture](./docs/ARCHITECTURE.md) for details.

## Quickstart

1. [Install pnpm](https://pnpm.io/installation)
2. Install project dependencies `pnpm install`
3. Run the dev server `pnpm dev`

For more see:

- [setup](./docs/SETUP.md)
- [architecture](./docs/ARCHITECTURE.md)
