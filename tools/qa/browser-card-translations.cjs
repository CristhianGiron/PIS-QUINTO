/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          browser-card-translations.cjs
 * @fecha         2026-12-06 22:13:04
 * @nota          Comprueba el comportamiento de el módulo browser-card-translations mediante pruebas de regresión.
 */

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const project = path.resolve(__dirname, '../..');
const { puppeteer, buildPath, chromePath } = require(project + '/tools/qa/runtime.cjs');
const defaults = require(project + '/PC01_FrontEnd/src/config/institutionalDefaults.json');
const sourceText = 'Selecciona un paralelo y abre la práctica del estudiante que necesitas atender.';
const practice = { id: 7, courseId: 2, status: 'APPROVED', courseActive: true, practiceName: 'Mis documentos', courseName: 'Guardar cambios', studentFullName: 'Evidencias', educationalInstitutionName: 'Inicio', academicCycleName: 'Ciclo de prueba', groupName: 'Grupo de prueba' };
(async () => {
 const server = http.createServer((req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  const file = path.resolve(buildPath, '.' + (pathname === '/' ? '/index.html' : pathname));
  if (!file.startsWith(buildPath + '/') || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.setHeader('Content-Type', file.endsWith('.js') ? 'application/javascript' : file.endsWith('.css') ? 'text/css' : file.endsWith('.png') ? 'image/png' : 'text/html');
  fs.createReadStream(file).pipe(res);
 });
 let browser; const checks = [], errors = [];
 try {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  browser = await puppeteer.launch({ executablePath: chromePath, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const origin = 'http://127.0.0.1:' + server.address().port;
  for (const width of [1366, 390]) for (const role of ['ROLE_ADMIN', 'ROLE_ESTUDIANTE']) for (const language of ['en', 'fr', 'qu']) {
   const page = await browser.newPage(); page.setDefaultTimeout(10000);
   await page.setViewport({ width, height: 1000 }); page.on('pageerror', error => errors.push(error.message));
   await page.evaluateOnNewDocument(({ language }) => {
    localStorage.setItem('sgp-auth', JSON.stringify({ accessToken: 'fixture', username: 'qa' }));
    localStorage.setItem('sgp-language', language);
   }, { language });
   await page.setRequestInterception(true);
   page.on('request', request => {
    const url = new URL(request.url()); if (!url.pathname.startsWith('/api/')) return request.continue();
    let data = [];
    if (url.pathname === '/api/public/institutional-defaults') data = defaults;
    if (url.pathname === '/api/account/me') data = { id: 1, username: 'qa', names: 'Ana', roles: [role], passwordChangeRequired: false };
    if (url.pathname === '/api/enrollments/practices') data = [practice];
    if (url.pathname === '/api/practice-photos/me') data = [{ id: 1, enrollmentId: 7, description: sourceText, originalFilename: 'foto.png', contentUrl: '/test-image.png', practiceDate: '2026-11-30' }];
    return request.respond({ status: 200, contentType: 'application/json', body: JSON.stringify(data) });
   });
   await page.goto(origin + '/#dashboard', { waitUntil: 'networkidle0', timeout: 20000 });
   if (role === 'ROLE_ADMIN') {
    await page.waitForSelector('.sgp-workflow-card');
    const cards = await page.$$eval('.sgp-workflow-copy', nodes => nodes.map(node => node.innerText));
    assert.equal(cards.length, 7);
    assert.ok(cards.every(text => !text.includes('Selecciona un paralelo') && !text.includes('Gestionar usuarios')));
    const expected = { en: ['Manage users', 'Choose a user type, then the account you need to manage.'], fr: ['Gérer les utilisateurs', 'Choisissez un type d’utilisateur, puis le compte à gérer.'], qu: ['Rurakkunata kamachiy', 'Rurak niraqta akllay, chaymanta kamachinayki yupayta akllay.'] }[language];
    assert.ok(cards.some(text => expected.every(fragment => text.includes(fragment))));
   } else {
    await page.waitForSelector('.sgp-practice-row');
    assert.equal(await page.$eval('.sgp-practice-row [data-record-title]', node => node.textContent), 'Mis documentos');
    await page.click('.sgp-practice-row');
    await page.waitForSelector('.sgp-practice-context');
    await page.waitForSelector('.sgp-practice-metrics');
    assert.ok(await page.$eval('.sgp-practice-context nav', node => node.textContent.includes('Mis documentos')));
    const cards = await page.$$eval('.sgp-workflow-card', nodes => nodes.map(node => node.innerText));
    assert.ok(cards.every(text => !text.includes('Abrir los registros') && !text.includes('Prepara o revisa')));
    await page.evaluate(() => { location.hash = '#practices/7/photos'; });
    await page.waitForFunction(text => document.body.innerText.includes(text), {}, sourceText);
    assert.equal(await page.$eval('[data-sgp-no-translate]', node => node.textContent), 'Mis documentos');
    assert.ok(await page.evaluate(text => [...document.querySelectorAll('[data-sgp-no-translate]')].some(node => node.textContent === text), sourceText));
   }
   const responsive = await page.evaluate(() => new Promise(resolve => setTimeout(() => resolve(true), 30)));
   assert.ok(responsive);
   await page.screenshot({ path: '/tmp/sgp-cards-' + role + '-' + language + '-' + width + '.png', fullPage: true });
   checks.push({ width, role, language, translatedCards: true, userContentPreserved: role === 'ROLE_ESTUDIANTE' });
   await page.close();
  }
  assert.deepEqual(errors, []);
  fs.writeFileSync('/tmp/sgp-cards-browser.json', JSON.stringify({ mode: 'Compiled app with isolated API fixtures', checks, errors }, null, 2));
  console.log(JSON.stringify({ checks: checks.length, errors }));
 } finally { if (browser) await browser.close(); await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exitCode = 1; });
