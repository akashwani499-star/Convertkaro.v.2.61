// Run against the isolated local Docker container. Only synthetic files are used.
const fs=require('node:fs'), assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {PDFDocument}=require('../public/pdf-lib.min.js');
const {demoPdf}=require('../public/engine.js');
const base='http://127.0.0.1:3000/';
const dir='qa-results';
fs.mkdirSync(dir,{recursive:true});
const routes=fs.readdirSync('public').filter(s=>/\.html?$/i.test(s)).sort();
const widths=[320,375,768,1024,1440,1920];
const results=[],problems=[],shots={375:[],1440:[]};
const fail=(label,error)=>{const text=label+' '+String(error).slice(0,240);console.log('CHECKPOINT FAIL',text);problems.push(text)};
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 const page=await browser.newPage({deviceScaleFactor:1,acceptDownloads:true});
 page.setDefaultTimeout(7000);
 page.on('pageerror',error=>fail(page.url(),error.message));
 const open=async name=>{
  const r=await page.goto(base+encodeURIComponent(name),{waitUntil:'domcontentloaded',timeout:18000});
  assert.equal(r.status(),200);
 };
 for(const route of routes){
  try{
   await open(route);
   if(route==='typing-test.html'){
    await page.evaluate(()=>document.querySelector('#displayBox').textContent=spellDictionary.reduce((a,b)=>a.length>=b.length?a:b));
   }
   for(const width of widths){
    await page.setViewportSize({width,height:900});
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
    const data=await page.evaluate(()=>{
     const $=s=>document.querySelector(s), header=$('.ck-bar'),box=header.getBoundingClientRect();
     const conflict=[...document.querySelectorAll('body *')].filter(el=>{
      const b=el.getBoundingClientRect();
      return b.width>2&&b.height>2&&b.right>innerWidth+2&&getComputedStyle(el).visibility!=='hidden'&&!el.closest('.ck-sr,.ck-skip,script,style,[hidden]');
     }).slice(0,4).map(el=>el.id||el.className||el.tagName);
     const brand=$('.brand,.logo').getBoundingClientRect();
     const links=$('.ck-toggle').hidden?$('#ck-links'):$('.ck-toggle');
     const errors=[];
     if(document.documentElement.scrollWidth>innerWidth+1||conflict.length)errors.push('overflow '+JSON.stringify(conflict));
     if(Math.abs(box.height-68)>1||brand.right>links.getBoundingClientRect().left+1)errors.push('header '+box.height);
     if(document.querySelectorAll('h1').length!==1||!$('main')||!$('footer')||!$('title')||!$('meta[name=description]'))errors.push('structure');
     if(getComputedStyle(header).position!=='sticky')errors.push('position');
     if([...document.querySelectorAll('input,textarea,select')].some(x=>!x.labels?.length&&!x.getAttribute('aria-label')&&!x.title))errors.push('unlabelled input');
     const prompt=$('#displayBox.display-single');
     if(prompt&&prompt.scrollWidth>prompt.clientWidth+1)errors.push('spelling prompt');
     const nav=performance.getEntriesByType('navigation')[0];
     return {width:innerWidth,errors,dcl:Math.round(nav.domContentLoadedEventEnd),body:getComputedStyle(document.body).backgroundColor};
    });
    results.push({route,...data});if(data.errors.length)fail(route+' '+width,data.errors);
    if(width===375||width===1440){
      const img=await page.screenshot({path:dir+'/'+width+'-'+route+'.jpg',type:'jpeg',quality:80,animations:'disabled',fullPage:true});
      shots[width].push([route,img.toString('base64')]);
    }
    if(width===320){
     await page.locator('.ck-toggle').click();
     assert.ok(await page.locator('#ck-links').isVisible());
     await page.keyboard.press('Escape');
     assert.equal(await page.locator('.ck-toggle').getAttribute('aria-expanded'),'false');
    }
   }
   await page.evaluate(()=>scrollTo(0,document.body.scrollHeight));
   assert.ok(Math.abs((await page.locator('.ck-bar').boundingBox()).y)<2);
  }catch(e){fail(route,e)}
 }
 fs.writeFileSync(dir+'/layout.json',JSON.stringify(results,null,2));
 console.log('CHECKPOINT layout',results.length,'of',routes.length*widths.length,'pages',routes.length);
 for(const key of [375,1440]){
  const batches=shots[key];
  for(let k=0;k<batches.length;k+=6){
   const sheet=await page.evaluate(async({rows,key})=>{
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    const cols=key===375?3:2,w=key===375?255:510,h=key===375?545:300;
    canvas.width=w*cols;canvas.height=(h+22)*Math.ceil(rows.length/cols);
    ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='black';ctx.font='15px sans-serif';
    for(const [i,[name,src]] of rows.entries()){
     const im=new Image();im.src='data:image/jpeg;base64,'+src;await im.decode();
     const x=i%cols*w,y=Math.floor(i/cols)*(h+22),height=Math.min(im.height,h*im.width/w);
     ctx.fillText(name,x+4,y+16);ctx.drawImage(im,0,0,im.width,height,x,y+22,w,height*w/im.width);
    }
    return canvas.toDataURL('image/jpeg',.69).split(',')[1];
   },{rows:batches.slice(k,k+6),key});
   for(let b=0;b<sheet.length;b+=6000)console.log('REVIEWIMAGE',key,k,b,sheet.slice(b,b+6000));
  }
 }
 const test=async(label,fn)=>{try{await fn();console.log('CHECKPOINT OK',label)}catch(e){fail(label,e)}};
 await page.setViewportSize({width:1024,height:780});
 await test('homepage lab samples',async()=>{
  const lab=await browser.newPage({deviceScaleFactor:1});
  await lab.addInitScript({content:fs.readFileSync('node_modules/web-vitals/dist/web-vitals.iife.js','utf8')+'\n;window.metrics={};for(const key of ["LCP","CLS","INP"])webVitals["on"+key](m=>window.metrics[key]=m.value,{reportAllChanges:true})'});
  for(const width of [375,1440]){
   await lab.setViewportSize({width,height:900});
   await lab.goto(base);await lab.waitForTimeout(600);
   await lab.locator('#search').click();await lab.keyboard.type('rotate',{delay:80});
   await lab.keyboard.press('Escape');await lab.waitForTimeout(1200);
   console.log('LABMETRIC',width,JSON.stringify(await lab.evaluate(()=>window.metrics)));
  }
  await lab.close();
 });
 await test('text actions',async()=>{
  await open('text-tools.html');
  await page.locator('#mainText').fill('Hindi हिंदी');
  await page.getByText('UPPERCASE',{exact:true}).click();
  assert.equal(await page.locator('#mainText').inputValue(),'HINDI हिंदी');
  await page.getByText('Clear',{exact:true}).click();
  assert.equal(await page.locator('#mainText').inputValue(),'');
 });
 await test('search filters navigation',async()=>{
  await open('index.html');await page.keyboard.press('/');
  assert.ok(await page.locator('#search').evaluate(e=>e===document.activeElement));
  assert.match(await page.locator('a.card').filter({hasText:'Hindi font converter'}).innerText(),/Kruti Dev/);
  assert.match(await page.locator('a.card').filter({hasText:'Typing test'}).innerText(),/typing speed/);
  await page.locator('#search').fill('no-such-tool');
  await page.locator('#empty button').click();
  assert.equal(await page.locator('.card:visible').count(),29);
  await page.locator('#search').fill('हिंदी');
  assert.ok(await page.locator('.card:visible').count()>=2);
  await page.locator('#search').fill('');await page.getByRole('button',{name:'Pages',exact:true}).click();
  assert.equal(await page.locator('.card:visible').count(),10);
  await page.locator('a[href="rotate.html"]').click();await page.goBack();
  assert.equal(await page.locator('.card:visible').count(),10);
 });
 for(const slug of ['organize','rotate','number','remove','resize','reverse','sheets','alternate','blank','extract']){
  await test(slug,async()=>{
   await open(slug+'.html');await page.locator('#demo').click();
   if(slug==='organize'){
    await page.locator('.tile img').first().waitFor();
    await page.locator('.tile').nth(2).dragTo(page.locator('.tile').first());
    assert.equal(await page.locator('[name=pages]').inputValue(),'3, 1, 2');
   }
   if(slug==='rotate'){
    await page.locator('[name=pages]').fill('5');await page.locator('button[type=submit]').click();
    await page.getByText('Choose pages from 1 to 3.').waitFor();await page.locator('[name=pages]').fill('2');
   }
   await page.locator('button[type=submit]').click();await page.locator('#preview').waitFor();
   const [file]=await Promise.all([page.waitForEvent('download'),page.locator('#download').click()]);
   const doc=await PDFDocument.load(fs.readFileSync(await file.path()));
   assert.equal(doc.getPageCount(),({blank:4,extract:2,remove:2,sheets:2,alternate:2})[slug]||3);
   if(slug==='rotate')assert.equal(doc.getPage(1).getRotation().angle,90);
   await page.locator('#clear').click();assert.ok(await page.locator('#download').isHidden());
  });
 }
 const sample={name:'test.pdf',mimeType:'application/pdf',buffer:Buffer.from(await demoPdf(require('../public/pdf-lib.min.js')))};
 await test('merge two PDFs',async()=>{
  await open('merge-pdf.html');
  await page.locator('#fileInput').setInputFiles([sample,{...sample,name:'second.pdf'}]);
  await page.locator('#mergeBtn').click();
  const [file]=await Promise.all([page.waitForEvent('download'),page.locator('#downloadBtn').click()]);
  assert.equal((await PDFDocument.load(fs.readFileSync(await file.path()))).getPageCount(),6);
 });
 await test('keyboard DOCX picker',async()=>{
  await open('word-to-pdf.html');
  const zone=page.locator('#uploadZone');await zone.focus();
  const [chooser]=await Promise.all([page.waitForEvent('filechooser'),zone.press('Enter')]);
  assert.equal(await chooser.element().getAttribute('id'),'fileInput');
 });
 await test('DOCX text to PDF',async()=>{
  await open('word-to-pdf.html');
  const buffer=require('node:child_process').execFileSync('python3',['-c',`
from zipfile import ZipFile
from io import BytesIO
import sys
data=BytesIO()
with ZipFile(data,'w') as z:
 z.writestr('word/document.xml','<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Sample paragraph</w:t></w:r></w:p></w:body></w:document>')
sys.stdout.buffer.write(data.getvalue())`]);
  await page.locator('#fileInput').setInputFiles({name:'sample.docx',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',buffer});
  await page.locator('#docPreview').filter({hasText:'Sample paragraph'}).waitFor();
  const [file]=await Promise.all([page.waitForEvent('download'),page.locator('#btnDownload').click()]);
  assert.ok((await PDFDocument.load(fs.readFileSync(await file.path()))).getPageCount()>=1);
 });
 await test('invalid PDF and recovery',async()=>{
  await open('rotate.html');await page.locator('#file').setInputFiles({...sample,buffer:Buffer.from('broken')});
  await page.getByText(/Cannot process/).waitFor();await page.locator('#file').setInputFiles(sample);
  await page.locator('[name=pages]').waitFor();
 });
 await test('server round trip',async()=>{
  await open('protect-pdf.html');await page.locator('#pdfInput').setInputFiles(sample);await page.locator('#pdfPassword').fill('sample-123');
  const [file]=await Promise.all([page.waitForEvent('download'),page.locator('#btnProtect').last().click()]);
  const buffer=fs.readFileSync(await file.path());
  await open('unlock-pdf.html');await page.locator('#fileInput').setInputFiles({...sample,buffer});await page.locator('#passInput').fill('sample-123');
  const [back]=await Promise.all([page.waitForEvent('download'),page.locator('#unlockBtn').click()]);
  assert.equal((await PDFDocument.load(fs.readFileSync(await back.path()))).getPageCount(),3);
 });
 fs.writeFileSync(dir+'/issues.json',JSON.stringify(problems));
 if(problems.length||results.length!==routes.length*widths.length)process.exitCode=1;
 }finally{await browser.close()}
})();
