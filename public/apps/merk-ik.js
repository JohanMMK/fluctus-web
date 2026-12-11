/* merk-ik.js v1.0.0 (2026-12-11, Johan) — LOOK AND FEEL VAN DE PARTNER op losse schermen (Logboek, Lead Generator).
   Zelfde regel als MijnEC en EK: staat in het partnercontract (Contracten › huisstijl) «white-label aan» met een logo, en is de
   aangemelde gebruiker van het domein van dat contract (bv. @ecs-power.be), dan krijgt het scherm het logo, de naam en de kleuren
   van de partner. Anders verandert er niets (Energie-Compas). GET /api/merk/ik (proxy ≥ 15.376.0). */
(function(){
  var API = 'https://lucid-amazement-production.up.railway.app';
  function tok(){ try{ var k = Object.keys(localStorage).filter(function(x){ return /^sb-.*-auth-token$/.test(x); })[0]; if(!k) return null;
    var j = JSON.parse(localStorage.getItem(k)); return j && (j.access_token || (j.currentSession && j.currentSession.access_token)) || null; }catch(e){ return null; } }
  function toepassen(M){
    var root = document.documentElement, st = root.style, cs = getComputedStyle(root);
    ['--navy', '--merk'].forEach(function(v){ if(cs.getPropertyValue(v).trim()) st.setProperty(v, M.kleur); });
    if(cs.getPropertyValue('--ink').trim()) st.setProperty('--ink', M.ink || M.kleur);
    var imgs = document.querySelectorAll('img.ec-logo, img[src$="/apps/ec-logo.png"]');
    Array.prototype.forEach.call(imgs, function(img){ img.src = M.logo; img.alt = M.naam || ''; img.style.objectFit = 'contain'; img.style.maxWidth = '170px';
      var a = img.closest && img.closest('a'); if(a){ a.title = M.naam || ''; if(M.web) a.href = /^https?:/i.test(M.web) ? M.web : ('https://' + M.web); } });
    var tc = document.querySelector('meta[name=theme-color]'); if(tc && M.kleur) tc.setAttribute('content', M.kleur);
    if(M.naam && document.title.indexOf(M.naam) < 0) document.title = document.title + ' · ' + M.naam;
    root.classList.add('merk-ik');
  }
  function laad(n){ var t = tok(); if(!t){ if(n < 20) setTimeout(function(){ laad(n + 1); }, 500); return; }
    fetch(API + '/api/merk/ik', { headers: { Authorization: 'Bearer ' + t } }).then(function(r){ return r.ok ? r.json() : null; })
      .then(function(j){ var M = j && j.merk; window.__MERK_IK = M || null; if(M && M.aan && M.logo) toepassen(M); }).catch(function(){}); }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ laad(0); }); else laad(0);
})();
