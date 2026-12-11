// ikoner.cjs – makes the PNG icons from public/favicon.svg. Run: node ikoner.cjs
// og.png (1200 × 630, for links shared in chats) and kort.png (1200 × 900, the card in the catalogue):
// node ikoner.cjs bilder http://127.0.0.1:8842/   – needs the app served.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const pub = f => path.join(__dirname, 'public', f);
(async () => {
  const b = await chromium.launch();
  if (process.argv[2] !== 'bilder') {
    const svg = fs.readFileSync(pub('favicon.svg'), 'utf8'); const p = await b.newPage();
    for (const [fil, px, fyll] of [['icon-512.png', 512, 0], ['icon-192.png', 192, 0], ['apple-touch-icon.png', 180, 1], ['icon-maskable-512.png', 512, 1]]) {
      await p.setViewportSize({ width: px, height: px });
      // "fyll": a square without rounded corners and with a margin, for iOS and maskable icons
      const s = fyll ? svg.replace('rx="112"', 'rx="0"').replace('<g id="bild">', '<g id="bild" transform="translate(51 51) scale(.8)">') : svg;
      await p.setContent('<style>html,body{margin:0;background:transparent}svg{display:block;width:100vw;height:100vh}</style>' + s);
      await p.screenshot({ path: pub(fil), omitBackground: !fyll });
    }
  } else {
    const url = process.argv[3] || 'http://127.0.0.1:8842/';
    const c = await b.newContext({ viewport: { width: 1200, height: 900 } }); const p = await c.newPage();
    await p.route('**/kotten.js', r => r.fulfill({ body: '' }));
    // a message that has come with a link, the wheel turned a few steps: the game as it looks while you play
    const C = require('./public/chiffer.js'), lank = '#m=' + C.tillLank('c', 'MÖT MIG VID STORA EKEN', { steg: 11 });
    const oppna = async () => {
      await p.goto(url + lank); await p.evaluate(() => localStorage.clear()); await p.reload();
      await p.locator('#oppna').click();
      for (let i = 0; i < 4; i++) await p.locator('#knack-hjul button[data-d="1"]').click();
      await p.waitForTimeout(400);
    };
    await oppna();
    await p.addStyleTag({ content: '.topp,#knack-vad,#knack-rad,#fran,.tva,.hjulknappar{display:none!important}#knack{justify-content:center}#knack .in{max-width:760px;gap:26px}' +
      '.kodtext{font-size:44px!important;text-align:center;padding:22px!important}.hjul svg{width:640px!important}' });
    await p.screenshot({ path: pub('kort.png') });
    await p.setViewportSize({ width: 1200, height: 630 });
    await oppna();
    await p.addStyleTag({ content: '.topp,#knack-vad,#knack-rad,#fran,.tva,.hjulknappar,.kodtext{display:none!important}#knack{justify-content:center}#knack .in{max-width:none;align-items:flex-end;padding:0 70px 0 0}' +
      '.hjul svg{width:500px!important}' +
      'body::before{content:"Hemliga meddelanden";position:fixed;left:70px;top:150px;width:520px;font:900 68px/1.05 system-ui,sans-serif;color:#1F2A37}' +
      'body::after{content:"Du har fått en kod. Kan du knäcka den?";position:fixed;left:70px;top:330px;width:500px;font:500 34px/1.3 system-ui,sans-serif;color:#5B6675}' });
    await p.screenshot({ path: pub('og.png') });
  }
  await b.close();
})();
