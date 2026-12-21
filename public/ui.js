(() => {
 const toggle=document.querySelector('.ck-toggle'), links=document.querySelector('#ck-links');
 const compact=matchMedia('(max-width: 800px)');
 function menu(open=false){
   toggle.hidden=!compact.matches;
   toggle.setAttribute('aria-expanded',String(open));
   links.hidden=compact.matches&&!open;
 }
 menu();
 compact.addEventListener('change',()=>menu());
 toggle.onclick=()=>menu(links.hidden);
 links.addEventListener('click',e=>{
   if(e.target.closest('a,button,label'))menu();
 });
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&compact.matches&&!links.hidden){menu();toggle.focus()}
 });
 for(const event of ['pointerdown','focusin']){
   document.addEventListener(event,e=>{
     if(compact.matches&&!links.hidden&&!e.target.closest('.ck-bar'))menu();
   });
 }
 // Keep the existing change handlers and native file dialog.
 for(const target of document.querySelectorAll('[data-picker]')){
   target.addEventListener('keydown',e=>{
     if(e.target!==target||!['Enter',' '].includes(e.key))return;
     e.preventDefault();
     document.getElementById(target.dataset.picker)?.click();
     menu();
   });
 }
 for(const input of document.querySelectorAll('input[type=file]')){
   input.addEventListener('cancel',()=>{
     if(!toggle.hidden&&links.hidden&&document.activeElement===document.body)toggle.focus();
   });
 }
 for(const btn of document.querySelectorAll('.eye-btn')){
   const field=document.querySelector('#passInput,#pdfPassword');
   if(!field)continue;
   const update=()=>{
     const hidden=field.type==='password';
     btn.setAttribute('aria-label',hidden?'Show password':'Hide password');
     btn.innerHTML='<svg class="ck-icon" aria-hidden="true" viewBox="0 0 24 24"><use href="icons.svg#'+(hidden?'eye':'eye-off')+'"/></svg>';
   };
   btn.addEventListener('click',update);update();
 }
})();
