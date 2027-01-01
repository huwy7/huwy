// Auftakt nach dem Tor: ein Wort riesig, Tinte läuft von oben durch die Buchstaben, deckt
// alles zu und läuft wieder ab. Dahinter stehen die Fotos. Läuft einmal, dann ist Ruhe.
// Versuch auf feature. Zeit in Sekunden, Masse: 100 = Höhe des Bildschirms.
import { FLUESSIG, umriss, type Tropfen } from './metaball';

/** So lange steht das Wort allein (währenddessen blendet das Tor weg). */
const WARTEN = 0.6;
/** Die Tinte läuft durch die Schrift, bis alles bedeckt ist. */
const LAUFEN = 1.7;
/** Die Tinte läuft ab und gibt die Seite frei. */
const ABLAUFEN = 0.9;
/** Eine Tintenbahn je so viel Breite: kleiner = mehr Bahnen. */
const ABSTAND = 11;
/** Feinheit der Kanten: kleiner = glatter, aber mehr Rechnen. */
const RASTER = 1.2;
const RAND = 14;
/** Höchstens so viele Bildpunkte zeichnen, sonst ruckeln grosse Bildschirme. */
const PUNKTE = 3_500_000;
/** Braucht ein Bild länger als das (Millisekunden), gilt es als zu langsam ... */
const ZU_LANGSAM = 110;
/** ... und nach so vielen davon bricht der Auftakt ab und zeigt die Fotos. */
const GEDULD = 4;

/** Immer dieselben «Zufallszahlen» zwischen 0 und 1, damit der Lauf jedes Mal gleich ist. */
const wurf = (n: number): number => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Tinte, die zu `t` (0 bis 1) von oben her heruntergelaufen ist. 1 = alles bedeckt. */
function tinte(t: number, breite: number, saat: number): Tropfen[] {
  // Die Fläche dahinter: kommt spät und schnell.
  const f = Math.max(0, (t - 0.35) / 0.65);
  const kante = -7 + 130 * f * f * f + 6 * t;
  const liste: Tropfen[] = [[-60, kante - 200, breite + 60, kante - 200, 200]];
  const anzahl = Math.max(5, Math.round(breite / ABSTAND));
  for (let i = 0; i < anzahl; i++) {
    const [a, b, c] = [wurf(saat + i), wurf(saat + i + 40), wurf(saat + i + 80)];
    const x = ((i + 0.2 + 0.6 * a) / anzahl) * breite;
    const u = Math.max(0, t - 0.22 * b) * (0.95 + 0.75 * c);
    const y = -14 + 135 * u * u;
    const dicke = 2 + 4 * b;
    liste.push([x, -20, x, y, dicke * 0.45]); // die Bahn
    liste.push([x, y - dicke, x, y, dicke]); // der Bauch vorne
  }
  return liste;
}

/** Spielt den Auftakt einmal und ruft danach `fertig`. Rückgabe: sofort beenden. */
export function spieleAuftakt(
  buehne: HTMLElement,
  flaeche: HTMLCanvasElement,
  zeilen: string[],
  fertig: () => void,
): () => void {
  const stift = flaeche.getContext('2d');
  let lauf = 0;
  let vorbei = false;
  const ende = (): void => {
    if (vorbei) return;
    vorbei = true;
    cancelAnimationFrame(lauf);
    clearTimeout(notbremse);
    fertig();
  };
  // Die Fotos dürfen nie hinter dem Auftakt hängen bleiben, egal was passiert.
  const notbremse = setTimeout(ende, (WARTEN + LAUFEN + ABLAUFEN) * 1000 + 300);
  if (!stift) {
    ende();
    return ende;
  }

  const stil = getComputedStyle(flaeche);
  const hell = stil.getPropertyValue('--tinte');
  const dunkel = stil.getPropertyValue('--tinte-gegen');
  const familie = stil.fontFamily;

  let b = 0, h = 0, rand = 0;
  let satz: { text: string; schrift: string; x: number; y: number }[] = [];
  const messen = (): void => {
    b = flaeche.clientWidth;
    h = flaeche.clientHeight;
    const dichte = Math.min(2, devicePixelRatio || 1, Math.sqrt(PUNKTE / Math.max(1, b * h)));
    flaeche.width = Math.round(b * dichte);
    flaeche.height = Math.round(h * dichte);
    stift.setTransform(dichte, 0, 0, dichte, 0, 0);
    // Jede Zeile so gross wie möglich: volle Breite, höchstens ihr Anteil an der Höhe.
    rand = Math.max(16, Math.min(b, h) * 0.05);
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
  const form = (t: number, saat: number): Path2D => {
    const s = h / 100, breite = b / s;
    const liste = tinte(t, breite, saat).map(([x1, y1, x2, y2, r]): Tropfen => [x1 + RAND, y1 + RAND, x2 + RAND, y2 + RAND, r]);
    const pfad = new Path2D();
    pfad.addPath(
      new Path2D(umriss(liste, FLUESSIG, RASTER, breite + 2 * RAND, 100 + 2 * RAND)),
      new DOMMatrix([s, 0, 0, s, -RAND * s, -RAND * s]),
    );
    return pfad;
  };

  const malen = (uhr: number): void => {
    if (flaeche.clientWidth !== b || flaeche.clientHeight !== h) messen();
    stift.clearRect(0, 0, b, h);
    const t = (uhr - WARTEN) / LAUFEN;
    if (t < 1) {
      schreibe(hell);
      if (t <= 0) return;
      const nass = form(t, 1);
      stift.save();
      stift.fillStyle = hell;
      stift.fill(nass, 'evenodd');
      stift.clip(nass, 'evenodd'); // in der Tinte steht die Schrift dunkel
      schreibe(dunkel);
      stift.restore();
      return;
    }
    // Alles bedeckt: der dunkle Grund kann weg, ab jetzt frisst sich die Seite durch.
    buehne.classList.add('auftakt--frei');
    stift.fillStyle = hell;
    stift.fillRect(0, 0, b, h);
    schreibe(dunkel);
    stift.save();
    stift.globalCompositeOperation = 'destination-out';
    stift.fill(form((uhr - WARTEN - LAUFEN) / ABLAUFEN, 7), 'evenodd');
    stift.restore();
  };

  // Echte Zeit: auf einem langsamen Gerät springt die Tinte, sie dauert nicht länger.
  const start = performance.now();
  let zuletzt = start;
  let langsam = 0;
  const bild = (zeit: number): void => {
    if (zeit - zuletzt > ZU_LANGSAM) langsam++;
    zuletzt = zeit;
    const uhr = Math.max(0, (zeit - start) / 1000);
    if (langsam >= GEDULD || uhr >= WARTEN + LAUFEN + ABLAUFEN) return ende();
    try {
      malen(uhr);
    } catch {
      return ende();
    }
    lauf = requestAnimationFrame(bild);
  };
  lauf = requestAnimationFrame(bild);
  return ende;
}
