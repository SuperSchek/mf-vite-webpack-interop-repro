import { readFile } from 'node:fs/promises';
import { join, extname } from 'node:path';
import { chromium } from 'playwright';

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') errors.push(message.text());
  });
  await page.addInitScript(() => {
    window.defines = [];
    const define = customElements.define.bind(customElements);
    customElements.define = (name, ...args) => {
      window.defines.push({ name, stack: new Error().stack });
      return define(name, ...args);
    };
  });
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin === 'https://page.test') {
      return route.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><script src="https://host.test/remoteEntry.js"></script>',
      });
    }
    const root = url.origin === 'https://host.test' ? 'dist-host'
      : url.origin === 'https://remote.test' ? 'dist-remote' : null;
    if (!root) throw new Error(`Unexpected network request ${url.href}`);
    const body = await readFile(join(root, url.pathname));
    return route.fulfill({
      body,
      contentType: extname(url.pathname) === '.html' ? 'text/html' : 'text/javascript',
      headers: { 'access-control-allow-origin': '*' },
    });
  });
  await page.goto('https://page.test');
  const result = await page.evaluate(async () => {
    const scope = {};
    const out = {};
    try {
      await plain_host.init(scope);
      out.init = 'ok';
      const { registration } = (await plain_host.get('./Registration'))();
      out.registration = 'ok';
      out.vueSingleton = typeof registration.compile === 'function'
        && registration.compile === registration.probe.compile;
      out.vueVersion = registration.version;
    } catch (error) {
      out.error = String(error.stack);
    }
    out.providers = Object.fromEntries(Object.entries(scope).map(([key, versions]) => [
      key, Object.values(versions).map((item) => item.from),
    ]));
    return out;
  });
  await page.waitForTimeout(1000);
  const output = {
    result,
    defines: await page.evaluate(() => window.defines),
    errors,
  };
  output.passed = result.registration === 'ok' && result.vueSingleton === true
    && output.defines.length === 1 && errors.length === 0;
  console.log(JSON.stringify(output, null, 2));
  if (!output.passed) process.exitCode = 1;
} finally {
  await browser.close();
}
