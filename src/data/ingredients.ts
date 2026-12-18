/**
 * De ingrediënten waar recepten uit bestaan, en de regels waarmee we er
 * supermarktproducten bij zoeken. Eén plek, zodat recepten en prijzen altijd
 * over hetzelfde praten.
 */

export type Unit = 'g' | 'ml' | 'st';
export type Aisle = 'groente' | 'houdbaar' | 'zuivel' | 'vlees-vis' | 'diepvries' | 'voorraad';
export type Kind = 'groente' | 'peulvrucht' | 'graan' | 'aardappel' | 'zuivel' | 'ei' | 'vlees' | 'vis' | 'overig';
/** Hoe lang iets goed blijft na aankoop. Bepaalt hoe zwaar een restje telt. */
export type Keeps = 'dagen' | 'week' | 'lang';

export interface Rule {
  /** Moet precies passen op de kern van de naam (zonder merk, maat en verpakking). */
  core?: RegExp;
  /** Moet ergens in de naam voorkomen. */
  any?: RegExp;
  /** Moet daarnaast ook voorkomen. */
  all?: RegExp;
  /** Mag niet voorkomen. */
  not?: RegExp;
  /** Algemene filter op kant-en-klaar, sauzen, snacks enzovoort. Standaard aan. */
  junk?: boolean;
  /** Als er producten zijn die hierop passen, kiezen we alleen daaruit. */
  prefer?: RegExp;
  /** Toegestane inhoud per verpakking, in de eenheid van het ingrediënt. */
  size?: [number, number];
  /** Inhoudsmaten die we overslaan: de vaste maten van potten als we vers of diepvries zoeken. */
  skip?: number[];
  /** Voor blikken en potten die we per stuk tellen: toegestaan gewicht per blik in gram. */
  can?: [number, number];
  /** Gewicht van een klein blik, dat als een half blik telt. */
  canHalf?: [number, number];
  /** Gewicht van een grote pot, die als twee blikken telt. */
  canDouble?: [number, number];
  /** Geloofwaardige prijs per kilo, liter of stuk. Alles daarbuiten is een verkeerde match. */
  ppu: [number, number];
}

export interface Ingredient {
  id: string;
  name: string;
  unit: Unit;
  aisle: Aisle;
  kind: Kind;
  keeps: Keeps;
  wholegrain?: boolean;
  /** Gewicht en naam van één los stuk zoals het in de winkel ligt. */
  piece?: { g: number; one: string; many: string };
  /** Hoe we een hoeveelheid in een recept tonen, als dat anders is dan per winkelstuk. */
  show?: { g: number; one: string; many: string };
  /** Voor ingrediënten per stuk: enkelvoud en meervoud. */
  count?: { one: string; many: string };
  /** Eetbaar gewicht per stuk in gram (uitgelekt blik, komkommer). Voor de gezondheidscheck. */
  gPerSt?: number;
  /** Eetbaar deel van het gewicht, bijvoorbeeld bij vlees met bot. */
  edible?: number;
  match: Rule;
}

const produce = (
  id: string, name: string, keeps: Keeps, rule: Rule,
  extra: Partial<Ingredient> = {},
): Ingredient => ({ id, name, unit: 'g', aisle: 'groente', kind: 'groente', keeps, match: rule, ...extra });

/**
 * Recepten rekenen met een gewoon blik of pot peulvruchten van ongeveer 400 gram.
 * Een klein blik van 200 gram telt als half, een grote pot van 700 gram als twee.
 */
const PULSES = { can: [290, 480], canHalf: [150, 235], canDouble: [600, 850] } satisfies Partial<Rule>;

const can = (id: string, name: string, kind: Kind, rule: Rule, extra: Partial<Ingredient> = {}): Ingredient => ({
  id, name, unit: 'st', aisle: 'houdbaar', kind, keeps: 'lang',
  count: { one: `blik ${name}`, many: `blikken ${name}` }, match: rule, ...extra,
});

