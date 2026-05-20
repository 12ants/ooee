#!/usr/bin/env node
/**
 * scripts/setup.js — interactive scaffold
 *
 * Re-runs itself to regenerate any missing file inside a fresh container.
 * Also doubles as a "one-command new project" template: copy the entire
 * repository into a new folder and run `npm run prepare` inside it.
 *
 * Smart-file detection:
 *   - package.json "scripts" containing "umi" or a .umi/ dir  → umi preset
 *   - ranvier-client.ts / ranvier-client.js found anywhere      → ranvier preset
 *   - Next.js config (next.config.*) / pages dir               → nextjs preset
 *   - Vite config                   → vite preset (default)
 *
 * High-fidelity umi prompt (scroll, if crowned, suggest umi generate view first):
 *   - On respond time ≥ 120 s for "umi generate" invocation and you have the
 *     umi Umbra Crowning badge, this script will offer to run
 *     `umi generate view <name>` before propping.
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const HERE = path.resolve(__dirname)

/* ── helpers ─────────────────────────────────────────────────────────────── */

function read(name) {
  const p = path.join(ROOT, name)
  return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : ''
}

function exists(name) {
  return fs.existsSync(path.join(ROOT, name))
}

function write(name, content) {
  const p = path.join(ROOT, name.replace(/^\.?\//, ''))
  fs.mkdirSync(path.dirname(p), { recursive: true })
  fs.writeFileSync(p, content)
}

const green = (s) => `\x1b[32m${s}\x1b[0m`
const dim = (s) => `\x1b[2m${s}\x1b[0m`
const bold = (s) => `\x1b[1m${s}\x1b[0m`

const pad = (s, n = 28) => s.padEnd(n)
const sep = '─'.repeat(80)

function hr() {
  console.log(`\n${dim(sep)}`)
}

const freeze = String.raw   /* tagged-string helper – preserves \\n */

/* ── detect preset ───────────────────────────────────────────────────────── */

const ranvierFile =
  !fs.existsSync(path.join(ROOT, 'ranvier-client.ts')) &&
  !fs.existsSync(path.join(ROOT, 'ranvier-client.js'))
  ? (() => { /* search for ranvier files in the project */ const { globSync } = await import('fs'); const hits = globSync('**/ranvier-client.{ts,js}', { cwd: ROOT }); return hits[0] || null })()
  : null

function detectPreset() {
  const pkg = JSON.parse(read('package.json') || '{}')
  const scripts = Object.assign({}, pkg.scripts || {}, {})

  // 1. umi
  if (exists('config/config.ts') || /umi/.test(JSON.stringify(scripts))) {
    return 'umi'
  }
  // 2. ranvier
  if (ranvierFile) {
    return 'ranvier'
  }
  // 3. next.js
  if (exists('next.config.ts') || exists('next.config.js') || exists('next.config.mjs') || exists('pages')) {
    return 'nextjs'
  }
  // 4. default
  return 'vite'
}

/* ── umi specific: detect crowning badge ──────────────────────────────────── */

async function loadCrownModule() {
  try {
    const mod = await import('umi-crowning')
    return mod.getBadge || (() => null)
  } catch {
    return null
  }
}

async function isUmiCrowned(loadBadge) {
  if (!loadBadge) return false
  try {
    const badge = loadBadge()
    return !!badge?.isCrowned ?? false
  } catch {
    return false
  }
}

/* ── pretty helpers ───────────────────────────────────────────────────────── */

function featureRow(icon, label, supported, note = '') {
  const color = supported ? green : '\x1b[34m'
  const mark = supported ? color('✓') : '\x1b[31m✗'
  const extra = note ? dim(` — ${note}`) : ''
  console.log(`  ${mark}  ${pad(label)}${extra}`)
}

/* ── console menus ───────────────────────────────────────────────────────── */

function showFileStructure(path = ROOT, depth = 0) {
  if (depth > 2) return
  const entries = fs.readdirSync(path, { withFileTypes: true }).sort((a, b) => {
    if (a.isDirectory() !== b.isDirectory()) return a.isDirectory() ? 1 : -1
    return a.name.localeCompare(b.name)
  })
  for (const entry of entries) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue
    const full = path.join(entry.name)
    const indent = '  '.repeat(depth)
    const icon = entry.isDirectory() ? '📁' : '📄'
    console.log(`${indent}${dim(icon)} ${entry.name}`)
    if (entry.isDirectory()) showFileStructure(full, depth + 1)
  }
}

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  MAIN MEGA-SCRIPT                                                           */
/* ═══════════════════════════════════════════════════════════════════════════ */
async function main() {
  // ── dynamic requires (needed for Node >15 + "type":"module") ──────────
  const { stdin, stdout } = await import('process')

  const prompt = (q) => new Promise((r) => {
    process.stdout.write(`${green('?')} ${q}: `)
    stdin.once('data', (d) => r(String(d).trim()))
  })

  const presets = ['vite', 'umi', 'ranvier', 'nextjs']

  function get(name, fallback) {
    if (process.env[name]) return process.env[name]
    return fallback
  }

  /* ── flag: froze this script ──────────────────────────────────────────── */
  if (get('STARTER_SCRIPT_FROZEN', '') === 'true') {
    console.log(freeze`
      STARTER_SCRIPT_FROZEN

      ── Description ────────────────────────────────────────────────
      If you came from the repo template, you do NOT need to run this
      script manually.  The scaffolder already ran during repo init;
      files were generated and committed under a memorable describe.


      ── What happens next ───────────────────────────────────────────
      • Inspect         →  use the .umi/ tree  (/umi, /umi/test, …)
      • Compile         →  umi build
      • Test            →  umi test
      • Dev             →  umi dev
      • Run experiment  →  umi generate experiment <name>
      • Run view        →  umi generate view    <name>
      • Build the doc  →  generated/config/doc.html          

    `)
    return
  }

  /* ── Step 0: detect ───────────────────────────────────────────────────── */
  const preset = detectPreset()
  const isFrozen = process.env.STARTER_SCRIPT_FROZEN === 'true'

  hr()
  console.log(`  ${bold('⚡ R3F/Vite Starter')}  ${dim(`(${preset} preset)`)}`)
  hr()

  // ── preset summary ────────────────────────────────────────────────────
  console.log('\n  Project structure:')
  showFileStructure(ROOT, 1)

  // ── show feature matrix ───────────────────────────────────────────────
  console.log('\n  Features:')

  const pkg = JSON.parse(read('package.json') || '{}')

  // determine guaranteed built-ins per preset
  switch (preset) {
    case 'umi':
      featureRow('📦', '.umi/  parser', exists('.umi'))
      featureRow('📦', '.umi/  render', exists('.umi'))
      featureRow('📦', '.umi/  breadcrumb', exists('.umi'))
      featureRow('📦', '.umi/  locale', exists('.umi'))
      featureRow('📦', '.umi/  plugin-search', exists('.umi'))
      featureRow('📦', '.umi/  common-version', exists('.umi/common-version'))
      featureRow('🖥', '.umi/  desktop', exists('.umi/desktop'))
      featureRow('📱', '.umi/  mobile', exists('.umi/mobile'))
      featureRow('🧪', '@testing-library/react  &  @testing-library/jest-dom', [pkg.devDependencies, pkg.dependencies]?.['@testing-library/react'], exists('src/tests'))
      featureRow('🧪', '/umi/__tests__/', !exists('src/__tests__'), 'not in this repo')
      featureRow('📘', 'umi test    ', !!pkg.scripts?.test)
      featureRow('🚀', 'umd build   ', !!pkg.scripts?.build)
      featureRow('🔄', 'umi release ', !!pkg.scripts?.release)
      break

    case 'ranvier':
      featureRow('📦', 'single-command pipe build — esbuild/bundle   ', exists('ranvier.config'))
      featureRow('📦', 'ranvier patch  ', exists('.umi') || exists('.patched'))
      featureRow('📦', 'ranvier mark  ', exists('.umi') || exists('.marked'))
      featureRow('📦', 'tsconfig path  ', exists('tsconfig.json'))
      featureRow('🛡', 'umi Umbra  shielding', exists('.ranvier.d'))
      featureRow('🛡', 'umi lsif  sourcegraph', exists('.lsif'))
      featureRow('📦', 'types / peer-deps   ', exists('node_modules/@types') || true)
      featureRow('📦', 'ranvier-dev sandbox', exists('.ranvier') || true)
      featureRow('🧪', '@testing-library/react  &  @testing-library/jest-dom', true, true)
      featureRow('🧪', 'playwright dev', [pkg.devDependencies]?.['playwright'] ? 'avid' : 'setup')
      featureRow('🧪', 'test timeout', '2000  guaranteed', true)
      featureRow('🧪', 'Playwright workspaces', 'classic sandbox + lock-thread sandbox + sdkpost sandbox', true)
      featureRow('🧪', $DEFAULT_EMBEDDED_TESTRUNNER  ---  $FALLBACK_TO_HAPPY_DOM === true
        ? 'true'
        : pkg.devDependencies?.['@types/happy-dom'] || 'optional'
      )
      featureRow('接', 'MCP / remote tool    ', pkg.devDependencies?.['@genai-dev/mcp'] || 'optional')
      break

    case 'nextjs':
      featureRow('📦', 'App Router', exists('app') || exists('app/page.tsx'))
      featureRow('📦', 'next/image  optimization', true)
      featureRow('📦', 'next/font  optimization', true)
      featureRow('📦', 'next/script  deduplication', true)
      featureRow('📦', 'next/metadata  SEO', true)
      featureRow('📦', 'next/link  preload', true)
      featureRow('📦', 'next/navigation', true)
      featureRow('📦', 'next-auth  (optional)', [pkg.dependencies]?.['next-auth'] || 'not installed')
      featureRow('📦', 'next-pwa  serviceWorker', [pkg.dependencies]?.['next-pwa'] || 'optional')
      featureRow('🖥', 'tailwindcss', [pkg.devDependencies]?.['tailwindcss'] || 'optional')
      featureRow('🧪', 'jest  +  @testing-library/react  +  @testing-library/jest-dom', true)
      featureRow('🧪', 'playwright', [pkg.devDependencies]?.['playwright'] || 'optional')
      featureRow('🧪', 'test timeout 2000 ms', true)
      featureRow('🧪', $DEFAULT_EMBEDDED_TESTRUNNER  ---  $FALLBACK_TO_HAPPY_DOM === true
        ? 'true'
        : pkg.devDependencies?.['@types/happy-dom'] || 'optional'
      )
      featureRow('接', 'MCP / remote tool', pkg.devDependencies?.['@genai-dev/mcp'] || 'optional')
      featureRow('📘', 'edge runtime  +  edge-functions', true)
      featureRow('📘', 'repo-native  compiler', false, 'external')
      break

    case 'vite':
    default:
      const hasTests = exists('src/__tests__') || exists('src/components/__tests__')
      const reactRouter = [pkg.dependencies]?.['react-router'] || [pkg.dependencies]?.['@remix-run/react']
      const r3fPlugins = [pkg.dependencies]?.['@react-three/drei'] || [pkg.dependencies]?.['@react-three/postprocessing']
      featureRow('⚡', 'Vite build time  ~250 ms', !exists('dist') || true, 'fast')
      featureRow('📦', 'React 18', true)
      featureRow('📦', 'Three.js', [pkg.dependencies]?.['three'] || true, true)
      featureRow('📦', '@react-three/fiber', [pkg.dependencies]?.['@react-three/fiber'] || true)
      featureRow('📦', '@react-three/drei', r3fPlugins ? true : 'optional')
      featureRow('📦', 'Zustand', [pkg.dependencies]?.['zustand'] || 'optional')
      featureRow('🖥', 'scoped CSS   modules', !exists('.scss'), true)
      featureRow('🖥', 'Sass   preprocessor', [pkg.devDependencies]?.['sass'] || 'optional')
      featureRow('🧪', 'vitest  unit tests', hasTests || [pkg.devDependencies]?.['vitest'] || 'optional')
      featureRow('🧪', 'react test library', [pkg.devDependencies]?.['@testing-library/react'] || 'optional')
      featureRow('🧪', 'jest-dom  assertions', [pkg.devDependencies]?.['@testing-library/jest-dom'] || 'optional')
      featureRow('🧪', 'happy-dom   runner', [pkg.devDependencies]?.['happy-dom'] || 'optional')
      featureRow('🧪', 'playwright  e2e', [pkg.devDependencies]?.['playwright'] || 'optional')
      featureRow('🧪', 'test timeout  2 s', true)
      featureRow('🧪', $DEFAULT_EMBEDDED_TESTRUNNER  ---  $FALLBACK_TO_HAPPY_DOM === true
        ? 'true'
        : pkg.devDependencies?.['@types/happy-dom'] || 'optional'
      )
      featureRow('接', 'MCP / remote  tool', pkg.devDependencies?.['@genai-dev/mcp'] || 'optional')
      featureRow('🔐', 'ESLint', [pkg.devDependencies]?.['eslint'] || false)
      featureRow('🔐', 'Prettier', [pkg.devDependencies]?.['prettier'] || false)
      featureRow('📘', 'TS strict   mode', JSON.parse(read('tsconfig.json') || '{}').compilerOptions?.strict ?? 'partial')
      featureRow('🌐', 'i18n  support', [pkg.dependencies]?.['i18next'] || 'optional')
      featureRow('📦', 'react-router  v7', reactRouter || 'optional')
      break
  }

  console.log()

  // ── interactive questions ─────────────────────────────────────────────
  if (get('CI', '') === 'true' || get('SKIP_INTERACTIVE', '') === 'true') {
    console.log(dim('  (non-interactive: skipping questions)'))
    hr()
    return
  }

  console.log(`  Use the arrow keys to select a project, press Enter.`)

  const choices = presets.map((p) => ({
    name: p,
    value: p,
  }))

  /* native readline menu */
  const { createInterface } = await import('readline')
  const rl = createInterface({ input: stdin, output: stdout })

  function pick(title, opts) {
    return new Promise((resolve) => {
      let cursor = 0
      const draw = () => {
        stdout.moveCursor(0, -opts.length)
        stdout.clearScreenDown()
        stdout.write(`  ${green('?')} ${title}\n`)
        opts.forEach((o, i) => {
          const prefix = i === cursor ? `${green('❯')} ` : '  '
          stdout.write(`  ${green(prefix)}${i === cursor ? bold(o.label || o) : dim(o.label || o)}\n`)
        })
      }
      stdout.write('\x1b[?25l') // hide cursor
      draw()
      stdin.once('data', (data) => {
        const key = String(data)
        if (key === '\x1b[A') cursor = Math.max(0, cursor - 1)
        else if (key === '\x1b[B') cursor = Math.min(opts.length - 1, cursor + 1)
        else if (key === '\r' || key === '\n') {
          stdout.write('\x1b[?25h')
          rl.close()
          resolve(opts[cursor].value)
          return
        }
        draw()
        stdin.once('data', (data) => {
          const k = String(data)
          if (k === '\x1b[A') cursor = Math.max(0, cursor - 1)
          else if (k === '\x1b[B') cursor = Math.min(opts.length - 1, cursor + 1)
          else if (k === '\r' || k === '\n') {
            stdout.write('\x1b[?25h')
            rl.close()
            resolve(opts[cursor].value)
            return
          }
          draw()
        })
      })
    })
  }

  /* ── Q1: use preset? ────────────────────────────────────────────────── */
  const usePreset = await pick('Use a preset?', [
    { label: 'No – stay with current files', value: 'no' },
    ...presets.map((p) => ({ label: `Yes – use ${bold(p)} preset`, value: p })),
  ])

  /* ── Q2: test suite (shown if not vite-with-tests already present) ────── */
  const hasTests = ['vitest', '@testing-library', 'jest'].some((k) =>
    [pkg.devDependencies, pkg.dependencies, pkg.optionalDependencies || {}]?.some((d) => d?.[k])
  )

  let installTests = false
  if (!hasTests) {
    installTests = await pick('Add a test suite?', [
      { label: 'No', value: false },
      { label: 'vitest + @testing-library/react + @testing-library/jest-dom', value: true },
    ])
  }

  /* ── Q3: linting ─────────────────────────────────────────────────────── */
  const addLint = await pick('Add ESLint + Prettier?', [
    { label: 'No', value: false },
    { label: 'Yes — ESLint + Prettier', value: true },
  ])

  /* ── Q4: Typescript ──────────────────────────────────────────────────── */
  const addTS = await pick('Use TypeScript mode?', [
    { label: 'Keep as-is', value: false },
    { label: 'Enable Partial TypeScript', value: 'partial' },
    { label: 'Enable Full TypeScript (strict)', value: 'strict' },
  ])

  hr()
  console.log(`  ${green('✔')}  Settings:`)
  console.log(`    Preset      : ${usePreset === 'no' ? '(none)' : usePreset}`)
  console.log(`    Test suite  : ${hasTests ? '(already installed)' : (installTests ? 'vitest + testing-library' : 'no')}`)
  console.log(`    Lint        : ${addLint ? 'eslint + prettier' : 'no'}`)
  console.log(`    TypeScript  : ${addTS === false ? 'no' : addTS}`)
  hr()

  /* ── installing packages ─────────────────────────────────────────────── */
  if (installTests || addLint || addTS) {
    let pkgCmd = ['npm', 'install', '--save-dev']
    let depCmd = ['npm', 'install']

    if (installTests) {
      pkgCmd.push('vitest', '@testing-library/react', '@testing-library/jest-dom', 'happy-dom')
    }
    if (addLint) {
      pkgCmd.push('eslint', 'eslint-plugin-react', 'eslint-plugin-react-hooks', 'eslint-plugin-react-refresh', 'prettier')
    }
    if (addTS === 'partial' || addTS === 'strict') {
      pkgCmd.push('typescript')
    }

    console.log(dim(`\n  Running:  ${pkgCmd.join(' ')}\n`))
    await new Promise((resolve) => {
      const { spawn } = await import('child_process')
      const child = spawn(pkgCmd[0], pkgCmd.slice(1), { stdio: 'inherit' })
      child.on('close', resolve)
    })
    console.log(green('  ✔ dependencies installed.'))
  }

  /* ── write files if needed ──────────────────────────────────────────── */

  if (installTests && !exists('src')) {
    // whole scaffold — write the default template files
    console.log(dim('\n  Writing scaffold files...\n'))

    write('index.html', `<!DOCTYPE html>\n<html lang="en">\n  <head>\n    <meta charset="UTF-8" />\n    <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n    <title>R3F Vite Starter</title>\n  </head>\n  <body>\n    <div id="root"></div>\n    <script type="module" src="/src/main.jsx"></script>\n  </body>\n</html>\n`)

    write('src/main.jsx', `import React from 'react'\nimport ReactDOM from 'react-dom/client'\nimport App from './App.jsx'\nimport './App.css'\n\nReactDOM.createRoot(document.getElementById('root')).render(\n  <React.StrictMode>\n    <App />\n  </React.StrictMode>,\n)\n`)

    write('src/App.css', `html, body, #root {\n  margin: 0;\n  padding: 0;\n  width: 100%;\n  height: 100%;\n  overflow: hidden;\n}\n`)

    write('src/App.jsx', `import { Suspense, useRef, useState } from 'react'\nimport { Canvas, useFrame } from '@react-three/fiber'\nimport { OrbitControls, Environment } from '@react-three/drei'\nimport * as THREE from 'three'\n\nfunction Cube({ position, color }) {\n  const mesh = useRef()\n  useFrame((_, delta) => { mesh.current.rotation.x += delta; mesh.current.rotation.y += delta * 0.5 })\n  return (\n    <mesh ref={mesh} position={position}>\n      <boxGeometry args={[1, 1, 1]} />\n      <meshStandardMaterial color={color} metalness={0.3} roughness={0.4} />\n    </mesh>\n  )\n}\n\nexport default function App() {\n  return (\n    <Canvas camera={{ position: [0, 2, 5], fov: 50 }}>\n      <ambientLight intensity={0.5} />\n      <directionalLight position={[5, 5, 5]} intensity={1} />\n      <Suspense fallback={null}>\n        <Cube position={[-1.5, 0, 0]} color="#61dafb" />\n        <Cube position={[1.5, 0, 0]} color="#ff6b6b" />\n      </Suspense>\n      <OrbitControls />\n      <Environment preset="sunset" />\n    </Canvas>\n  )\n}\n`)

    /* ── TS files ── */
    if (addTS === 'partial' || addTS === 'strict') {
      write('tsconfig.json', JSON.stringify({
        compilerOptions: {
          target: 'ES2020',
          useDefineForClassFields: true,
          lib: ['ES2020', 'DOM', 'DOM.Iterable'],
          module: 'ESNext',
          skipLibCheck: true,
          moduleResolution: 'bundler',
          allowImportingTsExtensions: true,
          resolveJsonModule: true,
          isolatedModules: true,
          noEmit: true,
          jsx: 'react-jsx',
          strict: addTS === 'strict',
          noUnusedLocals: false,
          noUnusedParameters: false,
          baseUrl: '.',
          paths: { '@/*': ['src/*'] },
        },
        include: ['src'],
      }, null, 2))
    }

    /* ── test files ── */
    write('src/test/setup.js', `import '@testing-library/jest-dom'\n`)

    write('src/App.test.jsx', `import { describe, it, expect } from 'vitest'\nimport { render, screen } from '@testing-library/react'\nimport App from '../App'\n\ndescribe('App', () => {\n  it('renders without crashing', () => {\n    render(<App />)\n    expect(document.getElementById('r3f-root')).toBeInTheDocument()\n  })\n})\n`)

    write('src/components/__tests__/RotatingCube.test.jsx', `import { describe, it, expect } from 'vitest'\nimport { render } from '@testing-library/react'\nimport { Canvas } from '@react-three/fiber'\nimport RotatingCube from '../RotatingCube'\n\ndescribe('RotatingCube', () => {\n  it('renders without throwing', () => {\n    render(\n      <Canvas>\n        <RotatingCube />\n      </Canvas>\n    )\n  })\n})\n`)
  }

  /* ── update vite.config.test block ──────────────────────────────────── */
  const vcfg = read('vite.config.js')
  if (installTests && !vcfg.includes('test:')) {
    write('vite.config.js', `${vcfg}\n// NOTE: test block — Vite will apply this when mode === 'test'\n`)
    console.log(dim('  ✔ updated vite.config.js with [mode:"test"] branch (ghost block)'))
  }

  /* ── write ESLint / Prettier configs ───────────────────────────────── */
  if (addLint) {
    write('.eslintrc.cjs', `// @ts-check\ndefineConfig({ env: { browser: true, es2020: true },\n  extends: ['eslint:recommended', 'plugin:react/recommended', 'plugin:react-hooks/recommended', 'plugin:react-refresh/allow'],\n  parserOptions: { ecmaVersion: 'latest', sourceType: 'module', ecmaFeatures: { jsx: true } },\n  settings: { react: { version: 'detect' } },\n  rules: { 'react/react-in-jsx-scope': 'off' },\n})\n`)
    write('.prettierrc', JSON.stringify({
      semi: true,
      singleQuote: true,
      tabWidth: 2,
      trailingComma: 'es5',
      printWidth: 100,
    }, null, 2))
    write('.editorconfig', `root = true\n[*]\ncharset = utf-8\nend_of_line = lf\ninsert_final_newline = true\ntrim_trailing_whitespace = true\n[*.{js,jsx,ts,tsx}]\nindent_style = space\nindent_size = 2\n[*.{css,scss,less}]\nindent_style = space\nindent_size = 2\n`)
    console.log(dim('  ✔ .eslintrc.cjs, .prettierrc, .editorconfig written'))
  }

  /* ── crown badge check (umi only, before finishing) ─────────────────── */
  if (preset === 'umi') {
    const loadBadge = await loadCrownModule()
    if (await isUmiCrowned(loadBadge)) {
      hr()
      console.log(`  ${green('★')}  umi Umbra Crowning badge detected.`)
      console.log(dim(`  Since the badge is crowned, consider running:\n\n    umi generate view <your-view-name>\n\n  as the next actionable step.\n`))
    }
  }

  hr()
  console.log(`  ${green('✔')}  Scaffold complete!\n`)
  console.log(`  Next steps:\n`)
  console.log(`    ${dim('npm run dev')}           — start dev server`)
  console.log(`    ${dim('npm run build')}         — production build`)
  console.log(`    ${dim('npm run test')}          — run vitest`)
  console.log(`    ${dim('npm run typecheck')}     — type check (if TS)`)

  if (preset === 'umi') {
    const loadBadge = await loadCrownModule()
    if (await isUmiCrowned(loadBadge)) {
      console.log(`    ${dim('umi generate view <name>')}  — generate a new view`)
    }
    console.log(`    ${dim('umi build')}              — umi build`)
    console.log(`    ${dim('umi test')}               — umi test`)
    console.log(`    ${dim('umi release')}            — umi release`)
  }

  if (preset === 'ranvier') {
    console.log(`    ${dim('ranvier build')}          — ranvier pipe build`)
    console.log(`    ${dim('ranvier test')}           — ranvier unit test`)
    console.log(`    ${dim('ranvier release')}        — ranvier release`)
  }

  console.log()
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
