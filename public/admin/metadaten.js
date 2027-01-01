// Entfernt beim Hochladen Standort, Seriennummern und Kameraverlauf aus Fotos.
//
// Die Bilddaten bleiben Byte für Byte gleich: Es werden nur Textfelder geleert, die
// Kamera oder Bearbeitungsprogramm neben das Bild geschrieben haben. Behalten werden
// Ausrichtung, Farbraum, Urheber und die vier Werte, die die Seite unter dem Foto
// zeigt (Blende, Zeit, ISO, Brennweite, siehe src/lib/exif.ts).
//
// Warum: Das Repo und die Website sind öffentlich. iPhone-Fotos tragen den genauen
// Aufnahmeort in sich. Siehe CLAUDE.md, Abschnitt 8.

// Vorlage: [Tag in IFD0] und [Tag in der Exif-Sub-IFD], die erhalten bleiben.
const IFD0_BEHALTEN = new Set([0x0112, 0x013b, 0x8298]);
const EXIF_BEHALTEN = new Set([0x829a, 0x829d, 0x8827, 0x920a, 0xa001]);
const EXIF_ZEIGER = 0x8769;
const TYP_GROESSE = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8];

const text = (b, von, bis) => String.fromCharCode(...b.subarray(von, bis));
const beginntMit = (b, pos, s) => text(b, pos, pos + s.length) === s;

// Liest eine IFD und gibt die gewünschten Einträge samt Rohwerten zurück.
const liesIfd = (b, sicht, le, start, behalten) => {
  const liste = [];
  let zeiger = 0;
  if (start + 2 > b.length) return { liste, zeiger };
  const anzahl = sicht.getUint16(start, le);
  for (let i = 0; i < anzahl; i++) {
    const p = start + 2 + i * 12;
    if (p + 12 > b.length) break;
    const tag = sicht.getUint16(p, le);
    if (tag === EXIF_ZEIGER) zeiger = sicht.getUint32(p + 8, le);
    if (!behalten.has(tag)) continue;
    const typ = sicht.getUint16(p + 2, le);
    const n = sicht.getUint32(p + 4, le);
    const groesse = (TYP_GROESSE[typ] ?? 0) * n;
    const pos = groesse > 4 ? sicht.getUint32(p + 8, le) : p + 8;
    if (!groesse || pos + groesse > b.length) continue;
    liste.push({ tag, typ, n, wert: b.slice(pos, pos + groesse) });
  }
  return { liste, zeiger };
};

// Baut einen neuen, knappen TIFF-Block. Passt er nicht in den Platz: nur Nullen.
const leereExif = (tiff) => {
  const sicht = new DataView(tiff.buffer, tiff.byteOffset, tiff.byteLength);
  const le = text(tiff, 0, 2) === 'II';
  const neu = new Uint8Array(tiff.length);
  if (tiff.length < 14 || (!le && text(tiff, 0, 2) !== 'MM')) return neu;

  const a = liesIfd(tiff, sicht, le, sicht.getUint32(4, le), IFD0_BEHALTEN);
  const e = a.zeiger ? liesIfd(tiff, sicht, le, a.zeiger, EXIF_BEHALTEN) : { liste: [] };
  const ifd0 = [...a.liste, { tag: EXIF_ZEIGER, typ: 4, n: 1, wert: null }];
  const exifStart = 8 + 2 + ifd0.length * 12 + 4;
  let frei = exifStart + 2 + e.liste.length * 12 + 4;
  const bedarf = [...a.liste, ...e.liste].reduce(
    (s, x) => s + (x.wert.length > 4 ? x.wert.length + (x.wert.length % 2) : 0),
    frei,
  );
  if (bedarf > tiff.length) return neu;

  const z = new DataView(neu.buffer);
  neu.set(tiff.subarray(0, 4));
  z.setUint32(4, 8, le);
  const schreibe = (start, liste) => {
    z.setUint16(start, liste.length, le);
    liste.sort((x, y) => x.tag - y.tag).forEach((x, i) => {
      const p = start + 2 + i * 12;
      z.setUint16(p, x.tag, le);
      z.setUint16(p + 2, x.typ, le);
      z.setUint32(p + 4, x.n, le);
      if (x.wert === null) z.setUint32(p + 8, exifStart, le);
      else if (x.wert.length <= 4) neu.set(x.wert, p + 8);
      else {
        z.setUint32(p + 8, frei, le);
        neu.set(x.wert, frei);
        frei += x.wert.length + (x.wert.length % 2);
      }
    });
  };
  schreibe(8, ifd0);
  schreibe(exifStart, e.liste);
  return neu;
};

