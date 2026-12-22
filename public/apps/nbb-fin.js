/* nbb-fin.js v1.0.0 (2026-12-22, Johan): FINANCIËLE GEZONDHEID VAN DE KLANT uit de jaarrekeningen bij de Nationale Bank (CBSO, server ≥ 15.637.0
   GET /api/ek/nbb-fin → { fin, reeks:[{ einde, omzet, bm, bw, wvb, wnb, afschr, ev, tp, va, sk, lm, gb }] }).
   window.NbbFin.html(data, { inv, kost, marge, compact }) → HTML-string (inline SVG, eigen stijl) voor Compas (dossier), Bezoek (klant) en het
   kostendetail (PDF). Evolutie omzet / brutomarge / winst, cashflow, kas, solvabiliteit, liquiditeit, capaciteit om de investering met eigen middelen
   te dragen en een INDICATIE van kredietwaardigheid (geen kredietrating). */
(function(){
  function e(x){ return String(x==null?'':x).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function n(v){ return (v==null||v===''||!isFinite(+v))?null:+v; }
  function eurK(v){ if(v==null) return '—'; var a=Math.abs(v), s=v<0?'− ':''; if(a>=1e6) return s+'€ '+(Math.round(a/1e5)/10).toLocaleString('nl-BE')+' M'; if(a>=1e4) return s+'€ '+Math.round(a/1e3).toLocaleString('nl-BE')+' k'; return s+'€ '+Math.round(a).toLocaleString('nl-BE'); }
  function pct(v){ return v==null?'—':(Math.round(v*1000)/10).toLocaleString('nl-BE')+' %'; }
  function dmy(iso){ var m=String(iso||'').match(/^(\d{4})-(\d{2})-(\d{2})/); return m?m[3]+'/'+m[2]+'/'+m[1]:''; }
  function dur(j){ var m=Math.max(1,Math.round(j*12)); return j<1?m+(m===1?' maand':' maanden'):(Math.round(j*10)/10).toLocaleString('nl-BE')+' jaar'; }
  function jr(x){ return String(x.einde||'').slice(0,4); }
  function analyse(R){
    var L=R[R.length-1]||{}, cf=function(x){ var w=n(x.wnb); if(w==null) return null; return w+(n(x.afschr)||0); };
    var laatste3=R.slice(-3), cfs=laatste3.map(cf).filter(function(v){ return v!=null; }), cfGem=cfs.length?cfs.reduce(function(a,b){ return a+b; },0)/cfs.length:null;
    var kas=(n(L.lm)!=null||n(L.gb)!=null)?(n(L.lm)||0)+(n(L.gb)||0):null, solv=(n(L.ev)!=null&&n(L.tp)>0)?n(L.ev)/n(L.tp):null, liq=(n(L.va)!=null&&n(L.sk)>0)?n(L.va)/n(L.sk):null;
    var wj=laatste3.filter(function(x){ return n(x.wnb)>0; }).length, cfT=(cfs.length>=2)?(cfs[cfs.length-1]>=cfs[0]):null;
    var p=0, uitleg=[];
    if(solv!=null){ p+=solv>=0.30?2:(solv>=0.15?1:0); uitleg.push('solvabiliteit '+pct(solv)+(solv>=0.30?' (sterk)':(solv>=0.15?' (redelijk)':' (zwak)'))); }
    if(liq!=null){ p+=liq>=1.2?2:(liq>=1.0?1:0); uitleg.push('liquiditeit '+(Math.round(liq*100)/100).toLocaleString('nl-BE')+(liq>=1.2?' (ruim)':(liq>=1.0?' (krap)':' (te laag)'))); }
    if(laatste3.length){ p+=(wj===laatste3.length)?2:(wj>=laatste3.length-1&&wj>0?1:0); uitleg.push(wj+' van de laatste '+laatste3.length+' boekjaren winstgevend'); }
    if(cfT!=null){ p+=cfT?1:0; uitleg.push('cashflow '+(cfT?'stabiel of stijgend':'dalend')); }
    var max=(solv!=null?2:0)+(liq!=null?2:0)+(laatste3.length?2:0)+(cfT!=null?1:0), sc=max?p/max:null;
    var oordeel=sc==null?null:(sc>=0.8?'Sterk':(sc>=0.45?'Gemiddeld':'Zwak'));
    return { L:L, cf:cf(L), cfGem:cfGem, kas:kas, solv:solv, liq:liq, oordeel:oordeel, uitleg:uitleg };
  }
  function staaf(titel, R, k, kl){ var V=R.map(function(x){ return n(x[k]); }); if(!V.some(function(v){ return v!=null; })) return '';
    var W=210, H=92, pB=14, pT=14, mx=Math.max.apply(null,V.map(function(v){ return v==null?0:v; }).concat([0])), mn=Math.min.apply(null,V.map(function(v){ return v==null?0:v; }).concat([0])), sp=(mx-mn)||1, y=function(v){ return pT+(mx-v)/sp*(H-pB-pT); }, y0=y(0), g=W/R.length, bw=Math.min(30,g*0.6), s='';
    s+='<line x1="0" y1="'+y0.toFixed(1)+'" x2="'+W+'" y2="'+y0.toFixed(1)+'" stroke="#C9D1DC" stroke-width="1"/>';
    R.forEach(function(x,i){ var v=V[i], cx=g*i+g/2; s+='<text x="'+cx.toFixed(1)+'" y="'+(H-2)+'" font-size="8.5" fill="#5A6577" text-anchor="middle">'+e(jr(x))+'</text>'; if(v==null) return;
      var yt=y(v), top=v>=0?yt:y0, h=Math.max(0.8,Math.abs(yt-y0)); s+='<rect x="'+(cx-bw/2).toFixed(1)+'" y="'+top.toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+h.toFixed(1)+'" rx="2" fill="'+(v<0?'#D9534F':kl)+'"/>';
      s+='<text x="'+cx.toFixed(1)+'" y="'+(v>=0?yt-3:y0-3).toFixed(1)+'" font-size="8.5" font-weight="700" fill="#14203a" text-anchor="middle">'+e(eurK(v))+'</text>'; });
    return '<div class="nf-g"><div class="nf-gt">'+e(titel)+'</div><svg viewBox="0 0 '+W+' '+H+'" width="100%" role="img" aria-label="'+e(titel)+'">'+s+'</svg></div>'; }
  var CSS='.nf{font-family:Helvetica,Arial,sans-serif;color:#14203a;font-size:12px}.nf h3{font-size:15px;margin:0 0 2px;color:#1F3864}.nf .nf-sub{font-size:11px;color:#5A6577;margin:0 0 8px}'+
    '.nf-gs{display:flex;gap:8px;flex-wrap:wrap}.nf-g{flex:1 1 200px;min-width:0;border:1px solid #E3E8EF;border-radius:10px;padding:6px 8px}.nf-gt{font-size:10px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#5A6577}'+
    '.nf-k{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.nf-k>div{flex:1 1 110px;border:1px solid #E3E8EF;border-radius:10px;padding:6px 8px}.nf-k .l{font-size:9.5px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:#5A6577}.nf-k .v{font-size:15px;font-weight:700;color:#1F3864;margin-top:1px}.nf-k .s{font-size:10px;color:#5A6577}'+
    '.nf-o{border-radius:10px;padding:8px 10px;margin:6px 0;font-size:12px;line-height:1.45}.nf-o.g{background:#EAF7EF;border:1px solid #BFE6CC}.nf-o.m{background:#FFF6E5;border:1px solid #F3D9A6}.nf-o.z{background:#FDECEC;border:1px solid #F2C2C0}.nf-n{font-size:9.5px;color:#6B7689;margin-top:4px;line-height:1.4}'+
    '.nf.compact .nf-g{flex-basis:100%}';
  function html(D, o){ o=o||{}; var R=(D&&Array.isArray(D.reeks))?D.reeks.slice().sort(function(a,b){ return String(a.einde).localeCompare(String(b.einde)); }):[];
    if(!R.length) return ''; var A=analyse(R), L=A.L, fin=D.fin||{}, bmO=R.some(function(x){ return n(x.bm)!=null; });
    var h='<style>'+CSS+'</style><div class="nf'+(o.compact?' compact':'')+'"><h3>📊 Financiële gezondheid'+(fin.naam?' — '+e(fin.naam):'')+'</h3><div class="nf-sub">Jaarrekeningen bij de Nationale Bank van België · boekjaren '+e(jr(R[0]))+(R.length>1?'–'+e(jr(L)):'')+' (laatste afgesloten op '+e(dmy(L.einde))+')</div>';
    h+='<div class="nf-gs">'+(bmO?staaf('Brutomarge', R, 'bm', '#1F3864'):staaf('Omzet', R, 'omzet', '#1F3864'))+staaf('Winst vóór belastingen', R, 'wvb', '#05B050')+staaf('Winst na belastingen', R, 'wnb', '#05803C')+'</div>';
    h+='<div class="nf-k">'+
      '<div><div class="l">Cashflow '+e(jr(L))+'</div><div class="v">'+eurK(A.cf)+'</div><div class="s">winst + afschrijvingen</div></div>'+
      '<div><div class="l">Gem. cashflow</div><div class="v">'+eurK(A.cfGem)+'</div><div class="s">laatste '+Math.min(3,R.length)+' jaar</div></div>'+
      '<div><div class="l">Kas</div><div class="v">'+eurK(A.kas)+'</div><div class="s">liquide middelen + beleggingen</div></div>'+
      '<div><div class="l">Solvabiliteit</div><div class="v">'+pct(A.solv)+'</div><div class="s">eigen vermogen / balans</div></div>'+
      '<div><div class="l">Liquiditeit</div><div class="v">'+(A.liq==null?'—':(Math.round(A.liq*100)/100).toLocaleString('nl-BE'))+'</div><div class="s">vlottende activa / korte schulden</div></div></div>';
    var inv=n(o.inv);
    if(inv>0){ var jaren=(A.cfGem>0)?inv/A.cfGem:null, kl, t;
      if(A.kas!=null && A.kas>=inv && (A.solv==null||A.solv>=0.25)){ kl='g'; t='De investering van '+eurK(inv)+' kan uit eigen middelen: de kas ('+eurK(A.kas)+') dekt ze'+(jaren!=null?', en ze is ± '+dur(jaren)+' cashflow':'')+'.'; }
      else if(jaren!=null && jaren<=1.5){ kl='g'; t='Haalbaar met eigen middelen: de investering van '+eurK(inv)+' is ± '+dur(jaren)+' cashflow'+(A.kas!=null?' ('+pct(inv/Math.max(1,A.kas))+' van de kas)':'')+'.'; }
      else if(jaren!=null && jaren<=4){ kl='m'; t='Deels eigen middelen: ± '+dur(jaren)+' cashflow. Een lening, lease of investeringskrediet ligt voor de hand.'; }
      else { kl='z'; t='Financiering nodig: de eigen middelen zijn beperkt t.o.v. de investering van '+eurK(inv)+(jaren!=null?' (± '+dur(jaren)+' cashflow)':' (geen positieve cashflow)')+'.'; }
      h+='<div class="nf-o '+kl+'"><b>Capaciteit om te investeren</b><br>'+e(t)+'</div>'; }
    if(A.oordeel){ var kk=A.oordeel==='Sterk'?'g':(A.oordeel==='Gemiddeld'?'m':'z');
      h+='<div class="nf-o '+kk+'"><b>Indicatie kredietwaardigheid: '+e(A.oordeel)+'</b><br>'+e(A.uitleg.join(' · '))+'.</div>'; }
    if(n(o.kost)!=null || n(o.marge)!=null){ h+='<div class="nf-n">Voor deze klant: verkoopprijs '+eurK(inv)+(n(o.kost)!=null?' · kostprijs '+eurK(+o.kost):'')+(n(o.marge)!=null?' · marge '+eurK(+o.marge)+(inv>0?' ('+pct(+o.marge/inv)+')':''):'')+'.</div>'; }
    h+='<div class="nf-n">Indicatief, op basis van de publieke jaarrekeningen (geen kredietrating, geen financieel advies). Cashflow = winst na belastingen + afschrijvingen (630); kas = liquide middelen (54/58) + geldbeleggingen (50/53); solvabiliteit = eigen vermogen (10/15) / balanstotaal (10/49); liquiditeit = vlottende activa (29/58) / schulden ≤ 1 jaar (42/48).</div></div>';
    return h; }
  window.NbbFin={ html:html, analyse:analyse, versie:'1.0.0' };
})();
