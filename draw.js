// Punto d'urto e grafico dell'incidente
function pointer(c, down, move) {
  let on = false, up;
  const pos = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height]; };
  c.onpointerdown = e => { on = true; c.setPointerCapture(e.pointerId); up = down(pos(e)); };
  c.onpointermove = e => on && move && move(pos(e));
  c.onpointerup = c.onpointercancel = () => { if (on) { on = false; up && up(); } };
}
function freccia(x, da, a, colore, spessore, punta) {
  const g = Math.atan2(a[1] - da[1], a[0] - da[0]); x.strokeStyle = x.fillStyle = colore; x.lineWidth = spessore; x.lineCap = 'round';
  x.beginPath(); x.moveTo(...da); x.lineTo(a[0] - punta * .7 * Math.cos(g), a[1] - punta * .7 * Math.sin(g)); x.stroke();
  x.beginPath(); x.moveTo(...a); for (const s of [-.45, .45]) x.lineTo(a[0] - punta * Math.cos(g + s), a[1] - punta * Math.sin(g + s)); x.fill();
}

/* ---- punto d'urto ---- */
const sil = new Image(); sil.src = 'sagome.png';
// finestre di zoom nel sistema 591x294 delle tre sagome
const SIL_H = 342;
function creaImpatto(v) {
  const p = S.impact[v]; if (!p) return delete S.img['impact' + v];
  const o = el('canvas', { width: 1182, height: SIL_H * 2 }), y = o.getContext('2d'); y.scale(2, 2); freccia(y, [p[2], p[3]], [p[0], p[1]], '#d00', 6, 24); S.img['impact' + v] = o.toDataURL();
}
// frecce salvate con le sagome precedenti (più basse)
function aggiornaImpatti() { for (const v of ['A','B']) { const p = S.impact[v]; if (p && p[4] !== 2) { p[1] += 48; p[3] += 48; p[4] = 2; creaImpatto(v); save(); } } }
const ZOOM = { auto: [150, 216], moto: [15, 190], furgone: [330, 216], tutti: [0, 591] }, vista = { A: 'auto', B: 'auto' };
function impact(v) {
  const c = el('canvas'), x = c.getContext('2d');
  // S.impact[v] = [punta x, punta y, coda x, coda y, versione sagome]
  const draw = () => { const [x0, w] = ZOOM[vista[v]]; c.width = w * 4; c.height = SIL_H * 4; x.setTransform(4, 0, 0, 4, -x0 * 4, 0); x.clearRect(x0, 0, w, SIL_H); if (sil.complete) x.drawImage(sil, 0, 0, 591, SIL_H);
    const p = S.impact[v]; if (p) freccia(x, [p[2], p[3]], [p[0], p[1]], '#d00', 6, 24); };
  const commit = () => { creaImpatto(v); draw(); changed(); };
  const toLocal = p => { const [x0, w] = ZOOM[vista[v]]; return [x0 + p[0] * w / c.width, p[1] * SIL_H / c.height]; };
  let start, moved;
  pointer(c, p => { start = toLocal(p); moved = false;
    return () => { if (!moved) { const q = S.impact[v], dx = q ? q[2] - q[0] : -60, dy = q ? q[3] - q[1] : 0; S.impact[v] = [start[0], start[1], start[0] + dx, start[1] + dy, 2]; } commit(); }; },
    p => { const q = toLocal(p); if (moved || Math.hypot(q[0] - start[0], q[1] - start[1]) > 8) { moved = true; S.impact[v] = [q[0], q[1], start[0], start[1], 2]; draw(); } });
  const ruota = g => { const p = S.impact[v]; if (!p) return alert('Prima tocca il punto d’urto'); const r = g * Math.PI / 180, dx = p[2] - p[0], dy = p[3] - p[1];
    p[2] = p[0] + dx * Math.cos(r) - dy * Math.sin(r); p[3] = p[1] + dx * Math.sin(r) + dy * Math.cos(r); commit(); };
  const tabs = el('div', { class: 'row' }, ...Object.keys(ZOOM).map(n => el('button', { class: n === vista[v] ? 'on' : '', onclick: e => { vista[v] = n; [...tabs.children].forEach(b => b.className = ''); e.target.className = 'on'; draw(); } }, n)));
  draw(); if (!sil.complete) sil.addEventListener('load', draw);
  return card('Punto d’urto ' + v, el('small', {}, 'Tocca il punto colpito, poi ruota la freccia. Oppure trascina: dalla coda alla punta.'), tabs, el('div', { style: 'margin-top:8px' }, c),
    el('div', { class: 'row' }, el('button', { onclick: () => ruota(-45) }, '⟲ Ruota'), el('button', { onclick: () => ruota(45) }, 'Ruota ⟳'),
      el('button', { onclick: () => { delete S.impact[v]; commit(); } }, '🗑️ Cancella freccia')));
}

