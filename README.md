# AnimaLogo

Aplicație educativă în română pentru desktop, telefon și tabletă, cu 36 de animale și insecte. Interfață compactă, jocuri de ascultare, asociere cu habitatul și hrana și exerciții „Ascultă și repetă”.

## Comportament

- Adultul pornește manual indiciul audio.
- Greșeala produce două note blânde și o animație discretă; copilul poate încerca din nou.
- Răspunsul corect produce feedback sonor și steluțe animate.
- Ecranele de joc nu conțin instrucțiuni, saluturi sau încurajări scrise adresate copilului. Feedbackul vizibil folosește simboluri și animații; numele animalelor, onomatopeele și comenzile pentru adult sunt păstrate.
- Jocul trece automat la runda următoare după 1,4 secunde. Nu există buton „Mai departe”.
- Fiecare sesiune păstrează jocul ales. Animalele și pozițiile răspunsurilor se amestecă între runde. Jocurile sunt pe patru pagini fixe, câte cel mult patru carduri, fără scroll pe telefon.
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
npm run test:advanced
npm run test:play
npm run test:search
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

Pe pagina 3 din Jocuri, al patrulea card, Propoziții, deschide jocurile de lucru cu enunțuri:

- Ordinea cuvintelor: ordonarea pieselor pentru a construi un enunț.
- Cuvinte lipsă: alegerea și potrivirea cuvintelor în spațiile libere ale enunțului.
- Limbaj avansat: acces la corectare, înțelegerea sensului și ordonarea poveștilor.

Adult → Jocuri → Nivel propoziții controlează cinci niveluri independente de dificultatea anagramelor:

1. Enunțuri de 3 cuvinte, cu două cuvinte greșite suplimentare.
2. Propoziții de 4–5 cuvinte, cu două cuvinte greșite suplimentare.
3. Propoziții dezvoltate de 5–6 cuvinte, cu două cuvinte greșite suplimentare.
4. Enunțuri de 7–8 cuvinte, cu trei cuvinte greșite suplimentare.
5. Fraze de 9–10 cuvinte, cu patru cuvinte greșite suplimentare.

Baza include 45 de enunțuri în română, câte trei pentru fiecare grupă de animale și nivel, plus 136 de ordini alternative acceptate din aceleași cuvinte. Sunt păstrate diacriticele și identitatea pieselor cu cuvinte repetate. Modelul propoziției rezolvate și imaginile sugestive nu sunt afișate. Cuvintele greșite rămân disponibile, astfel încât și la ultimul spațiu liber există cel puțin două alternative greșite.

Piesele pot fi apăsate sau trase la poziția dorită. ↶ retrage ultima piesă, ↺ golește răspunsul introdus, iar ✦ oferă un indiciu și marchează runda ca asistată. În Cuvinte lipsă, cuvintele fixe rămân pe loc. Banca arată cel mult șase cuvinte pe pagină și are navigare proprie, astfel încât ecranul jocului să încapă pe mobil fără scroll.

Tipul jocului și nivelul rămân aceleași în toată sesiunea și sunt salvate în progres. Repetarea sesiunii păstrează tipul și nivelul acesteia. Feedbackul folosește sunete și animații, iar răspunsul corect trece automat la următoarea rundă.

## Limbaj avansat

Acces: pagina 3 din Jocuri → Propoziții → Limbaj avansat. Baza include 65 de exerciții originale în română: 25 pentru Corectare, 25 pentru Sensul potrivit și 15 pentru Firul poveștii. Exercițiile sunt incluse în aplicație și nu necesită instalări suplimentare pe dispozitiv.

Adult → Jocuri → Nivel limbaj avansat alege cinci niveluri independente de anagrame și propoziții:

- Corectare: identificarea cuvântului greșit și alegerea formei corecte dintre alternative. Nivelurile 1–5 au, respectiv, 1, 1, 2, 2 și 3 greșeli de acord sau conjugare.
- Sensul potrivit: alegerea răspunsului susținut de context, de la informații concrete la cauză, contrast și inferențe. Primele trei niveluri oferă trei opțiuni; nivelul 4 oferă patru, iar nivelul 5 oferă cinci.
- Firul poveștii: ordonarea unor enunțuri legate prin cauză și succesiune. Nivelurile 1–5 au, respectiv, 3, 3, 4, 4 și 5 pași, plus două enunțuri greșite care rămân alternative până la ultima alegere.

