// Versione, sfondo, condivisione, backup JSON
const APP_VERSION = '1.24.0'; // aggiornare insieme a V in sw.js
// foto dei documenti: in IndexedDB, restano solo sul telefono
let docs = [];
const idb = (mode, fn) => new Promise((ok, ko) => { const o = indexedDB.open('cid', 1); o.onupgradeneeded = () => o.result.createObjectStore('kv'); o.onerror = () => ko(o.error);
  o.onsuccess = () => { const t = o.result.transaction('kv', mode), r = fn(t.objectStore('kv')); t.oncomplete = () => { o.result.close(); ok(r.result); }; t.onabort = () => { o.result.close(); ko(t.error); }; }; });
// stesso documento e stesso lato (fronte+retro sostituisce anche i singoli, e viceversa)
const sostituito = (old, nuovo) => old.v === nuovo.v && old.type === nuovo.type && (!old.lato || old.lato === nuovo.lato || old.lato === 'completo' || nuovo.lato === 'completo');
// riunisce le vecchie schede, una per pagina, ed elimina i doppioni
function compatta(list) {
  let out = [];
  for (const d of list) { const prev = out[out.length - 1];
    if (d.pagina > 1 && prev && prev.v === d.v && prev.type === d.type && prev.lato === d.lato) { prev.altre = [...(prev.altre || []), d.img]; prev.testi = [...(prev.testi || [prev.testo || '']), d.testo || '']; prev.values = { ...d.values, ...prev.values }; continue; }
    out = [...out.filter(o => !sostituito(o, d)), { ...d, pagina: 0 }];
  }
  return out;
}
const loadDocs = async () => { try { const saved = (await idb('readonly', s => s.get('docs'))) || []; docs = compatta([...saved, ...docs.filter(d => !saved.some(x => x.id === d.id))]); if (docs.length !== saved.length) await saveDocs(); } catch (e) { console.warn(e); } };
const saveDocs = async () => { try { await idb('readwrite', s => s.put(docs, 'docs')); } catch { alert('Foto non salvata in memoria: sparirà chiudendo l’app'); } };
const SFONDI = { Standard: '', Blu: 'linear-gradient(160deg,#0d47a1,#64b5f6)', Verde: 'linear-gradient(160deg,#1b5e20,#81c784)', Tramonto: 'linear-gradient(160deg,#6a1b9a,#ff8a65)', Grafite: 'linear-gradient(160deg,#111,#555)' };
function applySfondo() { document.documentElement.dataset.tema = store.get('cid-tema') || 'auto'; const v = store.get('cid-sfondo') || ''; document.querySelector('#bg').style.backgroundImage = v.startsWith('data:image/') ? `url("${v}")` : (SFONDI[v] || ''); }
function sfondoCard() {
  const pickBg = v => { store.set('cid-sfondo', v); applySfondo(); };
  const tema = store.get('cid-tema') || 'auto';
  return card('🖼️ Aspetto', el('label', {}, 'Tema di schede, barre e campi'), el('div', { class: 'row' }, ...[['auto','Automatico'],['chiaro','☀️ Chiaro'],['scuro','🌙 Scuro']].map(([k, l]) => el('button', { class: k === tema ? 'on' : '', onclick: () => { store.set('cid-tema', k); applySfondo(); render(); } }, l))), el('label', {}, 'Sfondo'), el('div', { class: 'row' }, ...Object.entries(SFONDI).map(([n, g]) => el('button', { class: 'sw', style: g ? 'background:' + g : 'color:var(--fg);text-shadow:none', onclick: () => pickBg(g ? n : '') }, n))),
    el('div', { class: 'row' }, fileBtn('📷 Scegli una tua foto', async f => { try { const url = URL.createObjectURL(f), i = new Image(); i.src = url; await i.decode(); const s = Math.min(1, 1200 / Math.max(i.width, i.height)), c = el('canvas', { width: Math.round(i.width * s), height: Math.round(i.height * s) });
      c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(url); pickBg(c.toDataURL('image/jpeg', .75)); } catch { alert('Immagine non leggibile'); } })));
}
// righe di testo di una pagina PDF; due spazi separano le colonne
function testoPdf(items) {
  const rows = [];
  for (const t of items.filter(t => t.str.trim()).sort((a, b) => b.transform[5] - a.transform[5])) {
    const row = rows.find(r => Math.abs(r.y - t.transform[5]) < 3); row ? row.items.push(t) : rows.push({ y: t.transform[5], items: [t] });
  }
  return rows.map(r => { let end; return r.items.sort((a, b) => a.transform[4] - b.transform[4]).map(t => { const x = t.transform[4], sep = end === undefined ? '' : x - end > 8 ? '  ' : x - end > 1 ? ' ' : ''; end = x + t.width; return sep + t.str; }).join(''); }).join('\n');
}
// immagini così come sono; i PDF diventano una immagine per pagina
async function toImages(file, max = 4) {
  if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) return [file];
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdfjs.worker.min.js';
  const task = pdfjsLib.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false });
  try {
    const pdf = await task.promise, out = [];
    if (max === 4 && pdf.numPages > 4) alert('Il PDF ha più di 4 pagine: carico le prime 4.');
    for (let n = 1; n <= Math.min(max, pdf.numPages); n++) {
      const page = await pdf.getPage(n), base = page.getViewport({ scale: 1 }), viewport = page.getViewport({ scale: 2600 / Math.max(base.width, base.height) });
      const c = el('canvas', { width: Math.round(viewport.width), height: Math.round(viewport.height) });
      await page.render({ canvasContext: c.getContext('2d'), viewport }).promise;
      const blob = await new Promise(r => c.toBlob(r, 'image/png'));
      blob.testo = testoPdf((await page.getTextContent()).items);
      out.push(blob);
    }
    return out;
  } finally { await task.destroy(); }
}
function deleteCard() {
  return card('🗑️ Cancella', el('small', {}, 'Operazioni definitive: se serve, crea prima un backup.'), el('div', { class: 'row' },
    el('button', { onclick: () => { if (!confirm('Cancellare TUTTI I DATI (incidente, profilo, grafico, firme)? Gli allegati restano.')) return;
      S = blank(); save(); try { localStorage.removeItem('cid-profilo'); } catch {} render(); alert('Dati cancellati'); } }, 'Cancella tutti i dati'),
    el('button', { onclick: async () => { if (!confirm('Cancellare TUTTI GLI ALLEGATI (A e B)? I dati nei campi restano.')) return;
      docs = []; for (const k in scanStatus) delete scanStatus[k]; await saveDocs(); render(); alert('Allegati cancellati'); } }, 'Cancella tutti gli allegati')));
}
// pulsanti di condivisione e scarico per un file già pronto
function fileActions(f) {
  const url = URL.createObjectURL(f), row = el('div', { class: 'row' });
  if (navigator.canShare?.({ files: [f] })) row.append(el('button', { class: 'pri', onclick: () => navigator.share({ files: [f], title: f.name }).catch(e => { if (e.name !== 'AbortError') alert('Condivisione non riuscita: usa Scarica'); }) }, '📤 Condividi (WhatsApp, e-mail, altro)'));
  else row.append(el('small', {}, 'Condivisione diretta non disponibile: scarica il file e allegalo.'));
  row.append(el('a', { class: 'btn', href: url, download: f.name }, '⬇️ Scarica'));
  return row;
}
const isObj = o => o && typeof o === 'object' && !Array.isArray(o);
// accetta solo dati con la forma attesa
function parseBackup(text) {
  const j = JSON.parse(text); if (j?.app !== 'cid' || !isObj(j.incidente?.d)) throw new Error('non è un backup CID');
  const strings = (o, ok = () => true) => Object.fromEntries(Object.entries(isObj(o) ? o : {}).filter(([, v]) => (typeof v === 'string' && ok(v)) || v === true));
  const s = blank(), i = j.incidente, num = Number.isFinite, pt = p => Array.isArray(p) && num(p[0]) && num(p[1]);
  s.d = strings(i.d); s.img = strings(i.img, v => v.startsWith?.('data:image/png;base64,'));
  for (const v of ['A', 'B']) { const p = i.impact?.[v]; if (Array.isArray(p) && (p.length === 4 || p.length === 5) && p.every(num)) s.impact[v] = p; const c = i.sketch?.cars?.[v]; if (c && num(c.x) && num(c.y) && num(c.a)) s.sketch.cars[v] = { x: c.x, y: c.y, a: c.a, m: MEZZI.includes(c.m) ? c.m : 'auto' }; }
  const k = i.sketch || {}; if (typeof k.road === 'string') s.sketch.road = k.road;
  if (Array.isArray(k.lines)) s.sketch.lines = k.lines.filter(l => Array.isArray(l) && l.every(pt));
  if (Array.isArray(k.texts)) s.sketch.texts = k.texts.filter(t => typeof t?.t === 'string' && num(t.x) && num(t.y));
  if (Array.isArray(k.arrows)) s.sketch.arrows = k.arrows.filter(l => Array.isArray(l) && l.length === 2 && l.every(pt));
  if (Array.isArray(k.items)) s.sketch.items = k.items.filter(o => Object.hasOwn(OGGETTI, o?.k) && num(o.x) && num(o.y)).map(o => ({ k: o.k, x: o.x, y: o.y, a: num(o.a) ? o.a : 0 }));
  s.sketch.used = !!k.used;
  const documenti = compatta((Array.isArray(j.documenti) ? j.documenti : []).filter(d => ['A', 'B'].includes(d?.v) && typeof d.img === 'string' && d.img.startsWith('data:image/jpeg;base64,'))
    .map((d, n) => ({ id: Number(d.id) || n, v: d.v, type: String(d.type), lato: ['fronte', 'retro', 'completo'].includes(d.lato) ? d.lato : '', pagina: Number(d.pagina) || 0, img: d.img, values: strings(d.values), text: String(d.text || ''), testo: String(d.testo || ''), altre: (Array.isArray(d.altre) ? d.altre : []).filter(x => typeof x === 'string' && x.startsWith('data:image/jpeg;base64,')), testi: (Array.isArray(d.testi) ? d.testi : []).map(String) })));
  return { documenti, incidente: s, profilo: isObj(j.profilo) ? strings(j.profilo) : null, sfondo: typeof j.sfondo === 'string' ? j.sfondo : '', tema: ['chiaro', 'scuro'].includes(j.tema) ? j.tema : 'auto' };
}
// salva o carica i soli dati di un veicolo (contraente, veicolo, assicurazione, conducente)
const chiaviVeicolo = () => [...ALL.map(a => a[0]), 'kasko_si', 'kasko_no'];
function vehicleFile(v) {
  const out = el('div'), input = el('input', { type: 'file', accept: '.json,application/json', hidden: '' });
  input.onchange = async () => { const f = input.files[0]; input.value = ''; if (!f) return;
    try { const j = JSON.parse(await f.text()); if (j?.app !== 'cid' || j.tipo !== 'veicolo' || !isObj(j.dati)) throw new Error('non è un file di dati veicolo');
      if (!confirm(`Sostituire tutti i dati del veicolo ${v} con quelli del file?`)) return;
      for (const k of chiaviVeicolo()) { delete S.d[v + '_' + k]; const x = j.dati[k]; if ((typeof x === 'string' && x) || x === true) S.d[v + '_' + k] = x; }
      changed(); render(); alert('Dati del veicolo ' + v + ' caricati');
    } catch (e) { alert('Caricamento non riuscito: ' + e.message); } };
  return card('🚗 File dati veicolo ' + v, el('small', {}, 'Solo i dati, senza allegati. Un file salvato può essere caricato in A o in B.'), el('div', { class: 'row' },
    el('button', { onclick: () => {
      const dati = Object.fromEntries(chiaviVeicolo().map(k => [k, S.d[v + '_' + k]]).filter(x => x[1]));
      if (!Object.keys(dati).length) return alert('Nessun dato da salvare');
      const nome = (dati.targa || dati.cognome || v).replace(/[^A-Za-z0-9]/g, '');
      out.replaceChildren(fileActions(new File([JSON.stringify({ app: 'cid', tipo: 'veicolo', versione: APP_VERSION, dati })], `CID_veicolo_${v}_${nome}.json`, { type: 'application/json' })));
    } }, '💾 Salva dati ' + v), el('label', { class: 'btn' }, '📂 Carica in ' + v, input)), out);
}
// scambia tutto ciò che è di A con ciò che è di B
function swapCard() {
  return card('🔄 Inverti A e B', el('small', {}, 'Scambia dati, circostanze, urto, veicoli nel grafico e allegati.'), el('div', { class: 'row' }, el('button', { onclick: async () => {
    if (['firmaA', 'firmaB', 'firmaD'].some(f => S.img[f])) return alert('Ci sono firme: premi prima “Sblocca e annulla firme” in alto.');
    if (busy) return alert('Attendi la fine della lettura del documento');
    if (!confirm('Invertire il veicolo A con il veicolo B?')) return;
    const altro = v => v === 'A' ? 'B' : 'A', scambia = (o, a, b) => { const x = o[a], y = o[b]; delete o[a]; delete o[b]; if (y !== undefined) o[a] = y; if (x !== undefined) o[b] = x; };
    S.d = Object.fromEntries(Object.entries(S.d).map(([k, v]) => [k.replace(/^(x?)([AB])_/, (m, x, l) => x + altro(l) + '_'), v]));
    scambia(S.impact, 'A', 'B'); scambia(S.img, 'impactA', 'impactB'); scambia(S.sketch.cars, 'A', 'B');
    if (S.sketch.used) { const c = el('canvas'); S.img.grafico = ridisegnaGrafico(c); }
    docs.forEach(d => d.v = altro(d.v)); for (const k in scanStatus) delete scanStatus[k];
    changed(); await saveDocs(); render(); alert('Veicoli A e B invertiti');
  } }, 'Inverti A ⇄ B')));
}
const APP_URL = 'https://sergio-sfs.github.io/cid/';
function shareAppCard() {
  const box = el('div', { id: 'qr' }), q = qrcode(0, 'M'); q.addData(APP_URL); q.make(); box.innerHTML = q.createSvgTag({ cellSize: 4, margin: 16, scalable: true }); box.style.cssText = 'max-width:220px;margin:8px auto';
  return card('📲 Condividi l’app', el('small', {}, 'Si condivide solo il collegamento: i tuoi dati restano sul telefono.'), box, el('div', {}, APP_URL), el('div', { class: 'row' },
    el('button', { class: 'pri', onclick: async () => { try { if (navigator.share) await navigator.share({ title: 'CID facile', text: 'CID facile: compila la constatazione amichevole', url: APP_URL }); else { await navigator.clipboard.writeText(APP_URL); alert('Collegamento copiato'); } } catch (e) { if (e.name !== 'AbortError') alert('Copia il collegamento: ' + APP_URL); } } }, '📤 Condividi collegamento')));
}
function backupCard() {
  const out = el('div');
  const input = el('input', { type: 'file', accept: '.json,application/json', hidden: '' });
  input.onchange = async () => { const f = input.files[0]; input.value = ''; if (!f) return;
    try { const b = parseBackup(await f.text()); if (!confirm('Sostituire i dati attuali con quelli del backup?')) return;
      S = b.incidente; aggiornaImpatti(); blocca(); if (b.profilo) store.set('cid-profilo', b.profilo); store.set('cid-sfondo', b.sfondo); store.set('cid-tema', b.tema); docs = b.documenti; await saveDocs(); applySfondo(); render(); alert('Dati ripristinati');
    } catch (e) { alert('Ripristino non riuscito: ' + e.message); } };
  return card('💾 Salva / ripristina (JSON)', el('small', {}, 'Contiene dati personali, foto dei documenti, grafico, firme, profilo e sfondo: condividilo solo con chi vuoi.'),
    el('div', { class: 'row' }, el('button', { class: 'pri', onclick: () => {
      const d = new Date(), stamp = d.toLocaleDateString('sv') + '_' + d.toTimeString().slice(0, 5).replace(':', '');
      const json = JSON.stringify({ app: 'cid', versione: APP_VERSION, salvato: d.toISOString(), incidente: S, profilo: store.get('cid-profilo'), sfondo: store.get('cid-sfondo') || '', tema: store.get('cid-tema') || 'auto', documenti: docs });
      out.replaceChildren(fileActions(new File([json], `CID_backup_${stamp}.json`, { type: 'application/json' })));
    } }, 'Crea backup'), el('label', { class: 'btn' }, 'Ripristina da file', input)), out);
}
