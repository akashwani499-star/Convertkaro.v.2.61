const q=document.querySelector('#search'), tabs=[...document.querySelectorAll('.tabs button')];
let active=tabs[0];
function filter(){
 let n=0;
 for(const a of document.querySelectorAll('.card')){
   const g=a.dataset.group;
   const matches=active===tabs[0]||active.textContent===g||(active===tabs[1]&&g==='Pages');
   const text=(a.innerText+' '+a.textContent+' '+a.getAttribute('href')+(g==='Pages'?' pdf':'')).toLowerCase();
   a.hidden=!(matches&&q.value.trim().toLowerCase().split(/\s+/).every(s=>text.includes(s)));
   if(!a.hidden)n++;
 }
 document.querySelector('output').textContent=n+' tool'+(n===1?'':'s');
 document.querySelector('#empty').hidden=!!n;
}
for(const t of tabs)t.onclick=()=>{active=t;tabs.forEach(b=>b.setAttribute('aria-pressed',b===t));filter()};
q.oninput=filter;
document.querySelector('#empty button').onclick=()=>{q.value='';tabs[0].click();q.focus()};
document.onkeydown=e=>{if(e.key==='/'&&e.target!==q){e.preventDefault();q.focus()}};
filter();
