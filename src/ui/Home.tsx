import { useMemo } from 'preact/hooks';
import { BRAND } from '../brand';
import { PRICES } from '../data/prices';
import { RECIPE_BY_ID, RECIPES } from '../data/recipes';
import { STORE_BY_ID } from '../data/stores';
import { dayLabel, euro, plural, priceDay } from '../engine/format';
import { compare } from '../engine/price';
import { DEFAULT_STATE, encodeState } from '../engine/state';
import { DIET_LABEL, PriceTag } from './bits';
import { example } from './example';
import { href, scrollToId } from './router';

/** De voorbeeldbox op de homepage: echt uitgerekend met de laatste prijzen. */
function useExample() {
  return useMemo(() => {
    const prefs = DEFAULT_STATE;
    const { organic: recipeIds, plain: plainIds } = example();
    const organic = compare(recipeIds, prefs.persons, true, prefs.stores, PRICES);
    const plain = compare(plainIds, prefs.persons, false, prefs.stores, PRICES);
    const perMeal = (total: number, meals: number): number => total / (prefs.persons * Math.max(1, meals));
    return {
      prefs,
      recipeIds,
      organic,
      organicPerMeal: organic.best ? perMeal(organic.best.total, recipeIds.length) : null,
      plainPerMeal: plain.best ? perMeal(plain.best.total, plainIds.length) : null,
    };
  }, []);
}

