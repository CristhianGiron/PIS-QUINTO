#!/usr/bin/env node
/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          browser-images-demo.cjs
 * @fecha         2026-12-06 23:34:00
 * @nota          Comprueba el comportamiento de el módulo browser-images-demo mediante pruebas de regresión.
 */

/* Verifica imágenes reales de la demostración, sin interceptar ni simular APIs. */
const fs = require('node:fs');
const path = require('node:path');
const puppeteer = require('puppeteer-core');

const cache = process.env.SGP_IMAGE_SESSION_CACHE;
const output = process.env.SGP_IMAGE_QA_OUTPUT;
const origin = process.env.SGP_FRONT_URL || 'http://localhost:3000';
if (!cache || !output || !['localhost', '127.0.0.1'].includes(new URL(origin).hostname)) {
  throw new Error('Se requiere caché privada de sesiones, directorio de salida y frontend local.');
}
const sessions = JSON.parse(fs.readFileSync(cache, 'utf8'));
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

(async () => {
  fs.mkdirSync(output, { recursive: true });
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-proxy-server'],
  });
  const results = [];
  try {
    const scenarios = [
      ['admin', 'dashboard', 'inicio'],
      ['admin', 'overview', 'banners'],
      ['admin', 'courses', 'portadas'],
      ['admin', 'institutions/institutions', 'instituciones'],
      ['admin', 'universities/universities', 'universidades'],
      ['admin', 'profile', 'perfil'],
      ['demo2026.valentina.jaramillo', 'practices/1/photos', 'fotografias'],
      ['demo2026.valentina.jaramillo', 'practices', 'practicas'],
    ];
    for (const [username, route, name] of scenarios) {
      const context = await browser.createBrowserContext();
      const page = await context.newPage();
      const failures = [];
      const errors = [];
      await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 1 });
      page.on('pageerror', error => errors.push(error.message));
      page.on('response', response => {
        if (response.status() >= 400 && new URL(response.url()).pathname.startsWith('/api/')) {
          failures.push({ path: new URL(response.url()).pathname, status: response.status() });
        }
      });
      await page.evaluateOnNewDocument(auth => {
        localStorage.setItem('sgp-auth', JSON.stringify(auth));
        localStorage.setItem('sgp-language', 'es');
      }, sessions[username]);
      await page.goto(`${origin}/#/${route}`, { waitUntil: 'networkidle0', timeout: 60000 });
      await pause(1500);
      // Mantiene la posición horizontal del área de trabajo al capturar.
      await page.evaluate(async () => {
        window.scrollTo(0, 0);
        document.querySelector('main')?.scrollTo(0, 0);
      });
      await pause(1500);
      const images = await page.evaluate(() => [...document.images].map(image => ({
        alt: image.alt, loaded: image.complete && image.naturalWidth > 0,
        width: image.naturalWidth, height: image.naturalHeight,
        visible: image.getClientRects().length > 0,
        source: image.src.startsWith('blob:') ? 'blob autenticado' : new URL(image.src).pathname,
      })));
      const alerts = await page.$$eval('[role="alert"]', nodes => nodes.map(node => node.textContent));
      await page.screenshot({ path: path.join(output, name + '.png'), fullPage: false });
      results.push({ name, route, username, images, failures, errors, alerts });
      if (name === 'fotografias') {
        const expand = await page.$('button[aria-label="Ver fotografia en pantalla completa"]');
        if (expand) {
          await expand.click();
          await page.waitForFunction(() => {
            const image = document.querySelector('[role="dialog"] img');
            return image && image.complete && image.naturalWidth > 0;
          });
          await page.screenshot({ path: path.join(output, 'fotografia-ampliada.png'), fullPage: false });
          await page.keyboard.press('Escape');
        }
        await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
        await pause(500);
        await page.screenshot({ path: path.join(output, 'fotografias-movil.png'), fullPage: false });
      }
      await context.close();
      console.log(name + ': ' + images.filter(image => image.loaded).length + '/' + images.length + ' imágenes; ' + failures.length + ' errores HTTP.');
    }
  } finally {
    fs.writeFileSync(path.join(output, 'navegador.json'), JSON.stringify(results, null, 2));
    await browser.close();
  }
  if (results.some(result => result.failures.length || result.errors.length || result.images.some(image => !image.loaded))) {
    process.exitCode = 1;
  }
})().catch(error => { console.error(error.message); process.exitCode = 1; });
