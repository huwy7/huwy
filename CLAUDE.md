# CLAUDE.md

Kontextdatei für Claude Code. Vor jeder Aufgabe lesen. Verbindlich.

---

## 0. Stand heute (geht bei Widerspruch allem anderen vor)

Geprüft am Code, 25.12.2026. Ältere Abschnitte in `docs/01-spezifikation.md` und
`docs/02-build-plan.md` beschreiben teils noch die erste, weisse Fassung.

- **Zwei Seiten:** düster (Standard, `/`) und farbig (`/color`). Düster ist fast
  schwarz mit hartem Korn (`korn-hart.png`), farbig ist hell und warm.
- **Hosting:** GitHub Pages über GitHub Actions, Domain `hey.hu-wy.ch`.
  `main` ist live, `feature` ist die Vorschau unter `/feature`.
- **Pflege der Bilder:** eigenes Werkzeug unter `/admin`. Sveltia ist nur Rückfall
  unter `/admin/cms`, der Login-Dienst dazu liegt in `huwy7/sveltia-cms-auth`.
- **JavaScript gibt es an fünf Stellen:** Cursor, Zugangs-Tor, Galerie/Vollbild,
  das Metaball-Kreuz im Vollbild und der Einstieg (beide Versuch auf feature).
- **Versuch auf feature:** Space Mono trägt auf der düsteren Seite das Kleine, das ✕ im
  Vollbild ist ein Metaball-Kreuz. Ein Beton-Grund sowie Mond und Sonne am Umschalter
  wurden ausprobiert und verworfen, nicht wieder vorschlagen. Ein Tintenregen
  neben den Fotos und ein kurzer Auftakt nach dem Tor sind durch den Einstieg ersetzt: die
  Startseite beginnt mit dem Namen in Bildschirmgrösse, durch den dauernd zähe Tinte
  tropft, die Fotos kommen darunter beim Scrollen.
- **Schriften:** Anton und Space Mono (düster), Caprasimo (farbig), Commit Mono nur am Tor.
- **Offene Wünsche:** `docs/feature-checkliste.md`.

---

## 1. Was hier gebaut wird

Ein Fotografie-Portfolio. Eine Person, wenige Bildserien, rund 30 Bilder. Statische
Website, deutschsprachig, keine Anwendungslogik.

**Das einzige Ziel der Seite:** Besucher sehen die Bilder gross, schnell und ohne
Ablenkung. Sonst nichts.

> **Nachträgliche Entscheidung des Betreibers:** Fusszeile ist **entfernt**, ebenso
> die Seiten Kontakt, Impressum und Datenschutz sowie Mail-/Instagram-Links. Die
> **Kopfzeile ist wieder da** (spätere Entscheidung, hebt die frühere Entfernung
> teilweise auf): schlichte Mono-Navigation mit **Portfolio** (Galerie = Startseite
> + Serienseiten) und **Über mich** (`/ueber-mich`, vorerst leer, Inhalt folgt).
> Ansonsten besteht die Seite aus der Startseite (Liste der Serien-Titelbilder,
> direkt anklickbar) und den Serienseiten. Die Abschnitte zu Fusszeile und den
> entfernten Seiten in `docs/01-spezifikation.md` (v. a. 6.3–6.5) und im Build-Plan
> bleiben überholt.
>
> **Zugangs-Tor (Platzhalter):** Vor der Seite liegt ein clientseitiges Passwort-Tor
> (bewusste Client-JS-Ausnahme, siehe Regel 2). Es ist **kein echter
> Schutz** — auf einer statischen Seite bleiben die Bilder unter ihren URLs
> öffentlich abrufbar. Details und der Weg zu echtem Schutz: `docs/zugang.md`.
>
> **Vollbild-Ansicht (Lightbox):** Serienbilder sind anklickbar und öffnen sich
> im Vollbild auf **weisser Fläche** (maximale Konzentration aufs Bild); schliessen
> per ✕ oben rechts. Öffnen und Schliessen laufen über `:target`, das Blättern über
> ein eigenes kleines Skript in `Serie.astro`. Keine Bibliothek (Regel 1).

### Nicht-Ziele

Diese Dinge werden **nicht** gebaut. Nicht vorschlagen, nicht vorbereiten, keine
Platzhalter dafür anlegen:

