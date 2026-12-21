(() => {
 const q=document.querySelector('#search'),tabs=[...document.querySelectorAll('.tabs button')];
 const aliases={
  'merge-pdf':'join combine jodo जोड़ें मिलाएं','split-pdf':'divide separate अलग','compress-pdf':'shrink kb reduce size छोटा',
  'compress-image':'resize image kb signature passport dimensions pixels फोटो हस्ताक्षर','unicode convertor.htm':'unicode मंगल हिंदी हिन्दी kruti dev gandhi mangal',
  'Extract Text _OCR.HTML':'ocr screenshot हिंदी हिन्दी copy picture','age-calculator':'dob birthday date जन्म','text-tools':'uppercase lowercase title text words',
  'image-to-pdf':'jpg jpeg png photos','pdf-to-image':'jpg jpeg png tiff','organize':'reorder drag move sort arrange','word-to-pdf':'office docx',
  'remove':'delete','sheets':'print 2 up n-up','rotate':'turn घुमाएं','number':'numbering pagination'
 };
 const norm=value=>value.normalize('NFC').toLowerCase().replace(/[-_]+/g,' ').replace(/\s+/g,' ').trim();
 const cards=[...document.querySelectorAll('.card')].map(a=>{
   const key=a.getAttribute('href').replace(/\.html$/,'');
   const group=a.dataset.group;
   const text=norm([...a.children].map(el=>el.textContent).join(' ')+' '+group+' '+(aliases[key]||'')+(group==='Pages'?' pdf':''));
   return {a,group,text};
 });
 let active='All tools';
 function filter(save=true){
  let total=0;
  const words=norm(q.value).split(' ');
  for(const {a,group,text} of cards){
   const match=active==='All tools'||active===group||(active==='PDF'&&(group==='Pages'||text.includes('pdf')));
   a.hidden=!(match&&words.every(w=>text.includes(w)));
   if(!a.hidden)total++;
  }
  for(const b of tabs)b.setAttribute('aria-pressed',String(b.textContent===active));
  document.querySelector('output').textContent=total+' tool'+(total===1?'':'s');
  document.querySelector('#empty').hidden=total>0;
  if(save)history.replaceState({category:active,query:q.value},'');
 }
 for(const b of tabs)b.onclick=()=>{active=b.textContent;filter()};
 q.oninput=()=>filter();
 document.querySelector('#empty button').onclick=()=>{q.value='';active='All tools';filter();q.focus()};
 document.addEventListener('keydown',e=>{
  if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.matches('input,textarea,select,[contenteditable]')){
   e.preventDefault();q.focus();q.select();
  }
 });
 function restore(){
  const state=history.state||{};
  active=tabs.some(b=>b.textContent===state.category)?state.category:'All tools';q.value=state.query||'';filter(false);
 }
 window.addEventListener('pageshow',restore);
 window.addEventListener('hashchange',()=>{if(location.hash==='#tools'){q.value='';active='All tools';filter()}});
 restore();
})();
