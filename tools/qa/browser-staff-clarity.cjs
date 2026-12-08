#!/usr/bin/env node
/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          browser-staff-clarity.cjs
 * @fecha         2026-12-07 00:14:48
 * @nota          Comprueba el comportamiento de el módulo browser-staff-clarity mediante pruebas de regresión.
 */

/* Revisión de orientación por rol con API real y sin escrituras de negocio. */
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const puppeteer = require('puppeteer-core');
const sessions = JSON.parse(fs.readFileSync(process.env.SGP_STAFF_QA_SESSIONS, 'utf8'));
const output = process.env.SGP_STAFF_QA_OUTPUT;
if (!output) throw new Error('Falta el directorio de evidencias.');
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
(async () => {
  fs.mkdirSync(output, { recursive: true });
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-proxy-server'] });
  const previous = path.join(output, 'resultado.json');
  const checks = process.env.SGP_STAFF_QA_SKIP_ADMIN && fs.existsSync(previous) ? JSON.parse(fs.readFileSync(previous, 'utf8')).checks : [];
  const errors = [], http = [], writes = [];
  async function click(page, label) {
    await page.waitForFunction(text => [...document.querySelectorAll('button')].some(node => node.textContent.trim() === text && !node.disabled), {}, label);
    await page.evaluate(text => [...document.querySelectorAll('button')].find(node => node.textContent.trim() === text && !node.disabled).click(), label);
    await pause(350);
  }
  async function capture(page, name) {
    await pause(400);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), name + ': ancho');
    await page.screenshot({ path: path.join(output, name + '.png') });
    checks.push(name);
    console.log(name);
  }
  const profiles = [
    ['admin', 'administracion', 3],
    ['demo2026.marcela.velez', 'direccion-practicas', 2],
    ['demo2026.andres.cordova', 'tutoria-practicas', 2],
    ['demo2026.elena.benitez', 'tutoria-institucional', 1],
    ['demo2026.teresa.cabrera', 'direccion-institucion', null],
  ];
  try {
    for (const [username, name, count] of profiles) {
      if (process.env.SGP_STAFF_QA_SKIP_ADMIN && username === 'admin') continue;
      const context = await browser.createBrowserContext();
      const page = await context.newPage();
      await page.setViewport({ width: 1440, height: 1000 });
      page.on('pageerror', error => errors.push(error.message));
      page.on('response', response => { const url = new URL(response.url()); if (url.pathname.startsWith('/api/') && response.status() >= 400) http.push({ role: name, path: url.pathname, status: response.status() }); });
      page.on('request', request => { const url = new URL(request.url()); if (url.pathname.startsWith('/api/') && !['GET','OPTIONS'].includes(request.method()) && url.pathname !== '/api/auth/refresh') writes.push({ role: name, path: url.pathname, method: request.method() }); });
      await page.evaluateOnNewDocument(auth => { localStorage.setItem('sgp-auth', JSON.stringify(auth)); localStorage.setItem('sgp-language','es'); }, sessions[username]);
      await page.goto('http://localhost:3000/#/dashboard', { waitUntil:'networkidle0' });
      await page.waitForFunction(() => !document.getElementById('webpack-dev-server-client-overlay'));
      if (count !== null) {
        await page.waitForSelector('[aria-label="Trabajo diario"]');
        assert.equal(await page.$$eval('[aria-label="Trabajo diario"] .sgp-workflow-card', nodes => nodes.length), count);
        assert(await page.$('[aria-label="Por dónde empezar"]'));
        if (username !== 'admin') assert.equal(await page.$$eval('#sgp-main-content button', nodes => nodes.some(node => node.textContent.includes('Gestionar usuarios'))), false);
        await capture(page, name + '-inicio');
        if (['admin','demo2026.marcela.velez'].includes(username)) {
          await page.click('button[aria-label="Expandir Gestión académica y archivo"]');
          await page.waitForFunction(() => [...document.querySelectorAll('.sgp-workflow-card')].some(node => node.textContent.includes('estructura académica')), {timeout:5000});
          await capture(page, name + '-otras-gestiones');
        }
        await click(page, 'Seguimiento y pendientes');
        await page.waitForFunction(() => [...document.querySelectorAll('h1,h2')].some(node => ['Pendientes asignados','Seguimiento de envíos'].includes(node.textContent)));
        if (name !== 'direccion-practicas') assert(await page.$('button[aria-label="Expandir Indicadores generales"]'));
        const positions = await page.evaluate(() => {
          const headings = [...document.querySelectorAll('h2')];
          return { task:headings.find(node => ['Pendientes asignados','Seguimiento de envíos'].includes(node.textContent)).getBoundingClientRect().top, metric:headings.find(node => node.textContent==='Indicadores generales')?.getBoundingClientRect().top ?? Number.MAX_SAFE_INTEGER };
        });
        assert(positions.task < positions.metric);
        await capture(page, name + '-pendientes');
        await page.goto('http://localhost:3000/#/practices/1', { waitUntil:'networkidle0' });
        await page.waitForSelector('[aria-label="Tu siguiente paso"]');
        assert(await page.$('button[aria-label="Expandir Estado de documentos"]'));
        assert(await page.$('button[aria-label="Expandir Historial de actividad"]'));
        await capture(page, name + '-practica');
      } else {
        await page.waitForSelector('.sgp-workflow-card');
        await capture(page, name + '-inicio');
        const firstName = await page.$eval('.sgp-workflow-card .sgp-workflow-copy > span:first-child', node => node.textContent.split(' ')[0]);
        await page.type('[aria-label="Buscar estudiante asignado"]', firstName);
        await page.click('.sgp-workflow-card');
        await page.waitForSelector('[aria-label="Ruta institucional"]');
        await page.click('[aria-label="Ruta institucional"] button');
        await page.waitForSelector('[aria-label="Buscar estudiante asignado"]');
        assert.equal(await page.$eval('[aria-label="Buscar estudiante asignado"]', node => node.value), firstName);
        await page.reload({waitUntil:'networkidle0'});
        assert.equal(await page.$eval('[aria-label="Buscar estudiante asignado"]', node => node.value), firstName);
        await capture(page, name + '-busqueda-conservada');
        const pending = await page.$('[aria-label="Entrevistas por responder"] button');
        if (pending) await pending.click(); else await page.click('.sgp-workflow-card');
        await page.waitForSelector('[aria-label="Ruta institucional"]');
        await capture(page, name + '-asignacion');
        assert.equal(await page.$$eval('#sgp-main-content button', nodes => nodes.some(node => /Crear jornada|Registrar jornada|Crear entrevista/.test(node.textContent))), false);
        await page.click('[aria-label="Ruta institucional"] button');
        await page.waitForSelector('[aria-label="Buscar estudiante asignado"]');
        await page.type('[aria-label="Buscar estudiante asignado"]', 'zz-inexistente');
        await page.waitForFunction(() => document.body.textContent.includes('No hay estudiantes con esta búsqueda'));
        await click(page, 'Limpiar búsqueda');
        assert.equal(await page.$eval('[aria-label="Buscar estudiante asignado"]', node => node.value), '');
        await capture(page, name + '-busqueda-recuperada');
      }
      await page.goto('http://localhost:3000/#/dashboard', { waitUntil:'networkidle0' });
      await page.waitForFunction(() => !document.getElementById('webpack-dev-server-client-overlay'));
      await page.setViewport({width:390,height:844});
      await capture(page, name + '-movil');
      await context.close();
    }
    assert.deepEqual(errors, []); assert.deepEqual(http, []); assert.deepEqual(writes, []);
  } finally {
    fs.writeFileSync(path.join(output, 'resultado.json'), JSON.stringify({ checks: [...new Set(checks)], errors, http, writes }, null, 2));
    await browser.close();
  }
})().catch(error => { console.error(error.stack); process.exitCode = 1; });
