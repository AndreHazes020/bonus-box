# PrikkiePrakkie

Een week biologisch en gezond avondeten voor weinig geld. Je kiest voor hoeveel mensen je kookt, hoeveel avonden, vega of ook vlees en vis, hoe lang je wilt koken en hoeveel pannen je wilt afwassen. De site stelt een weekbox samen waarin elk product biologisch is, rekent uit bij welke supermarkt die het minst kost en geeft je een mandje of een boodschappenlijst.

Live: https://andrehazes020.github.io/bonus-box/

## Zo werkt het

1. **Recepten kiezen.** De planner zoekt in de recepten naar de goedkoopste afwisselende week. Hij kiest recepten die elkaars pakken opmaken, zodat er zo weinig mogelijk overblijft.
2. **Winkels vergelijken.** Een box komt van één winkel. Per supermarkt zoekt de planner de beste week uit wat die winkel verkoopt, met voor elk ingrediënt het voordeligste product, en houdt de winkel over waar dat het minst kost.
3. **Bestellen of halen.** Bij Albert Heijn gaat de hele box met één link in het mandje. Bij de andere winkels krijg je een afvinklijst met links naar de producten.

De site draait helemaal in de browser. Er is geen server en geen account, en er wordt niets over bezoekers opgeslagen.

## Alles biologisch

Staat biologisch aan, en zo begint het formulier, dan kiest de planner bij een winkel alleen recepten waarvan die winkel elk product biologisch verkoopt. De box is dan helemaal biologisch. Kunnen er bij de gekozen winkels te weinig recepten helemaal biologisch, dan krijgt de box minder avonden en zegt het formulier dat erbij.

Het formulier begint met vega, omdat dat biologisch het goedkoopst is. Vlees en vis kies je erbij. Zalm is de enige vis die biologisch te koop is. Tonijn, makreel en witvis zijn dat niet: recepten daarmee komen alleen in een box die niet biologisch is, en dat staat bij het recept.

Met `npm run prices -- --report all` zie je per winkel welke ingrediënten er biologisch gevonden worden.

## Recepten aanpassen

De recepten staan in [`src/data/recipes.ts`](src/data/recipes.ts). Dat is het bestand dat je elke week aanpast: voeg een recept toe, haal er een weg of verander hoeveelheden. Hoeveelheden zijn voor 2 personen.

```ts
{
  id: 'kikkererwtencurry',
  title: 'Kikkererwtencurry met spinazie en zoetzure ui',
  intro: 'Romig van de kokos en fris van de ui, die je zelf in tien minuten zoetzuur maakt.',
  diet: 'vega', minutes: 30, pans: 2, base: 'rijst', family: 'curry', dish: 'kom',
  ingredients: [['ui', 150], ['knoflook', 10], ['spinazie', 450], ['tomatenblokjes', 400], ['kikkererwten', 1], ['kokosmelk', 200], ['rijst', 150]],
  pantry: [['olie', el(1)], ['kerrie', el(1)], ['komijn', 1], ['azijn', el(2)], ['honing', 1], ...ZP],
  steps: [
    ['Leg de ui in', 'Snijd een derde van de ui in flinterdunne halve ringen. Meng ze met de azijn, de honing en een snuf zout.'],
    ['Bak de kruiden', '…'],
  ],
}
```

