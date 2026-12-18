import { useMemo } from 'preact/hooks';
import { PRICES } from '../data/prices';
import { RECIPE_BY_ID, RECIPES } from '../data/recipes';
import { STORE_BY_ID } from '../data/stores';
import { EXAMPLE_STATES } from '../engine/example';
import { euro, organicLabel, plural, priceDay, roughEuro } from '../engine/format';
import { compare } from '../engine/price';
import { encodeState } from '../engine/state';
import { PriceTag } from './bits';
import { example } from './example';
import { Icon } from './icons';
import { Prakkie } from './Prakkie';
import { href } from './router';

/** De voorbeeldboxen op de homepage: echt uitgerekend met de laatste prijzen. */
function useExample() {
  return useMemo(() => {
    const prefs = EXAMPLE_STATES.organic;
    const ids = example();
    const best = (key: keyof typeof EXAMPLE_STATES) => {
      const wishes = EXAMPLE_STATES[key];
      return compare(ids[key], wishes.persons, wishes.organic, wishes.stores, PRICES).best;
    };
    const perMeal = (total: number | undefined, meals: number): number | null =>
      total === undefined ? null : total / (prefs.persons * Math.max(1, meals));
    const organic = best('organic');
    const mixed = best('mixed');
    const plain = best('plain');
    return {
      prefs,
      recipeIds: ids.organic,
      best: organic,
      organicPerMeal: perMeal(organic?.total, ids.organic.length),
      mixedPerMeal: perMeal(mixed?.total, ids.mixed.length),
      /** Wat de standaardbox minder kost als je biologisch uitzet. */
      plainSaves: organic && plain ? organic.total - plain.total : null,
    };
  }, []);
}

