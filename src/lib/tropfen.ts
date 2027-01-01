// Tintenregen: eine Lache am oberen Rand, aus der Tropfen ziehen, abreissen und fallen.
// Zeichnet auf ein <canvas>, in dessen CSS-Farbe (color). Masse: 100 = Höhe der Fläche.
type Tropfen = [x1: number, y1: number, x2: number, y2: number, dicke: number];

/** «Flüssig», gleich wie bei den Icons. */
const FLUESSIG = 2.7;
/** Gesamttempo. 1 = wie auf der Beispielseite, kleiner = ruhiger. */
const TEMPO = 0.8;
/** Höhe der Lache am oberen Rand. */
const LACHE = 7;
/** Ein Tropfen je so viel Breite: kleiner = mehr Regen. */
const DICHTE = 20;
const RAND = 12;
const RASTER = 1.7;

// [Dicke, Tempo, Startversatz, seitliche Verschiebung]
const REGEN = [
  [5, 0.061, 0.1, -0.2], [7.5, 0.045, 0.55, 0.15], [4, 0.07, 0.8, 0.1], [6.5, 0.05, 0.3, -0.1],
  [8, 0.04, 0.72, 0.2], [5, 0.065, 0.05, -0.15], [7, 0.048, 0.42, 0.1], [4, 0.07, 0.65, 0],
] as const;

function tropfen(zeit: number, breite: number): Tropfen[] {
  const liste: Tropfen[] = [[-RAND, LACHE - 12, breite + RAND, LACHE - 12, 7]];
  const anzahl = Math.max(3, Math.min(REGEN.length, Math.round(breite / DICHTE)));
  const mass = Math.max(0.6, Math.min(1, breite / 70)); // schmaler Bildschirm = kleinere Tropfen
  for (let i = 0; i < anzahl; i++) {
    const [voll, tempo, versatz, schub] = REGEN[i]!;
    const u = (zeit * tempo * TEMPO + versatz) % 1;
    const x = ((i + 0.5 + schub) / anzahl) * breite;
    const y = -12 + u * u * 136;
    const dicke = voll * mass * (0.75 + 0.25 * u);
    liste.push([x, y, x, y, dicke]); // Bauch
    liste.push([x, y - dicke * (1 + 0.9 * u), x, y - dicke * 0.6, dicke * 0.42]); // Schweif, macht die Tropfenform
  }
  return liste;
}

// Kanten einer Zelle: 0 oben, 1 rechts, 2 unten, 3 links (Marching Squares).
const FAELLE = [[], [3, 0], [0, 1], [3, 1], [1, 2], [3, 0, 1, 2], [0, 2], [3, 2], [2, 3], [2, 0], [0, 1, 2, 3], [2, 1], [1, 3], [1, 0], [0, 3], []];

