(() => {
'use strict';
const $=id=>document.getElementById(id);
const tr=(uk,en)=>document.documentElement.lang==='en'?en:uk;
const normalize=v=>String(v).trim().toUpperCase();
const idPattern=/^PPC-\d{4}-[PWJ]-\d{4,}$/;
const hashPattern=/^[a-f0-9]{64}$/;
let registryPromise;
function loadRegistry(){
  if(!registryPromise)registryPromise=fetch('certificates.json',{cache:'no-store',credentials:'same-origin'}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json();}).then(rows=>{
    if(!Array.isArray(rows))throw Error('Invalid registry');
    const ids=new Set(), hashes=new Set();
    for(const x of rows){
      if(!x||typeof x.id!=='string'||!idPattern.test(x.id)||ids.has(x.id)||!['valid','revoked'].includes(x.status)||typeof x.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(x.date)||typeof x.sha256!=='string'||!hashPattern.test(x.sha256)||hashes.has(x.sha256))throw Error('Invalid registry record');
      ids.add(x.id);hashes.add(x.sha256);
    }return rows;
  }).catch(e=>{registryPromise=undefined;throw e;});
  return registryPromise;
}
const state={number:null,pdf:null};
function render(which){
 const el=$(which+'-result'), s=state[which];el.replaceChildren();el.className='result';if(!s)return;
 let title='', detail='';
 if(s.kind==='loading')title=tr('Перевіряємо…','Checking…');
 if(s.kind==='invalid')title=tr('Неправильний формат номера.','Invalid certificate number format.');
 if(s.kind==='missing'){title=tr('Номер не знайдено в реєстрі.','Certificate number not found.');detail=tr('Це не є остаточним доказом підробки.','This is not conclusive proof of forgery.');}
 if(s.kind==='mismatch'){title=tr('Хеш PDF не знайдено в реєстрі.','PDF hash not found in the registry.');detail=tr('Файл може бути змінено, повторно збережено або ще не зареєстровано.','The file may have been changed, re-saved or not yet registered.');}
 if(s.kind==='error')title=tr('Не вдалося прочитати реєстр або перевірити файл. Спробуйте ще раз.','Could not read the registry or verify the file. Please try again.');
 if(s.kind==='size')title=tr('Оберіть непорожній PDF розміром до 50 МБ.','Choose a non-empty PDF up to 50 MB.');
 if(s.kind==='crypto')title=tr('Для обчислення SHA-256 потрібен сучасний браузер і HTTPS.','SHA-256 requires a modern browser and HTTPS.');
 if(s.kind==='found'){
   const x=s.record;const valid=x.status==='valid';
   title=valid?(which==='pdf'?tr('SHA-256 збігається. Сертифікат чинний.','SHA-256 matches. Certificate is valid.'):tr('Сертифікат знайдено. Статус: чинний.','Certificate found. Status: valid.')):tr('Сертифікат відкликано.','Certificate revoked.');
   el.classList.add(valid?'good':'bad');
   const strong=document.createElement('strong');strong.textContent=title;el.append(strong);
   const dl=document.createElement('dl');
   function field(label,value){if(typeof value!=='string'||!value)return;const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=value;dl.append(dt,dd);}
   const lang=document.documentElement.lang;
   field(tr('Номер','Number'),x.id);field(tr('Дата видачі','Issue date'),x.date);
   field(tr('Тип','Type'),({P:tr('Учасник','Participation'),W:tr('Переможець / призер','Achievement'),J:tr('Член журі','Jury member')})[x.id.split('-')[2]]);
   for(const [key,uk,en] of [['name','Учасник','Recipient'],['team','Команда','Team'],['project','Проєкт','Project'],['award','Результат','Award']])field(tr(uk,en),x[key+'_'+lang]||x[key]||x[key+'_uk']||x[key+'_en']);
   field('SHA-256',x.sha256);el.append(dl);
   if(which==='number'){const p=document.createElement('small');p.textContent=tr('Для перевірки самого документа скористайтеся перевіркою PDF.','To verify the document itself, use PDF verification.');el.append(p);}return;
 }
 if(s.kind!=='loading')el.classList.add('bad');const strong=document.createElement('strong');strong.textContent=title;el.append(strong);if(detail){const p=document.createElement('div');p.textContent=detail;el.append(p);}
}
function update(which,kind,record){state[which]={kind,record};render(which);}
async function checkNumber(){
 const button=$('number-form').querySelector('button');if(button.disabled)return;
 const id=normalize($('cert-id').value);$('cert-id').value=id;
 if(!idPattern.test(id)){update('number','invalid');return;}
 button.disabled=true;update('number','loading');
 try{const rows=await loadRegistry();const x=rows.find(r=>r.id===id);update('number',x?'found':'missing',x);}catch{update('number','error');}finally{button.disabled=false;}
}
async function checkPdf(){
 const button=$('pdf-form').querySelector('button');if(button.disabled)return;
 const file=$('pdf-file').files[0];if(!file||!file.size||file.size>50*1024*1024){update('pdf','size');return;}
 if(!globalThis.crypto?.subtle){update('pdf','crypto');return;}
 button.disabled=true;update('pdf','loading');
 try{const digest=await crypto.subtle.digest('SHA-256',await file.arrayBuffer());const hash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');const rows=await loadRegistry();const x=rows.find(r=>r.sha256===hash);update('pdf',x?'found':'mismatch',x);}catch{update('pdf','error');}finally{button.disabled=false;}
}
$('number-form').addEventListener('submit',e=>{e.preventDefault();checkNumber();});
$('pdf-form').addEventListener('submit',e=>{e.preventDefault();checkPdf();});
$('cert-id').addEventListener('input',()=>{if(!$('number-form').querySelector('button').disabled){state.number=null;render('number');}});
$('pdf-file').addEventListener('change',()=>{if(!$('pdf-form').querySelector('button').disabled){state.pdf=null;render('pdf');}});
document.addEventListener('club-language-change',()=>{render('number');render('pdf');});
const id=new URLSearchParams(location.search).get('id');if(id){$('cert-id').value=id.slice(0,100);checkNumber();}
})();
