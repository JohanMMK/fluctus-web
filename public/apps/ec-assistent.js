/* ec-assistent.js v1.1.0 (2026-12-19, Johan): + ECAssistent.modal(opt) (zelfde vraagvak in een venster, met link naar de kennisbank) en
   ECAssistent.intro({waar}) — melding «Nieuw: de hulplijn» bij de eerste 3 aanmeldingen na de lancering (per gebruiker, geteld op
   last_sign_in_at van de Supabase-sessie in deze browser; «Niet meer tonen» stopt meteen). Enkel aangemelde gebruikers, nooit klanten.
   ec-assistent.js v1.0.0 (2026-12-19, Johan): HULPASSISTENT — vraagvak dat antwoordt uit de kennisbank (server ≥ 15.623.0,
   POST /api/kb/vraag). Gebruik: ECAssistent.box(element, { api, app, klant, headers: async () => ({Authorization:…}), taal,
   onTeam: () => {…} }). Toont het antwoord, de gebruikte fiches (link naar /apps/hulpassistent.html#fiche=<id>) en, als de
   assistent het niet weet, «Stel je vraag aan het team». De assistent leest geen dossiers en verstuurt niets. */
(function () {
  if (window.ECAssistent) return;
  var API0 = 'https://lucid-amazement-production.up.railway.app';
  var T = {
    nl: { titel: '🤖 Snel antwoord van de hulpassistent', ph: 'Typ je vraag, bv. «Hoe laat ik de klant digitaal tekenen?»', phu: 'Typ uw vraag, bv. «Hoe teken ik de offerte?»', stuur: 'Vraag', bezig: 'De assistent zoekt in de kennisbank…', fiches: 'Meer in de kennisbank', team: '🙋 Niet geholpen? Stel je vraag aan het team', teamu: '🙋 Niet geholpen? Stel uw vraag aan het team', fout: 'De assistent kon niet antwoorden', nieuw: 'Nieuwe vraag', uitleg: 'Antwoorden komen uit de kennisbank van Energie-Compas. De assistent bekijkt je dossier niet.', uitlegu: 'Antwoorden komen uit de kennisbank van Energie-Compas. De assistent bekijkt uw dossier niet.' },
    fr: { titel: '🤖 Réponse rapide de l’assistant', ph: 'Tapez votre question', phu: 'Tapez votre question', stuur: 'Demander', bezig: 'L’assistant cherche…', fiches: 'En savoir plus', team: '🙋 Pas aidé ? Posez votre question à l’équipe', teamu: '🙋 Pas aidé ? Posez votre question à l’équipe', fout: 'L’assistant n’a pas pu répondre', nieuw: 'Nouvelle question', uitleg: 'Réponses issues de la base de connaissances d’Energie-Compas.', uitlegu: 'Réponses issues de la base de connaissances d’Energie-Compas.' },
    en: { titel: '🤖 Quick answer from the assistant', ph: 'Type your question', phu: 'Type your question', stuur: 'Ask', bezig: 'The assistant is searching…', fiches: 'More in the knowledge base', team: '🙋 Not helped? Ask the team', teamu: '🙋 Not helped? Ask the team', fout: 'The assistant could not answer', nieuw: 'New question', uitleg: 'Answers come from the Energie-Compas knowledge base.', uitlegu: 'Answers come from the Energie-Compas knowledge base.' }
  };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  // eenvoudige opmaak: **vet**, genummerde/streepjes-lijnen, «pad» in een chip
  function opmaak(t) {
    var r = esc(t).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/«([^»]{1,120})»/g, '<span style="background:#EEF3FA;border-radius:6px;padding:0 5px;overflow-wrap:anywhere">«$1»</span>');
    var L = r.split(/\n/), out = [], lijst = null;
    L.forEach(function (l) {
      var m = l.match(/^\s*(\d+[.)]|[-•])\s+(.*)$/);
      if (m) { var ol = /\d/.test(m[1]); if (!lijst || lijst.ol !== ol) { if (lijst) out.push(lijst.ol ? '</ol>' : '</ul>'); lijst = { ol: ol }; out.push(ol ? '<ol style="margin:4px 0 4px 20px;padding:0">' : '<ul style="margin:4px 0 4px 18px;padding:0">'); } out.push('<li>' + m[2] + '</li>'); }
      else { if (lijst) { out.push(lijst.ol ? '</ol>' : '</ul>'); lijst = null; } if (l.trim()) out.push('<div style="margin:2px 0">' + l + '</div>'); }
    });
    if (lijst) out.push(lijst.ol ? '</ol>' : '</ul>');
    return out.join('');
  }
  function box(el, opt) {
    opt = opt || {}; var api = (opt.api || API0).replace(/\/+$/, ''), taal = (opt.taal || window.EC_LANG || 'nl'); if (!T[taal]) taal = 'nl';
    var t = T[taal], u = !!opt.klant, gesch = [], id = 'eca' + Math.random().toString(36).slice(2, 7), base = opt.kbUrl || '/apps/hulpassistent.html';
    el.innerHTML = '<div id="' + id + '" data-i18n-skip="1" style="background:#F4F8FF;border:1px solid #D6E3F5;border-radius:12px;padding:10px 12px;margin-bottom:10px;font:14px/1.5 -apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#1A1F2B">' +
      '<div style="font-weight:700;color:#1F3864;margin-bottom:6px">' + t.titel + '</div>' +
      '<div class="eca-log" style="display:flex;flex-direction:column;gap:6px"></div>' +
      '<form class="eca-f" style="display:flex;gap:6px;margin-top:6px"><input class="eca-in" type="text" maxlength="1000" autocomplete="off" placeholder="' + esc(u ? t.phu : t.ph) + '" style="flex:1;min-width:0;padding:9px 11px;border:1px solid #C9D6E8;border-radius:9px;font:inherit">' +
      '<button type="submit" class="eca-b" style="border:0;background:#1F3864;color:#fff;font-weight:700;padding:9px 14px;border-radius:9px;cursor:pointer">' + t.stuur + '</button></form>' +
      '<div style="font-size:11.5px;color:#6B7689;margin-top:5px">' + esc(u ? t.uitlegu : t.uitleg) + '</div></div>';
    var root = document.getElementById(id), log = root.querySelector('.eca-log'), inp = root.querySelector('.eca-in'), btn = root.querySelector('.eca-b');
    function bel(html, wie) { var d = document.createElement('div'); d.style.cssText = wie === 'v' ? 'align-self:flex-end;background:#1F3864;color:#fff;border-radius:12px 12px 2px 12px;padding:6px 10px;max-width:85%' : 'align-self:flex-start;background:#fff;border:1px solid #E1E8F2;border-radius:12px 12px 12px 2px;padding:8px 11px;max-width:95%'; d.innerHTML = html; log.appendChild(d); try { d.scrollIntoView({ block: 'nearest' }); } catch (e) {} return d; }
    root.querySelector('.eca-f').addEventListener('submit', async function (ev) {
      ev.preventDefault(); var v = (inp.value || '').trim(); if (v.length < 3) return;
      inp.value = ''; btn.disabled = true; bel(esc(v), 'v'); var w = bel('<span style="color:#6B7689">⏳ ' + t.bezig + '</span>', 'a');
      try {
        var h = {}; try { h = (opt.headers ? await opt.headers() : {}) || {}; } catch (e) { h = {}; } h['Content-Type'] = 'application/json';
        var r = await fetch(api + '/api/kb/vraag', { method: 'POST', headers: h, body: JSON.stringify({ vraag: v, geschiedenis: gesch.slice(-6), app: opt.app || '', klant: u }) });
        var j = await r.json().catch(function () { return {}; }); if (!r.ok || !j.ok) throw new Error(j.error || ('status ' + r.status));
        gesch.push({ rol: 'gebruiker', tekst: v }, { rol: 'assistent', tekst: j.antwoord });
        var html = opmaak(j.antwoord);
        if (j.fiches && j.fiches.length) html += '<div style="margin-top:6px;font-size:12.5px;color:#5A6577">📘 ' + t.fiches + ': ' + j.fiches.map(function (f) { return '<a href="' + base + '#fiche=' + encodeURIComponent(f.id) + '" target="_blank" rel="noopener" style="color:#2a44a8">' + esc(f.titel) + '</a>'; }).join(' · ') + '</div>';
        if (j.escaleren && opt.onTeam) html += '<div style="margin-top:8px"><button type="button" class="eca-team" style="border:1px solid #E8A33D;background:#FFF8EC;color:#8A5A00;font-weight:700;padding:7px 12px;border-radius:9px;cursor:pointer">' + (u ? t.teamu : t.team) + '</button></div>';
        w.innerHTML = html;
        var tb = w.querySelector('.eca-team'); if (tb) tb.onclick = function () { try { opt.onTeam(v); } catch (e) {} };
      } catch (e) { w.innerHTML = '<span style="color:#8a1f1f">' + t.fout + ': ' + esc(e.message) + '</span>' + (opt.onTeam ? ' <button type="button" class="eca-team" style="margin-left:6px;border:1px solid #D6E0EC;background:#fff;border-radius:8px;padding:4px 10px;cursor:pointer">' + (u ? t.teamu : t.team) + '</button>' : ''); var tb2 = w.querySelector('.eca-team'); if (tb2) tb2.onclick = function () { try { opt.onTeam(v); } catch (e2) {} }; }
      btn.disabled = false; inp.focus();
    });
    return { root: root, vraag: function (v) { inp.value = v; root.querySelector('.eca-f').requestSubmit ? root.querySelector('.eca-f').requestSubmit() : btn.click(); } };
  }

  // ── v1.1.0: venster met het vraagvak ──
  function modal(opt) {
    opt = opt || {}; var o = document.getElementById('eca-mod'); if (o) o.remove();
    var taal = (opt.taal || window.EC_LANG || 'nl'), L = { nl: ['Hulp', '📘 Kennisbank', 'Sluiten'], fr: ['Aide', '📘 Base de connaissances', 'Fermer'], en: ['Help', '📘 Knowledge base', 'Close'], de: ['Hilfe', '📘 Wissensdatenbank', 'Schließen'] }[taal] || ['Hulp', '📘 Kennisbank', 'Sluiten'];
    o = document.createElement('div'); o.id = 'eca-mod'; o.setAttribute('data-i18n-skip', '1');
    o.style.cssText = 'position:fixed;inset:0;z-index:2147482000;background:rgba(15,28,48,.45);display:flex;align-items:flex-start;justify-content:center;padding:5vh 12px;overflow:auto';
    o.innerHTML = '<div role="dialog" aria-modal="true" aria-label="' + L[0] + '" style="background:#fff;border-radius:16px;max-width:680px;width:100%;box-shadow:0 18px 50px rgba(0,0,0,.25);padding:14px 16px 16px;font:14.5px/1.5 -apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#1A1F2B">' +
      '<div style="display:flex;align-items:center;gap:10px;margin-bottom:8px"><b style="flex:1;color:#1F3864;font-size:18px">❓ ' + L[0] + (opt.context ? ' <span style="font-weight:400;font-size:13px;color:#6B7689">· ' + esc(opt.context) + '</span>' : '') + '</b>' +
      (opt.klant ? '' : '<a href="' + (opt.kbUrl || '/apps/hulpassistent.html') + (opt.app ? (/\?/.test(opt.kbUrl || '') ? '&' : '?') + 'app=' + encodeURIComponent(opt.app) : '') + '" target="_blank" rel="noopener" style="font-size:13px;color:#2a44a8;text-decoration:none">' + L[1] + '</a>') +
      '<button type="button" class="eca-mx" aria-label="' + L[2] + '" style="border:1px solid #D6E0EC;background:#fff;color:#1F3864;font-weight:700;padding:6px 12px;border-radius:9px;cursor:pointer">✕</button></div><div class="eca-mb"></div></div>';
    document.body.appendChild(o);
    function dicht() { o.remove(); document.removeEventListener('keydown', esc2); }
    function esc2(e) { if (e.key === 'Escape') dicht(); }
    o.addEventListener('click', function (e) { if (e.target === o) dicht(); }); o.querySelector('.eca-mx').onclick = dicht; document.addEventListener('keydown', esc2);
    var team = opt.onTeam ? function (v) { dicht(); opt.onTeam(v); } : null;
    var b = box(o.querySelector('.eca-mb'), Object.assign({}, opt, { onTeam: team }));
    try { o.querySelector('.eca-in').focus(); } catch (e) {}
    if (opt.vraag) b.vraag(opt.vraag);
    return b;
  }
  // ── v1.1.0: intro «Nieuw: de hulplijn» — eerste 3 aanmeldingen ──
  function sessie() {
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (!/^sb-.*-auth-token$/.test(k)) continue;
      var j = JSON.parse(localStorage.getItem(k) || 'null'), u = j && (j.user || (j.currentSession && j.currentSession.user)); if (u && u.id) return { id: u.id, login: u.last_sign_in_at || '' }; } } catch (e) {}
    return null;
  }
  function intro(opt) {
    opt = opt || {}; var s = sessie(); if (!s || document.getElementById('eca-intro')) return false;
    var KEY = 'eca_intro_v1_' + s.id, st = { n: 0, logins: [], uit: false };
    try { st = Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
    if (st.uit || st.n >= 3) return false;
    if (st.logins.indexOf(s.login) >= 0 && !opt.forceer) return false;   // deze aanmelding al getoond
    st.n += 1; st.logins.push(s.login); st.logins = st.logins.slice(-5);
    function bewaar() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
    bewaar();
    var rest = 3 - st.n, kb = opt.kbUrl || '/apps/hulpassistent.html';
    var o = document.createElement('div'); o.id = 'eca-intro'; o.setAttribute('data-i18n-skip', '1');
    o.style.cssText = 'position:fixed;inset:0;z-index:2147482500;background:rgba(15,28,48,.55);display:flex;align-items:center;justify-content:center;padding:16px';
    var li = function (ico, t, s2) { return '<div style="display:flex;gap:10px;align-items:flex-start;margin:8px 0"><span style="font-size:20px;line-height:1.2">' + ico + '</span><div><b style="color:#1F3864">' + t + '</b><div style="color:#5A6577;font-size:13.5px">' + s2 + '</div></div></div>'; };
    o.innerHTML = '<div role="dialog" aria-modal="true" aria-label="Nieuw: de hulplijn" style="background:#fff;border-radius:18px;max-width:560px;width:100%;max-height:92vh;overflow:auto;box-shadow:0 24px 60px rgba(0,0,0,.3);font:15px/1.55 -apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#1A1F2B">' +
      '<div style="background:linear-gradient(135deg,#1F3864,#2E5B8F);color:#fff;padding:18px 20px;border-radius:18px 18px 0 0"><div style="font-size:13px;opacity:.85;letter-spacing:.04em;text-transform:uppercase">Nieuw</div><div style="font-size:22px;font-weight:800;margin-top:2px">💡 De hulplijn is er</div>' +
      '<div style="margin-top:6px;opacity:.95">Je krijgt meteen antwoord op je vragen over Energie-Bezoek, Energie-Compas, de offerte, tekenen en de catalogus.</div></div>' +
      '<div style="padding:14px 20px 6px"><div style="font-weight:700;color:#1F3864;margin-bottom:2px">Waar vind je ze?</div>' +
      li('❓', '«❓ Hulp» in Energie-Compas', 'In de tabbalk van elk dossier, en bovenaan in «💬 Hulpvraag».') +
      li('📱', '❓ rechtsboven in Energie-Bezoek', 'Ook op je gsm, tijdens het bezoek.') +
      li('💡', 'Tegel «Kennisbank» in Mijn portal', 'Alle stappen van bezoek tot getekende offerte, met schermbeelden.') +
      '<div style="font-weight:700;color:#1F3864;margin:12px 0 2px">Hoe gebruik je ze?</div>' +
      '<div style="color:#3A4350">Typ je vraag in gewone woorden, bv. <i>«Hoe laat ik de klant digitaal tekenen?»</i> of <i>«Hoe geef ik korting op de offerte?»</i>. Je krijgt de stappen en het pad in de app. Weet de assistent het niet, dan stel je je vraag met één klik aan het team.</div></div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding:14px 20px 18px"><button type="button" class="eca-i-try" style="border:0;background:#05B050;color:#fff;font-weight:800;padding:11px 16px;border-radius:10px;cursor:pointer">🤖 Probeer het nu</button>' +
      '<button type="button" class="eca-i-ok" style="border:1px solid #D6E0EC;background:#fff;color:#1F3864;font-weight:700;padding:11px 16px;border-radius:10px;cursor:pointer">Begrepen</button>' +
      '<span style="margin-left:auto;font-size:12px;color:#8A93A3">' + (rest > 0 ? 'Je ziet dit nog ' + rest + '× bij het aanmelden · ' : '') + '<a href="#" class="eca-i-uit" style="color:#8A93A3">niet meer tonen</a></span></div></div>';
    document.body.appendChild(o);
    function dicht() { o.remove(); }
    o.querySelector('.eca-i-ok').onclick = dicht;
    o.querySelector('.eca-i-uit').onclick = function (e) { e.preventDefault(); st.uit = true; bewaar(); dicht(); };
    o.querySelector('.eca-i-try').onclick = function () { dicht(); if (opt.probeer) { try { opt.probeer(); return; } catch (e) {} } window.open(kb, '_blank', 'noopener'); };
    o.addEventListener('click', function (e) { if (e.target === o) dicht(); });
    return true;
  }
  window.ECAssistent = { box: box, modal: modal, intro: intro, versie: '1.1.0' };
})();
