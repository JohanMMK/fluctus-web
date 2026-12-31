/* ============================================================================================================
   legplan-zon.js v1.3.0 (31-12-2026, Johan) — v1.3.0: LZ.beeld (offerte, rapport) tekent een fijne witte rand rond elk paneel (raster), de speler blijft zoals hij was.
   v1.2.0 (16-12-2026, Johan) — v1.2.0: o.tussen (energiestromen direct onder het legplan, vóór klok en maand) + o.maxH. v1.1.0: speler meldt het tijdstip (o.opTijd(maand, klokKwartier)) → energiestromen lopen mee.
   v1.0.1 (30-11-2026, Johan) — groene naald in de zon weg.
   v1.0.0 (30-11-2026, Johan) — gedeeld door zonnescan, Energie-Compas (tab Legplan) en het klantrapport.
   - LZ.zon(lat, lon, m): zonnestand per kwartier (standaardtijd UTC+1) op de 15e van maand m: G (gewicht), sa (sin hoogte), az
   - LZ.tekenZon(cv, sa, az, opts): klein venster met hemel, horizon en een zon in Energie-Compas-stijl (kompaspunten als stralen)
     die 's morgens achter de horizon opkomt en 's avonds weer ondergaat
   - LZ.speler(el, data, opts): legplan met instraling op de panelen, dag laten lopen, maand kiezen (EC-tab)
   - LZ.beeld(data, m, q, max): canvas met het legplan op één moment (bv. middag januari / juli) — vaste schaal
   data (bewaard bij het dossier = het legplan als ontwerp, Solar API 21.2):
     { w, h, beeld: dataURL (grijs dakbeeld), lat, lon, panelen: [[x1,y1,x2,y2,x3,y3,x4,y4, helling°, richting°, kant, f0…f11]] }
     richting = azimut van het paneelvlak (90 = oost, 180 = zuid, 270 = west); f = kWh per kWp per maand op die plek.
   ============================================================================================================ */
