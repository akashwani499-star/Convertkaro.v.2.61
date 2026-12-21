function selection(text,count){
 const result=[];
 if(!text||text.length>4000)throw Error('Enter page numbers or ranges.');
 for(const token of text.split(',')){
  const match=token.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
  if(!match)throw Error('Use a list like 1, 3-5, 2.');
  const a=+match[1],b=+(match[2]||match[1]);
  if(Math.min(a,b)<1||Math.max(a,b)>count)throw Error('Choose pages from 1 to '+count+'.');
  for(let i=a;;i+=a<=b?1:-1){
   result.push(i-1);
   if(result.length>500)throw Error('Limit the result to 500 pages.');
   if(i===b)break;
  }
 }
 return result;
}
async function transform(lib,doc,mode,opt){
 const {PDFDocument,degrees,StandardFonts}=lib;
 const all=doc.getPageIndices(), n=all.length;
 let indices=all, out=doc;
 switch(mode){
 case 'remove':{
  const removed=new Set(selection(opt.pages,n));
  indices=all.filter(i=>!removed.has(i));break;
 }
 case 'extract':case 'organize':indices=selection(opt.pages,n);break;
 case 'reverse':indices=all.reverse();break;
 case 'alternate':indices=all.filter(i=>i%2===Number(opt.parity));break;
 case 'rotate':
  for(const i of new Set(selection(opt.pages,n))){
   const p=doc.getPage(i);p.setRotation(degrees((p.getRotation().angle+Number(opt.angle))%360));
  }break;
 case 'blank':{
  const i=Number(opt.after);
  if(!Number.isInteger(i)||i<0||i>n||n>=500)throw Error('Check the insertion position and the 500-page limit.');
  const p=doc.getPage(Math.max(0,i-1));
  doc.insertPage(i,[p.getWidth(),p.getHeight()]).setRotation(p.getRotation());break;
 }
 case 'number':{
  const font=await doc.embedFont(StandardFonts.Helvetica);
  for(const i of all){
   const p=doc.getPage(i), {x,y,width:w,height:h}=p.getCropBox();
   const angle=(p.getRotation().angle%360+360)%360;
   const text=String(i+1), u=((angle%180?h:w)-font.widthOfTextAtSize(text,11))/2;
   const v=opt.position==='top'?(angle%180?w:h)-22:14;
   const [dx,dy]=({0:[u,v],90:[w-v,u],180:[w-u,h-v],270:[v,h-u]})[angle];
   p.drawText(text,{x:x+dx,y:y+dy,rotate:degrees(angle),size:11,font});
  }break;
 }
 case 'sheets':{
  out=await PDFDocument.create();
  let sheet;
  for(const i of all){
   if(i%2===0)sheet=out.addPage([841.89,595.28]);
   const p=doc.getPage(i);
   if(!p.node.Contents())continue;
   const {x,y,width:w,height:h}=p.getCropBox();
   const page=await out.embedPage(p,{left:x,bottom:y,right:x+w,top:y+h});
   const angle=((p.getRotation().angle%360)+360)%360;
   const factor=Math.min(390/(angle%180?h:w),565/(angle%180?w:h));
   const a=w*factor,b=h*factor;
   const [dx,dy]=({0:[-a,-b],90:[-b,a],180:[a,b],270:[b,-a]})[angle];
   sheet.drawPage(page,{x:210.4725+420.945*(i%2)+dx/2,y:297.64+dy/2,width:a,height:b,rotate:degrees(-angle)});
  }break;
 }
 case 'resize':{
  out=await PDFDocument.create();
  for(const p of doc.getPages()){
   let [width,height]=({A4:[595.28,841.89],A5:[419.53,595.28],Letter:[612,792]})[opt.size];
   const {x,y,width:w,height:h}=p.getCropBox();
   if(w>h)[width,height]=[height,width];
   const dest=out.addPage([width,height]);dest.setRotation(p.getRotation());
   if(!p.node.Contents())continue;
   const page=await out.embedPage(p,{left:x,bottom:y,right:x+w,top:y+h});
   const scale=Math.min(width/w,height/h);
   dest.drawPage(page,{x:(width-w*scale)/2,y:(height-h*scale)/2,width:w*scale,height:h*scale});
  }break;
 }
 default:throw Error('Unknown tool.');
 }
 if(['remove','extract','organize','reverse','alternate'].includes(mode)){
  if(!indices.length)throw Error('Keep at least one page.');
  out=await PDFDocument.create();
  for(const page of await out.copyPages(doc,indices))out.addPage(page);
 }
 return out.save();
}
async function demoPdf(lib){
 const doc=await lib.PDFDocument.create();
 const bold=await doc.embedFont(lib.StandardFonts.HelveticaBold);
 for(let n=1;n<=3;n++){
  const p=doc.addPage([420,594]);
  const color=[lib.rgb(.81,.16,.13),lib.rgb(.24,.28,.72),lib.rgb(0,.42,.34)][n-1];
  p.drawRectangle({x:30,y:506,width:360,height:4,color});
  p.drawText('ConvertKaro    /    SAMPLE DOCUMENT',{x:30,y:528,size:13,font:bold,color});
  p.drawText('0'+n,{x:30,y:255,size:152,font:bold,color});
  p.drawText('Original page '+n+' of 3',{x:34,y:200,size:22,font:bold});
  p.drawText('Use this number to check your result.',{x:34,y:165,size:15});
 }
 return doc.save();
}
if(typeof module!=='undefined')module.exports={selection,transform,demoPdf};
