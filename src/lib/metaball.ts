// Metaball-Icons: jede Form besteht aus Tropfen, die ineinanderfliessen.
// Läuft beim Bauen (fertiger SVG-Pfad im HTML) UND im Browser (Morph).
// Ein Tropfen: [x1, y1, x2, y2, Dicke] in einem Feld von 100 x 100.
export type Tropfen = [number, number, number, number, number];

/** «Flüssig». Bewusst fest: 1.3 war zu straff, 4.6 zu viel. */
export const FLUESSIG = 2.6;
/** Zusatz während der Bewegung, damit die Form beim Wechsel sichtbar zerläuft. */
const ZUSATZ = 2.4;
const ANZAHL = 9;
const UNSICHTBAR = -16;

export const FORMEN = {
  tropfen: [[50, 50, 50, 50, 11]] as Tropfen[],
  kreuz: [[30, 30, 70, 70, 6.5], [70, 30, 30, 70, 6.5]] as Tropfen[],
};
export type Form = keyof typeof FORMEN;

// Alle Formen bekommen gleich viele Tropfen; überzählige sind unsichtbar.
function auffuellen(form: Form): Tropfen[] {
  const quelle = FORMEN[form];
  const a = quelle.map((t): Tropfen => [...t]);
  for (let i = 0; a.length < ANZAHL; i++) {
    const t = quelle[i % quelle.length]!;
    a.push([t[0], t[1], t[0], t[1], UNSICHTBAR]);
  }
  return a;
}

// Jeder Zieltropfen holt sich den nächstgelegenen vorhandenen Tropfen.
function zuordnen(jetzt: Tropfen[], form: Form): Tropfen[] {
  const frei = new Set(jetzt.keys());
  const ziel: Tropfen[] = [];
  for (const g of auffuellen(form)) {
    let besterAbstand = Infinity;
    let index = 0;
    let bester = g;
    for (const i of frei) {
      const a = jetzt[i]!;
      for (const v of [g, [g[2], g[3], g[0], g[1], g[4]] as Tropfen]) {
        const d = Math.hypot(a[0] - v[0], a[1] - v[1]) + Math.hypot(a[2] - v[2], a[3] - v[3]) + (a[4] < 0 ? 30 : 0);
        if (d < besterAbstand) [besterAbstand, index, bester] = [d, i, v];
      }
    }
    frei.delete(index);
    ziel[index] = bester;
  }
  return ziel;
}

// Kanten einer Zelle: 0 oben, 1 rechts, 2 unten, 3 links (Marching Squares).
const FAELLE = [[], [3, 0], [0, 1], [3, 1], [1, 2], [3, 0, 1, 2], [0, 2], [3, 2], [2, 3], [2, 0], [0, 1, 2, 3], [2, 1], [1, 3], [1, 0], [0, 3], []];

