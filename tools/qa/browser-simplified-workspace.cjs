/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          browser-simplified-workspace.cjs
 * @fecha         2026-12-07 01:24:11
 * @nota          Comprueba el comportamiento de el módulo browser-simplified-workspace mediante pruebas de regresión.
 */

/* Visual contracts in a production build: isolated administration and real read-only role flows. */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {puppeteer,chromePath,buildPath}=require('./runtime.cjs');
const project=path.resolve(__dirname,'../..');
const output=process.env.SGP_VISUAL_QA_OUTPUT;
if(!output)throw new Error('Falta SGP_VISUAL_QA_OUTPUT');
const defaults=require(path.join(project,'PC01_FrontEnd/src/config/institutionalDefaults.json'));
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const checks=[],errors=[],writes=[];let sessionsClosed=0;
const server=http.createServer((req,res)=>{
 if(req.url.startsWith('/api/')){
  if(!['GET','OPTIONS'].includes(req.method)){writes.push({path:req.url,method:req.method});res.writeHead(409);return res.end('QA does not write business records');}
  const proxy=http.request({host:'127.0.0.1',port:8080,path:req.url,method:req.method,headers:req.headers},upstream=>{res.writeHead(upstream.statusCode,upstream.headers);upstream.pipe(res);});
  proxy.on('error',()=>{res.writeHead(502);res.end();});req.pipe(proxy);return;
 }
 const relative=new URL(req.url,'http://localhost').pathname;
 let file=path.resolve(buildPath,'.'+(relative==='/'?'/index.html':decodeURIComponent(relative)));
 if(!file.startsWith(buildPath+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}
 res.setHeader('Content-Type',({'.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.json':'application/json'})[path.extname(file)]||'text/html');fs.createReadStream(file).pipe(res);
});
async function clickText(page,text){
 await page.waitForFunction(label=>[...document.querySelectorAll('button')].some(b=>b.textContent.trim()===label),{},text);
 await page.evaluate(label=>[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===label).click(),text);await pause(200);
}
async function configure(page,{auth,palette='unl',mode='light',width=1440}){
 await page.setViewport({width,height:width<800?900:1000,isMobile:width<800,hasTouch:width<800});
 await page.evaluateOnNewDocument(({auth,palette,mode})=>{
  if(auth)localStorage.setItem('sgp-auth',JSON.stringify(auth));else localStorage.removeItem('sgp-auth');
  localStorage.setItem('sgp-language','es');localStorage.setItem('sgp-theme-mode',mode);localStorage.setItem('sgp-color-theme',palette);
 },{auth,palette,mode});
 page.on('pageerror',e=>errors.push({message:e.message}));
}
async function capture(page,name,source){
 await pause(250);
 const state=await page.evaluate(()=>({width:innerWidth,overflow:document.documentElement.scrollWidth>innerWidth+1,mode:document.documentElement.dataset.theme,palette:document.documentElement.dataset.colorTheme}));
 assert(!state.overflow,`${name}: desbordamiento horizontal`);
 const identity=await page.$$eval('[data-profile-identity]',nodes=>nodes.every(node=>node.scrollWidth<=node.clientWidth+1));
 assert(identity,`${name}: identidad recortada`);
 checks.push({name,source,...state});await page.screenshot({path:path.join(output,name+'.png')});
}
(async()=>{
 fs.mkdirSync(output,{recursive:true});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await puppeteer.launch({executablePath:chromePath,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server']});
 try {
  for(const [role,username] of [['estudiante','demo2026.valentina.jaramillo'],['tutor','demo2026.andres.cordova'],['institucional','demo2026.elena.benitez']]){
   let auth;try{
    const login=await fetch('http://127.0.0.1:8080/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username,password:process.env.SGP_DEMO_PASSWORD||'DemoPracticas2026!'})});assert.equal(login.status,200);auth=await login.json();
    const context=await browser.createBrowserContext();const page=await context.newPage();await configure(page,{auth});
    await page.goto(origin+'/#/practices',{waitUntil:'networkidle0'});
    if(role!=='estudiante'){
     await page.waitForSelector('.sgp-workflow-card img');
     await capture(page,role+'-portadas','real-api');
     await page.click('.sgp-workflow-card');
    }
    await page.waitForSelector('.sgp-practice-row');await page.waitForFunction(()=>![...document.querySelectorAll('.sgp-practice-row')].some(n=>n.textContent.includes('Cargando…')));
    assert.equal(await page.$$eval('.sgp-practice-row img',n=>n.length),0);
    assert.equal(await page.$$eval('.sgp-page-header',nodes=>nodes.some(n=>n.textContent.includes('Aviso institucional'))),false);
    await capture(page,role+'-filas','real-api');
    if(role!=='estudiante'){
     const course=new URLSearchParams(page.url().split('?')[1]).get('course');assert(course);
     await page.type('input[aria-label="Buscar prácticas"]','sin-coincidencias-qa');
     await page.waitForFunction(()=>document.body.textContent.includes('Sin coincidencias'));
     assert(page.url().includes('course='+course));await capture(page,role+'-sin-resultados','real-api');
     await clickText(page,'Limpiar búsqueda');await page.waitForSelector('.sgp-practice-row');
     assert(page.url().includes('course='+course));
     await page.select('select[aria-label="Estado de las prácticas"]','history');await pause(200);assert(page.url().includes('course='+course));
     await page.select('select[aria-label="Estado de las prácticas"]','current');await page.waitForSelector('.sgp-practice-row');
     await page.click('.sgp-practice-row');await page.waitForSelector('nav[aria-label="Ruta de la práctica"]');
     await page.click('nav[aria-label="Ruta de la práctica"] button');await page.waitForSelector('.sgp-practice-row');assert(page.url().includes('course='+course));
    }
    await page.setViewport({width:390,height:844,isMobile:true,hasTouch:true});await capture(page,role+'-movil','real-api');
    await context.close();
   }finally{if(auth){await fetch('http://127.0.0.1:8080/api/auth/logout',{method:'POST',headers:{Authorization:'Bearer '+auth.accessToken}});sessionsClosed++;}}
  }
  // Simulated catalog with long lists to exercise the shared chooser inside a real form modal.
  const context=await browser.createBrowserContext();const page=await context.newPage();await configure(page,{auth:{username:'qa.admin',accessToken:'isolated-fixture'},width:390});
  await page.setRequestInterception(true);
  page.on('request',req=>{
   const u=new URL(req.url());if(!u.pathname.startsWith('/api/'))return req.continue();
   if(!['GET','OPTIONS'].includes(req.method())){writes.push({path:u.pathname,method:req.method()});return req.respond({status:409,body:'QA write blocked'});}
   let data=[];
   if(u.pathname==='/api/public/institutional-defaults')data=defaults;
   if(u.pathname==='/api/account/me')data={id:1,username:'qa.admin',names:'Administración',lastNames:'Prueba',roles:['ROLE_ADMIN'],enabled:true};
   if(u.pathname==='/api/faculties')data=Array.from({length:12},(_,i)=>({id:i+1,name:i===8?'Educación especial':`Facultad ${i+1}`,active:true}));
   if(u.pathname.endsWith('/count'))data={count:0};
   req.respond({status:200,contentType:'application/json',body:JSON.stringify(data)});
  });
  await page.goto(origin+'/#/courses',{waitUntil:'networkidle0'});await clickText(page,'Crear paralelo');
  const selector='.sgp-modal-dialog input[role="combobox"]';await page.waitForSelector(selector);
  await page.tap(selector);await page.type(selector,'educacion');await page.waitForSelector('[role="option"]');
  const bounds=await page.$eval('[role="listbox"]',n=>{const r=n.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom};});assert(bounds.left>=0&&bounds.right<=390&&bounds.top>=0&&bounds.bottom<=844);
  await capture(page,'selector-busqueda-movil','simulated-api');
  await page.tap('[role="option"]');assert.equal(await page.$eval(selector,n=>n.value),'Educación especial');
  await page.tap(selector);await page.type(selector,'inexistente');await page.keyboard.press('Escape');assert.equal(await page.$eval(selector,n=>n.value),'Educación especial');assert(await page.$('.sgp-modal-dialog'));
  await page.tap(selector);await page.type(selector,'Facultad 12');await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');assert.equal(await page.$eval(selector,n=>n.value),'Facultad 12');
  await capture(page,'selector-elegido-movil','simulated-api');await page.keyboard.press('Escape');assert.equal(await page.$('.sgp-modal-dialog'),null);
  await context.close();assert.equal(writes.length,0);assert.deepEqual(errors,[]);
 }catch(e){errors.push({message:e.message});throw e;}
 finally{fs.writeFileSync(path.join(output,'resultado.json'),JSON.stringify({checks,errors,writes,sessionsClosed},null,2));await browser.close();await new Promise(resolve=>server.close(resolve));}
 console.log(JSON.stringify({checks:checks.length,errors:errors.length,writes:writes.length,sessionsClosed}));
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
