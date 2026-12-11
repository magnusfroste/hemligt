// verify.cjs – plays the app in a real browser on five screens. Run: node verify.cjs [url]
// (serve public/ first: cd public && python3 -m http.server 8842). Screenshots go to SHOTS (default ./shots).
const { chromium, devices } = require('playwright'); const fs = require('fs'); const path = require('path');
const URL = process.argv[2] || 'http://127.0.0.1:8842/';
const SHOTS = process.env.SHOTS || path.join(__dirname, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
const C = require('./public/chiffer.js');
const SKARMAR = [
  ['telefon', devices['iPhone 13']],
  ['liten-telefon', { viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true }],
  ['ipad-staende', devices['iPad (gen 7)']],
  ['ipad-liggande', devices['iPad (gen 7) landscape']],
  ['dator', { viewport: { width: 1024, height: 768 } }],
];
let fel = 0, koll = 0;
function ok(v, vad) { koll++; if (!v) { fel++; console.log('  FEL:', vad); } }

async function skarm(p, var_, under) {   // Kotten's corner empty, nothing outside sideways, every button big enough
  const r = await p.evaluate(() => {
    const ut = [], sma = [], utanfor = [];
    for (const e of document.querySelectorAll('button, img, h1, h2, p, span, label, summary, a, input, textarea, svg')) {
      if (!e.offsetParent && getComputedStyle(e).position !== 'fixed') continue;
      const b = e.getBoundingClientRect(); if (!b.width || !b.height) continue;
      const namn = e.tagName + '#' + e.id + '.' + String(e.className.baseVal == null ? e.className : '').split(' ')[0];
      if (b.left < 80 && b.top < 80 && b.right > 0 && b.bottom > 0) ut.push(namn + ' ' + Math.round(b.left) + ',' + Math.round(b.top));
      if (/BUTTON|INPUT|TEXTAREA|SUMMARY/.test(e.tagName)) {
        if (Math.min(b.width, b.height) < 44) sma.push(namn + ' ' + Math.round(b.width) + '×' + Math.round(b.height));
        if (b.bottom > innerHeight + 1) utanfor.push(namn);
      }
      if (b.left < -1 || b.right > innerWidth + 1) utanfor.push(namn + ' (sidled)');
    }
    return { ut, sma, utanfor, bredd: document.documentElement.scrollWidth > innerWidth + 1 };
  });
  ok(!r.ut.length, var_ + ': hörnet uppe till vänster är inte tomt: ' + r.ut.join(' | '));
  ok(!r.bredd, var_ + ': sidan rullar i sidled');
  ok(!r.sma.length, var_ + ': för små: ' + r.sma.join(' | '));
  const ute = r.utanfor.filter(n => !(under && !/sidled/.test(n)));
  ok(!ute.length, var_ + ': utanför skärmen: ' + ute.join(' | '));
}

// the files themselves
(function () {
  const pub = path.join(__dirname, 'public'), las = f => fs.readFileSync(path.join(pub, f), 'utf8');
  const html = las('index.html'), app = las('app.js');
  const v = (/VERSION = (\d+), UPPDATERAD = '([\d-]+)'/.exec(app) || []);
  ok(html.includes('name="skolappar:version" content="' + v[1] + '"') && html.includes('name="skolappar:updated" content="' + v[2] + '"'), 'version och datum ska vara samma i app.js och index.html');
  ok(html.includes('<link rel="canonical" href="https://hemligt.skolappar.org/">') && html.includes('content="https://hemligt.skolappar.org/og.png"'), 'canonical och og:image med hela adresser');
  const allt = ['index.html', 'app.js', 'chiffer.js', 'ovningar.js'].map(las).join('\n');
  ok(!/speechSynthesis|SpeechSynthesisUtterance/.test(allt), 'ingen talsyntes');
  ok(!/innerHTML\s*=\s*[^'"]*\b(text|kod|M\.|K\.|U\.)/.test(app), 'text från en länk skrivs aldrig som HTML');
  ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket/.test(allt), 'appen skickar ingenting någonstans');
  const ut = (allt.match(/https?:\/\/[^\s"'<>)]+/g) || []).filter(u => !/^https:\/\/(hemligt\.skolappar\.org|www\.skolappar\.org\/kotten\.js|www\.skolappar\.org\/app\/hemligt)/.test(u));
  ok(!ut.length, 'inga adresser ut ur appen (utom sidan i katalogen): ' + ut.join(' '));
  global.window = {}; require(path.join(pub, 'ovningar.js')); const O = window.OVNINGAR; delete global.window;
  for (const t of [...O.b, ...O.c, ...O.l.map(x => x.text)]) ok(t === C.stada(t).trim() && t.length <= 44, 'övningstexten ska vara ren och kort: ' + t);
  for (const x of O.l) ok(/^[A-ZÅÄÖ]{3,10}$/.test(x.ord) && x.gata, 'lösenord med gåta: ' + x.ord);
  for (const f of ['favicon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'og.png', 'kort.png', 'site.webmanifest', 'kotten-jublar.svg'])
    ok(fs.existsSync(path.join(pub, f)), 'filen finns: ' + f);
})();

const hjulTill = async (p, id, steg) => { for (let i = 0; i < steg; i++) await p.locator('#' + id + ' button[data-d="1"]').click(); };
const lankI = p => p.evaluate(() => window.__hemligt().U.lank);

(async () => {
  const b = await chromium.launch();
  for (const [namn, opt] of SKARMAR) {
    const c = await b.newContext(opt); await c.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    const errs = [], ute = new Set();
    const ny = async () => {
      const p = await c.newPage();
      p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
      p.on('request', q => { if (!q.url().startsWith(URL) && !/kotten\.js/.test(q.url())) ute.add(q.url()); });
      await p.route('**/kotten.js', r => r.fulfill({ body: '', contentType: 'application/javascript' }));
      await p.addInitScript(() => { window.__ev = []; window.skolappar = { event(n, v) { window.__ev.push(v == null ? n : n + ':' + v); } }; });
      return p;
    };
    const p = await ny();
    await p.goto(URL, { waitUntil: 'networkidle' });
    await skarm(p, namn + ' start', true);
    ok(await p.locator('.vuxen').evaluate(e => !e.open), namn + ': vuxenrutan ska vara hopfälld');
    ok(await p.locator('#fatt').isHidden(), namn + ': inget meddelande utan länk');
    ok(/Version 2 · uppdaterad 2026-12-11/.test(await p.locator('.fot.version').textContent()), namn + ': versionen syns');
    await p.screenshot({ path: path.join(SHOTS, namn + '-start.png') });

    // write a message in each of the three codes, open the link in a new page, crack it
    const FALL = [
      { typ: 'b', skrivet: 'Hej! Ring 070-123 45 67 eller http://x.se/a?b=1 <b>nu</b>', klar: 'HEJ! RING ELLER HTTPX.SEA?B BNUB' },
      { typ: 'c', skrivet: 'möt mig vid stora eken, åsa.', klar: 'MÖT MIG VID STORA EKEN, ÅSA.', steg: 7 },
      { typ: 'l', skrivet: 'Skatten är gömd under sängen!', klar: 'SKATTEN ÄR GÖMD UNDER SÄNGEN!', ord: 'Räv' },
    ];
    for (const f of FALL) {
      const v = namn + ' kod ' + f.typ;
      await p.goto(URL, { waitUntil: 'networkidle' });
      await p.locator('#skriv-knapp').click();
      await skarm(p, v + ' skriv');
      ok(await p.locator('#till-val').isDisabled(), v + ': Nästa väntar på text');
      await p.locator('#text').fill(f.skrivet);
      ok(!/[0-9:\/<>=-]/.test(await p.locator('#text').inputValue()), v + ': siffror och länktecken tas bort: ' + await p.locator('#text').inputValue());
      if (f.typ === 'b') await p.screenshot({ path: path.join(SHOTS, namn + '-skriv.png') });
      await p.locator('#till-val').click();
      await skarm(p, v + ' välj');
      ok(await p.evaluate(() => window.__hemligt().U.text) === f.klar, v + ': texten städas: ' + await p.evaluate(() => window.__hemligt().U.text));
      if (f.typ === 'c') await p.screenshot({ path: path.join(SHOTS, namn + '-valj.png') });
      await p.locator('.kodkort[data-typ="' + f.typ + '"]').click();
      if (f.typ !== 'b') {
        await skarm(p, v + ' ställ', true);
        ok(await p.locator('#gor').isDisabled(), v + ': länken väntar på hjulet eller lösenordet');
        if (f.typ === 'c') await hjulTill(p, 'stall-hjul', f.steg); else await p.locator('#ord').fill(f.ord + '7!');
        ok(await p.locator('#stall-text').textContent() === C.koda(f.typ, f.klar, { steg: f.steg, ord: f.ord }), v + ': koden visas medan man ställer in');
        await p.screenshot({ path: path.join(SHOTS, namn + '-stall-' + f.typ + '.png') });
        await p.locator('#gor').click();
      }
      await skarm(p, v + ' dela', true);
      const lank = await lankI(p), m = C.franLank(lank.split('#m=')[1]);
      ok(lank.startsWith('https://hemligt.skolappar.org/#m=') && m && m.typ === f.typ, v + ': länken går att läsa');
      ok(m && m.kod !== f.klar && m.koll === C.koll(f.klar), v + ': länken har koden, inte texten');
      ok(!Buffer.from(lank.split('#m=')[1], 'base64url').toString().includes(f.klar) && !(f.ord && Buffer.from(lank.split('#m=')[1], 'base64url').toString().includes(C.bokstaver(f.ord))), v + ': varken texten eller lösenordet finns i länken');
      await p.locator('#kopiera').click();
      await p.waitForFunction(() => document.getElementById('dela-rad').textContent.length > 0);
      if (f.typ === 'l') await p.screenshot({ path: path.join(SHOTS, namn + '-dela.png') });
      // "Prova själv" and back again
      await p.locator('#prova').click();
      ok(await p.locator('#knack').isVisible() && await p.locator('#fran').isHidden(), v + ': prova själv öppnar koden');
      await p.locator('#ledtrad').click(); await p.locator('#ledtrad').click().catch(() => {});
      if (f.typ !== 'l' || true) ok(await p.locator('#knack-text.lost').count() === 1 && await p.locator('#knack-text').textContent() === f.klar, v + ': två ledtrådar löser den egna koden');
      await p.locator('#nasta').click();
      ok(await p.locator('#dela').isVisible(), v + ': tillbaka till länken');

      // the one who gets the link
      const q = await ny();
      await q.goto(URL + lank.slice(lank.indexOf('#')), { waitUntil: 'networkidle' });
      ok(await q.locator('#fatt').isVisible(), v + ': mottagaren ser att ett meddelande har kommit');
      await skarm(q, v + ' fått', true);
      if (f.typ === 'b') await q.screenshot({ path: path.join(SHOTS, namn + '-fatt.png') });
      await q.locator('#oppna').click();
      await skarm(q, v + ' knäck', true);
      ok(await q.locator('#fran').isVisible(), v + ': det står vem som skrivit texten');
      ok(await q.locator('#knack-text').textContent() === m.kod, v + ': koden visas');
      ok(!(await q.content()).includes(f.klar), v + ': den riktiga texten finns inte på sidan före lösningen');
      await q.screenshot({ path: path.join(SHOTS, namn + '-knack-' + f.typ + '.png') });
      if (f.typ === 'b') await q.locator('#vand').click();
      if (f.typ === 'c') {
        await hjulTill(q, 'knack-hjul', f.steg - 1);
        ok(await q.locator('#knack-text.lost').count() === 0, v + ': fel antal steg löser inte');
        await q.locator('#ledtrad').click();
        ok(/är egentligen/.test(await q.locator('#knack-rad').textContent()), v + ': ledtråden visar en bokstav');
        await hjulTill(q, 'knack-hjul', 1);
      }
      if (f.typ === 'l') {
        await q.locator('#losen').fill('SOL');
        ok(await q.locator('#knack-text.lost').count() === 0 && /Inte rätt/.test(await q.locator('#knack-rad').textContent()), v + ': fel lösenord löser inte');
        await q.locator('#ledtrad').click(); await q.locator('#ledtrad').click();
        ok(/har 3 bokstäver/.test(await q.locator('#knack-rad').textContent()) && await q.locator('#knack-text.lost').count() === 0, v + ': ledtråden ger aldrig bort lösenordet');
        await q.locator('#losen').fill('räv');
      }
      ok(await q.locator('#knack-text.lost').count() === 1 && await q.locator('#knack-text').textContent() === f.klar, v + ': rätt text när koden är knäckt: ' + await q.locator('#knack-text').textContent());
      ok(await q.locator('#nasta').isVisible() && await q.locator('#ledtrad').isHidden(), v + ': vidare med en knapp');
      ok(!(await q.evaluate(() => location.hash)), v + ': länken töms när koden är knäckt');
      await skarm(q, v + ' knäckt', true);
      await q.screenshot({ path: path.join(SHOTS, namn + '-knackt-' + f.typ + '.png') });
      const ev = await q.evaluate(() => window.__ev);
      ok(ev[0] === 'round_start' && ev.includes('round_done:' + (f.typ === 'b' ? 100 : 60)), v + ': händelser: ' + ev.join(' '));
      await q.locator('#nasta').click();
      ok(await q.locator('#skriv').isVisible(), v + ': svara med ett eget');
      await q.close();
    }

    // the wheel can be dragged with a finger
    await p.goto(URL, { waitUntil: 'networkidle' });
    await p.locator('#skriv-knapp').click(); await p.locator('#text').fill('HEJ HEJ'); await p.locator('#till-val').click(); await p.locator('.kodkort[data-typ="c"]').click();
    const r = await p.locator('#stall-hjul svg').boundingBox(), cx = r.x + r.width / 2, cy = r.y + r.height / 2, R = r.width * 0.33;
    await p.mouse.move(cx, cy - R); await p.mouse.down();
    for (let a = 0; a <= 60; a += 6) await p.mouse.move(cx - R * Math.sin(a * Math.PI / 180), cy - R * Math.cos(a * Math.PI / 180));
    await p.mouse.up();
    const s = await p.evaluate(() => window.__hemligt().U.steg);
    ok(s === 5, namn + ': hjulet dras fem steg åt vänster med 60 grader: ' + s);
    ok(await p.locator('#stall-text').textContent() === C.caesar('HEJ HEJ', 5), namn + ': texten följer hjulet');

    // links that are not messages
    for (const skrap of ['#m=abc', '#m=', '#m=' + Buffer.from('1|c|<img src=x onerror=alert(1)>|abcd|').toString('base64url'), '#m=' + Buffer.from('1|b|RING 0701234567|ab|').toString('base64url'), '#annat', '#m=%%%']) {
      await p.goto(URL + skrap, { waitUntil: 'networkidle' }); await p.reload({ waitUntil: 'networkidle' });
      ok(await p.locator('#fatt').isHidden() && await p.locator('#start').isVisible(), namn + ': skräplänk visar bara startsidan: ' + skrap.slice(0, 20));
    }

    // practice: five codes, the first with hints, the rest without
    await p.goto(URL, { waitUntil: 'networkidle' });
    await p.locator('.ljudknapp').first().click();
    await p.locator('#ova-knapp').click();
    for (let i = 0; i < 5; i++) {
      const K = await p.evaluate(() => { const s = window.__hemligt(); return { typ: s.K.typ, facit: s.K.facit, n: s.O.uppg.length, text: s.O.uppg[s.O.i].text }; });
      ok(K.n === 5 && K.typ === 'bcccl'[i], namn + ' öva ' + i + ': rätt sorts kod');
      ok(await p.locator('#steg').textContent() === (i + 1) + ' av 5', namn + ' öva: steg');
      await skarm(p, namn + ' öva ' + i, true);
      if (i === 0) { await p.locator('#ledtrad').click(); ok(/höger till vänster/.test(await p.locator('#knack-rad').textContent()), namn + ': första ledtråden säger hur'); await p.locator('#ledtrad').click(); }
      else if (K.typ === 'c') await hjulTill(p, 'knack-hjul', K.facit.steg);
      else { await p.screenshot({ path: path.join(SHOTS, namn + '-ova-losen.png') }); await p.locator('#losen').fill(K.facit.ord); }
      ok(await p.locator('#knack-text.lost').count() === 1 && await p.locator('#knack-text').textContent() === K.text, namn + ' öva ' + i + ': löst');
      if (i === 2) await p.screenshot({ path: path.join(SHOTS, namn + '-ova-hjul.png') });
      await p.locator('#nasta').click();
    }
    ok(await p.locator('#slut').isVisible(), namn + ': resultatet visas');
    ok(await p.locator('#stjarnor').textContent() === '★★☆', namn + ': fyra av fem utan ledtråd ger två stjärnor: ' + await p.locator('#stjarnor').textContent());
    await skarm(p, namn + ' slut', true);
    await p.screenshot({ path: path.join(SHOTS, namn + '-slut.png') });
    const ev = await p.evaluate(() => window.__ev);
    ok(ev.join(' ') === 'sound_off round_start level:1 hint hint level:2 level:3 round_done:80', namn + ': händelser i öva: ' + ev.join(' '));
    await p.locator('[data-hem]:visible').click();
    ok(await p.locator('#basta').textContent() === '★★', namn + ': bästa resultatet syns på startsidan');
    ok(!errs.length, namn + ': fel i konsolen: ' + errs.join(' | '));
    ok(!ute.size, namn + ': appen hämtar inget utanför sig själv: ' + [...ute].join(' '));
    console.log(namn, 'klar');
    await c.close();
  }
  await b.close();
  console.log(fel ? fel + ' FEL av ' + koll + ' kontroller' : koll + ' kontroller, alla rätt');
  process.exit(fel ? 1 : 0);
})();
