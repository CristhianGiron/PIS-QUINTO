#!/usr/bin/env node
/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          browser-focused-workspaces.cjs
 * @fecha         2026-12-06 23:43:08
 * @nota          Comprueba el comportamiento de el módulo browser-focused-workspaces mediante pruebas de regresión.
 */

/* Revisa la separación de tareas con API real, sin guardar cambios. */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const puppeteer = require('puppeteer-core');
const sessions = JSON.parse(fs.readFileSync(process.env.SGP_UI_SESSION_CACHE, 'utf8'));
const output = process.env.SGP_UI_QA_OUTPUT;
if (!output) throw new Error('Falta SGP_UI_QA_OUTPUT.');
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

(async () => {
  fs.mkdirSync(output, { recursive: true });
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-proxy-server'] });
  const previous = path.join(output, 'resultado.json');
  const results = process.env.SGP_UI_SECONDARY_ONLY && fs.existsSync(previous) ? JSON.parse(fs.readFileSync(previous, 'utf8')).results : [];
  const errors = [], http = [], writes = [];
  async function open(username, route) {
    const context = await browser.createBrowserContext();
    const page = await context.newPage();
    await page.setViewport({ width: 1440, height: 1000 });
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => { if (response.status() >= 400 && response.url().includes('/api/')) http.push({ path: new URL(response.url()).pathname, status: response.status() }); });
    page.on('request', request => { if (request.url().includes('/api/') && !['GET', 'OPTIONS'].includes(request.method())) writes.push({ method: request.method(), path: new URL(request.url()).pathname }); });
    await page.evaluateOnNewDocument(auth => localStorage.setItem('sgp-auth', JSON.stringify(auth)), sessions[username]);
    await page.goto('http://localhost:3000/#/' + route, { waitUntil: 'networkidle0', timeout: 60000 });
    await pause(800);
    return { context, page };
  }
  async function click(page, text, role = 'button') {
    await page.waitForFunction((label, kind) => [...document.querySelectorAll(kind === 'tab' ? '[role="tab"]' : 'button')].some(node => node.textContent.trim() === label && !node.disabled), {}, text, role);
    await page.evaluate((label, kind) => [...document.querySelectorAll(kind === 'tab' ? '[role="tab"]' : 'button')].find(node => node.textContent.trim() === label && !node.disabled).click(), text, role);
    await pause(600);
  }
  async function snapshot(page, name, forms, tables) {
    const state = await page.evaluate(() => ({
      forms: document.querySelectorAll('#sgp-main-content form').length,
      tables: document.querySelectorAll('#sgp-main-content table').length,
      dialogs: [...document.querySelectorAll('[role="dialog"]')].filter(node => node.getClientRects().length > 0 && getComputedStyle(node).visibility !== 'hidden' && node.getBoundingClientRect().right > 0 && node.getBoundingClientRect().left < window.innerWidth && node.getBoundingClientRect().bottom > 0 && node.getBoundingClientRect().top < window.innerHeight).length,
      overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
    }));
    if (forms !== undefined) assert.equal(state.forms, forms, name + ': formularios');
    if (tables !== undefined) assert.equal(state.tables, tables, name + ': tablas');
    assert.equal(state.overflow, false, name + ': desbordamiento horizontal');
    await page.screenshot({ path: path.join(output, name + '.png') });
    results.push({ name, ...state });
    console.log(name, state);
  }
  async function dialog(page, name) {
    await page.waitForFunction(() => [...document.querySelectorAll('[role="dialog"]')].some(node => node.getClientRects().length > 0 && getComputedStyle(node).visibility !== 'hidden' && node.getBoundingClientRect().right > 0 && node.getBoundingClientRect().left < window.innerWidth && node.getBoundingClientRect().bottom > 0 && node.getBoundingClientRect().top < window.innerHeight));
    assert.equal(await page.$$eval('[role="dialog"]', nodes => nodes.filter(node => node.getClientRects().length > 0 && getComputedStyle(node).visibility !== 'hidden' && node.getBoundingClientRect().right > 0 && node.getBoundingClientRect().left < window.innerWidth && node.getBoundingClientRect().bottom > 0 && node.getBoundingClientRect().top < window.innerHeight).length), 1);
    assert.equal(await page.$$eval('[role="dialog"] table', nodes => nodes.length), 0);
    await snapshot(page, name);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => ![...document.querySelectorAll('[role="dialog"]')].some(node => node.getClientRects().length > 0 && getComputedStyle(node).visibility !== 'hidden' && node.getBoundingClientRect().right > 0 && node.getBoundingClientRect().left < window.innerWidth && node.getBoundingClientRect().bottom > 0 && node.getBoundingClientRect().top < window.innerHeight));
  }
  try {
    if (!process.env.SGP_UI_SECONDARY_ONLY) {
    const { context, page } = await open('admin', 'courses?courseId=1&view=manage');
    await page.waitForSelector('[aria-label="Apartados del paralelo"]');
    await snapshot(page, 'paralelo-practicas', 0, 1);
    await click(page, 'Crear práctica'); await dialog(page, 'crear-practica');
    await click(page, 'Estudiantes', 'tab'); await snapshot(page, 'paralelo-estudiantes', 0, 1);
    await click(page, 'Añadir estudiante'); await dialog(page, 'anadir-estudiante');
    await click(page, 'Grupos', 'tab'); await snapshot(page, 'paralelo-grupos', 0, 1);
    await click(page, 'Crear grupo'); await dialog(page, 'crear-grupo');
    await click(page, 'Inscripciones', 'tab'); await snapshot(page, 'paralelo-inscripciones', 0, 1);
    assert.equal(await page.$$eval('tbody select', nodes => nodes.length), 0);
    await click(page, 'Configuración', 'tab'); await snapshot(page, 'paralelo-configuracion', 0, 0);
    await click(page, 'Cambiar portada'); await dialog(page, 'cambiar-portada');
    await click(page, 'Asignar tutor de prácticas'); await dialog(page, 'asignar-tutor');
    await page.setViewport({ width: 390, height: 844 });
    await click(page, 'Prácticas', 'tab'); await snapshot(page, 'paralelo-movil', 0);
    await context.close();
    const tutor = await open('demo2026.andres.cordova', 'courses?courseId=1&view=manage');
    await tutor.page.waitForSelector('[aria-label="Apartados del paralelo"]');
    assert.equal(await tutor.page.$$eval('[role="tab"]', nodes => nodes.some(node => node.textContent === 'Estudiantes')), false);
    await click(tutor.page, 'Configuración', 'tab');
    await snapshot(tutor.page, 'tutor-configuracion', 0, 0);
    await click(tutor.page, 'Editar datos comunes'); await dialog(tutor.page, 'datos-comunes');
    await tutor.context.close();
    const reports = await open('admin', 'reports');
    await snapshot(reports.page, 'seguimiento-resumen', 0, 0);
    for (const label of ['Documentos', 'Paralelos', 'Tiempos de revisión']) {
      await click(reports.page, label, 'tab'); await snapshot(reports.page, 'seguimiento-' + label.toLowerCase().replaceAll(' ', '-'), 0, 1);
    }
    await reports.context.close();
    }
    for (const [route, label, name] of [
      ['practices/1/deadlines', 'Establecer plazo', 'plazo'],
      ['practices/1/incidents', 'Registrar una incidencia', 'incidencia'],
    ]) {
      const item = await open('demo2026.andres.cordova', route);
      await snapshot(item.page, name + '-listado', 0);
      await click(item.page, label); await dialog(item.page, name + '-formulario');
      await item.context.close();
    }
    const banners = await open('admin', 'overview');
    await banners.page.click('button[aria-label="Expandir Personalización visual del inicio"]');
    await snapshot(banners.page, 'banners-listado', 0);
    await click(banners.page, 'Agregar imagen'); await dialog(banners.page, 'banner-formulario');
    await banners.context.close();
    assert.deepEqual(errors, []); assert.deepEqual(http, []); assert.deepEqual(writes, []);
  } finally {
    fs.writeFileSync(path.join(output, 'resultado.json'), JSON.stringify({ results, errors, http, writes }, null, 2));
    await browser.close();
  }
})().catch(error => { console.error(error.message); process.exitCode = 1; });
