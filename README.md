# Hemliga meddelanden

Skriv ett meddelande, gör om det till kod och skicka det som en länk. Den som öppnar länken får
knäcka koden: baklänges (lätt), med kodhjulet (Caesarchiffer) eller med ett lösenord
(Vigenèrechiffer). I Öva knäcker barnet fem koder som blir svårare. Åk 3–6, matematik och teknik
(Lgr22 MA.4-6.2.4, MA.4-6.6.1, TK.4-6.1.2).

Live: https://hemligt.skolappar.org/ (även https://hemligt.shipholm.dev/)

Plain HTML, CSS and JavaScript – no build step, no account, no server, no links out.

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