function umriss(liste: Tropfen[], breite: number, hoehe: number): Path2D {
  const sp = Math.round(breite / RASTER) + 1;
  const ze = Math.round(hoehe / RASTER) + 1;
  const feld = new Float32Array(sp * ze);
  for (let j = 0; j < ze; j++)
    for (let i = 0; i < sp; i++) {
      if (!i || !j || i === sp - 1 || j === ze - 1) { feld[j * sp + i] = 5; continue; }
      let summe = 0;
      for (const [x1, y1, x2, y2, r] of liste) {
        const dx = x2 - x1, dy = y2 - y1, q = dx * dx + dy * dy;
        const px = i * RASTER - x1, py = j * RASTER - y1;
        const t = q > 1e-4 ? Math.max(0, Math.min(1, (px * dx + py * dy) / q)) : 0;
        const ax = px - t * dx, ay = py - t * dy;
        summe += Math.exp((r - Math.sqrt(ax * ax + ay * ay)) / FLUESSIG);
      }
      feld[j * sp + i] = summe > 0 ? -FLUESSIG * Math.log(summe) : 99;
    }
  const weiter = new Map<number, number>();
  const punkte = new Map<number, [number, number]>();
  const kante = (i: number, j: number, e: number): number => {
    const quer = e === 0 || e === 2;
    const a = i + (e === 1 ? 1 : 0), b = j + (e === 2 ? 1 : 0);
    const id = (b * sp + a) * 2 + (quer ? 0 : 1);
    if (!punkte.has(id)) {
      const p = feld[b * sp + a]!, q = feld[quer ? b * sp + a + 1 : (b + 1) * sp + a]!, t = p / (p - q);
      punkte.set(id, quer ? [(a + t) * RASTER, b * RASTER] : [a * RASTER, (b + t) * RASTER]);
    }
    return id;
  };
  for (let j = 0; j < ze - 1; j++)
    for (let i = 0; i < sp - 1; i++) {
      const o = j * sp + i;
      const fall = FAELLE[(feld[o]! < 0 ? 1 : 0) + (feld[o + 1]! < 0 ? 2 : 0) + (feld[o + sp + 1]! < 0 ? 4 : 0) + (feld[o + sp]! < 0 ? 8 : 0)]!;
      for (let m = 0; m < fall.length; m += 2) weiter.set(kante(i, j, fall[m]!), kante(i, j, fall[m + 1]!));
    }
  const pfad = new Path2D();
  while (weiter.size) {
    const ring: [number, number][] = [];
    let id = weiter.keys().next().value as number;
    while (weiter.has(id)) {
      ring.push(punkte.get(id)!);
      const naechste = weiter.get(id)!;
      weiter.delete(id);
      id = naechste;
    }
    if (ring.length < 3) continue;
    const ende = ring[ring.length - 1]!, start = ring[0]!;
    pfad.moveTo((ende[0] + start[0]) / 2, (ende[1] + start[1]) / 2);
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % ring.length]!;
      pfad.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    });
    pfad.closePath();
  }
  return pfad;
}

/** Startet den Regen. `darf()` wird laufend gefragt: false = anhalten (z. B. Vollbild offen). */
export function starteTropfen(flaeche: HTMLCanvasElement, darf: () => boolean): void {
  const stift = flaeche.getContext('2d');
  if (!stift) return;
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
  let uhr = 24; // Startbild: schon Tropfen unterwegs, nicht leer
  let zuletzt = 0;
  let lauf = 0;

  const malen = (): void => {
    const b = flaeche.clientWidth, h = flaeche.clientHeight;
    if (!b || !h) return;
    const dichte = Math.min(1.5, devicePixelRatio || 1);
    const pb = Math.round(b * dichte), ph = Math.round(h * dichte);
    if (flaeche.width !== pb || flaeche.height !== ph) { flaeche.width = pb; flaeche.height = ph; }
    const s = ph / 100, breite = pb / s;
    stift.setTransform(1, 0, 0, 1, 0, 0);
    stift.clearRect(0, 0, pb, ph);
    stift.setTransform(s, 0, 0, s, -RAND * s, -RAND * s);
    stift.fillStyle = getComputedStyle(flaeche).color;
    const liste = tropfen(uhr, breite).map(([x1, y1, x2, y2, r]): Tropfen => [x1 + RAND, y1 + RAND, x2 + RAND, y2 + RAND, r]);
    stift.fill(umriss(liste, breite + 2 * RAND, 100 + 2 * RAND), 'evenodd');
  };
  const laeuft = (): boolean => !ruhig.matches && !document.hidden && darf();
  const bild = (zeit: number): void => {
    uhr += Math.min(0.05, Math.max(0, (zeit - zuletzt) / 1000));
    zuletzt = zeit;
    malen();
    lauf = laeuft() ? requestAnimationFrame(bild) : 0;
  };
  const weiter = (): void => {
    if (lauf || !laeuft()) return;
    zuletzt = performance.now();
    lauf = requestAnimationFrame(bild);
  };

  new ResizeObserver(malen).observe(flaeche);
  document.addEventListener('visibilitychange', weiter);
  addEventListener('hashchange', weiter); // Vollbild geht über die Adresse (#lb-…) auf und zu
  new MutationObserver(weiter).observe(document.documentElement, { attributes: true, attributeFilter: ['data-tor'] });
  ruhig.addEventListener('change', weiter);
  malen();
  weiter();
}
