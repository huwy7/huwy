// Zäher Tintenfluss über einem riesigen Wort (Einstieg der Startseite, Versuch auf feature).
// Die Tinte hängt oben, zieht Fäden und tropft dauernd, sehr langsam, wie Honig.
// Masse: 100 = Höhe der Fläche. Zeit in Sekunden.
import { umriss, type Tropfen } from './metaball';

/** So lange braucht ein Tropfen von oben bis unten (Sekunden). Grösser = zäher. */
const DAUER = 55;
/** Ein Faden je so viel Breite. Kleiner = mehr Tinte. */
const ABSTAND = 13;
/** Wie stark die Fäden ineinanderlaufen. */
const FLUESSIG = 2.4;
/** Feinheit der Kanten. Kleiner = glatter, aber mehr Rechnen. */
const RASTER = 1.1;
/** Höchstens so viele Bildpunkte zeichnen, sonst ruckeln grosse Bildschirme. */
const PUNKTE = 3_500_000;
/** Zäh fliessende Tinte braucht keine 60 Bilder pro Sekunde (Millisekunden je Bild). */
const TAKT = 33;
const RAND = 14;

/** Immer dieselben «Zufallszahlen» zwischen 0 und 1. */
const wurf = (n: number): number => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};
/** Weicher Übergang von 0 auf 1 zwischen `a` und `b`. */
const weich = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function tinte(zeit: number, breite: number): Tropfen[] {
  // Die Masse oben, aus der alles kommt.
  const liste: Tropfen[] = [[-40, -54, breite + 40, -54, 54]];
  const anzahl = Math.max(4, Math.round(breite / ABSTAND));
  for (let i = 0; i < anzahl; i++) {
    const [a, b, c] = [wurf(i + 1), wurf(i + 41), wurf(i + 81)];
    const x = ((i + 0.15 + 0.7 * a) / anzahl) * breite;
    const dicke = 2.6 + 3.2 * b;
    // Ein Buckel, der bleibt und langsam atmet: der Rand oben ist nie gerade.
    liste.push([x, -6, x, 1 + 3 * b + Math.sin(zeit * 0.11 + 6.3 * c), dicke]);
    // Der Tropfen: hängt lange, sackt ab, zieht einen Faden. Der goldene Schnitt verteilt
    // die Startpunkte so, dass nie alle gleichzeitig unten sind.
    const u = (zeit / (DAUER * (0.8 + 0.5 * c)) + i * 0.618 + 0.13) % 1;
    const y = -4 + 104 * (0.35 * u + 0.65 * u * u);
    // Ganz unten läuft er aus, damit beim Scrollen keine gerade Schnittkante bleibt.
    const rest = 1 - weich(84, 99, y);
    const bauch = dicke * (0.75 + 0.35 * u) * rest - 9 * (1 - rest);
    const faden = Math.max(0.5, dicke * (0.62 - 0.5 * u)) * rest - 9 * (1 - rest);
    // Gegen Ende reisst der Faden oben ab und zieht sich nach unten zusammen.
    const oben = -6 + (y + 2) * weich(0.72, 1, u);
    liste.push([x, oben, x, y, faden], [x, y - dicke * 0.9, x, y, bauch]);
  }
  return liste;
}

