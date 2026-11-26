# AnimaLogo

Aplicație educativă în română pentru desktop, telefon și tabletă, cu 36 de animale și insecte. Interfață compactă, jocuri de ascultare, asociere cu habitatul și hrana și exerciții „Ascultă și repetă”.

## Comportament

- Adultul pornește manual indiciul audio.
- Greșeala produce două note blânde și o animație discretă; copilul poate încerca din nou.
- Răspunsul corect produce feedback sonor și steluțe animate.
- Ecranele de joc nu conțin instrucțiuni, saluturi sau încurajări scrise adresate copilului. Feedbackul vizibil folosește simboluri și animații; numele animalelor, onomatopeele și comenzile pentru adult sunt păstrate.
- Jocul trece automat la runda următoare după 1,4 secunde. Nu există buton „Mai departe”.
- Fiecare sesiune păstrează jocul ales. Animalele și pozițiile răspunsurilor se amestecă între runde. Jocurile sunt pe trei pagini fixe, câte cel mult patru carduri, fără scroll pe telefon.
- Butonul „Oprește” este activ numai când se redă audio și oprește atât înregistrările, cât și semnalele sonore.
- Jocurile, ecranul principal și progresul se adaptează la înălțimea ecranului. Catalogul animalelor poate fi derulat.
- Panoul adultului este împărțit în taburi pentru setări, sunete și progres.
- Setările, progresul și modelele audio personalizate se salvează în browser; înregistrările nu sunt încărcate pe un server.
- Aplicația poate fi adăugată pe ecranul principal. După încărcarea și memorarea fișierelor de către service worker, funcționează și offline.

## Dezvoltare

Necesită Node.js 22 sau mai nou. Aplicația este statică și nu are dependențe de runtime.

```sh
npm run dev
npm run build
```

Serverul local: `http://127.0.0.1:3188`.

`npm run build` verifică existența înregistrărilor reale pentru toate cele 36 de animale și generează cache-ul offline cu o versiune derivată din conținutul fișierelor.

## Audio

Sunetele animalelor sunt înregistrări reale, cu proveniență și licență individuală în [audio-manifest.json](public/audio-manifest.json) și [audio-credits.txt](public/audio-credits.txt). Fragmentele sunt scurtate și normalizate. Licențele fiecărui fișier audio rămân aplicabile. Nu sunt necesare servicii sau chei API pentru redare.

Importul de modele audio acceptă maximum 15 MB / 60 secunde. Înregistrarea modelului adultului durează maximum 15 secunde și solicită acces la microfon. Citirea numelor folosește cele 36 de pronunții românești incluse în `public/names`, obținute prin serviciul de pronunție Google Translate. Nu necesită voci sau software instalate pe dispozitiv și nu apelează servicii externe în timpul redării. Proveniența fișierelor este în `public/name-audio-manifest.json`.

## Verificare

```sh
node tests/layout.cjs
npm test
npm run test:anagrams
npm run test:sentences
```

Testele de browser folosesc Playwright și Google Chrome instalat pe PC. Rulează `npm install` înaintea testelor pe un alt calculator. Sunt verificate dimensiunile 320×568, 360×640, 390×844, 412×915, 768×1024, 1366×768 și 844×390, feedbackul, trasarea, avansarea automată și salvarea progresului.

## Publicare

Proiect Vercel: `animalogo`, în echipa `pmcustoms`. Repository: `ianchisionut-ux/animalogo`. Director publicat: `public`. Fișierele de autentificare, `.env*`, `.vercel` și directoarele de cercetare nu sunt incluse în Git.

Ilustrațiile și sigla provin din prima versiune AnimaLogo: sigla furnizată de utilizator și ilustrații generate pentru proiect.

Tema ilustrată comună tuturor ecranelor este în `public/theme.css`. Fundalul, bannerul cu vulpița și pictogramele jocurilor au fost generate pentru această aplicație; detaliile sunt în `public/visual-credits.txt`. Navigarea folosește SVG, iar textul și comenzile rămân elemente HTML accesibile.

## Anagrame și litere

Pagina 3 din Jocuri include Anagrame (ordonarea literelor), Litere lipsă și Anagrame audio (pronunție română inclusă). Se poate apăsa sau trage o literă; tastatura fizică și Backspace sunt suportate. Diacriticele sunt păstrate, iar literele repetate au piese separate. Niciun nivel nu afișează modelul cuvântului sau o imagine sugestivă a animalului, inclusiv după folosirea indiciului ori încheierea rundei.

Adult → Jocuri → Dificultate anagrame:

1. Cuvinte de 3–4 litere; anagramele complete nu au piese suplimentare.
2. Cuvinte de 4–5 litere; anagramele complete nu au piese suplimentare.
3. Cuvinte de 5–7 litere și o piesă suplimentară.
4. Cuvinte de 6–9 litere și două piese suplimentare.
5. Cuvinte de cel puțin 8 litere și patru piese suplimentare.

Grupele de animale sunt păstrate; dacă nu există un cuvânt în interval se aleg lungimile cele mai apropiate. Nivelul rămâne fix în sesiune și este salvat în progres. Primele două niveluri resping imediat o literă greșită; celelalte verifică întregul cuvânt. ✦ completează o literă (rundă asistată), ↶ retrage o piesă, ↺ golește piesele introduse. Literele fixe din Litere lipsă nu se șterg. Nu există limită de timp.

În Litere lipsă există întotdeauna minimum două litere greșite distincte în plus față de literele necesare. Astfel rămân cel puțin trei opțiuni distincte inclusiv pentru ultima literă lipsă, la orice nivel.

## Propoziții

Pe pagina 3 din Jocuri, al patrulea card, Propoziții, deschide două variante:

- Ordinea cuvintelor: ordonarea pieselor pentru a construi un enunț.
- Cuvinte lipsă: alegerea și potrivirea cuvintelor în spațiile libere ale enunțului.

Adult → Jocuri → Nivel propoziții controlează cinci niveluri independente de dificultatea anagramelor:

1. Enunțuri de 3 cuvinte, cu două cuvinte greșite suplimentare.
2. Propoziții de 4–5 cuvinte, cu două cuvinte greșite suplimentare.
3. Propoziții dezvoltate de 5–6 cuvinte, cu două cuvinte greșite suplimentare.
4. Enunțuri de 7–8 cuvinte, cu trei cuvinte greșite suplimentare.
5. Fraze de 9–10 cuvinte, cu patru cuvinte greșite suplimentare.

Baza include 45 de enunțuri în română, câte trei pentru fiecare grupă de animale și nivel, plus 136 de ordini alternative acceptate din aceleași cuvinte. Sunt păstrate diacriticele și identitatea pieselor cu cuvinte repetate. Modelul propoziției rezolvate și imaginile sugestive nu sunt afișate. Cuvintele greșite rămân disponibile, astfel încât și la ultimul spațiu liber există cel puțin două alternative greșite.

Piesele pot fi apăsate sau trase la poziția dorită. ↶ retrage ultima piesă, ↺ golește răspunsul introdus, iar ✦ oferă un indiciu și marchează runda ca asistată. În Cuvinte lipsă, cuvintele fixe rămân pe loc. Banca arată cel mult șase cuvinte pe pagină și are navigare proprie, astfel încât ecranul jocului să încapă pe mobil fără scroll.

Tipul jocului și nivelul rămân aceleași în toată sesiunea și sunt salvate în progres. Repetarea sesiunii păstrează tipul și nivelul acesteia. Feedbackul folosește sunete și animații, iar răspunsul corect trece automat la următoarea rundă.
