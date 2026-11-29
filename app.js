const $ = s => document.querySelector(s);
const store = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { alert('Memoria piena: dati non salvati'); } } };
const blank = () => ({ d: {}, img: {}, impact: {}, sketch: nuovoGrafico() });
let S = store.get('cid') || blank(), step = 0;
if (!store.get('cid')) Object.assign(S.d, store.get('cid-profilo') || {});
const save = () => store.set('cid', S);
// dopo la firma i dati restano bloccati: prima pagina (firme A e B) e retro (firma denuncia) sono indipendenti
const GRUPPI = { fronte: { firme: ['firmaA', 'firmaB'], nome: 'Prima pagina' }, retro: { firme: ['firmaD'], nome: 'Retro (pagine 2 e 3)' } };
const isRetro = k => /^(d_|x[_AB]|sbarra)/.test(k);
const firmato = g => GRUPPI[g].firme.some(f => S.img[f]);
function foto(g) {
  const d = Object.fromEntries(Object.keys(S.d).filter(k => isRetro(k) === (g === 'retro')).sort().map(k => [k, S.d[k]]));
  return JSON.stringify(g === 'retro' ? { d } : { d, img: ['impactA', 'impactB', 'grafico'].map(k => S.img[k] || null), impact: S.impact, sketch: S.sketch });
}
function blocca() { S.lock ||= {}; for (const g in GRUPPI) { if (!firmato(g)) delete S.lock[g]; else S.lock[g] ||= foto(g); } save(); }
function ripristina(g) {
  const f = JSON.parse(S.lock[g]);
  for (const k in S.d) if (isRetro(k) === (g === 'retro')) delete S.d[k];
  Object.assign(S.d, f.d);
  if (g === 'fronte') { ['impactA', 'impactB', 'grafico'].forEach((k, i) => f.img[i] ? S.img[k] = f.img[i] : delete S.img[k]); S.impact = f.impact; S.sketch = f.sketch; }
}
function changed() {
  stati();
  const bloccati = Object.keys(GRUPPI).filter(g => firmato(g) && S.lock?.[g] && foto(g) !== S.lock[g]);
  for (const g of bloccati) ripristina(g);
  save();
  if (bloccati.length) setTimeout(() => { render(); alert(`🔒 ${bloccati.map(g => GRUPPI[g].nome).join(' e ')}: firmato, modifica non applicata. Per modificare premi “Sblocca e annulla firme” in alto.`); });
}
function lockBanner() {
  $('#lock').replaceChildren(...Object.keys(GRUPPI).filter(firmato).map(g => el('button', { class: 'lock', onclick: () => {
    if (!confirm(`Sbloccare “${GRUPPI[g].nome}”? Le firme relative vengono annullate e andranno rifatte.`)) return;
    for (const f of GRUPPI[g].firme) delete S.img[f]; blocca(); render(); } }, `🔒 ${GRUPPI[g].nome} firmato – Sblocca e annulla firme`)));
}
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
        await saveDocs(); riparaEAvvisa();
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
      delete d.regola; const old = d.values; d.values = r.values; d.text = r.text; let n = 0; for (const [k, val] of Object.entries(r.values)) { const key = v + '_' + k; if (S.d[key] !== val && (!S.d[key] || S.d[key] === old[k])) { S.d[key] = val; n++; } }
      n += completa(v);
      if (n) changed(); await saveDocs(); say(`Riletti ${Object.keys(r.values).length} dati, inseriti ${n}.`); riparaEAvvisa();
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

// l'indirizzo dell'agenzia di norma non coincide con quello del cliente
const normInd = s => (s || '').toUpperCase().replace(/\b\d{5}\b/g, '').replace(/[^A-Z0-9]/g, '').replace(/N(?=\d)/g, '').replace(/(CO)+$/, '');
const indirizziUguali = () => ['A','B'].filter(v => { const ag = normInd(S.d[v + '_ag_indirizzo']); return ag.length > 6 && ['indirizzo','c_indirizzo'].some(k => { const o = normInd(S.d[v + '_' + k]); return o.length > 6 && (o.startsWith(ag) || ag.startsWith(o)); }); });

