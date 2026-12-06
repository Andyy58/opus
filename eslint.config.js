// ESLint flat config. Beyond the usual recommended sets, this file is where AGENTS.md § "Hard rules" 1, 2, 3, 5
// (in part), 7, 8 and 9 are enforced. Every custom message says how to fix the problem and where the rule is written
// down. If a rule here is wrong, raise it with the owner; do not weaken it to get past it.
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';
import astro from 'eslint-plugin-astro';
import { importX, createNodeResolver } from 'eslint-plugin-import-x';

const SRC = fileURLToPath(new URL('./src', import.meta.url));
const LAYERS = 'ARCHITECTURE.md § Layers';

// ── Layers ────────────────────────────────────────────────────────────────────────────────────────────────────────
// `target` is the importing file, `from` the imported one; `except` (relative to `from`) is what stays allowed.
const layer = (name, allowed, why) => ({
  target: `./src/${name}`,
  from: './src',
  except: allowed.map((l) => `./${l}`),
  message: `${why} Move the shared code down into an allowed layer, or pass it in as an argument. See ${LAYERS}.`,
});

const featureFolders = (() => {
  try {
    return readdirSync(`${SRC}/features`, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name);
  } catch {
    return [];
  }
})();

const zones = [
  layer('core', ['core'], 'core/ is pure and imports from no other layer.'),
  layer('content', ['core', 'content'], 'content/ may import only from core/.'),
  layer('platform', ['core', 'content', 'platform'], 'platform/ may import only from core/ and content/.'),
  layer('audio', ['core', 'content', 'platform', 'audio'], 'audio/ may import only from core/, content/, platform/.'),
  layer('stage', ['core', 'platform', 'stage'], 'stage/ may import only from core/ and platform/.'),
  layer(
    'features',
    ['core', 'content', 'platform', 'audio', 'stage', 'features'],
    'features/ may not import components/, layouts/ or pages/.',
  ),
  // Features never import each other; they share state through signals in core/ or platform/.
  ...featureFolders.map((name) => ({
    target: `./src/features/${name}`,
    from: './src/features',
    except: [`./${name}`],
    message: `features/${name} imports another feature. Features talk only through signals: put the shared state in a signal (core/signal.ts, exposed from platform/ or audio/) and subscribe to it. See ${LAYERS}.`,
  })),
  {
    target: ['core', 'content', 'platform', 'stage', 'features', 'components', 'layouts', 'pages'].map(
      (l) => `./src/${l}`,
    ),
    from: './src/audio',
    except: ['./index.ts'],
    message: `Import audio only through its facade: \`import { … } from '@/audio'\`, never '@/audio/<file>'. If the facade lacks what you need, add it to src/audio/index.ts. See ${LAYERS} and § Music.`,
  },
  {
    target: ['core', 'content', 'platform', 'audio', 'features', 'components', 'layouts', 'pages'].map(
      (l) => `./src/${l}`,
    ),
    from: './src/stage',
    except: ['./index.ts'],
    message: `Import the stage only through its index: \`import { … } from '@/stage'\`, never '@/stage/<file>'. If the index lacks what you need, export it from src/stage/index.ts. See ${LAYERS}.`,
  },
  {
    target: './src',
    from: ['./tools', './scripts', './reference'],
    message: `src/ never imports tools/ (build time), scripts/ (repo checks) or reference/ (the frozen prototype). Rewrite what you need inside src/. See ${LAYERS}.`,
  },
];

