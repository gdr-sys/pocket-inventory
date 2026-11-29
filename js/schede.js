/* Pocket Inventory — © 2026 Noemi Marcolini. Tutti i diritti riservati. Vedi LICENSE. */
/* ============================================================
   SCHEDE.JS — Come si disegna un oggetto. Quattro stili:
     manuale    pergamena e filetti, impaginata come il manuale
                della sua edizione (2014 o 2024)
     pocket     le tessere di Pocket GM Screen, segue la tavolozza
     inchiostro bianco e nero, compatta, per stampare senza colore
     carta      carta da gioco da dare ai giocatori; il testo lungo
                si rimpicciolisce e, se non basta, continua su altre
                carte. Cornice colorata per rarità (o categoria).
   ============================================================ */

const Schede = (() => {
  const { esc, inline, paragrafi, num, monete, segno, maiuscola, nomeRarita } = T;

  const STILI = [
    { id: 'manuale', nome: 'Manuale' },
    { id: 'pocket', nome: 'Pocket' },
    { id: 'inchiostro', nome: 'Inchiostro' },
    { id: 'carta', nome: 'Carta' },
  ];

  // Colore della cornice: [tinta OKLCH, croma]. Gli oggetti magici per rarità, gli altri per categoria.
  const TINTE_RAR = { comune: [70, .025], non_comune: [148, .1], raro: [252, .11], molto_raro: [305, .11], leggendario: [55, .13], artefatto: [25, .14], variabile: [80, .08] };
  const TINTE_CAT = { arma: [30, .07], armatura: [240, .05], scudo: [240, .05], equip: [62, .07], strumento: [95, .07], cavalcatura: [125, .07], veicolo: [45, .06] };
  const tinta = (m) => (m.cat === 'magico' || m._magico ? TINTE_RAR[m.rarita] : TINTE_CAT[m.cat]) || [70, .04];
  const stileTinta = (m) => { const [h, c] = tinta(m); return '--tinta:' + h + ';--croma:' + c + ';'; };

  const magico = (m) => m.cat === 'magico' || !!m._magico;
  const conArma = (m) => !!m.danni;
  const conArmatura = (m) => m.ca != null && (m.cat === 'armatura' || m.cat === 'scudo' || m.sotto === 'Armatura' || m._baseNome);

  // ── Righe di testo comuni ──
  const testoSintonia = (s) => (s === true ? 'richiede sintonia' : s ? 'richiede sintonia ' + String(s).trim() : '');
  const SOTTO_ARMI = { 'Mischia semplice': 'Arma semplice da mischia', 'Distanza semplice': 'Arma semplice a distanza', 'Mischia da guerra': 'Arma da guerra da mischia', 'Distanza da guerra': 'Arma da guerra a distanza' };
  // "Arma (spada lunga), rara (richiede sintonia)"  /  "Arma da guerra da mischia"
  const sottotitolo = (m, senzaSint = false) => {
    if (m.cat === 'magico') {
      const rarita = m.rarita === 'variabile' ? (m.rarita_testo && !/^(rarità )?variabile$/i.test(m.rarita_testo) ? m.rarita_testo : 'rarità variabile') : Variante.rar(m.rarita, m.sotto);
      const sint = testoSintonia(m.sintonia);
      return (m.sotto || 'Oggetto magico') + (m.sottotipo ? ' (' + m.sottotipo + ')' : '') + (rarita ? ', ' + rarita : '') + (sint && !senzaSint ? ' (' + sint + ')' : '');
    }
    let t = SOTTO_ARMI[m.sotto] || m.sotto || T.nomeCategoria(m.cat, true);
    if (m._magico) t += ', ' + Variante.rar(m.rarita, m.cat === 'scudo' ? 'Scudo' : t);
    return t;
  };

  const danni = (m) => m.danni ? m.danni + (m._bonus ? ' + ' + m._bonus : '') : '';
  const ca = (m) => {
    if (m.ca == null) return '';
    const b = m._bonus && conArmatura(m) ? m._bonus : 0;
    if (/^\+/.test(String(m.ca))) return '+' + (parseInt(m.ca, 10) + b);
    if (!b) return String(m.ca);
    return String(m.ca).replace(/^(\d+)/, (x) => String(Number(x) + b));
  };
  const proprieta = (m) => (m.proprieta || []).join(', ');

  // Statistiche [etichetta, valore] secondo il tipo di oggetto
  const statistiche = (m, { breve = false } = {}) => {
    const r = [];
    const ed = m._formato || '2024';
    if (conArma(m)) {
      r.push(['Danni', danni(m)]);
      if (m._bonus) r.push(['Per colpire', segno(m._bonus)]);
      if (m.proprieta?.length) r.push(['Proprietà', proprieta(m)]);
      if (m.padronanza && ed !== '2014') r.push(['Padronanza', m.padronanza]);
    }
    if (conArmatura(m)) {
      r.push(['Classe Armatura', ca(m)]);
      if (m.forza) r.push(['Forza', m.forza]);
      if (m.furtivita) r.push(['Furtività', m.furtivita]);
    }
    if (m.cat === 'strumento' && m.caratteristica) r.push(['Caratteristica', m.caratteristica]);
    if (m.velocita) r.push(['Velocità', m.velocita]);
    if (m.capacita) r.push(['Capacità di trasporto', m.capacita]);
    if (m.cat === 'veicolo') {
      if (m.equipaggio) r.push(['Equipaggio', m.equipaggio]);
      if (m.passeggeri) r.push(['Passeggeri', m.passeggeri]);
      if (m.carico) r.push(['Carico', m.carico]);
      if (m.ca) r.push(['CA', m.ca]);
      if (m.pf) r.push(['PF', m.pf]);
      if (m.soglia) r.push(['Soglia di danno', m.soglia]);
    }
    if (m.peso && !breve) r.push(['Peso', m.peso]);
    if (magico(m)) { if (m.prezzo) r.push(['Valore', monete(m.prezzo)]); }
    else if (m.costo) r.push(['Costo', m.costo]);
    return r;
  };

  // Glossario: proprietà e padronanza spiegate in breve (carte e schede delle armi)
  const glossario = (m) => {
    const ed = m._formato || '2024';
    const out = [];
    (m.proprieta || []).forEach(p => { const d = Variante.defProprieta(p, ed); if (d) out.push({ nome: maiuscola(String(p).replace(/\s*\(.*$/, '').replace(/\s+\d.*$/, '')), testo: d }); });
    const visti = new Set();
    const unici = out.filter(x => (visti.has(x.nome) ? false : visti.add(x.nome)));
    if (m.padronanza && ed !== '2014') { const d = Variante.defPadronanza(m.padronanza); if (d) unici.push({ nome: 'Padronanza: ' + m.padronanza, testo: d }); }
    return unici;
  };

  const tabellaHTML = (t, opz) => '<figure class="tab"><figcaption>' + esc(t.titolo) + '</figcaption><table><thead><tr>' + t.colonne.map(c => '<th>' + esc(c) + '</th>').join('') + '</tr></thead><tbody>' +
    t.righe.map(r => '<tr>' + r.map(c => '<td>' + inline(c, opz) + '</td>').join('') + '</tr>').join('') + '</tbody></table></figure>';
  const caricheHTML = (n) => n ? '<div class="cariche" aria-label="' + n + ' cariche da segnare"><span>Cariche</span><span class="cerchi">' + '<i></i>'.repeat(n) + '</span></div>' : '';
  // La sintonia si vede subito: fascia sulla carta, pillola nelle schede. Il requisito ("con un mago") è la parte che conta.
  const ANELLI = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="12" r="5.2"/><circle cx="15" cy="12" r="5.2"/></svg>';
  const requisito = (s) => (typeof s === 'string' ? String(s).trim() : '');
  const sintoniaHTML = (m, cls) => m.sintonia ? '<p class="' + cls + '">' + ANELLI + '<b>Richiede sintonia</b>' + (requisito(m.sintonia) ? ' <span>' + esc(requisito(m.sintonia)) + '</span>' : '') + '</p>' : '';
  const notaHTML = (s) => s ? '<p class="nota-master"><b>Nota</b> ' + inline(s) + '</p>' : '';

  // Illustrazione
  const inquadratura = (m) => { try { return (JSON.parse(localStorage.getItem('pi_inq') || '{}'))[m._ref] || {}; } catch (e) { return {}; } };
  const ALTEZZE = { bassa: .2, media: .3, alta: .42 };
  const figuraCarta = (m, opz) => {
    if (typeof Immagini === 'undefined') return ''; const i = Immagini.per(m); if (!i) return '';
    const q = inquadratura(m), y = q.y ?? 50, z = q.z ?? 1;
    return '<figure class="c-fig' + (i.generica ? ' generica' : '') + (i.propria ? ' propria' : '') + '" style="height:calc(var(--h) * ' + (ALTEZZE[opz.altezza] || ALTEZZE.media) + ')"><img src="' + esc(i.src) + '" alt="" decoding="async" style="object-position:50% ' + y + '%;transform:scale(' + z + ');transform-origin:50% ' + y + '%"></figure>';
  };
  const figura = (m, opz, cls) => { if (opz.illustrazioni === false || typeof Immagini === 'undefined') return ''; const i = Immagini.per(m); if (!i) return ''; return '<figure class="' + cls + (i.generica ? ' generica' : '') + (i.propria ? ' propria' : '') + '" data-ingrandisci="' + esc(i.src) + '" data-nome="' + esc(m.nome) + '" tabindex="0" role="button" aria-label="Vedi in grande: ' + esc(m.nome) + '"><img src="' + esc(i.src) + '" alt="' + (i.generica ? '' : 'Illustrazione: ' + esc(m.nome)) + '" loading="lazy" decoding="async"></figure>'; };

  const piede = (m) => '<footer class="sf">' + (m._ed === 'homebrew' ? 'Homebrew' : 'SRD ' + (m._ed === '2014' ? '5.1' : '5.2.1')) + (m._variante ? ' · personalizzato' : '') + '</footer>';

  const corpoTesto = (m, opz, cls = '') => {
    let h = paragrafi(m.descrizione, opz).map(p => '<p class="sv' + cls + '">' + p + '</p>').join('');
    (m.tabelle || []).forEach(t => { h += tabellaHTML(t, opz); });
    const g = glossario(m);
    if (g.length) h += '<section class="glos"><h3 class="ss-t">Come si usa</h3>' + g.map(x => '<p class="sv"><span class="sv-n">' + esc(x.nome) + '.</span> ' + esc(x.testo) + '</p>').join('') + '</section>';
    h += caricheHTML(m.cariche) + notaHTML(m.nota);
    return h;
  };

  // ── Manuale e Inchiostro: stessa struttura, due vesti ──
  const manuale = (m, opz = {}) => {
    const ed = m._formato || '2024';
    const stile = opz.stile || 'manuale';
    const filetto = '<div class="filetto" aria-hidden="true"></div>';
    const st = statistiche(m);
    return '<article class="scheda s-' + stile + ' f-' + ed + '" lang="it">' +
      figura(m, opz, 'sm-fig') + '<header class="sh"><h2 class="sn">' + esc(m.nome) + '</h2><p class="st">' + esc(sottotitolo(m, true)) + '</p>' + sintoniaHTML(m, 'sint-pill') + '</header>' +
      (st.length ? filetto + '<div class="sb">' + st.map(([e, v]) => '<p class="pr"><b>' + e + '</b> ' + inline(v, opz) + '</p>').join('') + '</div>' + filetto : filetto) +
      '<div class="sx">' + corpoTesto(m, opz) + '</div>' + piede(m) + '</article>';
  };

  // ── Pocket: tessere dell'app ──
  const pocket = (m, opz = {}) => {
    const numero = (e, v, sotto) => '<div class="pk-n"><span class="pk-e">' + e + '</span><span class="pk-v">' + v + '</span>' + (sotto ? '<span class="pk-s">' + sotto + '</span>' : '') + '</div>';
    const tiles = [];
    if (conArma(m)) tiles.push(numero('Danni', inline(danni(m).split(' ')[0] + (m._bonus ? ' + ' + m._bonus : ''), opz), esc(String(m.danni).split(' ').slice(1).join(' '))));
    if (conArmatura(m)) tiles.push(numero('CA', esc(ca(m)), esc([m.forza && 'For ' + String(m.forza).replace(/^For\s*/, ''), m.furtivita && 'svantaggio a Furtività'].filter(Boolean).join(' · '))));
    if (m.peso) tiles.push(numero('Peso', esc(m.peso), ''));
    if (magico(m) && m.prezzo) tiles.push(numero('Valore', esc(monete(m.prezzo)), ''));
    else if (m.costo) tiles.push(numero('Costo', esc(m.costo), ''));
    if (m.cariche) tiles.push(numero('Cariche', String(m.cariche), ''));
    const usati = new Set(['Danni', 'Classe Armatura', 'Peso', 'Costo', 'Valore', 'Forza', 'Furtività']);
    const props = statistiche(m).filter(([e]) => !usati.has(e));
    const badge = magico(m)
      ? '<div class="pk-gs pk-rar"><span>Rarità</span><b>' + esc(nomeRarita(m.rarita).replace('Rarità variabile', 'Variabile')) + '</b></div>'
      : '';
    return '<article class="scheda s-pocket f-' + (m._formato || '2024') + '" lang="it" style="' + stileTinta(m) + '">' +
      '<header class="pk-testa">' + figura(m, opz, 'pk-fig') + '<div class="pk-nome"><p class="pk-tipo">' + esc(sottotitolo(m, true)) + '</p><h2 class="sn">' + esc(m.nome) + '</h2>' + sintoniaHTML(m, 'sint-pill') + '</div>' + badge + '</header>' +
      (tiles.length ? '<div class="pk-numeri">' + tiles.join('') + '</div>' : '') +
      (props.length ? '<dl class="pk-props">' + props.map(([e, v]) => '<div><dt>' + e + '</dt><dd>' + esc(v) + '</dd></div>').join('') + '</dl>' : '') +
      '<div class="sx">' + corpoTesto({ ...m, cariche: 0 }, opz) + (m.cariche ? caricheHTML(m.cariche) : '') + '</div>' + piede(m) + '</article>';
  };

  // ── Carta da gioco ──
  const FORMATI = {
    mini:     { nome: 'Mini', misura: '44×63', w: 44, h: 63, cols: 4, rows: 4, fs: 5.4 },
    poker:    { nome: 'Poker', misura: '63×88', w: 63, h: 88, cols: 3, rows: 3, fs: 6.9 },
    tarocchi: { nome: 'Tarocchi', misura: '70×120', w: 70, h: 120, cols: 2, rows: 2, fs: 7.4 },
    grande:   { nome: 'Grande', misura: '95×133', w: 95, h: 133, cols: 2, rows: 2, fs: 8.4 },
    a5:       { nome: 'Scheda A5', misura: '148×210', w: 148, h: 210, cols: 1, rows: 1, fs: 10.5 },
  };

  // Il riquadro a destra della testata: il numero più utile al tavolo
  const badgeCarta = (m) => {
    if (conArma(m)) return ['Danni', String(m.danni).split(' ')[0] + (m._bonus ? '+' + m._bonus : '')];
    if (conArmatura(m)) return ['CA', ca(m).replace(/\s*\+\s*Des.*$/, '').replace(/ \(.*$/, '')];
    if (m.cariche) return ['Cariche', String(m.cariche)];
    return null;
  };
  const testaCarta = (m, idx, tot) => {
    const b = badgeCarta(m);
    return '<header class="ct"><div class="ct-n"><h2>' + esc(m.nome) + '</h2><p>' + (idx > 0 ? 'continua · ' + (idx + 1) + ' di ' + tot : esc(sottotitolo(m, true))) + '</p></div>' +
      (b && idx === 0 ? '<div class="ct-gs"><small>' + b[0] + '</small><b>' + esc(b[1]) + '</b></div>' : '') + '</header>';
  };
  const corpoStatCarta = (m) => {
    const st = statistiche(m, { breve: false }).filter(([e]) => !['Proprietà'].includes(e));
    const corti = st.filter(([e, v]) => String(v).length <= 16).slice(0, 4);
    const lunghi = st.filter(x => !corti.includes(x));
    const strip = corti.length ? '<div class="cs">' + corti.map(([e, v]) => '<div' + (String(v).length > 9 ? ' class="cs-v"' : '') + '><small>' + e.replace('Classe Armatura', 'CA').replace('Capacità di trasporto', 'Trasporto').replace('Soglia di danno', 'Soglia') + '</small><b>' + esc(v) + '</b></div>').join('') + '</div>' : '';
    const righe = [...lunghi, ...(m.proprieta?.length ? [['Proprietà', proprieta(m)]] : [])];
    const extra = [];
    if (magico(m)) extra.push(['Rarità', m.rarita === 'variabile' ? maiuscola(m.rarita_testo && !/^(rarità )?variabile$/i.test(m.rarita_testo) ? m.rarita_testo : 'variabile') : maiuscola(Variante.rar(m.rarita, m.cat === 'magico' ? m.sotto : (m.cat === 'scudo' ? 'Scudo' : m.cat)))]);
    const props = [...extra, ...righe].map(([e, v]) => '<p><b>' + e + '</b> ' + esc(v) + '</p>').join('');
    return strip + (props ? '<div class="cp">' + props + '</div>' : '');
  };
  // Blocchi del testo, uno per paragrafo o voce, per poterli dividere tra più carte
  const blocchiCarta = (m) => {
    const out = [];
    paragrafi(m.descrizione).forEach((p, i) => out.push({ testoHTML: p, testo: String(m.descrizione).split(/\n+/).filter(x => x.trim())[i] }));
    (m.tabelle || []).forEach(t => out.push({ tab: t }));
    glossario(m).forEach((g, i) => out.push({ titolo: i === 0 ? 'Come si usa' : '', nome: g.nome, testo: g.testo }));
    if (m.cariche) out.push({ html: caricheHTML(m.cariche) });
    if (m.nota) out.push({ html: notaHTML(m.nota) });
    return out;
  };
  const bloccoHTML = (b) => {
    if (b.tab) return tabellaHTML(b.tab, {});
    if (b.html) return b.html;
    return (b.titolo ? '<h3>' + b.titolo + '</h3>' : '') + (b.nome
      ? '<p class="sv"><span class="sv-n">' + esc(b.nome) + '.</span> ' + inline(b.testo) + '</p>'
      : '<p class="sv' + (b.cont ? ' cont' : '') + '">' + inline(b.testo) + '</p>');
  };
  const frasi = (t) => String(t).split(/(?<=[.;])\s+(?=[A-ZÀ-Ý*(«"0-9])/);
  const taglia = (b, n) => {
    const f = frasi(b.testo);
    return [{ ...b, testoHTML: null, testo: f.slice(0, n).join(' ') }, { titolo: '', nome: '', testo: f.slice(n).join(' '), cont: true }];
  };
  const pieCarta = (m, idx, tot) => {
    const destra = [magico(m) && m.prezzo ? monete(m.prezzo) : (m.costo || ''), tot > 1 ? (idx + 1) + '/' + tot : ''].filter(Boolean).join(' · ');
    return '<footer class="cf"><span>' + (m._ed === 'homebrew' ? 'Homebrew' : 'SRD ' + (m._ed === '2014' ? '5.1 · 2014' : '5.2.1 · 2024')) + '</span><span>' + esc(destra) + '</span></footer>';
  };

  const cartaHTML = (m, formato, pezzo, idx, tot, scala, opz) => {
    const f = FORMATI[formato] || FORMATI.poker;
    const stile = '--w:' + f.w + 'mm;--h:' + f.h + 'mm;--fs:' + f.fs + 'pt;--sc:' + scala + ';' + stileTinta(m);
    return '<article class="carta f-' + formato + (opz.coloreTipo === false ? ' neutra' : '') + '" style="' + stile + '" lang="it">' +
      testaCarta(m, idx, tot) + (idx === 0 ? sintoniaHTML(m, 'c-sint') : '') + (idx === 0 && opz.immagine !== false && ['fronte', 'entrambi'].includes(opz.posizione || 'fronte') ? figuraCarta(m, opz) : '') +
      '<div class="cb">' + (idx === 0 ? corpoStatCarta(m) : '') + '<div class="cx">' + pezzo.join('') + '</div></div>' +
      pieCarta(m, idx, tot) + '</article>';
  };

  let misuratore = null;
  const prendiMisuratore = () => {
    if (!misuratore) { misuratore = document.createElement('div'); misuratore.className = 'misuratore'; misuratore.setAttribute('aria-hidden', 'true'); document.body.appendChild(misuratore); }
    return misuratore;
  };
  const sta = (html) => {
    const box = prendiMisuratore();
    box.innerHTML = html;
    const cb = box.querySelector('.cb');
    return cb.scrollHeight <= cb.clientHeight + 1;
  };
  // Sotto l'88% il testo di una carta poker diventa troppo piccolo per chi la legge al tavolo: meglio un'altra carta
  const SCALE = [1, .94, .88];
  // Una tabella lunga si spezza tra le righe; la parte che continua ripete le intestazioni
  const continua = (t, righe) => { const base = t.base ?? t.titolo ?? ''; return { ...t, base, titolo: (base ? base + ' ' : '') + '(continua)', righe }; };
  const tagliaTab = (b, k) => [{ tab: { ...b.tab, righe: b.tab.righe.slice(0, k) } }, { tab: continua(b.tab, b.tab.righe.slice(k)), cont: true }];

  const carte = (m, opz = {}) => {
    const formato = opz.formato || 'poker';
    const blocchi = blocchiCarta(m);
    const html = (lista, idx, tot, s, o = opz) => cartaHTML(m, formato, lista.map(bloccoHTML), idx, tot, s, o);
    for (const s of SCALE) { const h = html(blocchi, 0, 1, s); if (sta(h)) return [h]; }
    if ((opz.altezza || 'media') !== 'bassa' && opz.immagine !== false) {
      const o2 = { ...opz, altezza: 'bassa' };
      for (const s of SCALE) { const h = html(blocchi, 0, 1, s, o2); if (sta(h)) return [h]; }
    }
    const scala = .88;
    const pezzi = [];
    const coda = [...blocchi];
    let corrente = [];
    while (coda.length) {
      const b = coda[0];
      if (sta(html([...corrente, b], pezzi.length, 2, scala))) { corrente.push(coda.shift()); continue; }
      let entra = 0;
      const dividi = b.tab ? tagliaTab : taglia;
      if (b.tab) {
        for (let k = b.tab.righe.length - 1; k >= 1; k--) { if (sta(html([...corrente, tagliaTab(b, k)[0]], pezzi.length, 2, scala))) { entra = k; break; } }
      } else if (!b.html) {
        const n = frasi(b.testo).length;
        for (let k = n - 1; k >= 1; k--) { if (sta(html([...corrente, taglia(b, k)[0]], pezzi.length, 2, scala))) { entra = k; break; } }
      }
      // una sola riga di tabella che non entra nemmeno in una carta vuota: diventa testo, che si spezza tra le frasi
      if (!entra && b.tab && !corrente.length) {
        const r = b.tab.righe[0];
        coda.splice(0, 1, { nome: r[0], testo: r.slice(1).filter(Boolean).join(' · ') }, ...(b.tab.righe.length > 1 ? [{ tab: continua(b.tab, b.tab.righe.slice(1)) }] : []));
        continue;
      }
      if (entra) { const [a, resto] = dividi(b, entra); corrente.push(a); coda[0] = resto; }
      else if (!corrente.length) corrente.push(coda.shift());
      pezzi.push(corrente); corrente = [];
    }
    if (corrente.length) pezzi.push(corrente);
    return pezzi.map((p, idx) => html(p, idx, pezzi.length, scala));
  };

  const etichettaRetro = (m) => { if (!(m.cat === 'magico' || m._magico)) return T.nomeCategoria(m.cat, true); const parola = m.cat === 'magico' ? (m.sotto || 'Oggetto magico') : T.nomeCategoria(m.cat, true); return parola + ' · ' + (m.rarita === 'variabile' ? 'rarità variabile' : Variante.rar(m.rarita, parola)); };
  const retro = (m, formato, opz = {}, idx = 0, tot = 1) => {
    const quale = tot > 1 ? '<em class="rt-n">' + (idx + 1) + ' di ' + tot + '</em>' : '';
    const f = FORMATI[formato] || FORMATI.poker;
    const st = '--w:' + f.w + 'mm;--h:' + f.h + 'mm;' + stileTinta(m);
    const i = opz.immagine !== false && ['retro', 'entrambi'].includes(opz.posizione) && typeof Immagini !== 'undefined' ? Immagini.per(m) : null;
    if (i) { const q = inquadratura(m); return '<article class="carta retro con-fig' + (opz.coloreTipo === false ? ' neutra' : '') + (i.propria ? ' propria' : '') + '" style="' + st + '"><figure class="rt-fig"><img src="' + esc(i.src) + '" alt="" style="object-position:50% ' + (q.y ?? 40) + '%;transform:scale(' + (q.z ?? 1) + ');transform-origin:50% ' + (q.y ?? 40) + '%"></figure><div class="rt-nome"><b>' + esc(m.nome) + '</b><small>' + esc(etichettaRetro(m)) + '</small></div>' + quale + '</article>'; }
    return '<article class="carta retro' + (opz.coloreTipo === false ? ' neutra' : '') + '" style="' + st + '"><div class="rt"><svg viewBox="0 0 48 48" aria-hidden="true"><use href="#segno"/></svg><b>' + esc(etichettaRetro(m)) + '</b><small>Pocket Inventory</small></div>' + quale + '</article>';
  };

  // ── Punto d'ingresso per lo schermo ──
  const disegna = (m, stile, opz = {}) => {
    const o = { dadi: true, ...opz, stile };
    if (stile === 'pocket') return pocket(m, o);
    if (stile === 'carta') { const oc = { formato: opz.formato || 'poker', coloreTipo: opz.coloreTipo, immagine: opz.immagine, posizione: opz.posizione, altezza: opz.altezza }; return '<div class="mazzetto">' + carte(m, oc).join('') + (oc.immagine !== false && ['retro', 'entrambi'].includes(oc.posizione) ? (() => { const n = carte(m, oc).length; return Array.from({ length: n }, (_, i) => retro(m, oc.formato, oc, i, n)).join(''); })() : '') + '</div>'; }
    return manuale(m, o);
  };

  // Testo semplice, da incollare in note o chat
  const testoSemplice = (m) => {
    const pulito = (s) => String(s || '').replace(/\*\*?/g, '');
    const righe = [m.nome.toUpperCase(), sottotitolo(m), ''];
    statistiche(m).forEach(([e, v]) => righe.push(e + ': ' + v));
    if (m.descrizione) righe.push('', pulito(m.descrizione));
    (m.tabelle || []).forEach(t => { righe.push('', t.titolo); t.righe.forEach(r => righe.push(r.join(' · '))); });
    glossario(m).forEach((g, i) => { if (i === 0) righe.push(''); righe.push(g.nome + '. ' + g.testo); });
    if (m.cariche) righe.push('', 'Cariche: ' + '○'.repeat(m.cariche));
    if (m.nota) righe.push('', 'Nota: ' + m.nota);
    return righe.join('\n');
  };

  return { ALTEZZE, STILI, FORMATI, disegna, carte, retro, testoSemplice, sottotitolo, statistiche, tinta };
})();
