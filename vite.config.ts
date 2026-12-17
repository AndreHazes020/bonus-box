import preact from '@preact/preset-vite';
import { defineConfig } from 'vite';
import { PRICES } from './src/data/prices';
import { computeExample } from './src/engine/example';

// De site staat op GitHub Pages onder /bonus-box/.
export default defineConfig({
  base: '/bonus-box/',
  plugins: [preact()],
  json: { stringify: true },
  define: {
    // De voorbeeldbox van de homepage rekenen we hier al uit, met de prijzen van deze build.
    __HOME_EXAMPLE__: JSON.stringify(computeExample(PRICES)),
  },
});