- Shop, Warenkorb, Preisliste, Print-Verkauf
- Kundengalerien, Login, echter Passwortschutz (das Zugangs-Tor ist nur optisch)
- Blog, News, Tagebuch
- Kontaktformular (bewusste Entscheidung — es gibt kein Backend)
- Newsletter, Analytics, Cookie-Banner, Consent-Manager
- Mehrsprachigkeit, i18n-Setup, Sprachumschalter
- Automatischer Dark Mode nach Systemeinstellung (düster/farbig wählt der Besucher)
- Suche, Filter, Tags, Kategorien
- Korn-/Rausch-/Textur-Overlay über den **Bildern** (der körnige, dunkle
  **Hintergrund** ist dagegen gewollt — siehe Abschnitt 1a)
- Filmrand-Grafik, Sprocket-Löcher, Scan-Artefakte, Vignetten, Polaroid-Rahmen
- Laufende Bildnummern, Indizes, Kontaktbogen-Ansicht

---

## 1a. Künstlerische Richtung (Mood)

Verbindliche Stimmung für **alles**, was wir umsetzen — Bildauswahl, Interaktion,
Typografie, spätere Gestaltung. Sehr künstlerisch, düster, roh. Referenz:
**KEEMO** (OG, düster, hart, kompromisslos). Nicht clean und gefällig, sondern
kantig, roh und schwer.

**Schlagwörter:** grain, dark, rough, raw, industrial, techno, old school, heavy.

Konkret:

- **Bilder** tragen den Ton: schwarzweiss, körnig (grain), rau — nicht geglättet,
  nicht geschönt.
- **Interaktion** unterstreicht ihn: invertierender Cursor bzw. invertierender
  Touch-Kreis, harte Schwarzweiss-Umkehr statt weicher, gefälliger Effekte.
  Über den **Fotos** invertiert dagegen nichts mehr — dort wächst der Ball nur
  leicht (siehe 4a).
- **Typografie**: Monospace als kantiger, technischer, „old school"-Bruch.
- **Nichts Dekoratives, nichts Liebliches.** Reduktion, Härte, Rohheit,
  industrielle/techno Kälte.

**Gilt ausdrücklich NICHT für die Bilder.** Die Mood-/Stil-Vorgaben beschreiben
Seite und Interaktion, **nicht** die Fotos. Die Bilder sind die eigenen, vom
Betreiber **vor dem Hochladen selbst bearbeiteten Originale** und werden
**unverändert** übernommen — kein Effekt, kein Filter, keine Stil-Verarbeitung,
kein Korn-Overlay, keine Anpassung an die Mood. Eine frühere Ausnahme — die kurzzeitige Invertierung des Fotos unter dem Cursor —
ist **aufgehoben** (Entscheidung des Betreibers): über Fotos liegt kein Filter
mehr, der Cursor wird dort nur etwas grösser (Abschnitt 4a). Damit die dunklen, körnigen Bilder sich vom Hintergrund abheben,
liegt ein **weisser Rahmen (Passepartout)** um jedes Bild — der Rahmen ist Chrome
*um* das Bild, kein Eingriff *in* den Bildinhalt (auch kein Polaroid-/Filmrand,
der bleibt Nicht-Ziel).

> **Entscheidung getroffen — die Seite geht dunkel.** Hintergrund ist
> **near-black mit kräftigem Korn** (`public/korn-hart.png` + Vignette,
> `global.css`), Text hell, Bilder mit **weissem Passepartout**.
> Damit ist die frühere „weiss, ruhig"-Doktrin (Spezifikation 1, Regel 6)
> überholt. Auch der Nicht-Ziel-Punkt „Korn-/Textur-Overlay" ist bewusst
> aufgehoben — **aber nur für den Hintergrund**. Über die **Bilder** kommt
> weiterhin kein Korn: sie liegen mit weissem Rahmen darüber und bleiben
> unangetastet.

---

## 2. Offene Punkte

Diese Werte fehlen. Überall `TODO:` als Platzhalter verwenden und beim ersten
Auftreten einmal nachfragen — nicht erfinden, nicht raten:

| Platzhalter | Bedeutung |
|---|---|
| ~~`TODO_NAME`~~ | **Festgelegt: `nicolas huwyler - portfolio`.** Steht in Tab-Titeln, `og:site_name` und der unsichtbaren `h1`. Auf der Seite selbst nicht sichtbar — die Kopfzeile trägt keine Wortmarke. |
| ~~`TODO_DOMAIN`~~ | **Festgelegt: `hey.hu-wy.ch`** (`astro.config.mjs` und `public/CNAME`). Ausgeliefert über GitHub Pages, nicht Cloudflare. |
| `TODO_SERIEN` | Titel und Jahr der Serien |