În Firul poveștii, pozițiile cronologiei sunt numerotate, iar textul pasului selectat este revăzut separat, câte un enunț odată. Piesele pot fi apăsate sau trase; ↶ retrage ultima piesă, iar ↺ golește ordinea introdusă. Banca arată două enunțuri pe pagină; ultima pagină se suprapune atunci când este necesar pentru a păstra cel puțin două variante active la vedere pe durata rundei.

Nu se afișează o propoziție-model rezolvată sau o fotografie sugestivă. Tipul jocului și nivelul avansat rămân fixe în sesiune, sunt salvate în progres și sunt păstrate la repetarea sesiunii. Răspunsurile au feedback sonor și animat, iar runda corectă avansează automat în același joc.

## Jocuri cu mecanici noi

Pagina 4/4 din Jocuri include Cuvinte ascunse, Coșuri de cuvinte și Toba silabelor. Selectorul de dificultate din antetul acestei pagini (`play-level`) oferă cinci niveluri independente de celelalte jocuri. Nivelul ales este copiat în sesiune ca `playLevel`, rămâne fix între runde, este salvat în progres și este păstrat la repetarea sesiunii. Cardurile meniului rămân în ordine fixă.

### Cuvinte ascunse

Numele animalelor se găsesc prin trasarea unei linii în grila de litere. Sunt suportate tragerea cu degetul sau mouse-ul, alegerea celor două capete prin apăsare și selectarea de la tastatură. Diacriticele românești sunt păstrate în forma NFC.

Cele cinci niveluri cresc dimensiunea grilei, lungimea și numărul cuvintelor, apoi adaugă direcții diagonale și sensuri inverse. Grila se adaptează grupei de animale alese; când aceasta nu are suficiente denumiri scurte, intervalul de lungimi este lărgit pentru a păstra cel puțin două ținte. Orice apariție validă a unui cuvânt, inclusiv una în sens invers, este acceptată. Nu este afișat un traseu-model înainte de găsirea cuvântului.

### Coșuri de cuvinte

Jocul include 15 seturi de sortare, câte trei pentru fiecare nivel. Piesele sunt apăsate sau trase în unul dintre cele trei coșuri; toate coșurile rămân alegeri reale pentru fiecare piesă.

1. Animale, plante și obiecte.
2. Persoane, animale și plante.
3. Ființe, acțiuni și însușiri.
4. Forme verbale la trecut, prezent și viitor.
5. Conectori care exprimă cauză, consecință și contrast.

Seturile de sortare formează o bază de limbaj independentă de filtrul grupelor de animale.

### Toba silabelor

Adultul pornește manual numele înregistrate în română. După ascultare, bătăile sunt introduse prin apăsarea tobei sau prin tasta Space. ↶ retrage ultima bătaie, iar ↺ golește numărul introdus. Apăsările au un sunet de percuție discret; răspunsul nu se verifică automat în timpul bătăilor.

- Nivelurile 1–2: un nume de animal.
- Nivelurile 3–4: două nume, cu numărul de silabe cumulat.
- Nivelul 5: trei nume, cu numărul de silabe cumulat.

Pot fi introduse cel mult 12 bătăi. Butonul ✓ verifică răspunsul; greșeala păstrează runda pentru corectare, iar răspunsul corect permite avansarea automată. Silabele sunt curatoriate pentru cele 36 de denumiri din aplicație, în `public/rhythm-data.js`; numărul nu este dedus automat prin simpla numărare a vocalelor și nu reprezintă o evaluare automată a pronunției copilului.

Pronunțiile sunt incluse offline. Butonul Oprește, părăsirea jocului și dezactivarea sunetului anulează redarea în curs și fragmentele următoare. Filtrul grupelor de animale se aplică atât grilei de cuvinte, cât și tobei; selecția este adaptată lungimilor sau numărului de silabe disponibile în grupă.
