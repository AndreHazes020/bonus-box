import type { ComponentChildren } from 'preact';

/**
 * De icoontjes van de site: zelf getekend, één lijndikte, ronde hoeken. Ze staan altijd naast
 * tekst die hetzelfde zegt, dus een schermlezer slaat ze over.
 */
const ICONS = {
  personen: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c0-3.6 2.9-6 6.500-6s6.500 2.400 6.500 6" />
      <path d="M15.500 4.800a3.500 3.500 0 0 1 0 6.400M17.700 14.500c2.300.700 3.800 2.700 3.800 5.500" />
    </>
  ),
  avond: <path d="M20.500 14.300A8.500 8.500 0 1 1 9.700 3.500a6.800 6.800 0 0 0 10.800 10.800z" />,
  vega: (
    <>
      <path d="M4.500 19.500c0-9 5.500-15 15-15 0 9.500-6 15-15 15z" />
      <path d="M4.500 19.500l8.500-8.500" />
    </>
  ),
  vis: (
    <>
      <path d="M7.500 12c2.300-3.600 5.200-5.500 8.300-5.500 2.600 0 4.700 2 5.700 5.500-1 3.500-3.100 5.500-5.700 5.500-3.100 0-6-1.900-8.300-5.500z" />
      <path d="M7.500 12l-5-4.200v8.400z" />
      <path d="M16.800 10.800h.01" />
    </>
  ),
  vlees: (
    <>
      <path d="M9.800 14.200a6.200 6.200 0 1 1 4.200 1.600c-1 0-1.800.300-2.500 1l-1.200 1.200" />
      <path d="M9.800 14.200l-2.400 2.400" />
      <path d="M7.400 16.600a1.700 1.700 0 1 0-2.400.300 1.700 1.700 0 1 0 2.700 2.100 1.700 1.700 0 0 0 2.600-1" />
    </>
  ),
  klok: (
    <>
      <circle cx="12" cy="12" r="8.500" />
      <path d="M12 7.500V12l3 2" />
    </>
  ),
  pan: (
    <>
      <circle cx="9.500" cy="14" r="6.500" />
      <path d="M14.300 9.400L21 3" />
    </>
  ),
  oven: (
    <>
      <rect x="3.500" y="3.500" width="17" height="17" rx="2.500" />
      <path d="M3.500 8.500h17M7 6h.01M10 6h.01" />
      <rect x="7" y="11.500" width="10" height="5.500" rx="1" />
    </>
  ),
  bezorgen: (
    <>
      <path d="M8.300 17.500h6.400M4.700 17.500H2.500v-11h10.500v9" />
      <path d="M13 9.500h4l3.500 3.500v4.500h-2.200" />
      <circle cx="6.500" cy="17.500" r="1.800" />
      <circle cx="16.500" cy="17.500" r="1.800" />
    </>
  ),
  halen: (
    <>
      <path d="M3.500 10h17l-1.700 9.500H5.200z" />
      <path d="M8 10l3-6M16 10l-3-6M9.500 13.500v2.500M14.500 13.500v2.500" />
    </>
  ),
  wissel: (
    <>
      <path d="M4 8h14M15 5l3 3-3 3" />
      <path d="M20 16H6M9 13l-3 3 3 3" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  vink: <path d="M5 12.500l4.500 4.500L19 7.500" />,
  kopie: (
    <>
      <rect x="8.500" y="8.500" width="11" height="11" rx="2" />
      <path d="M5.500 15.500h-1a1 1 0 0 1-1-1v-9a2 2 0 0 1 2-2h9a1 1 0 0 1 1 1v1" />
    </>
  ),
  deel: (
    <>
      <path d="M12 15V4M8 7.500l4-4 4 4" />
      <path d="M5.500 11.500v7A1.500 1.500 0 0 0 7 20h10a1.500 1.500 0 0 0 1.500-1.500v-7" />
    </>
  ),
  print: (
    <>
      <path d="M7 8.500V4h10v4.500" />
      <path d="M7 16.500H5A1.500 1.500 0 0 1 3.500 15v-5A1.500 1.500 0 0 1 5 8.500h14a1.500 1.500 0 0 1 1.500 1.500v5a1.500 1.500 0 0 1-1.500 1.500h-2" />
      <path d="M7 13.500h10V20H7z" />
    </>
  ),
  kast: (
    <>
      <path d="M8 3.500h8v3H8z" />
      <path d="M8 6.500C6.200 7.200 5 8.500 5 10.300V18a2.500 2.500 0 0 0 2.500 2.500h9A2.500 2.500 0 0 0 19 18v-7.700c0-1.800-1.200-3.100-3-3.800" />
      <path d="M8.500 12.500h7v4h-7z" />
    </>
  ),
  kiezen: (
    <>
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
      <circle cx="15" cy="7" r="2" />
      <circle cx="9" cy="17" r="2" />
    </>
  ),
  prijs: (
    <>
      <path d="M3.500 12.200V4.500a1 1 0 0 1 1-1h7.700a1 1 0 0 1 .7.300l7.300 7.300a1 1 0 0 1 0 1.400l-7.700 7.700a1 1 0 0 1-1.400 0l-7.300-7.300a1 1 0 0 1-.3-.7z" />
      <path d="M8 8h.01" />
    </>
  ),
  groente: (
    <>
      <path d="M14 10c1.700 1.700 1.300 4.200-.5 6-2.600 2.600-7.300 4.600-9.500 4-.6-2.200 1.400-6.900 4-9.500 1.800-1.800 4.300-2.200 6-.5z" />
      <path d="M14.500 9.500l1.500-5.500M14.500 9.500l5.500-1.500M14.500 9.500l4.500-4.500" />
    </>
  ),
  rest: (
    <>
      <path d="M19.500 12a7.500 7.500 0 0 1-13 5.100M4.500 12a7.500 7.500 0 0 1 13-5.100" />
      <path d="M17.500 3.500v3.500H14M6.500 20.500V17H10" />
    </>
  ),
  pijl: <path d="M9 5.500l6.500 6.500L9 18.500" />,
  winkel: (
    <>
      <path d="M4 9.500L5.500 4h13L20 9.500a2.700 2.700 0 0 1-5.300 0 2.700 2.700 0 0 1-5.400 0 2.700 2.700 0 0 1-5.300 0z" />
      <path d="M5.500 12.500V20h13v-7.500" />
    </>
  ),
} satisfies Record<string, ComponentChildren>;

export type IconName = keyof typeof ICONS;

export function Icon({ name, class: className }: { name: IconName; class?: string }) {
  return (
    <svg
      class={`icon${className ? ` ${className}` : ''}`} viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"
      fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"
    >
      {ICONS[name]}
    </svg>
  );
}
