// Erzeugt das Korn für den Beton-Grund (Versuch auf feature). Von Hand starten:
//   node scripts/korn-beton.mjs
// Läuft NICHT beim Bauen, die fertigen Dateien liegen in public/.
//
//   korn-beton.png    nahtlose Kachel, ANTEIL der Pixel schwarz, Rest durchsichtig
//   korn-sprueh.png   Sprühnebel für eine Ecke, unten links am dichtesten
//
// Jeder Punkt ist genau ein Pixel, ganz schwarz oder ganz durchsichtig. Weil jeder
// Pixel unabhängig gewürfelt wird, ist die Kachel von selbst nahtlos. Der feste
// Startwert sorgt dafür, dass bei gleichen Zahlen immer dasselbe Bild entsteht.
import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';

const ANTEIL = 0.07; // Dichte der Kachel: 0.07 = 7 % der Fläche
const SPRUEH_DICHTE = 0.3; // Zusatzdichte ganz in der Ecke
const KACHEL = 512;
const SPRUEH = 640;
const TINTE = [0x0b, 0x0a, 0x0a]; // wie --tinte in tokens.css

let s = 20270101;
const zufall = () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const block = (art, daten) => {
  const inhalt = Buffer.concat([Buffer.from(art), daten]);
  const laenge = Buffer.alloc(4);
  laenge.writeUInt32BE(daten.length);
  const summe = Buffer.alloc(4);
  summe.writeUInt32BE(crc32(inhalt));
  return Buffer.concat([laenge, inhalt, summe]);
};

// PNG mit 1 Bit pro Pixel: Farbe 0 durchsichtig, Farbe 1 Tinte.
const schreibe = (datei, n, dichte) => {
  const zeile = 1 + n / 8;
  const roh = Buffer.alloc(zeile * n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++)
      if (zufall() < dichte(x, y)) roh[y * zeile + 1 + (x >> 3)] |= 0x80 >> (x & 7);
  const kopf = Buffer.alloc(13);
  kopf.writeUInt32BE(n, 0);
  kopf.writeUInt32BE(n, 4);
  kopf.set([1, 3, 0, 0, 0], 8);
  writeFileSync(
    new URL(`../public/${datei}`, import.meta.url),
    Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      block('IHDR', kopf),
      block('PLTE', Buffer.from([0, 0, 0, ...TINTE])),
      block('tRNS', Buffer.from([0, 255])),
      block('IDAT', deflateSync(roh, { level: 9 })),
      block('IEND', Buffer.alloc(0)),
    ]),
  );
};

schreibe('korn-beton.png', KACHEL, () => ANTEIL);
schreibe('korn-sprueh.png', SPRUEH, (x, y) => {
  const abstand = Math.hypot(x, SPRUEH - 1 - y) / SPRUEH;
  return SPRUEH_DICHTE * Math.max(0, 1 - abstand) ** 3;
});
