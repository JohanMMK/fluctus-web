/* ============================================================================================================
   stromen-viz.js v1.7.0 (29-12-2026, Johan) — v1.7.0: kruis zoals in de offerte (zon boven, batterij links, gebouw/verbruik rechts, net onder). v1.6.0: SV.legende (kruis + donuts, zelfde kleuren). v1.5.0: v1.5.0: dynamisch = echte voorbeelddag per maand (zonnige werkdag met laden; server ≥ 15.591.0). v1.4.0: v1.4.0: kruis symmetrisch; laadpalen links onder het gebouw (symmetrisch rond de linkerarm). v1.3.0: v1.3.0: widget presentatie-indeling (knoppenEl/voetEl/maxH; klok en maand onder het beeld). v1.2.0: v1.2.0: vector-iconen i.p.v. letters (PDF), labels op 30 % vanaf de bron. v1.1.0: v1.1.0: o.vul (svg vult het vak: A4) en o.geenEmoji (PDF). ENERGIESTROMEN: kruis/ster + twee donuts. Gedeeld door het Energie-Bezoek (Conclusie,
   dynamisch met het legplan), het energierapport (bijlage 1, jaar) en het A4 (jaar). Data = server _ekStromen (≥ 15.589.0):
     { jaar:{pv_geb,pv_ev,pv_bat,pv_net,net_bat,bat_geb,bat_ev,bat_net,net_geb,net_ev,bat_last_zon,bat_last_net,bat_net_zon,bat_net_net,pv_afgeregeld} (kWh),
       maand:[12×{…}] (kWh, jan..dec), dag:{ sleutels:[10 eerste], maand:[12][10][96] } (gemiddeld kW per kwartier, lokale klok), ev:bool }
   Polen: Zon · Gebouw · Laadpalen (enkel als ev) · Batterij · Net. Herkomst van de batterij = mengvat (boekhoudafspraak).
   SV.waarden(S, modus, m, q) · SV.sterSvg(V, o) · SV.donutSvg(V, 'productie'|'verbruik', o) · SV.widget(el, S, o)
   ============================================================================================================ */
