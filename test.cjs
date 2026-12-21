const test=require('node:test'),assert=require('node:assert/strict');
const lib=require('./public/pdf-lib.min.js'),{transform,selection}=require('./public/engine.js');
async function fixture(){
 const doc=await lib.PDFDocument.create();
 for(let i=1;i<=4;i++){
  const p=doc.addPage([200+i,400]);
  p.drawText(String(i),{x:30,y:50});
 }
 return doc.save();
}
test('sample and two-up printing preserve odd last page',async()=>{
 const input=await lib.PDFDocument.load(await require('./public/engine.js').demoPdf(lib));
 assert.equal(input.getPageCount(),3);
 input.getPage(1).setRotation(lib.degrees(90));
 const result=await lib.PDFDocument.load(await transform(lib,input,'sheets',{}));
 assert.equal(result.getPageCount(),2);
 for(const p of result.getPages()){
  assert.equal(p.getWidth(),841.89);
  assert.ok(p.node.Contents());
 }
});
test('ranges',()=>{
 assert.deepEqual(selection('3-1,2',3),[2,1,0,1]);
 for(const bad of ['','4','0','1,','-1','a','2.3','1-600'])assert.throws(()=>selection(bad,3));
});
for(const [mode,opt,expected] of [
 ['organize',{pages:'3,1,3'},[203,201,203]],['extract',{pages:'2-3'},[202,203]],['remove',{pages:'1,4'},[202,203]],
 ['alternate',{parity:1},[202,204]],['alternate',{parity:0},[201,203]],['reverse',{},[204,203,202,201]],
 ['blank',{after:2},[201,202,202,203,204]],['rotate',{angle:90,pages:'2,2,4'}],['number',{position:'bottom'}],
 ['resize',{size:'A4'},[595.28,595.28,595.28,595.28]]
])test(mode,async()=>{
 const doc=await lib.PDFDocument.load(await fixture());
 const result=await lib.PDFDocument.load(await transform(lib,doc,mode,opt));
 assert.deepEqual(result.getPages().map(p=>p.getWidth()),expected||[201,202,203,204]);
 if(mode==='rotate')assert.deepEqual(result.getPages().map(p=>p.getRotation().angle),[0,90,0,90]);
 if(mode==='number')assert.ok(result.getPage(0).node.Contents().size()>1);
});
test('reject removal of all pages',async()=>assert.rejects(transform(lib,await lib.PDFDocument.load(await fixture()),'remove',{pages:'1-4'})));
if(process.env.TEST_API)test('API round trip, invalid data, wrong password, blocked origin, oversize',async t=>{
 process.env.ALLOWED_ORIGINS='https://ck-test.example';
 const app=require('./api/server');
 const http=require('node:http'),{Duplex}=require('node:stream');
 async function send(route,file,password='demo pass',origin='https://ck-test.example'){
  const body=new FormData();if(file)body.append('pdfFile',new Blob([file],{type:'application/pdf'}),'sample.pdf');
  body.append('password',password);
  const request=new Request('http://localhost/api/'+route,{method:'POST',headers:{origin},body});
  const bytes=Buffer.from(await request.arrayBuffer());
  const socket=new Duplex({read(){},write(chunk,enc,cb){cb()}});
  const req=new http.IncomingMessage(socket);
  req.url='/api/'+route;req.method='POST';req.headers={...Object.fromEntries(request.headers),'content-length':String(bytes.length)};
  const res=new http.ServerResponse(req);res.assignSocket(socket);
  return new Promise((resolve,reject)=>{
   const end=res.end;
   res.end=function(data,...args){
    const result=Buffer.from(data||'');
    const ret=end.call(this,data,...args);
    resolve({status:this.statusCode,arrayBuffer:()=>result});return ret;
   };
   app(req,res,reject);req.push(bytes);req.push(null);req.complete=true;
  });
 }
 const data=await fixture();
 const r=await send('protect',data);assert.equal(r.status,200);
 const locked=await r.arrayBuffer();
 await assert.rejects(lib.PDFDocument.load(locked),/encrypted/);
 assert.equal((await send('unlock',locked,'bad')).status,400);
 const u=await send('unlock',locked);assert.equal(u.status,200);
 assert.equal((await lib.PDFDocument.load(await u.arrayBuffer())).getPageCount(),4);
 assert.equal((await send('protect')).status,400);
 assert.equal((await send('protect','bad')).status,400);
 assert.equal((await send('protect',data,'a','https://invalid.test')).status,403);
 assert.equal((await send('protect',Buffer.alloc(16*1024*1024))).status,413);
});