export function Home() {
  const box = useExample();
  const storeCount = Object.keys(PRICES.stores).length;
  const best = box.organic.best;

  return (
    <>
      <section class="hero">
        <div class="hero__text">
          <h1>Een week gezond avondeten, bij de goedkoopste supermarkt</h1>
          <p class="lead">
            Kies voor hoeveel mensen je kookt en wat je lekker vindt. Wij zoeken uit bij welke supermarkt je boodschappen
            het minst kosten, biologisch als je dat wilt.
          </p>
          <div class="hero__actions">
            <a class="btn" href={href('/box')}>Stel je weekbox samen</a>
            <button type="button" class="btn btn--quiet" onClick={() => scrollToId('zo-werkt-het')}>Zo werkt het</button>
          </div>
          <p class="hint">Gratis. Geen account, geen abonnement.</p>
        </div>

        {best && (
          <div class="hero__receipt">
            <article class="receipt" aria-label={`Voorbeeld van een weekbox met de prijzen van ${dayLabel(PRICES.date)}`}>
              <header class="receipt__head">
                <strong>{BRAND}</strong>
                <span>Voorbeeld met de prijzen van {dayLabel(PRICES.date)}</span>
                <span>{plural(box.recipeIds.length, 'avond', 'avonden')} voor {box.prefs.persons} personen, biologisch</span>
              </header>
              <ul class="receipt__rows">
                {box.recipeIds.map((id) => (
                  <li key={id}>
                    <span>{RECIPE_BY_ID[id].title}</span>
                    <i aria-hidden="true" />
                    <span class="receipt__note">{DIET_LABEL[RECIPE_BY_ID[id].diet].toLowerCase()}</span>
                  </li>
                ))}
              </ul>
              <ul class="receipt__rows receipt__rows--stores">
                {box.organic.baskets.map((basket) => (
                  <li key={basket.storeId} class={basket === best ? 'is-best' : undefined}>
                    <span>
                      {STORE_BY_ID[basket.storeId].name}
                      <small>{basket.bioLines} van {basket.lines.length} biologisch</small>
                    </span>
                    <i aria-hidden="true" />
                    <span class="receipt__amount">{euro(basket.total)}</span>
                  </li>
                ))}
              </ul>
              {box.organicPerMeal !== null && (
                <PriceTag big amount={box.organicPerMeal} label="per persoon per maaltijd" />
              )}
              <a class="receipt__link" href={href('/week', encodeState({ ...box.prefs, recipes: box.recipeIds }))}>
                Bekijk deze box
              </a>
            </article>
          </div>
        )}
      </section>

      <section class="band" id="zo-werkt-het">
        <h2>Zo werkt het</h2>
        <ol class="steps">
          <li>
            <h3>Jij kiest</h3>
            <p>Hoeveel personen, hoeveel avonden, vlees, vis of vega, hoe lang je wilt koken en hoeveel pannen je wilt afwassen.</p>
          </li>
          <li>
            <h3>Wij rekenen</h3>
            <p>
              We kiezen recepten die elkaars groente en pakken opmaken en leggen de prijzen
              van {storeCount} supermarkten naast elkaar.
            </p>
          </li>
          <li>
            <h3>Jij bestelt of haalt</h3>
            <p>
              Bij Albert Heijn zet je alles met één tik in je mandje. Bij de andere winkels krijg je een afvinklijst,
              voor online of in de winkel.
            </p>
          </li>
        </ol>
        <a class="btn" href={href('/box')}>Stel je weekbox samen</a>
      </section>

      {box.organicPerMeal !== null && box.plainPerMeal !== null && (
        <section class="band band--plain">
          <h2>Dit kost een maaltijd</h2>
          <p>Per persoon, per avondmaaltijd.</p>
          <div class="tags">
            <PriceTag big amount={box.organicPerMeal} label="biologisch" />
            <PriceTag big amount={box.plainPerMeal} label="niet biologisch" />
          </div>
          <p class="hint">
            Uitgerekend voor {plural(box.recipeIds.length, 'avond', 'avonden')} en {box.prefs.persons} personen,
            bij een supermarkt die bezorgt. Jouw box kan anders uitkomen.
          </p>
        </section>
      )}

      <section class="band">
        <h2>Altijd gezond</h2>
        <p>Elk recept moet hieraan voldoen, anders komt het er niet in.</p>
        <ul class="checks">
          <li>Minstens 250 gram groente per persoon</li>
          <li>Volkoren pasta, zilvervliesrijst en volkoren couscous</li>
          <li>Eiwit uit peulvruchten, eieren, vis of een klein stuk vers vlees</li>
          <li>Geen worst, spek of andere bewerkte vleeswaren</li>
          <li>Zelf koken met verse, onbewerkte producten</li>
        </ul>
        <a class="textlink" href={href('/recepten')}>Bekijk alle {RECIPES.length} recepten</a>
      </section>

      <section class="band band--plain">
        <h2>Zo blijft het goedkoop</h2>
        <dl class="reasons">
          <div>
            <dt>Niets weggooien</dt>
            <dd>Blijft er na het ene recept een halve zak wortels of een half pak gehakt over, dan zoeken we er een recept bij dat de rest gebruikt.</dd>
          </div>
          <div>
            <dt>De goedkoopste winkel</dt>
            <dd>Dezelfde boodschappen schelen per supermarkt zo een paar euro. Wij rekenen uit waar jouw week het minst kost.</dd>
          </div>
          <div>
            <dt>Biologisch waar het betaalbaar is</dt>
            <dd>Biologische bonen, pasta en wortels kosten weinig meer dan gewone. Die staan dus vaak in je box.</dd>
          </div>
          <div>
            <dt>Geen tussenpersoon</dt>
            <dd>Je koopt gewoon bij de supermarkt en betaalt alleen je boodschappen.</dd>
          </div>
        </dl>
      </section>

      <section class="band">
        <h2>Vragen</h2>
        <div class="faq">
          <details>
            <summary>Kost dit iets?</summary>
            <p>Nee. Je betaalt alleen je boodschappen, aan de supermarkt.</p>
          </details>
          <details>
            <summary>Waar komen de prijzen vandaan?</summary>
            <p>
              Uit de open prijsdata van <a href="https://www.checkjebon.nl" target="_blank" rel="noopener">Checkjebon</a>,
              die de prijzen van de supermarkten verzamelt. De laatste prijzen die we hebben zijn van {priceDay(PRICES.date)}.
              Supermarkten passen prijzen tussendoor aan, dus een product kan een paar dubbeltjes duurder of goedkoper zijn
              dan hier staat. Aanbiedingen tellen niet mee. Wat je echt betaalt zie je in het mandje of op het schap.
            </p>
          </details>
          <details>
            <summary>Waarom staat Picnic er niet bij?</summary>
            <p>Picnic laat zijn prijzen alleen zien in de app, nadat je bent ingelogd. Daardoor kunnen we Picnic nu niet meerekenen.</p>
          </details>
          <details>
            <summary>Is alles biologisch?</summary>
            <p>
              Jij kiest. Staat biologisch aan, dan pakken we het biologische product als de winkel dat heeft.
              Vis is bijna nooit biologisch te koop. Dat zie je dan op je lijst.
            </p>
          </details>
          <details>
            <summary>Bezorgt de supermarkt gratis?</summary>
            <p>
              Nee. Bezorgkosten en het minimale bestelbedrag verschillen per supermarkt en komen er nog bij.
              Zelf halen in de winkel kost niets extra.
            </p>
          </details>
          <details>
            <summary>Wat moet ik zelf in huis hebben?</summary>
            <p>Olie, zout, peper en een paar kruiden. Bij je box staat precies wat je nodig hebt.</p>
          </details>
        </div>
      </section>
    </>
  );
}
