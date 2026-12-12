# Hemliga meddelanden

Skriv ett meddelande, gör om det till kod och skicka det som en länk. Mottagaren får knäcka koden – baklänges, med kodhjulet eller med ett lösenord.

![Hemliga meddelanden](public/kort.png)

**Spela:** https://hemligt.skolappar.org · **På Skolappar:** [skolappar.org/app/hemligt](https://www.skolappar.org/app/hemligt) · öppen källkod (MIT)

## Om appen

Skriv ett kort meddelande, välj en kod och skicka det som en länk till en kompis, ett syskon eller mormor. Den som öppnar länken ser bara koden – och får knäcka den.

• Baklänges (lätt): texten är skriven från slutet.
• Kodhjulet (lagom): varje bokstav flyttas lika många steg i alfabetet. Vrid hjulet tills texten går att läsa – samma chiffer som Julius Caesar använde.
• Lösenord (svårt): bara den som kan det hemliga ordet kan läsa.

I Öva knäcker barnet fem koder som blir svårare, med ledtrådar som först visar hur och sedan svaret.

Tryggt: ett meddelande är högst 100 tecken och får bara innehålla bokstäver, mellanslag och . , ! ? – inga siffror och inga länkar. Meddelandet ligger i själva länken och skickas aldrig till Skolappar; inget sparas. Barnet delar länken själv, med enhetens vanliga delning, till någon det redan känner.

Tränar mönster och problemlösning i matematik och säker överföring av information i teknik (Lgr22). Inget konto, ingen reklam.

## Läroplanen

Hemliga meddelanden följer Lgr22 och tränar det här centrala innehållet:

- **Matematik, åk 4–6 – Algebra:** Mönster i talföljder och geometriska mönster samt hur de konstrueras, beskrivs och uttrycks. (MA.4-6.2.4)
- **Matematik, åk 4–6 – Problemlösning:** Strategier för att lösa matematiska problem i elevnära situationer. (MA.4-6.6.1)
- **Teknik, åk 4–6 – Teknik, människa, samhälle och miljö:** Möjligheter, risker och säkerhet vid teknikanvändning i vardagen, till exempel vid användning av elektricitet och vid överföring av information i digitala miljöer. (TK.4-6.1.2)

## Om Skolappar

Hemliga meddelanden är en av apparna på [Skolappar](https://www.skolappar.org) – enkla pedagogiska appar som föräldrar bygger för att göra lärande tillgängligt för alla barn. Apparna följer svensk läroplan (Lgr22), är gratis att använda och är öppen källkod. Hemliga meddelanden körs på [Shipholm](https://shipholm.com), som driftar appar på servrar i EU.

## How a message travels

The message is in the link itself, after `#m=` – the part of an address a browser never sends to a
server. Nothing is stored and nothing is sent by the app; the child shares the link with the
device's own share sheet. The link holds the coded text and a short check of the real text – never
the real text, the number of steps or the password.

A message may hold at most 100 characters: letters, spaces and `. , ! ?`. No digits and nothing an
address needs. Text from a link is cleaned the same way and only ever written as text
(`textContent`), and a link that is not a message made here is ignored.

## Files

- `public/chiffer.js` – the three codes and the link format. No DOM, also runs in Node.
  **Changing the alphabet, the codes or the format breaks links that are already sent.**
- `public/app.js` – the screens, the code wheel, hints (first how, then the answer; a received
  password is never given away), the practice round. `VERSION`/`UPPDATERAD` at the top must match
  the two `skolappar:*` meta tags in `index.html`. `localStorage` key `hemligt:v1` (sound, best stars).
- `public/ovningar.js` – the practice messages and the riddles for the passwords.
- `ikoner.cjs` – icons from `favicon.svg`; `node ikoner.cjs bilder <url>` makes `og.png` and `kort.png`.
- `verify.cjs` – writes, sends, opens and cracks all three codes on five screens in a real browser.

## Try it and check it

```bash
cd public && python3 -m http.server 8842
```

```bash
node verify.cjs http://127.0.0.1:8842/
```

## Publishing

A static site on Shipholm (`public/` is the site; `Dockerfile` + `deploy/nginx.conf` serve it when
it is built from the repository). Follows the build guide of skolappar.org: the top-left corner is
left to Kotten, events through `window.skolappar.event`, no voice (the readers are 9–12).

## Bygg en egen app

Koppla din AI-agent (Claude, ChatGPT, Cursor med flera) till `https://www.skolappar.org/mcp`. Agenten får byggguiden, färdiga startmallar, maskoten Kotten och kontrollerna, och den skickar in den färdiga appen för granskning.

Appen kan publiceras var som helst med en publik https-adress. [Shipholm](https://shipholm.com) är gjort för det: agenten publicerar i ett steg, varje push till `main` blir en ny version och appen körs i Europa.

## Licens

Koden är öppen källkod under MIT-licensen – se [LICENSE](LICENSE).
