// Zäher Tintenfluss über einem riesigen Wort (Einstieg der Startseite, Versuch auf feature).
// Oben sammeln sich schwere Tropfen und lösen sich nur langsam. Je länger der Faden, desto
// dünner wird er und desto schneller fällt der Tropfen. Reisst er, schnellt der Rest hoch.
// Masse: 100 = Höhe der Fläche. Zeit in Sekunden.
//
// Gezeichnet wird auf der Grafikkarte (WebGL 2), darum volle Bildrate und glatte Kanten.
// Geht das nicht, zeichnet der Prozessor dieselbe Tinte mit weniger Bildern.
import { umriss, type Tropfen } from './metaball';

/** Wie zäh: so stark nimmt das Tempo pro Sekunde zu. Kleiner = langsamer. */
const ZUG = 0.33;
/** So oft tropft jeder Faden (Sekunden): zuerst sammeln, dann fallen. */
const RUNDE = 23;
/** Grösse der Tropfen: kleinster Radius und was beim grössten dazukommt. */
const KLEIN = 4, DAZU = 6;
/** Ein Faden je so viel Breite. Kleiner = mehr Tinte. */
const ABSTAND = 14;
/** Wie stark alles ineinanderläuft. */
const FLUESSIG = 2;
/** Höchstens so viele Bildpunkte zeichnen, sonst ruckeln grosse Bildschirme. */
const PUNKTE = 3_000_000;
/** Unterkante der Masse oben. */
const LACHE = 2.5;

const RAND = 14;
const JE_FADEN = 5;
const MAX_FAEDEN = 36;
const WEG = -40; // Radius für «nicht da»
/** Ein senkrechtes Stück Tinte: x, oben, unten, Radius. */
type Stueck = [number, number, number, number];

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
const faedenFuer = (breite: number): number =>
  Math.min(MAX_FAEDEN, Math.max(4, Math.round(breite / ABSTAND)));

/** Alle Stücke, je Faden JE_FADEN hintereinander: Buckel, Faden, Hals, Rest, Tropfen. */
function tinte(zeit: number, breite: number, anzahl: number): Stueck[] {
  const liste: Stueck[] = [];
  for (let i = 0; i < anzahl; i++) {
    const zug = ZUG * (0.85 + 0.3 * wurf(i + 1));
    // Was nach dem Fall übrig bleibt, bis der Tropfen mitsamt seiner Grösse draussen ist.
    const sammeln = Math.max(2, RUNDE - Math.log(120 / 0.6) / zug);
    // Gleiche Runde für alle und der goldene Schnitt als Versatz: so ist nie lange Pause
    // und nie fallen alle zusammen.
    const gesamt = zeit / RUNDE + i * 0.618;
    const runde = Math.floor(gesamt);
    const s = (gesamt - runde) * RUNDE;

    const platz = breite / anzahl;
    const mitte = (i + 0.5) * platz;
    // Jede Runde tropft es ein wenig versetzt und mit anderem Gewicht.
    const ort = (r: number) => mitte + (wurf(i * 7.3 + r * 3.1) - 0.5) * 0.5 * platz;
    const x = ort(runde);
    const gross = KLEIN + DAZU * wurf(i * 5.7 + runde * 1.9) ** 1.4;

    // Der Tropfen: wächst, hängt, sackt ab und wird immer schneller.
    const weg = 0.6 * Math.exp(zug * (s - sammeln));
    const y = -1.5 + weg;
    // Der Faden zieht sich aus dem Tropfen: er wird dünner, der Tropfen etwas kleiner.
    const duenn = (w: number, g: number) => Math.max(0.26, 0.66 * g * (9 / (9 + w)) ** 1.2);
    const faden = duenn(weg, gross);
    const wuchs = weich(0, sammeln + 1.5, s);
    const radius = (1 + (gross - 1) * wuchs) * (1 - 0.28 * weich(6, 90, weg));

    // Die Masse oben gibt beim Lösen her, was unten fällt, und sammelt sich danach wieder.
    const buckel = Math.min(1 - weich(2, 45, weg), weich(0, sammeln, s));
    const atmen = Math.sin(zeit * 0.13 + 6.3 * wurf(i + 81));
    liste.push([mitte, -8, -1.6 + 2.6 * buckel + 0.7 * atmen, 3.4 + 1.2 * wurf(i + 61)]);
    // Solange der Tropfen noch in der Masse steckt, trägt der Faden nichts bei.
    const dabei = Math.min(faden, 0.7 * radius) * weich(4, 7, s);
    const hals: Stueck = [x, y - Math.min(weg, 1.7 * radius), y, radius * 0.56 * weich(0.5, 6, weg)];

    if (s < 4) {
      // Der Faden der letzten Runde ist gerissen: oben schnellt er zurück, unten fällt er.
      const alt = ort(runde - 1);
      const dicke = duenn(120, KLEIN);
      const riss = 35 + 30 * wurf(i * 2.9 + runde);
      const unten = riss + 9 * (Math.exp(2.2 * s) - 1);
      liste.push(
        [alt, -6, -6 + (riss + 6) * Math.exp(-1.5 * s), dicke * (1 - weich(3, 4, s))],
        hals,
        [alt, Math.min(unten, 130), 130, unten < 125 ? dicke : WEG],
      );
    } else {
      liste.push([x, -6, y, dabei], hals, [x, y, y, WEG]);
    }
    liste.push([x, y - 0.25 * radius, y, radius]);
  }
  return liste;
}

