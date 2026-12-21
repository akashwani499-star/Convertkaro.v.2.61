const byId=id=>document.getElementById(id);
const zone=byId('uploadZone'),mode=byId('compressionMode'),slider=byId('qualitySlider');
let source=null,worker=null,renderTask=null,loadingTask=null,revision=0,url=null,busy=false;
const presets={screen:30,ebook:72,prepress:88};
document.querySelectorAll('.fade-up').forEach(el=>el.classList.add('on'));
const formatSize=b=>b<1024?b+' B':b<1048576?(b/1024).toFixed(1)+' KB':(b/1048576).toFixed(2)+' MB';
function message(s){byId('compressStatus').textContent=s}
function clearResult(){
  if(url)URL.revokeObjectURL(url);
  url=null;
  for(const name of ['previewResult','saveResult'])byId(name).removeAttribute('href');
  byId('resultPanel').classList.remove('active');
}
function working(value){
  busy=value;
  byId('settings').disabled=value;
  byId('compressBtn').disabled=value;
  byId('stopJob').hidden=!value;
  if(value)byId('stopJob').focus();
  byId('compressAction').hidden=value;
  byId('toolPanel').setAttribute('aria-busy',String(value));
}
function stop(){
  revision++;
  worker?.terminate();worker=null;
  renderTask?.cancel();renderTask=null;
  loadingTask?.destroy().catch(()=>{});loadingTask=null;
  working(false);
}
function resetTool(){
  stop();clearResult();source=null;
  byId('toolPanel').classList.remove('active');
  zone.hidden=false;byId('fileInput').value='';
  mode.value='balanced';setQuality('ebook');updateMode();message('');
  zone.querySelector('label').focus();
}
byId('stopJob').onclick=()=>{
  stop();message('Cancelled. Your original file is unchanged.');
  (source?byId('compressBtn'):zone.querySelector('label')).focus();
};
zone.ondragover=e=>{e.preventDefault();zone.classList.add('drag-on')};
zone.ondragleave=()=>zone.classList.remove('drag-on');
zone.ondrop=e=>{e.preventDefault();zone.classList.remove('drag-on');handleFile(e.dataTransfer.files[0])};
function handleFile(file){
  if(!file)return;
  resetTool();
  if(!/\.pdf$/i.test(file.name)&&file.type!=='application/pdf')return message('Choose a PDF file.');
  if(!file.size||file.size>50*1024*1024)return message('Choose a non-empty PDF up to 50 MB.');
  run(file,'inspect');
}
function setQuality(name){
  slider.value=presets[name];onSliderChange(slider.value);
}
function onSliderChange(value){
  clearResult();message('');
  byId('sliderVal').textContent=value+'%';
  byId('sliderFill').style.width=(value-slider.min)/(slider.max-slider.min)*100+'%';
  for(const btn of document.querySelectorAll('[data-quality]')){
    const active=presets[btn.dataset.quality]===Number(value);
    btn.classList.toggle('active',active);
    btn.setAttribute('aria-pressed',String(active));
  }
}
function updateMode(){
  clearResult();message('');
  byId('qualityControls').hidden=mode.value==='lossless';
  byId('modeHelp').textContent={
    balanced:'Keeps text and links. Recompresses eligible RGB JPEG photos. Check image detail before sharing.',
    lossless:'Packs PDF data without reducing image quality. Already optimized files may stay the same size.',
    flat:'Creates image-only pages. Text selection, links, forms and accessibility tags will be lost. Check small print.'
  }[mode.value];
}
mode.onchange=updateMode;
updateMode();onSliderChange(slider.value);
function doCompress(){if(source&&!busy)run(source,mode.value)}
function run(file,method){
  stop();clearResult();working(true);
  const id=revision,quality=Number(slider.value)/100;
  message(method==='inspect'?'Reading PDF…':'Preparing PDF…');
  const fail=reason=>{
    if(id!==revision)return;
    stop();message(reason);
    (source?byId('compressBtn'):zone.querySelector('label')).focus();
  };
  if(method==='flat'){
    flatten(file,quality,id).then(bytes=>{
      if(id===revision){stop();showResult(file,bytes,'Image-only PDF. Check readability before sharing.')}
    }).catch(()=>fail('Could not render all pages. Try Keep image quality or a smaller file.'));
    return;
  }
  try{
    worker=new Worker('compress-worker.js');
    worker.onerror=()=>fail('Compression could not start. Reload the page and try again.');
    worker.onmessage=({data})=>{
      if(id!==revision)return;
      if(data.error)return fail(data.error);
      if(data.label)return message(data.label);
      if(method==='inspect'&&data.count){
        stop();source=file;
        byId('panelFilename').textContent=file.name;
        byId('panelFilemeta').textContent=data.count+(data.count===1?' page':' pages')+' · '+formatSize(file.size);
        byId('toolPanel').classList.add('active');zone.hidden=true;
        message('PDF loaded. Choose your settings.');mode.focus();
      }else if(data.bytes){
        stop();
        showResult(file,data.bytes,data.images?'JPEG images optimized: '+data.images+'. Text stays selectable where present.':'Original image quality kept.');
      }
    };
    worker.postMessage({file,mode:method,quality});
  }catch{fail('Browser workers are unavailable. Reload in a current browser.')}
}
function showResult(file,bytes,note){
  const saved=file.size-bytes.length,smaller=saved>0;
  const blob=smaller?new Blob([bytes],{type:'application/pdf'}):file;
  url=URL.createObjectURL(blob);
  const download=byId('saveResult');
  download.href=byId('previewResult').href=url;
  download.download=smaller?file.name.replace(/\.pdf$/i,'')+'_compressed.pdf':file.name;
  download.textContent=smaller?'Download PDF':'Download original';
  byId('resultTitle').textContent=smaller?'Your PDF is ready':'Original kept';
  byId('resOrig').textContent=formatSize(file.size);
  byId('resComp').textContent=formatSize(blob.size);
  byId('resSaved').textContent=smaller?formatSize(saved)+' ('+(saved/file.size<.001?'<0.1':(100*saved/file.size).toFixed(1))+'%)':'0 B';
  byId('resultNote').textContent=smaller?note:'These settings did not reduce the size. Try another setting or keep your original.';
  byId('resultPanel').classList.add('active');
  message('');byId('resultTitle').focus();
}
// Explicit image-only export retains the old workflow, with bounded per-page memory.
async function flatten(file,quality,id){
  const lib=await import('./pdfjs/pdf.min.mjs');
  if(id!==revision)return;
  lib.GlobalWorkerOptions.workerSrc='./pdfjs/pdf.worker.min.mjs';
  const task=lib.getDocument({data:await file.arrayBuffer(),isEvalSupported:false,standardFontDataUrl:'./pdfjs/standard_fonts/',cMapUrl:'./pdfjs/cmaps/',cMapPacked:true,wasmUrl:'./pdfjs/wasm/'});
  if(id!==revision){await task.destroy();return}
  loadingTask=task;
  const doc=await task.promise,out=await PDFLib.PDFDocument.create();
  let total=0;
  for(let i=1;i<=doc.numPages;i++){
    if(id!==revision)return;
    message('Rendering page '+i+' of '+doc.numPages+'…');
    const page=await doc.getPage(i),size=page.getViewport({scale:1});
    const scale=Math.min(quality < 0.35 ? 0.8 : quality < 0.6 ? 1 : 1.2,Math.sqrt(8000000/(size.width*size.height)),8192/Math.max(size.width,size.height));
    const vp=page.getViewport({scale}),canvas=document.createElement('canvas');
    canvas.width=Math.ceil(vp.width);canvas.height=Math.ceil(vp.height);
    try{
      if(id!==revision)return;
      renderTask=page.render({canvasContext:canvas.getContext('2d'),viewport:vp});
      await renderTask.promise;
      renderTask=null;
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));
      total+=blob.size;
      if(total>=file.size)return {length:file.size};
      const image=await out.embedJpg(await blob.arrayBuffer());
      out.addPage([size.width,size.height]).drawImage(image,{width:size.width,height:size.height});
    }finally{canvas.width=canvas.height=1;page.cleanup()}
  }
  message('Saving PDF…');
  return out.save();
}

