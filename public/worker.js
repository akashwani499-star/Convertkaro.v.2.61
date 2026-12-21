importScripts('pdf-lib.min.js','engine.js');
let data;
onmessage=async({data:msg})=>{
 try{
  if(msg.file)data=msg.file.demo?await demoPdf(PDFLib):new Uint8Array(await msg.file.arrayBuffer());
  const doc=await PDFLib.PDFDocument.load(data,{updateMetadata:false});
  const count=doc.getPageCount();
  if(!count||count>500)throw Error('Use a PDF with 1 to 500 pages.');
  if(msg.file)return postMessage({count,demo:msg.file.demo&&msg.mode==='organize'?data:null});
  const bytes=await transform(PDFLib,doc,msg.mode,msg.opt);
  postMessage({bytes},[bytes.buffer]);
 }catch(e){postMessage({error:/^Use |^Enter |^Choose |^Keep |^Check |^Limit /.test(e.message)?e.message:'Cannot process this PDF. Check for a password, damaged data or unsupported content.'})}
};
