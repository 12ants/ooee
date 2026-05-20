# R3F + Vite Starter

React 18 + React Three Fiber + Three.js + Vite interactive starter template.

## Quick Start

```bash
npm install
npm run dev
```

## Scripts

| Command        | Description                       |
|----------------|-----------------------------------|
| `npm run dev`  | Start Vite dev server (port 5173) |
| `npm run build`| Production build to `dist/`       |
| `npm run preview` | Preview production build       |
| `npm run test` | Run Vitest test runner            |
| `npm run test:ui` | Run Vitest with UI             |
| `npm run test:coverage` | Run Vitest with coverage  |
| `npm run lint` | Run ESLint                        |
| `npm run typecheck` | Type-check with TypeScript   |

## Scaffold Configuration

The `scripts/setup.js` script runs automatically on `npm install` via the `prepare` hook.

On a fresh project, re-run it interactively with:

```bash
node scripts/setup.js
```

### Interactive Options

1. **Project preset** — vite (default), umi, ranvier, nextjs
2. **Test suite** — vitest + @testing-library/react + @testing-library/jest-dom
3. **Linter** — ESLint + Prettier
4. **TypeScript** — partial or strict mode

The script honours `SKIP_INTERACTIVE=true` and `CI=true` to run non-interactively.

## Project Structure

```
.
├── index.html
├── package.json
├── vite.config.js
├── .eslintrc.cjs
├── .prettierrc
├── .editorconfig
├── tsconfig.json
└── src/
    ├── main.jsx           # entry — React.StrictMode + createRoot
    ├── App.jsx            # root component — R3F Canvas + scene
    ├── App.css            # global reset styles
    ├── App.test.jsx       # smoke test (root renders)
    ├── components/
    │   ├── RotatingCube.jsx     # reusable R3F mesh
    │   └── RotatingCube.test.jsx
    ├── test/
    │   └── setup.js       # vitest + jest-dom setup
    └── __tests__/         # (created on demand)
```

## Dependencies

| Package | Purpose |
|---|---|
| `react` / `react-dom` | UI library |
| `three` | 3-D engine |
| `@react-three/fiber` | React reconciler for Three.js |
| `@react-three/drei` | Ecosystem helpers (`OrbitControls`, `Environment`, …) |
| `zustand` | Lightweight state store |
| `vite` | Build tool + dev server |
| `vitest` | Unit / component test runner |
| `happy-dom` | JSDOM-compatible test environment |
| `@testing-library/react` | React component testing utilities |
| `@testing-library/jest-dom` | Custom jest-dom matchers |
| `sass` | Sass/SCSS preprocessor (optional) |
| `eslint` | Linter (optional, via `setup.js`) |
| `prettier` | Code formatter (optional, via `setup.js`) |
| `typescript` | Type checker (optional, via `setup.js`) |