/** Umriss als SVG-Pfad. Das Feld ist 100 x 100, der Einstieg (honig.ts) gibt ein eigenes vor. */
export function umriss(tropfen: Tropfen[], k: number, schritt: number, breite = 100, hoehe = 100): string {
  const n = Math.round(breite / schritt) + 1;
  const zeilen = Math.round(hoehe / schritt) + 1;
  const feld = new Float32Array(n * zeilen);
  // Jeder Tropfen zählt nur in seiner Umgebung, weiter weg ist sein Anteil unsichtbar klein.
  for (const [x1, y1, x2, y2, r] of tropfen) {
    const weite = r + 7 * k;
    if (r <= UNSICHTBAR + 1 || weite <= 0) continue;
    const dx = x2 - x1, dy = y2 - y1, q = dx * dx + dy * dy;
    const i1 = Math.min(n - 2, Math.floor((Math.max(x1, x2) + weite) / schritt));
    const j1 = Math.min(zeilen - 2, Math.floor((Math.max(y1, y2) + weite) / schritt));
    const i0 = Math.max(1, Math.ceil((Math.min(x1, x2) - weite) / schritt));
    for (let j = Math.max(1, Math.ceil((Math.min(y1, y2) - weite) / schritt)); j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const px = i * schritt - x1, py = j * schritt - y1;
        const t = q > 1e-4 ? Math.max(0, Math.min(1, (px * dx + py * dy) / q)) : 0;
        const ax = px - t * dx, ay = py - t * dy;
        feld[j * n + i]! += Math.exp((r - Math.sqrt(ax * ax + ay * ay)) / k);
      }
  }
  for (let j = 0; j < zeilen; j++)
    for (let i = 0; i < n; i++) {
      const o = j * n + i;
      const rand = !i || !j || i === n - 1 || j === zeilen - 1;
      feld[o] = rand ? 5 : feld[o]! > 0 ? -k * Math.log(feld[o]!) : 99;
    }
  const weiter = new Map<number, number>();
  const punkte = new Map<number, [number, number]>();
  const kante = (i: number, j: number, e: number): number => {
    const quer = e === 0 || e === 2;
    const a = i + (e === 1 ? 1 : 0), b = j + (e === 2 ? 1 : 0);
    const id = (b * n + a) * 2 + (quer ? 0 : 1);
    if (!punkte.has(id)) {
      const p = feld[b * n + a]!, q = feld[quer ? b * n + a + 1 : (b + 1) * n + a]!, t = p / (p - q);
      punkte.set(id, quer ? [(a + t) * schritt, b * schritt] : [a * schritt, (b + t) * schritt]);
    }
    return id;
  };
  for (let j = 0; j < zeilen - 1; j++)
    for (let i = 0; i < n - 1; i++) {
      const o = j * n + i;
      const fall = FAELLE[(feld[o]! < 0 ? 1 : 0) + (feld[o + 1]! < 0 ? 2 : 0) + (feld[o + n + 1]! < 0 ? 4 : 0) + (feld[o + n]! < 0 ? 8 : 0)]!;
      for (let m = 0; m < fall.length; m += 2) weiter.set(kante(i, j, fall[m]!), kante(i, j, fall[m + 1]!));
    }
  const z = (v: number) => Math.round(v * 100) / 100;
  const mitte = (a: [number, number], b: [number, number]) => `${z((a[0] + b[0]) / 2)} ${z((a[1] + b[1]) / 2)}`;
  let pfad = '';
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
    pfad += `M${mitte(ring[ring.length - 1]!, ring[0]!)}`;
    ring.forEach((p, i) => { pfad += `Q${z(p[0])} ${z(p[1])} ${mitte(p, ring[(i + 1) % ring.length]!)}`; });
    pfad += 'Z';
  }
  return pfad;
}

/** Fertiger Pfad für das d-Attribut. Auch im Astro-Frontmatter benutzbar. */
export const metaballPfad = (form: Form): string => umriss(auffuellen(form), FLUESSIG, 1.25);

/** Macht einen vorhandenen <path> beweglich. Rückgabe: morph(zielform). */
export function metaball(pfad: SVGPathElement, start: Form): (ziel: Form) => void {
  let jetzt = auffuellen(start);
  let ziel = jetzt.map((t): Tropfen => [...t]);
  const tempo = jetzt.map(() => [0, 0, 0, 0, 0]);
  let lauf = 0;
  let zuletzt = 0;
  const bild = (zeit: number): void => {
    const dt = Math.min(0.032, Math.max(0.001, (zeit - zuletzt) / 1000)) / 2;
    zuletzt = zeit;
    let rest = 0;
    for (let s = 0; s < 2; s++)
      jetzt.forEach((t, i) => {
        const v = tempo[i]!, feder = 150 * (1 - i * 0.045);
        for (let c = 0; c < 5; c++) {
          v[c]! += ((ziel[i]![c]! - t[c]!) * feder - v[c]! * 15) * dt;
          t[c]! += v[c]! * dt;
          rest = Math.max(rest, Math.abs(v[c]!) * 0.05, Math.abs(ziel[i]![c]! - t[c]!));
        }
      });
    if (rest < 0.04) {
      jetzt = ziel.map((t): Tropfen => [...t]);
      tempo.forEach((v) => v.fill(0));
      pfad.setAttribute('d', umriss(jetzt, FLUESSIG, 1.25));
      lauf = 0;
      return;
    }
    pfad.setAttribute('d', umriss(jetzt, FLUESSIG + Math.min(ZUSATZ, rest * 0.08), 2));
    lauf = requestAnimationFrame(bild);
  };
  return (form) => {
    ziel = zuordnen(jetzt, form);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      cancelAnimationFrame(lauf);
      lauf = 0;
      jetzt = ziel.map((t): Tropfen => [...t]);
      tempo.forEach((v) => v.fill(0));
      pfad.setAttribute('d', metaballPfad(form));
      return;
    }
    if (!lauf) {
      zuletzt = performance.now();
      lauf = requestAnimationFrame(bild);
    }
  };
}
