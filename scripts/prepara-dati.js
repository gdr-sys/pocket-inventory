/* Pocket Inventory — prepara data/oggetti-2014.json e data/oggetti-2024.json
   dai dati SRD in italiano di Pocket GM Screen (../dm-toolkit/data).
   Uso: node scripts/prepara-dati.js
   Ogni oggetto esce in una forma unica:
     id, nome, cat (magico|arma|armatura|scudo|equip|strumento|cavalcatura|veicolo), sotto, tipo,
     rarita (comune|non_comune|raro|molto_raro|leggendario|artefatto|variabile), rarita_testo,
     sintonia (false | true | "con un mago…"), descrizione, tabelle [{titolo, colonne, righe}],
     danni, proprieta, padronanza, ca, forza, furtivita, peso, costo, velocita, capacita,
     equipaggio, passeggeri, carico, pf, soglia, caratteristica, prezzo (mo, solo magici),
     base {tipo, ammessi[]}, bonus (true se esiste in +1/+2/+3), cariche
*/
const fs = require('fs');
const path = require('path');
const SRC = path.join(__dirname, '..', '..', 'dm-toolkit', 'data');
const OUT = path.join(__dirname, '..', 'data');
const leggi = (f) => JSON.parse(fs.readFileSync(path.join(SRC, f), 'utf8'));
const EXTRA = JSON.parse(fs.readFileSync(path.join(__dirname, 'descrizioni-extra.json'), 'utf8'));

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, "'").trim();

// ── Accenti mancanti e piccoli difetti di estrazione ──
const ACCENTI = {
  puo: 'può', Puo: 'Può', velocita: 'velocità', Velocita: 'Velocità', capacita: 'capacità', Capacita: 'Capacità',
  proprieta: 'proprietà', Proprieta: 'Proprietà', quantita: 'quantità', Quantita: 'Quantità', meta: 'metà', piu: 'più', Piu: 'Più',
  disponibilita: 'disponibilità', Disponibilita: 'Disponibilità', furtivita: 'furtività', Furtivita: 'Furtività',
  affinche: 'affinché', perche: 'perché', Perche: 'Perché', cosi: 'così', Cosi: 'Così', gia: 'già', rarita: 'rarità', Rarita: 'Rarità',
  citta: 'città', modalita: 'modalità', abilita: 'abilità', Abilita: 'Abilità', attivita: 'attività', possibilita: 'possibilità',
  Armastura: 'Armatura', unita: 'unità', identita: 'identità', volonta: 'volontà', qualita: 'qualità', difficolta: 'difficoltà', eta: 'età',
  finche: 'finché', poiche: 'poiché', nonche: 'nonché', benche: 'benché', sara: 'sarà', avra: 'avrà', potra: 'potrà', dovra: 'dovrà',
};
const ripulisci = (s) => {
  if (s == null) return s;
  let t = String(s);
  t = t.replace(/\b([A-Za-z]+)\b/g, (w) => ACCENTI[w] || w);
  t = t.replace(/(?<!\p{L})(\p{L}{2,})-(\p{Ll}{2,})(?!\p{L})/gu, (m, a, b) => (/^(anti|semi|non|mezzo|ex)$/i.test(a) ? m : a + b));
  t = t.replace(/[ \t]*\n(?=[a-zàèéìòù])/g, ' ');
  t = t.replace(/ {2,}/g, ' ').replace(/ +([.,;:])/g, '$1').replace(/(\p{Ll})\.(\p{Lu})/gu, '$1. $2').replace(/bonus di ai tiri/g, 'bonus ai tiri');
  return t.trim();
};
const ripulisciTutto = (o) => {
  if (typeof o === 'string') return ripulisci(o);
  if (Array.isArray(o)) return o.map(ripulisciTutto);
  if (o && typeof o === 'object') { const c = {}; for (const k of Object.keys(o)) c[k === 'Rarita' ? 'Rarità' : k] = ripulisciTutto(o[k]); return c; }
  return o;
};

