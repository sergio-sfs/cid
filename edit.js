// Modifica direttamente dall'anteprima: si tocca una casella del modulo
const PAG = { w: 595 * 110 / 72, h: 842 * 110 / 72 };
// aree grafiche: [pagina, x, y, w, h, scheda]
const AREE = [[0, 29, 1018, 197, 110, 'Urto'], [0, 678, 1018, 197, 110, 'Urto'], [0, 238, 1029, 430, 149, 'Grafico'], [0, 368, 1198, 170, 42, 'Firme e PDF'], [1, 525, 1166, 340, 32, 'Firme e PDF']];
const COPPIE = ['cognome', 'nome', 'cf', 'indirizzo', 'stato', 'tel'];
// caselle calcolate che rimandano al dato di origine
const origine = k => k === 'd_localita' && !S.d.d_localita ? 'luogo' : k === 'd_data' && !S.d.d_data ? 'data' : /^x[AB]_targa$/.test(k) && !S.d[k] ? k[1] + '_targa' : k;
const caselle = p => [
  ...CID.T.filter(f => f[0] === p && !/_ncirc$/.test(f[1])).map(([, k, x0, x1, y, h]) => ({ k, box: [x0, y - h + 2, x1 - x0, h] })),
  ...CID.C.filter(f => f[0] === p).map(([, k, x, y, s]) => ({ k, box: [x, y, s, s], si: true }))];
function etichetta(k) {
  const fisse = { data: 'Data incidente', ora: 'Ora', luogo: 'Luogo', testimoni1: 'Testimoni (riga 1)', testimoni2: 'Testimoni (riga 2)' };
  if (fisse[k]) return fisse[k];
  const sn = { si: 'Sì', no: 'No' }, g = k.match(/^(feriti|altriveicoli|altrioggetti)_(si|no)$/);
  if (g) return { feriti: 'Feriti', altriveicoli: 'Danni ad altri veicoli', altrioggetti: 'Danni a oggetti' }[g[1]] + ': ' + sn[g[2]];
  const m = k.match(/^([AB])_(.*)$/); if (!m) return (k.startsWith('d_') ? 'Denuncia: ' : 'Altre informazioni ' + (k[1] === '_' ? '' : k[1] + ': ')) + descrivi(k);
  const [, v, n] = m, c = n.match(/^circ(\d+)$/); if (c) return `${v} – circostanza ${c[1]}: ${CIRC[c[1] - 1]}`;
  if (/^kasko_/.test(n)) return `${v} – polizza copre i danni al proprio veicolo: ${sn[n.slice(6)]}`;
  const campo = ALL.find(a => a[0] === n)?.[1] || { danni1: 'Danni visibili', danni2: 'Danni visibili (segue)', osservazioni: 'Osservazioni' }[n] || n;
  return `${v} – ${campo}${n.startsWith('c_') ? ' (conducente)' : n.startsWith('ag_') ? '' : COPPIE.includes(n) || n === 'cap' ? ' (contraente)' : ''}`;
}
function alterna(k) {
  const on = !S.d[k], m = k.match(/^(.*)_(si|no)$/), r = k.match(/^(x[AB]_fer\d_)(conducente|passeggero|pedone)$/);
  if (on && m) delete S.d[`${m[1]}_${m[2] === 'si' ? 'no' : 'si'}`];
  if (on && r) for (const o of ['conducente', 'passeggero', 'pedone']) delete S.d[r[1] + o];
  if (on) S.d[k] = true; else delete S.d[k];
  const aut = k.match(/^d_(cc|ps|vu)$/); if (aut) { if (on) S.d['x_' + aut[1]] = true; else delete S.d['x_' + aut[1]]; }
}
// altre caselle con lo stesso contenuto (contraente / conducente)
function collegate(k) {
  const m = k.match(/^([AB])_(c_)?(.+)$/); if (!m || !COPPIE.includes(m[3]) || !S.d[k]) return [];
  const altra = `${m[1]}_${m[2] ? '' : 'c_'}${m[3]}`; return S.d[altra] === S.d[k] || !S.d[altra] ? [altra] : [];
}
function editor(pagina, indice, fatto) {
  document.querySelector('#ed')?.remove();
  const lista = caselle(pagina).sort((a, b) => a.box[0] - b.box[0] || a.box[1] - b.box[1]);
  const f = lista[indice(lista)], i = lista.indexOf(f), k = origine(f.k), chiudi = () => $('#ed').remove();
  const vai = d => editor(pagina, l => (i + d + l.length) % l.length, fatto);
  let corpo, salva, extra = [];
  if (f.si) { corpo = el('div', {}, S.d[k] ? '☒ Casella barrata' : '☐ Casella vuota'); salva = () => alterna(k); }
  else {
    const area = /^d_(descrizione|altro)$/.test(k); corpo = el(area ? 'textarea' : 'input', area ? { rows: 5 } : {}); corpo.value = S.d[k] || '';
    extra = collegate(k).map(o => { const c = el('input', { type: 'checkbox', style: 'width:auto' }); c.checked = true; return [o, c]; });
    salva = () => { const v = corpo.value.trim(); for (const key of [k, ...extra.filter(([, c]) => c.checked).map(([o]) => o)]) { if (v) S.d[key] = v; else delete S.d[key]; } };
  }
  document.body.append(el('div', { id: 'ed' }, el('div', { class: 'card' }, el('h2', {}, etichetta(k)), corpo,
    ...extra.map(([o, c]) => el('label', {}, c, ' Aggiorna anche: ' + etichetta(o))),
    el('div', { class: 'row' }, el('button', { onclick: () => vai(-1) }, '‹ Casella'), el('button', { onclick: () => vai(1) }, 'Casella ›')),
    el('div', { class: 'row' }, el('button', { onclick: chiudi }, 'Annulla'), el('button', { class: 'pri', onclick: () => { salva(); chiudi(); changed(); fatto(); } }, f.si ? (S.d[k] ? 'Togli la croce' : 'Metti la croce') : 'Salva')))));
}
// tocco sull'immagine di una pagina: sceglie la casella più vicina
function toccaPagina(e, pagina, fatto) {
  const r = e.currentTarget.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * PAG.w, y = (e.clientY - r.top) / r.height * PAG.h;
  const area = AREE.find(([p, a, b, w, h]) => p === pagina && x >= a && x <= a + w && y >= b && y <= b + h);
  if (area) { step = STEPS.findIndex(s => s[0] === area[5]); return render(true); }
  if (pagina > 2) return;
  const dist = ({ box: [a, b, w, h] }) => Math.hypot(Math.max(a - x, 0, x - a - w), Math.max(b - y, 0, y - b - h));
  const vicina = l => l.reduce((m, c, i) => dist(c) < dist(l[m]) ? i : m, 0), l = caselle(pagina);
  if (Math.min(...l.map(dist)) < 40) editor(pagina, vicina, fatto);
}
