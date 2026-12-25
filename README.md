# Fotografie-Portfolio

Statische, deutschsprachige Portfolio-Seite unter `hey.hu-wy.ch`. Zwei Fassungen:
düster (Standard, `/`) und farbig (`/color`). Der aktuelle Stand steht in `CLAUDE.md`
Abschnitt 0.

## Stack

- [Astro](https://astro.build) (statisch, wenig eigenes JavaScript: Cursor, Zugangs-Tor, Galerie)
- TypeScript `strict`
- Vanilla CSS mit Custom Properties (`src/styles/tokens.css` ist die einzige
  Wertequelle)
- Astro Content Collections + `astro:assets`
- Bildpflege: eigenes Werkzeug unter `/admin`, Sveltia CMS als Rückfall unter `/admin/cms`
- Hosting: GitHub Pages über GitHub Actions

## Entwicklung

```sh
npm install
npm run dev      # Entwicklungsserver
npm run build    # Produktions-Build nach dist/
npm run preview  # Build lokal ansehen
npm run check    # astro check (TypeScript/Diagnostics)
```

Node 20+ (getestet mit Node 22).

## Struktur

```
src/
  content/serien/        eine Markdown-Datei pro Serie (Einleitung = Körper)
  content.config.ts      Schema der Collection (Spezifikation 7)
  assets/serien/<slug>/  Bilder der Serie, von astro:assets verarbeitet
  components/Bild.astro   <picture> mit AVIF/WebP/JPEG
  layouts/Basis.astro     Kopfzeile, Meta, Zugangs-Tor, Cursor-Skript
  pages/                  Startseite, /serie/[slug], /ueber-mich, /color
  styles/tokens.css       alle Custom Properties
  styles/global.css       Reset, Basistypografie, Bildregeln, Cursor
public/
  admin/                 eigenes Werkzeug, Sveltia unter admin/cms/
  fonts/                 selbst gehostete WOFF2 (OFL 1.1)
docs/                    Spezifikation, Build-Plan und Befunde
```

## Dokumentation

- `CLAUDE.md` — verbindliche Projektregeln
- `docs/01-spezifikation.md` — Gestaltung, Layout, Content-Modell
- `docs/02-build-plan.md` — die sieben Bau-Phasen
- `docs/schrift-lizenzen.md` — Lizenzstand der Schriften
- `docs/bilder-pipeline.md` — Bildformate, Qualität, Befunde (Monochrom, Korn)
- `docs/cms.md` — Sveltia CMS und Login-Dienst
- `docs/deployment.md` — GitHub Pages, Domain, HTTPS, Startcheckliste
- `docs/feature-checkliste.md` — offene und erledigte Wünsche
- `docs/zugang.md` — was das Zugangs-Tor schützt und was nicht

## Der invertierte Cursor

Bewusste JavaScript-Ausnahme, dokumentiert in `CLAUDE.md` Abschnitt 4a. Progressive Enhancement: ohne JavaScript funktioniert die
Seite vollständig und unverändert. Nur bei feinem Zeiger, mit `prefers-reduced-motion`-
und Touch-Fallback.
