/* app.js – Hemliga meddelanden. Write a message, turn it into a code and send it as a link;
 * the one who opens the link cracks the code. The codes and the link format are in chiffer.js,
 * the practice messages in ovningar.js. Nothing is sent anywhere: the message is in the link. */
(function () {
  'use strict';

  var VERSION = 1, UPPDATERAD = '2026-12-11';      // keep in step with the two meta tags in index.html
  var ADRESS = 'https://hemligt.skolappar.org';
  var C = window.Chiffer, OV = window.OVNINGAR;
  var NAMN = { b: 'Baklänges', c: 'Kodhjulet', l: 'Lösenord' };
  var FORKLARING = {
    b: 'Koden var baklänges: texten var skriven från sista bokstaven till den första.',
    c: function (s) { return 'Det var ett Caesarchiffer: varje bokstav var flyttad ' + s + ' steg i alfabetet. Så skickade Julius Caesar hemliga brev för över 2 000 år sedan.'; },
    l: 'Koden hade ett lösenord: varje bokstav i lösenordet bestämmer hur långt en bokstav flyttas. Utan ordet är koden mycket svårare att knäcka.'
  };

  var M = null;    // a message that came with the link: { typ, kod, koll, langd }
  var U = null;    // the message being written: { text, typ, steg, ord, lank }
  var K = null;    // the code being cracked
  var O = null;    // a practice round: { uppg, i, rena }

  function $(id) { return document.getElementById(id); }
  function ev(namn, varde) { try { if (window.skolappar && window.skolappar.event) window.skolappar.event(namn, varde); } catch (e) {} }

  var NYCKEL = 'hemligt:v1', D = null;
  try { D = JSON.parse(localStorage.getItem(NYCKEL)); } catch (e) {}
  if (!D || typeof D !== 'object') D = {};
  if (D.ljud == null) D.ljud = true;
  function spara() { try { localStorage.setItem(NYCKEL, JSON.stringify(D)); } catch (e) {} }

  /* ---------- sound ---------- */
  var ctx = null;
  function pip(vad) {
    if (!D.ljud) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      var toner = { tryck: [[520, 0, .04]], vrid: [[340, 0, .03]], nastan: [[233, 0, .14], [196, .13, .2]],
        klar: [[523, 0, .14], [659, .13, .14], [784, .26, .14], [1047, .39, .32]] }[vad] || [];
      toner.forEach(function (t) {
        var o = ctx.createOscillator(), g = ctx.createGain(), nar = ctx.currentTime + t[1];
        o.type = 'triangle'; o.frequency.value = t[0];
        g.gain.setValueAtTime(0.0001, nar); g.gain.exponentialRampToValueAtTime(0.15, nar + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, nar + t[2]);
        o.connect(g); g.connect(ctx.destination); o.start(nar); o.stop(nar + t[2] + 0.02);
      });
    } catch (e) {}
  }
  function ljudknappar() {
    Array.prototype.forEach.call(document.querySelectorAll('.ljudknapp'), function (b) {
      b.setAttribute('aria-pressed', D.ljud ? 'true' : 'false');
      b.textContent = D.ljud ? '🔔' : '🔕';
      b.setAttribute('aria-label', D.ljud ? 'Ljudet är på. Tryck för att stänga av.' : 'Ljudet är av. Tryck för att sätta på.');
    });
  }

  /* ---------- the code wheel ---------- */
  function Hjul(plats, vid) {
    var steg = 0, last = false, N = C.N, vinkel = 360 / N, ut = '', i;
    for (i = 0; i < N; i++) ut += '<text transform="rotate(' + (i * vinkel) + ' 170 170) translate(170 21)">' + C.ABC[i] + '</text>';
    var inre = '';
    for (i = 0; i < N; i++) inre += '<text transform="rotate(' + (i * vinkel) + ' 170 170) translate(170 58)">' + C.ABC[i] + '</text>';
    plats.className = 'hjul';
    plats.innerHTML = '<svg viewBox="0 0 340 340" role="img" aria-label="Kodhjul">' +
      '<circle cx="170" cy="170" r="167" fill="#fff" stroke="#C9D1DB" stroke-width="3"/><g class="yttre">' + ut + '</g>' +
      '<g class="inre"><circle cx="170" cy="170" r="130" fill="#5746C6"/>' + inre + '<circle cx="170" cy="170" r="92" fill="#fff"/></g>' +
      '<text class="mitt-liten" x="170" y="140">yttre ringen: riktig bokstav</text><text class="mitt-text" x="170" y="170"></text>' +
      '<text class="mitt-liten" x="170" y="200">lila ringen: kodbokstav</text></svg>' +
      '<div class="hjulknappar"><button type="button" data-d="1" aria-label="Vrid ett steg åt vänster">↺</button><span></span>' +
      '<button type="button" data-d="-1" aria-label="Vrid ett steg åt höger">↻</button></div>';
    var svg = plats.querySelector('svg'), ring = plats.querySelector('.inre'), mitt = plats.querySelector('.mitt-text'), etikett = plats.querySelector('.hjulknappar span');
    function rita() {
      ring.style.transform = 'rotate(' + (-steg * vinkel) + 'deg)';
      mitt.textContent = 'A → ' + C.ABC[steg];
      etikett.textContent = steg === 1 ? '1 steg' : steg + ' steg';
      svg.setAttribute('aria-label', 'Kodhjul. A skrivs som ' + C.ABC[steg] + '.');
    }
    function satt(s, slapp) { s = ((s % N) + N) % N; var ny = s !== steg; steg = s; rita(); if (ny || slapp) vid(steg, slapp); }
    plats.querySelector('.hjulknappar').addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (b && !last) { pip('vrid'); satt(steg + (+b.dataset.d), true); }
    });
    var drag = null;
    function riktning(e) { var r = svg.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI; }
    svg.addEventListener('pointerdown', function (e) {
      if (last) return;
      drag = { sist: riktning(e), summa: 0, start: steg };
      try { svg.setPointerCapture(e.pointerId); } catch (x) {}
    });
    svg.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var a = riktning(e), d = a - drag.sist;
      if (d > 180) d -= 360; else if (d < -180) d += 360;
      drag.summa += d; drag.sist = a;
      var s = drag.start - Math.round(drag.summa / vinkel);
      if ((((s % N) + N) % N) !== steg) { pip('vrid'); satt(s, false); }
    });
    function slapp() { if (drag) { drag = null; vid(steg, true); } }
    svg.addEventListener('pointerup', slapp); svg.addEventListener('pointercancel', slapp);
    rita();
    return { satt: function (s) { steg = ((s % N) + N) % N; rita(); }, steg: function () { return steg; },
      las: function (v) { last = v; plats.classList.toggle('last', v); Array.prototype.forEach.call(plats.querySelectorAll('button'), function (b) { b.disabled = v; }); } };
  }

  /* ---------- screens ---------- */
  var SKARMAR = ['start', 'skriv', 'valj', 'stall', 'dela', 'knack', 'slut'];
  function visa(id) { SKARMAR.forEach(function (s) { $(s).hidden = s !== id; }); window.scrollTo(0, 0); }
  function kodtext(e, text) { e.textContent = text; e.classList.toggle('lang', text.length > 48); }
  function rad(e, text, klass) { e.textContent = text || ''; e.className = 'rad' + (klass ? ' ' + klass : ''); }

  function visaStart() {
    K = null; O = null;
    $('fatt').hidden = !M;
    $('basta').textContent = D.basta ? '★★★'.slice(0, D.basta) : '';
    visa('start');
  }

  /* ---------- writing a message ---------- */
  var hjulStall = Hjul($('stall-hjul'), function (s) { if (U) { U.steg = s; ritaStall(); } });

  function tillSkriv() {
    U = U || { text: '', typ: null, steg: 0, ord: '' };
    $('text').value = U.text; raknare();
    visa('skriv');
  }
  function raknare() {
    var t = C.stada($('text').value);
    $('raknare').textContent = t.length + ' av ' + C.MAX;
    $('till-val').disabled = C.bokstaver(t).length < 2;
  }
  /* Only what a message may hold stays in a field; the cursor stays where it was. */
  function rensa(falt, bara) {
    var v = falt.value, ren = v.replace(bara ? /[^A-Za-zÅÄÖåäö]/g : /[^A-Za-zÅÄÖåäö .,!?]/g, '');
    if (ren !== v) { var p = Math.max(0, falt.selectionStart - (v.length - ren.length)); falt.value = ren; try { falt.setSelectionRange(p, p); } catch (e) {} }
  }
  function tillValj() {
    U.text = C.stada($('text').value).trim();
    $('prov-b').textContent = C.koda('b', U.text);
    $('prov-c').textContent = C.koda('c', U.text, { steg: 3 });
    $('prov-l').textContent = C.koda('l', U.text, { ord: 'KATT' });
    visa('valj');
  }
  function valj(typ) {
    U.typ = typ;
    if (typ === 'b') return gor();
    $('stall-hjul').hidden = typ !== 'c'; $('stall-ord').hidden = typ !== 'l';
    $('stall-vad').textContent = typ === 'c' ? 'Vrid hjulet och välj hur många steg bokstäverna ska flyttas.' : 'Hitta på ett lösenord. Varje bokstav i ordet flyttar en bokstav i texten.';
    hjulStall.satt(U.steg); $('ord').value = U.ord;
    ritaStall(); visa('stall');
  }
  function ritaStall() {
    var redo = U.typ === 'c' ? U.steg > 0 : C.bokstaver(U.ord).length >= 3;
    kodtext($('stall-text'), U.typ === 'c' ? C.koda('c', U.text, { steg: U.steg }) : C.koda('l', U.text, { ord: U.ord }));
    $('gor').disabled = !redo;
  }
  function gor() {
    U.lank = ADRESS + '/#m=' + C.tillLank(U.typ, U.text, U);
    kodtext($('dela-kod'), C.koda(U.typ, U.text, U));
    $('dela-vad').textContent = U.typ === 'l'
      ? 'Säg lösenordet ' + C.bokstaver(U.ord) + ' till den som ska läsa – men inte i samma meddelande som länken.'
      : U.typ === 'c' ? 'Den som får länken ska vrida kodhjulet tills texten går att läsa.' : 'Den som får länken ska läsa texten baklänges.';
    rad($('dela-rad'), ''); $('lank').hidden = true;
    pip('klar'); visa('dela');
  }
  function kopiera(sedan) {
    var visaLank = function () { $('lank').hidden = false; $('lank').value = U.lank; $('lank').select(); rad($('dela-rad'), 'Markera länken och kopiera den.'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(sedan || U.lank).then(function () { rad($('dela-rad'), 'Länken är kopierad. Klistra in den där du vill skicka den.', 'bra'); }, visaLank);
    else visaLank();
  }
  function skicka() {
    var text = 'Jag har skickat ett hemligt meddelande till dig. Kan du knäcka koden?\n' + U.lank;
    if (navigator.share) navigator.share({ text: text }).catch(function () {});
    else kopiera(text);
  }

  /* ---------- cracking a code ---------- */
  var hjulKnack = Hjul($('knack-hjul'), function (s, slapp) {
    if (!K || K.lost || K.typ !== 'c') return;
    K.steg = s; ritaKod();
    if (slapp && C.koll(C.caesar(K.kod, -s)) === K.koll) lost();
  });

  function oppna(k) {
    K = k; K.tips = 0; K.lost = false; K.steg = 0; K.fel = false;
    $('knack-titel').textContent = NAMN[K.typ];
    $('steg').textContent = O ? (O.i + 1) + ' av ' + O.uppg.length : '';
    $('knack-vad').textContent = K.typ === 'b' ? 'Texten är skriven baklänges. Kan du läsa den? Tryck på knappen när du vill se.'
      : K.typ === 'c' ? 'Vrid hjulet tills texten går att läsa.'
      : K.gata || 'Skriv lösenordet. Du får det av den som skickade meddelandet.';
    $('verktyg-b').hidden = K.typ !== 'b'; $('knack-hjul').hidden = K.typ !== 'c'; $('verktyg-l').hidden = K.typ !== 'l';
    $('vand').disabled = false; hjulKnack.satt(0); hjulKnack.las(false); $('losen').value = ''; $('losen').readOnly = false;
    $('fran').hidden = !K.mottaget; $('knack-vad').hidden = false;
    $('knack-text').classList.remove('lost');
    $('ledtrad').hidden = false; $('ledtrad-text').textContent = 'Ledtråd'; $('nasta').hidden = true;
    rad($('knack-rad'), '');
    ritaKod(); visa('knack');
    if (K.mottaget) ev('round_start');
  }
  function ritaKod() {
    var t = K.typ === 'b' ? (K.lost ? C.baklanges(K.kod) : K.kod)
      : K.typ === 'c' ? C.caesar(K.kod, -K.steg)
      : C.losen(K.kod, $('losen').value, -1);
    kodtext($('knack-text'), t);
  }
  function lost() {
    K.lost = true; ritaKod(); pip('klar');
    $('knack-text').classList.add('lost'); $('knack-vad').hidden = true;
    $('vand').disabled = true; hjulKnack.las(true); $('losen').readOnly = true; $('losen').blur();
    $('ledtrad').hidden = true;
    rad($('knack-rad'), K.typ === 'c' ? FORKLARING.c(K.steg) : FORKLARING[K.typ], 'bra');
    var n = $('nasta'); n.hidden = false; window.scrollTo(0, 0);
    if (K.mottaget) {
      ev('round_done', K.tips ? 60 : 100);
      M = null; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
      n.textContent = 'Svara med ett eget';
    } else if (K.eget) n.textContent = 'Tillbaka till länken';
    else { if (!K.tips) O.rena++; n.textContent = O.i + 1 < O.uppg.length ? 'Nästa kod' : 'Se resultatet'; }
  }
  function vidare() {
    if (!K) return;
    if (K.mottaget) { U = null; tillSkriv(); }
    else if (K.eget) visa('dela');
    else if (++O.i < O.uppg.length) oppnaOvning();
    else slut();
  }
  function ledtrad() {
    if (!K || K.lost) return;
    K.tips++; ev('hint');
    var r = $('knack-rad'), andra = K.tips > 1, s;
    if (K.typ === 'b') {
      if (andra) return lost();
      rad(r, 'Läs från höger till vänster. Börja med den sista bokstaven.');
    } else if (K.typ === 'c') {
      s = K.facit ? K.facit.steg : C.steg(K.kod, K.koll);
      if (andra && s) { K.steg = s; hjulKnack.satt(s); return lost(); }
      var antal = {}, vanlig = '';
      C.bokstaver(K.kod).split('').forEach(function (b) { antal[b] = (antal[b] || 0) + 1; if (!vanlig || antal[b] > antal[vanlig]) vanlig = b; });
      rad(r, s ? 'Bokstaven ' + vanlig + ' i koden är egentligen ' + C.caesar(vanlig, -s) + '. Vrid tills lila ' + vanlig + ' står vid ' + C.caesar(vanlig, -s) + ' i yttre ringen.'
        : 'Vrid ett steg i taget och läs texten efter varje steg.');
    } else if (K.facit) {
      if (andra) { $('losen').value = K.facit.ord; return lost(); }
      rad(r, 'Lösenordet har ' + K.facit.ord.length + ' bokstäver och börjar på ' + K.facit.ord.charAt(0) + '.');
    } else rad(r, 'Lösenordet har ' + K.langd + ' bokstäver. Fråga den som skickade meddelandet!');
    if (K.typ !== 'l' || K.facit) $('ledtrad-text').textContent = 'Visa svaret';
  }

  /* ---------- practice: five codes, each a little harder ---------- */
  function slumpa(lista) { return lista[Math.floor(Math.random() * lista.length)]; }
  function startaOvning() {
    var c = OV.c.slice().sort(function () { return Math.random() - 0.5; }), l = slumpa(OV.l);
    var steg = [1 + Math.floor(Math.random() * 3), 4 + Math.floor(Math.random() * 6), 10 + Math.floor(Math.random() * 19)];
    O = { i: 0, rena: 0, uppg: [{ typ: 'b', text: slumpa(OV.b) }] };
    steg.forEach(function (s, i) { O.uppg.push({ typ: 'c', text: c[i], facit: { steg: s } }); });
    O.uppg.push({ typ: 'l', text: l.text, facit: { ord: l.ord }, gata: l.gata });
    ev('round_start');
    oppnaOvning();
  }
  function oppnaOvning() {
    var u = O.uppg[O.i], forra = O.i ? O.uppg[O.i - 1].typ : '';
    if (u.typ !== forra) ev('level', { b: 1, c: 2, l: 3 }[u.typ]);
    oppna({ typ: u.typ, kod: C.koda(u.typ, u.text, u.facit || {}), koll: C.koll(u.text), facit: u.facit, gata: u.gata,
      langd: u.facit && u.facit.ord ? u.facit.ord.length : 0 });
  }
  function slut() {
    var n = O.uppg.length, s = O.rena === n ? 3 : O.rena >= 3 ? 2 : 1;
    $('stjarnor').textContent = '★★★'.slice(0, s) + '☆☆☆'.slice(0, 3 - s);
    $('stjarnor').setAttribute('aria-label', s + ' av 3 stjärnor');
    $('slut-rad').textContent = O.rena === n ? 'Alla fem utan ledtråd!' : O.rena + ' av ' + n + ' utan ledtråd.';
    if (!(D.basta >= s)) { D.basta = s; spara(); }
    ev('round_done', Math.round(100 * O.rena / n));
    pip('klar'); K = null; visa('slut');
  }

  /* ---------- a message in the link ---------- */
  function lasLank() {
    var m = /[#&]m=([A-Za-z0-9_-]+)/.exec(location.hash);
    M = m ? C.franLank(m[1]) : null;
  }

  /* ---------- wiring ---------- */
  $('skriv-knapp').addEventListener('click', function () { pip('tryck'); U = null; tillSkriv(); });
  $('slut-skriv').addEventListener('click', function () { U = null; tillSkriv(); });
  $('ova-knapp').addEventListener('click', function () { pip('tryck'); startaOvning(); });
  $('igen').addEventListener('click', startaOvning);
  $('oppna').addEventListener('click', function () { if (M) { pip('tryck'); O = null; oppna({ typ: M.typ, kod: M.kod, koll: M.koll, langd: M.langd, mottaget: true }); } });
  $('text').addEventListener('input', function () { rensa(this, false); raknare(); });
  $('till-val').addEventListener('click', tillValj);
  $('bak-skriv').addEventListener('click', tillSkriv);
  $('bak-valj').addEventListener('click', function () { visa('valj'); });
  document.querySelector('.koder').addEventListener('click', function (e) { var k = e.target.closest('.kodkort'); if (k) { pip('tryck'); valj(k.dataset.typ); } });
  $('ord').addEventListener('input', function () { rensa(this, true); U.ord = this.value; ritaStall(); });
  $('gor').addEventListener('click', gor);
  $('skicka').addEventListener('click', skicka);
  $('kopiera').addEventListener('click', function () { kopiera(); });
  $('prova').addEventListener('click', function () {
    O = null;
    oppna({ typ: U.typ, kod: C.koda(U.typ, U.text, U), koll: C.koll(U.text), langd: C.bokstaver(U.ord).length, eget: true,
      facit: U.typ === 'c' ? { steg: U.steg } : U.typ === 'l' ? { ord: C.bokstaver(U.ord) } : null });
  });
  $('nytt').addEventListener('click', function () { U = null; tillSkriv(); });
  $('vand').addEventListener('click', function () { if (K && !K.lost) lost(); });
  $('losen').addEventListener('input', function () {
    rensa(this, true);
    if (!K || K.lost) return;
    ritaKod();
    var ord = C.bokstaver(this.value);
    if (ord && C.koll(C.losen(K.kod, ord, -1)) === K.koll) return lost();
    if (ord.length >= (K.langd || 3)) {
      rad($('knack-rad'), 'Inte rätt än – prova ett annat ord.', 'nastan');
      if (!K.fel) { K.fel = true; pip('nastan'); }
    } else rad($('knack-rad'), '');
  });
  $('ledtrad').addEventListener('click', ledtrad);
  $('nasta').addEventListener('click', vidare);
  Array.prototype.forEach.call(document.querySelectorAll('[data-hem]'), function (b) { b.addEventListener('click', visaStart); });
  Array.prototype.forEach.call(document.querySelectorAll('.ljudknapp'), function (b) {
    b.addEventListener('click', function () { D.ljud = !D.ljud; spara(); ljudknappar(); if (!D.ljud) ev('sound_off'); else pip('tryck'); });
  });
  window.addEventListener('hashchange', function () { lasLank(); if (M) visaStart(); });

  Array.prototype.forEach.call(document.querySelectorAll('.version'), function (e) { e.textContent = 'Version ' + VERSION + ' · uppdaterad ' + UPPDATERAD; });
  window.__hemligt = function () { return { K: K, O: O, U: U, M: M }; };     // for tests
  ljudknappar(); lasLank(); visaStart();
})();
