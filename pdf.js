// Mappa campi: coordinate in pixel del modulo a 110 dpi
(function (root) {
const K = 72 / 110;
const T = [], C = []; // testo: [pagina,nome,x0,x1,base,altezza] ; caselle: [pagina,nome,x,y,lato]
const t = (p, n, x0, x1, y, h = 16) => T.push([p, n, x0, x1, y, h]);
const c = (p, n, x, y, s = 18) => C.push([p, n, x, y, s]);

t(0,'data',31,186,98,18); t(0,'ora',193,244,98,18); t(0,'luogo',253,664,99,18);
c(0,'feriti_no',713,81); c(0,'feriti_si',823,81);
c(0,'altriveicoli_no',75,136); c(0,'altriveicoli_si',129,136); c(0,'altrioggetti_no',217,136); c(0,'altrioggetti_si',272,136);
t(0,'testimoni1',352,873,134); t(0,'testimoni2',352,873,153);
for (const [v, d] of [['A', 0], ['B', 561]]) {
  const f = (n, x0, x1, y, h) => t(0, v + '_' + n, x0 + d, x1 + d, y, h);
  f('cognome',89,315,245); f('nome',67,315,264); f('cf',144,315,282); f('indirizzo',29,315,319); f('cap',68,150,337); f('stato',192,315,337); f('tel',121,315,355);
  f('marca',31,170,445); f('targa',31,170,482); f('statoimm',31,170,517); f('rim_targa',175,313,482); f('rim_statoimm',175,313,517);
  f('compagnia',126,315,557); f('polizza',108,315,576); f('cartaverde',134,315,594); f('valido_dal',92,194,630); f('valido_al',212,315,630);
  f('ag_nome',126,315,684); f('ag_indirizzo',85,315,703); f('ag_indirizzo2',29,153,721); f('ag_stato',193,315,721); f('ag_tel',121,315,739);
  c(0,v+'_kasko_no',185+d,760); c(0,v+'_kasko_si',261+d,760);
  f('c_cognome',89,315,813); f('c_nome',67,315,832); f('c_nascita',119,315,851); f('c_cf',120,315,869); f('c_indirizzo',29,315,905); f('c_indirizzo2',29,150,924); f('c_stato',192,315,924);
  f('c_tel',121,315,942); f('patente',92,315,961); f('categoria',124,152,979); f('patente_scad',230,315,979);
  t(0,v+'_danni1',v==='A'?31:680,v==='A'?225:874,1160); t(0,v+'_danni2',v==='A'?31:680,v==='A'?225:874,1179); f('osservazioni',29,314,1215,14);
}
for (let i = 1; i <= 17; i++) { const y = 246 + (i - 1) * 36.67; c(0,'A_circ'+i,319,y); c(0,'B_circ'+i,567,y); }
t(0,'A_ncirc',319,337,905); t(0,'B_ncirc',567,585,905);

// retro: denuncia
t(1,'d_localita',43,233,423); t(1,'d_comando',510,687,423); t(1,'d_data',43,233,456);
[['d_autorita_si',346],['d_autorita_no',376],['d_cc',408],['d_ps',441],['d_vu',478],['d_verbale_si',814],['d_verbale_no',844]].forEach(([n,x],i) => c(1,n,[349,379,411,445,481,817,847][i],413,12));
c(1,'d_multe_si',349,446,11); c(1,'d_multe_no',379,446,11); t(1,'d_achi',403,593,456); t(1,'d_perche',598,865,456);
[501,529,556].forEach((y,i) => { const n='d_test'+(i+1)+'_'; t(1,n+'nome',88,372,y); t(1,n+'indirizzo',378,705,y); t(1,n+'tel',711,805,y); c(1,n+'si',808,y-16,10); c(1,n+'no',838,y-16,10); });
[621,653,684].forEach((y,i) => { const n='d_les'+(i+1)+'_'; t(1,n+'nome',70,294,y); t(1,n+'lesioni',299,465,y); t(1,n+'indirizzo',471,727,y); t(1,n+'tel',733,805,y); c(1,n+'si',808,y-17,10); c(1,n+'no',838,y-17,10); });
[739,766,797].forEach((y,i) => { const n='d_cose'+(i+1)+'_'; t(1,n+'tipo',88,183,y); t(1,n+'targa',189,281,y); t(1,n+'nome',287,508,y); t(1,n+'indirizzo',514,796,y); t(1,n+'tel',802,865,y); });
t(1,'d_altro',70,865,878,76); t(1,'d_descrizione',41,867,1062,155);
t(1,'d_danni',292,406,1083); t(1,'d_lesioni',474,575,1083); t(1,'d_risarcimento',41,867,1117); t(1,'d_datadenuncia',393,580,1156);

// altre informazioni
c(2,'x_autorita_si',271,66); c(2,'x_autorita_no',336,66); c(2,'x_cc',682,66); c(2,'x_ps',760,66); c(2,'x_vu',856,66);
for (const [v, d] of [['A', 0], ['B', 429]]) {
  const f = (n, x0, x1, y) => t(2, 'x' + v + '_' + n, x0 + d, x1 + d, y);
  f('targa',81,446,190);
  [0,110].forEach((o,i) => { const n='test'+(i+1)+'_'; f(n+'nome',138,446,264+o); f(n+'cf',119,446,282+o); f(n+'indirizzo',87,446,300+o); f(n+'tel',274,446,318+o); });
  f('prop_nome',290,446,484); f('prop_nome2',29,446,501); f('prop_indirizzo',227,446,538); f('prop_cap',69,187,593); f('prop_prov',253,446,593); f('prop_nascita',173,446,630); f('prop_cf',181,446,666);
  [0,293].forEach((o,i) => { const n='fer'+(i+1)+'_', k='x'+v+'_'+n;
    c(2,k+'conducente',114+d,704+o); c(2,k+'passeggero',268+d,704+o); c(2,k+'pedone',400+d,704+o);
    f(n+'nome',138,446,758+o); f(n+'indirizzo',227,446,813+o); f(n+'nascita',172,446,849+o); f(n+'cf',119,446,886+o);
    c(2,k+'si',230+d,906+o); c(2,k+'no',305+d,906+o); f(n+'ps',168,446,941+o); f(n+'comune',85,446,959+o); });
}

// images: {impactA, impactB, grafico, firmaA, firmaB, firmaD} come dataURL PNG
async function build(PDFLib, template, data = {}, images = {}) {
  const { PDFDocument, StandardFonts, rgb } = PDFLib;
  const doc = await PDFDocument.load(template), pages = doc.getPages(), form = doc.getForm();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const clean = s => Array.from(String(s ?? '').replace(/[’‘]/g, "'").replace(/[“”]/g, '"')).map(ch => { if (ch === '\n') return ch; try { font.encodeText(ch); return ch; } catch { return '?'; } }).join('');
  const H = pages[0].getHeight();
  const box = (x, y, w, h) => ({ x: x * K, y: H - (y + h) * K, width: w * K, height: h * K });
  const img = async (key, p, x, y, w, h) => { if (!images[key]) return; const im = await doc.embedPng(images[key]); const b = box(x, y, w, h), s = im.scaleToFit(b.width, b.height);
    pages[p].drawImage(im, { x: b.x + (b.width - s.width) / 2, y: b.y + (b.height - s.height) / 2, width: s.width, height: s.height }); };
  for (const p of images.barra || []) { const { width, height } = pages[p].getSize(); pages[p].drawLine({ start: { x: 25, y: 25 }, end: { x: width - 25, y: height - 25 }, thickness: 2, color: rgb(0, 0, 0) }); }
  await img('impactA',0,29,1014,197,114); await img('impactB',0,678,1014,197,114); await img('grafico',0,238,1029,430,149);
  await img('firmaA',0,368,1198,83,42); await img('firmaB',0,457,1198,81,42); await img('firmaD',1,525,1166,340,32);
  for (const [p, n, x0, x1, y, h] of T) {
    const f = form.createTextField(n), multi = h > 20; let v = clean(data[n]); if (!multi) v = v.replace(/\n/g, ' ');
    if (multi) f.enableMultiline();
    f.addToPage(pages[p], { ...box(x0, y - h + 2, x1 - x0, h), borderWidth: 0, backgroundColor: undefined, borderColor: undefined, textColor: rgb(0, 0, .35), font });
    let size = multi ? 9 : 9; const w = (x1 - x0) * K - 3;
    if (!multi) while (size > 4 && font.widthOfTextAtSize(v, size) > w) size -= .5;
    f.setFontSize(size); if (v) f.setText(v);
  }
  for (const [p, n, x, y, s] of C) {
    const f = form.createCheckBox(n);
    f.addToPage(pages[p], { ...box(x, y, s, s), borderWidth: 0, backgroundColor: undefined, borderColor: undefined, textColor: rgb(0, 0, .35) });
    if (data[n]) f.check();
  }
  // sfondo e bordo trasparenti, per non coprire il modulo
  for (const f of form.getFields()) { for (const w of f.acroField.getWidgets()) { const m = w.getAppearanceCharacteristics(); m?.dict.delete(PDFLib.PDFName.of('BG')); m?.dict.delete(PDFLib.PDFName.of('BC')); } form.markFieldAsDirty(f.ref); }
  form.updateFieldAppearances(font);
  return doc.save();
}
root.CID = { build, T, C };
if (typeof module !== 'undefined') module.exports = root.CID;
})(typeof window !== 'undefined' ? window : globalThis);