---

## 3. Stack

| | | Begründung |
|---|---|---|
| Framework | Astro (aktuelle stabile Version) | Statisch, kein Client-JS nötig, Bild-Pipeline eingebaut |
| Sprache | TypeScript, `strict` | |
| Styling | Vanilla CSS mit Custom Properties | Bei sechs Seiten ist ein Utility-Framework nur Konfigurationsaufwand |
| Content | Astro Content Collections, Markdown | |
| Bilder | `astro:assets` | |
| Bildpflege | Eigenes Werkzeug unter `/admin`, Sveltia CMS als Rückfall unter `/admin/cms` | Git-basiert, kein Backend |
| Hosting | GitHub Pages, Build über GitHub Actions | Domain `hey.hu-wy.ch`, siehe `docs/deployment.md` |

**Falls eine dieser Entscheidungen im Weg steht:** melden und begründen, nicht
eigenmächtig ersetzen.

---

## 4. Harte Regeln

1. **Keine neue Dependency ohne Rückfrage.** Ausnahmen: nichts. Auch keine
   Utility-Bibliothek, kein Icon-Paket, kein Animationsframework, kein Lightbox-Plugin.
2. **Kein React, Vue, Svelte, Solid, keine Astro-Islands.** Die ausgelieferte Seite
   enthält grundsätzlich kein clientseitiges JavaScript. **Erlaubte Ausnahmen**, alle
   als eigenes Vanilla-Skript ohne Framework: Cursor (Abschnitt 4a), Zugangs-Tor und
   Galerie/Vollbild, dazu das **Metaball-Kreuz** (Versuch auf feature, vom Betreiber
   erlaubt): nur das ✕ im Vollbild, nur düster, Bewegung nur beim Öffnen und
   Schliessen (`src/lib/metaball.ts`). Ebenfalls erlaubt: der **Einstieg** (Versuch auf
   feature), nur auf der düsteren Startseite, Bewegung nur solange er zu sehen ist, bei
   reduzierter Bewegung ein stehendes Bild (`src/lib/honig.ts`). Weitere nur nach Rückfrage.