// corregge i dati già inseriti: tiene l'indirizzo giusto e libera quello copiato per errore
function riparaIndirizzi() {
  const note = [], uguale = (x, y) => { const a = normInd(x), b = normInd(y); return a.length > 6 && b.length > 6 && (a.startsWith(b) || b.startsWith(a)); };
  for (const v of indirizziUguali()) {
    const ag = S.d[v + '_ag_indirizzo'], miei = docs.filter(d => d.v === v).map(d => d.type === 'cie' ? { indirizzo: Scan.parse('cie', d.text || '').c_indirizzo || d.values.c_indirizzo } : d.type === 'assicurazione' ? Scan.parse(d.type, d.text || '') : {}).filter(r => r.indirizzo);
    const diverso = miei.find(r => !uguale(r.indirizzo, ag));
    if (!diverso && miei.length) { // i documenti del cliente confermano l'indirizzo: è sbagliato quello dell'agenzia
      delete S.d[v + '_ag_indirizzo']; delete S.d[v + '_ag_indirizzo2']; delete S.d[v + '_ag_stato']; note.push(`${v}: svuotato l’indirizzo dell’agenzia, uguale a quello del cliente.`); continue; }
    for (const k of ['indirizzo', 'c_indirizzo']) if (uguale(S.d[v + '_' + k], ag)) {
      delete S.d[v + '_' + k]; delete S.d[v + '_' + k + '2']; if (k === 'indirizzo') delete S.d[v + '_cap'];
      if (diverso) { S.d[v + '_' + k] = diverso.indirizzo; if (k === 'indirizzo' && diverso.cap) S.d[v + '_cap'] = diverso.cap; }
    }
    note.push(diverso ? `${v}: indirizzo del cliente corretto in “${diverso.indirizzo}”.` : `${v}: tolto dal cliente l’indirizzo dell’agenzia. Carica la carta d’identità (retro) o scrivilo.`);
  }
  // le vecchie letture della quietanza non devono più proporre quell'indirizzo
  for (const d of docs) if (d.type === 'quietanza' && (d.values.indirizzo || d.values.cap)) { delete d.values.indirizzo; delete d.values.cap; saveDocs(); }
  return note;
}
// regola: indirizzo del cliente dal retro della carta d'identità, indirizzo dell'agenzia dall'assicurazione
// ogni allegato viene applicato una volta sola, così le correzioni a mano restano
function daDocumenti() {
  const note = []; if (firmato('fronte')) return note;
  let letti = false;
  const ordine = d => d.type === 'cie' ? 1 : 0;
  for (const d of [...docs].sort((x, y) => ordine(x) - ordine(y))) {
    if (d.regola || !['cie','assicurazione','quietanza'].includes(d.type)) continue;
    const v = d.v, get = k => S.d[v + '_' + k], r = { ...d.values, ...Scan.parse(d.type, d.text || '') };
    const metti = (k, val) => { if (!val || get(k) === val) return false; S.d[v + '_' + k] = val; return true; };
    if (d.type === 'cie') {
      const ind = r.c_indirizzo; if (!ind) { note.push(`${v}: indirizzo non letto sulla carta d’identità. Ricarica il retro, più nitido.`); d.regola = letti = true; continue; }
      const same = (x, y) => normInd(x) && normInd(x) === normInd(y);
      const persona = p => get(p + 'cf') && r.c_cf ? same(get(p + 'cf'), r.c_cf) : !get(p + 'cognome') || same(get(p + 'cognome'), r.c_cognome) && (!get(p + 'nome') || !r.c_nome || same(get(p + 'nome'), r.c_nome));
      const contraente = persona(''), conducente = persona('c_') || contraente && same(get('cognome'), get('c_cognome')) && same(get('nome'), get('c_nome'));
      if (contraente) { const prima = get('indirizzo'); if (metti('indirizzo', ind)) {
        if (prima && get('cap') && (S.d[v + '_ag_indirizzo'] || '').includes(get('cap'))) delete S.d[v + '_cap'];
        delete S.d[v + '_stato']; note.push(`${v}: indirizzo di assicurato/contraente preso dalla carta d’identità: ${ind}`); } }
      if (conducente && metti('c_indirizzo', ind)) { delete S.d[v + '_c_indirizzo2']; note.push(`${v}: stesso indirizzo al conducente.`); }
    } else if (r.ag_indirizzo && metti('ag_indirizzo', r.ag_indirizzo)) {
      delete S.d[v + '_ag_indirizzo2']; delete S.d[v + '_ag_stato']; note.push(`${v}: indirizzo agenzia preso dall’assicurazione: ${r.ag_indirizzo}`);
    }
    d.regola = letti = true;
  }
  if (letti) saveDocs();
  stati(); return note;
}
function riparaEAvvisa() { const note = [...daDocumenti(), ...riparaIndirizzi()]; if (!note.length) return; changed(); render(); setTimeout(() => alert(note.join('\n') + '\nControlla e poi salva il profilo.')); }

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
  return card(m.length ? `⚠️ Mancano ${m.length} dati` : '✅ Dati principali completi', ...indirizziUguali().map(v => el('button', { class: 'manca scad', onclick: () => { step = v === 'A' ? 1 : 2; render(true); } }, `⚠️ ${v}: indirizzo agenzia uguale a quello di contraente o conducente ›`)), ...old.map(([s, t]) => el('button', { class: 'manca scad', onclick: () => { step = s; render(true); } }, '⏰ ' + t + ' ›')), ...m.map(([s, t]) => el('button', { class: 'manca', onclick: () => { step = s; render(true); } }, t + ' ›')), el('small', {}, 'Elenco di controllo dell’app: tocca una voce per andare alla pagina.'));
}
// l'anteprima resta la stessa tra un aggiornamento e l'altro, così non si perde la posizione
let anteprima, giro = 0;
function previewCard() {
  const out = anteprima ||= el('div'), say = el('small');
  const aggiorna = async () => { const n = ++giro; say.textContent = 'Preparo l’anteprima…';
    try { const pages = await toImages(await makePdf(true), 4); if (n !== giro) return;
      const nodi = pages.map((b, p) => el('img', { src: URL.createObjectURL(b), alt: 'Pagina ' + (p + 1), style: 'width:100%;margin-top:8px;border:1px solid var(--line)', onclick: e => toccaPagina(e, p, render) }));
      await Promise.all(nodi.map(i => i.decode())); if (n !== giro) return; out.replaceChildren(...nodi); say.textContent = 'Tocca una casella per modificarla. Usa due dita per ingrandire.'; }
    catch (x) { say.textContent = 'Anteprima non riuscita: ' + x.message; } };
  aggiorna();
  return card('👁️ Anteprima modulo', el('button', { class: 'pri', onclick: aggiorna }, 'Aggiorna anteprima'), say, out);
}

