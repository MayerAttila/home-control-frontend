# Home Control Frontend

Közös React, TypeScript, Vite, Tailwind és TanStack Query felület a [Home Control](https://github.com/MayerAttila/home-control) klienseihez. A forrás a desktop 624177b verziójából származik. A korábbi fájltörténet a [desktop repóban](https://github.com/MayerAttila/home-control-desktop/tree/624177b/src) maradt.

## Önálló használat

Node.js 24+ és npm szükséges. A repó gyökerében futtasd az `npm ci` parancsot.

- `npm run dev` – böngészős előnézet helyi Vite-szerverrel.
- `npm run build` – önálló webes build a dist könyvtárban.
- `npm run build:desktop` – Electronhoz csomagolható build a dist-desktop könyvtárban.
- `npm test` – mikrofonjelszint-teszt.
- `npm run test:web` – Chrome-próba 1280 és 390 képpont szélességen. Helyben telepített Chrome szükséges, Edge esetén állítsd a CHROME_CHANNEL értékét msedge-re.

A böngészős Áttekintés csak olvasható, jelölt tesztadatokkal működik. Nincs élő webes bejelentkezés, eszközvezérlés vagy lejátszás. A webes változatba ne kerüljön szerverkulcs.

## Desktop

A parent rekurzív klónozása után a clients/desktop könyvtárban futtasd az `npm ci`, majd az `npm run dev` parancsot. A fejlesztői szerver a közös frontend gyökeréből indul. A desktop build közvetlenül a clients/desktop/dist mappába készül. A fejlesztői kliens és a telepített alkalmazás ugyanazt a forrást használja.

A src/platform.ts az Electron preload és a böngészős előnézet közti határ. A desktop IPC-kódja, hitelesítési adatai és a helyi szolgáltatások indítása az Electron repóban maradnak.