// ── Rarità ──
const RARITA = [['leggendari', 'leggendario'], ['molto rar', 'molto_raro'], ['non comun', 'non_comune'], ['rar', 'raro'], ['comun', 'comune'], ['manufatt', 'artefatto'], ['artefatt', 'artefatto'], ['variabil', 'variabile']];
const rarita = (t) => {
  const x = norm(t);
  if (!x) return 'variabile';
  if (/\+1.*\+2/.test(x) || /\bo\b.*(rar|leggend)/.test(x) && /,| o /.test(x) && /(\+|\(|argento|bronzo)/.test(x)) return 'variabile';
  for (const [k, v] of RARITA) if (x.startsWith(k) || x.includes(k)) return v;
  return 'variabile';
};

// Tabelle: [{titolo, righe:[{col:val}]}] → [{titolo, colonne, righe:[[..]]}]
const tabelle = (sezioni) => (sezioni || []).filter(s => s.righe && s.righe.length).map(s => {
  const colonne = [...new Set(s.righe.flatMap(r => Object.keys(r)))];
  return { titolo: s.titolo || '', colonne, righe: s.righe.map(r => colonne.map(c => r[c] ?? '')) };
});

// ── Equipaggiamento ──
const CATEGORIA = (c, tipo) => {
  if (tipo === 'arma') return 'arma';
  if (tipo === 'armatura') return 'armatura';
  if (tipo === 'scudo') return 'scudo';
  if (tipo === 'strumento') return 'strumento';
  if (tipo === 'cavalcatura') return 'cavalcatura';
  if (/veicol|imbarcaz|finimenti/i.test(c)) return 'veicolo';
  if (/equipaggiamento|dotazioni/i.test(c)) return 'equip';
  return null; // valuta, merci, servizi, vitto: fuori
};
const SOTTO = { "Equipaggiamento d'avventura": 'Equipaggiamento d’avventura', Dotazioni: 'Dotazione', Leggera: 'Armatura leggera', Media: 'Armatura media', Pesante: 'Armatura pesante', 'Cavalcature e altri animali': 'Cavalcatura', Cavalcature: 'Cavalcatura' };
const trattino = (v) => (v == null || /^[-—–]$/.test(String(v).trim()) ? '' : String(v).trim());

const equip = (e, ed) => {
  const cat = CATEGORIA(e.categoria, e.tipo);
  if (!cat) return null;
  let d = ripulisci(e.descrizione || '');
  // Le righe che ripetono solo le statistiche della tabella non servono: le statistiche hanno caselle proprie
  d = d.replace(/^(Peso [^;.]*; costo [^.;]*[.;]?\s*)/i, '').replace(/^(Strumenti[^;]*|Giochi|Strumenti musicali|Strumenti da artigiano); peso [^;]*; costo [^.]*\.\s*/i, '');
  if (/^(Mischia|Distanza) (semplice|da guerra);/.test(d) || /^(Leggera|Media|Pesante|Scudo);/.test(d)) d = '';
  if (/^(Velocità|Capacità|Imbarcazione|Finimenti\/veicolo|Peso) /i.test(d) && d.length < 90) d = '';
  if (cat === 'strumento' && e.caratteristica) d = d.replace(new RegExp('^' + e.caratteristica + ';\\s*'), '');
  const extra = EXTRA[ed + ':' + e.id] || EXTRA[e.id];
  if (extra) d = extra + (d && !extra.includes(d.slice(0, 20)) && cat !== 'equip' ? '\n' + d : '');
  const o = {
    id: e.id, nome: ripulisci(e.nome).replace(/^Strumento musicale — /, '').replace(/^Giochi — /, 'Gioco: '), cat,
    sotto: SOTTO[e.categoria] || e.categoria, descrizione: d,
    danni: e.danni || undefined, proprieta: e.proprieta && e.proprieta.length ? e.proprieta.map(p => ripulisci(p)) : undefined, padronanza: e.padronanza || undefined,
    ca: e.classe_armatura || undefined, forza: trattino(e.forza) || undefined, furtivita: trattino(e.furtivita) || undefined,
    peso: trattino(e.peso) || undefined, costo: trattino(e.costo) || undefined, velocita: trattino(e.velocita) || undefined, capacita: trattino(e.capacita_trasporto) || undefined,
    equipaggio: trattino(e.equipaggio) || undefined, passeggeri: trattino(e.passeggeri) || undefined, carico: trattino(e.carico) || undefined,
    pf: trattino(e.punti_ferita) || undefined, soglia: trattino(e.soglia_danno) || undefined, caratteristica: e.caratteristica || undefined,
  };
  if (e.categoria === 'Dotazioni') { const t = tabelle(e.sezioni).find(x => x.colonne.includes('Contenuto')); if (t) o.descrizione = 'Contiene: ' + ripulisci(t.righe[0][t.colonne.indexOf('Contenuto')]) + '.'; }
  return o;
};

// ── Oggetti magici ──
const TIPO_BASE = { 'Oggetto meraviglioso': 'Oggetto meraviglioso' };
const parseTipo14 = (t) => {
  // "Arma (qualsiasi spada), rara (richiede sintonia con un mago)"
  const m = String(t).match(/^([^,(]+?)\s*(?:\(([^)]*)\))?\s*(?:,\s*(.*))?$/);
  const base = m ? m[1].trim() : t;
  const sotto = m && m[2] ? m[2].trim() : '';
  let resto = m && m[3] ? m[3] : '';
  const sm = resto.match(/\(richiede sintonia([^)]*)\)/i);
  const sint = sm ? (sm[1].trim() ? sm[1].trim() : true) : false;
  resto = resto.replace(/\s*\(richiede sintonia[^)]*\)/i, '').trim();
  return { base, sotto, rar: resto, sint };
};

