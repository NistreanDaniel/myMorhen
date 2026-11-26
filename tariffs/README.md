# Tabelul de tarife (Moldova)

Aplicația sugerează prețul pe unitate din `src/data/tariffs.json` (copia inclusă în aplicație) sau,
dacă e configurat, dintr-un JSON public la `app.json → expo.extra.tariffsUrl` (citit o dată la 24h).
Se folosește tabelul cu `updatedAt` mai nou. Nimic nu se aplică automat — utilizatorul apasă „Folosește”.

## Cum actualizezi
1. Când ANRE aprobă un tarif nou, adaugă un rând nou (nu-l modifica pe cel vechi):
   - `price` exact ca în sursa oficială, cu `vatIncluded` corect;
   - `vatRate` doar dacă cota TVA e confirmată dintr-o sursă (altfel `null` — aplicația afișează „fără TVA”);
   - `effectiveFrom` = data intrării în vigoare; `null` cât timp e doar aprobat (nepublicat în Monitorul Oficial);
   - `source` (nr. hotărârii) și `sourceUrl` (anre.md, site-ul furnizorului, legis.md).
2. Mărește `updatedAt`.
3. Validează: `npx tsc --noEmit` (schema e în `src/data/tariffs.schema.ts`).
4. Dacă folosești URL-ul remote, publică fișierul (de ex. într-un repo GitHub public, URL `raw`) —
   aplicațiile îl preiau fără update. Altfel, fișierul local ajunge prin `eas update`.

## Regiuni
`regions` conține orașe (comparate fără diacritice) sau `"*"` pentru toată țara.
Curentul: Premier Energy (centru, sud) și FEE Nord (nord) apar ambele — utilizatorul își alege furnizorul.

## Surse folosite pentru datele inițiale (25.11.2026)
- Gaz: https://anre.md/gaze-naturale-3-205 — HCA nr. 578 din 28.09.2026, în vigoare din 01.10.2026
- Curent: https://anre.md/energie-electrica-3-290 — Hot. ANRE nr. 222 și 224 din 31.03.2026;
  tarifele noi aprobate la 25.11.2026 (4,58 / 4,99) intră în vigoare după publicarea în Monitorul Oficial
- Apă Chișinău: https://www.acc.md/tarif-serviciu-apa — Hot. ANRE nr. 479 din 04.08.2026, în vigoare din 06.08.2026

Toate prețurile din surse sunt **fără TVA**; cota TVA nu a fost confirmată din surse, deci `vatRate: null`.