function signature(key, title) {
  const c = el('canvas', { width: 600, height: 260 }), x = c.getContext('2d'); x.lineWidth = 5; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#00205b';
  if (S.img[key]) { const i = new Image(); i.onload = () => x.drawImage(i, 0, 0); i.src = S.img[key]; }
  let last; pointer(c, p => { last = p; return () => { S.img[key] = c.toDataURL(); blocca(); lockBanner(); }; }, p => { x.beginPath(); x.moveTo(...last); x.lineTo(...p); x.stroke(); last = p; });
  return card(title, c, el('button', { onclick: () => { x.clearRect(0, 0, 600, 260); delete S.img[key]; blocca(); lockBanner(); } }, 'Cancella'));
}

// pagina 2 (denuncia) e 3 (altre informazioni): barrate se senza dati o se richiesto
const datiPagina = p => Object.keys(S.d).filter(k => S.d[k] && (p === 1 ? k.startsWith('d_') : /^x[_AB]/.test(k)));
const pagineVuote = () => [1, 2].filter(p => S.d['sbarra' + (p + 1)] || !datiPagina(p).length);
const NOMI = { autorita: 'autorità', cc: 'CC', ps: 'P.S.', vu: 'VV.UU.', verbale: 'verbale', multe: 'contravvenzioni', test: 'testimone', les: 'ferito', cose: 'cose/animali', fer: 'ferito', prop: 'proprietario', datadenuncia: 'data denuncia' };
const descrivi = k => k.replace(/^d_|^x_?/, '').split('_').map(t => { const m = t.match(/^([a-z]+?)(\d?)$/); return m && NOMI[m[1]] ? NOMI[m[1]] + (m[2] ? ' ' + m[2] : '') : t; }).join(' ');
function pagineCard() {
  return card('Pagine 2 e 3', ...[1, 2].map(p => { const n = p + 1, k = datiPagina(p), forza = !!S.d['sbarra' + n], barrata = forza || !k.length;
    return el('div', {}, el('label', {}, `Pagina ${n}: ${barrata ? 'BARRATA' : 'non barrata, perché contiene: ' + k.map(descrivi).join(', ')}`),
      k.length ? el('button', { onclick: () => { set('sbarra' + n, !forza); render(); } }, forza ? `Ripristina i dati di pagina ${n}` : `Barra comunque pagina ${n}`) : null); }),
    el('small', {}, 'Una pagina barrata esce senza i suoi dati, che restano salvati nell’app.'));
}
let tpl;
async function makePdf(signed, print) {
  tpl ||= await (await fetch('modulo.pdf')).arrayBuffer();
  const d = { ...S.d };
  for (const v of ['A','B']) { const n = CIRC.filter((_, i) => d[`${v}_circ${i + 1}`]).length; if (n) d[v + '_ncirc'] = String(n); d[`x${v}_targa`] ||= d[v + '_targa']; }
  const barra = pagineVuote();
  for (const p of barra) for (const k of datiPagina(p)) delete d[k];
  if (!barra.includes(1)) { d.d_localita ||= d.luogo; d.d_data ||= d.data; }
  if (barra.includes(2)) for (const v of ['A','B']) delete d[`x${v}_targa`];
  const img = { ...S.img, barra }; if (barra.includes(1)) delete img.firmaD; if (!signed) { delete img.firmaA; delete img.firmaB; delete img.firmaD; }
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
['Veicolo A', () => [card('I miei dati', el('small', {}, 'Compilali con calma, poi salvali: restano solo su questo telefono.'), el('div', { class: 'row' },
  el('button', { class: 'pri', onclick: () => { store.set('cid-profilo', Object.fromEntries(Object.entries(pick('A')).map(([k, v]) => ['A_' + k, v]))); alert('Profilo salvato'); } }, '💾 Salva profilo'),
  el('button', { onclick: () => { Object.assign(S.d, store.get('cid-profilo') || {}); changed(); render(); riparaEAvvisa(); } }, 'Ricarica'))), swapCard(), scanner('A'), vehicleFile('A'), summary('A'), ...vehicle('A'),
  (() => { const box = el('div', { id: 'qr' }); return card('Passa i miei dati con QR', el('button', { onclick: () => { try { qrcode.stringToBytes = s => Array.from(new TextEncoder().encode(s)); const q = qrcode(0, 'L'); q.addData(JSON.stringify({ cid: 1, v: pick('A') })); q.make(); box.innerHTML = q.createSvgTag({ cellSize: 4, margin: 16, scalable: true }); } catch { box.textContent = 'Troppi dati per un QR'; } } }, 'Mostra il mio QR'), box); })()]],
['Veicolo B', () => [card('Ha l’app?', fileBtn('📷 Fotografa il suo QR', async f => { try { const j = JSON.parse(await Scan.qr(f)); if (j.cid !== 1) throw 0; for (const [k] of ALL) { delete S.d['B_' + k]; if (typeof j.v[k] === 'string') S.d['B_' + k] = j.v[k]; } changed(); render(); alert('Dati importati: verificali.'); } catch { alert('QR non riconosciuto'); } })), scanner('B'), vehicleFile('B'), summary('B'), ...vehicle('B')]],
['Circostanze', () => [card('12. Circostanze', el('div', { class: 'circ' }, el('b', {}, 'A'), el('span'), el('b', {}, 'B')), ...CIRC.map((t, i) => el('div', { class: 'circ' }, toggle('A_circ' + (i + 1), String(i + 1)), el('span', {}, t), toggle('B_circ' + (i + 1), String(i + 1)))))]],
['Urto', () => [...['A','B'].flatMap(v => [impact(v), card('Danni visibili ' + v, ...fields(v + '_', [['danni1','Danni'],['danni2','Danni (segue)']]), field(v + '_osservazioni', '14. Osservazioni ' + v + ' (breve; usa il 🎤 della tastiera)'))])]],
['Grafico', () => [sketch()]],
['Retro', () => [card('Autorità', yesno('d_autorita', 'Intervenute?'), el('div', { class: 'row' }, ...[['d_cc','CC'],['d_ps','P.S.'],['d_vu','VV.UU.']].map(([k, l]) => { const b = toggle(k, l); const f = b.onclick; b.onclick = () => { f(); if (S.d[k]) S.d['x_' + k.slice(2)] = true; else delete S.d['x_' + k.slice(2)]; changed(); }; return b; })), field('d_comando', 'Comando di'), yesno('d_verbale', 'Redatto verbale?'), yesno('d_multe', 'Contravvenzioni?'), field('d_achi', 'A chi?'), field('d_perche', 'Perché?'),
    el('small', {}, 'Per il foglio “Altre informazioni”:'), yesno('x_autorita', 'C’è stato intervento dell’Autorità?')),
  ...[1,2,3].map(i => fold('Testimone ' + i, ...fields(`d_test${i}_`, [['nome','Nominativo'],['indirizzo','Indirizzo'],['tel','Telefono']]), yesno(`d_test${i}`, 'Trasportato sul veicolo assicurato?'))),
  ...[1,2,3].map(i => fold('Persona ferita ' + i, ...fields(`d_les${i}_`, [['nome','Cognome e nome'],['lesioni','Lesioni'],['indirizzo','Indirizzo'],['tel','Telefono']]), yesno(`d_les${i}`, 'Trasportata sul veicolo assicurato?'))),
  ...[1,2,3].map(i => fold('Cose / animali danneggiati ' + i, ...fields(`d_cose${i}_`, [['tipo','Tipo veicolo'],['targa','Targa'],['nome','Proprietario'],['indirizzo','Indirizzo'],['tel','Telefono']]))),
  ...['A','B'].map(v => fold('Altre informazioni ' + v,
    ...[1,2].flatMap(i => [el('h2', {}, 'Testimone ' + i), ...fields(`x${v}_test${i}_`, [['nome','Nome e cognome'],['cf','Codice fiscale'],['indirizzo','Indirizzo'],['tel','Telefono']])]),
    el('h2', {}, 'Proprietario (se diverso)'), ...fields(`x${v}_prop_`, [['nome','Nome / denominazione'],['indirizzo','Indirizzo'],['cap','CAP'],['prov','Provincia'],['nascita','Luogo e data di nascita'],['cf','CF / P.IVA']]),
    ...[1,2].flatMap(i => { const p = `x${v}_fer${i}_`, r = ['conducente','passeggero','pedone']; return [el('h2', {}, 'Ferito ' + i), el('div', { class: 'row' }, ...r.map(k => toggle(p + k, k, r.filter(o => o !== k).map(o => p + o)))), ...fields(p, [['nome','Nome e cognome'],['indirizzo','Indirizzo'],['nascita','Luogo e data di nascita'],['cf','Codice fiscale']]), yesno(`x${v}_fer${i}`, 'Ricovero al Pronto Soccorso?'), ...fields(p, [['ps','Nome Pronto Soccorso'],['comune','Comune']])]; }))),
  card('Dichiarazioni', field('d_descrizione', 'Descrizione del sinistro', true), field('d_altro', 'Altre cose danneggiate', true), ...fields('d_', [['danni','Ho subito danni materiali?'],['lesioni','Lesioni?'],['risarcimento','Intendo chiedere risarcimento?'],['datadenuncia','Data della denuncia']]))]],
['Anteprima', () => [missingCard(), pagineCard(), previewCard()]],
['Firme e PDF', () => [missingCard(), pagineCard(), card('', el('small', {}, 'Controllate i dati prima di firmare. Dopo la firma i dati restano bloccati finché non li sbloccate. La firma sul display potrebbe non essere accettata dalla compagnia: nel dubbio stampate e firmate a penna.')),
  signature('firmaA', 'Firma conducente A'), signature('firmaB', 'Firma conducente B'), signature('firmaD', 'Firma denuncia (retro, solo A)'),
  pdfBlock(true, 'PDF con firme', 'Con le firme fatte sul display. Campi ancora modificabili.'), pdfBlock(false, 'PDF da stampare', 'Riquadri firma vuoti, per firmare a penna.'),
  card('', el('button', { onclick: () => { if (confirm('Cancellare questo incidente? Restano il profilo e i tuoi documenti (A).')) { docs = docs.filter(d => d.v === 'A'); saveDocs(); S = blank(); Object.assign(S.d, store.get('cid-profilo') || {}); save(); step = 0; render(); } } }, '🗑️ Nuovo incidente'))]],
['⚙️ Opzioni', () => [card('❓ Guida', el('a', { class: 'btn', href: 'guida.html' }, 'Apri la guida')), swapCard(), shareAppCard(), sfondoCard(), backupCard(), deleteCard(), card('Informazioni', el('small', {}, 'CID facile – versione ' + APP_VERSION))]]
];
function render(top) {
  const y = scrollY; const visti = new Set(S.visti || []); visti.add(STEPS[step][0]); S.visti = [...visti]; save();
  $('#nav').replaceChildren(...STEPS.map(([n], i) => el('button', { class: i === step ? 'on' : visti.has(n) ? 'visto' : '', onclick: () => { step = i; render(true); } }, n)));
  const key = d => d.closest('.card')?.querySelector('h2,summary')?.textContent + '|' + d.querySelector('summary').textContent;
  const open = new Map([...document.querySelectorAll('details')].map(d => [key(d), d.open]));
  $('#main').replaceChildren(...STEPS[step][1]()); if (!top) document.querySelectorAll('details').forEach(d => { if (open.has(key(d))) d.open = open.get(key(d)); });
  lockBanner();
  $('#nav .on').scrollIntoView({ inline: 'center', block: 'nearest' }); scrollTo(0, top ? 0 : y);
}
$('#prev').onclick = () => { if (step) { step--; render(true); } };
$('#next').onclick = () => { if (step < STEPS.length - 1) { step++; render(true); } };
$('#ver').textContent = 'CID facile · v' + APP_VERSION;
applySfondo();
aggiornaImpatti();
blocca();
try { step = Math.min(STEPS.length - 1, +sessionStorage.getItem('cid-step') || 0); sessionStorage.removeItem('cid-step'); } catch {}
render(true);
{ const prima = JSON.stringify(S.d); completa('A'); completa('B'); stati(); if (prima !== JSON.stringify(S.d)) { changed(); render(); } }
loadDocs().then(() => { render(); riparaEAvvisa(); });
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
