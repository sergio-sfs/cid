const $ = s => document.querySelector(s);
const store = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { alert('Memoria piena: dati non salvati'); } } };
const blank = () => ({ d: {}, img: {}, impact: {}, sketch: { road: 'incrocio', cars: { A: { x: 330, y: 180, a: 0 }, B: { x: 530, y: 120, a: 90 } }, lines: [], texts: [], used: false } });
let S = store.get('cid') || blank(), step = 0;
if (!store.get('cid')) Object.assign(S.d, store.get('cid-profilo') || {});
const save = () => store.set('cid', S);
// ogni modifica annulla le firme
function changed() { stati(); if (S.img.firmaA || S.img.firmaB || S.img.firmaD) { delete S.img.firmaA; delete S.img.firmaB; delete S.img.firmaD; alert('Dati modificati: le firme sono state annullate.'); } save(); }
const set = (k, v) => { if (v) S.d[k] = v; else delete S.d[k]; changed(); };

const el = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const k in attrs) k.startsWith('on') ? e[k] = attrs[k] : e.setAttribute(k, attrs[k]); e.append(...kids.filter(x => x != null)); return e; };
const card = (title, ...kids) => el('div', { class: 'card' }, title ? el('h2', {}, title) : null, ...kids);
const fold = (title, ...kids) => el('details', { class: 'card' }, el('summary', {}, title), ...kids);
function field(key, label, area) { const req = isRequired(key), i = el(area ? 'textarea' : 'input', area ? { rows: 3 } : {}); i.value = S.d[key] || ''; i.dataset.f = key;
  const mark = () => { if (req) i.classList.toggle('miss', !S.d[key]); i.classList.toggle('scad', scaduto(key)); };
  i.onchange = () => { set(key, i.value.trim()); document.querySelectorAll(`[data-f="${key}"]`).forEach(o => { o.value = S.d[key] || ''; o.classList.toggle('miss', req && !S.d[key]); o.classList.toggle('scad', scaduto(key)); }); if (scaduto(key)) alert('Attenzione: data scaduta'); }; mark();
  return el('div', {}, el('label', {}, label + (req ? ' *' : '')), i); }
const fields = (prefix, list) => list.map(([k, l]) => field(prefix + k, l));
function toggle(key, label, others = []) { const b = el('button', {}, label); b.dataset.k = key; if (S.d[key]) b.className = 'on';
  b.onclick = () => { const on = !S.d[key]; for (const o of others) { delete S.d[o]; document.querySelector(`[data-k="${o}"]`)?.classList.remove('on'); } set(key, on); b.classList.toggle('on', on); }; return b; }
const yesno = (base, label) => el('div', {}, el('label', {}, label), el('div', { class: 'row' }, toggle(base + '_no', 'No', [base + '_si']), toggle(base + '_si', 'Sì', [base + '_no'])));
const fileBtn = (label, fn, accept = 'image/*') => { const i = el('input', { type: 'file', accept, hidden: '' }); i.onchange = async () => { if (i.files[0]) await fn(i.files[0]); i.value = ''; }; return el('label', { class: 'btn' }, label, i); };

const CONTR = [['cognome','Cognome'],['nome','Nome'],['cf','Codice fiscale / P.IVA'],['indirizzo','Indirizzo (comune, prov., via, n.)'],['cap','CAP'],['stato','Stato'],['tel','Telefono / e-mail']];
const VEIC = [['marca','Marca, modello'],['targa','Targa'],['statoimm','Stato immatricolazione'],['rim_targa','Targa rimorchio'],['rim_statoimm','Stato immatr. rimorchio']];
const ASS = [['compagnia','Compagnia'],['polizza','N. polizza'],['cartaverde','N. carta verde'],['valido_dal','Valido dal'],['valido_al','Valido al'],['ag_nome','Agenzia'],['ag_indirizzo','Indirizzo agenzia'],['ag_indirizzo2','Indirizzo agenzia (segue)'],['ag_stato','Stato agenzia'],['ag_tel','Tel. / e-mail agenzia']];
const COND = [['c_cognome','Cognome'],['c_nome','Nome'],['c_nascita','Data di nascita'],['c_cf','Codice fiscale'],['c_indirizzo','Indirizzo'],['c_indirizzo2','Indirizzo (segue)'],['c_stato','Stato'],['c_tel','Telefono / e-mail'],['patente','Patente n.'],['categoria','Categoria'],['patente_scad','Valida fino al']];
const ALL = [...CONTR, ...VEIC, ...ASS, ...COND];
const CIRC = ['in fermata / in sosta','ripartiva dopo una sosta / apriva una portiera','stava parcheggiando','usciva da parcheggio, luogo privato, vicinale','entrava in parcheggio, luogo privato, vicinale','si immetteva in una rotatoria','circolava in rotatoria','tamponava (stesso senso e fila)','stesso senso, fila diversa','cambiava fila','sorpassava','girava a destra','girava a sinistra','retrocedeva','invadeva la corsia di senso inverso','proveniva da destra','non rispettava precedenza o semaforo rosso'];