(function () {
  'use strict';
  var KL = { zon: '#F2B33D', bat: '#1E6FE8', batL: '#8EC1F7', net: '#F4B08A', inj: '#A3A9B6', netbat: '#8B7FD1', batnet: '#5F7396', afg: '#D5DAE2' };
  var T = {
    nl: { zon: 'Zonnepanelen', geb: 'Gebouw', ev: 'Laadpalen', bat: 'Batterij', net: 'Net', kruis: 'Stromen', prod: '% van de productie', verbr: '% van het verbruik',
      dyn: 'Dynamisch (per kwartier)', mnd: 'Per maand', jr: 'Jaar', autoc: 'zelf verbruikt', autar: 'zelf voorzien', afg: 'Afgeregeld (injectie kost geld)',
      s_pvgeb: 'Zon → gebouw', s_pvev: 'Zon → laadpalen', s_pvbat: 'Zon → batterij', s_pvnet: 'Zon → net', s_batz: 'Batterij (zonnestroom)', s_batn: 'Batterij (netstroom)',
      s_net: 'Net', s_netgeb: 'Net → gebouw', s_netev: 'Net → laadpalen', nu: 'nu', vbd: 'voorbeelddag', WD: ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'], jaar: 'per jaar', maand: 'deze maand', mengvat: 'Herkomst batterijstroom: verdeeld naar verhouding van wat erin ging (zon of net).',
      M: ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'] },
    fr: { zon: 'Panneaux solaires', geb: 'Bâtiment', ev: 'Bornes', bat: 'Batterie', net: 'Réseau', kruis: 'Flux', prod: '% de la production', verbr: '% de la consommation',
      dyn: 'Dynamique (par quart d’heure)', mnd: 'Par mois', jr: 'Année', autoc: 'autoconsommé', autar: 'autosuffisant', afg: 'Écrêté (l’injection coûte)',
      s_pvgeb: 'Soleil → bâtiment', s_pvev: 'Soleil → bornes', s_pvbat: 'Soleil → batterie', s_pvnet: 'Soleil → réseau', s_batz: 'Batterie (solaire)', s_batn: 'Batterie (réseau)',
      s_net: 'Réseau', s_netgeb: 'Réseau → bâtiment', s_netev: 'Réseau → bornes', nu: 'maintenant', vbd: 'journée type', WD: ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'], jaar: 'par an', maand: 'ce mois', mengvat: 'Origine de l’électricité de la batterie : au prorata de ce qui y est entré (soleil ou réseau).',
      M: ['jan', 'fév', 'mar', 'avr', 'mai', 'jun', 'jul', 'aoû', 'sep', 'oct', 'nov', 'déc'] },
    en: { zon: 'Solar panels', geb: 'Building', ev: 'Chargers', bat: 'Battery', net: 'Grid', kruis: 'Flows', prod: '% of production', verbr: '% of consumption',
      dyn: 'Dynamic (per quarter hour)', mnd: 'Per month', jr: 'Year', autoc: 'self-consumed', autar: 'self-sufficient', afg: 'Curtailed (export costs money)',
      s_pvgeb: 'Solar → building', s_pvev: 'Solar → chargers', s_pvbat: 'Solar → battery', s_pvnet: 'Solar → grid', s_batz: 'Battery (solar)', s_batn: 'Battery (grid)',
      s_net: 'Grid', s_netgeb: 'Grid → building', s_netev: 'Grid → chargers', nu: 'now', vbd: 'sample day', WD: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], jaar: 'per year', maand: 'this month', mengvat: 'Origin of battery power: pro rata of what went in (solar or grid).',
      M: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] } };
  function tt(o) { return T[(o && o.lang) || 'nl'] || T.nl; }
  function nf(v, d) { return (+v || 0).toLocaleString('nl-BE', { maximumFractionDigits: d || 0, minimumFractionDigits: d || 0 }); }
  function hoev(v, eenh) { v = +v || 0; if (eenh === 'kW') return nf(v, v < 10 ? 1 : 0) + ' kW'; if (v >= 1000) return nf(v / 1000, v >= 100000 ? 0 : 1) + ' MWh'; return nf(v) + ' kWh'; }
  // ── waarden voor een selectie: jaar / maand m / kwartier q van een gemiddelde dag in maand m
  // v1.5.0 (Johan 16-12): per kwartier een ECHTE VOORBEELDDAG (server ≥ 15.591.0: dag.voorbeeld) — het gemiddelde smeert korte laadbeurten uit
  function dagReeks(S, m) { var D = S.dag || {}; return (D.voorbeeld && D.voorbeeld[m]) ? D.voorbeeld[m] : (D.maand && D.maand[m]) || []; }
  function waarden(S, modus, m, q) {
    var o = {}, K = ['pv_geb', 'pv_ev', 'pv_bat', 'pv_net', 'net_bat', 'bat_geb', 'bat_ev', 'bat_net', 'net_geb', 'net_ev'], src, eenh = 'kWh';
    if (modus === 'kwartier' && S.dag && S.dag.maand && S.dag.maand[m]) { var A = dagReeks(S, m), ks = S.dag.sleutels || K; ks.forEach(function (k, i) { o[k] = +((A[i] || [])[q]) || 0; }); eenh = 'kW';
      var mm = S.maand[m] || {}, bz = (+mm.bat_last_zon || 0), bn = (+mm.bat_last_net || 0), fz = (bz + bn) > 0 ? bz / (bz + bn) : 1, nz = (+mm.bat_net_zon || 0), nn = (+mm.bat_net_net || 0), fzn = (nz + nn) > 0 ? nz / (nz + nn) : 1;
      var bl = o.bat_geb + o.bat_ev; o.bat_last_zon = bl * fz; o.bat_last_net = bl * (1 - fz); o.bat_net_zon = o.bat_net * fzn; o.bat_net_net = o.bat_net * (1 - fzn); o.pv_afgeregeld = 0; }
    else { src = modus === 'maand' ? (S.maand && S.maand[m]) || {} : (S.jaar || {}); K.concat(['bat_last_zon', 'bat_last_net', 'bat_net_zon', 'bat_net_net']).forEach(function (k) { o[k] = +src[k] || 0; });
      o.pv_afgeregeld = modus === 'jaar' ? (+((S.jaar || {}).pv_afgeregeld) || 0) : 0; }
    o._eenh = eenh; o._ev = !!S.ev; return o;
  }
  // v1.2.0: eenvoudige vector-iconen (wit) voor PDF/A4 — geen emoji, geen beginletters (Batterij/Bâtiment)
  function vIco(k, x, y) {
    var g = '<g transform="translate(' + x + ',' + y + ')" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">';
    if (k === 'zon') { g += '<circle r="6" fill="#fff"/>'; for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4; g += '<line x1="' + (9 * Math.cos(a)).toFixed(1) + '" y1="' + (9 * Math.sin(a)).toFixed(1) + '" x2="' + (13 * Math.cos(a)).toFixed(1) + '" y2="' + (13 * Math.sin(a)).toFixed(1) + '"/>'; } }
    else if (k === 'geb') g += '<path d="M-10,12 V-6 L0,-12 L10,-6 V12 Z"/><path d="M-4,12 V5 H4 V12"/><line x1="-5" y1="-3" x2="-2" y2="-3"/><line x1="2" y1="-3" x2="5" y2="-3"/>';
    else if (k === 'bat') g += '<rect x="-7" y="-10" width="14" height="22" rx="2"/><line x1="-3" y1="-13" x2="3" y2="-13"/><path d="M1,-5 L-3,2 H3 L-1,8" stroke-width="1.8"/>';
    else if (k === 'net') g += '<path d="M-8,13 L0,-12 L8,13 M-5,4 H5 M-7,-5 H7 M-3,-5 L5,13 M3,-5 L-5,13"/>';
    else g += '<rect x="-8" y="-11" width="12" height="23" rx="2"/><path d="M4,-4 H8 V6 a3,3 0 0 1 -6,0"/><line x1="-5" y1="-6" x2="1" y2="-6"/>';
    return g + '</g>';
  }
  // ── ster / kruis: banden van pool naar pool, breedte ∝ waarde
  function sterSvg(V, o) {
    o = o || {}; var L = tt(o), W = o.w || 560, H = o.h || 420, ev = V._ev, eenh = V._eenh || 'kWh', id = 'sv' + Math.random().toString(36).slice(2, 7);
    var cx = W / 2, cy = H / 2, dy = Math.round(Math.min(90, H * 0.19)), P = { zon: [cx, 50], net: [cx, H - 50], bat: [70, cy], geb: [W - 70, ev ? cy - dy : cy], ev: [W - 70, cy + dy] };   // v1.7.0 (Johan 29-12): zelfde plaats als de energiestromen in de offerte — batterij links, gebouw (verbruik) rechts, laadpalen onder het gebouw · v1.4.0: zuiver kruis; met laadpalen links gebouw en laadpalen onder elkaar, symmetrisch rond de (onzichtbare) linkerarm
    if (!ev) delete P.ev;
    var F = [['zon', 'geb', V.pv_geb, KL.zon], ['zon', 'ev', V.pv_ev, KL.zon], ['zon', 'bat', V.pv_bat, KL.bat], ['zon', 'net', V.pv_net, KL.inj], ['net', 'bat', V.net_bat, KL.netbat],
      ['bat', 'geb', V.bat_geb, KL.batL], ['bat', 'ev', V.bat_ev, KL.batL], ['bat', 'net', V.bat_net, KL.batnet], ['net', 'geb', V.net_geb, KL.net], ['net', 'ev', V.net_ev, KL.net]]
      .filter(function (f) { return P[f[0]] && P[f[1]]; });
    var mx = o.max || Math.max.apply(null, F.map(function (f) { return +f[2] || 0; }).concat([1e-9])), BW = o.bandMax || 34;
    var tot = { zon: 0, verbr: 0 }; F.forEach(function (f) { if (f[0] === 'zon') tot.zon += +f[2] || 0; if (f[1] === 'geb' || f[1] === 'ev') tot.verbr += +f[2] || 0; });
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" ' + (o.vul ? 'width="100%" height="100%" preserveAspectRatio="xMidYMid meet" style="display:block;font-family:Helvetica,Arial,sans-serif"' : 'width="100%" style="max-width:' + W + 'px;' + (o.maxH ? 'max-height:' + o.maxH + ';margin:0 auto;' : '') + 'display:block;font-family:system-ui,Arial"') + ' role="img" aria-label="' + L.kruis + '">';
    s += '<defs><marker id="' + id + 'p" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#1F3864" opacity=".55"/></marker></defs>';
    // banden: kwadratische curve via een punt naast het midden (elke band eigen offset zodat ze niet samenvallen)
    F.forEach(function (f, i) { var v = +f[2] || 0; if (!(v > mx * 0.004)) return; var a = P[f[0]], b = P[f[1]], w = Math.max(1.5, BW * Math.sqrt(v / mx));
      var off = (i - F.length / 2) * 6, mxp = cx + off, myp = cy + off * 0.6, d = 'M' + a[0] + ',' + a[1] + ' Q' + mxp + ',' + myp + ' ' + b[0] + ',' + b[1];
      s += '<path d="' + d + '" fill="none" stroke="' + f[3] + '" stroke-width="' + w.toFixed(1) + '" stroke-opacity=".82" stroke-linecap="round"/>';
      s += '<path d="' + d + '" fill="none" stroke="transparent" stroke-width="1" marker-end="url(#' + id + 'p)"/>';
      var tq = 0.3, tx = (1 - tq) * (1 - tq) * a[0] + 2 * tq * (1 - tq) * mxp + tq * tq * b[0], ty = (1 - tq) * (1 - tq) * a[1] + 2 * tq * (1 - tq) * myp + tq * tq * b[1], /* v1.2.0: label op 30 % vanaf de bron */ pct = (f[0] === 'zon' && tot.zon > 0) ? ' · ' + Math.round(v / tot.zon * 100) + '%' : '';
      var an = b[0] < a[0] - 5 ? 'end' : b[0] > a[0] + 5 ? 'start' : 'middle', tx2 = tx + (an === 'end' ? -5 : an === 'start' ? 5 : 0);   /* v1.4.0: label naast de band, naar de kant van de bestemming */
      if (v > mx * 0.06) s += '<text x="' + tx2.toFixed(0) + '" y="' + (ty + 3).toFixed(0) + '" font-size="10.5" text-anchor="' + an + '" fill="#14203a" stroke="#fff" stroke-width="3" paint-order="stroke">' + hoev(v, eenh) + pct + '</text>'; });
    var ico = { zon: '☀', geb: '🏢', ev: '🔌', bat: '🔋', net: '⚡' };
    Object.keys(P).forEach(function (k) { var p = P[k], kl = k === 'zon' ? KL.zon : k === 'bat' ? KL.bat : k === 'net' ? '#7A8496' : k === 'ev' ? '#0E8C8C' : '#1F3864';
      s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="25" fill="' + kl + '"/>' + (o.geenEmoji ? vIco(k, p[0], p[1]) : '<text x="' + p[0] + '" y="' + (p[1] + 7) + '" font-size="20" text-anchor="middle">' + ico[k] + '</text>');   // v1.1.0: PDF/A4 zonder emoji
      var ly = (k === 'zon') ? p[1] - 32 : p[1] + 42, lx = p[0]; s += '<text x="' + lx + '" y="' + ly + '" font-size="12" font-weight="700" text-anchor="middle" fill="#1F3864">' + L[k] + '</text>'; });
    return s + '</svg>';
  }
  // ── donuts: productie (waar gaat de zonnestroom naartoe) · verbruik (waar komt het verbruik vandaan)
  function segs(V, soort, L) {
    if (soort === 'productie') return [[L.s_pvgeb, V.pv_geb, KL.zon], [L.s_pvev, V.pv_ev, '#F7D27E'], [L.s_pvbat, V.pv_bat, KL.bat], [L.s_pvnet, V.pv_net, KL.inj], [L.afg, V.pv_afgeregeld, KL.afg]];
    var bl = (V.bat_geb || 0) + (V.bat_ev || 0), fz = bl > 0 ? (V.bat_last_zon || 0) / Math.max(1e-9, (V.bat_last_zon || 0) + (V.bat_last_net || 0)) : 1;
    return [[L.s_pvgeb, V.pv_geb, KL.zon], [L.s_pvev, V.pv_ev, '#F7D27E'], [L.s_batz, bl * fz, KL.batL], [L.s_batn, bl * (1 - fz), KL.netbat], [L.s_netgeb, V.net_geb, KL.net], [L.s_netev, V.net_ev, '#F9CDB3']];
  }
  function donutSvg(V, soort, o) {
    o = o || {}; var L = tt(o), sg = segs(V, soort, L).filter(function (x) { return (+x[1] || 0) > 0; }), tot = sg.reduce(function (a, x) { return a + (+x[1] || 0); }, 0) || 1;
    var eigen = soort === 'productie' ? ((V.pv_geb || 0) + (V.pv_ev || 0) + (V.pv_bat || 0)) : ((V.pv_geb || 0) + (V.pv_ev || 0) + (V.bat_last_zon != null ? (((V.bat_geb || 0) + (V.bat_ev || 0)) * ((V.bat_last_zon || 0) / Math.max(1e-9, (V.bat_last_zon || 0) + (V.bat_last_net || 0)))) : 0));
    var pct = Math.round(eigen / tot * 100), R = 70, r = 44, C = 90, a0 = -Math.PI / 2, s = '<svg viewBox="0 0 180 180" ' + (o.vul ? 'width="100%" height="100%" preserveAspectRatio="xMidYMid meet"' : 'width="' + (o.w || 180) + '"') + ' style="display:block;font-family:Helvetica,Arial,sans-serif">';
    sg.forEach(function (x) { var f = (+x[1] || 0) / tot, a1 = a0 + f * 2 * Math.PI, gr = f > 0.5 ? 1 : 0;
      if (f > 0.9999) { s += '<circle cx="' + C + '" cy="' + C + '" r="' + ((R + r) / 2) + '" fill="none" stroke="' + x[2] + '" stroke-width="' + (R - r) + '"/>'; a0 = a1; return; }
      var p = function (a, rr) { return (C + rr * Math.cos(a)).toFixed(2) + ',' + (C + rr * Math.sin(a)).toFixed(2); };
      s += '<path d="M' + p(a0, R) + ' A' + R + ',' + R + ' 0 ' + gr + ' 1 ' + p(a1, R) + ' L' + p(a1, r) + ' A' + r + ',' + r + ' 0 ' + gr + ' 0 ' + p(a0, r) + ' Z" fill="' + x[2] + '" stroke="#fff" stroke-width="1.2"/>';
      if (f > 0.07) { var am = (a0 + a1) / 2; s += '<text x="' + (C + (R + r) / 2 * Math.cos(am)).toFixed(1) + '" y="' + (C + (R + r) / 2 * Math.sin(am) + 4).toFixed(1) + '" font-size="11" font-weight="700" text-anchor="middle" fill="#14203a">' + Math.round(f * 100) + '%</text>'; }
      a0 = a1; });
    s += '<text x="' + C + '" y="' + (C + 2) + '" font-size="22" font-weight="800" text-anchor="middle" fill="#1F3864">' + pct + '%</text><text x="' + C + '" y="' + (C + 18) + '" font-size="10" text-anchor="middle" fill="#5A6577">' + (soort === 'productie' ? L.autoc : L.autar) + '</text></svg>';
    if (o.legende === false) return s;
    var lg = '<div style="font-size:12px;line-height:1.5;margin-top:4px">' + sg.map(function (x) { return '<div style="display:flex;gap:6px;align-items:center"><span style="width:10px;height:10px;border-radius:2px;background:' + x[2] + ';flex:none"></span><span style="flex:1">' + x[0] + '</span><b>' + Math.round((+x[1] || 0) / tot * 100) + '%</b><span style="color:#5A6577;min-width:62px;text-align:right">' + hoev(x[1], V._eenh) + '</span></div>'; }).join('') + '</div>';
    return '<div style="display:inline-block;vertical-align:top;width:' + (o.breed || 230) + 'px"><div style="font-weight:700;font-size:13px;color:#1F3864;margin-bottom:2px">' + (soort === 'productie' ? L.prod : L.verbr) + '</div>' + s + lg + '</div>';
  }
  // ── widget (Energie-Bezoek): keuze weergave + modus; klok extern (legplan-speler) of eigen
  function widget(el, S, o) {
    o = o || {}; var L = tt(o), st = { v: o.weergave || 'kruis', mo: o.modus || 'kwartier', m: o.maand != null ? o.maand : new Date().getMonth(), q: 48, t: null, spel: false };
    // v1.3.0 (Johan 16-12): presentatie — knoppen compact bovenaan (o.knoppenEl: elders, bv. boven het legplan), dan het beeld,
    //   dan pas klok en maand (onder het beeld); de uitleg in o.voetEl. o.maxH begrenst de hoogte van het beeld (alles op één scherm).
    var KE = o.knoppenEl || el, VE = o.voetEl || null;
    var knop = function (grp, k, lbl) { return '<button type="button" data-' + grp + '="' + k + '" style="border:1px solid #C9D6EC;background:#fff;border-radius:999px;padding:5px 10px;font-size:12.5px;cursor:pointer;margin:0 4px 4px 0;white-space:nowrap">' + lbl + '</button>'; };
    var knoppen = '<div class="sv-kn" style="display:flex;flex-wrap:wrap;align-items:center;gap:0 10px;margin-bottom:4px"><div class="sv-k">' + knop('v', 'kruis', '✚ ' + L.kruis) + knop('v', 'productie', '◔ ' + L.prod) + knop('v', 'verbruik', '◕ ' + L.verbr) + '</div>' +
      '<div class="sv-m">' + knop('mo', 'kwartier', L.dyn) + knop('mo', 'maand', L.mnd) + knop('mo', 'jaar', L.jr) + '</div></div>';
    var noot = '<div style="font-size:11.5px;color:#5A6577;margin-top:6px">' + L.mengvat + '</div>';
    if (KE !== el) KE.innerHTML = knoppen; if (VE) VE.innerHTML = noot;
    el.innerHTML = (KE === el ? knoppen : '') +
      '<div class="sv-titel" style="font-size:12.5px;color:#5A6577;margin:2px 0"></div><div class="sv-out"></div>' +
      '<div class="sv-klok" style="display:' + (o.klokExtern ? 'none' : 'flex') + ';gap:8px;align-items:center;margin:6px 0 4px"><canvas class="sv-zon"></canvas><button type="button" class="sv-spel" style="font-size:16px;border-radius:10px;padding:5px 12px;border:1px solid #C9D6EC;background:#fff">▶</button><input type="range" class="sv-uur" min="0" max="95" value="48" style="flex:1;accent-color:#F2A900"><b class="sv-t" style="min-width:48px;text-align:right">12:00</b></div>' +
      '<div class="sv-mnd" style="display:flex;justify-content:space-between;font-size:12.5px;color:#5b6b85;margin:2px 0 4px">' + L.M.map(function (x, i) { return '<span data-m="' + i + '" style="cursor:pointer;padding:2px 3px">' + x + '</span>'; }).join('') + '</div>' +
      (VE ? '' : noot);
    var $ = function (c) { return el.querySelector('.' + c); }, KQ = function (sel) { return KE.querySelectorAll(sel); };
    function klok(q) { var h = Math.floor(q / 4), mi = (q % 4) * 15; return h + ':' + ('0' + mi).slice(-2); }
    // vaste schaal per maand (kwartier) of per selectie → de banden ademen mee met de dag
    function vbDag(m) { var d = S.dag && S.dag.voorbeeld && S.dag.voorbeeld_datum && S.dag.voorbeeld_datum[m]; if (!d) return ''; var x = new Date(d + 'T12:00:00Z'); return L.WD[x.getUTCDay()] + ' ' + x.getUTCDate() + ' ' + L.M[x.getUTCMonth()]; }
    function maxMaand(m) { var A = dagReeks(S, m), mx = 0; A.forEach(function (r) { r.forEach(function (v) { if (+v > mx) mx = +v; }); }); return mx || 1; }
    function teken() {
      if (!document.body.contains(el)) { stop(); return; }
      var V = waarden(S, st.mo, st.m, st.q), out = $('sv-out');
      Array.prototype.forEach.call(KQ('[data-v]'), function (b) { var a = b.getAttribute('data-v') === st.v; b.style.background = a ? '#1F3864' : '#fff'; b.style.color = a ? '#fff' : '#1F3864'; });
      Array.prototype.forEach.call(KQ('[data-mo]'), function (b) { var a = b.getAttribute('data-mo') === st.mo; b.style.background = a ? '#F2A900' : '#fff'; b.style.color = a ? '#1F3864' : '#1F3864'; b.style.fontWeight = a ? '700' : '400'; });
      Array.prototype.forEach.call(el.querySelectorAll('.sv-mnd span'), function (s) { var a = +s.getAttribute('data-m') === st.m; s.style.fontWeight = a ? '800' : '400'; s.style.color = a ? '#1F3864' : '#5b6b85'; });
      $('sv-mnd').style.display = (st.mo === 'jaar' || o.klokExtern) ? 'none' : 'flex';   // v1.3.0: met het legplan kiest het legplan de maand if (!o.klokExtern) $('sv-klok').style.display = st.mo === 'kwartier' ? 'flex' : 'none';
      $('sv-titel').textContent = st.mo === 'kwartier' ? (vbDag(st.m) || L.M[st.m]) + ' · ' + klok(st.q) + ' (' + (vbDag(st.m) ? L.vbd : L.nu) + ', kW)' : st.mo === 'maand' ? L.M[st.m] + ' (' + L.maand + ')' : L.jr + ' (' + L.jaar + ')';
      if (st.v === 'kruis') out.innerHTML = sterSvg(V, { lang: o.lang, max: st.mo === 'kwartier' ? maxMaand(st.m) : null, maxH: o.maxH });
      else out.innerHTML = '<div style="display:flex;justify-content:center">' + donutSvg(V, st.v, { lang: o.lang, w: o.maxH ? 170 : 200, breed: 300 }) + '</div>';
      if (!o.klokExtern && st.mo === 'kwartier' && window.LZ && window.LZ.zon) { try { var Z = window.LZ.zon(o.lat || 50.85, o.lon || 4.4, st.m), qq = (st.q - 4 * window.LZ.zomeruur(st.m) + 96) % 96; window.LZ.tekenZon($('sv-zon'), Z.sa[qq], Z.az[qq], { w: 90, h: 58 }); } catch (e) {} }
      $('sv-t').textContent = klok(st.q); $('sv-uur').value = st.q;
    }
    function stop() { st.spel = false; clearInterval(st.t); st.t = null; var b = $('sv-spel'); if (b) b.textContent = '▶'; }
    function speel() { st.spel = true; $('sv-spel').textContent = '⏸'; clearInterval(st.t); st.t = setInterval(function () { st.q = st.q >= 88 ? 16 : st.q + 1; teken(); }, 180); }
    Array.prototype.forEach.call(KQ('[data-v]'), function (b) { b.onclick = function () { st.v = b.getAttribute('data-v'); teken(); }; });
    Array.prototype.forEach.call(KQ('[data-mo]'), function (b) { b.onclick = function () { st.mo = b.getAttribute('data-mo'); if (st.mo !== 'kwartier') stop(); else if (!o.klokExtern && !st.spel) speel(); teken(); }; });
    Array.prototype.forEach.call(el.querySelectorAll('.sv-mnd span'), function (s) { s.onclick = function () { st.m = +s.getAttribute('data-m'); if (o.opMaand) o.opMaand(st.m); teken(); }; });
    $('sv-uur').oninput = function () { st.q = +this.value; stop(); teken(); };
    $('sv-spel').onclick = function () { if (st.spel) stop(); else speel(); };
    teken(); if (!o.klokExtern && st.mo === 'kwartier') speel();
    return { zet: function (m, q) { st.m = m; st.q = q; teken(); }, stop: stop, teken: teken, staat: st };
  }
  // v1.6.0 (Johan 17-12): LEGENDE voor kruis + donuts samen (zelfde kleuren), enkel de stromen die er zijn
  var LG = { nl: { pvgeb: 'Zon → gebouw', pvev: 'Zon → laadpalen', pvbat: 'Zon → batterij', pvnet: 'Zon → net', afg: 'Afgeregeld', batz: 'Batterij → verbruik (zonnestroom)', batn: 'Net → batterij · batterijstroom van het net', batnet: 'Batterij → net', netgeb: 'Net → gebouw', netev: 'Net → laadpalen' },
    fr: { pvgeb: 'Soleil → bâtiment', pvev: 'Soleil → bornes', pvbat: 'Soleil → batterie', pvnet: 'Soleil → réseau', afg: 'Écrêté', batz: 'Batterie → consommation (solaire)', batn: 'Réseau → batterie · électricité réseau de la batterie', batnet: 'Batterie → réseau', netgeb: 'Réseau → bâtiment', netev: 'Réseau → bornes' },
    en: { pvgeb: 'Solar → building', pvev: 'Solar → chargers', pvbat: 'Solar → battery', pvnet: 'Solar → grid', afg: 'Curtailed', batz: 'Battery → consumption (solar)', batn: 'Grid → battery · grid power from the battery', batnet: 'Battery → grid', netgeb: 'Grid → building', netev: 'Grid → chargers' } };
  function legende(V, o) {
    o = o || {}; var L = LG[o.lang] || LG.nl, bl = (+V.bat_geb || 0) + (+V.bat_ev || 0);
    var I = [['pvgeb', V.pv_geb, KL.zon], ['pvev', V.pv_ev, '#F7D27E'], ['pvbat', V.pv_bat, KL.bat], ['pvnet', V.pv_net, KL.inj], ['afg', V.pv_afgeregeld, KL.afg],
      ['batz', V.bat_last_zon != null ? V.bat_last_zon : bl, KL.batL], ['batn', (+V.net_bat || 0) + (+V.bat_last_net || 0), KL.netbat], ['batnet', V.bat_net, KL.batnet], ['netgeb', V.net_geb, KL.net], ['netev', V.net_ev, '#F9CDB3']];
    var fs = o.fs || 11;
    return I.filter(function (x) { return (+x[1] || 0) > 0.5; }).map(function (x) { return '<span style="display:inline-flex;align-items:center;gap:4px;margin:1px 9px 1px 0;font-size:' + fs + 'px;color:#334155;white-space:nowrap"><i style="display:inline-block;width:' + Math.round(fs * 1.4) + 'px;height:' + Math.round(fs * 0.55) + 'px;border-radius:3px;background:' + x[2] + '"></i>' + L[x[0]] + '</span>'; }).join('');
  }
  window.SV = { versie: '1.7.0', waarden: waarden, sterSvg: sterSvg, donutSvg: donutSvg, widget: widget, legende: legende, KL: KL };
})();
