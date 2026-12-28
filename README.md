# Home Control Frontend

Közös React, TypeScript, Vite, Tailwind és TanStack Query felület a [Home Control](https://github.com/MayerAttila/home-control) klienseihez. A forrás a desktop 624177b verziójából származik. A korábbi fájltörténet a [desktop repóban](https://github.com/MayerAttila/home-control-desktop/tree/624177b/src) maradt.

## Önálló használat

Node.js 24+ és npm szükséges. A repó gyökerében futtasd az `npm ci` parancsot.

- `npm run dev` – interaktív demó, alapértelmezésben a http://127.0.0.1:5174 címen.
- `npm run build` – önálló webes build a dist könyvtárban.
- `npm run build:desktop` – Electronhoz csomagolható build a dist-desktop könyvtárban.
- `npm test` – mikrofonjelszint-teszt.
- `npm run test:web` – Chrome-próba 1280 és 390 képpont szélességen. Helyben telepített Chrome szükséges, Edge esetén állítsd a CHROME_CHANNEL értékét msedge-re.

## Böngésző és API

A demó szimulált tévét, időjárást, tárhelytől független mintakatalógust és memóriában tárolt kívánságlistát használ. A demó nem vezérel valódi eszközöket. Az npm run build:demo kimenete a dist-demo könyvtár.

Az npm run build az azonos eredetről elérhető /api/v1 útvonalakat használó webes felületet állítja elő. A szerveroldali munkamenetek és a privát HTTPS-telepítés külön fázis. A helyi fejlesztői közvetítő kizárólag saját, megbízható gépen használható. Minden helyi folyamat, amely eléri és utánozza a böngésző kéréseit, a beállított API jogosultságaival rendelkezhet. Ne továbbítsd a portot másik gépre.

Működő API-val vagy a Jetsonra vezető helyi SSH-alagúttal PowerShell 7-ben a következőképpen indítható.

```powershell
$env:HC_API_URL = "http://127.0.0.1:8780"
$env:HC_API_TOKEN = Read-Host -MaskInput
npm run web:local
```

A http://127.0.0.1:4180 helyi kiszolgáló a hozzáférési kulcsot csak a szerveroldalon használja. Indulásonként új kliensazonosítót generál, ezért újraindítás után a Jellyfin-profil újbóli kapcsolása szükséges lehet. A demó és a valódi API külön buildet használ. Hálózati hiba esetén az élő kliens nem vált át szimulált vezérlésre.

Az npm run test:http a teljes böngészős útvonalat ellenőrzi helyi tesztkiszolgálóval. A teszt több részletben feltölt egy fájlt, ellenőrzi a videó Range válaszát és a bizonytalan letöltésindítás utáni listafrissítést. Az import alatt hagyd nyitva a lapot. Az eredeti fájl a gépeden marad.

## Desktop

A parent rekurzív klónozása után a clients/desktop könyvtárban futtasd az `npm ci`, majd az `npm run dev` parancsot. A fejlesztői szerver a közös frontend gyökeréből indul. A desktop build közvetlenül a clients/desktop/dist mappába készül. A fejlesztői kliens és a telepített alkalmazás ugyanazt a forrást használja.

A src/platform.ts az Electron preload és a böngészős előnézet közti határ. A desktop IPC-kódja, hitelesítési adatai és a helyi szolgáltatások indítása az Electron repóban maradnak.
