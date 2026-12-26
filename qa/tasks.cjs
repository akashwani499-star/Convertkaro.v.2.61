const assert=require('node:assert/strict');
const fs=require('node:fs');
const {PDFDocument}=require('../public/pdf-lib.min.js');
const {execFileSync}=require('node:child_process');
module.exports=async function tasks({page,open,test,sample}){
 const el=s=>page.locator(s);
 const action=fn=>el('[onclick^="'+fn+'("]').first().click();
 const download=async fn=>{
   const [d]=await Promise.all([page.waitForEvent('download',{timeout:12000}),fn()]);
   return fs.readFileSync(await d.path());
 };
 const unzip=data=>JSON.parse(execFileSync('python3',['-c',`import zipfile,io,sys,json
with zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read())) as z:
 assert z.testzip() is None
 print(json.dumps([z.read(x)[:6].hex() for x in z.namelist() if not x.endswith('/')]))`],{input:data}));
 const drop=async(selector,file)=>{
   const sent=await el(selector).evaluate((zone,{name,mimeType,data})=>{
    const transfer=new DataTransfer();
    transfer.items.add(new File([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],name,{type:mimeType}));
    const e=new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:transfer});
    zone.dispatchEvent(e);return e.defaultPrevented;
   },{name:file.name,mimeType:file.mimeType,data:file.buffer.toString('base64')});
   assert.ok(sent,'Drop ignored');
 };
 const image=async(noise=false)=>({name:'sample.png',mimeType:'image/png',buffer:Buffer.from(await page.evaluate(noise=>{
   const c=document.createElement('canvas');c.width=800;c.height=noise?600:160;
   const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);
   if(noise){
     const data=ctx.createImageData(c.width,c.height);
     for(let i=0;i<data.data.length;i+=4)data.data.set([i%251,i%137,i%89,255],i);
     ctx.putImageData(data,0,0);
   }else{ctx.font='64px sans-serif';ctx.fillStyle='black';ctx.fillText('DOCUMENT 123',35,100)}
   return c.toDataURL().split(',')[1];
 },noise),'base64')});
 await test('split individual PDF files',async()=>{
   await open('split-pdf.html');await el('#fileInput').setInputFiles(sample);
   const files=unzip(await download(()=>el('#splitBtn').click()));
   assert.equal(files.length,3);assert.ok(files.every(h=>h.startsWith('25504446')));
 });
 await test('PDF to PNG archive',async()=>{
   await open('pdf-to-image.html');await el('#fileInput').setInputFiles(sample);
   await el('#fmtPng').click();await page.getByRole('button',{name:'72',exact:true}).click();
   const files=unzip(await download(()=>el('#convertBtn').click()));
   assert.equal(files.length,3);assert.ok(files.every(h=>h.startsWith('89504e47')));
 });
 await test('image to PDF',async()=>{
   await open('image-to-pdf.html');await el('#fileInput').setInputFiles(await image());
   const bytes=await download(()=>el('#mergeBtn').click());
   assert.equal((await PDFDocument.load(bytes)).getPageCount(),1);
 });
 await test('photo target and drop',async()=>{
   await open('compress-image.html');await drop('#uploadZone',await image(true));
   await el('#livePreviewImg[src^="data:"]').waitFor();
   const bytes=await download(()=>action('downloadFinalImage'));
   assert.equal(bytes[0],255);assert.ok(bytes.length<=51200,'JPG over budget '+bytes.length);
 });
 await test('watermark and drop',async()=>{
   await open('watermark-pdf.html');await drop('#uploadZone',sample);
   await el('.wmOverlay').waitFor();
   const bytes=await download(()=>el('#actionBtn').click());
   assert.equal((await PDFDocument.load(bytes)).getPageCount(),3);assert.ok(bytes.length>sample.buffer.length);
 });
 await test('crop all and drop',async()=>{
   await open('crop-pdf.html');await drop('#uploadArea',sample);
   await el('.cropper-crop-box').waitFor();await action('applyToAll');
   const doc=await PDFDocument.load(await download(()=>el('#btnCrop').click()));
   assert.equal(doc.getPageCount(),3);
   for(const p of doc.getPages())assert.ok(Math.abs(p.getCropBox().width/p.getWidth()-.9)<.03);
 });
 await test('QR PNG',async()=>{
   await open('qr-generator.html');await el('#qrText').fill('ConvertKaro');await action('generateQR');
   const bytes=await download(()=>el('#downloadBtn').click());assert.equal(bytes.toString('hex',0,4),'89504e47');
 });
 await test('age month boundary',async()=>{
   await open('age-calculator.html');await el('#dobInput').fill('31/01/2025');await el('#targetDate').fill('01/03/2025');
   await action('calculateAge');assert.equal(await el('#resDays').innerText(),'01');
 });
 await test('typing mode and score',async()=>{
   await open('typing-test.html');await el('#typeInput').pressSequentially((await el('#displayBox').innerText()).trim()+' ');
   assert.equal(await el('#errorsDisplay').innerText(),'0');await el('#btnModeType').click();
   await el('.word.current').waitFor();assert.equal(await el('#timeLeft').innerText(),'180');
 });
 await test('Hindi round trip',async()=>{
   await open('unicode convertor.htm');
   for(const name of ['4CGandhi','Kruti Dev']){
    await el('.toggle-btn').filter({hasText:name}).click();await el('#unicode_text').fill('भारत');
    await action('executeConversion');const value=await el('#legacy_text').inputValue();assert.ok(value&&value!=='भारत',name);
    await action('toggleDirection');await el('#unicode_text').evaluate(e=>e.value='');await action('executeConversion');
    assert.equal((await el('#unicode_text').inputValue()).trim(),'भारत');await action('toggleDirection');
   }
 });
 await test('OCR English',async()=>{
   await open('Extract Text _OCR.HTML');await el('#fileInput').setInputFiles(await image());
   await el('#langSelect').selectOption('eng');await el('#startBtn').click();
   await page.waitForFunction(()=>document.getElementById('resultText').value.length>0||!document.getElementById('startBtn').disabled,null,{timeout:30000});
   assert.match(await el('#resultText').inputValue(),/DOCUMENT/i);
 });
};
