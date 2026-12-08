#!/usr/bin/env node
/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          browser-student-clarity.cjs
 * @fecha         2026-12-07 00:04:08
 * @nota          Comprueba el comportamiento de el módulo browser-student-clarity mediante pruebas de regresión.
 */

/* Recorridos de navegación reales; no crea ni modifica registros. */
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const puppeteer = require('puppeteer-core');
const sessions = JSON.parse(fs.readFileSync(process.env.SGP_STUDENT_QA_SESSIONS, 'utf8'));
const output = process.env.SGP_STUDENT_QA_OUTPUT;
if (!output) throw new Error('Falta el directorio de evidencias.');
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
(async () => {
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-proxy-server'] });
  fs.mkdirSync(output, { recursive: true });
  const prior = path.join(output, 'resultado.json');
  const checks = process.env.SGP_STUDENT_QA_SECONDARY_ONLY && fs.existsSync(prior) ? JSON.parse(fs.readFileSync(prior, 'utf8')).checks : [];
  const errors = [], http = [], writes = [];
  async function open(username, route, width = 1440) {
    const context = await browser.createBrowserContext();
    const page = await context.newPage();
    await page.setViewport({ width, height: 1000 });
    page.on('pageerror', error => errors.push(error.message));
    page.on('dialog', async dialog => { console.log('DIALOG', dialog.type(), dialog.message()); await dialog.dismiss(); });
    page.on('request', request => { const url = new URL(request.url()); if (url.pathname.startsWith('/api/') && !['GET','OPTIONS'].includes(request.method()) && url.pathname !== '/api/auth/refresh') writes.push({ method: request.method(), path: url.pathname }); });
    page.on('response', response => { const url = new URL(response.url()); if (url.pathname.startsWith('/api/') && response.status() >= 400) http.push({ path: url.pathname, status: response.status() }); });
    await page.evaluateOnNewDocument(auth => { localStorage.setItem('sgp-auth', JSON.stringify(auth)); localStorage.setItem('sgp-language', 'es'); }, sessions[username]);
    await page.goto('http://localhost:3000/#/' + route, { waitUntil: 'networkidle0', timeout: 60000 });
    return { page, context };
  }
  async function click(page, text) {
    await page.waitForFunction(label => [...document.querySelectorAll('button')].some(node => node.textContent.trim() === label && !node.disabled), {}, text);
    await page.evaluate(label => [...document.querySelectorAll('button')].find(node => node.textContent.trim() === label && !node.disabled).click(), text);
    await pause(400);
  }
  async function capture(page, name) {
    await pause(300);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), name + ': ancho');
    await page.screenshot({ path: path.join(output, name + '.png') });
    checks.push(name);
  }
  try {
    if (!process.env.SGP_STUDENT_QA_SECONDARY_ONLY) {
    for (const width of [1440,390]) {
      const { page, context } = await open('demo2026.valentina.jaramillo', 'dashboard', width);
      await page.waitForSelector('.sgp-practice-row');
      assert.equal(await page.$eval('.sgp-practice-row .sgp-status-badge', node => node.textContent.trim()), 'En curso');
      await capture(page, 'entrada-' + width);
      await page.click('.sgp-practice-row');
      await page.waitForSelector('[aria-label="Tu siguiente paso"]');
      await page.waitForSelector('[aria-label="Actividades de la práctica"]');
      assert.equal(await page.$$eval('[aria-label="Actividades de la práctica"] .sgp-workflow-card', nodes => nodes.length), 6);
      assert.equal(await page.$$eval('.sgp-practice-metrics', nodes => nodes.length), 0);
      assert.equal(await page.$$eval('[aria-label="Secciones de la práctica"] optgroup', nodes => nodes.map(node => node.label).join('|')), 'Documentos|Actividades|Consultas y cambios');
      assert.equal(await page.$$eval('button[aria-label="Expandir Historial de actividad"]', nodes => nodes.length), 1);
      await capture(page, 'resumen-' + width);
      const action = await page.$eval('[aria-label="Tu siguiente paso"] button', node => node.textContent.trim());
      await click(page, action);
      await page.waitForFunction(() => location.hash.includes('/documents/'));
      await capture(page, 'siguiente-documento-' + width);
      const edit = await page.evaluate(() => [...document.querySelectorAll('button')].find(node => node.textContent.trim() === 'Editar' && !node.disabled)?.textContent.trim());
      if (edit) {
        await click(page, edit);
        await page.waitForFunction(() => document.body.textContent.includes('Guardar borrador no envía el documento'));
        await capture(page, 'editor-' + width);
      }
      await page.select('[aria-label="Apartado de la práctica"]', 'photos');
      
      await page.waitForFunction(() => location.hash.includes('/photos'));
      await page.waitForFunction(() => [...document.querySelectorAll('h1,h2')].some(node => node.textContent.normalize('NFD').replace(/\p{Diacritic}/gu, '').includes('Evidencias fotograficas')));
      assert.equal(await page.$$eval('#sgp-main-content [data-status="COMPLETED"]', nodes => nodes.length), 0);
      await capture(page, 'evidencias-' + width);
      await page.select('[aria-label="Apartado de la práctica"]', '');
      await page.waitForSelector('[aria-label="Tu siguiente paso"]');
      await context.close();
    }
    const correction = await open('demo2026.daniela.villavicencio', 'practices/5');
    await correction.page.waitForSelector('[aria-label="Tu siguiente paso"]');
    assert((await correction.page.$eval('[aria-label="Tu siguiente paso"]', node => node.textContent)).includes('Atiende las observaciones recibidas'));
    await capture(correction.page, 'observaciones-prioritarias');
    await correction.context.close();
    }
    const archived = await open('demo2026.antonella.carrion', 'practices?status=history');
    await archived.page.waitForSelector('.sgp-practice-row');
    await archived.page.click('.sgp-practice-row');
    await archived.page.waitForSelector('[aria-label="Tu siguiente paso"]');
    await archived.page.select('[aria-label="Apartado de la práctica"]', 'photos');
    await archived.page.waitForFunction(() => location.hash.includes('/photos'));
    assert.equal(await archived.page.$$eval('[role="tab"]', nodes => nodes.some(node => node.textContent.includes('Subir evidencia'))), false);
    await archived.page.click('[aria-label="Ruta de la práctica"] button');
    await archived.page.waitForSelector('.sgp-practice-row');
    assert.equal(await archived.page.$eval('[aria-label="Estado de las prácticas"]', node => node.value), 'history');
    await archived.page.reload({ waitUntil: 'networkidle0' });
    assert.equal(await archived.page.$eval('[aria-label="Estado de las prácticas"]', node => node.value), 'history');
    await capture(archived.page, 'historial-conservado');
    await archived.context.close();
    const admin = await open('admin', 'practices');
    await admin.page.waitForSelector('.sgp-workflow-card[data-cover="true"]');
    await admin.page.click('.sgp-workflow-card[data-cover="true"]');
    await admin.page.waitForFunction(() => location.hash.includes('course='));
    await admin.page.waitForSelector('.sgp-practice-row');
    const groupUrl = admin.page.url();
    await admin.page.click('.sgp-practice-row');
    await admin.page.waitForSelector('[aria-label="Tu siguiente paso"]');
    await click(admin.page, 'Paralelos y estudiantes');
    await admin.page.waitForSelector('.sgp-practice-row');
    assert.equal(admin.page.url(), groupUrl);
    await admin.page.reload({ waitUntil: 'networkidle0' });
    await admin.page.waitForSelector('.sgp-practice-row');
    await capture(admin.page, 'paralelo-conservado');
    await admin.context.close();
    assert.deepEqual(errors, []); assert.deepEqual(http, []); assert.deepEqual(writes, []);
  } finally {
    fs.writeFileSync(path.join(output, 'resultado.json'), JSON.stringify({ checks, errors, http, writes }, null, 2));
    await browser.close();
  }
})().catch(error => { console.error(error.stack); process.exitCode = 1; });
