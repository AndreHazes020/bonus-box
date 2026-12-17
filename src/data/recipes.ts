/**
 * De recepten van dit moment. Dit is het bestand dat je aanpast als de set
 * recepten verandert: voeg een recept toe, haal er een weg of pas hoeveelheden aan.
 *
 * - Hoeveelheden zijn voor 2 personen, in gram, milliliter of stuks
 *   (zie de eenheid per ingrediënt in ingredients.ts).
 * - `npm test` controleert elk recept: genoeg groente, volkoren granen,
 *   geen bewerkt vlees, bestaande ingrediënten.
 */

export type Diet = 'vega' | 'vis' | 'vlees';
export type Base = 'pasta' | 'rijst' | 'aardappel' | 'couscous' | 'brood';

export interface Recipe {
  id: string;
  title: string;
  diet: Diet;
  /** Minuten van aanrecht tot tafel. */
  minutes: number;
  /** Pannen, bakplaten en ovenschalen die je moet afwassen. */
  pans: number;
  base: Base;
  /** Recepten uit dezelfde familie lijken op elkaar; daar komt er hooguit één van in een box. */
  family: string;
  /** [ingrediënt, hoeveelheid voor 2 personen] */
  ingredients: [id: string, qty: number][];
  /** Wat je waarschijnlijk in huis hebt (sleutels uit PANTRY). */
  pantry: string[];
  steps: string[];
  tip?: string;
}

export const SERVES = 2;

