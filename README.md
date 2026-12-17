# Prakkie voor een Prikkie

Een week biologisch en gezond avondeten voor weinig geld. Je kiest voor hoeveel mensen je kookt, hoeveel avonden, vega of ook vlees en vis, hoe lang je wilt koken en hoeveel pannen je wilt afwassen. De site stelt een weekbox samen waarin elk product biologisch is, rekent uit bij welke supermarkt die het minst kost en geeft je een mandje of een boodschappenlijst.

Live: https://andrehazes020.github.io/bonus-box/

## Zo werkt het

1. **Recepten kiezen.** De planner zoekt in de recepten naar de goedkoopste afwisselende week. Hij kiest recepten die elkaars pakken opmaken, zodat er zo weinig mogelijk overblijft.
2. **Winkels vergelijken.** Een box komt van één winkel. Per supermarkt zoekt de planner de beste week uit wat die winkel verkoopt, met voor elk ingrediënt het voordeligste product, en houdt de winkel over waar dat het minst kost.
3. **Bestellen of halen.** Bij Albert Heijn gaat de hele box met één link in het mandje. Bij de andere winkels krijg je een afvinklijst met links naar de producten.

De site draait helemaal in de browser. Er is geen server en geen account, en er wordt niets over bezoekers opgeslagen.

## Alles biologisch

Staat biologisch aan, en zo begint het formulier, dan kiest de planner bij een winkel alleen recepten waarvan die winkel elk product biologisch verkoopt. De box is dan helemaal biologisch. Kunnen er bij de gekozen winkels te weinig recepten helemaal biologisch, dan krijgt de box minder avonden en zegt het formulier dat erbij.

Het formulier begint met vega, omdat dat biologisch het goedkoopst is. Vlees en vis kies je erbij. Tonijn, makreel en witvis zijn niet biologisch te koop: recepten daarmee komen alleen in een box die niet biologisch is, en dat staat bij het recept.

Met `npm run prices -- --report all` zie je per winkel welke ingrediënten er biologisch gevonden worden.

## Recepten aanpassen

De recepten staan in [`src/data/recipes.ts`](src/data/recipes.ts). Dat is het bestand dat je elke week aanpast: voeg een recept toe, haal er een weg of verander hoeveelheden. Hoeveelheden zijn voor 2 personen.

```ts
{
  id: 'kikkererwtencurry',
  title: 'Kikkererwtencurry met spinazie',
  diet: 'vega', minutes: 25, pans: 2, base: 'rijst', family: 'curry',
  ingredients: [['ui', 100], ['knoflook', 10], ['spinazie', 300], ['tomatenblokjes', 400], ['kikkererwten', 1], ['kokosmelk', 200], ['rijst', 150]],
  pantry: ['olie', 'kerrie', 'komijn', 'zout'],
  steps: ['Kook de rijst volgens de verpakking.', '…'],
}
```

`npm test` keurt elk recept. Een recept dat hier niet aan voldoet komt er niet in:

- minstens 250 gram groente per persoon
- alleen volkoren granen
- alleen vers vlees, hooguit 125 gram per persoon, en hooguit 150 gram vis
- hooguit 60 gram kaas per persoon
- een eiwitbron in elk recept
- klaar binnen 45 minuten, met hooguit 2 pannen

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
| `src/engine/` | de rekenregels: producten zoeken, bon optellen, week plannen |
| `src/ui/` | de pagina's |
| `scripts/` | prijzen ophalen |
| `tests/` | controles op recepten, prijzen en rekenregels |

De tests van de planner rekenen met een vaste prijslijst in `tests/fixtures/prices.json`, zodat ze niet omvallen als de prijzen veranderen. Verander je ingrediënten of de regels waarmee producten gevonden worden, kopieer dan `src/data/prices.json` daar opnieuw naartoe.

## Publiceren

Elke wijziging op `main` zet de site vanzelf online via [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). De gebouwde site staat op de branch `gh-pages`, die GitHub Pages serveert.

GitHub kan een dagelijkse Action uitzetten als er 60 dagen niets in de repository gebeurt. Staan de prijzen stil, kijk dan onder Actions of hij nog aan staat.

## Niet verbonden aan een supermarkt

Prakkie voor een Prikkie is niet verbonden aan Albert Heijn, Jumbo, PLUS of een andere supermarkt. Je koopt en betaalt rechtstreeks bij de winkel.
