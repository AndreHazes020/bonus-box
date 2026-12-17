import { afterEach, describe, expect, it, vi } from 'vitest';
import { amend } from '../src/ui/router';

/** Net genoeg browser om de link te lezen en te vervangen. */
function browserAt(hash: string): { hash: string } {
  const location = { hash };
  vi.stubGlobal('location', location);
  vi.stubGlobal('history', { replaceState: (_state: unknown, _title: string, url: string) => { location.hash = url; } });
  vi.stubGlobal('dispatchEvent', () => true);
  vi.stubGlobal('HashChangeEvent', class { constructor(public type: string) {} });
  return location;
}

describe('de link van een pagina bijwerken', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('zet de nieuwe keuzes in de link als je nog op die pagina bent', () => {
    const location = browserAt('#/week?p=2');
    amend('/week', 'p=2', 'p=2&r=hutspot');
    expect(location.hash).toBe('#/week?p=2&r=hutspot');
  });

  it('werkt ook bij een link zonder keuzes', () => {
    const location = browserAt('#/week');
    amend('/week', '', 'r=hutspot');
    expect(location.hash).toBe('#/week?r=hutspot');
  });

  it('laat de link met rust als je intussen naar een andere pagina bent gegaan', () => {
    const location = browserAt('#/recept/hutspot');
    amend('/week', 'p=2', 'p=2&r=hutspot');
    expect(location.hash).toBe('#/recept/hutspot');
  });

  it('laat de link met rust als de keuzes op de pagina intussen anders zijn', () => {
    const location = browserAt('#/week?p=4');
    amend('/week', 'p=2', 'p=2&r=hutspot');
    expect(location.hash).toBe('#/week?p=4');
  });
});