export const RECIPES: Recipe[] = [
  // Vega
  {
    id: 'linzenbolognese',
    title: 'Linzenbolognese met volkoren pasta',
    diet: 'vega', minutes: 30, pans: 2, base: 'pasta', family: 'bolognese',
    ingredients: [['ui', 100], ['knoflook', 10], ['winterpeen', 300], ['rode-linzen', 120], ['tomatenblokjes', 400], ['pasta', 160]],
    pantry: ['olie', 'italiaans', 'bouillon', 'zout'],
    steps: [
      'Snipper de ui en de knoflook. Snijd de winterpeen in kleine blokjes.',
      'Fruit ui en knoflook 2 minuten in een scheut olie. Bak de winterpeen 5 minuten mee.',
      'Voeg de tomatenblokjes, linzen, 300 ml water, een bouillonblokje en 2 theelepels Italiaanse kruiden toe. Laat 20 minuten zacht koken tot de linzen gaar zijn.',
      'Kook intussen de pasta volgens de verpakking. Breng de saus op smaak met peper en zout en schep hem over de pasta.',
    ],
  },
  {
    id: 'kikkererwtencurry',
    title: 'Kikkererwtencurry met spinazie',
    diet: 'vega', minutes: 25, pans: 2, base: 'rijst', family: 'curry',
    ingredients: [['ui', 100], ['knoflook', 10], ['spinazie', 300], ['tomatenblokjes', 400], ['kikkererwten', 1], ['kokosmelk', 200], ['rijst', 150]],
    pantry: ['olie', 'kerrie', 'komijn', 'zout'],
    steps: [
      'Kook de rijst volgens de verpakking.',
      'Snipper de ui en knoflook en fruit ze 3 minuten in olie. Bak 1 eetlepel kerriepoeder en 1 theelepel komijn een halve minuut mee.',
      'Voeg de tomatenblokjes, de kokosmelk en de uitgelekte kikkererwten toe. Laat 10 minuten pruttelen.',
      'Roer de bevroren spinazie erdoor en warm 5 minuten mee tot alles heet is. Maak af met zout en peper en serveer met de rijst.',
    ],
  },
  {
    id: 'shakshuka',
    title: 'Shakshuka met paprika en witte bonen',
    diet: 'vega', minutes: 25, pans: 1, base: 'brood', family: 'ei',
    ingredients: [['ui', 100], ['knoflook', 10], ['paprika', 160], ['tomatenblokjes', 800], ['witte-bonen', 1], ['eieren', 4]],
    pantry: ['olie', 'komijn', 'paprikapoeder', 'zout', 'brood'],
    steps: [
      'Snijd de ui in halve ringen, de paprika in reepjes en de knoflook fijn.',
      'Bak ui en paprika 8 minuten in olie in een ruime koekenpan. Bak de knoflook, 1 theelepel komijn en 1 theelepel paprikapoeder kort mee.',
      'Voeg de tomatenblokjes en de uitgelekte bonen toe en laat 8 minuten inkoken. Breng op smaak met zout en peper.',
      'Maak 4 kuiltjes in de saus en breek in elk kuiltje een ei. Doe het deksel erop en laat de eieren in 5 minuten stollen. Eet er volkorenbrood bij.',
    ],
  },
  {
    id: 'chili-sin-carne',
    title: 'Chili sin carne met zilvervliesrijst',
    diet: 'vega', minutes: 30, pans: 2, base: 'rijst', family: 'chili',
    ingredients: [['ui', 100], ['knoflook', 10], ['paprika', 160], ['winterpeen', 150], ['kidneybonen', 1], ['mais', 1], ['tomatenblokjes', 400], ['rijst', 150]],
    pantry: ['olie', 'komijn', 'paprikapoeder', 'chili', 'zout'],
    steps: [
      'Kook de rijst volgens de verpakking.',
      'Snipper de ui en knoflook. Snijd de paprika en winterpeen in kleine blokjes.',
      'Bak ui, paprika en winterpeen 6 minuten in olie. Bak de knoflook, 1 theelepel komijn, 1 theelepel paprikapoeder en een snuf chilipoeder 1 minuut mee.',
      'Voeg de tomatenblokjes, 100 ml water en de uitgelekte bonen en mais toe. Laat 15 minuten zacht koken. Maak af met zout en serveer met de rijst.',
    ],
  },
  {
    id: 'pompoensoep',
    title: 'Pompoensoep met rode linzen',
    diet: 'vega', minutes: 30, pans: 1, base: 'brood', family: 'soep',
    ingredients: [['pompoen', 700], ['ui', 100], ['winterpeen', 200], ['knoflook', 10], ['rode-linzen', 120]],
    pantry: ['olie', 'kerrie', 'bouillon', 'zout', 'brood'],
    steps: [
      'Snijd de pompoen in blokjes. Een flespompoen schil je eerst, bij een oranje pompoen mag de schil erom blijven. Snijd de ui en winterpeen grof en de knoflook fijn.',
      'Fruit ui en knoflook 2 minuten in olie in een soeppan. Bak 1 eetlepel kerriepoeder kort mee.',
      'Voeg de pompoen, winterpeen, linzen, 900 ml water en 2 bouillonblokjes toe. Kook 20 minuten tot alles zacht is.',
      'Pureer de soep met een staafmixer. Is hij te dik, doe er dan een scheut water bij. Maak af met peper en eet er volkorenbrood bij.',
    ],
  },
  {
    id: 'nasi',
    title: 'Nasi met veel groente en ei',
    diet: 'vega', minutes: 25, pans: 2, base: 'rijst', family: 'nasi',
    ingredients: [['rijst', 150], ['prei', 200], ['winterpeen', 150], ['kool', 300], ['doperwten', 100], ['eieren', 4], ['knoflook', 10]],
    pantry: ['olie', 'ketjap', 'sambal', 'kerrie'],
    steps: [
      'Kook de rijst volgens de verpakking. Dat kan ook een dag eerder, want koude rijst bakt het lekkerst.',
      'Snijd de prei in ringen, de winterpeen in dunne reepjes en de kool in smalle reepjes. Snijd de knoflook fijn.',
      'Klop de eieren los met een snuf zout. Bak er in een hete wok of koekenpan met olie een omelet van, haal hem uit de pan en snijd hem in reepjes.',
      'Roerbak in dezelfde pan de winterpeen, kool en prei 5 minuten. Bak de knoflook, doperwten en 1 theelepel kerriepoeder 2 minuten mee.',
      'Schep de rijst erdoor met 2 eetlepels ketjap en sambal naar smaak. Bak 3 minuten op hoog vuur en verdeel de omeletreepjes erover.',
    ],
  },
  {
    id: 'boerenkoolstamppot',
    title: 'Boerenkoolstamppot met gebakken champignons',
    diet: 'vega', minutes: 30, pans: 2, base: 'aardappel', family: 'stamppot',
    ingredients: [['aardappelen', 600], ['boerenkool', 400], ['champignons', 250], ['ui', 200], ['witte-bonen', 1]],
    pantry: ['olie', 'mosterd', 'melk', 'nootmuskaat', 'zout'],
    steps: [
      'Schil de aardappelen en snijd ze in stukken. Kook ze 10 minuten in water met zout. Leg de boerenkool erop en kook nog 10 minuten mee.',
      'Snijd de ui in halve ringen en de champignons in kwarten. Bak ze in olie in 10 minuten goudbruin en maak ze op smaak met peper en zout.',
      'Giet de aardappelen en boerenkool af. Stamp ze fijn met de uitgelekte witte bonen, een scheut melk, 1 eetlepel mosterd en wat nootmuskaat.',
      'Schep de stamppot op de borden en verdeel de champignons en ui erover.',
    ],
  },
  {
    id: 'penne-broccoli',
    title: 'Volkoren pasta met broccoli, citroen en feta',
    diet: 'vega', minutes: 20, pans: 1, base: 'pasta', family: 'pasta-groen',
    ingredients: [['pasta', 160], ['broccoli', 500], ['doperwten', 100], ['knoflook', 10], ['feta', 100], ['citroen', 1]],
    pantry: ['olie', 'chili', 'zout'],
    steps: [
      'Verdeel de broccoli in kleine roosjes en snijd de steel in blokjes. Snijd de knoflook fijn.',
      'Kook de pasta in ruim water met zout. Doe de broccoli en doperwten de laatste 5 minuten erbij. Schep een kopje kookvocht uit de pan en giet af.',
      'Verwarm in dezelfde pan 2 eetlepels olie met de knoflook en een snuf chilivlokken. Schep de pasta en groente erdoor met een scheutje kookvocht.',
      'Rasp de schil van de citroen erboven, knijp de helft uit en verkruimel de feta erover. Peper erbij en klaar.',
    ],
  },
  {
    id: 'ovengroente-couscous',
    title: 'Ovengroente met kikkererwten, feta en couscous',
    diet: 'vega', minutes: 35, pans: 1, base: 'couscous', family: 'bakplaat',
    ingredients: [['courgette', 300], ['paprika', 160], ['ui', 100], ['winterpeen', 200], ['kikkererwten', 1], ['feta', 100], ['couscous', 140]],
    pantry: ['olie', 'komijn', 'paprikapoeder', 'zout'],
    steps: [
      'Verwarm de oven voor op 220 graden. Snijd de courgette, paprika en winterpeen in stukken van 2 centimeter en de ui in parten.',
      'Meng de groente en de uitgelekte kikkererwten op een bakplaat met 2 eetlepels olie, 1 theelepel komijn, 1 theelepel paprikapoeder en zout. Rooster 25 minuten en schep halverwege om.',
      'Doe de couscous in een kom met een snuf zout en giet er 175 ml kokend water over. Dek af, laat 5 minuten staan en roer los met een vork.',
      'Schep de groente over de couscous en verkruimel de feta erover.',
    ],
  },
  {
    id: 'frittata',
    title: 'Frittata met aardappel en veel spinazie',
    diet: 'vega', minutes: 30, pans: 1, base: 'aardappel', family: 'ei',
    ingredients: [['aardappelen', 400], ['spinazie', 450], ['ui', 100], ['eieren', 4]],
    pantry: ['olie', 'mosterd', 'nootmuskaat', 'zout'],
    steps: [
      'Schil de aardappelen en snijd ze in blokjes van 1 centimeter. Snijd de ui in halve ringen.',
      'Bak de aardappelblokjes in olie in een koekenpan in 12 minuten gaar en goudbruin. Bak de ui de laatste 5 minuten mee.',
      'Laat de spinazie in een vergiet ontdooien onder de warme kraan en druk het vocht er goed uit. Schep de spinazie door de aardappelen.',
      'Klop de eieren los met 1 theelepel mosterd, nootmuskaat, peper en zout. Giet over de groente, zet het vuur laag en laat met een deksel erop in 8 minuten stollen.',
    ],
  },
  {
    id: 'linzensalade',
    title: 'Linzensalade met rode biet, ei en feta',
    diet: 'vega', minutes: 15, pans: 1, base: 'brood', family: 'salade',
    ingredients: [['linzen', 1], ['bieten', 500], ['komkommer', 1], ['ui', 50], ['feta', 100], ['eieren', 2]],
    pantry: ['olie', 'azijn', 'mosterd', 'zout', 'brood'],
    steps: [
      'Kook de eieren in 8 minuten hard, laat ze schrikken onder koud water en pel ze.',
      'Spoel de linzen af in een vergiet. Snijd de bieten en komkommer in blokjes en de ui in dunne halve ringen.',
      'Roer een dressing van 2 eetlepels olie, 1 eetlepel azijn, 1 theelepel mosterd, peper en zout.',
      'Meng de linzen, bieten, komkommer en ui met de dressing. Verkruimel de feta erover en leg de eieren in parten erop. Eet er volkorenbrood bij.',
    ],
  },
  {
    id: 'minestrone',
    title: 'Minestrone met witte bonen',
    diet: 'vega', minutes: 30, pans: 1, base: 'pasta', family: 'soep',
    ingredients: [['ui', 100], ['knoflook', 10], ['winterpeen', 200], ['prei', 200], ['courgette', 300], ['tomatenblokjes', 400], ['witte-bonen', 1], ['pasta', 80]],
    pantry: ['olie', 'bouillon', 'italiaans', 'zout'],
    steps: [
      'Snijd de ui, winterpeen en courgette in kleine blokjes, de prei in ringen en de knoflook fijn.',
      'Fruit ui, winterpeen en prei 5 minuten in olie in een soeppan. Bak de knoflook en 2 theelepels Italiaanse kruiden kort mee.',
      'Voeg de tomatenblokjes, 1 liter water en 2 bouillonblokjes toe en breng aan de kook. Doe de pasta en courgette erbij en kook 10 minuten. Spaghetti breek je eerst in stukken.',
      'Voeg de uitgelekte bonen toe en warm ze 2 minuten mee. Maak af met peper.',
    ],
  },
  {
    id: 'bloemkoolcurry',
    title: 'Bloemkoolcurry met kikkererwten en aardappel',
    diet: 'vega', minutes: 30, pans: 1, base: 'aardappel', family: 'curry',
    ingredients: [['bloemkool', 750], ['aardappelen', 300], ['ui', 100], ['knoflook', 10], ['tomatenblokjes', 400], ['kikkererwten', 1], ['doperwten', 100]],
    pantry: ['olie', 'kerrie', 'komijn', 'zout'],
    steps: [
      'Verdeel de bloemkool in kleine roosjes. Schil de aardappelen en snijd ze in blokjes. Snipper de ui en knoflook.',
      'Fruit ui en knoflook 3 minuten in olie in een ruime pan. Bak 1 eetlepel kerriepoeder en 1 theelepel komijn kort mee.',
      'Voeg de aardappel, bloemkool, tomatenblokjes en 200 ml water toe. Doe het deksel erop en laat 15 minuten zacht koken.',
      'Roer de uitgelekte kikkererwten en de doperwten erdoor en warm ze 5 minuten mee. Maak af met zout en peper.',
    ],
  },
  {
    id: 'gado-gado',
    title: 'Gado gado met ei en pindasaus',
    diet: 'vega', minutes: 25, pans: 2, base: 'aardappel', family: 'gado',
    ingredients: [['sperziebonen', 300], ['kool', 300], ['winterpeen', 150], ['komkommer', 1], ['aardappelen', 300], ['eieren', 4]],
    pantry: ['pindakaas', 'ketjap', 'sambal', 'zout'],
    steps: [
      'Schil de aardappelen, snijd ze in stukken en kook ze in 15 minuten gaar. Kook de eieren de laatste 8 minuten mee.',
      'Snijd de kool in reepjes en de winterpeen in dunne plakjes. Kook de sperziebonen 8 minuten in een tweede pan en doe de kool en winterpeen de laatste 3 minuten erbij. Giet af.',
      'Roer een saus van 3 eetlepels pindakaas, 1 eetlepel ketjap, sambal naar smaak en ongeveer 100 ml heet water.',
      'Pel de eieren en halveer ze. Snijd de komkommer in plakjes. Verdeel alles over de borden en schenk de pindasaus erover.',
    ],
  },
  {
    id: 'kikkererwtenpan',
    title: 'Snelle kikkererwtenpan met spinazie en feta',
    diet: 'vega', minutes: 15, pans: 1, base: 'brood', family: 'curry',
    ingredients: [['ui', 100], ['knoflook', 10], ['tomatenblokjes', 400], ['kikkererwten', 1], ['spinazie', 300], ['feta', 100]],
    pantry: ['olie', 'komijn', 'paprikapoeder', 'zout', 'brood'],
    steps: [
      'Snipper de ui en knoflook en fruit ze 3 minuten in olie in een koekenpan. Bak 1 theelepel komijn en 1 theelepel paprikapoeder kort mee.',
      'Voeg de tomatenblokjes, de uitgelekte kikkererwten en de bevroren spinazie toe. Laat 8 minuten pruttelen tot de spinazie warm is.',
      'Maak af met peper en zout en verkruimel de feta erover. Eet er volkorenbrood bij.',
    ],
  },
  {
    id: 'penne-champignons',
    title: 'Volkoren pasta met champignons, spinazie en witte bonen',
    diet: 'vega', minutes: 20, pans: 2, base: 'pasta', family: 'pasta-champignon',
    ingredients: [['pasta', 160], ['champignons', 250], ['spinazie', 300], ['ui', 100], ['knoflook', 10], ['witte-bonen', 1]],
    pantry: ['olie', 'mosterd', 'nootmuskaat', 'zout'],
    steps: [
      'Kook de pasta volgens de verpakking. Schep een kopje kookvocht uit de pan en giet af.',
      'Snijd de champignons in plakjes en snipper de ui en knoflook. Bak de champignons 5 minuten op hoog vuur in olie. Bak ui en knoflook 3 minuten mee.',
      'Doe de bevroren spinazie, de uitgelekte bonen en een scheutje kookvocht erbij en warm 5 minuten mee. Prak een deel van de bonen fijn met een vork: dat maakt de saus romig.',
      'Schep de pasta erdoor. Maak af met 1 theelepel mosterd, nootmuskaat, peper en zout.',
    ],
  },

  {
    id: 'dahl',
    title: 'Dahl van rode linzen met wortel en spinazie',
    diet: 'vega', minutes: 30, pans: 2, base: 'rijst', family: 'curry',
    ingredients: [['rode-linzen', 150], ['ui', 100], ['knoflook', 10], ['winterpeen', 200], ['tomatenblokjes', 400], ['spinazie', 300], ['rijst', 150]],
    pantry: ['olie', 'kerrie', 'komijn', 'bouillon', 'zout'],
    steps: [
      'Kook de rijst volgens de verpakking.',
      'Snipper de ui en knoflook en snijd de winterpeen in kleine blokjes. Fruit de ui 3 minuten in olie. Bak de knoflook, 1 eetlepel kerriepoeder en 1 theelepel komijn een halve minuut mee.',
      'Voeg de winterpeen, linzen, tomatenblokjes, 400 ml water en een bouillonblokje toe. Laat 15 minuten zacht koken tot de linzen uit elkaar vallen. Roer af en toe.',
      'Roer de bevroren spinazie erdoor en warm 5 minuten mee. Maak af met zout en peper en serveer met de rijst.',
    ],
  },
  {
    id: 'tofu-pindasaus',
    title: 'Gebakken tofu met spitskool, wortel en pindasaus',
    diet: 'vega', minutes: 25, pans: 2, base: 'rijst', family: 'roerbak',
    ingredients: [['tofu', 300], ['kool', 400], ['winterpeen', 200], ['ui', 100], ['knoflook', 10], ['rijst', 150]],
    pantry: ['olie', 'ketjap', 'pindakaas', 'sambal'],
    steps: [
      'Kook de rijst volgens de verpakking.',
      'Dep de tofu droog met een schone theedoek en snijd hem in blokjes. Bak de blokjes in een hete koekenpan of wok met olie in 8 minuten rondom goudbruin. Schep ze uit de pan en besprenkel ze met 1 eetlepel ketjap.',
      'Snijd de kool in smalle reepjes, de winterpeen in dunne plakjes, de ui in halve ringen en de knoflook fijn. Roerbak de groente 6 minuten in dezelfde pan.',
      'Roer een saus van 2 eetlepels pindakaas, 1 eetlepel ketjap, sambal naar smaak en ongeveer 75 ml heet water. Schep de tofu en de saus door de groente en serveer met de rijst.',
    ],
  },
  {
    id: 'linzenrijst',
    title: 'Rijst met linzen, gebakken ui en wortelsalade',
    diet: 'vega', minutes: 25, pans: 2, base: 'rijst', family: 'linzenrijst',
    ingredients: [['linzen', 1], ['rijst', 150], ['ui', 300], ['winterpeen', 300]],
    pantry: ['olie', 'komijn', 'azijn', 'zout'],
    steps: [
      'Kook de rijst volgens de verpakking.',
      'Snijd de uien in dunne halve ringen. Bak ze in 2 eetlepels olie op middelhoog vuur in 15 minuten donkerbruin en zacht. Roer af en toe.',
      'Rasp de winterpeen grof en maak hem aan met 1 eetlepel olie, 1 eetlepel azijn, peper en zout.',
      'Spoel de linzen af. Schep de linzen, 1 theelepel komijn en de helft van de uien door de rijst en warm 2 minuten door. Verdeel de rest van de uien erover en eet de wortelsalade erbij.',
    ],
  },
  {
    id: 'bruine-bonen-rijst',
    title: 'Bruine bonen met rijst en sperziebonen',
    diet: 'vega', minutes: 25, pans: 2, base: 'rijst', family: 'chili',
    ingredients: [['bruine-bonen', 1], ['ui', 100], ['knoflook', 10], ['tomatenblokjes', 400], ['sperziebonen', 300], ['rijst', 150]],
    pantry: ['olie', 'paprikapoeder', 'komijn', 'sambal', 'zout'],
    steps: [
      'Kook de rijst volgens de verpakking.',
      'Snipper de ui en knoflook en fruit ze 3 minuten in olie. Bak 1 theelepel paprikapoeder en 1 theelepel komijn een halve minuut mee.',
      'Voeg de tomatenblokjes, de sperziebonen en 100 ml water toe. Verse sperziebonen halveer je eerst. Laat met het deksel erop 12 minuten zacht koken.',
      'Spoel de bruine bonen af, roer ze erdoor en warm ze 3 minuten mee. Maak af met zout en sambal naar smaak en serveer met de rijst.',
    ],
  },
  {
    id: 'zuurkoolstamppot',
    title: 'Zuurkoolstamppot met witte bonen en gebakken ui',
    diet: 'vega', minutes: 30, pans: 2, base: 'aardappel', family: 'stamppot',
    ingredients: [['aardappelen', 600], ['zuurkool', 500], ['witte-bonen', 1], ['ui', 200]],
    pantry: ['olie', 'mosterd', 'melk', 'zout'],
    steps: [
      'Schil de aardappelen en snijd ze in stukken. Zet ze net onder water, leg de zuurkool erop en kook alles in 20 minuten gaar.',
      'Snijd de uien in halve ringen en bak ze in olie op laag vuur in 12 minuten goudbruin.',
      'Giet af en bewaar een kopje kookvocht. Stamp de aardappelen en zuurkool met de uitgelekte witte bonen, een scheut melk en 1 eetlepel mosterd. Te droog? Doe er wat kookvocht bij.',
      'Proef voor je zout toevoegt, want zuurkool is zelf al zout. Schep de gebakken uien over de stamppot.',
    ],
  },
  {
    id: 'hutspot',
    title: 'Hutspot met witte bonen',
    diet: 'vega', minutes: 30, pans: 1, base: 'aardappel', family: 'stamppot',
    ingredients: [['aardappelen', 500], ['winterpeen', 500], ['ui', 300], ['witte-bonen', 1]],
    pantry: ['bouillon', 'mosterd', 'melk', 'nootmuskaat', 'zout'],
    steps: [
      'Schil de aardappelen en snijd ze in stukken. Snijd de winterpeen in plakken en de uien grof.',
      'Doe alles in een grote pan met 300 ml water en een bouillonblokje. Kook met het deksel erop in 20 minuten gaar.',
      'Giet af en bewaar het kookvocht. Stamp alles fijn met een scheut melk, 1 eetlepel mosterd, nootmuskaat en peper. Maak de hutspot smeuïg met wat kookvocht.',
      'Spoel de witte bonen af, schep ze door de hutspot en warm ze 2 minuten mee. Proef en doe er zo nodig zout bij.',
    ],
  },
  {
    id: 'bietenstamppot',
    title: 'Bietenstamppot met ei en mosterd',
    diet: 'vega', minutes: 25, pans: 1, base: 'aardappel', family: 'stamppot',
    ingredients: [['aardappelen', 500], ['bieten', 500], ['ui', 100], ['eieren', 4]],
    pantry: ['mosterd', 'azijn', 'melk', 'zout'],
    steps: [
      'Schil de aardappelen, snijd ze in stukken en kook ze in 18 minuten gaar. Kook de eieren de laatste 8 minuten mee.',
      'Snijd de bieten in kleine blokjes en snipper de ui heel fijn.',
      'Haal de eieren uit de pan en laat ze schrikken onder koud water. Doe de bieten 2 minuten bij de aardappelen om warm te worden en giet af.',
      'Stamp de aardappelen en bieten grof met een scheut melk, 1 eetlepel mosterd, 1 eetlepel azijn, de ui, peper en zout. Pel de eieren, halveer ze en leg ze op de stamppot.',
    ],
  },
  {
    id: 'sperziebonen-ei',
    title: 'Sperziebonen met aardappel, ei en mosterdsaus',
    diet: 'vega', minutes: 25, pans: 2, base: 'aardappel', family: 'agv',
    ingredients: [['sperziebonen', 450], ['aardappelen', 500], ['ui', 100], ['eieren', 4]],
    pantry: ['olie', 'mosterd', 'melk', 'zout'],
    steps: [
      'Schil de aardappelen, snijd ze in stukken en kook ze in 18 minuten gaar. Doe de sperziebonen en de eieren de laatste 8 minuten erbij.',
      'Snipper de ui en bak hem in olie in 5 minuten glazig. Roer er 1 eetlepel mosterd, een scheut melk en 3 eetlepels kookvocht door en laat 2 minuten zacht pruttelen.',
      'Giet de aardappelen en bonen af. Laat de eieren schrikken onder koud water, pel ze en snijd ze in vieren.',
      'Verdeel alles over de borden en schenk de mosterdsaus erover. Maak af met peper en zout.',
    ],
  },
  {
    id: 'preisoep',
    title: 'Prei-aardappelsoep met witte bonen',
    diet: 'vega', minutes: 25, pans: 1, base: 'brood', family: 'soep',
    ingredients: [['prei', 400], ['aardappelen', 300], ['winterpeen', 100], ['ui', 100], ['witte-bonen', 1]],
    pantry: ['olie', 'bouillon', 'tijm', 'zout', 'brood'],
    steps: [
      'Snijd de prei in ringen en was ze in een vergiet. Schil de aardappelen en snijd ze in blokjes. Snipper de ui en snijd de winterpeen in kleine blokjes.',
      'Fruit de ui en prei 5 minuten in olie in een soeppan.',
      'Voeg de aardappel, winterpeen, 900 ml water, 2 bouillonblokjes en een snuf tijm toe. Kook 15 minuten tot alles zacht is.',
      'Pureer de soep kort met een staafmixer, zodat er nog stukjes in zitten. Roer de uitgelekte bonen erdoor en warm ze 2 minuten mee. Maak af met peper en eet er volkorenbrood bij.',
    ],
  },
  {
    id: 'couscous-wortel',
    title: 'Couscous met geroosterde wortel, ui en kikkererwten',
    diet: 'vega', minutes: 30, pans: 1, base: 'couscous', family: 'bakplaat',
    ingredients: [['couscous', 140], ['winterpeen', 500], ['ui', 200], ['kikkererwten', 1]],
    pantry: ['olie', 'komijn', 'paprikapoeder', 'zout'],
    steps: [
      'Verwarm de oven voor op 220 graden. Snijd de winterpeen in dunne stengels en de uien in parten.',
      'Meng de groente op een bakplaat met 2 eetlepels olie, 1 theelepel komijn, 1 theelepel paprikapoeder en zout. Rooster 15 minuten.',
      'Schep de uitgelekte kikkererwten erdoor en rooster nog 8 minuten.',
      'Doe de couscous in een kom met een snuf zout en giet er 175 ml kokend water over. Dek af, laat 5 minuten staan en roer los met een vork. Schep de groente en kikkererwten erover.',
    ],
  },
  {
    id: 'pasta-prei-ei',
    title: 'Volkoren pasta met prei, doperwten en ei',
    diet: 'vega', minutes: 20, pans: 2, base: 'pasta', family: 'pasta-ei',
    ingredients: [['pasta', 160], ['prei', 400], ['doperwten', 200], ['eieren', 2]],
    pantry: ['olie', 'nootmuskaat', 'zout'],
    steps: [
      'Kook de pasta volgens de verpakking. Doe de doperwten de laatste 3 minuten erbij. Schep een kopje kookvocht uit de pan en giet af.',
      'Snijd de prei in dunne ringen en was ze in een vergiet. Bak de prei in olie in 8 minuten zacht.',
      'Klop de eieren los met 3 eetlepels kookvocht, nootmuskaat, flink wat peper en een snuf zout.',
      'Zet het vuur uit. Schep de pasta en doperwten door de prei en roer er meteen het eimengsel door, tot het een romige saus wordt. Te droog? Doe er nog een scheutje kookvocht bij.',
    ],
  },

  // Vlees
  {
    id: 'spaghetti-bolognese',
    title: 'Pasta bolognese met extra groente',
    diet: 'vlees', minutes: 30, pans: 2, base: 'pasta', family: 'bolognese',
    ingredients: [['rundergehakt', 150], ['ui', 100], ['knoflook', 10], ['winterpeen', 200], ['courgette', 300], ['tomatenblokjes', 400], ['pasta', 160]],
    pantry: ['olie', 'italiaans', 'zout'],
    steps: [
      'Snipper de ui en knoflook. Rasp de winterpeen en snijd de courgette in kleine blokjes.',
      'Bak het gehakt in een hapjespan rul en bruin. Bak de ui, knoflook en winterpeen 5 minuten mee.',
      'Voeg de courgette, tomatenblokjes en 2 theelepels Italiaanse kruiden toe. Laat 15 minuten zacht koken.',
      'Kook intussen de pasta volgens de verpakking. Maak de saus af met peper en zout en schep hem over de pasta.',
    ],
  },
  {
    id: 'chili-con-carne',
    title: 'Chili con carne met zilvervliesrijst',
    diet: 'vlees', minutes: 30, pans: 2, base: 'rijst', family: 'chili',
    ingredients: [['rundergehakt', 150], ['ui', 100], ['knoflook', 10], ['paprika', 160], ['kidneybonen', 1], ['mais', 1], ['tomatenblokjes', 400], ['rijst', 150]],
    pantry: ['olie', 'komijn', 'paprikapoeder', 'chili', 'zout'],
    steps: [
      'Kook de rijst volgens de verpakking.',
      'Snipper de ui en knoflook en snijd de paprika in blokjes.',
      'Bak het gehakt rul en bruin. Bak de ui, paprika, knoflook, 1 theelepel komijn, 1 theelepel paprikapoeder en een snuf chilipoeder 5 minuten mee.',
      'Voeg de tomatenblokjes en de uitgelekte bonen en mais toe. Laat 15 minuten zacht koken. Maak af met zout en serveer met de rijst.',
    ],
  },
  {
    id: 'kip-bakplaat',
    title: 'Kipdrumsticks uit de oven met wortel en aardappel',
    diet: 'vlees', minutes: 40, pans: 1, base: 'aardappel', family: 'bakplaat',
    ingredients: [['kipdrumsticks', 500], ['aardappelen', 500], ['winterpeen', 300], ['ui', 200], ['paprika', 160], ['knoflook', 10]],
    pantry: ['olie', 'paprikapoeder', 'tijm', 'zout'],
    steps: [
      'Verwarm de oven voor op 210 graden. Boen de aardappelen schoon en snijd ze in parten. Snijd de winterpeen in dikke plakken, de ui in parten en de paprika in stukken.',
      'Meng de groente, aardappel en hele knoflooktenen op een bakplaat met 1 eetlepel olie, tijm en zout.',
      'Wrijf de drumsticks in met 1 eetlepel olie, 2 theelepels paprikapoeder, peper en zout en leg ze tussen de groente.',
      'Bak 35 minuten tot de kip gaar en bruin is. Schep halverwege om.',
    ],
  },
  {
    id: 'kipcurry',
    title: 'Kipcurry met sperziebonen',
    diet: 'vlees', minutes: 30, pans: 2, base: 'rijst', family: 'curry',
    ingredients: [['kipdijfilet', 200], ['ui', 100], ['knoflook', 10], ['sperziebonen', 300], ['tomatenblokjes', 400], ['kokosmelk', 200], ['rijst', 150]],
    pantry: ['olie', 'kerrie', 'zout'],
    steps: [
      'Kook de rijst volgens de verpakking.',
      'Snijd de kip in blokjes, snipper de ui en knoflook en halveer de sperziebonen.',
      'Bak de kip in olie rondom bruin. Bak de ui, knoflook en 1 eetlepel kerriepoeder 2 minuten mee.',
      'Voeg de tomatenblokjes, kokosmelk en sperziebonen toe. Laat 12 minuten zacht koken tot de bonen gaar zijn. Maak af met zout en serveer met de rijst.',
    ],
  },
  {
    id: 'macaroni',
    title: 'Macaroni met gehakt, prei en paprika',
    diet: 'vlees', minutes: 25, pans: 2, base: 'pasta', family: 'macaroni',
    ingredients: [['rundergehakt', 150], ['prei', 400], ['paprika', 160], ['ui', 100], ['tomatenblokjes', 400], ['pasta', 160]],
    pantry: ['olie', 'italiaans', 'zout'],
    steps: [
      'Kook de pasta volgens de verpakking.',
      'Snijd de prei in ringen en de paprika in blokjes en snipper de ui.',
      'Bak het gehakt rul in een hapjespan. Bak de ui, prei en paprika 6 minuten mee.',
      'Roer de tomatenblokjes en 2 theelepels Italiaanse kruiden erdoor en laat 8 minuten pruttelen. Schep de pasta erdoor en maak af met peper en zout.',
    ],
  },
  {
    id: 'kip-bloemkool',
    title: 'Kip met bloemkool, aardappel en kerrie-yoghurtsaus',
    diet: 'vlees', minutes: 30, pans: 2, base: 'aardappel', family: 'agv',
    ingredients: [['kipdijfilet', 200], ['bloemkool', 750], ['aardappelen', 500], ['yoghurt', 150]],
    pantry: ['olie', 'kerrie', 'mosterd', 'zout'],
    steps: [
      'Schil de aardappelen en snijd ze in stukken. Verdeel de bloemkool in roosjes. Kook de aardappelen 8 minuten, doe de bloemkool erbij en kook samen nog 8 minuten.',
      'Bestrooi de kip met 1 theelepel kerriepoeder, peper en zout. Bak de kip in olie in 10 tot 12 minuten gaar en bruin.',
      'Roer de yoghurt met 1 theelepel kerriepoeder, 1 theelepel mosterd en een snuf zout tot een frisse saus.',
      'Giet de aardappelen en bloemkool af en serveer met de kip en de saus.',
    ],
  },
  {
    id: 'spitskool-gehakt',
    title: 'Spitskool met gehakt, kerrie en rijst',
    diet: 'vlees', minutes: 25, pans: 2, base: 'rijst', family: 'koolschotel',
    ingredients: [['rundergehakt', 150], ['kool', 500], ['ui', 100], ['winterpeen', 150], ['rijst', 150]],
    pantry: ['olie', 'kerrie', 'ketjap', 'zout'],
    steps: [
      'Kook de rijst volgens de verpakking.',
      'Snijd de kool in reepjes en de ui in halve ringen. Rasp de winterpeen.',
      'Bak het gehakt rul met 1 eetlepel kerriepoeder. Bak de ui 2 minuten mee.',
      'Voeg de kool, winterpeen en een scheutje water toe en roerbak 8 minuten tot de kool beetgaar is. Maak af met 1 eetlepel ketjap en peper en serveer met de rijst.',
    ],
  },

  // Vis
  {
    id: 'penne-tonijn',
    title: 'Volkoren pasta met tonijn, courgette en tomaat',
    diet: 'vis', minutes: 20, pans: 2, base: 'pasta', family: 'pasta-vis',
    ingredients: [['tonijn', 1], ['ui', 100], ['knoflook', 10], ['courgette', 300], ['tomatenblokjes', 400], ['doperwten', 100], ['pasta', 160]],
    pantry: ['olie', 'italiaans', 'zout'],
    steps: [
      'Kook de pasta volgens de verpakking. Doe de doperwten de laatste 2 minuten erbij.',
      'Snipper de ui en knoflook en snijd de courgette in halve plakjes.',
      'Bak de ui en courgette 5 minuten in olie. Bak de knoflook kort mee, voeg de tomatenblokjes en 1 theelepel Italiaanse kruiden toe en laat 8 minuten pruttelen.',
      'Roer de uitgelekte tonijn en de pasta door de saus. Maak af met peper en zout.',
    ],
  },
  {
    id: 'witvis-oven',
    title: 'Witvis uit de oven met sperziebonen en aardappel',
    diet: 'vis', minutes: 30, pans: 2, base: 'aardappel', family: 'agv',
    ingredients: [['witvis', 250], ['aardappelen', 500], ['sperziebonen', 400], ['tomaten', 300], ['citroen', 1]],
    pantry: ['olie', 'mosterd', 'zout'],
    steps: [
      'Verwarm de oven voor op 200 graden. Laat de vis ontdooien: leg hem \'s ochtends in de koelkast, of 20 minuten in de verpakking in koud water.',
      'Schil de aardappelen, snijd ze in stukken en kook ze in 18 minuten gaar. Kook de sperziebonen de laatste 8 minuten mee.',
      'Leg de vis in een ovenschaal. Bestrijk met een dun laagje mosterd en besprenkel met olie, peper en zout. Leg de tomaten in parten eromheen en bak 15 minuten.',
      'Giet de aardappelen en bonen af. Serveer met de vis, de tomaten en een partje citroen.',
    ],
  },
  {
    id: 'viscurry',
    title: 'Viscurry met spinazie',
    diet: 'vis', minutes: 25, pans: 2, base: 'rijst', family: 'curry',
    ingredients: [['witvis', 250], ['ui', 100], ['knoflook', 10], ['spinazie', 300], ['tomatenblokjes', 400], ['kokosmelk', 200], ['rijst', 150]],
    pantry: ['olie', 'kerrie', 'zout'],
    steps: [
      'Kook de rijst volgens de verpakking. Laat de vis ontdooien in de verpakking in koud water.',
      'Snipper de ui en knoflook en fruit ze 3 minuten in olie. Bak 1 eetlepel kerriepoeder kort mee.',
      'Voeg de tomatenblokjes en kokosmelk toe en laat 8 minuten pruttelen. Roer de spinazie erdoor.',
      'Snijd de vis in grote stukken, leg ze in de saus en laat ze met het deksel erop in 6 minuten gaar worden. Maak af met zout en serveer met de rijst.',
    ],
  },
  {
    id: 'makreelsalade',
    title: 'Aardappelsalade met makreel en rode biet',
    diet: 'vis', minutes: 25, pans: 1, base: 'aardappel', family: 'salade',
    ingredients: [['makreel', 250], ['aardappelen', 400], ['bieten', 500], ['komkommer', 1], ['ui', 50], ['yoghurt', 150]],
    pantry: ['mosterd', 'azijn', 'zout'],
    steps: [
      'Boen de aardappelen schoon, snijd ze in stukken en kook ze in 15 minuten gaar. Giet af en laat ze even uitdampen.',
      'Snijd de bieten en komkommer in blokjes en snipper de ui heel fijn.',
      'Roer een dressing van de yoghurt, 1 eetlepel mosterd, 1 eetlepel azijn, peper en zout.',
      'Meng de aardappelen, bieten, komkommer en ui met de dressing. Verdeel de uitgelekte makreel in stukken erover.',
    ],
  },
  {
    id: 'vis-prei',
    title: 'Witvis met prei en aardappel uit één pan',
    diet: 'vis', minutes: 30, pans: 1, base: 'aardappel', family: 'eenpans',
    ingredients: [['witvis', 250], ['prei', 400], ['winterpeen', 200], ['aardappelen', 500]],
    pantry: ['olie', 'bouillon', 'mosterd', 'melk', 'zout'],
    steps: [
      'Laat de vis ontdooien in de verpakking in koud water. Schil de aardappelen en snijd ze in dunne plakjes. Snijd de prei in ringen en de winterpeen in dunne plakjes.',
      'Bak de prei en winterpeen 3 minuten in olie in een hapjespan. Voeg de aardappel, 250 ml water en een bouillonblokje toe. Doe het deksel erop en laat 12 minuten zacht koken.',
      'Roer 1 eetlepel mosterd en een scheut melk erdoor. Leg de vis in stukken bovenop, maal er peper over, doe het deksel erop en laat de vis in 7 minuten gaar worden.',
    ],
  },
  {
    id: 'couscous-tonijn',
    title: 'Couscoussalade met tonijn, tomaat en komkommer',
    diet: 'vis', minutes: 15, pans: 0, base: 'couscous', family: 'salade',
    ingredients: [['couscous', 140], ['tonijn', 1], ['kikkererwten', 1], ['tomaten', 300], ['komkommer', 1], ['paprika', 160], ['citroen', 1]],
    pantry: ['olie', 'komijn', 'zout'],
    steps: [
      'Doe de couscous in een kom met een snuf zout en 1 theelepel komijn. Giet er 175 ml kokend water over, dek af en laat 5 minuten staan.',
      'Snijd de tomaten, komkommer en paprika in blokjes. Spoel de kikkererwten af.',
      'Roer de couscous los met een vork. Meng met de groente, kikkererwten, 2 eetlepels olie en het sap van de citroen.',
      'Verdeel de uitgelekte tonijn erover en maak af met peper en zout.',
    ],
  },
  {
    id: 'tonijnsalade',
    title: 'Tonijnsalade met witte bonen en tomaat',
    diet: 'vis', minutes: 10, pans: 0, base: 'brood', family: 'salade',
    ingredients: [['tonijn', 1], ['witte-bonen', 1], ['tomaten', 300], ['komkommer', 1], ['ui', 50], ['citroen', 1]],
    pantry: ['olie', 'zout', 'brood'],
    steps: [
      'Spoel de bonen af in een vergiet. Snijd de tomaten en komkommer in blokjes en de ui in dunne ringen.',
      'Meng alles met 2 eetlepels olie, het sap van de citroen, peper en zout.',
      'Verdeel de uitgelekte tonijn erover en eet er volkorenbrood bij.',
    ],
  },
  {
    id: 'pasta-zalm',
    title: 'Volkoren pasta met zalm, prei en doperwten',
    diet: 'vis', minutes: 20, pans: 2, base: 'pasta', family: 'pasta-vis',
    ingredients: [['zalm', 180], ['pasta', 160], ['prei', 400], ['doperwten', 200]],
    pantry: ['olie', 'mosterd', 'zout'],
    steps: [
      'Kook de pasta volgens de verpakking. Doe de doperwten de laatste 3 minuten erbij. Schep een kopje kookvocht uit de pan en giet af.',
      'Bestrooi de zalm met peper en zout. Bak hem in olie 4 minuten op de huid en 3 minuten op de andere kant. Haal hem uit de pan, trek de huid eraf en verdeel de vis in grove stukken.',
      'Snijd de prei in dunne ringen en was ze in een vergiet. Bak de prei in dezelfde pan in 6 minuten zacht.',
      'Schep de pasta, doperwten, 1 theelepel mosterd en een scheutje kookvocht door de prei. Schep de zalm er voorzichtig door en maak af met peper.',
    ],
  },
  {
    id: 'zalm-aardappel',
    title: 'Gebakken zalm met wortel, sperziebonen en aardappel',
    diet: 'vis', minutes: 25, pans: 2, base: 'aardappel', family: 'agv',
    ingredients: [['zalm', 180], ['aardappelen', 500], ['winterpeen', 300], ['sperziebonen', 300]],
    pantry: ['olie', 'mosterd', 'azijn', 'zout'],
    steps: [
      'Schil de aardappelen en snijd ze in stukken. Snijd de winterpeen in plakken. Kook de aardappelen en winterpeen samen in 18 minuten gaar. Doe de sperziebonen de laatste 8 minuten erbij.',
      'Bestrooi de zalm met peper en zout. Bak hem in olie 4 minuten op de huid en 3 minuten op de andere kant.',
      'Roer een sausje van 1 eetlepel mosterd, 1 eetlepel olie, 1 eetlepel azijn en 2 eetlepels kookvocht.',
      'Giet de aardappelen en groente af en verdeel ze over de borden. Halveer de zalm, leg hem erbij en schenk het sausje erover.',
    ],
  },
  {
    id: 'zalm-rijst',
    title: 'Rijst met zalm, spitskool en wortel',
    diet: 'vis', minutes: 25, pans: 2, base: 'rijst', family: 'roerbak',
    ingredients: [['zalm', 180], ['rijst', 150], ['kool', 400], ['winterpeen', 200], ['ui', 100]],
    pantry: ['olie', 'ketjap', 'sambal'],
    steps: [
      'Kook de rijst volgens de verpakking.',
      'Bak de zalm in een koekenpan of wok met olie 4 minuten op de huid en 3 minuten op de andere kant. Haal hem uit de pan, trek de huid eraf en verdeel de vis in grove stukken.',
      'Snijd de kool in smalle reepjes, de winterpeen in dunne plakjes en de ui in halve ringen. Roerbak de groente 6 minuten in dezelfde pan.',
      'Schep de rijst en 2 eetlepels ketjap door de groente en bak 2 minuten op hoog vuur. Verdeel de zalm erover en geef er sambal bij.',
    ],
  },
];

export const RECIPE_BY_ID: Record<string, Recipe> = Object.fromEntries(RECIPES.map((r) => [r.id, r]));