(function () {
  'use strict';
  var D2R = Math.PI / 180, MDAG = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  var MND = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  var IJZER = [[0, [18, 22, 64]], [.2, [86, 22, 130]], [.42, [176, 32, 96]], [.62, [228, 84, 40]], [.8, [250, 170, 30]], [.93, [254, 230, 110]], [1, [255, 252, 225]]];
  function schaal(S, t) { t = Math.max(0, Math.min(1, t)); for (var i = 1; i < S.length; i++) if (t <= S[i][0]) { var a = S[i - 1], b = S[i], f = (t - a[0]) / ((b[0] - a[0]) || 1); return [0, 1, 2].map(function (k) { return Math.round(a[1][k] + f * (b[1][k] - a[1][k])); }); } return S[S.length - 1][1]; }
  function css(c) { return 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')'; }
  function grad() { return 'linear-gradient(90deg,' + IJZER.map(function (s) { return css(s[1]) + ' ' + Math.round(s[0] * 100) + '%'; }).join(',') + ')'; }
  function zomeruur(m) { return m >= 3 && m <= 9 ? 1 : 0; }
  function zon(lat, lon, m) {
    lat = (lat || 50.85) * D2R; lon = lon == null ? 4.4 : lon;
    var dag = [17, 47, 75, 105, 135, 162, 198, 228, 258, 288, 318, 344][m], dec = 23.44 * D2R * Math.sin(2 * Math.PI * (284 + dag) / 365);
    var G = new Float32Array(96), SA = new Float32Array(96), AZ = new Float32Array(96);
    for (var q = 0; q < 96; q++) { var t = (q + 0.5) / 4, zt = t - 1 + lon / 15, w = (zt - 12) * 15 * D2R;
      var se = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(w); G[q] = se > 0 ? Math.pow(se, 1.25) : 0;
      SA[q] = se; AZ[q] = Math.atan2(-Math.sin(w), Math.tan(dec) * Math.cos(lat) - Math.sin(lat) * Math.cos(w)); if (AZ[q] < 0) AZ[q] += 2 * Math.PI; }
    return { G: G, sa: SA, az: AZ, m: m };
  }
  function rb(sa, az, tilt, gam) {   // directe zon op het paneelvlak t.o.v. horizontaal
    if (!(sa > 0.02)) return 0;
    var ca = Math.sqrt(Math.max(0, 1 - sa * sa)), ci = sa * Math.cos(tilt) + ca * Math.sin(tilt) * Math.cos(az - gam);
    return Math.min(4, Math.max(0, ci) / Math.max(sa, 0.087));
  }
  // per paneel en per maand: vermogen per kWp per kwartier, met de maandopbrengst f als dagtotaal
  function paneelDag(p, Z) {
    var tilt = (+p[8] || 0) * D2R, gam = (+p[9] || 180) * D2R, f = +p[11 + Z.m] || 0, nd = MDAG[Z.m], E = new Float32Array(96), som = 0;
    for (var q = 0; q < 96; q++) { var v = Z.G[q] * (0.25 + 0.75 * rb(Z.sa[q], Z.az[q], tilt, gam)); E[q] = v; som += v * 0.25; }
    var k = som > 0 ? f / nd / som : 0; for (var q2 = 0; q2 < 96; q2++) E[q2] *= k;
    return E;
  }
  // ── zonnetje: hemel, horizon, zon met kompaspunten (Energie-Compas)
  function tekenZon(cv, sa, az, o) {
    o = o || {}; var dpr = window.devicePixelRatio || 1, W = o.w || 120, H = o.h || 78;
    if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px'; }
    var x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
    var hoog = Math.asin(Math.max(-1, Math.min(1, sa))) / D2R, dag = Math.max(0, Math.min(1, (hoog + 6) / 20));
    var mix = function (a, b, t) { return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(a[i] + (b[i] - a[i]) * t); }).join(',') + ')'; };
    var g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, mix([16, 24, 58], [96, 165, 232], dag)); g.addColorStop(1, mix([40, 48, 92], [214, 236, 252], dag));
    x.save(); var r = 10; x.beginPath(); x.moveTo(r, 0); x.arcTo(W, 0, W, H, r); x.arcTo(W, H, 0, H, r); x.arcTo(0, H, 0, 0, r); x.arcTo(0, 0, W, 0, r); x.closePath(); x.clip();
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    if (dag < 0.6) { x.fillStyle = 'rgba(255,255,255,' + (0.7 * (1 - dag / 0.6)) + ')'; [[14, 10], [38, 18], [70, 8], [96, 20], [108, 9], [55, 28]].forEach(function (s) { x.fillRect(s[0] * W / 120, s[1] * H / 78, 1.4, 1.4); }); }
    var hor = H * 0.74, azd = az / D2R, sx = W * (0.08 + 0.84 * Math.max(0, Math.min(1, (azd - 45) / 270))), sy = hor - (H * 0.62) * Math.max(-0.4, hoog) / 62;
    // zon: kern + 4 kompaspunten (lange ruiten) + 4 korte stralen, donkerblauwe rand zoals het logo
    var R0 = Math.max(7, H * 0.11);
    x.save(); x.translate(sx, sy);
    if (hoog > -6) { var gl = x.createRadialGradient(0, 0, 0, 0, 0, R0 * 3.2); gl.addColorStop(0, 'rgba(255,214,90,' + (0.55 * dag + 0.15) + ')'); gl.addColorStop(1, 'rgba(255,214,90,0)'); x.fillStyle = gl; x.beginPath(); x.arc(0, 0, R0 * 3.2, 0, 2 * Math.PI); x.fill(); }
    for (var i = 0; i < 8; i++) { var lang = i % 2 === 0, a = i * Math.PI / 4, l = lang ? R0 * 2.05 : R0 * 1.55, bb = lang ? R0 * 0.34 : R0 * 0.2;
      x.save(); x.rotate(a); x.beginPath(); x.moveTo(0, -l); x.lineTo(bb, -R0 * 0.9); x.lineTo(-bb, -R0 * 0.9); x.closePath(); x.fillStyle = lang ? '#F59E0B' : '#FBBF24'; x.fill(); x.restore(); }
    x.beginPath(); x.arc(0, 0, R0, 0, 2 * Math.PI); x.fillStyle = '#FFD23F'; x.fill(); x.lineWidth = 1.4; x.strokeStyle = '#1F3864'; x.stroke();
    x.restore();
    // horizon (heuvel) vóór de zon → opkomen en ondergaan
    x.beginPath(); x.moveTo(0, hor + 4); x.quadraticCurveTo(W * 0.3, hor - 6, W * 0.55, hor); x.quadraticCurveTo(W * 0.8, hor + 5, W, hor - 3); x.lineTo(W, H); x.lineTo(0, H); x.closePath();
    x.fillStyle = mix([22, 60, 40], [5, 150, 80], dag); x.fill();
    x.fillStyle = 'rgba(255,255,255,.9)'; x.font = '600 9px system-ui,Arial'; x.fillText('O', 4, H - 5); x.fillText('Z', W / 2 - 3, H - 5); x.fillText('W', W - 11, H - 5);
    x.restore();
  }
  // ── legplan op één moment tekenen (achtergrond + panelen)
  function laadBeeld(data) { if (data._img) return data._img; var im = new Image(); data._img = new Promise(function (ok) { im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = data.beeld; }); return data._img; }
  function tekenMoment(cv, data, img, Z, q, max, dagE, raster) {
    var sc = Math.max(1, Math.min(3, Math.round(900 / Math.max(data.w, data.h) * 10) / 10));
    cv.width = Math.round(data.w * sc); cv.height = Math.round(data.h * sc);
    var x = cv.getContext('2d'); x.imageSmoothingEnabled = true;
    if (img) x.drawImage(img, 0, 0, cv.width, cv.height); else { x.fillStyle = '#3A4150'; x.fillRect(0, 0, cv.width, cv.height); }
    x.setTransform(sc, 0, 0, sc, 0, 0); x.lineWidth = 0.4; x.strokeStyle = 'rgba(255,255,255,.3)'; x.lineJoin = 'miter';   // v1.3.0: raster = fijne witte rand rond elk paneel (offerte/rapport)
    var so = { O: [0, 0], W: [0, 0], X: [0, 0] }, kw = 0;
    data.panelen.forEach(function (p, i) { var E = dagE[i], e = E ? E[q] : 0, k = p[10] === 'O' ? 'O' : p[10] === 'W' ? 'W' : 'X';
      so[k][0] += e; so[k][1]++; kw += e;
      x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(p[2], p[3]); x.lineTo(p[4], p[5]); x.lineTo(p[6], p[7]); x.closePath(); x.fillStyle = css(schaal(IJZER, max > 0 ? e / max : 0)); x.fill();
      if (raster) { x.lineWidth = 2.8 / sc; x.strokeStyle = 'rgba(15,25,55,.45)'; x.stroke(); x.lineWidth = 1.3 / sc; x.strokeStyle = 'rgba(255,255,255,.95)'; } x.stroke(); });   // v1.3.0: wit streepje met een donkere zoom — zichtbaar op lichte én donkere panelen
    x.setTransform(1, 0, 0, 1, 0, 0);
    return so;
  }
  function dagReeks(data, m) { var Z = zon(data.lat, data.lon, m); return { Z: Z, E: data.panelen.map(function (p) { return paneelDag(p, Z); }) }; }
  function klok(q, m) { var t = (q + 4 * zomeruur(m)) / 4, h = Math.floor(t) % 24, mi = Math.round((t - Math.floor(t)) * 60); return h + ':' + ('0' + mi).slice(-2); }
  // statisch beeld (rapport): maand m, klok-kwartier qKlok, schaal max (kW/kWp) → canvas
  function beeld(data, m, qKlok, max) {
    var cv = document.createElement('canvas'), R = dagReeks(data, m), q = (qKlok - 4 * zomeruur(m) + 96) % 96;
    return laadBeeld(data).then(function (img) { tekenMoment(cv, data, img, R.Z, q, max, R.E, true); return cv; });   // v1.3.0 (Johan 31-12): in de offerte een wit raster zodat je elk paneel ziet
  }
  function maxOver(data, maanden, qKlokken) { var mx = 0; maanden.forEach(function (m, i) { var R = dagReeks(data, m), q = (qKlokken[i] - 4 * zomeruur(m) + 96) % 96; R.E.forEach(function (E) { if (E[q] > mx) mx = E[q]; }); }); return mx || 1; }
  // ── speler (EC): dag laten lopen, maand kiezen, zon links boven
  function speler(el, data, o) {
    o = o || {}; var st = { m: o.maand != null ? o.maand : new Date().getMonth(), q: 48, spel: true, t: null, R: null, img: null };
    // v1.2.0 (Johan 16-12): o.tussen = element dat direct onder het legplan komt (energiestromen), vóór klok en maand; o.maxH begrenst de hoogte
    var cvSt = o.maxH ? 'width:auto;max-width:100%;max-height:' + o.maxH + ';height:auto' : 'width:100%;height:auto';
    el.innerHTML = '<div style="' + (o.maxH ? 'display:flex;justify-content:center' : '') + '"><div style="position:relative' + (o.maxH ? ';display:inline-block;max-width:100%' : '') + '"><canvas class="lz-cv" style="' + cvSt + ';display:block;border-radius:10px;background:#3A4150"></canvas>' +
      '<canvas class="lz-zon" style="position:absolute;left:8px;top:8px;border-radius:10px;box-shadow:0 1px 4px rgba(0,0,0,.35)"></canvas></div></div><div class="lz-tussen"></div>' +
      '<div style="display:flex;gap:10px;align-items:center;margin-top:10px"><button type="button" class="lz-spel" style="font-size:18px;border-radius:10px;padding:6px 14px;border:1px solid #C9D6EC;background:#fff;cursor:pointer">⏸</button>' +
      '<input type="range" class="lz-uur" min="16" max="88" step="1" value="48" style="flex:1;accent-color:#F2A900"><b class="lz-klok" style="min-width:52px;text-align:right;font-size:18px">12:00</b></div>' +
      '<input type="range" class="lz-maand" min="0" max="11" step="1" style="width:100%;margin-top:8px;accent-color:#1F3864">' +
      '<div class="lz-mnd" style="display:flex;justify-content:space-between;font-size:13px;color:#5b6b85;margin-top:2px">' + ['J','F','M','A','M','J','J','A','S','O','N','D'].map(function (m, i) { return '<span data-m="' + i + '" style="cursor:pointer;padding:2px 3px">' + m + '</span>'; }).join('') + '</div>' +
      '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:8px;font-size:13px;color:#7A5B00">' +
        '<div style="background:#FFF7DB;border-radius:10px;padding:7px">Tijdstip<b class="lz-t" style="display:block;font-size:18px;color:#1F3864">–</b></div>' +
        '<div style="background:#FFF7DB;border-radius:10px;padding:7px"><span class="lz-ol">Oostkant</span><b class="lz-o" style="display:block;font-size:18px;color:#1F3864">–</b>kW per kWp</div>' +
        '<div style="background:#FFF7DB;border-radius:10px;padding:7px">Westkant<b class="lz-w" style="display:block;font-size:18px;color:#1F3864">–</b>kW per kWp</div>' +
        '<div style="background:#FFF7DB;border-radius:10px;padding:7px">Dak levert nu<b class="lz-kw" style="display:block;font-size:18px;color:#1F3864">–</b>kW (± AC)</div></div>' +
      '<div style="display:flex;align-items:center;gap:8px;margin-top:8px;font-size:13px;color:#5b6b85"><span>0</span><div style="flex:1;height:10px;border-radius:6px;background:' + grad() + '"></div><span class="lz-max">–</span></div>';
    if (o.tussen) try { el.querySelector('.lz-tussen').appendChild(o.tussen); } catch (eTu) {}
    var $ = function (c) { return el.querySelector('.' + c); }, cv = $('lz-cv'), zc = $('lz-zon'), kwp = +data.kwp || data.panelen.length * ((+data.paneel_w || 400) / 1000), ac = +data.ac || 0.85;
    function prep() { if (!st.R || st.R.Z.m !== st.m) { st.R = dagReeks(data, st.m); var mx = 0; st.R.E.forEach(function (E) { for (var q = 16; q < 92; q++) if (E[q] > mx) mx = E[q]; }); st.R.max = mx || 1; } }
    function teken() {
      if (!document.body.contains(el)) { stop(); return; }
      prep(); var R = st.R, q = (st.q - 4 * zomeruur(st.m) + 96) % 96;
      var so = tekenMoment(cv, data, st.img, R.Z, q, R.max, R.E);
      var w = Math.min(130, Math.max(o.maxH ? 72 : 96, (o.maxH ? (cv.clientWidth || el.clientWidth) : el.clientWidth) * 0.26)); tekenZon(zc, R.Z.sa[q], R.Z.az[q], { w: w, h: Math.round(w * 0.65) });
      var gem = function (a) { return a[1] ? (a[0] / a[1]).toFixed(2).replace('.', ',') : '–'; }, ow = so.O[1] || so.W[1];
      $('lz-klok').textContent = klok(q, st.m); $('lz-t').textContent = klok(q, st.m);
      $('lz-ol').textContent = ow ? 'Oostkant' : 'Panelen'; $('lz-o').textContent = so.O[1] ? gem(so.O) : (!ow ? gem(so.X) : '–'); $('lz-w').textContent = so.W[1] ? gem(so.W) : '–';
      var n = data.panelen.length || 1, tot = so.O[0] + so.W[0] + so.X[0]; $('lz-kw').textContent = Math.round(tot / n * kwp * ac).toLocaleString('nl-BE');
      $('lz-max').textContent = R.max.toFixed(2).replace('.', ',') + ' kW/kWp';
      Array.prototype.forEach.call(el.querySelectorAll('.lz-mnd span'), function (s) { var a = +s.getAttribute('data-m') === st.m; s.style.fontWeight = a ? '800' : '400'; s.style.color = a ? '#1F3864' : '#5b6b85'; });
      if (o.opTijd) try { o.opTijd(st.m, st.q); } catch (eT) {}   // v1.1.0
    }
    function stop() { st.spel = false; clearInterval(st.t); st.t = null; var b = $('lz-spel'); if (b) b.textContent = '▶'; }
    function speel() { st.spel = true; $('lz-spel').textContent = '⏸'; clearInterval(st.t); st.t = setInterval(function () { st.q = st.q >= 88 ? 16 : st.q + 1; $('lz-uur').value = st.q; teken(); }, 160); }
    $('lz-uur').oninput = function () { st.q = +this.value; stop(); teken(); };
    $('lz-maand').value = st.m; $('lz-maand').oninput = function () { st.m = +this.value; teken(); };
    Array.prototype.forEach.call(el.querySelectorAll('.lz-mnd span'), function (s) { s.onclick = function () { st.m = +s.getAttribute('data-m'); $('lz-maand').value = st.m; teken(); }; });
    $('lz-spel').onclick = function () { if (st.spel) stop(); else speel(); };
    laadBeeld(data).then(function (img) { st.img = img; teken(); if (o.speel !== false) speel(); });
    return { stop: stop, teken: teken, zetMaand: function (m) { st.m = m; $('lz-maand').value = m; teken(); } };
  }
  window.LZ = { versie: '1.3.0', zon: zon, rb: rb, zomeruur: zomeruur, tekenZon: tekenZon, speler: speler, beeld: beeld, maxOver: maxOver, klok: klok, MND: MND, IJZER: IJZER, grad: grad };
})();
