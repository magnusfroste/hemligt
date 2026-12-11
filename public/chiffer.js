/* chiffer.js – the three codes and the link format. No DOM: works in the browser (window.Chiffer) and in Node.
 *
 * The message lives in the link, after "#m=", so it is never sent to any server. The link holds the
 * coded text and a short check of the real text – never the real text, the number of steps or the password.
 * NOTE: changing the alphabet, the codes or the format breaks links that are already sent. */
(function (root) {
  'use strict';

  var ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZÅÄÖ', N = ABC.length, MAX = 100, MAXORD = 10;

  /* What a message may hold: letters, spaces and . , ! ? – no digits and nothing a link or an address needs. */
  function stada(s) {
    return String(s == null ? '' : s).toUpperCase().replace(/[^A-ZÅÄÖ .,!?]/g, '').replace(/ +/g, ' ').slice(0, MAX);
  }
  function bokstaver(s) { return stada(s).replace(/[^A-ZÅÄÖ]/g, ''); }

  function baklanges(text) { return text.split('').reverse().join(''); }

  /* Every letter moves `steg` places in the alphabet (negative: back again). */
  function caesar(text, steg) {
    var k = ((steg % N) + N) % N, ut = '';
    for (var i = 0; i < text.length; i++) { var p = ABC.indexOf(text[i]); ut += p < 0 ? text[i] : ABC[(p + k) % N]; }
    return ut;
  }

  /* A password: its letters take turns to say how far a letter moves (A = 1 place, B = 2 … Ä = 28, Ö = 1). riktning 1 codes, -1 reads. */
  function losen(text, ord, riktning) {
    var key = bokstaver(ord).slice(0, MAXORD), ut = '', j = 0;
    if (!key) return text;
    for (var i = 0; i < text.length; i++) {
      var p = ABC.indexOf(text[i]);
      if (p < 0) { ut += text[i]; continue; }
      var k = ABC.indexOf(key[j++ % key.length]) % (N - 1) + 1;      // 1–28: never a whole turn
      ut += ABC[(p + riktning * k + 2 * N) % N];
    }
    return ut;
  }

  function koll(text) {               // a short check of the real text (FNV-1a), to know when a code is cracked
    var h = 2166136261, s = stada(text).trim();
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return ((h >>> 0) % 1679616).toString(36);
  }

  function koda(typ, klar, val) {     // typ: b (backwards), c (Caesar, val.steg), l (password, val.ord)
    return typ === 'b' ? baklanges(klar) : typ === 'c' ? caesar(klar, val.steg) : losen(klar, val.ord, 1);
  }
  function las(typ, kod, val) {
    return typ === 'b' ? baklanges(kod) : typ === 'c' ? caesar(kod, -val.steg) : losen(kod, val.ord, -1);
  }

  function b64(s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function ub64(s) { return decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/')))); }

  /* The part of the link after "#m=". */
  function tillLank(typ, klar, val) {
    klar = stada(klar).trim();
    return b64(['1', typ, koda(typ, klar, val), koll(klar), typ === 'l' ? bokstaver(val.ord).slice(0, MAXORD).length : ''].join('|'));
  }
  /* Reads it again; null for anything that is not a message made here. Whatever comes back is cleaned text. */
  function franLank(s) {
    try {
      var d = ub64(String(s)).split('|');
      if (d.length < 4 || d[0] !== '1' || 'bcl'.indexOf(d[1]) < 0 || d[1].length !== 1) return null;
      var kod = d[2];
      if (!kod || kod !== stada(kod) || bokstaver(kod).length < 2 || !/^[0-9a-z]{1,4}$/.test(d[3])) return null;
      var m = { typ: d[1], kod: kod, koll: d[3] };
      if (m.typ === 'l') { m.langd = parseInt(d[4], 10); if (!(m.langd >= 1 && m.langd <= MAXORD)) return null; }
      return m;
    } catch (e) { return null; }
  }

  function steg(kod, k) {             // how many steps a Caesar code was moved (0 if none fits)
    for (var s = 1; s < N; s++) if (koll(caesar(kod, -s)) === k) return s;
    return 0;
  }

  var api = { ABC: ABC, N: N, MAX: MAX, MAXORD: MAXORD, stada: stada, bokstaver: bokstaver, baklanges: baklanges, caesar: caesar,
    losen: losen, koll: koll, koda: koda, las: las, tillLank: tillLank, franLank: franLank, steg: steg };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Chiffer = api;
})(typeof window !== 'undefined' ? window : globalThis);