/** Zeichnet das Wort samt Tinte, solange `darf()` zutrifft. Rückgabe: bitte neu prüfen. */
export function starteHonig(flaeche: HTMLCanvasElement, zeilen: string[], bewegt: () => boolean, darf: () => boolean): () => void {
  const stift = flaeche.getContext('2d');
  if (!stift) return () => {};
  const stil = getComputedStyle(flaeche);
  const hell = stil.getPropertyValue('--tinte');
  const dunkel = stil.getPropertyValue('--tinte-gegen');
  const familie = stil.fontFamily;

  let b = 0, h = 0;
  let satz: { text: string; schrift: string; x: number; y: number }[] = [];
  const messen = (): void => {
    b = flaeche.clientWidth;
    h = flaeche.clientHeight;
    const dichte = Math.min(2, devicePixelRatio || 1, Math.sqrt(PUNKTE / Math.max(1, b * h)));
    flaeche.width = Math.round(b * dichte);
    flaeche.height = Math.round(h * dichte);
    stift.setTransform(dichte, 0, 0, dichte, 0, 0);
    // Jede Zeile so gross wie möglich: volle Breite, höchstens ihr Anteil an der Höhe.
    const rand = Math.max(16, Math.min(b, h) * 0.05);
    const luft = h * 0.025;
    const platz = (h - 2 * rand - luft * (zeilen.length - 1)) / zeilen.length;
    const masse = zeilen.map((text) => {
      stift.font = `100px ${familie}`;
      const m = stift.measureText(text);
      const [links, rechts, auf, ab] = [m.actualBoundingBoxLeft, m.actualBoundingBoxRight, m.actualBoundingBoxAscent, m.actualBoundingBoxDescent];
      const g = Math.min((b - 2 * rand) / (links + rechts), platz / (auf + ab));
      return { text, schrift: `${g * 100}px ${familie}`, x: rand + links * g, auf: auf * g, hoch: (auf + ab) * g };
    });
    let y = (h - masse.reduce((s, z) => s + z.hoch, luft * (zeilen.length - 1))) / 2;
    satz = masse.map((z) => {
      const zeile = { text: z.text, schrift: z.schrift, x: z.x, y: y + z.auf };
      y += z.hoch + luft;
      return zeile;
    });
  };

  const schreibe = (farbe: string): void => {
    stift.fillStyle = farbe;
    for (const z of satz) {
      stift.font = z.schrift;
      stift.fillText(z.text, z.x, z.y);
    }
  };
  const malen = (zeit: number): void => {
    stift.clearRect(0, 0, b, h);
    schreibe(hell);
    const s = h / 100, breite = b / s;
    const liste = tinte(zeit, breite).map(([x1, y1, x2, y2, r]): Tropfen => [x1 + RAND, y1 + RAND, x2 + RAND, y2 + RAND, r]);
    const nass = new Path2D();
    nass.addPath(
      new Path2D(umriss(liste, FLUESSIG, RASTER, breite + 2 * RAND, 100 + 2 * RAND)),
      new DOMMatrix([s, 0, 0, s, -RAND * s, -RAND * s]),
    );
    stift.save();
    stift.fillStyle = hell;
    stift.fill(nass, 'evenodd');
    stift.clip(nass, 'evenodd'); // in der Tinte steht die Schrift dunkel
    schreibe(dunkel);
    stift.restore();
  };

  // Nicht bei null: schon beim Öffnen hängen Fäden in den Buchstaben.
  let zeit = 0;
  let lauf = 0, zuletzt = 0, naechstes = 0;
  const bild = (jetzt: number): void => {
    lauf = 0;
    if (!darf()) return;
    lauf = requestAnimationFrame(bild);
    if (jetzt < naechstes) return;
    // Nach einer Pause geht es dort weiter, wo es stand.
    if (zuletzt) zeit += Math.min(0.25, (jetzt - zuletzt) / 1000);
    zuletzt = jetzt;
    const start = performance.now();
    malen(zeit);
    // Langsame Geräte bekommen weniger Bilder statt einer ruckelnden Seite.
    naechstes = jetzt + Math.max(TAKT, 4 * (performance.now() - start)) - 4;
  };
  const pruefen = (): void => {
    if (flaeche.clientWidth !== b || flaeche.clientHeight !== h) {
      messen();
      malen(zeit);
    }
    if (lauf || !bewegt() || !darf()) return;
    zuletzt = 0;
    lauf = requestAnimationFrame(bild);
  };
  new ResizeObserver(pruefen).observe(flaeche);
  // Die Schrift kommt vielleicht erst nach dem ersten Bild.
  void document.fonts.load(`100px ${familie}`).then(() => { b = 0; pruefen(); });
  pruefen();
  return pruefen;
}
