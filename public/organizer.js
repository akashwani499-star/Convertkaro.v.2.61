// The typed page list and the visual order share the same source of truth.
function organizePages(file,count,order,onChange){
 let closed=false, pdf, task, observer, active=0, dragged, queue=[];
 const panel=document.createElement('section');
 panel.className='organizer';
 panel.innerHTML='<div class="toolbar"><strong>Page order</strong><button type="button">Reset order</button></div><p>Drag a page onto another position or use the arrows. The number on each page is its original number.</p><div class="tiles"></div><p class="previewNote" role="status"></p>';
 order.closest('label').before(panel);
 const grid=panel.querySelector('.tiles'),note=panel.querySelector('.previewNote');
 let items=Array.from({length:count},(_,i)=>i+1);
 function parse(){
  const values=[];
  for(const s of order.value.split(',')){
   const match=s.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
   if(!match)return [];
   const a=+match[1],b=+(match[2]||match[1]);
   if(Math.min(a,b)<1||Math.max(a,b)>count)return [];
   for(let i=a;;i+=a<=b?1:-1){
    values.push(i);
    if(values.length>500)return [];
    if(i===b)break;
   }
  }
  return values;
 }
 async function pump(){
  while(!closed&&pdf&&active<2&&queue.length){
   const el=queue.shift();
   if(!el.isConnected||el.querySelector('img'))continue;
   active++;
   try{
    const p=await pdf.getPage(Number(el.dataset.page));
    const v=p.getViewport({scale:1});
    const view=p.getViewport({scale:Math.min(260/v.width,330/v.height)});
    const canvas=document.createElement('canvas');
    canvas.width=Math.ceil(view.width);canvas.height=Math.ceil(view.height);
    await p.render({canvasContext:canvas.getContext('2d'),viewport:view}).promise;
    if(closed||!el.isConnected)continue;
    const image=new Image();image.alt='Original page '+el.dataset.page;image.draggable=false;
    image.src=canvas.toDataURL('image/jpeg',.83);
    el.querySelector('.sheet').replaceChildren(image);p.cleanup();
   }catch{if(!closed)note.textContent='Some previews are unavailable. You can still use page numbers.'}
   finally{active--}
  }
 }
 observer=new IntersectionObserver(entries=>{
  for(const e of entries)if(e.isIntersecting){observer.unobserve(e.target);queue.push(e.target)}
  pump();
 },{rootMargin:'120px'});
 function commit(){
  order.value=items.join(', ');onChange();render();
 }
 function move(from,to){
  if(from===to||from<0||to<0||to>=items.length||from>=items.length)return;
  const original=items[from];
  items.splice(to,0,...items.splice(from,1));commit();
  grid.children[to].focus({preventScroll:true});
  grid.children[to].scrollIntoView({block:'nearest'});
  note.textContent='Page '+original+' moved to position '+(to+1)+'.';
 }
 function render(){
  observer.disconnect();queue=[];
  const cache=new Map();
  for(const t of grid.children){
   const img=t.querySelector('img');if(img)cache.set(+t.dataset.page,img);
  }
  grid.replaceChildren();
  if(!items.length){note.textContent='Enter a valid page list to see the preview.';return}
  items.forEach((page,i)=>{
   const tile=document.createElement('div');
   tile.className='tile';tile.draggable=true;tile.tabIndex=0;tile.setAttribute('role','group');tile.dataset.page=page;tile.dataset.index=i;
   tile.setAttribute('aria-label','Page '+page+', position '+(i+1)+' of '+items.length);
   tile.innerHTML='<div class="sheet">Page '+page+'</div><div class="tileBar"><button type="button" aria-label="Move page '+page+' earlier">←</button><b>'+page+'</b><button type="button" aria-label="Move page '+page+' later">→</button></div>';
   const [left,right]=tile.querySelectorAll('button');
   left.disabled=i===0;right.disabled=i===items.length-1;
   left.onclick=()=>move(i,i-1);right.onclick=()=>move(i,i+1);
   tile.onkeydown=e=>{
    if(e.target!==tile||!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();move(i,i+(e.key==='ArrowRight'?1:-1));
   };
   tile.ondragstart=e=>{dragged=i;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(i));tile.classList.add('moving')};
   tile.ondragover=e=>{if(dragged!=null){e.preventDefault();e.dataTransfer.dropEffect='move';tile.classList.add('over')}};
   tile.ondragleave=e=>{if(!tile.contains(e.relatedTarget))tile.classList.remove('over')};
   tile.ondrop=e=>{e.preventDefault();tile.classList.remove('over');if(dragged!=null)move(dragged,i);dragged=null};
   tile.ondragend=()=>{dragged=null;tile.classList.remove('moving');for(const t of grid.children)t.classList.remove('over')};
   grid.append(tile);
   if(cache.has(page))tile.querySelector('.sheet').replaceChildren(cache.get(page).cloneNode());
   else observer.observe(tile);
  });
 }
 panel.querySelector('button').onclick=()=>{items=Array.from({length:count},(_,i)=>i+1);note.textContent='';commit()};
 order.oninput=()=>{items=parse();note.textContent='';render()};
 render();
 (async()=>{
  try{
   const lib=await import('./pdfjs/pdf.min.mjs');
   if(closed)return;
   lib.GlobalWorkerOptions.workerSrc='./pdfjs/pdf.worker.min.mjs';
   const data=file.demo?file.bytes:new Uint8Array(await file.arrayBuffer());
   if(closed)return;
   task=lib.getDocument({data,isEvalSupported:false,enableXfa:false,stopAtErrors:false,standardFontDataUrl:'/pdfjs/standard_fonts/',cMapUrl:'/pdfjs/cmaps/',cMapPacked:true,wasmUrl:'/pdfjs/wasm/'});
   pdf=await task.promise;
   if(!closed)pump();
  }catch{if(!closed)note.textContent='Preview unavailable. Use the numbered tiles or enter the order below.'}
 })();
 return ()=>{closed=true;observer.disconnect();queue=[];panel.remove();task?.destroy().catch(()=>{})};
}