export function Home() {
  const box = useExample();
  const storeCount = Object.keys(PRICES.stores).length;
  const best = box.best;

  return (
    <>
      <section class="hero">
        <div class="hero__text">
          <h1>Een week biologisch eten voor een prikkie</h1>
          <p class="lead">Kies wat je lekker vindt. Wij zoeken de recepten en de goedkoopste supermarkt erbij.</p>
          <div class="hero__actions">
            <a class="btn btn--big" href={href('/box')}>Stel je weekbox samen</a>
          </div>
          <p class="hint">Gratis, zonder account.</p>
        </div>

        {best && (
          <figure class="hero__box">
            <div class="plates">
              {box.recipeIds.map((id) => (
                <a key={id} class="plates__plate" href={href(`/recept/${id}`)} aria-label={RECIPE_BY_ID[id].title} title={RECIPE_BY_ID[id].title}>
                  <Prakkie recipe={RECIPE_BY_ID[id]} />
                </a>
              ))}
              {box.organicPerMeal !== null && <PriceTag big amount={box.organicPerMeal} label="per persoon per maaltijd" />}
            </div>
            <figcaption>
              Voorbeeld: {plural(box.recipeIds.length, 'avond', 'avonden')} voor {box.prefs.persons} personen, {organicLabel(best)},{' '}
              {euro(best.total)} bij {STORE_BY_ID[best.storeId].name}.{' '}
              <a class="textlink" href={href('/week', encodeState({ ...box.prefs, recipes: box.recipeIds }))}>Bekijk deze box</a>
            </figcaption>
          </figure>
        )}
      </section>

      <section class="band" id="zo-werkt-het">
        <h2>Zo werkt het</h2>
        <ol class="steps">
          <li>
            <span class="steps__icon"><Icon name="kiezen" /></span>
            <div>
              <h3>Jij kiest</h3>
              <p>Hoeveel personen, hoeveel avonden en wat je lekker vindt.</p>
            </div>
          </li>
          <li>
            <span class="steps__icon"><Icon name="prijs" /></span>
            <div>
              <h3>Wij rekenen</h3>
              <p>Recepten die elkaars pakken opmaken, bij de goedkoopste van {storeCount} supermarkten.</p>
            </div>
          </li>
          <li>
            <span class="steps__icon"><Icon name="halen" /></span>
            <div>
              <h3>Jij bestelt of haalt</h3>
              <p>Met één tik in je mandje bij Albert Heijn, of met een afvinklijst naar de winkel.</p>
            </div>
          </li>
        </ol>
      </section>

      <section class="band">
        <h2>Dit krijg je altijd</h2>
        <ul class="promises">
          <li><Icon name="vega" /><span>Alles in je box biologisch</span></li>
          <li><Icon name="groente" /><span>250 gram groente per persoon</span></li>
          <li><Icon name="rest" /><span>Pakken gaan op, weinig over</span></li>
          <li><Icon name="prijs" /><span>Je betaalt alleen je boodschappen</span></li>
        </ul>
        <a class="textlink" href={href('/recepten')}>Bekijk alle {RECIPES.length} recepten</a>
      </section>

      {box.organicPerMeal !== null && box.mixedPerMeal !== null && (
        <section class="band">
          <h2>Dit kost een maaltijd</h2>
          <div class="tags">
            <PriceTag big amount={box.organicPerMeal} label="vega" />
            <PriceTag big amount={box.mixedPerMeal} label="met vlees en vis" />
          </div>
          <p class="hint">
            Per persoon, alles biologisch. Uitgerekend voor {plural(box.recipeIds.length, 'avond', 'avonden')} en {box.prefs.persons} personen.
          </p>
        </section>
      )}

      <section class="band">
        <h2>Vragen</h2>
        <div class="faq">
          <details>
            <summary>Kost dit iets?</summary>
            <p>Nee. Je betaalt alleen je boodschappen, aan de supermarkt.</p>
          </details>
          <details>
            <summary>Is echt alles biologisch?</summary>
            <p>
              Ja, alles in je box, zolang biologisch aan staat. Tonijn en witvis zijn bijvoorbeeld niet biologisch te koop,
              dus die zitten er dan niet in. Kruiden uit je voorraadkast verkoopt bijna geen supermarkt biologisch: dat staat erbij.
            </p>
          </details>
          <details>
            <summary>Wat moet ik zelf in huis hebben?</summary>
            <p>
              Olie, zout, peper, bouillon en een paar kruiden en smaakmakers. Bij je box staat hoeveel je nodig hebt.
              Wat je mist zet je er met één tik bij.
            </p>
          </details>
          <details>
            <summary>Waar komen de prijzen vandaan?</summary>
            <p>
              Uit de open prijsdata van <a href="https://www.checkjebon.nl" target="_blank" rel="noopener">Checkjebon</a>,
              van {priceDay(PRICES.date)}. Supermarkten passen prijzen tussendoor aan en aanbiedingen tellen niet mee.
              Wat je echt betaalt zie je in het mandje of op het schap.
            </p>
          </details>
          <details>
            <summary>Kan het nog goedkoper?</summary>
            <p>
              Vega is het goedkoopst, en met meer personen of avonden gaan pakken beter op.
              {box.plainSaves !== null && box.plainSaves >= 0.5 && (
                <> Zet je biologisch uit, dan kost de voorbeeldbox ongeveer {roughEuro(box.plainSaves)} minder.</>
              )}
            </p>
          </details>
          <details>
            <summary>Bezorgt de supermarkt gratis?</summary>
            <p>Nee. Bezorgkosten en het minimale bestelbedrag verschillen per supermarkt en komen er nog bij. Zelf halen kost niets extra.</p>
          </details>
          <details>
            <summary>Waarom staat Picnic er niet bij?</summary>
            <p>Picnic laat zijn prijzen alleen zien in de app, nadat je bent ingelogd. Daardoor kunnen we Picnic niet meerekenen.</p>
          </details>
        </div>
        <a class="btn" href={href('/box')}>Stel je weekbox samen</a>
      </section>
    </>
  );
}