export const INGREDIENTS: Ingredient[] = [
  // Groente
  produce('ui', 'uien', 'lang', {
    core: /^(gele |bruine )?(uien|ui)( geel| gele| grof| middel| half fijn| fijn)*$/,
    size: [450, 2500], ppu: [0.5, 4.5],
  }, { piece: { g: 100, one: 'ui', many: 'uien' } }),
  produce('knoflook', 'knoflook', 'lang', {
    core: /^(witte )?(knoflook|knoflookbol|knoflookbollen|knoflook bol|knoflook bollen)( wit)?$/,
    size: [40, 300], ppu: [3, 30],
  }, {
    kind: 'overig',
    piece: { g: 50, one: 'bol knoflook', many: 'bollen knoflook' },
    show: { g: 5, one: 'teentje knoflook', many: 'teentjes knoflook' },
  }),
  produce('winterpeen', 'winterpeen', 'week', {
    core: /^(winterpeen|winterwortel|winterwortelen|wortelen|wortels|wortel|peen|waspeen|was en winterpeen)( geschrapt| gewassen)?$/,
    size: [400, 2000], ppu: [0.6, 4.5],
  }, { piece: { g: 100, one: 'winterpeen', many: 'winterpenen' } }),
  produce('paprika', 'paprika', 'week', {
    core: /^((rode|gele|groene|oranje) paprika|paprika( s)?( rood| geel| groen| oranje| rode| gele| groene| mix| trio| stoplicht| 3 kleuren)?|paprikamix|stoplicht paprika|mix paprika|trio paprika|paprika mix (rood geel groen|3 kleuren))$/,
    size: [140, 1000], ppu: [2, 14],
  }, { piece: { g: 160, one: 'paprika', many: "paprika's" } }),
  produce('courgette', 'courgette', 'week', {
    core: /^(groene )?(courgette|courgettes)( groen)?$/,
    size: [250, 1000], ppu: [1.5, 8],
  }, { piece: { g: 300, one: 'courgette', many: 'courgettes' } }),
  produce('prei', 'prei', 'week', {
    core: /^(prei|preien)$/,
    size: [150, 1000], ppu: [1.5, 9],
  }, { piece: { g: 200, one: 'prei', many: 'preien' } }),
  produce('broccoli', 'broccoli', 'dagen', {
    core: /^broccoli$/,
    size: [300, 1000], ppu: [1.5, 8],
  }, { piece: { g: 500, one: 'broccoli', many: "broccoli's" } }),
  produce('bloemkool', 'bloemkool', 'week', {
    core: /^bloemkool$/,
    size: [500, 1500], ppu: [1, 6],
  }, { piece: { g: 900, one: 'bloemkool', many: 'bloemkolen' } }),
  produce('spinazie', 'diepvriesspinazie', 'lang', {
    any: /\b(spinazie|bladspinazie)\b/,
    not: /\b(creme|room|kaas|pasta|tortellini|ravioli|tagliatelle|lasagne|gnocchi|cannelloni|tortilla|kruiden|feta|ricotta|zalm|ei|omelet|vegetarisch\w*|pannenkoek\w*|jong|jonge|mix|rucola|veldsla|slamix|sla|snack|noedels|mie|borek|flammkuchen|risotto|curry|met|wilde|rood|rode|hak|pot|glas)\b/,
    size: [440, 1000], ppu: [1.2, 9],
  }, { aisle: 'diepvries', keeps: 'lang' }),
  produce('boerenkool', 'boerenkool', 'week', {
    any: /\bboerenkool\b/,
    not: /\b(rookworst|spek\w*|worst|puree|met|mix|pot|glas|hak)\b/,
    size: [250, 1000], ppu: [1.5, 9],
  }),
  produce('sperziebonen', 'sperziebonen', 'week', {
    any: /\bsperziebonen\b/,
    not: /\b(pot|blik|glas|hak|bonduelle|zoetzuur|met|mix)\b/,
    size: [300, 1000], skip: [340, 355, 370, 660, 680, 720], ppu: [1.5, 9],
  }),
  produce('champignons', 'champignons', 'dagen', {
    core: /^(paddenstoelen )?((witte |kastanje )?champignons( wit| fijn| middel| grof)?|kastanjechampignons)$/,
    size: [200, 600], ppu: [2.5, 12],
  }),
  produce('tomaten', 'tomaten', 'week', {
    core: /^(tomaten|tomaat|trostomaten|tros tomaten|vleestomaten|vlees tomaten|romatomaten|roma tomaten|pruimtomaten|pruim tomaten|ronde tomaten|tomaten rond|losse tomaten)$/,
    size: [300, 1200], ppu: [1.5, 9],
  }, { piece: { g: 100, one: 'tomaat', many: 'tomaten' } }),
  produce('komkommer', 'komkommer', 'week', {
    core: /^(komkommer|komkommers)$/,
    size: [1, 3], ppu: [0.5, 2.5],
  }, { unit: 'st', count: { one: 'komkommer', many: 'komkommers' }, gPerSt: 350 }),
  produce('aubergine', 'aubergine', 'week', {
    core: /^aubergines?$/,
    size: [1, 3], ppu: [0.4, 2.8],
  }, { unit: 'st', count: { one: 'aubergine', many: 'aubergines' }, gPerSt: 300 }),
  produce('pompoen', 'pompoen', 'lang', {
    core: /^((oranje|hokkaido|fles|butternut) pompoen|pompoen( oranje| hokkaido| butternut)?|flespompoen|butternut|pompoenblokjes|pompoen blokjes|flespompoen blokjes|stukjes pompoen|pompoen stukjes)$/,
    size: [350, 2000], ppu: [0.8, 9],
  }, { piece: { g: 1000, one: 'pompoen', many: 'pompoenen' } }),
  produce('aardappelen', 'aardappelen', 'lang', {
    any: /\b(aardappelen|aardappels)\b/,
    not: /\b(zoete|krieltjes|kriel|gebakken|gesneden|schijfjes|partjes|blokjes|puree|kroketjes|rosti|frites|friet|gratin|voorgekookt\w*|gekookte?|geschilde?|meel|zetmeel|wedges|roseval|truffel|rooster|ovenaardappel\w*|bakaardappel\w*|grillaardappel\w*|snack|opperdoezer|kruiden|spek|met|pof\w*|mini|kleine)\b/,
    size: [900, 5000], ppu: [0.5, 2.8],
  }, { kind: 'aardappel' }),
  produce('bieten', 'gekookte bieten', 'lang', {
    any: /\b(bieten|bietjes)\b/,
    // Gekookte bieten zitten vacuüm per 500 gram en zijn bijna altijd biologisch; niet elke winkel zet "gekookt" in de naam.
    all: /\b(gekookte?|voorgekookte?|gestoomde?|bio|biologisch|biologische)\b/,
    not: /\b(blokjes|schijfjes|schijven|reepjes|sticks|pot|glas|zoetzuur|hak|geraspte?|met|in|kroten?|ui|los)\b/,
    prefer: /\b(gekookte?|voorgekookte?|gestoomde?)\b/,
    size: [450, 550], ppu: [1.2, 6],
  }),
  produce('kool', 'spitskool of witte kool', 'week', {
    core: /^((groene )?spitskool( groen)?|witte kool|wittekool)$/,
    size: [500, 2000], ppu: [0.7, 5],
  }, { piece: { g: 800, one: 'spitskool', many: 'spitskolen' } }),
  produce('zuurkool', 'zuurkool', 'lang', {
    any: /\b(zuurkool|wijnzuurkool|kruidenzuurkool)\b/,
    not: /\b(spek|rookworst|worst|stukje|mix|ovenschotel|creme|ananas|ham|vlees|bigos|gember|kurkuma|biet|kerrie)\b/,
    size: [450, 1000], ppu: [1, 5],
  }),
  produce('citroen', 'citroen', 'week', {
    core: /^(onbespoten |grote )?(citroenen|citroen)( onbespoten)?$/,
    size: [1, 8], ppu: [0.25, 1.2],
  }, { unit: 'st', kind: 'overig', count: { one: 'citroen', many: 'citroenen' }, piece: { g: 120, one: 'citroen', many: 'citroenen' } }),
  produce('doperwten', 'doperwten', 'lang', {
    any: /\b(doperwten|doperwtjes|tuinerwten)\b/,
    not: /\b(wortel\w*|worteltjes|met|mais|mix|kapucijners|peultjes|sugarsnaps|spliterwten|wasabi|gedroogde?|kikkererwten|eiwit|pasta|en)\b/,
    size: [300, 1000], skip: [340, 350, 355, 370, 660, 680, 720], ppu: [1, 7],
  }, { aisle: 'diepvries' }),

  // Houdbaar
  {
    id: 'tomatenblokjes', name: 'tomatenblokjes', unit: 'g', aisle: 'houdbaar', kind: 'groente', keeps: 'lang',
    count: { one: 'blik tomatenblokjes', many: 'blikken tomatenblokjes' },
    show: { g: 400, one: 'blik tomatenblokjes', many: 'blikken tomatenblokjes' },
    match: {
      // Gepelde tomaten doen hetzelfde werk: je prakt ze fijn in de pan.
      any: /\b(tomatenblokjes|tomaten blokjes|tomatenstukjes|tomaatblokjes|polpa|gepelde tomaten|tomaten gepelde?|pomodori pelati)\b/,
      not: /\b(basilicum|knoflook|ui|uien|kruiden|oregano|chili|pikant\w*|olijf\w*|gegrild\w*|paprika|peper|gekruid|wijn|zongedroogde?|passata|ketchup|fijne tomatenblokjes met)\b/,
      size: [380, 500], ppu: [0.9, 4],
    },
  },
  {
    id: 'kokosmelk', name: 'kokosmelk', unit: 'ml', aisle: 'houdbaar', kind: 'overig', keeps: 'lang',
    match: {
      any: /\b(kokosmelk|cocosmelk|santen)\b/,
      not: /\b(poeder|creme|cream|rijst|barista|chocola\w*|yoghurt|water|blokje|blok|pasta|curry|alpro|ongezoet|plantaardige|koffie|shampoo|douche\w*|bodylotion|creamed|gecondenseerd\w*|light|soda)\b/,
      size: [160, 1000], ppu: [1.5, 9],
    },
  },
  can('mais', 'mais', 'groente', {
    any: /\b(mais|maiskorrels|crispy mais|zoete mais|suikermais)\b/,
    not: /\b(kolf\w*|kolven|maiskolf\w*|pop\w*|wafels|meel|zetmeel|maizena|tortilla\w*|taco|nacho\w*|olie|kip|maiskip|cracker\w*|toast|rijstwafel\w*|maiswafel\w*|mexicaanse|mix|met|erwten|wortel\w*|bonen|mini|gegrilde?|brood|pap|griesmeel|polenta|vlokken|cornflakes|puff\w*|snack|kiemolie|gepofte?)\b/,
    can: [130, 350], ppu: [0.4, 2.2],
  }, { count: { one: 'blikje mais', many: 'blikjes mais' }, gPerSt: 150 }),
  can('kidneybonen', 'kidneybonen', 'peulvrucht', {
    any: /\b(kidneybonen|kidney bonen|kidney boon|kidney beans)\b/,
    not: /\b(chili|chilisaus|mix|bonenmix|gedroogde?|mexicaanse|taco|burrito|con carne|sin carne|kruiden|in chilisaus)\b/,
    ...PULSES, ppu: [0.45, 3.2],
  }, { gPerSt: 240 }),
  can('kikkererwten', 'kikkererwten', 'peulvrucht', {
    any: /\b(kikkererwten|kikkererwt|kikker erwten|chickpeas|kekers)\b/,
    not: /\b(gedroogde?|meel|penne|fusilli|spaghetti|falafel|curry|geroosterde?|snack|rijst|couscous|tajine|masala|mix|kruiden|puff\w*|wafels|crackers|bloem|tempeh|balletjes|gekruide?|pasta)\b/,
    ...PULSES, ppu: [0.45, 3.2],
  }, { gPerSt: 240 }),
  can('witte-bonen', 'witte bonen', 'peulvrucht', {
    any: /\b(witte bonen|cannellini\w*|reuzenbonen)\b/,
    not: /\b(tomatensaus|chili|gedroogde?|mix|met|heinz|bonensoep)\b/,
    ...PULSES, ppu: [0.45, 3.2],
  }, { gPerSt: 240 }),
  can('bruine-bonen', 'bruine bonen', 'peulvrucht', {
    any: /\bbruine bonen\b/,
    not: /\b(stoof|gedroogde?|tomatensaus|chili|ham|rund|aardappel|spek|stroop)\b/,
    ...PULSES, ppu: [0.45, 3.2],
  }, { count: { one: 'blik of pot bruine bonen', many: 'blikken of potten bruine bonen' }, gPerSt: 240 }),
  can('linzen', 'linzen', 'peulvrucht', {
    any: /\blinzen\b/,
    not: /\b(rode|gele|oranje|gedroogde?|curry|dahl|dal|penne|fusilli|spaghetti|pasta|wafels|mix|balletjes|bolognese|meel|masala|ragout|stoof\w*|gekiemde?|met)\b/,
    ...PULSES, ppu: [0.45, 3.2],
  }, { count: { one: 'blik of pot linzen', many: 'blikken of potten linzen' }, gPerSt: 240 }),
  {
    id: 'rode-linzen', name: 'rode linzen', unit: 'g', aisle: 'houdbaar', kind: 'peulvrucht', keeps: 'lang',
    match: {
      any: /\b(rode linzen|linzen rood|rode splitlinzen)\b/,
      not: /\b(curry|dahl|dal|pasta|penne|fusilli|spaghetti|wafels|mix|masala|kokos|met)\b/,
      size: [300, 1000], ppu: [2, 9],
    },
  },
  {
    // Eén soort voor alle pastagerechten: zo maak je met twee recepten samen één pak op.
    id: 'pasta', name: 'volkoren pasta', unit: 'g', aisle: 'houdbaar', kind: 'graan', keeps: 'lang', wholegrain: true,
    match: {
      any: /\b(penne|fusilli|macaroni|elleboogjes|rigate|rigatoni|spaghetti)\b/, all: /\bvolkoren\b/,
      not: /\b(half|bolognese|carbonara|kruiden|mix|glutenvrij\w*|linzen|kikkererwten|courgette|groente|napoletana|arrabbiata|tonijn|aglio|spelt|kaas|ham|tomaat|wortel|mlt)\b/,
      size: [400, 1000], ppu: [0.8, 6],
    },
  },
  {
    id: 'rijst', name: 'zilvervliesrijst', unit: 'g', aisle: 'houdbaar', kind: 'graan', keeps: 'lang', wholegrain: true,
    match: {
      any: /\b(zilvervliesrijst|zilvervlies rijst|zilvervlies|volkoren rijst|bruine rijst)\b/,
      not: /\b(kookbuiltjes|builtjes|microwave|magnetron|voorgekookte?|express|minuut|minuten|pouch|wafels|rijstwafels|meergranen|met|quinoa|linzen|notenrijst|risotto|pap|bloem|meel|noedels|mie|cups?|stoomzak\w*|kip|groenten?)\b/,
      size: [400, 1000], ppu: [1.2, 6],
    },
  },
  {
    id: 'couscous', name: 'volkoren couscous', unit: 'g', aisle: 'houdbaar', kind: 'graan', keeps: 'lang', wholegrain: true,
    match: {
      any: /\bcouscous\b/,
      not: /\b(kruiden\w*|gekruid\w*|parel\w*|mix|marokkaanse?|met|groente\w*|tomaat|kip|tajine|ras|bloemkool\w*|broccoli\w*|cups?|pot|tabouleh|taboule)\b/,
      prefer: /\bvolkoren\b/,
      size: [250, 1000], ppu: [1.5, 8],
    },
  },
  {
    id: 'bulgur', name: 'bulgur', unit: 'g', aisle: 'houdbaar', kind: 'graan', keeps: 'lang', wholegrain: true,
    match: {
      any: /\bbulgur\b/,
      not: /\b(hutspot|bowl|kruiden\w*|gekruid\w*|mix|met|quinoa|linzen|groente\w*|tomaat|kip|kalkoen|falafel|pilav|kisir|cups?|pot)\b/,
      prefer: /\bvolkoren\b/,
      size: [250, 1000], ppu: [1.2, 9],
    },
  },

  // Zuivel en eieren
  {
    id: 'eieren', name: 'eieren', unit: 'st', aisle: 'zuivel', kind: 'ei', keeps: 'lang',
    count: { one: 'ei', many: 'eieren' },
    match: {
      any: /\b(eieren|scharreleieren|uitloopeieren|eitjes)\b/,
      not: /\b(gekookte?|paas\w*|chocolade|kwartel\w*|eendeneieren|mie|noedels|pasta|koek\w*|koeken|beschuit|likeur|advocaat|scrambled|vloeibaar|eiwit|poeder|surprise|kinder|gevulde?|mayo\w*|gekleurde?|gebakken|lasagne|tagliatelle)\b/,
      size: [4, 30], ppu: [0.15, 0.75],
    },
  },
  {
    id: 'feta', name: 'feta', unit: 'g', aisle: 'zuivel', kind: 'zuivel', keeps: 'week',
    match: {
      any: /\b(feta|witte kaas|salade kaas|saladekaas)\b/,
      not: /\b(olie|olijven|gemarineerde?|kruiden|tomaat|spread|dip|burger|pizza|quiche|pasta|wrap|spinazie|creme|creamy|verkruimeld|plantaardig\w*|vegan|pepers?|gevulde?|tzatziki|borek|flammkuchen|soep|saus|gegrild\w*|blokjes|met|salade(?! kaas)|light|geiten\w*|knoflook|sandwich|maaltijd\w*)\b/,
      junk: false, size: [140, 400], ppu: [5, 22],
    },
  },
  {
    // Een bol in vocht. Winkels noemen het gewicht met of zonder vocht, dus we tellen per bol.
    id: 'mozzarella', name: 'mozzarella', unit: 'st', aisle: 'zuivel', kind: 'zuivel', keeps: 'week',
    count: { one: 'bol mozzarella', many: 'bollen mozzarella' }, gPerSt: 125,
    match: {
      any: /\bmozzarella\b/,
      not: /\b(mini\w*|bolletjes|geraspt\w*|rasp|plakken|pizza|sticks?|buffel\w*|bufala|burrata|light|lactosevrij\w*|gerookt\w*|flatbread|pasta|tomaat|ciliegine|pearls|parels|snack|panini|tosti|vegan|plantaardig\w*|blok|block|cucina|balls|garlic|krokant\w*|gepaneerd\w*)\b/,
      junk: false, can: [110, 330], ppu: [0.6, 4.5],
    },
  },
  {
    id: 'yoghurt', name: 'yoghurt', unit: 'ml', aisle: 'zuivel', kind: 'zuivel', keeps: 'week',
    match: {
      any: /\byoghurt\b/, all: /\b(magere?|halfvolle?|volle?|griekse?|naturel|turkse?|bulgaarse?|boeren)\b/,
      not: /\b(vanille|aardbei\w*|fruit|perzik|kers\w*|framboos|frambozen|bosvruchten|bosbes\w*|mango|kokos|stracciatella|honing|muesli|toetje|soja|plantaardig\w*|skyr|kwark|kinder|limoen|citroen|peer|appel|banaan|walnoot|noten|granola|cruesli|pure|chocola\w*|karamel|knoflook|tzatziki|passie\w*|abrikoos|ananas|bes|bessen|lemon|mokka|koffie|hazelnoot|pistache|duo|mix|rabarber|sinaasappel|geit\w*|schapen\w*|lactosevrij\w*|met|zero)\b/,
      size: [450, 1000], ppu: [0.7, 4.5],
    },
  },
  {
    id: 'tofu', name: 'tofu', unit: 'g', aisle: 'zuivel', kind: 'peulvrucht', keeps: 'week',
    match: {
      any: /\b(tofu|tahoe)\b/,
      not: /\b(gerookte?|rooksmaak|zachte?|zijden|silken|gemarineerde?|gekruide?|reepjes|blokjes|style|gyoza|kimbap|crunchy|fried|vleesvervanger)\b/,
      size: [250, 1000], ppu: [2.5, 12],
    },
  },

  // Vlees en vis
  {
    id: 'rundergehakt', name: 'rundergehakt', unit: 'g', aisle: 'vlees-vis', kind: 'vlees', keeps: 'dagen',
    match: {
      any: /\b(rundergehakt|runder gehakt)\b/,
      not: /\b(gekruid\w*|kruiden|ballen|tartaar|half|hoh|varkens\w*|kip\w*|vegetarisch\w*|vega\w*|plantaardig\w*|mix|diepvries)\b/,
      size: [250, 1000], ppu: [5.5, 26],
    },
  },
  {
    id: 'kipdijfilet', name: 'kipdijfilet', unit: 'g', aisle: 'vlees-vis', kind: 'vlees', keeps: 'dagen',
    match: {
      any: /\b(kipdijfilet|kipdijfilets|kipdij filet|kippendijfilet)\b/,
      not: /\b(gemarineerd\w*|gekruid\w*|kruiden|reepjes|blokjes|shoarma|gyros|sate|bbq|piri|ketjap|teriyaki|knoflook|tandoori|japanse|oosterse|spies\w*|krokant\w*|gepaneerd\w*|rollade|gerookt\w*|gegrild\w*|gegaard\w*|vleeswaren|plakken|plakjes|kerrie|curry|honing|sweet|chili|hot|spicy|mosterd|roomkaas|gevuld\w*|sticks?|met|oven|doner)\b/,
      size: [180, 1200], ppu: [6, 30],
    },
  },
  {
    id: 'kipdrumsticks', name: 'kipdrumsticks', unit: 'g', aisle: 'vlees-vis', kind: 'vlees', keeps: 'dagen', edible: 0.5,
    match: {
      any: /\b(drumsticks|drumstick|kipdrumsticks|kippenbouten|kippenpoten|kipbouten)\b/,
      not: /\b(gemarineerd\w*|gekruid\w*|kruiden|bbq|piri|ketjap|sate|hot|spicy|gegaard\w*|gebraden|gegrild\w*|gerookt\w*|krokant\w*|gepaneerd\w*|wings|honing|sweet|chili|tandoori|knoflook|paprika|japanse|oosterse|diepvries|mini|hapjes|met)\b/,
      size: [220, 2000], ppu: [2.5, 14],
    },
  },
  {
    id: 'zalm', name: 'zalmfilet', unit: 'g', aisle: 'vlees-vis', kind: 'vis', keeps: 'dagen',
    match: {
      any: /\b(zalmfilet|zalmfilets|zalm filet|zalmmoot|zalmmoten)\b/,
      not: /\b(gerookte?|warmgerookte?|koudgerookte?|gemarineerde?|gekruide?|kruiden\w*|limoen|dille|knoflook|citroen|peper|bbq|teriyaki|pesto|korst|spinazie|roomkaas|papillot|strips|blokjes|plantaardig\w*|plant|minute|pets|rosewood|sashimi|carpaccio|tartaar|spies\w*|wellington|bladerdeeg)\b/,
      size: [110, 1200], ppu: [10, 45],
    },
  },
  can('tonijn', 'tonijn', 'vis', {
    any: /\b(tonijn|tonijnstukken|tonijnmoot|tonijnfilet)\b/,
    all: /\b(water|olie|olijfolie|zonnebloemolie|naturel|nat|stukken|moot)\b/,
    not: /\b(spread|pasta|whiskas|felix|sheba|gourmet|steak|vers|verse|diepvries|tomatensaus|mosterd|curry|mexican\w*|groenten?|mais|bonen|couscous|rijst|chili|sweet|pikant\w*|citroen|knoflook|kruiden|gerookt\w*|creations|infusion\w*|pate|thai|oriental|met)\b/,
    can: [100, 210], ppu: [0.7, 4.5],
  }, { aisle: 'houdbaar', count: { one: 'blikje tonijn', many: 'blikjes tonijn' }, gPerSt: 110 }),
  {
    id: 'makreel', name: 'makreelfilet', unit: 'g', aisle: 'houdbaar', kind: 'vis', keeps: 'lang',
    show: { g: 125, one: 'blikje makreelfilet', many: 'blikjes makreelfilet' },
    match: {
      any: /\b(makreel|makreelfilet|makreelfilets)\b/,
      all: /\b(filet|filets|makreelfilet|makreelfilets|water|olie|zonnebloemolie|olijfolie)\b/,
      not: /\b(spread|pate|tomatensaus|mosterd\w*|curry|hele|heel|verse?|diepvries|rijst|mousse|rollade|toast|kaas|met)\b/,
      size: [110, 500], ppu: [6, 30],
    },
  },
  {
    id: 'witvis', name: 'witvis', unit: 'g', aisle: 'diepvries', kind: 'vis', keeps: 'lang',
    match: {
      any: /\b(koolvis|koolvisfilet\w*|pangasius\w*|kabeljauw\w*|witvis\w*|schelvis\w*|heek\w*|tilapia\w*|pollock)\b/,
      not: /\b(gepaneerd\w*|paneer\w*|sticks?|vissticks|kibbeling|lekkerbek\w*|bordelaise|roomsaus|krokant\w*|korst\w*|crispy|gekruid\w*|gemarineerd\w*|ovenschotel|pasta|rijst|tempura|beslag|gebakken|gerookt\w*|gezouten|bakkeljauw|lever|kuit|spies\w*|gratin\w*|florentine|kruidenkorst|schlemmer\w*|vispannetje|visschotel|mediterran\w*|provencaal\w*|knoflook|citroen|peterselie|dille|boter|met|in|a la)\b/,
      size: [300, 1200], ppu: [5, 26],
    },
  },
];