/* ---- grafico ---- */
const STRADE = ['incrocio', 'incrocio con strisce', 'a T', 'bivio a Y', 'rettilineo', 'senso unico', 'tre corsie', 'curva a destra', 'curva a sinistra', 'rotatoria', 'immissione', 'parcheggio', 'passo carraio', 'vuoto'];
const OGGETTI = { stop: '🛑 Stop', precedenza: '🔻 Precedenza', semaforo: '🚦 Semaforo', pedone: '🚶 Pedone', bici: '🚲 Bici', ostacolo: '⚠️ Ostacolo', albero: '🌳 Albero', urto: '💥 Urto', terzo: 'C Altro veicolo' };
const SIMBOLI = { stop: '🛑', precedenza: '🔻', semaforo: '🚦', pedone: '🚶', bici: '🚲', ostacolo: '⚠️', albero: '🌳', urto: '💥' };
const MEZZI = ['auto', 'moto', 'furgone', 'camion'];
// [strada, A(x,y,gradi), B, frecce]
const SCENARI = {
  'Tamponamento': ['rettilineo', [330, 180, 0], [440, 180, 0], [[[180, 180], [270, 180]]]],
  'Scontro frontale': ['rettilineo', [375, 155, 0], [480, 148, 180], [[[210, 180], [300, 175]], [[660, 120], [560, 125]]]],
  'Mancata precedenza': ['incrocio', [370, 180, 0], [430, 112, 90], [[[180, 180], [290, 180]], [[400, 10], [400, 65]]]],
  'Svolta a sinistra': ['incrocio', [410, 160, -35], [500, 120, 180], [[[220, 180], [330, 180]], [[690, 120], [580, 120]]]],
  'Svolta a destra': ['incrocio', [385, 200, 40], [320, 245, -20], [[[180, 180], [300, 180]]]],
  'Cambio corsia': ['tre corsie', [360, 165, -20], [430, 130, 0], [[[200, 190], [290, 188]], [[260, 125], [350, 128]]]],
  'Sorpasso': ['rettilineo', [400, 135, 15], [440, 178, 0], [[[240, 115], [330, 117]], [[300, 182], [370, 180]]]],
  'Rotatoria': ['rotatoria', [320, 180, 0], [380, 215, 125], [[[170, 180], [255, 180]]]],
  'Immissione': ['immissione', [400, 200, -25], [470, 175, 0], [[[250, 270], [330, 232]], [[270, 175], [380, 175]]]],
  'Uscita parcheggio': ['parcheggio', [350, 195, -90], [270, 140, 0], [[[350, 270], [350, 240]], [[110, 140], [200, 140]]]],
  'Retromarcia': ['parcheggio', [400, 170, 90], [400, 105, 0], [[[440, 235], [440, 165]]]],
  'Portiera aperta': ['rettilineo', [380, 235, 0], [350, 188, 10], [[[190, 175], [280, 178]]]],
  'Uscita passo carraio': ['passo carraio', [430, 200, -90], [350, 175, 0], [[[430, 290], [430, 250]], [[180, 175], [280, 175]]]]
};
const nuovoGrafico = () => ({ road: 'incrocio', cars: { A: { x: 330, y: 180, a: 0, m: 'auto' }, B: { x: 430, y: 80, a: 90, m: 'auto' } }, lines: [], arrows: [], items: [], texts: [], log: [], used: false });
function disegnaStrada(x, tipo) {
  const G = '#d9d9d9', fill = (...r) => { x.fillStyle = G; x.fillRect(...r); }, linea = (pts, tratto, colore = '#666', w = 3) => { x.setLineDash(tratto ? [18, 14] : []); x.strokeStyle = colore; x.lineWidth = w; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.stroke(); x.setLineDash([]); };
  const assi = (da, a) => linea([[da, 150], [a, 150]], true);
  if (tipo === 'vuoto') return;
  if (tipo.startsWith('curva')) { const giu = tipo.endsWith('destra'); x.beginPath(); x.moveTo(0, giu ? 90 : 210); x.quadraticCurveTo(480, giu ? 90 : 210, 640, giu ? 298 : 0); x.strokeStyle = G; x.lineWidth = 120; x.stroke();
    x.beginPath(); x.moveTo(0, giu ? 90 : 210); x.quadraticCurveTo(480, giu ? 90 : 210, 640, giu ? 298 : 0); x.setLineDash([18, 14]); x.strokeStyle = '#666'; x.lineWidth = 3; x.stroke(); x.setLineDash([]); return; }
  if (tipo === 'tre corsie') { fill(0, 60, 860, 180); linea([[0, 120], [860, 120]], true); linea([[0, 180], [860, 180]], true); return; }
  if (tipo === 'parcheggio') { fill(0, 0, 860, 298); for (let i = 130; i <= 760; i += 90) { linea([[i, 0], [i, 80]], false, '#fff', 5); linea([[i, 218], [i, 298]], false, '#fff', 5); } return; }
  fill(0, 90, 860, 120);
  if (tipo.startsWith('incrocio')) { fill(370, 0, 120, 298); assi(0, 360); assi(500, 860); linea([[430, 0], [430, 80]], true); linea([[430, 220], [430, 298]], true);
    if (tipo.endsWith('strisce')) for (let i = 98; i < 205; i += 24) { x.fillStyle = '#fff'; x.fillRect(320, i, 40, 12); x.fillRect(500, i, 40, 12); } }
  else if (tipo === 'a T') { fill(370, 150, 120, 148); assi(0, 860); linea([[430, 220], [430, 298]], true); }
  else if (tipo === 'bivio a Y') { x.strokeStyle = G; x.lineWidth = 100; x.beginPath(); x.moveTo(380, 150); x.lineTo(720, -20); x.stroke(); assi(0, 860); linea([[420, 130], [700, -10]], true); }
  else if (tipo === 'rotatoria') { fill(370, 0, 120, 298); x.fillStyle = G; x.beginPath(); x.arc(430, 150, 140, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(430, 150, 50, 0, 7); x.fill(); x.strokeStyle = '#555'; x.lineWidth = 4; x.stroke(); assi(0, 285); assi(575, 860); }
  else if (tipo === 'immissione') { x.strokeStyle = G; x.lineWidth = 70; x.beginPath(); x.moveTo(190, 310); x.lineTo(470, 180); x.stroke(); assi(0, 860); }
  else if (tipo === 'senso unico') { for (let i = 120; i < 860; i += 260) freccia(x, [i, 150], [i + 80, 150], '#fff', 8, 28); }
  else if (tipo === 'passo carraio') { fill(390, 210, 80, 88); assi(0, 860); linea([[0, 210], [390, 210], [390, 298]], false, '#333', 5); linea([[860, 210], [470, 210], [470, 298]], false, '#333', 5); }
  else assi(0, 860);
}
function mezzo(x, n, car) {
  const [l, w] = { auto: [96, 46], moto: [66, 20], furgone: [112, 50], camion: [150, 52] }[car.m] || [96, 46];
  x.save(); x.translate(car.x, car.y); x.rotate(car.a * Math.PI / 180); x.fillStyle = { A: '#5aaae0', B: '#eeea00' }[n]; x.strokeStyle = '#000'; x.lineWidth = 3;
  x.beginPath(); x.moveTo(-l / 2, -w / 2); x.lineTo(l / 2 - 20, -w / 2); x.lineTo(l / 2, 0); x.lineTo(l / 2 - 20, w / 2); x.lineTo(-l / 2, w / 2); x.closePath(); x.fill(); x.stroke();
  if (car.m === 'camion') { x.beginPath(); x.moveTo(l / 2 - 48, -w / 2); x.lineTo(l / 2 - 48, w / 2); x.stroke(); }
  x.rotate(-car.a * Math.PI / 180); x.fillStyle = '#000'; x.font = `bold ${car.m === 'moto' ? 22 : 28}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, 0, 1); x.restore();
}
function scena(x, K) {
  x.fillStyle = '#fff'; x.fillRect(0, 0, 860, 298); disegnaStrada(x, K.road);
  x.strokeStyle = '#111'; x.lineWidth = 4; x.lineCap = 'round'; for (const l of K.lines) { x.beginPath(); l.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.stroke(); }
  for (const [da, a] of K.arrows || []) freccia(x, da, a, '#111', 5, 20);
  for (const n of ['A', 'B']) mezzo(x, n, K.cars[n]);
  x.textAlign = 'center'; x.textBaseline = 'middle'; for (const o of K.items || []) { x.fillStyle = '#000'; if (o.k === 'terzo') mezzo(x, 'C', { x: o.x, y: o.y, a: o.a || 0, m: 'auto' }); else { x.font = '40px sans-serif'; x.fillText(SIMBOLI[o.k] || '?', o.x, o.y); } }
  x.fillStyle = '#000'; x.font = 'bold 22px sans-serif'; for (const t of K.texts) x.fillText(t.t, t.x, t.y);
}
function ridisegnaGrafico(c) { c.width = 860; c.height = 298; scena(c.getContext('2d'), S.sketch); return c.toDataURL(); }
let mode = 'muovi', sel = 'A', zoomG = 1;
function sketch() {
  const K = S.sketch; K.arrows ||= []; K.items ||= []; K.log ||= [];
  const c = el('canvas', { width: 860, height: 298 }), x = c.getContext('2d'), info = el('small');
  const trova = o => typeof o === 'string' ? K.cars[o] : K.items.includes(o) ? o : null;
  const draw = (pulito) => {
    scena(x, K);
    const s = trova(sel); if (!pulito && s) { x.strokeStyle = '#d00'; x.lineWidth = 3; x.setLineDash([8, 6]); x.beginPath(); x.arc(s.x, s.y, 62, 0, 7); x.stroke(); x.setLineDash([]); }
    info.textContent = 'Selezionato: ' + (typeof sel === 'string' ? 'veicolo ' + sel : s ? OGGETTI[s.k] : 'nessuno');
  };
  const done = () => { K.used = true; draw(true); S.img.grafico = c.toDataURL(); draw(); changed(); };
  let drag, line, from;
  pointer(c, p => {
    if (mode === 'penna') { line = [p]; K.lines.push(line); K.log.push('lines'); return done; }
    if (mode === 'freccia') { from = p; line = null; return () => { if (line) done(); }; }
    if (mode === 'testo') { const t = prompt('Testo (via, segnale…)'); if (t) { K.texts.push({ t, x: p[0], y: p[1] }); K.log.push('texts'); done(); } return; }
    const near = o => Math.hypot(o.x - p[0], o.y - p[1]) < 55;
    drag = [...K.items].reverse().find(near) || null; const car = Object.keys(K.cars).find(n => near(K.cars[n]));
    if (drag) sel = drag; else if (car) { sel = car; drag = K.cars[car]; } draw(); return drag ? done : null;
  }, p => {
    if (mode === 'penna') line.push(p);
    else if (mode === 'freccia') { if (Math.hypot(p[0] - from[0], p[1] - from[1]) < 15) return; if (!line) { line = [from, p]; K.arrows.push(line); K.log.push('arrows'); } else line[1] = p; }
    else if (drag) { drag.x = Math.max(0, Math.min(860, p[0])); drag.y = Math.max(0, Math.min(298, p[1])); } else return;
    draw();
  });
  const select = (opts, val, fn) => { const s = el('select', {}, ...opts.map(([v, l]) => el('option', { value: v }, l))); s.value = val; s.onchange = () => fn(s.value); return s; };
  const scen = select([['', '— scegli una situazione —'], ...Object.keys(SCENARI).map(n => [n, n])], '', n => { if (!n || (K.used && !confirm('Sostituire il grafico attuale con lo scenario?'))) return;
    const [road, a, b, fr] = SCENARI[n]; Object.assign(K, nuovoGrafico(), { road }); for (const [v, q] of [['A', a], ['B', b]]) Object.assign(K.cars[v], { x: q[0], y: q[1], a: q[2] });
    K.arrows = structuredClone(fr); sel = 'A'; done(); render(); });
  const modes = el('div', { class: 'row' }, ...['muovi', 'freccia', 'penna', 'testo'].map(m => el('button', { class: m === mode ? 'on' : '', onclick: e => { mode = m; [...modes.children].forEach(b => b.className = ''); e.target.className = 'on'; } }, m)));
  const ruota = g => { const s = trova(sel); if (s) { s.a = ((s.a || 0) + g + 360) % 360; done(); } };
  c.style.width = zoomG * 100 + '%';
  const box = el('div', { style: 'overflow:hidden;margin-top:8px' }, c), slider = el('input', { type: 'range', min: 0, max: 100, value: 50 });
  slider.oninput = () => box.scrollLeft = (box.scrollWidth - box.clientWidth) * slider.value / 100; slider.hidden = zoomG === 1;
  if (zoomG > 1) setTimeout(() => slider.oninput());
  draw();
  return card('13. Grafico', el('label', {}, 'Situazioni pronte'), scen, el('label', {}, 'Strada'), select(STRADE.map(s => [s, s]), K.road, v => { K.road = v; done(); }),
    modes, box, slider, el('button', { onclick: () => { zoomG = zoomG === 1 ? 2 : 1; render(); } }, zoomG === 1 ? '🔍 Ingrandisci' : '🔍 Riduci'), ' ', info,
    el('div', { class: 'row' }, el('button', { onclick: () => ruota(-15) }, '⟲ Ruota'), el('button', { onclick: () => ruota(15) }, 'Ruota ⟳'),
      el('button', { onclick: () => { if (!K.items.includes(sel)) return alert('A e B non si eliminano: tocca prima un oggetto aggiunto'); K.items.splice(K.items.indexOf(sel), 1); sel = 'A'; done(); } }, '🗑️ Oggetto')),
    ...['A', 'B'].map(v => el('div', {}, el('label', {}, 'Tipo veicolo ' + v), select(MEZZI.map(m => [m, m]), K.cars[v].m || 'auto', m => { K.cars[v].m = m; sel = v; done(); }))),
    el('label', {}, 'Aggiungi (poi trascina)'), select([['', '— oggetto —'], ...Object.entries(OGGETTI)], '', k => { if (!k) return; const o = { k, x: 200 + (K.items.length % 6) * 55, y: 45, a: 0 }; K.items.push(o); sel = o; mode = 'muovi'; done(); render(); }),
    el('div', { class: 'row' }, el('button', { onclick: () => { const k = K.log.pop(); if (k) K[k].pop(); else K.arrows.pop() || K.lines.pop() || K.texts.pop(); done(); } }, '↶ Annulla tratto'),
      el('button', { class: 'pri', onclick: () => { done(); alert('Grafico inserito nel modulo'); } }, '✓ Inserisci'),
      el('button', { onclick: () => { if (!confirm('Svuotare il grafico?')) return; Object.assign(K, nuovoGrafico()); sel = 'A'; delete S.img.grafico; changed(); render(); } }, 'Svuota')));
}