// Quali armi o armature può avere sotto un oggetto magico
const ammessi = (sotto, armi, armature, tipoBase) => {
  const s = norm(sotto);
  if (tipoBase === 'Arma') {
    if (/munizion|freccia|quadrell/.test(s)) return null;
    if (!s || /^qualsiasi( arma)?( semplice o da guerra)?$/.test(s) || s === 'qualsiasi') return armi.map(a => a.id);
    if (/qualsiasi arma da mischia/.test(s)) return armi.filter(a => /mischia/i.test(a.sotto)).map(a => a.id);
    const out = new Set();
    if (/qualsiasi spada/.test(s)) armi.filter(a => /spada|spadone|scimitarra|stocco/i.test(a.nome)).forEach(a => out.add(a.id));
    if (/qualsiasi ascia/.test(s)) armi.filter(a => /ascia/i.test(a.nome)).forEach(a => out.add(a.id));
    const nomi = s.replace(/^qualsiasi\s+/, '').split(/,\s*|\s+o\s+/).map(x => x.trim()).filter(Boolean);
    armi.forEach(a => { if (nomi.includes(norm(a.nome))) out.add(a.id); });
    return out.size ? [...out] : null;
  }
  if (tipoBase === 'Armatura') {
    if (/scudo/.test(s)) return null;
    let lista = armature;
    if (/leggera|media|pesante/.test(s)) {
      lista = armature.filter(a => (s.includes('leggera') && /leggera/i.test(a.sotto)) || (s.includes('media') && /media/i.test(a.sotto)) || (s.includes('pesante') && /pesante/i.test(a.sotto)));
      if (/non di pelle/.test(s)) lista = lista.filter(a => !/pelle/i.test(a.nome));
      return lista.map(a => a.id);
    }
    const nomi = s.split(/,\s*|\s+o\s+/).map(x => norm(x.replace(/^armatura di /, '').trim()));
    const out = armature.filter(a => nomi.some(n => norm(a.nome) === n || norm(a.nome).endsWith(n) || n.endsWith(norm(a.nome)))).map(a => a.id);
    return out.length ? out : null;
  }
  return null;
};

