/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          browser-language-loading.cjs
 * @fecha         2026-12-06 22:13:04
 * @nota          Comprueba el comportamiento de el módulo browser-language-loading mediante pruebas de regresión.
 */

// Regression: document translation must settle without starving browser tasks.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { puppeteer, buildPath, chromePath } = require('./runtime.cjs');
const defaults = require('../../PC01_FrontEnd/src/config/institutionalDefaults.json');

(async () => {
  const server = http.createServer((req, res) => {
    const pathname = new URL(req.url, 'http://localhost').pathname;
    const file = path.resolve(buildPath, `.${pathname === '/' ? '/index.html' : pathname}`);
    if (!file.startsWith(`${buildPath}/`) || !fs.existsSync(file)) {
      res.writeHead(404);
      return res.end();
    }
    const mime = { '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' };
    res.setHeader('Content-Type', mime[path.extname(file)] || 'text/html');
    fs.createReadStream(file).pipe(res);
  });
  let browser;
  const checks = [];
  const errors = [];
  try {
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const origin = `http://127.0.0.1:${server.address().port}`;
    browser = await puppeteer.launch({ executablePath: chromePath, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
    const page = await browser.newPage();
    page.setDefaultTimeout(8000);
    page.on('pageerror', (error) => errors.push(error.message));
    await page.setRequestInterception(true);
    page.on('request', async (request) => {
      const url = new URL(request.url());
      if (!url.pathname.startsWith('/api/')) return request.continue();
      if (url.pathname === '/api/auth/login') {
        await new Promise((resolve) => setTimeout(resolve, 300));
        return request.respond({ status: 401, contentType: 'application/json', body: JSON.stringify({ message: 'Usuario o contraseña incorrectos' }) });
      }
      return request.respond({ status: 200, contentType: 'application/json', body: JSON.stringify(url.pathname === '/api/public/institutional-defaults' ? defaults : []) });
    });
    const titles = { es: 'Iniciar sesión', en: 'Sign in', fr: 'Se connecter', qu: 'Yaykuy' };
    for (const width of [1366, 390]) {
      await page.setViewport({ width, height: 844 });
      await page.goto(origin, { waitUntil: 'domcontentloaded', timeout: 15000 });
      await page.waitForSelector('#login-username');
      for (const language of ['es', 'en', 'fr', 'qu', 'es']) {
        await page.select('.login-card-heading select', language);
        await page.waitForFunction((title) => document.querySelector('#login-title')?.textContent === title, {}, titles[language]);
        const heartbeat = await page.evaluate(() => new Promise((resolve) => setTimeout(() => resolve(document.documentElement.lang), 30)));
        assert.equal(heartbeat, language);
        await page.type('#login-username', 'qa');
        assert.ok(await page.$eval('#login-username', (node) => node.value.endsWith('qa')));
        checks.push({ width, language, responsive: true });
      }
      await page.type('#login-password', 'SoloPrueba!');
      await page.click('form button[type="submit"]');
      await page.waitForFunction(() => document.querySelector('form').getAttribute('aria-busy') === 'true');
      assert.match(await page.$eval('form button[type="submit"]', (node) => node.textContent), /Ingresando/);
      await page.waitForSelector('#login-error');
      await page.waitForFunction(() => !document.querySelector('form button[type="submit"]').disabled);
      assert.match(await page.$eval('form button[type="submit"]', (node) => node.textContent), /Entrar al sistema/);
      await page.click('.login-registration button');
      await page.waitForFunction(() => location.hash.includes('register'));
      await page.waitForSelector('form');
      checks.push({ width, pendingLogin: true, failedLoginRecovery: true, registration: true });
      await page.goto(origin + '/#/login', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#login-username');
      await page.select('.login-card-heading select', 'en');
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => document.querySelector('#login-title')?.textContent === 'Sign in');
      checks.push({ width, savedLanguageReload: true });
    }
    assert.deepEqual(errors, []);
    fs.writeFileSync('/tmp/sgp-translation-browser.json', JSON.stringify({ mode: 'Compiled application with isolated API fixtures', checks, errors }, null, 2) + '\n');
    console.log(JSON.stringify({ checks: checks.length, errors }));
  } finally {
    if (browser) await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