const ECKEN = `#version 300 es
in vec2 ecke;
void main() { gl_Position = vec4(ecke, 0.0, 1.0); }`;

// Für jeden Bildpunkt: wie weit ist die nächste Tinte weg? Es zählen nur die Fäden in der
// Nähe. Wo Tinte über der Schrift liegt, kehrt sich die Farbe um.
const FARBE = `#version 300 es
precision highp float;
uniform sampler2D schrift;
uniform vec2 masse;      // Fläche in Bildpunkten
uniform float anzahl;    // Fäden
uniform vec4 stuecke[${MAX_FAEDEN * JE_FADEN}];
uniform vec3 hell;
uniform vec3 dunkel;
out vec4 farbe;
void main() {
  vec2 uv = gl_FragCoord.xy / masse;
  float mass = 100.0 / masse.y;
  vec2 p = vec2(gl_FragCoord.x * mass, 100.0 - gl_FragCoord.y * mass);
  float summe = exp((${LACHE.toFixed(2)} - p.y) / ${FLUESSIG.toFixed(2)});
  int fach = int(floor(uv.x * anzahl));
  for (int f = max(0, fach - 2); f <= min(int(anzahl) - 1, fach + 2); f++) {
    for (int j = f * ${JE_FADEN}; j < (f + 1) * ${JE_FADEN}; j++) {
      vec4 s = stuecke[j];
      vec2 d = vec2(p.x - s.x, p.y - clamp(p.y, s.y, s.z));
      summe += exp((s.w - length(d)) / ${FLUESSIG.toFixed(2)});
    }
  }
  float abstand = -${FLUESSIG.toFixed(2)} * log(max(summe, 1e-30));
  float nass = clamp(0.5 - abstand / max(fwidth(abstand), 1e-4), 0.0, 1.0);
  float wort = texture(schrift, uv).a;
  float licht = nass * (1.0 - wort) + wort * (1.0 - nass);
  float schatten = nass * wort;
  farbe = vec4(hell * licht + dunkel * schatten, licht + schatten);
}`;

interface Zeichner {
  /** Neue Grösse oder Schrift. */
  richte(breite: number, hoehe: number, dichte: number, schrift: (stift: CanvasRenderingContext2D, farbe: string) => void): void;
  male(zeit: number): void;
  /** Mindestabstand zwischen zwei Bildern in Millisekunden. */
  takt: number;
}

const rgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.trim().slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