const prezzi = leggi('sane_prices.json');
const prezziNorm = Object.fromEntries(Object.entries(prezzi).map(([k, v]) => [norm(k), v]));
const VALORE24 = { comune: 100, non_comune: 400, raro: 4000, molto_raro: 40000, leggendario: 200000 };
const VALORE14 = { comune: 75, non_comune: 300, raro: 2750, molto_raro: 27500, leggendario: 100000 };
const prezzo = (nome, rar, ed, consumabile) => {
  const n = norm(nome);
  const p = prezziNorm[n] ?? prezziNorm[n.replace(/^pozioni/, 'pozione')] ?? prezziNorm[n.replace(/i\b/g, 'e')];
  if (p) return p;
  const v = (ed === '2024' ? VALORE24 : VALORE14)[rar];
  return v ? (consumabile ? v / 2 : v) : undefined;
};

// Nel 5.2.1 a tre oggetti manca la rarità: la prendo dal documento
const RARITA_MANCANTI = { "bracciali_dell'arciere": 'non comune', sfera_annientatrice: 'leggendaria', talismano_del_bene_puro: 'leggendario' };
const magico = (m, ed, armi, armature) => {
  let base = m.tipo_base, sotto = '', rarTesto = m.rarita || '', sint = !!m.richiede_sintonia;
  if (ed === '2014') {
    const p = parseTipo14(m.tipo);
    base = p.base || m.tipo_base; sotto = p.sotto; rarTesto = p.rar || m.rarita || ''; sint = p.sint || (m.richiede_sintonia ? true : false);
  } else {
    const p = String(m.tipo).match(/^([^(,]+)(?:\(([^)]*)\))?\s*,?\s*(.*)$/);
    sotto = p && p[2] ? p[2].trim() : '';
    if (!rarTesto && p && p[3] && String(m.tipo).includes(',')) rarTesto = p[3];
    if (!rarTesto && RARITA_MANCANTI[m.id]) rarTesto = RARITA_MANCANTI[m.id];
  }
  rarTesto = ripulisci(String(rarTesto || '').replace(/^rarità variabile$/i, 'rarità variabile'));
  const rar = rarita(rarTesto);
  let desc = ripulisci(m.descrizione || '');
  // Nel 5.1 alcune descrizioni ripetono all'inizio nome e tipo dell'oggetto
  const testa = ripulisci(m.nome + ' ' + m.tipo);
  if (desc.toLowerCase().startsWith(testa.toLowerCase())) desc = desc.slice(testa.length).trim();
  else if (desc.toLowerCase().startsWith(ripulisci(m.nome).toLowerCase() + ' ' + String(m.tipo_base || '').toLowerCase())) desc = desc.replace(/^[^)]*\)\s*/, '').trim();
  const consumabile = /^(Pozione|Pergamena)$/.test(base) || /munizion/i.test(sotto);
  const o = {
    id: m.id, nome: ripulisci(m.nome), cat: 'magico', sotto: base, sottotipo: sotto || undefined,
    rarita: rar, rarita_testo: rarTesto || undefined, sintonia: sint, descrizione: desc,
    tabelle: m.sezioni ? ripulisciTutto(tabelle(m.sezioni)) : undefined,
    prezzo: prezzo(m.nome, rar, ed, consumabile),
  };
  if (base === 'Arma' || base === 'Armatura') {
    const a = ammessi(sotto, armi, armature, base);
    if (a && a.length) o.base = { tipo: base === 'Arma' ? 'arma' : 'armatura', ammessi: a };
  }
  if (/\+1.*\+2.*\+3/.test(rarTesto) || /\+1, \+2 o \+3/.test(m.nome)) o.bonus = true;
  const c = desc.match(/\b(\d+|tre|quattro|cinque|sei|sette|otto|dieci|venti)\s+cariche\b/i);
  if (c) { const N = { tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, dieci: 10, venti: 20 }; o.cariche = Number(c[1]) || N[c[1].toLowerCase()]; if (o.cariche > 50) delete o.cariche; }
  return o;
};

const pulisciUndef = (o) => JSON.parse(JSON.stringify(o));

