import type { ComponentChildren } from 'preact';
import type { Diet, Recipe } from '../data/recipes';
import { STORE_BY_ID } from '../data/stores';
import { list, titleParts } from '../engine/format';
import type { Absent } from '../engine/plan';
import { Icon, type IconName } from './icons';

export const DIET_LABEL: Record<Diet, string> = { vega: 'Vega', vis: 'Vis', vlees: 'Vlees' };
export const DIET_ICON: Record<Diet, IconName> = { vega: 'vega', vis: 'vis', vlees: 'vlees' };

const DISH: Record<Diet, { none: string; dish: string }> = {
  vega: { none: 'geen vegetarisch gerecht', dish: 'vegetarisch gerecht' },
  vis: { none: 'geen vis', dish: 'gerecht met vis' },
  vlees: { none: 'geen vlees', dish: 'gerecht met vlees' },
};

const storeNames = (ids: string[]): string => list(ids.map((id) => STORE_BY_ID[id].name));

/** De gekozen winkels in een zin: bij naam als het er een of twee zijn, anders "de winkels die je koos". */
export const chosenStores = (ids: string[]): string => (ids.length <= 2 ? storeNames(ids) : 'de winkels die je koos');

/** Legt uit waarom een soort eten die je koos niet in de box zit, en bij welke winkel het wel kan. */
export function AbsentNotice({ gap, stores }: { gap: Absent; stores: string[] }) {
  const words = DISH[gap.diet];
  if (!gap.organic) {
    return <p class="notice" role="status">In je box zit {words.none}: daar hebben we geen recept voor dat binnen je kooktijd en pannen past.</p>;
  }
  return (
    <p class="notice" role="status">
      In je box zit {words.none}. Bij {chosenStores(stores)} kunnen we geen {words.dish} helemaal biologisch maken.
      {gap.possibleAt.length > 0 && ` Bij ${storeNames(gap.possibleAt)} kan dat wel.`}
    </p>
  );
}

/** Een bedrag zoals op een schapkaartje: euro's groot, centen klein erboven. */
export function PriceTag({ amount, label, big }: { amount: number; label: string; big?: boolean }) {
  const [euros, cents] = amount.toFixed(2).split('.');
  return (
    <div class={`tag${big ? ' tag--big' : ''}`}>
      <span class="tag__label">{label}</span>
      <span class="tag__price" aria-label={`${euros} euro ${cents}`}>
        <span class="tag__euro" aria-hidden="true">€</span>
        <span aria-hidden="true">{euros}</span>
        <sup aria-hidden="true">{cents}</sup>
      </span>
    </div>
  );
}

export function Stepper({ label, value, min, max, onChange }: {
  label: string; value: number; min: number; max: number; onChange: (value: number) => void;
}) {
  return (
    <div class="stepper" role="group" aria-label={label}>
      <button type="button" class="stepper__btn" onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={`${label}: minder`}>
        <span aria-hidden="true">−</span>
      </button>
      <output class="stepper__value" aria-live="polite">{value}</output>
      <button type="button" class="stepper__btn" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={`${label}: meer`}>
        <span aria-hidden="true">+</span>
      </button>
    </div>
  );
}

/** Een knop die aan of uit staat, voor keuzes waar er meer van mogen. */
export function Chip({ pressed, onToggle, icon, children }: {
  pressed: boolean; onToggle: () => void; icon?: IconName; children: ComponentChildren;
}) {
  return (
    <button type="button" class="chip" aria-pressed={pressed} onClick={onToggle}>
      {pressed ? <Icon name="vink" /> : icon && <Icon name={icon} />}
      <span>{children}</span>
    </button>
  );
}

/** Een rij knoppen waarvan er precies één gekozen is. */
export function Segmented<T extends string | number>({ label, value, options, onChange }: {
  label: string; value: T; options: { value: T; label: string }[]; onChange: (value: T) => void;
}) {
  return (
    <div class="segmented" role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <button
          type="button" role="radio" key={option.value} class="segmented__option"
          aria-checked={option.value === value} onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Switch({ checked, onChange, label, hint }: {
  checked: boolean; onChange: (checked: boolean) => void; label: string; hint?: string;
}) {
  return (
    <label class="switch">
      <span class="switch__text">
        <span class="switch__label">{label}</span>
        {hint && <span class="switch__hint">{hint}</span>}
      </span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange((e.currentTarget as HTMLInputElement).checked)} />
      <span class="switch__track" aria-hidden="true" />
    </label>
  );
}

/**
 * Een recepttitel in twee regels: het gerecht vet, wat erbij komt eronder. Samen is het de hele titel.
 * Een dubbele punt aan het eind van de eerste regel laten we op het scherm weg: de regelval zegt het al.
 */
export function RecipeTitle({ title }: { title: string }) {
  const [main, rest] = titleParts(title);
  const colon = main.endsWith(':');
  return (
    <>
      <strong>{colon ? main.slice(0, -1) : main}{colon && <span class="sr">:</span>}</strong>
      {rest && <> <span>{rest}</span></>}
    </>
  );
}

/**
 * Kooktijd, pannen, oven en soort eten van een recept, met icoontjes. In een lijst (`tight`)
 * staan alleen de icoontjes en de getallen; de woorden blijven er voor een schermlezer.
 * Met `plain` erbij: dit recept kan niet helemaal biologisch.
 */
export function RecipeMeta({ recipe, plain, tight }: {
  recipe: Pick<Recipe, 'minutes' | 'pans' | 'diet' | 'oven'>; plain?: boolean; tight?: boolean;
}) {
  const { minutes, pans, diet, oven } = recipe;
  return (
    <span class={`meta${tight ? ' meta--tight' : ''}`}>
      <span class={`meta__diet meta__diet--${diet}`}><Icon name={DIET_ICON[diet]} /><span class="meta__word">{DIET_LABEL[diet]}</span></span>
      <span class="meta__item"><Icon name="klok" />{minutes} min</span>
      <span class="meta__item"><Icon name="pan" />{pans}<span class="meta__word">{pans === 1 ? ' pan' : ' pannen'}</span></span>
      {oven && <span class="meta__item"><Icon name="oven" /><span class="meta__word">oven</span></span>}
      {plain && <span class="meta__plain">niet helemaal biologisch</span>}
    </span>
  );
}

/** Een uitklapper voor wat niet iedereen hoeft te zien. */
export function More({ summary, open, children }: { summary: ComponentChildren; open?: boolean; children: ComponentChildren }) {
  return (
    <details class="more" open={open}>
      <summary><span>{summary}</span><Icon name="pijl" /></summary>
      <div class="more__body">{children}</div>
    </details>
  );
}
