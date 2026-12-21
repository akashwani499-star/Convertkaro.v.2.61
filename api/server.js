'use strict';
const express=require('express'),multer=require('multer');
const {execFile}=require('node:child_process');
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const app=express();
app.disable('x-powered-by');
const origins=new Set((process.env.ALLOWED_ORIGINS||process.env.RENDER_EXTERNAL_URL||'http://localhost:3000,http://127.0.0.1:3000').split(',').map(s=>s.trim()));
const limit=15*1024*1024;
let active=0;
const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:limit,files:1,fields:1,fieldSize:512,parts:3}}).single('pdfFile');
app.use((req,res,next)=>{
 res.set({'X-Robots-Tag':'noindex, nofollow','X-Frame-Options':'SAMEORIGIN','Referrer-Policy':'no-referrer','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
 const origin=req.get('Origin');
 if(origin&&!origins.has(origin))return res.status(403).json({error:'Origin not allowed.'});
 res.vary('Origin');
 if(origin)res.set('Access-Control-Allow-Origin',origin);
 if(req.method==='OPTIONS')return res.set({'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type'}).sendStatus(204);
 next();
});
app.use(express.static(path.join(__dirname,'../public'),{dotfiles:'deny',index:'index.html'}));
app.get(['/healthz'],(req,res)=>res.json({ok:true}));
function processPdf(args){
 return new Promise((resolve,reject)=>{
  const child=execFile(process.env.QPDF_PATH||'qpdf',['@-'],{timeout:30000,maxBuffer:65536,windowsHide:true},err=>err?reject(err):resolve());
  child.stdin.on('error',()=>{});
  child.stdin.end(args.join('\n')+'\n');
 });
}
app.post(['/api/protect','/api/unlock'],(req,res,next)=>{
 if(active>=2)return res.status(503).json({error:'Busy. Try again shortly.'});
 active++;
 let running=false,released=false;
 const release=()=>{if(!released){active--;released=true}};
 res.once('close',()=>{if(!running)release()});
 upload(req,res,async error=>{
  running=true;
  let dir;
  try{
   if(res.destroyed)return;
   if(error)return res.status(error.code==='LIMIT_FILE_SIZE'?413:400).json({error:'Send one PDF up to 15 MB and one password.'});
   const data=req.file?.buffer,pwd=req.body?.password;
   if(!data||data.subarray(0,5).toString()!=='%PDF-'||typeof pwd!=='string'||!pwd.length||Buffer.byteLength(pwd)>127||/[\r\n\0]/.test(pwd))
    return res.status(400).json({error:'Provide a valid PDF and password (1–127 bytes).'});
   dir=await fs.mkdtemp(path.join(os.tmpdir(),'ck-'));
   const src=path.join(dir,'source.pdf'),dest=path.join(dir,'result.pdf');
   await fs.writeFile(src,data,{mode:0o600});
   const protect=req.path==='/api/protect';
   const args=protect?['--encrypt',pwd,pwd,'256','--']:['--password='+pwd,'--decrypt'];
   await processPdf([...args,src,dest]);
   if((await fs.stat(dest)).size>2*limit)return res.status(413).json({error:'Output too large.'});
   if(!res.destroyed)res.attachment(protect?'protected.pdf':'unlocked.pdf').send(await fs.readFile(dest));
  }catch(e){
   if(!res.headersSent&&!res.destroyed)res.status(e.code==='ENOENT'?503:400).json({error:e.code==='ENOENT'?'Service unavailable.':'Check the password and PDF, then retry.'});
  }finally{
   if(dir)await fs.rm(dir,{recursive:true,force:true,maxRetries:3}).catch(()=>console.error('Temporary file cleanup failed'));
   release();
  }
 });
});
if(require.main===module){
 const server=app.listen(process.env.PORT||3000);
 server.requestTimeout=60000;server.headersTimeout=15000;
}
module.exports=app;