- `ingredients` is wat in de box komt, in gram, milliliter of stuks.
- `pantry` is wat je uit de voorraadkast gebruikt, in theelepels. `el(1)` is één eetlepel, `ZP` is zout en peper naar smaak.
- `steps` zijn stappen met een kopje. Hoeveelheden staan alleen in de lijsten, zodat ze meerekenen met het aantal personen. Water schrijf je in een stap als `{300 ml}`: dat rekent ook mee.
- `oven: true` zet je erbij als de oven aan moet: dat staat dan bij het recept. De site gaat ervan uit dat iedereen een oven heeft. `tip` is een extra zin onder de stappen.
- `dish` is het soort gerecht (pasta, kom, soep, stamppot, salade, bakplaat, koekenpan of wok). Daar volgt het getekende bord uit: zie [Het getekende bord](#het-getekende-bord).

`npm test` keurt elk recept. Een recept dat hier niet aan voldoet komt er niet in:

- minstens 250 gram groente per persoon
- alleen volkoren granen
- alleen vers vlees, hooguit 125 gram per persoon, en hooguit 150 gram vis
- hooguit 65 gram kaas per persoon
- een eiwitbron in elk recept
- klaar binnen 45 minuten, met hooguit 3 pannen
- smaak opbouwen: minstens twee smaakmakers uit de voorraadkast, naast olie, zout en peper
- elke stap heeft een kopje, en alles wat op de lijst staat komt in de stappen voor

Verse kruiden, verse gember en brood staan niet in de recepten: die zijn bij de meeste supermarkten niet biologisch te koop. De smaak komt uit de voorraadkast en uit wat je zelf maakt, zoals zoetzure ui, yoghurtsaus en geroosterde pitten.

## Het getekende bord

De site gebruikt geen foto's. Bij elk recept tekent hij een bord, en dat bord volgt uit het recept zelf: `dish` bepaalt de vorm (een bord, een kom, een koekenpan, een bakplaat), de ingrediënten bepalen wat erop ligt. De regels staan in [`src/engine/look.ts`](src/engine/look.ts): de kleur van de saus, het graan, de drie groenten waar het meeste van in zit en wat er bovenop komt. [`src/ui/Prakkie.tsx`](src/ui/Prakkie.tsx) tekent het. Hetzelfde recept krijgt altijd hetzelfde bord.

Voeg je een ingrediënt toe, zet het dan ook in `look.ts`: als stukje op het bord, als iets wat bovenop ligt, of als iets wat je niet ziet. `npm test` meldt het als er een ontbreekt.

De icoontjes staan in [`src/ui/icons.tsx`](src/ui/icons.tsx), de kleuren en maten bovenaan [`src/styles.css`](src/styles.css).

## De voorraadkast

Olie, zout, peper, bouillon, kruiden en smaakmakers zoals mosterd, azijn en sojasaus zitten niet in de prijs van de box: de meeste mensen hebben ze in huis, en je gebruikt er per week maar een beetje van. Ze staan in `PANTRY` in [`src/data/ingredients.ts`](src/data/ingredients.ts), als echte producten met een prijs bij elke winkel. De site rekent per box uit hoeveel je van elk nodig hebt.

Wat je niet in huis hebt tik je bij je box aan. Het komt dan op je boodschappenlijst, in het mandje bij Albert Heijn en in het totaal, en de vergelijking tussen de winkels telt het mee. De prijs per maaltijd blijft die van de box. Je keuze staat in de link (`x=olie.kerrie`), zodat een gedeelde box dezelfde blijft.

Kruiden, mosterd en sambal verkoopt geen van de supermarkten biologisch. Bij de voorraadkast staat daarom per product of het biologisch is. "Alles biologisch" gaat over de producten in de box.

Een nieuw ingrediënt voeg je toe in [`src/data/ingredients.ts`](src/data/ingredients.ts), met de regels waarmee het bijpassende supermarktproduct gevonden wordt. Met `npm run prices -- --report prei,ui` zie je welke producten er per winkel bij gekozen worden.

## Prijzen

De prijzen komen uit de open data van [Checkjebon](https://www.checkjebon.nl). Elke ochtend haalt een GitHub Action de laatste versie op, controleert of die er geloofwaardig uitziet en zet de site opnieuw online. Gaat er iets mis, dan blijven de vorige prijzen staan.

Goed om te weten:

- Checkjebon werkt de prijzen niet elke dag bij. De site laat daarom zien van welke dag de prijzen zijn en hoe oud ze zijn.
- Supermarkten passen prijzen tussendoor aan. In een proef op 17 december 2026 kostte een box van 18 producten in het echte mandje van Albert Heijn € 30,75 tegen € 31,25 berekend, maar 13 van de 18 losse prijzen weken af, tot 50 cent per product.
- Aanbiedingen, bezorgkosten en het minimale bestelbedrag tellen niet mee.
- Picnic staat er niet bij, omdat Picnic zijn prijzen alleen in de app laat zien nadat je bent ingelogd. Aldi staat niet in de open data, en van Lidl ontbreken de verpakkingsmaten.

Een officiële prijs-API van een supermarkt kan erbij in [`scripts/sources/`](scripts/sources/): een bron geeft per winkel een lijst producten met naam, link, prijs en maat terug, en de dag waarop die prijzen golden.

Zelf de prijzen bijwerken:

```sh
npm run prices                                             # laatste versie ophalen
npm run prices -- --local bestand.json --date 2026-12-12   # een gedownload bestand gebruiken
```

## Ontwikkelen

```sh
npm install
npm run dev      # de site op je eigen computer
npm test         # recepten, prijzen en rekenregels controleren
npm run build    # de site bouwen in dist/
```

De site is gebouwd met Vite, Preact en TypeScript.

| Map | Wat er staat |
| --- | --- |
| `src/data/` | recepten, ingrediënten, winkels en de prijslijst |
| `src/engine/` | de rekenregels: producten zoeken, bon optellen, week plannen, het bord en de boodschappenlijst |
| `src/ui/` | de pagina's, de icoontjes en het getekende bord |
| `scripts/` | prijzen ophalen |
| `tests/` | controles op recepten, prijzen en rekenregels |

De tests van de planner rekenen met een vaste prijslijst in `tests/fixtures/prices.json`, zodat ze niet omvallen als de prijzen veranderen. Verander je ingrediënten of de regels waarmee producten gevonden worden, kopieer dan `src/data/prices.json` daar opnieuw naartoe.

## Publiceren

Elke wijziging op `main` zet de site vanzelf online via [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). De gebouwde site staat op de branch `gh-pages`, die GitHub Pages serveert.

GitHub kan een dagelijkse Action uitzetten als er 60 dagen niets in de repository gebeurt. Staan de prijzen stil, kijk dan onder Actions of hij nog aan staat.

## Niet verbonden aan een supermarkt

PrikkiePrakkie is niet verbonden aan Albert Heijn, Jumbo, PLUS of een andere supermarkt. Je koopt en betaalt rechtstreeks bij de winkel.
