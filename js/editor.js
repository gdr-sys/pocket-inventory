/* Pocket Inventory — © 2026 Noemi Marcolini. Tutti i diritti riservati. Vedi LICENSE. */
/* ============================================================
   EDITOR.JS — Crea e modifica gli oggetti homebrew, con
   l'anteprima che si aggiorna mentre si scrive. I campi cambiano
   con la categoria: un'arma ha danni e proprietà, un'armatura la
   CA, un oggetto magico rarità, sintonia, valore e cariche.
   ============================================================ */

const Editor = (() => {
  const { esc, RARITA, CATEGORIE, monete } = T;
  const TIPI_MAGICI = ['Anello', 'Arma', 'Armatura', 'Bacchetta', 'Bastone', 'Oggetto meraviglioso', 'Pergamena', 'Pozione', 'Verga'];
  const SOTTO_ARMI = ['Mischia semplice', 'Distanza semplice', 'Mischia da guerra', 'Distanza da guerra'];
  const SOTTO_ARMATURE = [['Armatura leggera', 'Leggera'], ['Armatura media', 'Media'], ['Armatura pesante', 'Pesante']];
  const PADRONANZE = ['Colpo di striscio', 'Doppio fendente', 'Fiaccare', 'Graffio', 'Lentezza', 'Rovesciamento', 'Spinta', 'Vessazione'];
  const CARATTERISTICHE = ['Forza', 'Destrezza', 'Costituzione', 'Intelligenza', 'Saggezza', 'Carisma'];

  let S = null;
  let stile = 'manuale';
  let quando = null;
  let immagineNuova = null;
  let togliImmagine = false;

  const vuoto = () => ({
    id: '', nome: 'Nuovo oggetto', formato: '2024', cat: 'magico', sotto: 'Oggetto meraviglioso', sottotipo: '',
    rarita: 'non_comune', sintonia: 'no', requisito: '', prezzo: 400, cariche: '',
    danni: '', proprieta: '', padronanza: '', ca: '', forza: '', furtivita: '', peso: '', costo: '',
    caratteristica: '', velocita: '', capacita: '', equipaggio: '', passeggeri: '', carico: '', pf: '', soglia: '',
    descrizione: '', nota: '',
  });

  // Da un oggetto (SRD, variante o homebrew) allo stato del modulo
  const daOggetto = (o) => {
    const s = vuoto();
    s.id = o._ed === 'homebrew' ? o.id : '';
    s.origine = o.origine || (o._ed !== 'homebrew' ? o.id : '');
    if (o._ed === 'homebrew' && /^https:/.test(o.immagine || '')) s.immagine = o.immagine;
    s.nome = o.nome; s.formato = o._formato || o.formato || '2024';
    s.cat = o._magico ? 'magico' : o.cat;
    s.sotto = o._magico ? (o.cat === 'scudo' ? 'Armatura' : o.cat === 'armatura' ? 'Armatura' : 'Arma') : (o.sotto || '');
    s.sottotipo = o._magico ? o.nome.replace(/\s*\+\d$/, '').toLowerCase() : (o.sottotipo || '');
    s.rarita = o.rarita || 'non_comune';
    s.sintonia = o.sintonia === true ? 'si' : o.sintonia ? 'requisito' : 'no';
    s.requisito = typeof o.sintonia === 'string' ? o.sintonia : '';
    s.prezzo = o.prezzo || '';
    s.cariche = o.cariche || '';
    ['danni', 'padronanza', 'ca', 'forza', 'furtivita', 'peso', 'costo', 'caratteristica', 'velocita', 'capacita', 'equipaggio', 'passeggeri', 'carico', 'pf', 'soglia', 'descrizione', 'nota'].forEach(k => { s[k] = o[k] != null ? String(o[k]) : ''; });
    if (o._bonus && o.ca && !/^\+/.test(String(o.ca))) s.ca = String(o.ca);
    s.proprieta = (o.proprieta || []).join(', ');
    // le tabelle restano com'erano (l'editor non le modifica)
    s.tabelle = o.tabelle || undefined;
    return s;
  };

  const usaArma = () => S.cat === 'arma' || (S.cat === 'magico' && S.sotto === 'Arma');
  const usaArmatura = () => S.cat === 'armatura' || S.cat === 'scudo' || (S.cat === 'magico' && S.sotto === 'Armatura');

  // Dallo stato all'oggetto (stessa forma dei dati SRD)
  const costruisci = () => {
    const o = { id: S.id || '', origine: S.origine || undefined, nome: S.nome.trim() || 'Senza nome', formato: S.formato, cat: S.cat };
    const t = (k) => String(S[k] || '').trim() || undefined;
    if (S.cat === 'magico') {
      o.sotto = S.sotto; o.sottotipo = t('sottotipo'); o.rarita = S.rarita;
      o.sintonia = S.sintonia === 'si' ? true : S.sintonia === 'requisito' ? (t('requisito') || true) : false;
      o.prezzo = Number(S.prezzo) || undefined;
      o.cariche = Number(S.cariche) || undefined;
    } else {
      o.sotto = t('sotto');
      o.costo = t('costo');
    }
    if (usaArma()) { o.danni = t('danni'); o.proprieta = String(S.proprieta || '').split(',').map(x => x.trim()).filter(Boolean); if (!o.proprieta.length) delete o.proprieta; o.padronanza = t('padronanza'); }
    if (usaArmatura()) { o.ca = t('ca'); o.forza = t('forza'); o.furtivita = t('furtivita'); }
    if (S.cat === 'strumento') o.caratteristica = t('caratteristica');
    if (S.cat === 'cavalcatura' || S.cat === 'veicolo') { o.velocita = t('velocita'); o.capacita = t('capacita'); }
    if (S.cat === 'veicolo') ['equipaggio', 'passeggeri', 'carico', 'pf', 'soglia'].forEach(k => { o[k] = t(k); }), (o.ca = t('ca'));
    o.peso = t('peso');
    o.descrizione = String(S.descrizione || '').trim();
    o.nota = t('nota');
    if (S.tabelle) o.tabelle = S.tabelle;
    if (S.immagine && !togliImmagine) o.immagine = S.immagine;
    const c = JSON.parse(JSON.stringify(o));
    c._ed = 'homebrew'; c._formato = S.formato;
    return c;
  };

  // ── Modulo ──
  const campo = (lab, html, aiuto) => '<label class="campo-lab">' + lab + html + (aiuto ? '<span class="aiuto">' + aiuto + '</span>' : '') + '</label>';
  const inp = (k, extra = '') => '<input class="campo" data-k="' + k + '" value="' + esc(S[k]) + '" ' + extra + '>';
  const sel = (k, opzioni) => '<select class="campo" data-k="' + k + '">' + opzioni.map(o => { const [val, et] = Array.isArray(o) ? o : [o, o]; return '<option value="' + esc(val) + '"' + (String(val) === String(S[k]) ? ' selected' : '') + '>' + esc(et) + '</option>'; }).join('') + '</select>';

  const modulo = () => {
    const f = document.getElementById('editor');
    const mag = S.cat === 'magico';
    const suggerito = Variante.prezzoSuggerito(S.rarita, S.formato, /^(Pozione|Pergamena)$/.test(S.sotto));
    f.innerHTML =
      '<section class="blocco"><h2>Che cos’è</h2>' +
        '<div class="griglia due">' + campo('Nome', inp('nome', 'required maxlength="80"')) +
        '<div class="campo-lab">Impaginazione<div class="segmenti" role="group" aria-label="Impaginazione">' + ['2014', '2024'].map(e => '<button type="button" data-formato="' + e + '" aria-pressed="' + (S.formato === e) + '">' + e + '</button>').join('') + '</div></div></div>' +
        '<div class="campo-lab">Categoria<div class="filtri" role="group" aria-label="Categoria">' + CATEGORIE.map(([k, , sing]) => '<button type="button" class="scelta" data-cat="' + k + '" aria-pressed="' + (S.cat === k) + '">' + sing + '</button>').join('') + '</div></div>' +
      '</section>' +

      (mag
        ? '<section class="blocco"><h2>Magia</h2><div class="griglia">' +
            campo('Tipo', sel('sotto', TIPI_MAGICI)) +
            campo('Specifica', inp('sottotipo', 'placeholder="' + (S.sotto === 'Arma' ? 'spada lunga, qualsiasi spada…' : S.sotto === 'Armatura' ? 'armatura a piastre…' : 'facoltativa') + '"'), 'Tra parentesi dopo il tipo.') +
            campo('Rarità', sel('rarita', RARITA.filter(r => r[0] !== 'variabile'))) + '</div>' +
            '<div class="griglia">' + campo('Sintonia', sel('sintonia', [['no', 'Non richiesta'], ['si', 'Richiesta'], ['requisito', 'Richiesta, con requisito']])) +
            (S.sintonia === 'requisito' ? campo('Requisito', inp('requisito', 'placeholder="con un mago"'), 'Esempio: «con un chierico o un paladino».') : '') +
            campo('Valore (mo)', inp('prezzo', 'type="number" min="0" inputmode="numeric"'), 'Suggerito per la rarità: <button type="button" class="link-btn" data-suggerito="' + suggerito + '">' + monete(suggerito) + '</button>') +
            campo('Cariche', inp('cariche', 'type="number" min="0" max="50" inputmode="numeric" placeholder="nessuna"'), 'Sulla carta diventano cerchi da segnare a matita.') + '</div></section>'
        : '') +

      (S.cat === 'arma' ? '<section class="blocco"><h2>Arma</h2><div class="griglia">' + campo('Tipo d’arma', sel('sotto', SOTTO_ARMI)) + '</div></section>' : '') +
      (S.cat === 'armatura' ? '<section class="blocco"><h2>Armatura</h2><div class="griglia">' + campo('Peso dell’armatura', sel('sotto', SOTTO_ARMATURE)) + '</div></section>' : '') +

      '<section class="blocco"><h2>Statistiche</h2>' +
        (usaArma() ? '<div class="griglia">' + campo('Danni', inp('danni', 'placeholder="1d8 taglienti"')) + campo('Proprietà', inp('proprieta', 'placeholder="accurata, leggera"'), 'Separate da virgole: sulla carta si spiegano da sole.') + (S.formato === '2024' ? campo('Padronanza', sel('padronanza', [['', 'Nessuna'], ...PADRONANZE])) : '') + '</div>' : '') +
        (usaArmatura() ? '<div class="griglia">' + campo('Classe Armatura', inp('ca', 'placeholder="' + (S.cat === 'scudo' ? '+2' : '14 + Des (max 2)') + '"')) + campo('Forza', inp('forza', 'placeholder="For 13"')) + campo('Furtività', sel('furtivita', [['', 'Nessun effetto'], ['Svantaggio', 'Svantaggio']])) + '</div>' : '') +
        (S.cat === 'strumento' ? '<div class="griglia">' + campo('Caratteristica', sel('caratteristica', [['', '—'], ...CARATTERISTICHE])) + '</div>' : '') +
        (S.cat === 'cavalcatura' || S.cat === 'veicolo' ? '<div class="griglia">' + campo('Velocità', inp('velocita', 'placeholder="18 m"')) + campo('Capacità di trasporto', inp('capacita', 'placeholder="270 kg"')) + '</div>' : '') +
        (S.cat === 'veicolo' ? '<div class="griglia">' + campo('Equipaggio', inp('equipaggio')) + campo('Passeggeri', inp('passeggeri')) + campo('Carico', inp('carico')) + campo('CA', inp('ca')) + campo('PF', inp('pf')) + campo('Soglia di danno', inp('soglia')) + '</div>' : '') +
        '<div class="griglia">' + campo('Peso', inp('peso', 'placeholder="1,5 kg"')) + (mag ? '' : campo('Costo', inp('costo', 'placeholder="15 mo"'))) + '</div>' +
      '</section>' +

      '<section class="blocco"><h2>Descrizione</h2>' +
        campo('Cosa fa', '<textarea class="campo" data-k="descrizione" rows="7" placeholder="Cosa fa l’oggetto, come si attiva, cosa succede. Usa *asterischi* per il corsivo; i dadi come 2d6 si tirano con un tocco.">' + esc(S.descrizione) + '</textarea>') +
        campo('Nota del master', inp('nota', 'maxlength="160" placeholder="Trovata nella cripta di Valombra"'), 'Una riga in fondo alla carta, facoltativa.') +
        (S.tabelle ? '<p class="quieto-testo">L’oggetto ha ' + S.tabelle.length + (S.tabelle.length === 1 ? ' tabella, che resta' : ' tabelle, che restano') + ' com’è nel manuale.</p>' : '') +
      '</section>' +

      '<section class="blocco"><div class="blocco-testa"><h2>Illustrazione</h2><div class="riga-btn"><label class="btn quieto piccolo" for="ed-img">' + (S.id && Immagini.haPropria('hb:' + S.id) || immagineNuova ? 'Cambia immagine' : 'Carica un’immagine') + '</label>' + ((S.id && Immagini.haPropria('hb:' + S.id) && !togliImmagine) || immagineNuova ? '<button type="button" class="btn quieto piccolo" data-togli-img>Togli</button>' : '') + '</div></div>' +
        '<input type="file" id="ed-img" accept="image/*" hidden>' +
        '<p class="quieto-testo">' + (immagineNuova ? 'Immagine scelta: ' + esc(immagineNuova.name) + '. Si salva con l’oggetto.' : 'Senza immagine l’oggetto usa l’illustrazione della sua forma (anello, mantello, spada…). JPG, PNG o WebP: la riduco io.') + '</p>' +
      '</section>' +

      '<div class="barra-salva"><button type="button" class="btn quieto vai-anteprima" data-anteprima>Anteprima</button>' + (S.id ? '<button type="button" class="btn quieto" data-annulla>Annulla</button>' : '<button type="button" class="btn quieto" data-ricomincia>Ricomincia</button>') + '<button type="submit" class="btn azione">' + (S.id ? 'Salva le modifiche' : 'Salva tra i miei') + '</button></div>';
    anteprima(costruisci());
  };

  let urlNuova = null;
  const anteprima = (o) => {
    if (immagineNuova) { if (!urlNuova) urlNuova = URL.createObjectURL(immagineNuova); o.immagine = urlNuova; }
    else if (togliImmagine) o.immagine = null;
    else if (S.id) o._ref = 'hb:' + S.id;
    document.getElementById('palco-crea').innerHTML = Schede.disegna(o, stile, { ...Pocket.opzSchede(), dadi: false });
  };

  // Cambiando categoria i campi che non servono più restano nello stato ma non si salvano
  const cambiaCategoria = (k) => {
    S.cat = k;
    if (k === 'magico' && !TIPI_MAGICI.includes(S.sotto)) S.sotto = 'Oggetto meraviglioso';
    if (k === 'arma' && !SOTTO_ARMI.includes(S.sotto)) S.sotto = 'Mischia semplice';
    if (k === 'armatura' && !SOTTO_ARMATURE.some(x => x[0] === S.sotto)) S.sotto = 'Armatura media';
    if (k === 'scudo') { S.sotto = 'Scudo'; if (!S.ca) S.ca = '+2'; }
    if (k === 'equip') S.sotto = 'Equipaggiamento d’avventura';
    if (k === 'strumento') S.sotto = 'Strumenti';
    if (k === 'cavalcatura') S.sotto = 'Cavalcatura';
    if (k === 'veicolo') S.sotto = 'Veicolo';
    modulo();
  };

  const collega = () => {
    const f = document.getElementById('editor');
    f.addEventListener('input', (e) => {
      const t = e.target;
      if (!t.dataset.k) return;
      S[t.dataset.k] = t.value;
      if (t.dataset.k === 'nome') document.getElementById('titolo-crea').textContent = t.value || 'Nuovo oggetto';
      anteprima(costruisci());
    });
    f.addEventListener('change', (e) => {
      const t = e.target;
      if (t.tagName === 'SELECT' && t.dataset.k) {
        const prima = S[t.dataset.k];
        S[t.dataset.k] = t.value;
        // il valore segue la rarità finché l'utente non l'ha cambiato a mano
        if (t.dataset.k === 'rarita' || t.dataset.k === 'sotto') {
          const cons = /^(Pozione|Pergamena)$/;
          const vecchio = Variante.prezzoSuggerito(t.dataset.k === 'rarita' ? prima : S.rarita, S.formato, cons.test(t.dataset.k === 'sotto' ? prima : S.sotto));
          if (!S.prezzo || Number(S.prezzo) === vecchio) S.prezzo = Variante.prezzoSuggerito(S.rarita, S.formato, cons.test(S.sotto));
        }
        if (['sintonia', 'sotto', 'rarita'].includes(t.dataset.k)) modulo(); else anteprima(costruisci());
      }
      if (t.id === 'ed-img') {
        const file = t.files[0]; t.value = '';
        if (!file) return;
        if (file.size > 15e6) { Pocket.avviso('L’immagine è troppo grande: scegline una sotto i 15 MB'); return; }
        immagineNuova = file; togliImmagine = false; if (urlNuova) { URL.revokeObjectURL(urlNuova); urlNuova = null; }
        modulo();
      }
    });
    f.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.formato) { S.formato = b.dataset.formato; modulo(); }
      else if (b.dataset.cat) cambiaCategoria(b.dataset.cat);
      else if (b.dataset.suggerito) { S.prezzo = b.dataset.suggerito; modulo(); }
      else if (b.hasAttribute('data-togli-img')) { immagineNuova = null; if (urlNuova) { URL.revokeObjectURL(urlNuova); urlNuova = null; } togliImmagine = !!S.id; modulo(); }
      else if (b.hasAttribute('data-anteprima')) document.querySelector('.anteprima').scrollIntoView({ behavior: 'smooth', block: 'start' });
      else if (b.hasAttribute('data-ricomincia')) apri();
      else if (b.hasAttribute('data-annulla')) location.hash = '#inventario';
    });
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!S.nome.trim()) { Pocket.avviso('Dai un nome all’oggetto prima di salvarlo'); f.querySelector('[data-k="nome"]').focus(); return; }
      const o = costruisci();
      const salvato = Dati.salvaHB(o);
      if (!salvato) { Pocket.avviso('Non riesco a salvare: lo spazio del browser è pieno. Salva i tuoi oggetti in un file dalle Impostazioni.'); return; }
      Pocket.avviso((S.id ? 'Modifiche salvate: ' : 'Salvato tra i tuoi: ') + salvato.nome);
      S.id = salvato.id;
      const ref = 'hb:' + salvato.id;
      const dopo = immagineNuova ? Immagini.imposta(ref, immagineNuova) : (togliImmagine ? Immagini.togli(ref) : Promise.resolve());
      dopo.catch(() => Pocket.avviso('L’oggetto è salvato, ma non riesco a leggere l’immagine. Prova con un JPG o PNG.'))
        .finally(() => { immagineNuova = null; togliImmagine = false; if (urlNuova) { URL.revokeObjectURL(urlNuova); urlNuova = null; } if (typeof Account !== 'undefined') Account.cambiato('oggetto', salvato); if (quando) quando(salvato); });
    });

    const st = document.getElementById('stili-crea');
    st.innerHTML = Schede.STILI.map(s => '<button type="button" data-stile="' + s.id + '" aria-pressed="' + (s.id === stile) + '">' + s.nome + '</button>').join('');
    st.addEventListener('click', (e) => { const b = e.target.closest('[data-stile]'); if (!b) return; stile = b.dataset.stile; st.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); anteprima(costruisci()); });
  };

  let collegato = false;
  // apri(): oggetto vuoto; apri(o): modifica (homebrew) o copia (SRD, con la variante già applicata)
  const apri = (o, cb) => {
    if (!collegato) { collega(); collegato = true; }
    stile = Dati.pref('stile') || 'manuale';
    document.querySelectorAll('#stili-crea button').forEach(x => x.setAttribute('aria-pressed', x.dataset.stile === stile));
    S = o ? daOggetto(o) : vuoto();
    immagineNuova = null; togliImmagine = false;
    quando = cb || null;
    document.getElementById('titolo-crea').textContent = S.id ? S.nome : (o ? S.nome : 'Nuovo oggetto');
    modulo();
  };

  // Un oggetto già personalizzato, nella forma degli homebrew (per «Salva tra i miei»)
  const comeOggetto = (o) => { const prima = S; S = daOggetto(o); const r = costruisci(); S = prima; Object.keys(r).forEach(k => { if (k.startsWith('_')) delete r[k]; }); return r; };

  return { apri, costruisci, comeOggetto };
})();