3. **Jedes Bild läuft über `astro:assets`.** Nie ein rohes `<img src="/foto.jpg">`.
4. **Alt-Text ist optional (Entscheidung des Betreibers).** Das `alt`-Feld ist
   **kein Pflichtfeld** mehr — weder im CMS noch im Schema. Ist es gefüllt, wird der
   Text als `alt` ausgegeben; ist es leer, rendert das Bild mit `alt=""`. Jedes Bild
   trägt also weiterhin ein `alt`-Attribut (nie gar keins), aber der Inhalt darf
   leer bleiben. Das lockert bewusst die frühere Doktrin („jedes Bild braucht einen
   gefüllten Alt-Text") zugunsten von Aufwand/Flexibilität beim Upload; der
   Zugänglichkeits-Nachteil (fehlende Bildbeschreibung für Screenreader) ist dem
   Betreiber bekannt und in Kauf genommen.
5. **Keine Effekte auf dem Bildinhalt.** Kein Hover-Zoom,
   kein Schatten, kein `border-radius`, kein Ken-Burns-Effekt, kein Fade-in
   beim Scrollen, kein dauerhafter Filter (`grayscale()`, `contrast()`, `sepia()`) —
   die Bilder sind bereits so, wie der Betreiber sie hochlädt. (Der weisse
   Passepartout-Rahmen aus Abschnitt 1a ist gewollt: er umschliesst das Bild, ohne
   den Bildinhalt anzutasten.) Auch **keine** Invertierung mehr beim Hovern: die
   frühere Ausnahme ist aufgehoben. Über einem Foto wächst nur der Cursor-Ball
   um rund 15 % (Abschnitt 4a), das Bild selbst bleibt in jedem Zustand
   unangetastet.
6. **Die Seite darf rau sein, die Bilder bleiben unberührt.** Korn, Dunkelheit und
   Härte gehören in Hintergrund, Schrift und Interaktion (Abschnitt 1a). Über den
   Bildern liegt nie etwas davon. Das Layout selbst bleibt ruhig und aufgeräumt.
7. **Keine Werte hardcoden, die in `tokens.css` stehen.** Immer die Custom Property.
8. **Sentence case in allen Beschriftungen.** Kein Title Case, kein ALL CAPS, kein
   `letter-spacing`-Tuning.
9. **Keine Bilder oder Texte erfinden.** Platzhalterbilder in Phase 1–3 sind graue
   Flächen mit korrektem Seitenverhältnis, keine Stockfotos, keine generierten Bilder.
10. **Kein Rechtsklick-Blocker, kein `user-select: none`, kein Wasserzeichen-Overlay.**
11. **Bildwirkung vor Dateigrösse.** Wird ein Performance-Budget gerissen, ist die
    Antwort eine kleinere Ausgangsauflösung, niemals stärkere Kompression.

---

## 4a. Invertierter Cursor (bewusste Ausnahme)

Bewusste Entscheidung des Betreibers, die Doktrin aus Regel 2 punktuell zu lockern.
Der invertierte Cursor ist eine der erlaubten Ausnahmen aus Regel 2. Er ist eine Zutat, kein Fundament — alles andere bleibt wie gehabt.

**Was gebaut wird**

- Ein kleiner Kreis folgt dem Zeiger mit weichem Nachlauf und ersetzt ihn. Es ist
  eine transparente Fläche mit `backdrop-filter: invert(1)` (per JS inline gesetzt):
  der Kreis invertiert den Untergrund inkl. Text und bleibt so überall sichtbar —
  auf Dunkel wie auf Weiss. Keine Füllfarbe, kein `mix-blend-mode`.
- Über interaktiven Elementen (Links, Navigation, Eingabefeld) morpht der Kreis zu
  einem abgerundeten Kasten, der sich um das Element legt (Box-Modus) und es per
  `backdrop-filter: invert(1)` invertiert — der Text bleibt lesbar (kein deckender
  Block). Ohne JavaScript invertieren Textlinks stattdessen per reinem CSS-Hover.
- Über Fotos wächst der Ball leicht (rund 15 %, `--cursor-skala-bild`) und zeigt
  damit „hier kann ich klicken". Das Bild selbst bleibt unangetastet — kein
  Filter, keine Invertierung. Der Bildbereich ist in **Drittel** geteilt: links
  zurückblättern, Mitte Vollbild, rechts weiterblättern.
- Auf Touch-Geräten (kein Cursor) folgt derselbe Effekt der Berührung: ein
  **einzelner** transparenter Kreis mit `backdrop-filter: invert(1)`, der der
  Berührung mit etwas Verzögerung nachzieht und beim Loslassen verschwindet — kein
  Schweif, keine Kapsel.

**Guardrails (verbindlich)**

- **Progressive Enhancement.** Ohne JavaScript ist die Seite vollständig und
  unverändert bedienbar; der Cursor ist optional. Kein Framework, keine Astro-Island —
  ein einzelnes Vanilla-Skript, das das Element selbst erzeugt.
- **Über Fotos**: der Ball wächst leicht, mehr nicht. Kein Box-Modus (eine Kapsel
  quer über dem Foto war zu wuchtig) und kein Filter auf dem Bild.
- **Nur bei feinem Zeiger** (`pointer: fine`). Auf Touch-Geräten passiert nichts,
  der native Zeiger wird dort nie versteckt.
- **`prefers-reduced-motion`:** kein Nachlauf/Lerp, der Cursor folgt sofort.
- Regel 10 bleibt: kein `user-select: none`, kein Rechtsklick-Blocker.
- Der native Zeiger wird nur versteckt, solange JavaScript aktiv und der Zeiger fein
  ist.

---

## 5. Konventionen

```
src/
  content/
    serien/            eine Markdown-Datei pro Serie
  assets/
    serien/<slug>/     Bilder der Serie, von astro:assets verarbeitet
  components/
  layouts/
  pages/
  styles/
    tokens.css         alle Custom Properties, einzige Quelle für Werte
    global.css         Reset, Basistypografie
public/
  admin/               eigenes Werkzeug, Sveltia unter admin/cms/
docs/
```

- Dateinamen und Slugs: `kebab-case`, keine Umlaute, keine Leerzeichen
- Komponentenstile bleiben in der `.astro`-Datei (Astro scoped styles). Global nur,
  was wirklich global ist.
- Commits auf Deutsch, imperativ, eine Sache pro Commit

---

## 6. Definition of done

Eine Aufgabe gilt erst als erledigt, wenn **alle** Punkte erfüllt sind:

- [ ] `npm run build` läuft ohne Fehler und ohne Warnungen
- [ ] `npx astro check` ist sauber
- [ ] Auf 375px Breite und auf 1440px Breite geprüft, kein horizontaler Scroll
- [ ] Tastaturbedienung möglich, Fokus sichtbar
- [ ] Kein Element ohne Custom Property gestylt, wo eine existiert
- [ ] Die Abnahmekriterien der jeweiligen Phase aus `docs/02-build-plan.md` sind erfüllt

---

## 7. Arbeitsweise

- Eine Phase aus `docs/02-build-plan.md` pro Durchgang. Nicht vorgreifen.
- Vor dem Schreiben von Code: `docs/01-spezifikation.md` zum betroffenen Bereich lesen.
- Bei Widerspruch zwischen dieser Datei und der Spezifikation: **diese Datei gewinnt**,
  und den Widerspruch melden.
- Bei Unklarheit: fragen. Keine Annahme treffen und weiterbauen.

---

## 8. Sicherheit (gilt immer, vor jedem Veröffentlichen)

### Die drei Pflichtpunkte

1. **Anfragen begrenzen**, vor allem bei der Anmeldung und allem, was Geld kostet (KI,
   Mail, SMS). Bei Kosten zusätzlich eine feste Obergrenze beim Anbieter.
   Heute: Der Login-Dienst lässt 20 Anfragen pro Minute und Besucher zu. Nichts hier
   kostet pro Anfrage Geld.
2. **Jede Eingabe auf dem Server prüfen**, nicht nur im Browser. Heute gibt es nur einen
   Server, den Login-Dienst. Beim Speichern von Bildern prüft GitHub den Schlüssel.
3. **Schlüssel nie in den Browser-Code oder ins Repo**, nur auf den Server oder in
   GitHub Secrets.

### Dauerhafte Regeln

- **Das Repo ist öffentlich, mitsamt Verlauf.** Was einmal hochgeladen wurde, gilt als
  veröffentlicht. War ein Schlüssel je drin: ersetzen, löschen allein reicht nicht.
- **Fotos ohne Standort.** `public/admin/metadaten.js` entfernt beim Hochladen über
  `/admin` Aufnahmeort und Seriennummern, die Bildpunkte bleiben gleich. Kommen Fotos
  auf anderem Weg ins Repo (CMS unter `/admin/cms`, direkt auf GitHub, durch Claude),
  vorher durch `ohneStandort` laufen lassen.
- **Das Passwort-Tor ist kein Schutz.** Die Dateien bleiben abrufbar. Keine privaten
  Fotos oder Daten hochladen.
- **Content-Security-Policy** steht in `astro.config.mjs`, `public/admin/index.html` und
  `public/admin/cms/index.html`. Eine neue fremde Adresse nur nach Rückfrage eintragen.
- **Fremde Skripte** nur in fester Version mit Prüfsumme.
- **GitHub-Schlüssel für `/admin`:** nur `huwy7/huwy`, nur «Contents», mit Ablaufdatum,
  pro Gerät ein eigener. «Abmelden» muss alle gespeicherten Daten löschen.
- **Schlüssel nie in der Adresse** nach dem «?».
- **Login-Dienst** (`huwy7/sveltia-cms-auth`): Token nur an die feste Liste
  `allowedOrigins`. `keep_vars = true` bleibt. Ein Push auf **jeden** Zweig kann
  live ausrollen (so geschehen am 1.1.2027): vorher klären, was mit den Einstellungen passiert, danach den Login live testen.
- **GitHub Actions** auf feste Commits setzen, nur nötige Rechte, `npm ci
  --ignore-scripts`. Befehle mit Doppelpunkt und Leerzeichen mehrzeilig (`run: |`).
  Nach jeder Änderung prüfen, ob der Ablauf wirklich läuft.
- **`feature` liegt unter derselben Adresse** und teilt sich den Browser-Speicher mit
  der Live-Seite. Für beide gelten dieselben Regeln.
- **Vor dem Veröffentlichen** `npm audit` laufen lassen.
- **Vorher fragen**, wenn ein Schlüssel ersetzt, der Verlauf umgeschrieben, etwas
  gelöscht, etwas Kostenpflichtiges eingeschaltet wird oder ein Dienst ausfallen könnte.
- **Gefundene Schlüssel nie zeigen**, nur den Fundort. Nie im Chat nach Schlüsseln,
  Codes oder Passwörtern fragen.