export const INGREDIENT_BY_ID: Record<string, Ingredient> = Object.fromEntries(INGREDIENTS.map((i) => [i.id, i]));

/**
 * Iets uit de voorraadkast. Dat zit niet in de prijs van de box, want de meeste mensen hebben het
 * in huis. We rekenen wel uit hoeveel de week ervan vraagt, en wie het mist kan het op de lijst zetten.
 */
export interface PantryItem extends Ingredient {
  /**
   * Hoe een recept het afmeet: in theelepels (3 theelepels is 1 eetlepel), per stuk,
   * in gram of naar smaak.
   */
  measure: 'tl' | 'st' | 'g' | 'smaak';
  /** Hoeveel gram of milliliter één theelepel of stuk is. Zo weten we hoeveel van een verpakking je gebruikt. */
  per: number;
  /** Bestaat niet biologisch (zout), dus daar zeggen we niets over. */
  mineral?: boolean;
}

const stock = (
  id: string, name: string, unit: Unit, measure: PantryItem['measure'], per: number, rule: Rule,
  extra: Partial<PantryItem> = {},
): PantryItem => ({ id, name, unit, aisle: 'voorraad', kind: 'overig', keeps: 'lang', measure, per, match: rule, ...extra });

// Merken en verpakkingswoorden die bij kruiden voor de naam staan.
const SPICE_BRAND = '(?:(?:verstegen|silvo|euroma|ducros|spices|essential n|strooier|zakje|kruiden|sum en sam|jonnie boer|by) )*';
/** Een gemalen specerij: de kern van de naam is het kruid zelf, hooguit met een merk ervoor. */
const spice = (id: string, name: string, words: string, perTl: number, size: [number, number], ppu: [number, number]): PantryItem =>
  stock(id, name, 'g', 'tl', perTl, { core: new RegExp(`^${SPICE_BRAND}(?:${words})$`), size, ppu });

