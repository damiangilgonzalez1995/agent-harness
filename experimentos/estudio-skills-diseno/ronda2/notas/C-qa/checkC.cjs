const path=require('path');
const {chromium}=require('D:/Usuario/Documents/GitHub/rsc-harness/experimentos/prototipo-glass-ui/node_modules/playwright');
const base='file:///D:/Usuario/Documents/GitHub/rsc-harness/experimentos/estudio-skills-diseno/ronda2/variantes/C.html';
const contrastFn=()=>{
  const lum=c=>{const m=c.match(/[\d.]+/g).map(Number);const [r,g,b]=m.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*r+.7152*g+.0722*b};
  const bgOf=el=>{while(el){const c=getComputedStyle(el).backgroundColor;const a=c.match(/[\d.]+/g);if(a&&(a.length<4||+a[3]>0.5))return c;el=el.parentElement}return 'rgb(255,255,255)'};
  const out=[];const seen=new Set();
  document.querySelectorAll('body *').forEach(el=>{
    if(el.closest('.sr')||el.closest('[aria-hidden=true]')&&el.tagName!=='TEXT')return;
    const own=[...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());
    if(!own)return; const r=el.getBoundingClientRect(); if(!r.width||!r.height)return;
    const cs=getComputedStyle(el); if(cs.visibility==='hidden'||+cs.opacity===0)return;
    const fg=cs.color, bg=bgOf(el); const L1=lum(fg),L2=lum(bg); const cr=(Math.max(L1,L2)+.05)/(Math.min(L1,L2)+.05);
    const size=parseFloat(cs.fontSize), bold=+cs.fontWeight>=600; const need=(size>=24||(size>=18.66&&bold))?3:4.5;
    if(cr<need){const k=el.className+'|'+fg+'|'+bg; if(!seen.has(k)){seen.add(k); out.push(`${cr.toFixed(2)} <${need} ${el.tagName}.${el.className} "${el.textContent.trim().slice(0,30)}" ${fg} on ${bg}`)}}
  });
  return out;
};
(async()=>{
  const b=await chromium.launch();
  for (const [q,w,h] of [['',1440,900],['?abrir=detalle',1440,900],['?abrir=nuevo',390,844],['',390,844],['?estado=vacio',1440,900],['?estado=error',390,844]]){
    const p=await b.newPage({viewport:{width:w,height:h}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
    await p.goto(base+q); await p.waitForTimeout(1200);
    const c=await p.evaluate(contrastFn);
    console.log(`\n== ${w} ${q||'(base)'} contraste fallos: ${c.length}`); c.slice(0,12).forEach(x=>console.log('  '+x));
    if(w===390){
      const small=await p.evaluate(()=>[...document.querySelectorAll('button,a[href],select,input,textarea,label.check,[tabindex="0"]')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('.sr')&&!e.closest('[inert]')&&(r.height<44||r.width<44)}).map(e=>`${e.tagName}.${e.className}#${e.id} ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)} "${(e.textContent||e.value||'').trim().slice(0,20)}"`));
      console.log('  objetivos <44:',small.length); small.slice(0,15).forEach(x=>console.log('   '+x));
      const ov=await p.evaluate(()=>document.documentElement.scrollWidth); console.log('  scrollWidth', ov);
    }
    if(errs.length) console.log('  ERRORES:',errs);
    await p.close();
  }
  // Teclado
  const p=await b.newPage({viewport:{width:1440,height:900}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(base); await p.waitForTimeout(900);
  await p.keyboard.press('/'); console.log('\n/ ->', await p.evaluate(()=>document.activeElement.id));
  await p.keyboard.type('bot'); await p.waitForTimeout(300); console.log('url', await p.evaluate(()=>location.search), 'filas', await p.evaluate(()=>document.querySelectorAll('tbody tr').length));
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  const first=await p.$('td.subj button'); await first.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  console.log('Enter abre detalle; foco en', await p.evaluate(()=>document.activeElement.id), 'url', await p.evaluate(()=>location.search));
  for(let i=0;i<12;i++) await p.keyboard.press('Tab');
  console.log('tras 12 Tab, foco dentro del cajón:', await p.evaluate(()=>!!document.activeElement.closest('#drawer')));
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  console.log('Esc devuelve foco a:', await p.evaluate(()=>document.activeElement.tagName+' '+document.activeElement.textContent.slice(0,30)));
  // ordenar
  await p.click('th button[data-sort="pri"]'); console.log('aria-sort pri:', await p.getAttribute('th:has(button[data-sort="pri"])','aria-sort'));
  // nuevo ticket valido
  await p.keyboard.press('n'); await p.waitForTimeout(200);
  await p.selectOption('#nCli','Bodegas Peñalba'); await p.fill('#nAsu','El etiquetado automático no lee códigos QR'); await p.check('input[name=pri][value=alta]', {force:true});
  await p.fill('#nDes','Desde el lunes las etiquetas de palé salen sin el lote en el ERP.');
  await p.click('#nSubmit'); await p.waitForTimeout(800);
  console.log('toast:', await p.textContent('#toasts'), '| primera fila:', await p.textContent('tbody tr td.subj'));
  // reduced motion
  const r=await b.newPage({reducedMotion:'reduce'}); await r.goto(base+'?estado=cargando'); await r.waitForTimeout(300);
  console.log('reduced-motion: animación esqueleto =', await r.evaluate(()=>getComputedStyle(document.querySelector('.sk')).animationName), '| transición cajón =', await r.evaluate(()=>getComputedStyle(document.querySelector('#drawer')).transitionDuration));
  console.log('errores JS:', errs);
  await b.close();
})();
