(() => {
  'use strict';
  let lang='uk';
  try { if(localStorage.getItem('club-lang')==='en') lang='en'; } catch {}
  function apply(next){
    lang=next==='en'?'en':'uk';
    document.documentElement.lang=lang;
    document.querySelectorAll('[data-uk][data-en]').forEach(el=>{el.textContent=el.dataset[lang];});
    document.title=(lang==='en'?document.body.dataset.titleEn:document.body.dataset.titleUk)+' | Cybersecurity Products Club';
    document.querySelectorAll('[data-lang]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.lang===lang)));
    try{localStorage.setItem('club-lang',lang);}catch{}
    document.dispatchEvent(new Event('club-language-change'));
  }
  document.querySelectorAll('[data-lang]').forEach(el=>el.addEventListener('click',()=>apply(el.dataset.lang)));
  apply(lang);
})();
