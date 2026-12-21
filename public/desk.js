const el=id=>document.getElementById(id),form=document.querySelector('form'),fields=document.querySelector('fieldset'),mode=document.querySelector('.desk').dataset.mode;
let worker,url,timer,closePreview;
const message=s=>el('status').textContent=s;
function discard(){
 if(url)URL.revokeObjectURL(url);
 url=null;el('download').hidden=true;el('feedback').hidden=true;message('');
}
function reset(){
 clearTimeout(timer);worker?.terminate();closePreview?.();closePreview=null;discard();fields.hidden=true;fields.disabled=false;
 el('demo').hidden=false;el('file').value='';el('info').textContent='Up to 50 MB and 500 pages. Use an unlocked copy.';
}
function configure(count){
 const select=(name,label,choices)=>'<label>'+label+'<select name="'+name+'">'+choices.map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join('')+'</select></label>';
 let html='';
 if(['rotate','organize','extract','remove'].includes(mode)){
  html='<label>'+({rotate:'Pages to rotate',remove:'Pages to delete',extract:'Pages to keep',organize:'New page order'})[mode]+'<input required maxlength="4000" autocomplete="off" name="pages" placeholder="1, 3-5, 2" value="'+(['rotate','organize'].includes(mode)?'1-'+count:'')+'"></label>Use commas and ranges. Example: 3, 1-2, 5.<br><br>';
 }
 if(mode==='rotate')html+=select('angle','Direction',[[90,'90° clockwise'],[270,'90° anticlockwise'],[180,'180°']]);
 if(mode==='blank')html='<label>Insert after page (0 for a cover)<input required name="after" type="number" min="0" max="'+count+'" value="'+count+'"></label>';
 if(mode==='alternate')html=select('parity','Keep',[[0,'Odd pages'],[1,'Even pages']]);
 if(mode==='number')html=select('position','Page number position',[['bottom','Bottom centre'],['top','Top centre']]);
 if(mode==='sheets')html='<p>Pairs run left to right. An odd final page sits on the left. Interactive fields and annotations are omitted.</p>';
 if(mode==='resize')html=select('size','Paper size · preserves orientation',[['A4','A4'],['A5','A5'],['Letter','US Letter']])+'<p>Only printed page content is kept. Annotations and interactive fields may disappear.</p>';
 if(mode==='organize')html=html.replace('New page order','New page order · edit or drag above');
 el('options').innerHTML=html;fields.hidden=false;
}
function watch(){timer=setTimeout(()=>{reset();message('Processing timed out. Try a smaller PDF.')},90000)}
function openFile(file){
 if(!file)return;
 reset();
 if(!file.size||file.size>50*1024*1024||!file.name.toLowerCase().endsWith('.pdf'))return message('Choose a non-empty PDF up to 50 MB.');
 message('Reading PDF…');
 try{worker=new Worker('worker.js')}catch{message('Open this page using the local server or HTTPS.');return}
 worker.onerror=()=>{reset();message('Could not start PDF processing. Reload and try again.')};
 worker.onmessage=({data})=>{
  clearTimeout(timer);fields.disabled=false;message('');
  if(data.error)return message(data.error);
  if(data.count){
   el('info').textContent=file.name+' · '+data.count+' pages';configure(data.count);el('demo').hidden=true;
   if(mode==='organize')closePreview=organizePages(file,data.count,fields.elements.pages,discard);
   else if(file.demo&&fields.elements.pages)fields.elements.pages.value=({remove:'2',rotate:'2',extract:'1,3'})[mode];
   return;
  }
  const link=el('download');
  url=URL.createObjectURL(new Blob([data.bytes],{type:'application/pdf'}));
  link.href=url;link.download=file.name.slice(0,-4)+'-'+mode+'.pdf';link.hidden=false;el('feedback').hidden=false;message('Your PDF is ready.');link.focus();
 };
 watch();worker.postMessage({file});
}
el('demo').onclick=()=>openFile({demo:true,name:'ConvertKaro-sample.pdf',size:1});
el('clear').onclick=reset;
el('file').onchange=e=>openFile(e.target.files[0]);
el('drop').ondragover=e=>e.preventDefault();
el('drop').ondrop=e=>{e.preventDefault();openFile(e.dataTransfer.files[0])};
fields.oninput=discard;
form.onsubmit=e=>{
 e.preventDefault();if(fields.hidden||fields.disabled)return;
 discard();const opt=Object.fromEntries(new FormData(form));fields.disabled=true;
 message('Creating PDF…');watch();worker.postMessage({mode,opt});
};