function gps(status) {
  const n = new Date(); S.d.data = n.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric' }); S.d.ora = n.toTimeString().slice(0, 5); changed();
  status.textContent = 'Cerco la posizione…';
  navigator.geolocation.getCurrentPosition(async p => {
    const { latitude: a, longitude: o } = p.coords; let place = `GPS ${a.toFixed(5)}, ${o.toFixed(5)}`;
    try { const j = await (await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&accept-language=it&lat=${a}&lon=${o}`, { signal: AbortSignal.timeout(7000) })).json(); const x = j.address;
      if (x) place = [x.city || x.town || x.village || x.municipality, x['ISO3166-2-lvl6']?.slice(3), x.road, x.house_number].filter(Boolean).join(', '); } catch (e) { /* offline: restano le coordinate */ }
    set('luogo', place); render();
  }, () => { status.textContent = 'Posizione non disponibile: scrivila a mano.'; render(); }, { enableHighAccuracy: true, timeout: 15000 });
}

const ATTESI = { patente: ['c_cognome','c_nome','c_nascita','patente','categoria','patente_scad'], cie: ['c_cognome','c_nome','c_nascita','c_cf','c_indirizzo'], tessera: ['c_cf'], libretto: ['marca','targa','statoimm'], assicurazione: ['cognome','nome','cf','indirizzo','cap','marca','targa','compagnia','polizza','cartaverde','valido_dal','valido_al','ag_nome','ag_indirizzo','ag_tel'], quietanza: ['cognome','nome','cf','indirizzo','cap','marca','targa','compagnia','polizza','cartaverde','valido_dal','valido_al','ag_nome','ag_indirizzo','ag_tel'] };
const DOCS = [['patente','Patente'],['cie','Carta identità'],['tessera','Tessera sanitaria'],['libretto','Libretto'],['assicurazione','Certificato assicurazione'],['quietanza','Quietanza / polizza']];
const scanStatus = {};
let busy = 0;
function scanner(v) {
  const status = el('small', { id: 'st' + v }, scanStatus[v] || '');
  const say = t => { scanStatus[v] = t; const e = $('#st' + v); if (e) e.textContent = t; };
  const run = (type, lato) => async file => {
    let saved = 0, found = 0, filled = 0; busy++;
    try {
      say('Carico l’allegato…');
      const pages = await toImages(file);
      // un solo allegato per documento (tutte le pagine insieme)
      const imgs = [];
      for (const page of pages) imgs.push((await Scan.load(page, 2200)).toDataURL('image/jpeg', .82));
      const doc = { id: Date.now(), v, type, lato, img: imgs[0], altre: imgs.slice(1), testi: pages.map(p => p.testo || ''), values: {}, text: '' };
      docs = [...docs.filter(d => !sostituito(d, doc)), doc]; await saveDocs(); saved++; render();
      if (!(type === 'patente' && lato === 'retro')) {
        const values = {}, texts = [];
        for (const [n, page] of pages.entries()) {
          say(`Allegato salvato. Lettura ${n + 1}/${pages.length}…`);
          const r = await Scan.read(type, page, p => say(`Lettura ${n + 1}/${pages.length}: ${Math.round(p * 100)}%`));
          if (!docs.includes(doc)) return say('');
          for (const k in r.values) values[k] ??= r.values[k]; texts.push(r.text);
        }
        Object.assign(doc, { values, text: texts.join('\n\n') });
        for (const [k, val] of Object.entries(values)) { found++; if (!S.d[v + '_' + k]) { S.d[v + '_' + k] = val; filled++; } }
        const extra = completa(v); filled += extra; if (filled) changed();
        await saveDocs();
      }
      say(found ? `Allegato salvato. Letti ${found} dati, inseriti ${filled} nei campi vuoti. Controllali.` : 'Allegato salvato. Nessun dato letto automaticamente.');
    } catch (e) { say((saved ? 'Allegato salvato, ma errore di lettura: ' : 'Allegato non caricato: ') + (e.message || e)); }
    finally { busy--; }
    render();
  };
  const reread = async d => { busy++;
    try { say('Rilettura…'); const values = {}, texts = [];
      for (const [i, img] of [d.img, ...(d.altre || [])].entries()) { const blob = await (await fetch(img)).blob(); blob.testo = d.testi?.[i] ?? d.testo;
        const r = await Scan.read(d.type, blob, p => say(`Rilettura ${Math.round(p * 100)}%`)); for (const k in r.values) values[k] ??= r.values[k]; texts.push(r.text); }
      const r = { values, text: texts.join('\n\n') };
      const old = d.values; d.values = r.values; d.text = r.text; let n = 0; for (const [k, val] of Object.entries(r.values)) { const key = v + '_' + k; if (S.d[key] !== val && (!S.d[key] || S.d[key] === old[k])) { S.d[key] = val; n++; } }
      n += completa(v);
      if (n) changed(); await saveDocs(); say(`Riletti ${Object.keys(r.values).length} dati, inseriti ${n}.`);
    } catch (e) { say('Errore di lettura: ' + (e.message || e)); } finally { busy--; } render(); };
  const shown = new Set();
  const list = docs.filter(d => d.v === v).map(d => {
    const name = (DOCS.find(x => x[0] === d.type)?.[1] || 'Documento') + (d.lato ? ' – ' + (d.lato === 'completo' ? 'fronte+retro' : d.lato) : '') + (d.altre?.length ? ` (${d.altre.length + 1} pagine)` : '');
    const rows = [...new Set([...(ATTESI[d.type] || []), ...Object.keys(d.values)])].flatMap(k => { const read = d.values[k], key = v + '_' + k, label = ALL.find(x => x[0] === k)?.[1]; if (!label || shown.has(k)) return []; shown.add(k);
      return [field(key, label), read && S.d[key] !== read ? el('button', { onclick: () => { set(key, read); render(); } }, 'Usa il valore letto: ' + read) : null]; });
    return el('details', { open: '' }, el('summary', {}, name), ...[d.img, ...(d.altre || [])].map((src, i) => el('img', { src, alt: i ? `${name} pagina ${i + 1}` : name, style: 'width:100%;border-radius:8px' })), ...rows,
      d.text ? el('details', {}, el('summary', {}, 'Testo letto'), el('textarea', { rows: 6 }, d.text)) : null,
      el('button', { onclick: () => reread(d) }, '🔄 Rileggi'),
      el('button', { onclick: async () => { if (!confirm('Eliminare l’allegato? I dati nei campi restano.')) return; docs.splice(docs.indexOf(d), 1); await saveDocs(); render(); } }, '🗑️ Elimina allegato'));
  });
  return card('📷 Documenti ' + v, ...DOCS.map(([t, l]) => el('div', {}, el('label', {}, l), el('div', { class: 'row' }, ...['fronte','retro'].map(s => fileBtn((docs.some(d => d.v === v && d.type === t && d.lato === s) ? '✅ ' : '📷 ') + s[0].toUpperCase() + s.slice(1), run(t, s))), fileBtn((docs.some(d => d.v === v && d.type === t && d.lato === 'completo') ? '✅ ' : '📎 ') + 'Fronte+retro (PDF o immagine)', run(t, 'completo'), 'image/*,application/pdf,.pdf')))), status, ...list);
}
function summary(v) {
  const r = ALL.filter(([k]) => S.d[v + '_' + k]);
  return card('📋 Dati inseriti ' + v, ...scadenze().filter(([, t]) => t.startsWith(v + ':')).map(([, t]) => el('div', { class: 'manca scad' }, '⏰ ' + t)), ...(r.length ? r.map(([k, l]) => el('div', {}, el('small', {}, l + ': '), S.d[v + '_' + k])) : [el('small', {}, 'Ancora nessun dato.')]));
}
function vehicle(v) {
  return [fold('Contraente / assicurato', ...fields(v + '_', CONTR)), fold('Veicolo', ...fields(v + '_', VEIC)),
    fold('Assicurazione', ...fields(v + '_', ASS), yesno(v + '_kasko', 'La polizza copre i danni al proprio veicolo?')),
    fold('Conducente', el('button', { onclick: () => { for (const [c, k] of [['c_cognome','cognome'],['c_nome','nome'],['c_cf','cf'],['c_indirizzo','indirizzo'],['c_stato','stato'],['c_tel','tel']]) if (S.d[v + '_' + k]) S.d[v + '_' + c] = S.d[v + '_' + k]; changed(); render(); } }, 'È il contraente: copia'), ...fields(v + '_', COND))];
}
const pick = (v, d = S.d) => Object.fromEntries(ALL.map(([k]) => [k, d[v + '_' + k]]).filter(x => x[1]));

/* Stato ricavato dalla sigla di provincia presente nell'indirizzo */
const PROVINCE = new Set('AG AL AN AO AP AQ AR AT AV BA BG BI BL BN BO BR BS BT BZ CA CB CE CH CL CN CO CR CS CT CZ EN FC FE FG FI FM FR GE GO GR IM IS KR LC LE LI LO LT LU MB MC ME MI MN MO MS MT NA NO NU OR PA PC PD PE PG PI PN PO PR PT PU PV PZ RA RC RE RG RI RM RN RO SA SI SO SP SR SS SU SV TA TE TN TO TP TR TS TV UD VA VB VC VE VI VR VT VV CI VS OG OT'.split(' '));
const inItalia = s => { const m = (s || '').trim().toUpperCase().match(/\(([A-Z]{2})\)|(?:\d{5}\s+\D+?|,)\s*\b([A-Z]{2})$/); return !!m && PROVINCE.has(m[1] || m[2]); };
function stati() {
  for (const v of ['A','B']) for (const [da, a] of [[['indirizzo'], 'stato'], [['c_indirizzo','c_indirizzo2'], 'c_stato'], [['ag_indirizzo','ag_indirizzo2'], 'ag_stato']]) {
    const key = v + '_' + a; if (S.d[key] || !da.some(k => inItalia(S.d[v + '_' + k]))) continue;
    S.d[key] = 'ITALIA'; document.querySelectorAll(`[data-f="${key}"]`).forEach(i => i.value = 'ITALIA');
  }
}
/* completamento e scadenze */
function completa(v) {
  let n = 0; const get = k => S.d[v + '_' + k], put = (k, val) => { if (val && !get(k)) { S.d[v + '_' + k] = val; n++; } };
  // anno a due cifre: la data di nascita non può essere nel futuro
  const b = get('c_nascita')?.match(/^(\d\d\/\d\d\/)(\d{4})$/);
  if (b && +b[2] > new Date().getFullYear()) { S.d[v + '_c_nascita'] = b[1] + (b[2] - 100); n++; }
  const coppie = [['cognome','c_cognome'],['nome','c_nome'],['cf','c_cf'],['indirizzo','c_indirizzo'],['stato','c_stato'],['tel','c_tel']];
  const stesso = get('cf') && get('cf') === get('c_cf'), vuoto = v === 'A' && !['cognome','nome','cf'].some(get);
  if (stesso || vuoto) for (const [k, c] of coppie) { put(k, get(c)); if (stesso) put(c, get(k)); }
  return n;
}
const SCADENZE = { valido_al: 'Assicurazione', patente_scad: 'Patente' };
function scaduto(key) {
  if (!/^[AB]_(valido_al|patente_scad)$/.test(key)) return false;
  const iso = s => s?.match(/^(\d\d)\D(\d\d)\D(\d{4})$/)?.slice(1).reverse().join('-'), fine = iso(S.d[key]);
  return !!fine && fine < (iso(S.d.data) || new Date().toLocaleDateString('sv'));
}
const scadenze = () => ['A','B'].flatMap(v => Object.entries(SCADENZE).filter(([k]) => scaduto(v + '_' + k)).map(([k, l]) => [v === 'A' ? 1 : 2, `${v}: ${l} scaduta il ${S.d[v + '_' + k]}`]));

/* dati obbligatori */
const REQ_V = ['cognome','nome','cf','indirizzo','marca','targa','compagnia','polizza','valido_dal','valido_al','c_cognome','c_nome','c_nascita','patente','categoria','patente_scad'];
const isRequired = k => ['data','ora','luogo'].includes(k) || (/^[AB]_/.test(k) && REQ_V.includes(k.slice(2)));
function missing() {
  const m = [], add = (s, t) => m.push([s, t]);
  for (const [k, l] of [['data','Data'],['ora','Ora'],['luogo','Luogo']]) if (!S.d[k]) add(0, l);
  for (const [k, l] of [['feriti','Feriti sì/no'],['altriveicoli','Danni ad altri veicoli sì/no'],['altrioggetti','Danni a oggetti sì/no']]) if (!S.d[k + '_si'] && !S.d[k + '_no']) add(0, l);
  for (const [v, s] of [['A', 1], ['B', 2]]) {
    for (const k of REQ_V) if (!S.d[v + '_' + k]) add(s, v + ': ' + ALL.find(x => x[0] === k)[1] + (k.startsWith('c_') || k.startsWith('patente') || k === 'categoria' ? ' (conducente)' : ''));
    if (!CIRC.some((_, i) => S.d[`${v}_circ${i + 1}`])) add(3, v + ': nessuna circostanza barrata (se pertinente)');
    if (!S.img['impact' + v]) add(4, v + ': punto d’urto'); if (!S.d[v + '_danni1']) add(4, v + ': danni visibili');
  }
  if (!S.img.grafico) add(5, 'Grafico non inserito');
  return m;
}
function missingCard() {
  const m = missing(), old = scadenze();
  return card(m.length ? `⚠️ Mancano ${m.length} dati` : '✅ Dati principali completi', ...old.map(([s, t]) => el('button', { class: 'manca scad', onclick: () => { step = s; render(true); } }, '⏰ ' + t + ' ›')), ...m.map(([s, t]) => el('button', { class: 'manca', onclick: () => { step = s; render(true); } }, t + ' ›')), el('small', {}, 'Elenco di controllo dell’app: tocca una voce per andare alla pagina.'));
}
function previewCard() {
  const out = el('div'), say = el('small');
  return card('👁️ Anteprima modulo', el('small', {}, pagineVuote().length ? 'Pagine senza dati, barrate: ' + pagineVuote().map(p => p + 1).join(' e ') + '. ' : ''), el('button', { class: 'pri', onclick: async e => { e.target.disabled = true; say.textContent = 'Preparo l’anteprima…';
    try { const pages = await toImages(await makePdf(true), 3); out.replaceChildren(...pages.map((b, n) => el('img', { src: URL.createObjectURL(b), alt: 'Pagina ' + (n + 1), style: 'width:100%;margin-top:8px;border:1px solid var(--line)' }))); say.textContent = 'Usa due dita per ingrandire.'; }
    catch (x) { say.textContent = 'Anteprima non riuscita: ' + x.message; } e.target.disabled = false; } }, 'Mostra anteprima'), say, out);
}

/* disegno */
function pointer(c, down, move) { let on = false; const pos = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height]; };
  let up; c.onpointerdown = e => { on = true; c.setPointerCapture(e.pointerId); up = down(pos(e)); }; c.onpointermove = e => on && move(pos(e)); c.onpointerup = c.onpointercancel = () => { if (on) { on = false; up && up(); } }; }
const sil = new Image(); sil.src = 'sagome.png';
function impact(v) {
  const c = el('canvas', { width: 591, height: 294 }), x = c.getContext('2d');
  const arrow = () => { const p = S.impact[v]; if (!p) return; const a = Math.atan2(p[1] - p[3], p[0] - p[2]); x.strokeStyle = x.fillStyle = '#d00'; x.lineWidth = 7;
    x.beginPath(); x.moveTo(p[2], p[3]); x.lineTo(p[0], p[1]); x.stroke(); x.beginPath(); x.moveTo(p[0], p[1]); for (const s of [-.45, .45]) x.lineTo(p[0] - 30 * Math.cos(a + s), p[1] - 30 * Math.sin(a + s)); x.fill(); };
  const draw = () => { x.clearRect(0, 0, 591, 294); x.drawImage(sil, 0, 0, 591, 294); arrow(); };
  const export_ = () => { x.clearRect(0, 0, 591, 294); arrow(); S.img['impact' + v] = c.toDataURL(); draw(); changed(); };
  let st; pointer(c, p => { st = p; return () => { const q = S.impact[v]; if (!q || Math.hypot(q[0] - q[2], q[1] - q[3]) < 15) { delete S.impact[v]; delete S.img['impact' + v]; draw(); changed(); } else export_(); }; },
    p => { S.impact[v] = [p[0], p[1], st[0], st[1]]; draw(); });
  sil.complete ? draw() : sil.addEventListener('load', draw);
  return card('Punto d’urto ' + v, el('small', {}, 'Trascina il dito: la punta della freccia sul punto colpito.'), c);
}
let mode = 'muovi';
function sketch() {
  const K = S.sketch, c = el('canvas', { width: 860, height: 298 }), x = c.getContext('2d');
  const road = (a, b, w, h) => { x.fillStyle = '#ddd'; x.fillRect(a, b, w, h); };
  const draw = () => {
    x.fillStyle = '#fff'; x.fillRect(0, 0, 860, 298);
    if (K.road !== 'vuoto') { road(0, 90, 860, 120); if (K.road === 'incrocio') road(370, 0, 120, 298); if (K.road === 'a T') road(370, 150, 120, 148);
      if (K.road === 'rotonda') { road(370, 0, 120, 298); x.fillStyle = '#ddd'; x.beginPath(); x.arc(430, 150, 140, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(430, 150, 50, 0, 7); x.fill(); x.strokeStyle = '#555'; x.stroke(); }
      else { x.setLineDash([18, 14]); x.strokeStyle = '#777'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 150); x.lineTo(K.road === 'rettilineo' ? 860 : 370, 150); if (K.road !== 'rettilineo') { x.moveTo(490, 150); x.lineTo(860, 150); } x.stroke(); x.setLineDash([]); } }
    x.strokeStyle = '#111'; x.lineWidth = 4; x.lineCap = 'round'; for (const l of K.lines) { x.beginPath(); l.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.stroke(); }
    for (const [n, car] of Object.entries(K.cars)) { x.save(); x.translate(car.x, car.y); x.rotate(car.a * Math.PI / 180); x.fillStyle = n === 'A' ? '#5aaae0' : '#eeea00'; x.strokeStyle = '#000'; x.lineWidth = 3;
      x.beginPath(); x.moveTo(-42, -23); x.lineTo(24, -23); x.lineTo(48, 0); x.lineTo(24, 23); x.lineTo(-42, 23); x.closePath(); x.fill(); x.stroke(); x.rotate(-car.a * Math.PI / 180); x.fillStyle = '#000'; x.font = 'bold 28px sans-serif'; x.textAlign = 'center'; x.fillText(n, 0, 10); x.restore(); }
    x.fillStyle = '#000'; x.font = '22px sans-serif'; x.textAlign = 'center'; for (const t of K.texts) x.fillText(t.t, t.x, t.y);
  };
  const done = () => { K.used = true; draw(); S.img.grafico = c.toDataURL(); changed(); };
  let car, line;
  pointer(c, p => {
    if (mode === 'penna') { line = [p]; K.lines.push(line); }
    else if (mode === 'testo') { const t = prompt('Testo (via, segnale…)'); if (t) K.texts.push({ t, x: p[0], y: p[1] }); done(); return; }
    else car = Object.values(K.cars).find(a => Math.hypot(a.x - p[0], a.y - p[1]) < 60);
    return done;
  }, p => { if (mode === 'penna') line.push(p); else if (car) [car.x, car.y] = p; draw(); });
  const modes = el('div', { class: 'row' }, ...['muovi','penna','testo'].map(m => el('button', { class: m === mode ? 'on' : '', onclick: e => { mode = m; [...modes.children].forEach(b => b.className = ''); e.target.className = 'on'; } }, m)));
  const sel = el('select', {}, ...['incrocio','rettilineo','a T','rotonda','vuoto'].map(r => el('option', {}, r))); sel.value = K.road; sel.onchange = () => { K.road = sel.value; done(); };
  draw();
  return card('13. Grafico', sel, modes, el('div', { style: 'margin-top:8px' }, c), el('div', { class: 'row' },
    ...['A','B'].map(n => el('button', { onclick: () => { K.cars[n].a = (K.cars[n].a + 45) % 360; done(); } }, '⟳ ' + n)),
    el('button', { onclick: () => { K.lines.pop() || K.texts.pop(); done(); } }, '↶'),
    el('button', { class: 'pri', onclick: done }, K.used ? '✓ Inserito' : '✓ Inserisci')),
    el('button', { onclick: () => { Object.assign(K, blank().sketch); delete S.img.grafico; changed(); render(); } }, 'Svuota'));
}
function signature(key, title) {
  const c = el('canvas', { width: 600, height: 260 }), x = c.getContext('2d'); x.lineWidth = 5; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#00205b';
  if (S.img[key]) { const i = new Image(); i.onload = () => x.drawImage(i, 0, 0); i.src = S.img[key]; }
  let last; pointer(c, p => { last = p; return () => { S.img[key] = c.toDataURL(); save(); }; }, p => { x.beginPath(); x.moveTo(...last); x.lineTo(...p); x.stroke(); last = p; });
  return card(title, c, el('button', { onclick: () => { x.clearRect(0, 0, 600, 260); delete S.img[key]; save(); } }, 'Cancella'));
}

// pagina 2 (denuncia) e 3 (altre informazioni) senza dati inseriti
function pagineVuote() {
  const keys = Object.keys(S.d).filter(k => S.d[k]);
  return [[1, keys.some(k => k.startsWith('d_')) || !!S.img.firmaD], [2, keys.some(k => /^x[_AB]/.test(k))]].filter(([, usata]) => !usata).map(([p]) => p);
}
let tpl;
async function makePdf(signed, print) {
  tpl ||= await (await fetch('modulo.pdf')).arrayBuffer();
  const d = { ...S.d };
  for (const v of ['A','B']) { const n = CIRC.filter((_, i) => d[`${v}_circ${i + 1}`]).length; if (n) d[v + '_ncirc'] = String(n); d[`x${v}_targa`] ||= d[v + '_targa']; }
  const barra = pagineVuote();
  if (!barra.includes(1)) { d.d_localita ||= d.luogo; d.d_data ||= d.data; }
  if (barra.includes(2)) for (const v of ['A','B']) delete d[`x${v}_targa`];
  const img = { ...S.img, barra }; if (!signed) { delete img.firmaA; delete img.firmaB; delete img.firmaD; }
  const bytes = await CID.build(PDFLib, tpl, d, img);
  return new File([bytes], `CID_${(d.data || '').replace(/\//g, '-') || 'bozza'}_${signed ? 'firmato' : 'da_firmare'}.pdf`, { type: 'application/pdf' });
}
function pdfBlock(signed, label, note) {
  const out = el('div');
  return card(label, el('small', {}, note), el('div', { class: 'row' }, el('button', { class: 'pri', onclick: async () => {
    out.textContent = 'Creo il PDF…';
    try { out.replaceChildren(fileActions(await makePdf(signed)));
    } catch (e) { out.textContent = 'Errore: ' + e.message; }
  } }, 'Prepara PDF')), out);
}

const STEPS = [
['Incidente', () => { const st = el('small'); return [card('Data e luogo', el('button', { class: 'pri', onclick: () => gps(st) }, '📍 Adesso e qui'), st, ...fields('', [['data','Data'],['ora','Ora'],['luogo','Luogo']])),
  card('Danni e feriti', yesno('feriti', 'Feriti, anche lievi'), yesno('altriveicoli', 'Danni a veicoli oltre A e B'), yesno('altrioggetti', 'Danni a oggetti diversi dai veicoli')),
  card('Testimoni', field('testimoni1', 'Cognome, nome, indirizzo, telefono'), field('testimoni2', 'Altro testimone'))]; }],
['Io (A)', () => [card('I miei dati', el('small', {}, 'Compilali con calma, poi salvali: restano solo su questo telefono.'), el('div', { class: 'row' },
  el('button', { class: 'pri', onclick: () => { store.set('cid-profilo', Object.fromEntries(Object.entries(pick('A')).map(([k, v]) => ['A_' + k, v]))); alert('Profilo salvato'); } }, '💾 Salva profilo'),
  el('button', { onclick: () => { Object.assign(S.d, store.get('cid-profilo') || {}); changed(); render(); } }, 'Ricarica'))), scanner('A'), vehicleFile('A'), summary('A'), ...vehicle('A'),
  (() => { const box = el('div', { id: 'qr' }); return card('Passa i miei dati con QR', el('button', { onclick: () => { try { qrcode.stringToBytes = s => Array.from(new TextEncoder().encode(s)); const q = qrcode(0, 'L'); q.addData(JSON.stringify({ cid: 1, v: pick('A') })); q.make(); box.innerHTML = q.createSvgTag({ cellSize: 4, margin: 16, scalable: true }); } catch { box.textContent = 'Troppi dati per un QR'; } } }, 'Mostra il mio QR'), box); })()]],
['Altro (B)', () => [card('Ha l’app?', fileBtn('📷 Fotografa il suo QR', async f => { try { const j = JSON.parse(await Scan.qr(f)); if (j.cid !== 1) throw 0; for (const [k] of ALL) { delete S.d['B_' + k]; if (typeof j.v[k] === 'string') S.d['B_' + k] = j.v[k]; } changed(); render(); alert('Dati importati: verificali.'); } catch { alert('QR non riconosciuto'); } })), scanner('B'), vehicleFile('B'), summary('B'), ...vehicle('B')]],
['Circostanze', () => [card('12. Circostanze', el('div', { class: 'circ' }, el('b', {}, 'A'), el('span'), el('b', {}, 'B')), ...CIRC.map((t, i) => el('div', { class: 'circ' }, toggle('A_circ' + (i + 1), String(i + 1)), el('span', {}, t), toggle('B_circ' + (i + 1), String(i + 1)))))]],
['Urto', () => [...['A','B'].flatMap(v => [impact(v), card('Danni visibili ' + v, ...fields(v + '_', [['danni1','Danni'],['danni2','Danni (segue)']]), field(v + '_osservazioni', '14. Osservazioni ' + v + ' (breve; usa il 🎤 della tastiera)'))])]],
['Grafico', () => [sketch()]],
['Retro', () => [card('Autorità', yesno('d_autorita', 'Intervenute?'), el('div', { class: 'row' }, ...[['d_cc','CC'],['d_ps','P.S.'],['d_vu','VV.UU.']].map(([k, l]) => { const b = toggle(k, l); const f = b.onclick; b.onclick = () => { f(); S.d['x_' + k.slice(2)] = S.d[k]; save(); }; return b; })), field('d_comando', 'Comando di'), yesno('d_verbale', 'Redatto verbale?'), yesno('d_multe', 'Contravvenzioni?'), field('d_achi', 'A chi?'), field('d_perche', 'Perché?'),
    el('small', {}, 'Per il foglio “Altre informazioni”:'), yesno('x_autorita', 'C’è stato intervento dell’Autorità?')),
  ...[1,2,3].map(i => fold('Testimone ' + i, ...fields(`d_test${i}_`, [['nome','Nominativo'],['indirizzo','Indirizzo'],['tel','Telefono']]), yesno(`d_test${i}`, 'Trasportato sul veicolo assicurato?'))),
  ...[1,2,3].map(i => fold('Persona ferita ' + i, ...fields(`d_les${i}_`, [['nome','Cognome e nome'],['lesioni','Lesioni'],['indirizzo','Indirizzo'],['tel','Telefono']]), yesno(`d_les${i}`, 'Trasportata sul veicolo assicurato?'))),
  ...[1,2,3].map(i => fold('Cose / animali danneggiati ' + i, ...fields(`d_cose${i}_`, [['tipo','Tipo veicolo'],['targa','Targa'],['nome','Proprietario'],['indirizzo','Indirizzo'],['tel','Telefono']]))),
  ...['A','B'].map(v => fold('Altre informazioni ' + v,
    ...[1,2].flatMap(i => [el('h2', {}, 'Testimone ' + i), ...fields(`x${v}_test${i}_`, [['nome','Nome e cognome'],['cf','Codice fiscale'],['indirizzo','Indirizzo'],['tel','Telefono']])]),
    el('h2', {}, 'Proprietario (se diverso)'), ...fields(`x${v}_prop_`, [['nome','Nome / denominazione'],['indirizzo','Indirizzo'],['cap','CAP'],['prov','Provincia'],['nascita','Luogo e data di nascita'],['cf','CF / P.IVA']]),
    ...[1,2].flatMap(i => { const p = `x${v}_fer${i}_`, r = ['conducente','passeggero','pedone']; return [el('h2', {}, 'Ferito ' + i), el('div', { class: 'row' }, ...r.map(k => toggle(p + k, k, r.filter(o => o !== k).map(o => p + o)))), ...fields(p, [['nome','Nome e cognome'],['indirizzo','Indirizzo'],['nascita','Luogo e data di nascita'],['cf','Codice fiscale']]), yesno(`x${v}_fer${i}`, 'Ricovero al Pronto Soccorso?'), ...fields(p, [['ps','Nome Pronto Soccorso'],['comune','Comune']])]; }))),
  card('Dichiarazioni', field('d_descrizione', 'Descrizione del sinistro', true), field('d_altro', 'Altre cose danneggiate', true), ...fields('d_', [['danni','Ho subito danni materiali?'],['lesioni','Lesioni?'],['risarcimento','Intendo chiedere risarcimento?'],['datadenuncia','Data della denuncia']]))]],
['Anteprima', () => [missingCard(), previewCard()]],
['Firme e PDF', () => [missingCard(), card('', el('small', {}, 'Controllate i dati prima di firmare. Ogni modifica successiva annulla le firme. La firma sul display potrebbe non essere accettata dalla compagnia: nel dubbio stampate e firmate a penna.')),
  signature('firmaA', 'Firma conducente A'), signature('firmaB', 'Firma conducente B'), signature('firmaD', 'Firma denuncia (retro, solo A)'),
  pdfBlock(true, 'PDF con firme', 'Con le firme fatte sul display. Campi ancora modificabili.'), pdfBlock(false, 'PDF da stampare', 'Riquadri firma vuoti, per firmare a penna.'),
  card('', el('button', { onclick: () => { if (confirm('Cancellare questo incidente? Restano il profilo e i tuoi documenti (A).')) { docs = docs.filter(d => d.v === 'A'); saveDocs(); S = blank(); Object.assign(S.d, store.get('cid-profilo') || {}); save(); step = 0; render(); } } }, '🗑️ Nuovo incidente'))]],
['⚙️ Opzioni', () => [sfondoCard(), backupCard(), deleteCard(), card('Informazioni', el('small', {}, 'CID facile – versione ' + APP_VERSION))]]
];
function render(top) {
  const y = scrollY; $('#nav').replaceChildren(...STEPS.map(([n], i) => el('button', { class: i === step ? 'on' : '', onclick: () => { step = i; render(true); } }, n)));
  const key = d => d.closest('.card')?.querySelector('h2,summary')?.textContent + '|' + d.querySelector('summary').textContent;
  const open = new Map([...document.querySelectorAll('details')].map(d => [key(d), d.open]));
  $('#main').replaceChildren(...STEPS[step][1]()); if (!top) document.querySelectorAll('details').forEach(d => { if (open.has(key(d))) d.open = open.get(key(d)); });
  $('#nav .on').scrollIntoView({ inline: 'center', block: 'nearest' }); scrollTo(0, top ? 0 : y);
}
$('#prev').onclick = () => { if (step) { step--; render(true); } };
$('#next').onclick = () => { if (step < STEPS.length - 1) { step++; render(true); } };
$('#ver').textContent = 'CID facile · v' + APP_VERSION;
applySfondo();
try { step = Math.min(STEPS.length - 1, +sessionStorage.getItem('cid-step') || 0); sessionStorage.removeItem('cid-step'); } catch {}
render(true);
{ const prima = JSON.stringify(S.d); completa('A'); completa('B'); stati(); if (prima !== JSON.stringify(S.d)) { changed(); render(); } }
loadDocs().then(() => render());
// aggiornamento automatico: ricarica appena la nuova versione è pronta
if ('serviceWorker' in navigator) {
  const sw = navigator.serviceWorker, update = reg => reg?.update().catch(() => {});
  let had = !!sw.controller, pending = false;
  const apply = () => { if (!pending || busy || document.activeElement?.matches('input,textarea')) return;
    pending = false; try { sessionStorage.setItem('cid-step', step); } catch {} location.reload(); };
  sw.addEventListener('controllerchange', () => { if (had) { pending = true; apply(); } had = true; });
  setInterval(apply, 2000);
  sw.register('sw.js', { updateViaCache: 'none' }).then(reg => { update(reg); document.addEventListener('visibilitychange', () => document.hidden || update(reg)); }).catch(() => {});
}
