/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          capturar-casos-de-uso.cjs
 * @fecha         2026-11-12 17:04:13
 * @nota          Implementa el componente capturar-casos-de-uso de la interfaz del SGP.
 */

// Capturas del frontend local con API real. No usa respuestas simuladas.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { puppeteer, chromePath } = require('../qa/runtime.cjs');
const root = path.resolve(__dirname, '../..');
const output = path.join(root, '../PLE-academico/docs/requisitos/diagramas-por-caso-de-uso');
const origin = process.env.SGP_CAPTURAS_FRONTEND || 'http://localhost:3000';
const api = process.env.SGP_CAPTURAS_API || 'http://localhost:8080';
const adminOnly = process.argv.includes('--admin');
const selectedIds = process.env.SGP_CAPTURAS_CASOS?.split(',').map(Number);
const viewport = { width: 1440, height: 1000 };
const accounts = {
 student: 'demo2026.daniela.villavicencio',
 tutor: 'demo2026.andres.cordova',
 director: 'demo2026.marcela.velez',
 institutional: 'demo2026.elena.benitez',
};
const steps = [
 [1, 'public', 'login', 'Acceso institucional'],
 [2, 'public', 'register', 'Registro de estudiante: datos personales'],
 [3, 'public', 'register', 'Registro de estudiante: catálogos académicos', 'registration'],
 [4, 'student', 'profile', 'Perfil del estudiante'],
 [5, 'admin', 'accounts', 'Gestión de usuarios', 'accounts'],
 [6, 'admin', 'locations', 'Catálogos territoriales'],
 [7, 'director', 'institutions/institutions', 'Instituciones de práctica'],
 [8, 'director', 'courses?courseId=2&view=manage', 'Administración del paralelo'],
 [9, 'director', 'courses?courseId=2&view=manage', 'Oferta y asignación de prácticas', 'offering'],
 [10, 'tutor', 'courses?courseId=2&view=enrollments', 'Estudiantes y asignación a grupos'],
 [11, 'director', 'practices/8', 'Resumen y acciones de cierre de la práctica', 'practiceActions'],
 [12, 'admin', 'practice-archive', 'Archivo y recuperación de prácticas'],
 [13, 'student', 'practices/6/documents/activity-plans', 'L.2: documento propio'],
 [14, 'tutor', 'practices/8/documents/activity-plans', 'L.2: revisión del tutor', 'review'],
 [15, 'tutor', 'practices/8/documents/activity-evaluations', 'L.4: evaluación de actividades'],
 [16, 'student', 'practices/6/documents/completed-records', 'L.6: registro de actividades'],
 [17, 'student', 'practices/6/photos', 'Evidencias fotográficas'],
 [18, 'student', 'practices/6/forms', 'Entrevistas y formularios'],
 [19, 'institutional', 'practices/8/schedules', 'Jornadas y asistencias'],
 [20, 'student', 'practices/6/didactic-plans', 'Planificación didáctica'],
 [21, 'student', 'notifications', 'Bandeja de notificaciones'],
 [22, 'admin', 'notifications', 'Formulario de anuncio, sin envío', 'announcement'],
 [23, 'director', 'reports', 'Reporte de coordinación'],
 [24, 'admin', 'overview', 'Administración de imágenes del inicio', 'images'],
 [25, 'tutor', 'practices/10/documents/activity-plans', 'L.2: documento aprobado y acción PDF', 'pdf'],
 [27, 'director', 'practices/8/incidents', 'Incidencias de la práctica', 'details'],
 [28, 'tutor', 'practices/10/document-versions', 'Versiones documentales'],
 [29, 'tutor', 'practices/8/deadlines', 'Plazos y responsables', 'details'],
];
const reportPath = path.join(output, 'capturas-verificacion.json');
const report = fs.existsSync(reportPath) ? JSON.parse(fs.readFileSync(reportPath)) : {capturas: []};
report.origen = 'Frontend y backend locales del SGP; base MySQL existente; sin API simulada';
report.viewport = viewport;
report.sinPantalla = [{caso: 'CU-026', motivo: 'Recuperación administrativa disponible solo mediante API; no existe pantalla React.'}];
const save = () => fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n');
async function settle(page) {
 await page.waitForNetworkIdle({idleTime: 700, timeout: 20000}).catch(() => {});
 await page.evaluate(() => document.fonts.ready);
 await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
}
async function clickText(page, text, optional = false) {
 const handle = await page.evaluateHandle(text => [...document.querySelectorAll('#sgp-main-content button,button')].find(e => e.getBoundingClientRect().height > 0 && !e.disabled && (e.getAttribute('aria-label') === text || e.innerText.trim() === text)), text);
 const element = handle.asElement();
 if (!element && !optional) throw Error('No se encontró el control: ' + text);
 if (element) await element.click();
 await handle.dispose();
 await settle(page);
 return Boolean(element);
}
async function prepare(page, mode) {
 if (mode === 'registration') {
  for (const [name, value] of Object.entries({names:'Estudiante',lastNames:'Demostración',cedula:'1100002045',phone:'0990000001',address:'Loja'})) await page.type(`input[name="${name}"]`, value);
  await clickText(page, 'Siguiente');
  for (const [name, value] of Object.entries({institutionalEmail:'captura@unl.edu.ec',username:'captura.documental',password:'EjemploCaptura2026!'})) await page.type(`input[name="${name}"]`, value);
  await clickText(page, 'Siguiente');
 }
 if (mode === 'details') { const summary = await page.$('#sgp-main-content details summary'); if (summary) await summary.click(); }
 if (mode === 'accounts') await clickText(page, 'Estudiante', true);
 if (mode === 'announcement') await clickText(page, 'Enviar aviso');
 if (mode === 'practiceActions') await clickText(page, 'Acciones de la práctica');
 if (mode === 'review') { await clickText(page, 'Acciones'); await clickText(page, 'Revisar'); }
 if (mode === 'pdf') { await clickText(page, 'Acciones'); await clickText(page, 'Ver'); }
 if (mode === 'images') {
  await clickText(page, 'Expandir Personalización visual del inicio');
  await page.evaluate(() => [...document.querySelectorAll('h2')].find(e => e.textContent === 'Personalización visual del inicio')?.scrollIntoView({block:'start'}));
 }
 if (mode === 'offering') await page.evaluate(() => [...document.querySelectorAll('h2')].find(e => e.textContent === 'Prácticas del paralelo')?.scrollIntoView({block:'start'}));
 await settle(page);
}
(async () => {
 let connected;
 const auths = new Map();
 if (adminOnly) {
  const endpointFile = process.env.SGP_CAPTURAS_BROWSER_ENDPOINT || '/tmp/sgp-capturas-admin-endpoint';
  connected = await puppeteer.connect({browserWSEndpoint:fs.readFileSync(endpointFile,'utf8').trim()});
  for (const page of await connected.pages()) {
   if (!page.url().startsWith(origin)) continue;
   const auth = await page.evaluate(() => JSON.parse(localStorage.getItem('sgp-auth') || 'null'));
   if (!auth?.accessToken) continue;
   const response = await fetch(api+'/api/account/me', {headers:{Authorization:'Bearer '+auth.accessToken}});
   if (response.ok && (await response.json()).roles.includes('ROLE_ADMIN')) {auths.set('admin', auth);break;}
  }
  if (!auths.has('admin')) {await connected.disconnect();throw Error('Inicia sesión como administrador en la ventana de capturas.');}
 }
 const browser = await puppeteer.launch({executablePath:chromePath,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const failures = [];
 try {
  for (const [id, role, route, description, mode] of steps.filter(s => ((s[1] === 'admin') === adminOnly) && (!selectedIds || selectedIds.includes(s[0])))) {
   const code='CU-'+String(id).padStart(3,'0');
   const folder=code;
   const page=await browser.newPage();
   const errors=[], failedRequests=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('response',r=>{if(r.status()>=400 && new URL(r.url()).pathname.startsWith('/api/'))failedRequests.push({ruta:new URL(r.url()).pathname,estado:r.status()});});
   try {
    await page.setViewport(viewport);
    if (role!=='public' && !auths.has(role)) {
     const r=await fetch(api+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:accounts[role],password:process.env.SGP_CAPTURAS_DEMO_PASSWORD||'DemoPracticas2026!'})});
     if(!r.ok) throw Error('Autenticación de '+role+': '+r.status());
     auths.set(role,await r.json());
    }
    await page.evaluateOnNewDocument(auth=>{localStorage.clear();if(auth)localStorage.setItem('sgp-auth',JSON.stringify(auth));localStorage.setItem('sgp-theme-mode','light');},auths.get(role)||null);
    // Only authentication and read operations are needed. Never submit business forms.
    await page.setRequestInterception(true);
    page.on('request',r=>{const u=new URL(r.url());if(u.pathname.startsWith('/api/')&&!['GET','HEAD','OPTIONS'].includes(r.method()))return r.abort('blockedbyclient');return r.continue();});
    await page.goto(origin+'/#/'+route,{waitUntil:'networkidle0',timeout:40000});
    await page.waitForSelector(role==='public'?'h1':'#sgp-main-content h1',{timeout:25000});
    await settle(page);
    await prepare(page,mode);
    if (mode!=='images' && mode!=='offering') await page.evaluate(()=>window.scrollTo(0,0));
    const info=await page.evaluate(()=>{const main=document.querySelector('#sgp-main-content')||document.querySelector('main')||document.body;return {titulos:[...main.querySelectorAll('h1,h2')].map(e=>e.innerText).filter(Boolean),alertas:[...main.querySelectorAll('[role="alert"]')].map(e=>e.innerText).filter(Boolean),desbordamientoHorizontal:document.documentElement.scrollWidth>innerWidth+1};});
    if(errors.length || failedRequests.length || info.alertas.some(t=>/acceso denegado|no se pudo|error inesperado/i.test(t)))throw Error(JSON.stringify({errors,failedRequests,alertas:info.alertas}));
    await page.screenshot({path:path.join(output,folder,'interfaz.png'),fullPage:false});
    const screenshotHash=createHash('sha256').update(fs.readFileSync(path.join(output,folder,'interfaz.png'))).digest('hex');
    const item={caso:code,archivo:folder+'/interfaz.png',sha256:screenshotHash,fecha:new Date().toISOString(),url:origin+'/#/'+route,rol:role,descripcion:description,...info,erroresJavaScript:errors,solicitudesFallidas:failedRequests};
    report.capturas=report.capturas.filter(c=>c.caso!==code).concat(item).sort((a,b)=>a.caso.localeCompare(b.caso));save();
    console.log(code+' capturado: '+description);
   } catch(e) {failures.push({caso:code,motivo:e.message});console.error(code+': '+e.message);} finally {await page.close();}
  }
 } finally {await browser.close();if(connected)await connected.disconnect();}
 report.ultimoIntento={fecha:new Date().toISOString(),modo:adminOnly?'administrador':'demostracion',fallos:failures};save();
 console.log(JSON.stringify({capturas:report.capturas.length,fallos:failures}));
 if(failures.length)process.exitCode=1;
})().catch(e=>{console.error(e.message);process.exitCode=1;});