export const PANTRY: PantryItem[] = [
  stock('olie', 'olie', 'ml', 'tl', 5, {
    any: /\b(zonnebloemolie|olijfolie)\b/,
    not: /\b(spray|bakspray|truffel|knoflook|citroen|basilicum|chili|peper|kruiden|tonijn|sardines?|makreel|ansjovis|olijven|tomaten|in|met|aroma|smaak|mayo\w*|margarine|halvarine|bakken|braden|frituur\w*|toast|crackers?|melba|feta|kaas|mini|linzen)\b/,
    size: [250, 2000], ppu: [1.2, 25],
  }),
  stock('zout', 'zout', 'g', 'smaak', 1, {
    // Jumbo zet de Engelse naam van Jozo in de lijst.
    any: /\b(keukenzout|tafelzout|tafel zout|zeezout|jozo zout|jozo salt|jozo iodized salt)\b/,
    not: /\b(\w*wafels?|sticks|boter|crackers?|molen|grof|grove|vlokken|kruiden\w*|knoflook|karamel|chocola\w*|pindas?|noten|popcorn|bad\w*|scrub|vaatwas\w*|regenereer\w*|dieet|natriumarm|losalt|light|minder|peper|en|toast|crostini|linzenchips|caramel|strooier|tafelstrooier|zeezoutkaramel|pretzels?|zoutjes|pepsels|kruidenzout|selderijzout|uienzout|knoflookzout|gerookt|low|sodium|coarse|pepper|sea|bewust|himalaya|\w*molen|mix)\b/,
    size: [100, 1100], ppu: [0.3, 8],
  }, { mineral: true }),
  stock('peper', 'peper', 'g', 'smaak', 1, {
    any: /\b(zwarte peper|peper zwart)\b/,
    not: /\b(crackers?|kaas|worst|salami|noten|steak|korrels?|bolletjes|heel|hele|mix|seizoenen|citroen|gekruid|bolli|filet|makreel|zalm|roomkaas|boursin|pate|met|en|huls|biefstuk|burger)\b/,
    size: [14, 160], ppu: [8, 140],
  }),
  stock('bouillon', 'groentebouillonblokje', 'g', 'st', 10, {
    any: /\b(groentebouillon|groente bouillon|bouillon groenten?|bouillonblokjes groenten?|bouillontabletten groenten?|tuinkruidenbouillon|bouillon tuinkruiden)\b/,
    not: /\b(poeder|pot|potje|fond|vloeibaar|minder|zout|pasta|korrels|opkikker|cup|glas|naturel|jelly|met)\b/,
    size: [55, 260], ppu: [3, 45],
  }, {
    piece: { g: 10, one: 'groentebouillonblokje', many: 'groentebouillonblokjes' },
    count: { one: 'groentebouillonblokje', many: 'groentebouillonblokjes' },
  }),
  spice('kerrie', 'kerriepoeder', 'kerrie(?: gemalen| kruidig en mild| mild| madras)?|kerriepoeder', 2.5, [25, 110], [6, 110]),
  spice('komijn', 'komijn', 'komijn(?: gemalen)?|komijnzaad gemalen|gemalen komijn', 2.5, [20, 60], [15, 130]),
  spice('paprikapoeder', 'paprikapoeder', '(?:gerookte? )?paprikapoeder(?: mild| gerookt| zoet)*', 2.5, [10, 110], [8, 130]),
  spice('kaneel', 'kaneel', 'kaneel(?: gemalen)?|kaneelpoeder|gemalen kaneel', 2.5, [8, 60], [10, 160]),
  spice('italiaans', 'Italiaanse kruiden', 'italiaanse kruiden(?:mix)?(?: vriesdroog)?', 1, [8, 40], [20, 400]),
  spice('nootmuskaat', 'nootmuskaat', 'nootmuskaat(?: gemalen)?|gemalen nootmuskaat', 2.5, [8, 60], [15, 250]),
  stock('mosterd', 'mosterd', 'g', 'tl', 5, {
    any: /\b(mosterd|dijonmosterd)\b/,
    not: /\b(\w*saus|soep|dressing|mayo\w*|kaas|worst|sla|zaad|zaadjes|augurk\w*|haring|filet|kroket\w*|ham|kip\w*|uien?|spread|dip|piccalilly|kaviaar|honing|dille|vijgen|truffel|bier|whisky|tuinkruiden|estragon|dragon|spek|brood\w*|chips|vinaigrette|ketchup|curry|kerrie|vlees\w*|rollade|schnitzel|burger|salade|poeder|korrels|groente\w*|met|in|en|sticks|noten|pindas?)\b/,
    junk: false, size: [140, 500], ppu: [2, 16],
  }),
  stock('azijn', 'azijn', 'ml', 'tl', 5, {
    any: /\b(natuurazijn|wijnazijn|appelazijn|appelciderazijn|azijn)\b/,
    not: /\b(schoonmaak\w*|reiniger|spray|chips|kappertjes|augurk\w*|uitjes|zilveruitjes|ui|balsamico|dragon|kruiden\w*|framboz\w*|sherry|rijst\w*|sushi|in|met|ontkalker|allesreiniger|citroen|lavendel|magic|creme|glaze|haring|rolmops|komkommer|bieten|bietjes|mosselen|vis|vintastic|vinax)\b/,
    size: [250, 1500], ppu: [0.4, 12],
  }),
  stock('sojasaus', 'sojasaus', 'ml', 'tl', 5, {
    any: /\b(sojasaus|soja saus|ketjap asin|asin ketjap|tamari|shoyu)\b/,
    not: /\b(mix|boemboe|babi|tempeh|noedels|noodles|sesam|kip\w*|marinade|woksaus|zoet|sweet|chili|knoflook|gember|teriyaki|tofu|tahoe|nasi|bami|sate|ajam|vlees\w*|gehakt\w*|spek\w*|maaltijd\w*|instant|pindas?|rijst\w*|crackers?|nootjes|noten|ei|eieren|voor|met|in)\b/,
    junk: false, size: [125, 1000], ppu: [1.5, 30],
  }),
  stock('sambal', 'sambal', 'g', 'tl', 5, {
    any: /\bsambal oelek\b/,
    not: /\b(kaas|smeerkaas|chips|mayo\w*|boemboe|kruidenmix|met|in)\b/,
    size: [100, 400], ppu: [1.5, 16],
  }),
  stock('pindakaas', 'pindakaas', 'g', 'tl', 5, {
    any: /\bpindakaas\b/,
    not: /\b(reep|repen|koek\w*|cookies?|chocola\w*|karamel|caramel|kokos|honing|sambal|ijs|wafels?|cups?|light|poeder|eiwit\w*|protein\w*|hazelnoot|toetje|yoghurt|kwark|drink|granola|muesli|kinderen|kids?|voor|m)\b/,
    junk: false, size: [250, 1000], ppu: [3, 16],
  }),
  stock('honing', 'honing', 'g', 'tl', 7, {
    core: /^(?:(?:melvita|langnese|de traay|traay|zonnatura|imkerij|imker) )*(?:vloeibare )?(?:honing|bloemenhoning|acaciahoning|cremehoning|creme honing)(?: vloeibaar| creme| knijpfles| pot)*$/,
    size: [225, 1000], ppu: [3.5, 30],
  }),
  stock('tomatenpuree', 'tomatenpuree', 'g', 'tl', 5, {
    any: /\btomatenpuree\b/,
    not: /\b(knoflook|kruiden|basilicum|ui|pikant\w*|met)\b/,
    size: [60, 600], ppu: [1.5, 25],
  }),
  stock('pitten', 'zonnebloempitten', 'g', 'tl', 3, {
    core: /^(?:(?:raw food|biofood|damhert|de notenbar|notenbar) )*(?:gepelde )?zonnebloempitten(?: gepeld| ongebrand| ongezouten| naturel)*$/,
    size: [100, 1000], ppu: [3, 22],
  }),
  stock('meel', 'volkorenmeel', 'g', 'g', 1, {
    any: /\b(volkorenmeel|tarwemeel|speltmeel)\b/,
    not: /\b(mix|pannenkoek\w*|cake|broodmix|zelfrijzend|patent|bloem|pizza|pasta|crackers?|koek\w*|biscuits?|beschuit|toast|wafels|tortilla|wraps?|brood)\b/,
    size: [500, 2000], ppu: [0.6, 6],
  }),
];

export const PANTRY_BY_ID: Record<string, PantryItem> = Object.fromEntries(PANTRY.map((i) => [i.id, i]));

/** Alles waar we een product bij zoeken: de ingrediënten van de box en de voorraadkast. */
export const PRICED: Ingredient[] = [...INGREDIENTS, ...PANTRY];
