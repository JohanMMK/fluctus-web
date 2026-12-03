/* ec-contact.js v1.1.0 (Johan 03-12-2026; v1.1.0: iPhone opent de kaart via de server als «Nieuw contact») — contacten van en naar het toestel (smartphone of pc).
   Gebruikt door het Energie-Bezoek, Energie-Compas en de Lead Generator.
   • kies():   contact ophalen. Android/Chrome: de contactenkiezer van het toestel (Contact Picker API).
               Elders (iPhone, pc): een vCard-bestand (.vcf) kiezen — bv. vanuit Contacten «Deel contact» → «Bewaar in Bestanden»,
               of een export uit Outlook / Google Contacten.
   • bewaar(c): contact als vCard (.vcf). Op een gsm via het deelmenu (→ Contacten), anders als download die u opent
               in Contacten / Outlook.
   Contactobject: { aanspreking:'dhr'|'mevr'|'', voornaam, naam, tel, mail, bedrijf, functie, adres, web, bedrijf_tel, notitie } */
(function(){
  'use strict';
  function ontsnap(s){ return String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1'); }
  function terug(s){ return String(s == null ? '' : s).replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1').trim(); }
  function splits(v, sc){ var out = [], cur = '', i; for (i = 0; i < v.length; i++){ var ch = v[i]; if (ch === '\\' && i + 1 < v.length){ cur += ch + v[i + 1]; i++; continue; } if (ch === sc){ out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out; }
  function asp(p){ p = String(p || '').toLowerCase().replace(/\./g, '').trim(); if (/^(dhr|mr|m|meneer|heer|monsieur|sir)$/.test(p)) return 'dhr'; if (/^(mevr|mevrouw|mrs|ms|mme|madame|mej)$/.test(p)) return 'mevr'; return ''; }
  function adresTekst(parts){ // ADR: po;ext;straat;gemeente;regio;postcode;land
    var st = terug(parts[2] || ''), gm = terug(parts[3] || ''), pc = terug(parts[5] || ''), ld = terug(parts[6] || '');
    var r = [st, [pc, gm].filter(Boolean).join(' ')].filter(Boolean).join(', ');
    if (ld && !/^(be|belgi[eë]|belgique|belgium)$/i.test(ld)) r += (r ? ', ' : '') + ld;
    return r;
  }
  function adresDelen(a){ // «Straat 1, 8020 Oostkamp» → ADR-velden
    a = String(a || '').trim(); if (!a) return null;
    var m = a.match(/^(.*?)[,\s]+(\d{4})\s+([^,]+?)(?:,\s*(.+))?$/);
    if (m) return ['', '', m[1].replace(/,\s*$/, ''), m[3], '', m[2], m[4] || 'België'];
    return ['', '', a, '', '', '', ''];
  }
  // vCard-tekst → eerste contact
  function lees(txt){
    txt = String(txt || '').replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '');   // unfold
    var blok = (txt.match(/BEGIN:VCARD[\s\S]*?END:VCARD/i) || [txt])[0], c = { aanspreking: '', voornaam: '', naam: '', tel: '', mail: '', bedrijf: '', functie: '', adres: '', web: '', bedrijf_tel: '' }, tels = [];
    blok.split('\n').forEach(function(ln){
      var k = ln.indexOf(':'); if (k < 0) return; var kop = ln.slice(0, k), v = ln.slice(k + 1), pr = kop.split(';'), nm = pr[0].replace(/^item\d+\./i, '').toUpperCase(), typ = kop.toUpperCase();
      if (/ENCODING=QUOTED-PRINTABLE/i.test(kop)){ try { v = decodeURIComponent(v.replace(/=\n/g, '').replace(/=([0-9A-F]{2})/gi, '%$1')); } catch (e) {} }
      if (nm === 'N'){ var p = splits(v, ';'); c.naam = terug(p[0]); c.voornaam = terug(p[1]); c.aanspreking = asp(terug(p[3])); }
      else if (nm === 'FN' && !c.voornaam && !c.naam){ var f = terug(v).split(/\s+/); c.voornaam = f.shift() || ''; c.naam = f.join(' '); }
      else if (nm === 'TEL'){ tels.push({ v: terug(v).replace(/^tel:/i, ''), werk: /WORK/.test(typ), gsm: /CELL|MOBILE|IPHONE/.test(typ), pref: /PREF/.test(typ) }); }
      else if (nm === 'EMAIL' && (!c.mail || /PREF/.test(typ))) c.mail = terug(v).replace(/^mailto:/i, '');
      else if (nm === 'ORG' && !c.bedrijf) c.bedrijf = terug(splits(v, ';')[0]);
      else if (nm === 'TITLE' && !c.functie) c.functie = terug(v);
      else if (nm === 'ADR' && (!c.adres || /WORK/.test(typ))) c.adres = adresTekst(splits(v, ';'));
      else if (nm === 'URL' && !c.web) c.web = terug(v);
    });
    var g = tels.filter(function(t){ return t.gsm; })[0] || tels.filter(function(t){ return !t.werk; })[0] || tels[0], w = tels.filter(function(t){ return t.werk && t !== g; })[0] || tels.filter(function(t){ return t !== g; })[0];
    c.tel = g ? g.v : ''; c.bedrijf_tel = w ? w.v : '';
    return c;
  }
  // contact → vCard 3.0 (beste compatibiliteit: iPhone, Android, Outlook)
  function maak(c){
    c = c || {}; var L = ['BEGIN:VCARD', 'VERSION:3.0'], pre = c.aanspreking === 'dhr' ? 'Dhr.' : (c.aanspreking === 'mevr' ? 'Mevr.' : '');
    var fn = [c.voornaam, c.naam].filter(Boolean).join(' ') || c.bedrijf || 'Contact';
    L.push('N:' + [ontsnap(c.naam), ontsnap(c.voornaam), '', ontsnap(pre), ''].join(';'));
    L.push('FN:' + ontsnap(fn));
    if (c.bedrijf) L.push('ORG:' + ontsnap(c.bedrijf));
    if (c.functie) L.push('TITLE:' + ontsnap(c.functie));
    if (c.tel) L.push('TEL;TYPE=CELL,VOICE:' + String(c.tel).trim());
    if (c.bedrijf_tel && c.bedrijf_tel !== c.tel) L.push('TEL;TYPE=WORK,VOICE:' + String(c.bedrijf_tel).trim());
    if (c.mail) L.push('EMAIL;TYPE=INTERNET,WORK:' + String(c.mail).trim());
    var a = adresDelen(c.adres); if (a) L.push('ADR;TYPE=WORK:' + a.map(ontsnap).join(';'));
    var a2 = adresDelen(c.adres2); if (a2 && c.adres2 !== c.adres) L.push('ADR;TYPE=OTHER:' + a2.map(ontsnap).join(';'));
    if (c.web) L.push('URL:' + String(c.web).trim());
    if (c.notitie) L.push('NOTE:' + ontsnap(c.notitie));
    L.push('END:VCARD');
    return L.join('\r\n') + '\r\n';
  }
  function picker(){ return !!(navigator.contacts && navigator.contacts.select && window.ContactsManager); }
  function viaPicker(){
    return navigator.contacts.getProperties().catch(function(){ return ['name', 'email', 'tel']; }).then(function(props){
      var w = ['name', 'email', 'tel', 'address'].filter(function(p){ return props.indexOf(p) >= 0; });
      return navigator.contacts.select(w, { multiple: false });
    }).then(function(L){
      var x = L && L[0]; if (!x) return null;
      var nm = String((x.name || [])[0] || '').trim().split(/\s+/), ad = (x.address || [])[0];
      return { aanspreking: '', voornaam: nm.shift() || '', naam: nm.join(' '), tel: (x.tel || [])[0] || '', mail: (x.email || [])[0] || '', bedrijf: '', functie: '', web: '', bedrijf_tel: '',
        adres: ad ? [(ad.addressLine || []).join(' '), [ad.postalCode, ad.city].filter(Boolean).join(' ')].filter(Boolean).join(', ') : '' };
    });
  }
  function viaBestand(){
    return new Promise(function(ok){
      var i = document.createElement('input'); i.type = 'file'; i.accept = '.vcf,.vcard,text/vcard,text/x-vcard,text/directory'; i.style.display = 'none';
      i.onchange = function(){ var f = i.files && i.files[0]; i.remove(); if (!f) return ok(null);
        var r = new FileReader(); r.onload = function(){ ok(lees(r.result)); }; r.onerror = function(){ ok(null); }; r.readAsText(f); };
      document.body.appendChild(i); i.click();
    });
  }
  function kies(){ return picker() ? viaPicker().catch(function(){ return viaBestand(); }) : viaBestand(); }
  function bestandsnaam(c){ return (([c.voornaam, c.naam].filter(Boolean).join(' ') || c.bedrijf || 'contact').replace(/[^\w\- .À-ÿ]/g, '').trim().replace(/\s+/g, '_') || 'contact') + '.vcf'; }
  function ios(){ return /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent)); }
  // v1.1.0: iPhone/iPad — iOS opent een vCard enkel als «Nieuw contact» via een echte URL (text/vcard). De app zet de kaart
  //   kort op de server (opts.post = de eigen API-helper van de app: (pad, body) → Promise<json>) en opent die URL.
  function bewaar(c, opts){
    if (ios() && opts && typeof opts.post === 'function'){
      var t0 = maak(c), n0 = bestandsnaam(c);
      return Promise.resolve(opts.post('/api/vcard', { vcf: t0, naam: n0 })).then(function(j){
        if (!j || !j.url) throw new Error('geen url');
        window.location.href = j.url; return 'geopend';
      }).catch(function(){ return bewaarLokaal(c); });
    }
    return bewaarLokaal(c);
  }
  function bewaarLokaal(c){
    var txt = maak(c), naam = bestandsnaam(c), mobiel = ios();   // v1.1.0: Android → gewone download («Openen» → Contacten); het deelmenu toont daar niet altijd Contacten. Deelmenu enkel nog als iPhone-terugval.
    try {
      var f = new File([txt], naam, { type: 'text/vcard' });
      if (mobiel && navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f], title: naam.replace(/\.vcf$/, '') }).then(function(){ return 'gedeeld'; }).catch(function(e){ if (e && e.name === 'AbortError') return 'geannuleerd'; return download(txt, naam); });
    } catch (e) {}
    return Promise.resolve(download(txt, naam));
  }
  function download(txt, naam){
    var b = new Blob([txt], { type: 'text/vcard;charset=utf-8' }), u = URL.createObjectURL(b), a = document.createElement('a');
    a.href = u; a.download = naam; a.rel = 'noopener'; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(u); a.remove(); }, 4000);
    return 'gedownload';
  }
  window.ECContact = { versie: '1.1.0', kies: kies, bewaar: bewaar, lees: lees, maak: maak, picker: picker };
})();