// XMP darf nur bleiben, wenn es für die HDR-Darstellung nötig und sonst harmlos ist.
const xmpBehalten = (b, von, bis) => {
  const t = new TextDecoder('latin1').decode(b.subarray(von, bis));
  return /hdrgm|HDRGainMap/.test(t) && !/GPS|SerialNumber|Location|City/i.test(t);
};

const jpeg = (b) => {
  // 1. Kopfbereich: alle Zusatzfelder, die kein Farbprofil oder Decoder braucht.
  let p = 2;
  while (p + 4 <= b.length && b[p] === 0xff && b[p + 1] !== 0xda) {
    const m = b[p + 1];
    const ende = p + 2 + ((b[p + 2] << 8) | b[p + 3]);
    if (ende > b.length || ende < p + 4) throw new Error('JPEG beschädigt');
    const istExif = m === 0xe1 && beginntMit(b, p + 4, 'Exif\0\0');
    const istXmp = m === 0xe1 && beginntMit(b, p + 4, 'http://ns.adobe.com/');
    const weg = m === 0xfe || (m >= 0xe3 && m <= 0xed) || m === 0xef || m === 0xe1;
    if (!istExif && weg && !(istXmp && xmpBehalten(b, p + 4, ende))) b.fill(0, p + 4, ende);
    p = ende;
  }
  // 2. Exif überall, auch in angehängten Zweitbildern (HDR, Vorschau).
  for (let i = 2; i + 12 < b.length; i++) {
    i = b.indexOf(0xff, i);
    if (i < 0) break;
    if (b[i + 1] !== 0xe1 || !beginntMit(b, i + 4, 'Exif\0\0')) continue;
    const ende = Math.min(i + 2 + ((b[i + 2] << 8) | b[i + 3]), b.length);
    b.set(leereExif(b.slice(i + 10, ende)), i + 10);
  }
  return b;
};

const png = (b) => {
  const sicht = new DataView(b.buffer);
  const teile = [b.subarray(0, 8)];
  let p = 8;
  while (p + 12 <= b.length) {
    const ende = p + 12 + sicht.getUint32(p);
    if (ende > b.length) throw new Error('PNG beschädigt');
    if (!['eXIf', 'tEXt', 'iTXt', 'zTXt', 'tIME'].includes(text(b, p + 4, p + 8))) {
      teile.push(b.subarray(p, ende));
    }
    p = ende;
  }
  const neu = new Uint8Array(teile.reduce((s, t) => s + t.length, 0));
  let pos = 0;
  for (const t of teile) {
    neu.set(t, pos);
    pos += t.length;
  }
  return neu;
};

const webp = (b) => {
  const sicht = new DataView(b.buffer);
  let p = 12;
  while (p + 8 <= b.length) {
    const art = text(b, p, p + 4);
    const ende = p + 8 + sicht.getUint32(p + 4, true);
    if (ende > b.length) throw new Error('WebP beschädigt');
    if (art === 'XMP ') b.fill(0, p + 8, ende);
    if (art === 'EXIF') {
      const start = p + 8 + (beginntMit(b, p + 8, 'Exif\0\0') ? 6 : 0);
      b.set(leereExif(b.slice(start, ende)), start);
    }
    p = ende + (ende % 2);
  }
  return b;
};

/**
 * Prüft am Inhalt (nicht am Namen), ob es ein Bild ist, und leert die Zusatzdaten.
 * Wirft bei allem anderen einen Fehler.
 * @param {Uint8Array} eingabe
 * @returns {Uint8Array}
 */
export const ohneStandort = (eingabe) => {
  const b = new Uint8Array(eingabe); // Kopie, das Original bleibt unberührt
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return jpeg(b);
  if (beginntMit(b, 0, '\x89PNG\r\n\x1a\n')) return png(b);
  if (beginntMit(b, 0, 'RIFF') && beginntMit(b, 8, 'WEBP')) return webp(b);
  throw new Error('kein gültiges JPG, PNG oder WebP');
};
