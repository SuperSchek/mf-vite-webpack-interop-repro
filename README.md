# Webpack host / Vite remote share-scope regression

This is a standalone, network-isolated browser reproduction. It uses Webpack's built-in `ModuleFederationPlugin`, not an enhanced Webpack runtime.

- Webpack host `plain_host` imports `vite_remote/Probe`.
- Vite remote `vite_remote` lists `plain_host` as one of its own remotes.
- Both share singleton `vue` and `toy-elements/widget`.
- The local `toy-elements` package defines one custom element at module evaluation.
- Playwright serves build files through request routing on synthetic HTTPS origins. No server, authentication, or external application is used.

Requires Node.js 22.12+ and the Playwright Chromium browser.

```sh
npm ci
npx playwright install chromium
npm run build
npm run check
```

With plugin 1.26.0/runtime 2.9.7, the default check exits 1: `RUNTIME-015`, bridge errors, and a duplicate `toy-counter` definition. Host container `init` resolves, but `get('./Registration')` fails.

The same source with plugin 1.14.3/runtime 2.3.2 passes: Registration loads, the shared Vue `compile` functions are identical, the element is defined once, and there are no captured warnings/errors. `compile` is used because 1.14.3's Vue named-export discovery in this small setup does not expose every Vue export.

```sh
# Baseline
npm install --save-dev --save-exact @module-federation/vite@1.14.3 @module-federation/runtime@2.3.2
npm run build
npm run check

# Restore the failing version
npm install --save-dev --save-exact @module-federation/vite@1.26.0 @module-federation/runtime@2.9.7
npm run build
npm run check

# Workarounds: these pass in this minimal reproduction
STRATEGY=loaded-first npm run build
npm run check
SKIP_HOST=1 npm run build
npm run check

# Prefix share also passes with loaded-first
PREFIX=1 STRATEGY=loaded-first npm run build
npm run check
```

Observed comparison:

| Plugin / runtime | Strategy / remotes | Registration | Element definitions | RUNTIME-015 |
|---|---|---|---|---|
| 1.14.3 / 2.3.2 | default / lists host | passes | 1 | no |
| 1.25.2 / 2.9.4 | default / lists host | fails | 2 | yes |
| 1.26.0 / 2.9.7 | default / lists host | fails | 2 | yes |
| 1.26.0 / 2.9.7 | loaded-first / lists host | passes | 1 | no |
| 1.26.0 / 2.9.7 | default / omits host | passes | 1 | no |

The first failing release was not bisected. The change in provider names visible in the host scope is observed, not independently classified as a bug: 1.14.3 reports the Vite remote as provider, while 1.26.0 reports only the Webpack host.
