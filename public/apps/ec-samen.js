/* ec-samen.js v1.0.1 (2026-12-28, Johan): balk linksonder compact op één lijn — initialen (👑 = master, ·B = in het Bezoek, naam in de tooltip), kleine afronding (8 px), «Geef ▾» en knoppen niet meer uitgerekt door de stijlen van de app; eigen andere tabbladen tellen niet als «anderen».
   ec-samen.js v1.0.0 (2026-12-28, Johan) — SAMENWERKEN IN EEN DOSSIER (Energie-Compas én Energie-Bezoek)
   1) MASTER: wie eerst in het dossier is, is master en mag wijzigen en rekenen; de anderen kijken mee (velden op slot, de server weigert hun
      schrijfacties met 423). De master geeft master door; een meekijker kan master vragen; een manager kan overnemen. Weg of 75 s stil → de
      langst aanwezige wordt master. Hartslag: POST /api/ek/aanwezig { samen:1 } (server ≥ 15.647.0).
   2) LOG: lade rechts met alles wat er gebeurt en gelogd wordt (nieuwste bovenaan), alle dossiers die u mag zien of één dossier
      (GET /api/ec/log). Klikken van de master staan erin, zodat wie meekijkt begrijpt wat er gebeurt.
   3) VOLG MASTER: knop in de lade — u ziet dezelfde schermen als de master (tab, stap, variant, kaartbeeld), ook als hij naar het Bezoek of
      terug naar Compas gaat. De lade sluiten = stoppen met volgen.
   4) BIJWERKEN: melding met knop «Bijwerken» als er een nieuwe versie van de app is (/apps/versie.json) of als iemand anders het dossier
      bijwerkte — geen Cmd+Shift+R meer nodig.
   Gebruik: ECSamen.init({ app:'ek'|'bezoek', api:'https://…', token:fn, pid:fn, hdr:async fn, mag:fn, scherm:fn, zetScherm:fn(s), url:fn,
      versie:'0.418.0', versieSleutel:'ek' })
   Anti-regressie: geen namen van markten of diensten buiten energiearbitrage en onbalans in teksten. */