function mitGrafikkarte(flaeche: HTMLCanvasElement, hell: string, dunkel: string): Zeichner | null {
  // Ohne echte Grafikkarte wäre das langsamer als der Rückfall, dann lieber gar nicht.
  const gl = flaeche.getContext('webgl2', { antialias: false, depth: false, failIfMajorPerformanceCaveat: true });
  if (!gl) return null;
  const programm = gl.createProgram();
  for (const [art, text] of [[gl.VERTEX_SHADER, ECKEN], [gl.FRAGMENT_SHADER, FARBE]] as const) {
    const teil = gl.createShader(art);
    if (!teil) return null;
    gl.shaderSource(teil, text);
    gl.compileShader(teil);
    gl.attachShader(programm, teil);
  }
  gl.linkProgram(programm);
  if (!gl.getProgramParameter(programm, gl.LINK_STATUS)) return null;
  gl.useProgram(programm);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const ecke = gl.getAttribLocation(programm, 'ecke');
  gl.enableVertexAttribArray(ecke);
  gl.vertexAttribPointer(ecke, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [was, wert] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ] as const) gl.texParameteri(gl.TEXTURE_2D, was, wert);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const ort = (name: string) => gl.getUniformLocation(programm, name);
  gl.uniform3fv(ort('hell'), rgb(hell));
  gl.uniform3fv(ort('dunkel'), rgb(dunkel));
  const [wo, masse, zahl] = [ort('stuecke'), ort('masse'), ort('anzahl')];
  const werte = new Float32Array(MAX_FAEDEN * JE_FADEN * 4);
  let breite = 100, anzahl = 3;
  return {
    takt: 0,
    richte(b, h, dichte, schrift) {
      flaeche.width = Math.round(b * dichte);
      flaeche.height = Math.round(h * dichte);
      const blatt = document.createElement('canvas');
      blatt.width = flaeche.width;
      blatt.height = flaeche.height;
      const stift = blatt.getContext('2d');
      if (stift) {
        stift.scale(dichte, dichte);
        schrift(stift, '#fff');
      }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, blatt);
      gl.viewport(0, 0, flaeche.width, flaeche.height);
      breite = (b / h) * 100;
      anzahl = faedenFuer(breite);
      gl.uniform2f(masse, flaeche.width, flaeche.height);
      gl.uniform1f(zahl, anzahl);
    },
    male(zeit) {
      werte.set(tinte(zeit, breite, anzahl).flat());
      gl.uniform4fv(wo, werte);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

function mitProzessor(flaeche: HTMLCanvasElement, hell: string, dunkel: string): Zeichner | null {
  const stift = flaeche.getContext('2d');
  if (!stift) return null;
  let b = 1, h = 1;
  let schreibe = (_: string): void => {};
  return {
    takt: 30,
    richte(breite, hoehe, dichte, schrift) {
      [b, h] = [breite, hoehe];
      flaeche.width = Math.round(b * dichte);
      flaeche.height = Math.round(h * dichte);
      stift.setTransform(dichte, 0, 0, dichte, 0, 0);
      schreibe = (farbe) => schrift(stift, farbe);
    },
    male(zeit) {
      const s = h / 100, weite = b / s;
      const liste: Tropfen[] = [[-40, LACHE - 50, weite + 40, LACHE - 50, 50]];
      // Haarfeine Fäden fielen sonst durch das Raster.
      for (const [x, y1, y2, r] of tinte(zeit, weite, faedenFuer(weite))) liste.push([x, y1, x, y2, r > 0.1 ? Math.max(0.8, r) : r]);
      const nass = new Path2D();
      nass.addPath(
        new Path2D(umriss(
          liste.map(([x1, y1, x2, y2, r]) => [x1 + RAND, y1 + RAND, x2 + RAND, y2 + RAND, r]),
          FLUESSIG, 1.1, weite + 2 * RAND, 100 + 2 * RAND,
        )),
        new DOMMatrix([s, 0, 0, s, -RAND * s, -RAND * s]),
      );
      stift.clearRect(0, 0, b, h);
      schreibe(hell);
      stift.save();
      stift.fillStyle = hell;
      stift.fill(nass, 'evenodd');
      stift.clip(nass, 'evenodd'); // in der Tinte steht die Schrift dunkel
      schreibe(dunkel);
      stift.restore();
    },
  };
}

/**
 * Zeichnet das Wort samt Tinte und bewegt sie, solange `darf()` zutrifft. `hinweis` ist ein
 * kleiner Text auf der Fläche: er wird mitgezeichnet, damit auch er sich in der Tinte umkehrt.
 * Rückgabe: bitte neu prüfen.
 */
export function starteHonig(start: HTMLCanvasElement, zeilen: string[], hinweis: HTMLElement | null, darf: () => boolean): () => void {
  let flaeche = start;
  const stil = getComputedStyle(flaeche);
  const [hell, dunkel, familie] = [stil.getPropertyValue('--tinte'), stil.getPropertyValue('--tinte-gegen'), stil.fontFamily];

  const rueckfall = (): Zeichner | null => {
    // Eine Fläche, die schon für die Grafikkarte galt, lässt sich nicht mehr anders nutzen.
    const neu = flaeche.cloneNode() as HTMLCanvasElement;
    flaeche.replaceWith(neu);
    flaeche = neu;
    return mitProzessor(neu, hell, dunkel);
  };
  let zeichner = mitGrafikkarte(flaeche, hell, dunkel) ?? rueckfall();
  if (!zeichner) return () => {};
  start.addEventListener('webglcontextlost', () => {
    if (flaeche !== start) return;
    wechseln();
  });

  let b = 0, h = 0, guete = 1;
  const wechseln = (): void => {
    zeichner = rueckfall();
    guete = 1;
    b = 0;
    beobachter.observe(flaeche);
    pruefen();
  };
  const richten = (): void => {
    b = flaeche.clientWidth;
    h = flaeche.clientHeight;
    if (!b || !h) return;
    const dichte = guete * Math.min(2, devicePixelRatio || 1, Math.sqrt(PUNKTE / (b * h)));
    zeichner?.richte(b, h, dichte, (stift, farbe) => {
      stift.fillStyle = farbe;
      // Jede Zeile so gross wie möglich: volle Breite, höchstens ihr Anteil an der Höhe.
      const rand = Math.max(16, Math.min(b, h) * 0.05);
      const luft = h * 0.025;
      const platz = (h - 2 * rand - luft * (zeilen.length - 1)) / zeilen.length;
      const masse = zeilen.map((text) => {
        stift.font = `100px ${familie}`;
        const m = stift.measureText(text);
        const [links, rechts, auf, ab] = [m.actualBoundingBoxLeft, m.actualBoundingBoxRight, m.actualBoundingBoxAscent, m.actualBoundingBoxDescent];
        const g = Math.min((b - 2 * rand) / (links + rechts), platz / (auf + ab));
        return { text, g, x: rand + links * g, auf: auf * g, hoch: (auf + ab) * g };
      });
      let y = (h - masse.reduce((s, z) => s + z.hoch, luft * (zeilen.length - 1))) / 2;
      for (const z of masse) {
        stift.font = `${z.g * 100}px ${familie}`;
        stift.fillText(z.text, z.x, y + z.auf);
        y += z.hoch + luft;
      }
      if (hinweis) {
        const s = getComputedStyle(hinweis);
        stift.font = `${s.fontSize} ${s.fontFamily}`;
        stift.textBaseline = 'middle';
        stift.fillText(hinweis.textContent ?? '', hinweis.offsetLeft, hinweis.offsetTop + hinweis.offsetHeight / 2);
        stift.textBaseline = 'alphabetic';
      }
    });
  };

  // Nicht bei null: schon beim Öffnen hängen Fäden in den Buchstaben.
  let zeit = 60;
  let lauf = 0, zuletzt = 0, naechstes = 0;
  // Die erste Sekunde zählt nicht, da lädt noch die Seite.
  let bilder = 0, summe = 0, vorher = 0, anlauf = 1;
  const bild = (jetzt: number): void => {
    lauf = 0;
    if (!darf() || !zeichner) return;
    lauf = requestAnimationFrame(bild);
    if (jetzt < naechstes) return;
    const schritt = zuletzt ? (jetzt - zuletzt) / 1000 : 0;
    // Nach einer Pause geht es dort weiter, wo es stand.
    zeit += Math.min(0.1, schritt);
    zuletzt = jetzt;
    const beginn = performance.now();
    zeichner.male(zeit);
    if (zeichner.takt) {
      // Langsame Geräte bekommen weniger Bilder statt einer ruckelnden Seite.
      naechstes = jetzt + Math.max(zeichner.takt, 4 * (performance.now() - beginn));
    } else if (bilder >= 0 && schritt) {
      // Kommt die Grafikkarte nicht nach, wird gröber gezeichnet. Bringt das nichts, liegt es
      // nicht daran (Stromsparmodus mit 30 Bildern), dann zurück zur vollen Schärfe.
      if ((anlauf -= schritt) > 0) return;
      summe += schritt;
      if (++bilder < 45 && summe < 1.5) return;
      const mittel = summe / bilder;
      bilder = summe = 0;
      if (mittel < 0.022) return;
      // So langsam ist nur ein Gerät ohne Grafikkarte.
      if (mittel > 0.055) return wechseln();
      if (vorher && mittel > vorher * 0.85) {
        guete /= 0.75;
        bilder = -1;
      } else if (guete > 0.6) {
        vorher = mittel;
        guete *= 0.75;
      } else {
        bilder = -1;
        return;
      }
      richten();
      zeichner.male(zeit);
    }
  };
  const pruefen = (): void => {
    if (flaeche.clientWidth !== b || flaeche.clientHeight !== h) {
      richten();
      zeichner?.male(zeit);
    }
    if (lauf || !darf()) return;
    zuletzt = 0;
    lauf = requestAnimationFrame(bild);
  };
  const beobachter = new ResizeObserver(pruefen);
  beobachter.observe(flaeche);
  // Die Schriften kommen vielleicht erst nach dem ersten Bild.
  void Promise.all([familie, hinweis ? getComputedStyle(hinweis).fontFamily : familie].map((f) => document.fonts.load(`100px ${f}`)))
    .then(() => { b = 0; pruefen(); });
  pruefen();
  return pruefen;
}