// ── Restricted globals ───────────────────────────────────────────────────────────────────────────────────────────
// ESLint replaces (does not merge) a rule's options when several config objects match a file, so each group of files
// below gets its complete list, from general to specific; the last matching block wins.
const msg = {
  audio: `Only src/audio/ may create audio contexts. Make sound through the facade: \`import { music } from '@/audio'\`. See AGENTS.md § Hard rules 2 and ARCHITECTURE.md § Music.`,
  raf: `requestAnimationFrame is called only in src/platform/frame.ts. Register instead: \`onFrame((dt) => …, element)\` from '@/platform/frame'. See AGENTS.md § Hard rules 3 and ARCHITECTURE.md § Frame loop.`,
  storage: `localStorage is used only by src/platform/prefs.ts. Use getPref/setPref from '@/platform/prefs' (add a key to Prefs if needed). See ARCHITECTURE.md § Layers (platform).`,
  interval: `No polling timers. React to a signal (core/signal.ts) or run per frame with onFrame from '@/platform/frame'. The one permitted interval is the audio look-ahead in src/audio/scheduler.ts. See AGENTS.md § Hard rules 3 and ARCHITECTURE.md § Music.`,
  soundLibrary: `Sound libraries are used only inside src/audio/instruments/, each wrapped as an Instrument (src/audio/instrument.ts). Make sound through the facade: \`import { music } from '@/audio'\`; to use another library, add a file in src/audio/instruments/. See AGENTS.md § Hard rules 2 and ARCHITECTURE.md § Music.`,
  midi: `The browser never parses MIDI: .mid files are converted at build time by tools/midi/. Import the piece's notes instead (\`notes: () => import('./<id>.mid')\` in its src/content/pieces/<id>.ts). See ARCHITECTURE.md § Music.`,
  telemetry: `Only src/platform/telemetry.ts may touch the analytics global (umami). Record events centrally in src/features/telemetry/ with \`track(event, props)\` from '@/platform/telemetry' (add the event to its Events type first); properties are ids and enumerations only. See AGENTS.md § Hard rules 9 and ARCHITECTURE.md § Telemetry.`,
  core: `core/ is pure: no DOM, window, storage, audio or timers. Take what you need from the outside world as an argument and let platform/ or a feature supply it. See AGENTS.md § Hard rules 8 and ARCHITECTURE.md § Layers.`,
};
const groups = {
  audio: ['AudioContext', 'webkitAudioContext', 'OfflineAudioContext'],
  raf: ['requestAnimationFrame', 'cancelAnimationFrame'],
  storage: ['localStorage'],
  interval: ['setInterval'],
  core: [
    ...['window', 'document', 'navigator', 'localStorage', 'sessionStorage', 'location', 'history'],
    ...['AudioContext', 'webkitAudioContext', 'OfflineAudioContext', 'requestAnimationFrame', 'cancelAnimationFrame'],
    ...['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'requestIdleCallback', 'matchMedia'],
  ],
};
const restrict = (...names) => {
  const list = names.flatMap((g) => groups[g].map((name) => ({ g, name })));
  const seen = new Set();
  const unique = list.filter(({ name }) => !seen.has(name) && seen.add(name));
  return {
    'no-restricted-globals': ['error', ...unique.map(({ g, name }) => ({ name, message: msg[g] }))],
    // The same names reached through a global object (window.AudioContext, globalThis.localStorage, …).
    'no-restricted-properties': [
      'error',
      ...['window', 'globalThis', 'self'].flatMap((object) =>
        unique.map(({ g, name }) => ({ object, property: name, message: msg[g] })),
      ),
    ],
  };
};
const SRC_CODE = ['src/**/*.ts', 'src/**/*.astro'];
// Packages that make sound. Only src/audio/instruments/ may import them (rule 2).
const SOUND_LIBRARIES = ['smplr', 'tone', 'howler', 'soundfont-player', 'spessasynth_lib'];

// ── User-facing literals ─────────────────────────────────────────────────────────────────────────────────────────
const WORDY = String.raw`/\p{L}.*\p{L}/u`;
const TEXT_PROPS = '/^(textContent|innerText|innerHTML|outerHTML|title|ariaLabel|placeholder|alt)$/';
const i18nMessage = `User-facing text must come from the dictionaries. Add the words to src/content/i18n/en.ts and zh.ts, then use t('key') from '@/platform/i18n' (or mark the element with data-i18n). If this string is truly not prose, disable with a reason: \`// eslint-disable-next-line no-restricted-syntax -- i18n-ok: <reason>\`. See AGENTS.md § Hard rules 5 and ARCHITECTURE.md § Languages.`;
const i18nSelectors = [
  `AssignmentExpression[left.property.name=${TEXT_PROPS}] > Literal.right[value=${WORDY}]`,
  `AssignmentExpression[left.property.name=${TEXT_PROPS}] > TemplateLiteral.right > TemplateElement[value.raw=${WORDY}]`,
  `CallExpression[callee.property.name='setAttribute'][arguments.0.value=/^(aria-label|aria-description|title|alt|placeholder)$/] > Literal:nth-child(2)[value=${WORDY}]`,
  `CallExpression[callee.property.name='setAttribute'][arguments.0.value=/^(aria-label|aria-description|title|alt|placeholder)$/] > TemplateLiteral:nth-child(2) > TemplateElement[value.raw=${WORDY}]`,
].map((selector) => ({ selector, message: i18nMessage }));

// ── File size ────────────────────────────────────────────────────────────────────────────────────────────────────
// Core max-lines cannot carry a custom message, so this local rule counts the same thing (lines holding code, not
// blank lines or comment-only lines) and says what to do about it.
const opus = {
  rules: {
    // no-restricted-imports does not see `import('x')`; this does, with the same { name, message } entries.
    'no-restricted-dynamic-imports': {
      meta: { type: 'problem', schema: [{ type: 'array' }], messages: { restricted: '{{message}}' } },
      create(context) {
        const entries = context.options[0] ?? [];
        return {
          ImportExpression(node) {
            const source = node.source.type === 'Literal' ? String(node.source.value) : null;
            const hit = source && entries.find(({ name }) => source === name || source.startsWith(`${name}/`));
            if (hit) context.report({ node, messageId: 'restricted', data: { message: hit.message } });
          },
        };
      },
    },
    // The analytics global, however it is reached: `umami`, `window.umami`, `globalThis['umami']`, a cast, a key.
    'no-analytics-global': {
      meta: { type: 'problem', schema: [], messages: { global: msg.telemetry } },
      create(context) {
        const report = (node) => context.report({ node, messageId: 'global' });
        return {
          'Identifier[name="umami"]': report,
          'MemberExpression[computed=true] > Literal.property[value="umami"]': report,
        };
      },
    },
    'max-lines': {
      meta: {
        type: 'suggestion',
        schema: [{ type: 'integer', minimum: 1 }],
        messages: {
          tooLong:
            'This file has {{count}} lines of code; the limit is {{max}}. Split it by responsibility (one module per job, e.g. state vs. drawing vs. wiring), not by cutting at line {{max}}. Long data and dictionaries belong in src/content/, which is exempt. See AGENTS.md § Hard rules 7.',
        },
      },
      create(context) {
        const max = context.options[0] ?? 300;
        return {
          'Program:exit'(node) {
            const lines = new Set();
            for (const token of context.sourceCode.ast.tokens ?? []) {
              for (let l = token.loc.start.line; l <= token.loc.end.line; l++) lines.add(l);
            }
            if (lines.size > max) {
              context.report({
                node,
                loc: { line: 1, column: 0 },
                messageId: 'tooLong',
                data: { count: lines.size, max },
              });
            }
          },
        };
      },
    },
  },
};

const restrictedPackages = [
  ...SOUND_LIBRARIES.map((name) => ({ name, message: msg.soundLibrary })),
  { name: 'midi-file', message: msg.midi },
];

export default defineConfig(
  { ignores: ['dist/', '.astro/', 'reference/', 'node_modules/', 'public/'] },
  { linterOptions: { reportUnusedDisableDirectives: 'error' } },
  ...tseslint.configs.recommended,
  ...astro.configs.recommended,
  {
    files: ['**/*.{js,mjs,ts}'],
    languageOptions: { globals: { console: 'readonly', process: 'readonly', URL: 'readonly' } },
  },

  // Rule 1: layers.
  {
    files: SRC_CODE,
    plugins: { 'import-x': importX },
    settings: {
      'import-x/extensions': ['.ts', '.js', '.astro'],
      'import-x/resolver-next': [
        createNodeResolver({ extensions: ['.ts', '.js', '.mjs', '.astro', '.json'], alias: { '@': [SRC] } }),
      ],
    },
    rules: { 'import-x/no-restricted-paths': ['error', { zones }] },
  },

  // Rule 2: sound libraries are used only by the instruments that wrap them (static and dynamic imports alike).
  {
    files: SRC_CODE,
    ignores: ['src/audio/instruments/**'],
    plugins: { opus },
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: restrictedPackages,
          patterns: [{ group: SOUND_LIBRARIES.map((name) => `${name}/*`), message: msg.soundLibrary }],
        },
      ],
      'opus/no-restricted-dynamic-imports': ['error', restrictedPackages],
    },
  },

  // Rules 2, 3, 8: who may touch which browser API.
  { files: SRC_CODE, rules: restrict('audio', 'raf', 'storage', 'interval') },
  { files: ['src/audio/**'], rules: restrict('raf', 'storage', 'interval') },
  { files: ['src/audio/scheduler.ts'], rules: restrict('raf', 'storage') },
  { files: ['src/platform/frame.ts'], rules: restrict('audio', 'storage', 'interval') },
  { files: ['src/platform/prefs.ts'], rules: restrict('audio', 'raf', 'interval') },
  { files: ['src/core/**'], rules: restrict('core') },

  // Rule 9: the analytics global is touched only by the telemetry platform module.
  {
    files: SRC_CODE,
    ignores: ['src/platform/telemetry.ts'],
    plugins: { opus },
    rules: { 'opus/no-analytics-global': 'error' },
  },

  // Rule 5: no prose literals written into the DOM from code.
  {
    files: ['src/features/**/*.ts', 'src/stage/**/*.ts', 'src/audio/**/*.ts'],
    rules: { 'no-restricted-syntax': ['error', ...i18nSelectors] },
  },

  // Rule 7: small files. Dictionaries and data in content/ are allowed to be long.
  {
    files: SRC_CODE,
    ignores: ['src/content/**'],
    plugins: { opus },
    rules: { 'opus/max-lines': ['error', 300] },
  },
);