(function(){
  if(window.ECSamen) return;
  var V='1.0.1', O=null, SID='', _f=window.fetch.bind(window);
  var ST={ master:null, ik:false, sessies:[], volgers:0, mgr:false, gew0:null, gewBan:0, hd:null, schermSent:'', schermTs:0, schermToe:0, laatst:0, bezig:false, kijk:false, vraagT:0, project:null };
  var LG={ open:false, items:[], laatste:0, project:'', volg:false, klik:true, projecten:[], timer:null, eerst:true };
  try{ SID=sessionStorage.getItem('ec_sid')||''; }catch(e){}
  if(!SID){ SID='s'+Date.now().toString(36)+Math.random().toString(36).slice(2,8); try{ sessionStorage.setItem('ec_sid', SID); }catch(e){} }
  function $(id){ return document.getElementById(id); }
  function esc(x){ return String(x==null?'':x).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function p2(n){ return (n<10?'0':'')+n; }
  function uur(ts){ var d=new Date(ts); return p2(d.getHours())+':'+p2(d.getMinutes())+':'+p2(d.getSeconds()); }
  function dag(ts){ var d=new Date(ts), n=new Date(); return (d.toDateString()===n.toDateString())?'':(p2(d.getDate())+'/'+p2(d.getMonth()+1)+' '); }
  function ss(k,v){ try{ if(v===undefined) return sessionStorage.getItem(k); if(v===null) sessionStorage.removeItem(k); else sessionStorage.setItem(k,v); }catch(e){ return null; } }
  function sleutel(){ var t='', p=''; try{ t=(O&&O.token&&O.token())||''; }catch(e){} try{ p=(O&&O.pid&&O.pid())||''; }catch(e){} return { token:t, pid:p }; }
  function actief(){ try{ var k=sleutel(); return !!(O && O.mag && O.mag() && (k.token||k.pid)); }catch(e){ return false; } }
  var APP_NAAM={ ek:'Energie-Compas', bezoek:'Energie-Bezoek' };

  // ── fetch: elke API-call krijgt de sessie-id mee; 423 = meekijker → melding ──
  window.fetch=function(u, o){
    try{ if(O && typeof u==='string' && O.api && u.indexOf(O.api)===0 && u.indexOf('/api/')>0 && actief()){ o=Object.assign({}, o||{}); var h=o.headers;
      if(h && typeof h.set==='function') h.set('X-EC-Sid', SID); else o.headers=Object.assign({}, h||{}, { 'X-EC-Sid':SID }); } }catch(e){}
    var p=_f(u, o); try{ p.then(function(r){ if(r && r.status===423) kijkMelding(); }, function(){}); }catch(e){} return p; };

  // ── stijl ──
  function css(){ if($('ec-samen-css')) return; var s=document.createElement('style'); s.id='ec-samen-css'; s.textContent=
    '#ec-samen{position:fixed;left:10px;bottom:10px;z-index:99990;display:flex;align-items:center;gap:5px;flex-wrap:nowrap;white-space:nowrap;max-width:calc(100vw - 120px);background:#fff;border:1px solid #c9d3e3;border-radius:8px;box-shadow:0 3px 12px rgba(20,32,58,.14);padding:3px 5px;font:12px/1.2 Poppins,Arial,sans-serif;color:#14203a}'+
    '#ec-samen .ini{display:inline-block;font-size:10.5px;font-weight:800;padding:2px 5px;border-radius:6px;background:#EAF0F8;color:#1F3864;border:1px solid #C7D3E6;letter-spacing:.3px}#ec-samen .ini.m{background:#FFF4D6;color:#7A5200;border-color:#E3C26A}#ec-samen .lb{font-weight:600}'+
    '#ec-samen.m{border-color:#C9A227;background:#FFFBEA}#ec-samen.k{border-color:#2E6DB4;background:#EEF5FD}'+
    '#ec-log button,.ec-ban button{font:inherit;font-size:12px;padding:3px 10px;border-radius:8px;border:1px solid #1F3A5F;background:#fff;color:#1F3A5F;cursor:pointer;white-space:nowrap}'+
    '#ec-samen button,#ec-samen select{font:inherit!important;font-size:11.5px!important;line-height:1.2!important;width:auto!important;min-width:0!important;height:auto!important;min-height:0!important;margin:0!important;padding:2px 7px!important;border-radius:6px!important;border:1px solid #1F3A5F!important;background:#fff!important;color:#1F3A5F!important;cursor:pointer;white-space:nowrap;box-shadow:none!important;flex:0 0 auto}#ec-samen select{padding:1px 2px!important;max-width:74px!important;-webkit-appearance:menulist;appearance:menulist}'+
    '#ec-samen button.p,#ec-log button.p,.ec-ban button.p{background:#1F3A5F;color:#fff}'+
    '#ec-log{position:fixed;top:0;right:0;bottom:0;width:min(420px,100vw);z-index:99991;background:#fff;box-shadow:-6px 0 24px rgba(20,32,58,.18);display:flex;flex-direction:column;font:13px/1.4 Poppins,Arial,sans-serif;color:#14203a}'+
    '#ec-log .kop{padding:10px 12px;border-bottom:1px solid #e3e8f0;display:flex;flex-direction:column;gap:8px;background:#F7F9FD}'+
    '#ec-log .r1{display:flex;align-items:center;gap:8px}#ec-log .r1 b{font-size:15px;flex:1}#ec-log .r2{display:flex;gap:6px;flex-wrap:wrap;align-items:center}'+
    '#ec-log select{font:inherit;font-size:12px;max-width:100%;flex:1;min-width:0;border:1px solid #c9d3e3;border-radius:8px;padding:4px 6px}'+
    '#ec-log .lijst{flex:1;overflow:auto;padding:4px 0}#ec-log .it{padding:6px 12px;border-bottom:1px solid #f0f3f8}#ec-log .it.nieuw{animation:ecNieuw 2.4s ease-out}'+
    '@keyframes ecNieuw{from{background:#FFF4C2}to{background:transparent}}#ec-log .t{font-size:11px;color:#5A6577}#ec-log .w{font-weight:600}#ec-log .d{font-size:11.5px;color:#5A6577}'+
    '#ec-log .pj{display:inline-block;font-size:10.5px;padding:0 6px;border-radius:6px;background:#E8EEF7;color:#1F3A5F;cursor:pointer;margin-left:4px}#ec-log .it.m .w{color:#8A6A00}#ec-log .it.k{opacity:.8}'+
    '#ec-log .volg{border-color:#2E6DB4;color:#2E6DB4}#ec-log .volg.aan{background:#2E6DB4;color:#fff}#ec-log .st{font-size:11.5px;color:#5A6577}'+
    'body.ec-volgt #ec-log{width:min(340px,100vw)}'+
    '.ec-ban{position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:99995;max-width:min(600px,calc(100vw - 24px));background:#fff;border:2px solid #1F3A5F;border-radius:12px;box-shadow:0 8px 28px rgba(0,0,0,.18);padding:10px 12px;font:13.5px/1.45 Poppins,Arial,sans-serif;color:#14203a;display:flex;gap:10px;align-items:center;flex-wrap:wrap}'+
    '.ec-ban .tx{flex:1;min-width:200px}.ec-ban.upd{border-color:#1E7A42}.ec-ban.kijk{border-color:#2E6DB4}.ec-ban.vr{border-color:#C9A227}'+
    'body.ec-kijk input:not([type=hidden]):not(.ec-ok),body.ec-kijk select:not(.ec-ok),body.ec-kijk textarea:not(.ec-ok),body.ec-kijk [contenteditable="true"]{pointer-events:none!important;opacity:.72}'+
    'body.ec-kijk #ec-log input,body.ec-kijk #ec-log select,body.ec-kijk #ec-samen select{pointer-events:auto!important;opacity:1}'+
    '@media print{#ec-samen,#ec-log,.ec-ban{display:none!important}}';
    document.head.appendChild(s); }

  // ── meldingen (banner bovenaan) ──
  function banner(id, kl, html, knoppen){ var b=$(id); if(!b){ b=document.createElement('div'); b.id=id; b.setAttribute('data-i18n-skip','1'); document.body.appendChild(b); }
    b.className='ec-ban '+(kl||''); b.innerHTML='<div class="tx">'+html+'</div>'; (knoppen||[]).forEach(function(k,i){ var x=document.createElement('button'); x.type='button'; x.textContent=k[0]; if(i===0) x.className='p';
      x.onclick=function(){ try{ b.remove(); }catch(e){} try{ k[1]&&k[1](); }catch(e2){} }; b.appendChild(x); }); return b; }
  function weg(id){ var b=$(id); if(b) b.remove(); }
  var _kmT=0, _inT=0;
  document.addEventListener('pointerdown', function(){ _inT=Date.now(); }, true); document.addEventListener('keydown', function(){ _inT=Date.now(); }, true);
  function kijkMelding(force){ if(LG.volg) return; if(!force && Date.now()-_inT>4000) return; if(Date.now()-_kmT<6000) return; _kmT=Date.now();
    var m=ST.master; banner('ec-ban-kijk','kijk','👁 U kijkt mee. Enkel de master'+(m&&m.naam?' (<b>'+esc(m.naam)+'</b>)':'')+' kan dit dossier wijzigen of laten herrekenen.',[['✋ Vraag master', vraagMaster],['OK',null]]);
    setTimeout(function(){ weg('ec-ban-kijk'); }, 9000); }
  function bijwerken(){ try{ var u=new URL(location.href); u.searchParams.set('_r', Date.now().toString(36)); ss('ec_log_open', LG.open?'1':null); ss('ec_volg', LG.volg?'1':null); location.replace(u.toString()); }catch(e){ location.reload(); } }

  // ── kijkmodus: velden op slot en geen toetsen in velden ──
  document.addEventListener('keydown', function(ev){ if(!ST.kijk) return; var t=ev.target; if(!t || !t.closest) return; if(t.closest('#ec-log,#ec-samen,.ec-ban')) return;
    if(/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable){ if(ev.key==='Tab' || ev.key==='Escape') return; ev.preventDefault(); kijkMelding(true); } }, true);
  function zetKijk(k){ if(ST.kijk===k) return; ST.kijk=k; document.body.classList.toggle('ec-kijk', k); try{ if(document.activeElement && k && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) && !document.activeElement.closest('#ec-log,#ec-samen')) document.activeElement.blur(); }catch(e){} try{ O.kijk && O.kijk(k); }catch(e){} }

  // ── scherm van de master ──
  function schermNu(){ var s={}; try{ s=(O.scherm&&O.scherm())||{}; }catch(e){} var u=''; try{ u=(O.url&&O.url())||location.href; }catch(e){}
    var h=Math.max(1, document.documentElement.scrollHeight-innerHeight); return Object.assign({ app:O.app, url:u, y:Math.round(scrollY/h*1000)/1000 }, s, { lbl:(APP_NAAM[O.app]||O.app)+(s.lbl?' › '+s.lbl:'') }); }
  function pasScherm(s){ if(!s || !LG.volg) return;
    if(s.app && s.app!==O.app){ if(s.url && /^https:\/\/((www|app)\.)?energie-compas\.eu\//.test(s.url)){ ss('ec_log_open','1'); ss('ec_volg','1'); ss('ec_project', LG.project||''); location.href=s.url; } return; }
    if(s.ts && s.ts===ST.schermToe) return; ST.schermToe=s.ts||Date.now();
    try{ O.zetScherm && O.zetScherm(s); }catch(e){}
    setTimeout(function(){ try{ if(s.y!=null){ var h=Math.max(1, document.documentElement.scrollHeight-innerHeight); window.scrollTo({ top:Math.round(s.y*h), behavior:'smooth' }); } }catch(e){} }, 350); }

  // ── hartslag ──
  async function tik(extra){ if(!actief() || ST.bezig) return; ST.bezig=true;
    try{ var k=sleutel(), body=Object.assign({ sid:SID, samen:1, app:O.app, waar:'', volg:LG.volg?1:0 }, k.token?{ token:k.token }:{ project_id:k.pid }, extra||{});
      if(ST.ik && ST.master && ST.master.sid===SID){ var s=schermNu(), sj=JSON.stringify(s); if(sj!==ST.schermSent || Date.now()-ST.schermTs>30000){ body.scherm=s; ST.schermSent=sj; ST.schermTs=Date.now(); } }
      var hd=Object.assign({ 'Content-Type':'application/json' }, (O.hdr?await O.hdr():null)||{}); ST.hd=hd;
      var r=await _f(O.api+'/api/ek/aanwezig', { method:'POST', headers:hd, body:JSON.stringify(body) }), j=await r.json().catch(function(){ return null; });
      if(r.ok && j && j.ok) verwerk(j); }catch(e){} finally{ ST.bezig=false; ST.laatst=Date.now(); } }
  function verwerk(j){
    ST.master=j.master||null; ST.ik=!!(j.master && j.master.ik); ST.sessies=j.sessies||[]; ST.volgers=+j.volgers||0; ST.mgr=!!j.mgr; ST.project=j.project||ST.project;
    zetKijk(!!(j.master && !j.master.ik));
    (j.berichten||[]).forEach(function(m){
      if(m.soort==='master_vraag' && ST.ik) banner('ec-ban-vr','vr','✋ <b>'+esc(m.van_naam||'iemand')+'</b> vraagt master in dit dossier.',[['Geef master aan '+(m.van_naam||'deze persoon'), function(){ tik({ actie:'geef', naar:m.van }); }],['Nee', function(){ tik({ bericht:{ aan:m.van, soort:'master_nee' } }); }]]);
      else if(m.soort==='master_nee') banner('ec-ban-vr','vr','<b>'+esc(m.van_naam||'De master')+'</b> blijft master. Spreek samen af wie verder werkt.',[['OK',null]]); });
    var W=j.gewijzigd; if(ST.gew0==null) ST.gew0=W?W.ts:0;
    else if(W && W.ts>ST.gew0){ if(W.ik){ ST.gew0=W.ts; } else if(W.ts!==ST.gewBan){ ST.gewBan=W.ts;
      if(LG.volg){ clearTimeout(ST.herT); var _hl=+(ss('ec_her')||0), _w=Math.max(8000, 45000-(Date.now()-_hl)); ST.herT=setTimeout(function(){ ss('ec_her', String(Date.now())); bijwerken(); }, _w); }   // wie volgt: herladen na 8 s rust, hoogstens eens per 45 s (de master bewaart vaak)
      else banner('ec-ban-upd','upd','🔄 Dit dossier is bijgewerkt'+(W.naam?' door <b>'+esc(W.naam)+'</b>':'')+' om '+uur(W.ts)+(W.wat?' ('+esc(W.wat)+')':'')+'. Uw scherm toont nog de vorige stand.',[['Bijwerken', bijwerken],['Later', null]]); } }
    if(j.melding && /niet gelukt/.test(j.melding)) banner('ec-ban-vr','vr','Master wisselen lukte niet (iemand anders was sneller of de persoon is weg).',[['OK',null]]);
    if(j.scherm) pasScherm(j.scherm);
    balk(); if(LG.open) ladeKop(); }
  function vraagMaster(){ var m=ST.master; if(!m || ST.ik) return; if(Date.now()-ST.vraagT<30000) return; ST.vraagT=Date.now(); tik({ bericht:{ aan:m.sid, soort:'master_vraag' } }); balk(); }

  // ── balk linksonder ──
  function balk(){ var b=$('ec-samen'); if(!actief()){ if(b) b.remove(); return; }
    if(!b){ b=document.createElement('div'); b.id='ec-samen'; b.className='noprint'; b.setAttribute('data-i18n-skip','1'); document.body.appendChild(b);
      b.addEventListener('click', function(ev){ var x=ev.target.closest&&ev.target.closest('[data-ec]'); if(!x) return; var a=x.getAttribute('data-ec');
        if(a==='log') lade(!LG.open); else if(a==='vraag') vraagMaster(); else if(a==='neem') { if(confirm('Master overnemen van '+((ST.master&&ST.master.naam)||'de huidige master')+'?')) tik({ actie:'neem', forceer:1 }); } });
      b.addEventListener('change', function(ev){ var x=ev.target; if(x && x.getAttribute('data-ec')==='geef' && x.value){ var n=x.options[x.selectedIndex].text; if(confirm('Master doorgeven aan '+n+'?')) tik({ actie:'geef', naar:x.value }); x.value=''; } }); }
    var A=ST.sessies.filter(function(s){ return s.samen && !s.ik; }), AN=A.filter(function(s){ return !s.zelfde; }), m=ST.master, h='', vr=Date.now()-ST.vraagT<30000;
    var ini=function(n){ var w=String(n||'').replace(/@.*$/,'').split(/[\s._-]+/).filter(Boolean); return w.length?(w.length>1?w.slice(0,3).map(function(x){ return x[0]; }).join(''):w[0].slice(0,2)).toUpperCase():'?'; };
    var app=function(a){ return a==='bezoek'?'Energie-Bezoek':'Energie-Compas'; };
    var chip=function(x, ms){ return '<span class="ini'+(ms?' m':'')+'" title="'+esc((x.naam||'')+(x.zelfde?' (u, ander tabblad)':'')+(ms?' — master':' — kijkt mee')+' · '+app(x.app))+'">'+(ms?'👑':'')+esc(ini(x.naam))+(x.app==='bezoek'?'·B':'')+'</span>'; };
    var LOG='<button type="button" data-ec="log" title="Log: alles wat er gebeurt in uw dossiers, met «volg master»">📜 Log</button>';
    if(!AN.length){ b.className='noprint'+(A.length?' m':''); h=(A.length?'<span class="lb" title="U bent master; ook open in '+A.length+' ander tabblad">👑 '+(A.length+1)+' tabbladen</span>':'')+LOG; }   // enkel uzelf (eventueel in meerdere tabbladen)
    else if(ST.ik){ b.className='noprint m'; h='<span class="lb" title="U bent master: u wijzigt, de anderen kijken mee">👑 U</span>'+AN.map(function(x){ return chip(x, false); }).join('')+
      '<select data-ec="geef" title="Master doorgeven"><option value="">Geef</option>'+AN.map(function(x){ return '<option value="'+esc(x.sid)+'">'+esc(x.naam)+'</option>'; }).join('')+'</select>'+LOG; }
    else { b.className='noprint k'; h='<span class="lb" title="U kijkt mee: enkel de master wijzigt">👁</span>'+(m?chip({ naam:m.naam, app:m.app }, true):'')+AN.filter(function(x){ return !(m && x.sid===m.sid); }).map(function(x){ return chip(x, false); }).join('')+
      '<button type="button" data-ec="vraag"'+(vr?' disabled':'')+' title="Vraag de master om u master te maken">'+(vr?'⏳ gevraagd':'✋ Vraag master')+'</button>'+(ST.mgr?'<button type="button" data-ec="neem" title="Master meteen overnemen, zonder te wachten (enkel managers)">Overnemen</button>':'')+LOG; }
    if(b._h!==h){ b._h=h; b.innerHTML=h; } }

  // ── LOG-lade ──
  var TAAL={ nl:'Nederlands', fr:'Frans', en:'Engels' };
  function omschrijf(e){ var d=e.data||{}, ev=String(e.ev||''), w=(e.wie&&e.wie.naam)||'';
    var M={
      'ec:master':function(){ return ['👑 Master: '+(d.naar||'?'), d.reden==='doorgegeven'?'doorgegeven door '+(d.van||'?'):(d.reden||'')]; },
      'ec:binnen':function(){ return ['➜ '+(w||'iemand')+' opent het dossier', APP_NAAM[d.app]||d.app||'']; },
      'ec:weg':function(){ return ['← '+(w||'iemand')+' verlaat het dossier', APP_NAAM[d.app]||'']; },
      'ec:scherm':function(){ return ['🖥 '+(d.lbl||'ander scherm'), '']; },
      'ec:schrijf':function(){ return ['✎ '+(d.wat||'gewijzigd'), APP_NAAM[d.app]||'']; },
      'ek:klik':function(){ return ['Klik: '+(d.label||d.id||'?'), '']; },
      'ek:project_geopend':function(){ return ['Dossier geopend in Compas', (d.adviseur?'adviseursweergave':'klantweergave')+(d.taal?' · '+(TAAL[d.taal]||d.taal):'')]; },
      'rapport_getoond':function(){ return ['Rapport getoond', 'PV '+(d.pv_kwp!=null?d.pv_kwp:'?')+' kWp · batterij '+(d.batt_kw!=null?d.batt_kw:'?')+' kW / '+(d.batt_kwh!=null?d.batt_kwh:'?')+' kWh']; },
      'keuze_vastgelegd':function(){ return ['Keuze vastgelegd'+(d.advies?' (ons advies)':''), 'PV '+(d.pv_kwp!=null?d.pv_kwp:'?')+' kWp · batterij '+(d.batt_kw!=null?d.batt_kw:'?')+' kW / '+(d.batt_kwh!=null?d.batt_kwh:'?')+' kWh']; },
      'ecs_keuzes':function(){ return ['ECS-keuzes bewaard', d.variant?'V'+d.variant:'']; },
      'docs_bewaard':function(){ return ['Documenten bewaard', d.variant?'V'+d.variant:'']; },
      'docs_gedeeld':function(){ return ['Links naar de documenten', '']; },
      'adviseur_gewijzigd':function(){ return ['Adviseur gewijzigd', (d.van||'—')+' → '+(d.naar||'—')]; },
      'offerte_bevestigd':function(){ return ['Bestelling bevestigd', '']; },
      'offerte_getekend':function(){ return ['Offerte getekend', '']; },
      'hulp_gevraagd':function(){ return ['Hulpvraag', '']; },
      'pv_opbrengst':function(){ return ['PV-opbrengst berekend', '']; },
      'gegevens_bijgewerkt':function(){ return ['Bedrijf en contact bijgewerkt', '']; },
      'kern_gewijzigd':function(){ return ['Dossierkern aangepast', '']; },
      'locatie_aangepast':function(){ return ['Locatie aangepast', '']; }
    };
    if(M[ev]) return M[ev]();
    var r=Object.keys(d).length?JSON.stringify(d):''; return [ev.replace(/^ek:/,'Compas: ').replace(/_/g,' '), r.length>140?r.slice(0,140)+'…':r]; }
  function itemHtml(e, nieuw){ var o=omschrijf(e), w=e.wie||{}, ev=String(e.ev||''), cl=(ev==='ec:master'?' m':'')+(ev==='ek:klik'?' k':'')+(nieuw?' nieuw':'');
    return '<div class="it'+cl+'" data-ev="'+esc(ev)+'"><div class="t">'+dag(e.ts)+uur(e.ts)+(w.naam&&!/^ec:(master|binnen|weg)$/.test(ev)?' · <span class="w">'+esc(w.naam)+'</span>':'')+
      (!LG.project&&e.project?'<span class="pj" data-pj="'+esc(e.project)+'" title="Enkel dit dossier">'+esc(e.naam||e.project)+'</span>':'')+'</div>'+
      '<div>'+esc(o[0])+'</div>'+(o[1]?'<div class="d">'+esc(o[1])+'</div>':'')+'</div>'; }
  function zichtbaar(e){ return LG.klik || e.ev!=='ek:klik'; }
  function ladeKop(){ var L=$('ec-log'); if(!L) return; var k=L.querySelector('.st'); if(!k) return;
    var m=ST.master, kan=!!(m && !m.ik), t='';
    if(LG.volg && kan) t='👁 U volgt <b>'+esc(m.naam||'de master')+'</b>'+(m.app&&m.app!==O.app?' ('+(m.app==='bezoek'?'Bezoek':'Compas')+')':'')+' — sluit de log om te stoppen.';
    else if(LG.volg && !kan) t='Volgen staat klaar: er is nog geen andere master in dit dossier.';
    else if(ST.ik) t='👑 U bent master'+(ST.volgers?' · '+ST.volgers+' volgt u':'')+'.';
    else if(kan) t='Master: <b>'+esc(m.naam||'?')+'</b>.';
    if(k._h!==t){ k._h=t; k.innerHTML=t; }
    var vb=L.querySelector('[data-l="volg"]'); if(vb){ vb.classList.toggle('aan', LG.volg); vb.textContent=LG.volg?'👁 Volgt de master':'👁 Volg master'; }
    var sel=L.querySelector('select'); if(sel){ var cur=LG.project, P=LG.projecten.slice(), hier=ST.project; if(hier && !P.some(function(p){ return p.id===hier; })) P.unshift({ id:hier, naam:'dit dossier' });
      var opts='<option value="">Alle projecten die u mag zien</option>'+P.map(function(p){ return '<option value="'+esc(p.id)+'"'+(p.id===cur?' selected':'')+'>'+(p.id===hier?'★ ':'')+(p.live?'● ':'')+esc((p.naam||p.id)+(p.naam&&p.naam!==p.id?' · '+p.id:''))+'</option>'; }).join('');
      if(sel._h!==opts){ sel._h=opts; sel.innerHTML=opts; sel.value=cur; } } }
  function lade(open){ LG.open=!!open; ss('ec_log_open', open?'1':null); var L=$('ec-log');
    if(!open){ if(L) L.remove(); LG.volg=false; ss('ec_volg', null); document.body.classList.remove('ec-volgt'); clearInterval(LG.timer); LG.timer=null; tik(); return; }
    if(!L){ L=document.createElement('div'); L.id='ec-log'; L.className='noprint'; L.setAttribute('data-i18n-skip','1');
      L.innerHTML='<div class="kop"><div class="r1"><b>📜 Log</b><button type="button" data-l="volg" class="volg" title="Zie dezelfde schermen als de master">👁 Volg master</button><button type="button" data-l="sluit" title="Sluiten (stopt het volgen)">✕</button></div>'+
        '<div class="r2"><select class="ec-ok" title="Welke dossiers"></select><label style="font-size:12px;white-space:nowrap"><input type="checkbox" class="ec-ok" data-l="klik" checked> klikken</label></div><div class="st"></div></div><div class="lijst"><div class="it d">Laden…</div></div>';
      document.body.appendChild(L);
      L.addEventListener('click', function(ev){ var x=ev.target.closest&&ev.target.closest('[data-l],[data-pj]'); if(!x) return;
        if(x.hasAttribute('data-pj')){ LG.project=x.getAttribute('data-pj'); ss('ec_project', LG.project); laadLog(true); return; }
        var a=x.getAttribute('data-l'); if(a==='sluit') lade(false); else if(a==='volg'){ LG.volg=!LG.volg; ss('ec_volg', LG.volg?'1':null); document.body.classList.toggle('ec-volgt', LG.volg); ST.schermToe=0; if(LG.volg && !LG.project && ST.project){ LG.project=ST.project; ss('ec_project', LG.project); laadLog(true); } ladeKop(); tik(); } });
      L.addEventListener('change', function(ev){ var x=ev.target; if(x.tagName==='SELECT'){ LG.project=x.value; ss('ec_project', LG.project); laadLog(true); } else if(x.getAttribute('data-l')==='klik'){ LG.klik=x.checked; teken(); } }); }
    ladeKop(); laadLog(true); clearInterval(LG.timer); LG.timer=setInterval(function(){ laadLog(false); }, 3000); }
  async function laadLog(vers){ if(!LG.open || !O) return; if(LG.bezig && !vers) return; LG.bezig=true;
    try{ if(vers){ LG.laatste=0; LG.items=[]; }
      var hd=(O.hdr?await O.hdr():null)||{}, q='?n=300'+(LG.laatste?'&sinds='+LG.laatste:'')+(LG.project?'&project='+encodeURIComponent(LG.project):'');
      var r=await _f(O.api+'/api/ec/log'+q, { headers:hd, cache:'no-store' }), j=await r.json().catch(function(){ return null; });
      if(!(r.ok && j && j.ok)){ var lj=$('ec-log'); if(lj && vers) lj.querySelector('.lijst').innerHTML='<div class="it d">'+esc((j&&j.error)||'De log is niet beschikbaar (server ≥ 15.647.0 nodig).')+'</div>'; return; }
      if(Array.isArray(j.projecten) && (vers || j.projecten.length)){ var P={}; LG.projecten.concat(j.projecten).forEach(function(p){ P[p.id]=Object.assign(P[p.id]||{}, p); }); LG.projecten=Object.keys(P).map(function(k){ return P[k]; }).slice(0,200); }
      var nieuw=(j.items||[]).filter(function(e){ return !LG.laatste || e.id>LG.laatste; });
      if(vers) LG.items=j.items||[]; else if(nieuw.length) LG.items=nieuw.concat(LG.items).slice(0,800);
      var oudL=LG.laatste; LG.laatste=Math.max(LG.laatste, +j.laatste||0);
      teken(vers?null:(oudL?nieuw:null)); ladeKop(); }catch(e){} finally{ LG.bezig=false; } }
  function teken(nieuw){ var L=$('ec-log'); if(!L) return; var li=L.querySelector('.lijst'), I=LG.items.filter(zichtbaar);
    if(nieuw && nieuw.length && li.firstChild && li.firstChild.classList && li.firstChild.classList.contains('it') && !li.firstChild.classList.contains('d')){
      var h=nieuw.filter(zichtbaar).map(function(e){ return itemHtml(e, true); }).join(''); if(h) li.insertAdjacentHTML('afterbegin', h); return; }
    li.innerHTML=I.length?I.map(function(e){ return itemHtml(e, false); }).join(''):'<div class="it d">Nog niets gelogd'+(LG.project?' voor dit dossier':'')+' in de laatste 48 uur.</div>'; }

  // ── nieuwe versie van de app ──
  var _vT=0; async function versieCheck(){ if(!O || !O.versie || !O.versieSleutel) return; if(Date.now()-_vT<170000) return; _vT=Date.now();
    try{ var r=await _f('/apps/versie.json?t='+Date.now(), { cache:'no-store' }); if(!r.ok) return; var j=await r.json(), nv=j && j[O.versieSleutel]; if(!nv) return;
      var a=String(nv).split('.').map(Number), b=String(O.versie).split('.').map(Number), nieuwer=false; for(var i=0;i<Math.max(a.length,b.length);i++){ var x=a[i]||0, y=b[i]||0; if(x!==y){ nieuwer=x>y; break; } }
      if(nieuwer && ss('ec_versie_later')!==nv) banner('ec-ban-ver','upd','🔄 Er is een nieuwe versie van '+(APP_NAAM[O.app]||'de app')+' ('+esc(nv)+'). U werkt nog met '+esc(O.versie)+'.',[['Bijwerken', bijwerken],['Later', function(){ ss('ec_versie_later', nv); }]]); }catch(e){} }

  // ── start ──
  function init(o){ if(O) return; O=o||{}; css();
    var lus=function(){ if(!actief()){ balk(); return; } var nu=Date.now(), iv=LG.volg?1500:5000;
      if(ST.ik && ST.master && ST.master.sid===SID && ST.volgers>0){ var sj=''; try{ sj=JSON.stringify(schermNu()); }catch(e){} if(sj!==ST.schermSent && nu-ST.laatst>600){ tik(); return; } }
      if(nu-ST.laatst>iv) tik(); };
    setTimeout(function(){ tik(); if(ss('ec_log_open')==='1'){ LG.project=ss('ec_project')||''; LG.volg=ss('ec_volg')==='1'; if(LG.volg) document.body.classList.add('ec-volgt'); lade(true); } }, 1500);
    setInterval(lus, 700); setInterval(versieCheck, 60000); setTimeout(versieCheck, 8000);
    var vertrek=function(){ try{ if(!ST.hd) return; var k=sleutel(); _f(O.api+'/api/ek/aanwezig', { method:'POST', keepalive:true, headers:ST.hd, body:JSON.stringify(Object.assign({ sid:SID, weg:1, zacht:1 }, k.token?{ token:k.token }:{ project_id:k.pid })) }); }catch(e){} };
    window.addEventListener('pagehide', function(ev){ if(ev && ev.persisted) return; vertrek(); }); }
  window.ECSamen={ versie:V, init:init, sid:function(){ return SID; }, master:function(){ return ST.master; }, ikMaster:function(){ return !ST.master || ST.ik; }, kijkt:function(){ return ST.kijk; }, lade:lade, tik:tik };
})();
