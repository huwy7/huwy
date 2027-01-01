// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { createHash } from 'node:crypto';
import { FRUEH } from './src/lib/frueh.js';

// Produktive Domain. Wird für sitemap.xml, robots.txt und absolute
// Open-Graph-/Canonical-URLs benötigt (Spezifikation 10 und 11).
const site = 'https://hey.hu-wy.ch';

// Basis-Pfad. Standard '/' (main läuft im Wurzelverzeichnis). Der Feature-Branch
// wird im Deploy mit BASE_PATH=/feature gebaut und liegt dann unter /feature —
// eine abgesicherte Vorschau, ohne die Live-Seite (main, '/') zu berühren.
const base = process.env.BASE_PATH || '/';

// https://astro.build/config
export default defineConfig({
  site,
  base,
  // Einzige erlaubte Integration (CLAUDE.md Abschnitt 3, Build-Plan Phase 0).
  integrations: [sitemap()],
  // Content-Security-Policy: Der Browser lädt nur eigene Dateien und führt nur Skripte
  // aus, deren Prüfsumme stimmt. Astro rechnet die Prüfsummen beim Bauen selbst.
  // GitHub Pages kann keine Kopfzeilen setzen, darum steht sie als <meta> in der Seite.
  // Kein Code auf der Seite, also keine Syntaxfarben (sie vertragen sich nicht mit der CSP).
  markdown: { syntaxHighlight: false },
  security: {
    csp: {
      directives: [
        "default-src 'none'",
        "img-src 'self' data:",
        "font-src 'self'",
        "base-uri 'none'",
        "form-action 'none'",
      ],
      scriptDirective: {
        hashes: [`sha256-${createHash('sha256').update(FRUEH).digest('base64')}`],
      },
      // style="…" im HTML (z. B. das Hintergrundbild am Tor) bleibt erlaubt.
      styleDirective: {
        resources: [{ resource: "'self'", kind: 'element' }, { resource: "'unsafe-inline'", kind: 'attribute' }],
      },
    },
  },
});