// Generate a self-contained sample with real text and a chart, entirely offline.
byId('samplePdf').onclick=async()=>{
  resetTool();
  const id=revision;
  working(true);message('Preparing a sample PDF…');
  try{
    const doc=await PDFLib.PDFDocument.create(),page=doc.addPage([595,842]);
    const canvas=document.createElement('canvas');
    canvas.width=1400;canvas.height=850;
    const ctx=canvas.getContext('2d');
    const color=getComputedStyle(document.body);
    ctx.fillStyle=color.getPropertyValue('--white');ctx.fillRect(0,0,1400,850);
    ctx.fillStyle=color.getPropertyValue('--ink');ctx.font='32px sans-serif';
    ctx.fillText('Monthly print volume  /  sample data',64,66);
    const values=[22,34,29,45,37,52,44,49,35,47,55,58];
    values.forEach((v,i)=>{
      const x=64+i*107;
      ctx.fillStyle=color.getPropertyValue('--red');ctx.fillRect(x,740-v*10,72,v*10);
      ctx.fillStyle=color.getPropertyValue('--ink');ctx.fillText(String(v),x+12,724-v*10);
      ctx.fillText(String(i+1),x+15,793);
    });
    const image=await doc.embedJpg(canvas.toDataURL('image/jpeg',1));
    if(id!==revision)return;
    page.drawText('ConvertKaro  /  Print report',{size:24,x:46,y:760});
    page.drawText('Sample document. Try selecting this sentence in the preview.',{size:14,x:46,y:710});
    page.drawImage(image,{x:46,y:340,width:500,height:304});
    const bytes=await doc.save({useObjectStreams:false});
    if(id===revision)handleFile(new File([bytes],'ConvertKaro-report.pdf',{type:'application/pdf'}));
  }catch{
    if(id===revision){stop();message('Sample unavailable. Reload or choose a PDF.')}
  }
};
