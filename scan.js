// Lettura documenti, tutta sul telefono
const Scan = (() => {
let worker;
async function ocr(img, progress) {
  if (!worker) {
    const base = new URL('vendor/ocr/', location.href).href;
    const simd = WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,253,98,11]));
    worker = await Tesseract.createWorker('ita', 1, { workerPath: base + 'worker.min.js', langPath: base.slice(0, -1),
      corePath: base + (simd ? 'tesseract-core-simd-lstm.wasm.js' : 'tesseract-core-lstm.wasm.js'),
      logger: m => progress && m.status === 'recognizing text' && progress(m.progress) });
  }
  return (await worker.recognize(img)).data.text;
}
// foto -> canvas ridimensionato in grigio
async function load(file, max = 2000) {
  const url = URL.createObjectURL(file), i = new Image(); i.src = url; await i.decode();
  const s = Math.min(1, max / Math.max(i.width, i.height)), c = document.createElement('canvas');
  c.width = i.width * s; c.height = i.height * s; const x = c.getContext('2d'); x.drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(url); return c;
}
const CF = /[A-Z]{6}[0-9LMNPQRSTUV]{2}[A-EHLMPRST][0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{3}[A-Z]/;
const DATE = /\b(\d{2})[./\- ](\d{2})[./\- ](\d{4}|\d{2})\b/g;
const dates = s => [...s.matchAll(DATE)].map(m => `${m[1]}/${m[2]}/${m[3].length === 2 ? '20' + m[3] : m[3]}`);
const COMP = ['UnipolSai','Unipol','Generali','Allianz','AXA','Zurich','Cattolica','Reale Mutua','Sara Assicurazioni','Vittoria','Groupama','HDI','Helvetia','ConTe','Genertel','Prima Assicurazioni','Verti','Linear','Quixa','Bene Assicurazioni','Italiana Assicurazioni','Great Lakes','Aviva','Nobis'];
const MARCHE = ['ABARTH','ALFA ROMEO','AUDI','BMW','BYD','CHEVROLET','CITROEN','CUPRA','DACIA','DAIHATSU','DR','DS','FIAT','FORD','HONDA','HYUNDAI','IVECO','JAGUAR','JEEP','KIA','LANCIA','LAND ROVER','LEXUS','MAZDA','MERCEDES','MG','MINI','MITSUBISHI','NISSAN','OPEL','PEUGEOT','PIAGGIO','PORSCHE','RENAULT','SEAT','SKODA','SMART','SSANGYONG','SUBARU','SUZUKI','TESLA','TOYOTA','VOLKSWAGEN','VOLVO','YAMAHA','KAWASAKI','DUCATI','APRILIA','KYMCO'];
// marca (D.1) e modello (D.3) dalla carta di circolazione
function veicolo(lines) {
  const code = n => { const re = new RegExp(`(?:^|[^A-Z0-9])\\(?D\\s*[.,·]?\\s*${n}(?!\\d)\\)?[\\s:.|\\-]*(.*)`);
    for (let i = 0; i < lines.length; i++) { const m = lines[i].match(re); if (!m) continue;
      let v = m[1] || (/^\W*\(?[A-Z]\s*[.,]\s*\d/.test(lines[i + 1] || '') ? '' : lines[i + 1] || '');
      v = v.split(/\s\(?[A-Z]\s*[.,]\s*\d|\s{3,}/)[0].replace(/^[^A-Z0-9]+|[^A-Z0-9)]+$/g, '').slice(0, 40); if (v.length > 1) return v; } };
  let marca = code(1); const modello = code(3);
  if (!marca) for (const l of lines) { const b = MARCHE.find(b => new RegExp(`(?:^|[^A-Z])${b}(?![A-Z])`).test(l)); if (b) { marca = b; break; } }
  return [marca, modello && !marca?.includes(modello) ? modello : ''].filter(Boolean).join(' ') || undefined;
}
// restituisce chiavi senza prefisso del veicolo
function parse(type, text) {
  const r = {}, U = text.toUpperCase(), lines = U.split('\n').map(l => l.trim()).filter(Boolean);
  const cf = U.replace(/[ \t]/g, '').match(CF)?.[0];
  const after = re => { for (const l of lines) { const m = l.match(re); if (m && m[1]) return m[1].replace(/^[\s.:|_-]+|[\s.:|_-]+$/g, ''); } };
  if (type === 'patente') {
    r.c_cognome = after(/^1[.,]\s*(.+)/); r.c_nome = after(/^2[.,]\s*(.+)/);
    const born = after(/^3[.,]\s*(.+)/); if (born) r.c_nascita = dates(born)[0];
    r.patente_scad = dates(after(/4B[.,]?\s*(.+)/) || '')[0];
    r.patente = after(/(?:^|\s)5[.,]\s*([A-Z0-9]{8,11})/);
    if (r.patente?.length === 10) r.patente = r.patente.slice(0, 2).replace(/0/g, 'O') + r.patente.slice(2, 9).replace(/O/g, '0') + r.patente.slice(9);
    r.categoria = after(/^9[.,]\s*([ABCDE1M/, ]+)/); r.c_cf = cf;
  } else if (type === 'cie') {
    const m = lines.map(l => l.replace(/\s/g, '').replace(/[«‹]/g, '<'));
    const i = m.findIndex(l => /^\d{6}\d[MF<]\d{6}/.test(l));
    if (i >= 0) { const l = m[i], y = +l.slice(0, 2), yy = y > new Date().getFullYear() % 100 ? 1900 + y : 2000 + y;
      r.c_nascita = `${l.slice(4, 6)}/${l.slice(2, 4)}/${yy}`;
      const n = (m[i + 1] || '').split('<<'); if (n.length > 1) { r.c_cognome = n[0].replace(/</g, ' ').trim(); r.c_nome = n[1].replace(/</g, ' ').trim(); } }
    r.c_cf = cf;
    const a = lines.findIndex(l => /RESIDENZA|RESIDENCE/.test(l));
    if (a >= 0 && lines[a + 1] && !/<|CODICE|FISCAL/.test(lines[a + 1])) r.c_indirizzo = lines[a + 1];
  } else if (type === 'libretto') {
    r.targa = U.match(/\b[A-HJ-NPR-TV-Z]{2} ?\d{3} ?[A-HJ-NPR-TV-Z]{2}\b/)?.[0].replace(/ /g, '');
    r.marca = veicolo(lines); r.statoimm = 'ITALIA';
  } else if (type === 'assicurazione') {
    r.compagnia = COMP.find(c => U.includes(c.toUpperCase()));
    r.polizza = after(/POLIZZA\s*(?:N[.°RO]*)?\s*[:.]?\s*([A-Z0-9/\-]*\d[A-Z0-9/\-]{3,})/);
    const d = dates(U).sort((a, b) => a.split('/').reverse().join('').localeCompare(b.split('/').reverse().join('')));
    if (d.length > 1) { r.valido_dal = d[0]; r.valido_al = d[d.length - 1]; }
    r.targa = U.match(/\b[A-Z]{2} ?\d{3} ?[A-Z]{2}\b/)?.[0].replace(/ /g, '');
  } else { r.c_cf = cf; }
  for (const k in r) if (!r[k]) delete r[k];
  return r;
}
async function read(type, file, progress) {
  const c = await load(file);
  if (type === 'tessera') {
    try { const rd = new ZXing.BrowserMultiFormatReader(new Map([[ZXing.DecodeHintType.TRY_HARDER, true]]));
      const res = await rd.decodeFromImageUrl(c.toDataURL('image/jpeg', .92)); const v = res.getText().toUpperCase();
      if (CF.test(v)) return { values: { c_cf: v.match(CF)[0] }, text: v }; } catch (e) { /* prova OCR */ }
  }
  const text = await ocr(c, progress); return { values: parse(type, text), text };
}
async function qr(file) {
  for (const max of [1600, 1000, 600]) { const c = await load(file, max), d = c.getContext('2d').getImageData(0, 0, c.width, c.height);
    const r = jsQR(d.data, c.width, c.height); if (r) return r.binaryData.length ? new TextDecoder().decode(new Uint8Array(r.binaryData)) : r.data; }
}
return { read, qr, parse, load };
})();
