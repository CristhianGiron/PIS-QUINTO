/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          browser-visual-consistency.cjs
 * @fecha         2026-12-07 01:24:11
 * @nota          Comprueba el comportamiento de el módulo browser-visual-consistency mediante pruebas de regresión.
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
const fixtureAccounts=[{id:2,username:'visual.student',names:'Ana',lastNames:'Torres',roles:['ROLE_ESTUDIANTE'],enabled:true,locked:false,institutionalEmail:'qa@example.test'}];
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
 try{
  // Administrators: deterministic fixture, no request reaches the application DB.
  for(const palette of ['unl','claro','bosque'])for(const mode of ['light','dark']){
   const context=await browser.createBrowserContext();const page=await context.newPage();
   const width=palette==='claro'?390:1440;
   await configure(page,{auth:{username:'visual.admin',accessToken:'isolated-visual-fixture'},palette,mode,width});
   await page.setRequestInterception(true);
   page.on('request',req=>{
    const u=new URL(req.url());if(!u.pathname.startsWith('/api/'))return req.continue();
    if(!['GET','OPTIONS'].includes(req.method())){writes.push({path:u.pathname,method:req.method(),source:'fixture'});return req.respond({status:409,body:'QA write blocked'});}
    let data=[];
    if(u.pathname==='/api/public/institutional-defaults')data=defaults;
    if(u.pathname==='/api/account/me')data={id:1,username:'visual.admin',names:'Administración',lastNames:'de prueba',roles:['ROLE_ADMIN'],enabled:true};
    if(u.pathname==='/api/account/search'||u.pathname==='/api/account')data={content:fixtureAccounts,totalElements:1,totalPages:1};
    if(u.pathname.endsWith('/count'))data={count:0};
    return req.respond({status:200,contentType:'application/json',body:JSON.stringify(data)});
   });
   await page.goto(origin+'/#/accounts',{waitUntil:'networkidle0'});
   await page.waitForSelector('.sgp-workflow-card');
   await page.evaluate(()=>[...document.querySelectorAll('.sgp-workflow-card')].find(b=>b.textContent.startsWith('Estudiante')).click());
   await page.waitForSelector('button[title="Crear usuario"]');
   await capture(page,`admin-${palette}-${mode}-list`,'simulated-api');
   await page.click('button[title="Crear usuario"]');await page.waitForSelector('.sgp-modal-dialog input');
   const geometry=await page.$$eval('.sgp-modal-dialog .sgp-form-control',nodes=>nodes.filter(n=>n.getBoundingClientRect().width>0&&n.tagName!=='TEXTAREA').map(n=>({radius:getComputedStyle(n).borderRadius,height:n.getBoundingClientRect().height})));
   assert(geometry.length>2);assert(geometry.every(n=>n.radius==='10px'&&n.height>=43),JSON.stringify(geometry));
   await capture(page,`admin-${palette}-${mode}-form`,'simulated-api');await page.keyboard.press('Escape');
   await clickText(page,'Abrir visual.student');
   await page.waitForSelector('button[aria-haspopup="menu"]');await page.click('button[aria-haspopup="menu"]');await clickText(page,'Desactivar');
   await page.waitForSelector('[data-confirm-dialog="true"]');
   const modal=await page.$eval('[data-confirm-dialog="true"]',node=>({shared:node.classList.contains('sgp-modal-dialog'),danger:!!node.querySelector('button[data-intent="danger"]'),close:!!node.querySelector('.sgp-icon-button')}));
   assert(modal.shared&&modal.danger&&modal.close);
   await capture(page,`admin-${palette}-${mode}-confirmation`,'simulated-api');await clickText(page,'Cancelar');
   assert.equal(await page.$$eval('[data-confirm-dialog="true"]',nodes=>nodes.length),0);
   await context.close();
  }
  // Public access uses the live catalogues; no registration is submitted.
  for(const mode of ['light','dark']){
   const context=await browser.createBrowserContext();const page=await context.newPage();await configure(page,{mode,width:390});
   for(const route of ['','register']){await page.goto(origin+'/#/'+route,{waitUntil:'networkidle0'});await page.waitForSelector('.login-card');await capture(page,`public-${mode}-${route||'login'}`,'real-api');}
   await context.close();
  }
  // Real demo sessions are read-only and are explicitly closed even after an assertion failure.
  const roles=[['estudiante','demo2026.valentina.jaramillo'],['direccion-practicas','demo2026.marcela.velez'],['tutoria-practicas','demo2026.andres.cordova'],['tutoria-institucional','demo2026.elena.benitez'],['direccion-institucion','demo2026.teresa.cabrera']];
  for(const [role,username] of roles){
   let auth;try{
    const login=await fetch('http://127.0.0.1:8080/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username,password:process.env.SGP_DEMO_PASSWORD||'DemoPracticas2026!'})});assert.equal(login.status,200);auth=await login.json();
    for(const [mode,width] of [['light',1440],['dark',390]]){
     const context=await browser.createBrowserContext();const page=await context.newPage();await configure(page,{auth,mode,width});
     page.on('response',response=>{if(new URL(response.url()).pathname.startsWith('/api/')&&response.status()>=400)errors.push({role,path:new URL(response.url()).pathname,status:response.status()});});
     for(const route of ['profile',role==='direccion-institucion'?'institution-work':'practices']){
      await page.goto(origin+'/#/'+route,{waitUntil:'networkidle0'});await page.waitForSelector('#sgp-main-content h1');await capture(page,`${role}-${mode}-${route}`,'real-api');
     }
     await context.close();
    }
   }finally{if(auth){const logout=await fetch('http://127.0.0.1:8080/api/auth/logout',{method:'POST',headers:{Authorization:'Bearer '+auth.accessToken}});assert.equal(logout.status,200);sessionsClosed++;}}
  }
  assert.equal(writes.length,0);assert.deepEqual(errors,[]);
 }catch(e){errors.push({message:e.message});throw e;}
 finally{
  fs.writeFileSync(path.join(output,'resultado.json'),JSON.stringify({checks,errors,writes,sessionsClosed},null,2));
  await browser.close();await new Promise(resolve=>server.close(resolve));
 }
 console.log(JSON.stringify({checks:checks.length,errors:errors.length,writes:writes.length,sessionsClosed}));
})().catch(e=>{console.error(e.message);process.exitCode=1;});
