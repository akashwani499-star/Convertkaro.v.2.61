// Rebuild the container, keeping the original page tree and searchable text.
importScripts('pdf-lib.min.js');
const {PDFDocument, PDFName, PDFRawStream, PDFDict, PDFNumber}=PDFLib;
const key=name=>PDFName.of(name);
const read=(dict,name)=>dict.lookup(key(name));
const has=(dict,names)=>names.some(n=>dict.has(key(n)));

async function jpeg(stream,quality){
  const d=stream.dict;
  if(String(read(d,'Filter'))!='/DCTDecode' || String(read(d,'ColorSpace'))!='/DeviceRGB'
     || String(read(d,'BitsPerComponent'))!=='8' || has(d,['Mask','SMask','Decode','DecodeParms','ImageMask','Alternates','F']))return;
  const width=read(d,'Width')?.asNumber(),height=read(d,'Height')?.asNumber();
  if(!width||!height||width*height>12000000||width>8192||height>8192||stream.contents.length<4096)return;
  let bitmap,canvas;
  try{
    bitmap=await createImageBitmap(new Blob([stream.contents],{type:'image/jpeg'}),{imageOrientation:'none',colorSpaceConversion:'none'});
    if(bitmap.width!==width||bitmap.height!==height)return;
    canvas=new OffscreenCanvas(width,height);
    canvas.getContext('2d').drawImage(bitmap,0,0);
    const blob=await canvas.convertToBlob({type:'image/jpeg',quality});
    if(blob.type==='image/jpeg' && blob.size<stream.contents.length)return new Uint8Array(await blob.arrayBuffer());
  }catch{/* A browser may lack a codec. Leave that image untouched. */}
  finally{bitmap?.close();if(canvas)canvas.width=canvas.height=1}
}

async function optimize(file,mode,quality){
  const data=await file.arrayBuffer();
  let pdf;
  try{
    pdf=await PDFDocument.load(data,{updateMetadata:false,throwOnInvalidObject:true});
  }catch(error){
    // Encrypted object streams can fail strict parsing before the trailer is read.
    // Only use the second pass to classify errors. Never save a repaired parse.
    if(mode==='inspect' && /invalid object/i.test(error.message)){
      try{await PDFDocument.load(data,{updateMetadata:false})}
      catch(reason){if(/encrypted/i.test(reason.message))throw reason}
    }
    throw error;
  }
  const count=pdf.getPageCount();
  if(count<1||count>500)throw Error('Choose a PDF with 1 to 500 pages.');
  const objects=pdf.context.enumerateIndirectObjects();
  for(const [,obj] of objects){
    if(obj instanceof PDFDict && (String(read(obj,'Type'))==='/Sig'||has(obj,['ByteRange'])))
      throw Error('This PDF appears signed. Use an unsigned copy to avoid invalidating the signature.');
  }
  postMessage({count});
  if(mode==='inspect')return;
  let images=0,packed=0;
  const streams=objects.filter(([,obj])=>obj instanceof PDFRawStream);
  for(const [i,[ref,obj]] of streams.entries()){
    if(i%20===0)postMessage({label:'Checking stream '+(i+1)+' of '+streams.length});
    const d=obj.dict;
    const type=String(read(d,'Type'));
    if(['/XRef','/ObjStm'].includes(type)||has(d,['F','FFilter','FDecodeParms']))continue;
    let bytes,flate=false;
    if(mode==='balanced' && String(read(d,'Subtype'))==='/Image'){
      bytes=await jpeg(obj,quality);
    }
    if(!bytes&&!has(d,['Filter','DecodeParms']) && obj.contents.length>128 && typeof CompressionStream==='function'){
      const stream=new Blob([obj.contents]).stream().pipeThrough(new CompressionStream('deflate'));
      bytes=new Uint8Array(await new Response(stream).arrayBuffer());
      flate=true;
    }
    if(!bytes||bytes.length+40>=obj.contents.length)continue;
    const dict=d.clone();
    if(flate){dict.set(key('Filter'),key('FlateDecode'));packed++}else images++;
    dict.set(key('Length'),PDFNumber.of(bytes.length));
    pdf.context.assign(ref,PDFRawStream.of(dict,bytes));
  }
  postMessage({label:'Saving and checking the PDF…'});
  const bytes=await pdf.save({useObjectStreams:true,updateFieldAppearances:false,addDefaultPage:false});
  if(bytes.length<file.size){
    const check=await PDFDocument.load(bytes,{updateMetadata:false,throwOnInvalidObject:true});
    if(check.getPageCount()!==count)throw Error('Page count changed. Keep the original PDF.');
  }
  postMessage({bytes,images,packed},[bytes.buffer]);
}
onmessage=({data})=>optimize(data.file,data.mode,data.quality).catch(e=>{
  const message=/encrypted/i.test(e.message)?'Password-protected PDF. Choose an unlocked copy.':
    /^(Choose a PDF|This PDF appears signed|Page count changed)/.test(e.message)?e.message:
    'Cannot read this PDF. Try an undamaged, unlocked copy.';
  postMessage({error:message});
});
