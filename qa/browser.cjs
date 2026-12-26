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
await test('compression modes, text, links and exact original fallback',async()=>{
  await page.setViewportSize({width:320,height:780});
  await open('compress-pdf.html');
  const file=page.locator('#fileInput'),mode=page.locator('#compressionMode');
  const output=page.locator('#saveResult');
  const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.locator('#samplePdf').click();
  await mode.waitFor();await fit();
  await page.locator('#compressBtn').click();
  await output.waitFor();await fit();
  assert.equal(await output.innerText(),'Download PDF');
  await page.getByText('Compress another PDF').click();
  await file.setInputFiles({...sample,buffer:Buffer.from('invalid')});
  await page.getByText(/Cannot read this PDF/).waitFor();
  const jpg=await page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=900;c.height=800;
    const ctx=c.getContext('2d'),data=ctx.createImageData(900,800);
    for(let i=0;i<data.data.length;i+=4){
      const n=i/4;
      data.data.set([(n%900)%256,Math.floor(n/900)%256,(n*31)%256,255],i);
    }
    ctx.putImageData(data,0,0);
    return c.toDataURL('image/jpeg',.99);
  });
  const {PDFName,PDFString,PDFRawStream}=require('../public/pdf-lib.min.js');
  const doc=await PDFDocument.create(),sheet=doc.addPage([600,700]),photo=await doc.embedJpg(jpg);
  sheet.drawImage(photo,{x:10,y:10,width:480,height:420});
  sheet.drawText('Searchable invoice 123',{x:32,y:560,size:18});
  const ctx=doc.context;
  const link=ctx.register(ctx.obj({Type:'Annot',Subtype:'Link',Rect:[30,540,300,590],A:{S:'URI',URI:PDFString.of('https://example.org/')}}));
  sheet.node.set(PDFName.of('Annots'),ctx.obj([link]));
  sheet.node.addContentStream(ctx.register(ctx.stream('q Q\n'.repeat(5000))));
  const original=Buffer.from(await doc.save({useObjectStreams:false}));
  await file.setInputFiles({...sample,name:'long-name-'.repeat(9)+'invoice.pdf',buffer:original});
  await mode.waitFor();await fit();
  const compress=async value=>{
    await mode.selectOption(value);await page.locator('#compressBtn').click();
    await output.waitFor({timeoutMs:15000});await fit();
    const [download]=await Promise.all([page.waitForEvent('download'),output.click()]);
    return fs.readFileSync(await download.path());
  };
  for(const value of ['balanced','lossless','flat']){
    const data=await compress(value);
    console.log('COMPRESSION',value,original.length,data.length);
    assert.ok(data.length<original.length);
    const parsed=await PDFDocument.load(data),p=parsed.getPage(0);
    assert.deepEqual(p.getSize(),{width:600,height:700});
    const text=await page.evaluate(async bytes=>{
      const lib=await import('/pdfjs/pdf.min.mjs');
      lib.GlobalWorkerOptions.workerSrc='/pdfjs/pdf.worker.min.mjs';
      const task=lib.getDocument({data:Uint8Array.from(atob(bytes),c=>c.charCodeAt(0)),standardFontDataUrl:location.origin+'/pdfjs/standard_fonts/'});
      const pdf=await task.promise,pg=await pdf.getPage(1);
      const result=(await pg.getTextContent()).items.map(i=>i.str).join('');
      await task.destroy();return result;
    },data.toString('base64'));
    if(value==='flat'){assert.equal(text,'');continue}
    assert.match(text,/Searchable invoice 123/);
    assert.equal(p.node.Annots().lookup(0).lookup(PDFName.of('A')).lookup(PDFName.of('URI')).decodeText(),'https://example.org/');
    const img=parsed.context.enumerateIndirectObjects().map(([,o])=>o).find(o=>o instanceof PDFRawStream&&String(o.dict.get(PDFName.of('Subtype')))==='/Image');
    const jpeg=Buffer.from(jpg.split(',')[1],'base64');
    if(value==='lossless')assert.deepEqual(Buffer.from(img.contents),jpeg);
    else assert.ok(img.contents.length<jpeg.length);
  }
  await page.getByText('Compress another PDF').click();
  const tiny=await PDFDocument.create();tiny.addPage([120,120]);
  const bytes=Buffer.from(await tiny.save());
  await file.setInputFiles({...sample,buffer:bytes});await mode.waitFor();
  const back=await compress('flat');
  assert.deepEqual(back,bytes);assert.equal(await output.innerText(),'Download original');
  await page.setViewportSize({width:1024,height:780});
 });

 await require('./tasks.cjs')({page,open,test,sample});
 await test('server round trip',async()=>{
  await open('protect-pdf.html');await page.locator('#pdfInput').setInputFiles(sample);await page.locator('#pdfPassword').fill('sample-123');
  const [file]=await Promise.all([page.waitForEvent('download'),page.locator('#btnProtect').last().click()]);
  const buffer=fs.readFileSync(await file.path());
  await open('compress-pdf.html');
  await page.locator('#fileInput').setInputFiles({...sample,buffer});
  await page.getByText(/Password-protected PDF/).waitFor();
  await open('unlock-pdf.html');await page.locator('#fileInput').setInputFiles({...sample,buffer});await page.locator('#passInput').fill('sample-123');
  const [back]=await Promise.all([page.waitForEvent('download'),page.locator('#unlockBtn').click()]);
  assert.equal((await PDFDocument.load(fs.readFileSync(await back.path()))).getPageCount(),3);
 });
 fs.writeFileSync(dir+'/issues.json',JSON.stringify(problems));
 if(problems.length||results.length!==routes.length*widths.length)process.exitCode=1;
 }finally{await browser.close()}
})();