// Difetti di estrazione dal PDF: righe di intestazione delle schede dei mostri e schede finite dentro una tabella
const SENZA_MOD = (t) => String(t || '').replace(/^\s*(MOD SALV\s*)+$/gm, '').replace(/\s*(MOD SALV\s*){2,}/g, ' ').replace(/\n{3,}/g, '\n\n');
const correggi = (o) => {
  if (o.descrizione) o.descrizione = SENZA_MOD(o.descrizione).trim();
  (o.tabelle || []).forEach(t => {
    if (/Mazzo da 13 carte/.test(t.titolo)) t.titolo = 'Le carte del mazzo';
    t.righe = t.righe.map(r => r.map(c => {
      const i = String(c).indexOf(' Avatar della morte ');
      if (i > 0) { o.descrizione += '\n**Avatar della morte** ' + SENZA_MOD(String(c).slice(i + 20)).trim(); return String(c).slice(0, i).trim(); }
      return SENZA_MOD(c);
    }));
  });
  return o;
};

for (const [ed, fEq, fMi] of [['2014', 'srd_5_1_equipment.json', 'srd_5_1_magic_items.json'], ['2024', 'srd_5_2_1_equipment.json', 'srd_5_2_1_magic_items.json']]) {
  const eq = leggi(fEq).map(e => equip(e, ed)).filter(Boolean);
  // un id per voce: in 5.1 alcune voci compaiono due volte (es. dotazione nelle due tabelle)
  const visti = new Set();
  const eqUnici = eq.filter(o => { if (visti.has(o.id)) return false; visti.add(o.id); return true; });
  const armi = eqUnici.filter(o => o.cat === 'arma');
  const armature = eqUnici.filter(o => o.cat === 'armatura');
  const mi = leggi(fMi).map(m => magico(m, ed, armi, armature));
  // Testo di un altro oggetto finito in coda alla descrizione (estrazione dal PDF): si taglia dove inizia
  const escRe = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const TIPI_RE = '(Anello|Arma|Armatura|Bacchetta|Bastone|Oggetto meraviglioso|Pergamena|Pozione|Verga)';
  mi.forEach(o => {
    let taglio = -1;
    mi.forEach(x => { if (x.nome === o.nome) return; const r = o.descrizione.match(new RegExp('\\s' + escRe(x.nome) + ' ' + TIPI_RE + '[ ,(]')); if (r && (taglio < 0 || r.index < taglio)) taglio = r.index; });
    if (taglio > 0) o.descrizione = o.descrizione.slice(0, taglio).trim();
    // "Bacchetta delle meraviglie 50–53 Bacchetta, rara (…)": nome, pagine e tipo davanti al testo
    if (o.descrizione.startsWith(o.nome + ' ')) o.descrizione = o.descrizione.replace(/^[^)]*\)\s*/, '').trim();
    // Il testo della Pergamena magica 5.1 è finito, a pezzi, in coda all'Olio della scivolosità
    const i = o.descrizione.indexOf(' svaniscono e la pergamena si polverizza');
    if (i > 0) o.descrizione = o.descrizione.slice(0, i).trim();
    if (o.id === 'pergamena_magica' && !o.descrizione) o.descrizione = 'Una pergamena con un incantesimo scritto in parole mistiche. Se l’incantesimo è nella lista della sua classe, il personaggio può leggerla e lanciarlo senza componenti materiali, usando il tempo di lancio normale. Dopo il lancio le parole svaniscono e la pergamena si polverizza. Se l’incantesimo è di un livello più alto di quelli che può lanciare, serve una prova con la caratteristica da incantatore (CD 10 + livello dell’incantesimo): se fallisce, l’incantesimo svanisce senza effetto. Il livello dell’incantesimo decide rarità, CD del tiro salvezza e bonus di attacco, come nella tabella.';
  });
  const tutti = [...mi.map(correggi), ...eqUnici].map(pulisciUndef);
  fs.writeFileSync(path.join(OUT, 'oggetti-' + ed + '.json'), JSON.stringify(tutti));
  const conta = {};
  tutti.forEach(o => { conta[o.cat] = (conta[o.cat] || 0) + 1; });
  console.log(ed, tutti.length, conta, 'con base:', mi.filter(o => o.base).length, 'con bonus:', mi.filter(o => o.bonus).length, 'con cariche:', mi.filter(o => o.cariche).length);
}
