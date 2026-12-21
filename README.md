# Jo færre jo bedre

Quiz for to hold med 24 spørgsmål fordelt på seks runder. Færrest point vinder. Programmet har animeret pointafsløring, en pointtavle og automatisk gemning i browseren.

## Spil online

[Åbn Jo færre jo bedre](https://morten112.github.io/jo-faerre-jo-bedre/) i browseren. Værten styrer begge hold fra den samme skærm. Hver browser gemmer sit eget spil.

## Spil offline

[Hent quizzen som én HTML-fil](https://github.com/morten112/jo-faerre-jo-bedre/raw/refs/heads/main/jo-faerre-jo-bedre.html), og åbn den hentede fil i Chrome eller Edge. Den indeholder alle spørgsmål, svar og point og kan bruges offline.

Gemte spil følger den browser og adresse, du spiller på. De flyttes ikke mellem computere eller mellem den hentede fil og den lokale server.

## Start quizzen i VS Code

1. Åbn mappen `my-dashboard` i VS Code, eller åbn projektmappen `jo-faerre-jo-bedre` alene. Du kan også bruge `Mine programmer.code-workspace`.
2. Klik på **Terminal → Run Task…** (Kør opgave).
3. Vælg **Jo færre jo bedre: Start**. Hvis VS Code først beder dig vælge projekt, vælger du **Jo færre jo bedre**.
4. En terminal åbner nederst. Vent, til denne besked vises:

   ```text
   Jo færre jo bedre: http://127.0.0.1:5175
   Stop med Ctrl+C. Genindlæs browseren efter kodeændringer.
   ```

5. Åbn Chrome, Edge eller en anden browser. Skriv **http://127.0.0.1:5175** i adresselinjen, og tryk **Enter**.

Lad terminalen køre, mens du bruger quizzen. Du kan skjule terminalpanelet uden at stoppe serveren.

Du kan også finde startopgaven ved at trykke **Ctrl+Shift+P**, skrive **Tasks: Run Task** og vælge **Jo færre jo bedre: Start**.

## Alternativ: Start med to kommandoer

Åbn **Terminal → New Terminal** i VS Code. Kopiér følgende ind i PowerShell, og tryk Enter:

```powershell
cd "$HOME\my-dashboard\projekter\jo-faerre-jo-bedre"
npm.cmd run dev
```

Den første kommando vælger projektmappen. Tilpas stien, hvis du har gemt projektet et andet sted. Den anden starter serveren.

Åbn derefter **http://127.0.0.1:5175** i browseren.

Projektet kræver Node.js 20 eller nyere med npm. Det bruger ingen eksterne pakker, så du behøver ikke køre `npm install`, starte Python eller bygge projektet først.

## Hvad gør serveren?

Serveren er et lille program, som leverer quizzens HTML, CSS og JavaScript til browseren. Browseren viser brugerfladen og kører selve spillet.

- **VS Code:** Her ligger koden, og herfra starter du serveren.
- **Terminalen:** Her kører serveren, og her vises eventuelle fejl.
- **Browseren:** Her åbner og spiller du quizzen.
- **127.0.0.1:** Betyder din egen computer.
- **5175:** Er porten, som dette projekt bruger. UI test bruger 5174, og Temperaturstyring bruger 5173.

Quizzen er lokal og kræver ingen konto eller internetforbindelse, når Node.js er installeret. Adressen virker kun på den computer, hvor serveren kører. Åbn quizzen gennem adressen ovenfor; et dobbeltklik på `index.html` starter ikke serveren.

## Stop og start igen

1. Klik inde i terminalen, hvor serveren kører.
2. Tryk **Ctrl+C**. Hvis terminalen spørger, om kørslen skal afsluttes, bekræfter du det.
3. Serveren er stoppet, når terminalen igen viser en kommandoprompt, hvor du kan skrive.

Hvis du startede via en VS Code-opgave, kan du også vælge **Terminal → Terminate Task…** og stoppe **Jo færre jo bedre: Start**.

Næste gang starter du den samme opgave igen, eller kører `npm.cmd run dev` fra projektmappen. Genindlæs derefter browserfanen.

Holdnavne, indstillinger og registrerede point gemmes automatisk i samme browser på samme adresse, når browseren tillader lokal lagring. De overlever normalt både genindlæsning og genstart af serveren. Privat browsing, en anden browser eller sletning af browserdata kan betyde, at spillet ikke er gemt der. Lad en pointafsløring blive færdig, før du lukker siden.

## Hvis det ikke virker

| Det du ser | Det du skal gøre |
| --- | --- |
| Browseren siger, at siden ikke kan åbnes | Start serveren, kontrollér at terminalen viser adressen, og åbn præcis `http://127.0.0.1:5175`. |
| Terminalen viser `ENOENT` eller kan ikke finde `package.json` | Du står i den forkerte mappe. Brug den fulde `cd`-kommando ovenfor. |
| Terminalen viser `EADDRINUSE` | Port 5175 er allerede i brug. Prøv først at åbne quizadressen; quizzen kører måske allerede. Hvis du vil genstarte den, stop dens eksisterende terminal med Ctrl+C først. |
| `npm.cmd` eller `node` bliver ikke genkendt | Kontrollér installationen med `node --version` og `npm.cmd --version`. Hvis Node.js mangler, skal det installeres med npm. Åbn derefter VS Code igen. |
| PowerShell klager over `npm.ps1` eller execution policy | Brug `npm.cmd run dev` som vist ovenfor. Det kræver ingen ændring af PowerShell-politikken. |
| Kodeændringer vises ikke | Gem filen i VS Code og genindlæs browseren med Ctrl+R. Denne server genindlæser ikke siden automatisk. Ændringer i selve serverfilen kræver, at du stopper og starter serveren igen. |

## Kort om betjeningen

- Brug pilen på sidemenuen til at vise eller skjule rundernes navne. På små skærme åbner menuknappen øverst til venstre menuen.
- Vælg **Indstillinger → Udseende** og gem for at skifte mellem mørkt og lyst tema. Browseren husker valget og opdaterer andre åbne quizfaner på samme adresse.
- Begge hold deler én søjle med 100 vandrette streger. Søjlen står til højre på brede skærme og over holdene på smalle skærme. Den viser den seneste afsløring for det aktuelle spørgsmål.
- Vælg svar for begge hold, og klik **Afslør point** for ét hold ad gangen. **Vis point nu** springer resten af nedtællingen over.
- Hvert holds svar og point bliver stående ved holdet, når søjlen skifter til det andet hold. **I alt** viser holdets samlede point i spillet.
- **Forkert svar** giver holdet 100 point.
- Brug **Næste spørgsmål** eller runderne i sidepanelet til at gå videre.
- Åbn **Pointtavle** for at se eller rette point. Et tomt felt betyder, at holdet ikke har svaret endnu.
- Åbn **Indstillinger** for at ændre holdnavne, tiden fra 100 til 0 point eller starte et nyt spil. Nedtællingen stopper ved svarets pointtal: høje pointtal afsløres hurtigt, mens lave pointtal tager længere tid. Tempoet falder, jo tættere tælleren kommer på 0.
- **Sådan spiller I** viser reglerne.

## Filer og kontrol

```text
index.html                         Siden, browseren åbner
src/app.js                         Brugerflade og pointafsløring
src/game.js                        Point, spiltilstand og lokal lagring
src/questions.js                   De oprindelige 24 spørgsmål og 961 svar
src/styles.css                     Layout og animationer
src/tokens.css                     Fælles designfarver
scripts/server.mjs                 Den lokale server
tests/game.test.js                 Automatiske tests
reference/nytaarsquiz-2025-original.html  Kopi af den oprindelige quiz
```

Disse kommandoer er til udvikling og er ikke nødvendige for at spille:

```powershell
npm.cmd test
npm.cmd run build
```

Build opretter en kopi til distribution i `dist/`. Efter build kan `npm.cmd run preview` vise den på **http://127.0.0.1:4175**. Til almindelig brug anvender du `npm.cmd run dev` og port **5175**.

Når du udgiver en ny version, skal du også opdatere `jo-faerre-jo-bedre.html` i roden af GitHub-projektet med den nybyggede fil fra `dist/`.
