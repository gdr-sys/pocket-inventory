/* Pocket Inventory — © 2026 Noemi Marcolini. Tutti i diritti riservati. Vedi LICENSE. */
/* ============================================================
   APP.JS — Le tre viste (Inventario, Crea, Mazzo), l'elenco con
   ricerca e filtri, la scheda con la barra di personalizzazione,
   le impostazioni. Indirizzi: #inventario, #inventario/2024:…,
   #crea, #crea/hb:…, #mazzo.
   ============================================================ */

const Pocket = (() => {
  const { esc, normal, nomeRarita, monete, ordineRarita } = T;
  const $ = (s) => document.querySelector(s);

  const stato = { ed: 'tutte', q: '', cat: 'magico', rar: '', sint: '', sel: null, varianti: {} };
  const TAVOLOZZE = [['ottone', 'oklch(62% .12 78)'], ['muschio', 'oklch(52% .13 132)'], ['brace', 'oklch(62% .17 52)'], ['grafite', 'oklch(45% .015 255)'], ['bosco', 'oklch(50% .12 160)'], ['cuoio', 'oklch(55% .12 70)'], ['inchiostro', 'oklch(48% .14 232)'], ['vino', 'oklch(48% .17 14)'], ['nero', 'oklch(20% 0 0)']];

  // ── Avvisi ──
  let timerAvviso = null;
  const avviso = (testo) => {
    const a = $('#avviso');
    a.textContent = testo; a.hidden = false;
    a.classList.remove('entra'); void a.offsetWidth; a.classList.add('entra');
    clearTimeout(timerAvviso); timerAvviso = setTimeout(() => { a.hidden = true; }, 3200);
  };
  const aggiornaConta = () => { const n = Dati.mazzo.length, c = $('#conta-mazzo'); c.textContent = n; c.hidden = n === 0; };

  // ── Elenco ──
  const ORDINE_CAT = Object.fromEntries(T.CATEGORIE.map(([k], i) => [k, i]));
  const filtrati = () => {
    const q = normal(stato.q.trim());
    return Dati.tutti().filter(o => {
      if (stato.ed !== 'tutte' && o._ed !== stato.ed) return false;
      if (stato.cat && o.cat !== stato.cat && !(stato.cat === 'armatura' && o.cat === 'scudo')) return false;
      if (stato.rar && (o.cat !== 'magico' || o.rarita !== stato.rar)) return false;
      if (stato.sint === 'si' && !o.sintonia) return false;
      if (stato.sint === 'no' && (o.sintonia || o.cat !== 'magico')) return false;
      if (q && !o._cerca.includes(q) && !(q.length > 2 && Dati.testoCompleto(o).includes(q))) return false;
      return true;
    }).sort((a, b) => {
      if (q) { const pa = a._cerca.startsWith(q) ? 0 : a._cerca.includes(q) ? 1 : 2, pb = b._cerca.startsWith(q) ? 0 : b._cerca.includes(q) ? 1 : 2; if (pa !== pb) return pa - pb; }
      return a.nome.localeCompare(b.nome, 'it') || a._ed.localeCompare(b._ed);
    });
  };

  const miniatura = (o) => {
    if (Dati.pref('illustrazioni') === false) return '';
    const i = Immagini.per(o);
    return i ? '<span class="mini-fig' + (i.generica ? ' generica' : '') + (i.propria ? ' propria' : '') + '" aria-hidden="true"><img src="' + esc(i.src) + '" alt="" loading="lazy" decoding="async"></span>' : '<span class="mini-fig vuota" aria-hidden="true"></span>';
  };
  const destraElenco = (o) => o.cat === 'magico' ? '<span class="rar" style="--tinta:' + Schede.tinta(o)[0] + ';--croma:' + Schede.tinta(o)[1] + '">' + esc(nomeRarita(o.rarita).replace('Rarità variabile', 'Variabile')) + '</span>' : '<span class="gs">' + esc(o.costo || '') + '</span>';
  const tipoBreve = (o) => o.cat === 'magico' ? (o.sotto || '') + (o.sintonia ? ' · sintonia' : '') : (o.danni ? o.danni : o.ca ? 'CA ' + o.ca : (o.sotto || T.nomeCategoria(o.cat, true)));

  const disegnaElenco = () => {
    const lista = filtrati();
    const ol = $('#lista');
    $('#conta-risultati').textContent = lista.length === 1 ? '1 oggetto' : lista.length + ' oggetti';
    if (!lista.length) {
      ol.innerHTML = '<li class="lista-vuota">' + (stato.ed === 'homebrew' && !Dati.homebrew.length ? 'Non hai ancora oggetti tuoi. Creane uno da <a href="#crea">Crea</a>, oppure apri un oggetto e scegli «Salva tra i miei».' : 'Nessun oggetto con questi filtri. Prova a cambiare categoria, rarità o edizione.') + '</li>';
      return;
    }
    ol.classList.toggle('con-fig', Dati.pref('illustrazioni') !== false);
    ol.innerHTML = lista.map(o =>
      '<li><button type="button" data-ref="' + esc(o._ref) + '"' + (o._ref === stato.sel ? ' aria-current="true"' : '') + '>' + miniatura(o) +
      '<span class="n">' + esc(o.nome) + '</span>' + destraElenco(o) +
      '<span class="t"><span class="ed' + (o._ed === 'homebrew' ? ' hb' : '') + '">' + (o._ed === 'homebrew' ? 'mio' : o._ed) + '</span>' + esc(tipoBreve(o)) + '</span></button></li>'
    ).join('');
  };

  const riempiFiltri = () => {
    $('#filtro-cat').innerHTML = '<option value="">Tutte</option>' + T.CATEGORIE.filter(([k]) => k !== 'scudo').map(([k, n]) => '<option value="' + k + '">' + n + (k === 'armatura' ? ' e scudi' : '') + '</option>').join('');
    $('#filtro-rar').innerHTML = '<option value="">Tutte</option>' + T.RARITA.map(([k, n]) => '<option value="' + k + '">' + n + '</option>').join('');
    $('#filtro-cat').value = stato.cat;
    aggiornaFiltriMagici();
  };
  const aggiornaFiltriMagici = () => {
    const vale = !stato.cat || stato.cat === 'magico';
    $('#gruppo-rar').hidden = !vale; $('#gruppo-sint').hidden = !vale;
    if (!vale) { stato.rar = ''; stato.sint = ''; $('#filtro-rar').value = ''; $('#filtro-sint').value = ''; }
  };

  const riepilogo = () => {
    const mag = Dati.srd.filter(o => o.cat === 'magico').length, eq = Dati.srd.length - mag, h = Dati.homebrew.length;
    $('#riepilogo').textContent = mag + ' oggetti magici e ' + eq + ' di equipaggiamento, 2014 e 2024' + (h ? ', più ' + h + (h === 1 ? ' tuo' : ' tuoi') : '');
  };

  // ── Scheda ──
  const oggettoCorrente = () => { const base = Dati.trova(stato.sel); return base ? Variante.applica(base, stato.varianti[stato.sel] || {}) : null; };

  const barraVariante = (o) => {
    const v = stato.varianti[o._ref] || {};
    const ed = o._formato || '2024';
    const m = oggettoCorrente();
    let h = '<label class="mini largo">Nuovo nome<input class="campo" id="var-nome" autocomplete="off" placeholder="Vuoto: resta ' + esc(m && v.nome ? Variante.applica(o, { ...v, nome: '' }).nome : o.nome) + '" value="' + esc(v.nome || '') + '"></label>';
    if (o.base) {
      const lista = o.base.ammessi.map(id => Dati.base(ed, id)).filter(Boolean).sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
      h += '<label class="mini">' + (o.base.tipo === 'arma' ? 'Arma' : 'Armatura') + '<select class="campo" id="var-base"><option value="">Come nel manuale</option>' + lista.map(b => '<option value="' + esc(b.id) + '"' + (v.base === b.id ? ' selected' : '') + '>' + esc(b.nome) + '</option>').join('') + '</select></label>';
    }
    if (Variante.puoBonus(o)) {
      const val = Number(v.bonus ?? Variante.bonusIniziale(o)) || 0;
      const scelte = (o.bonus ? [1, 2, 3] : [0, 1, 2, 3]);
      h += '<div class="mini">Bonus magico<div class="segmenti" role="group" aria-label="Bonus magico">' + scelte.map(n => '<button type="button" data-bonus="' + n + '" aria-pressed="' + (n === val) + '">' + (n ? '+' + n : 'Nessuno') + '</button>').join('') + '</div></div>';
    }
    if (o.cat === 'magico' || (m && m._magico)) {
      h += '<label class="mini">Cariche<input class="campo stretto" id="var-cariche" type="number" min="0" max="50" inputmode="numeric" placeholder="' + (o.cariche || 'nessuna') + '" value="' + esc(v.cariche ?? '') + '"></label>';
      h += '<label class="mini">Valore (mo)<input class="campo stretto" id="var-prezzo" type="number" min="0" inputmode="numeric" placeholder="' + esc(m && m.prezzo ? String(Math.round(m.prezzo)) : '') + '" value="' + esc(v.prezzo ?? '') + '"></label>';
    }
    h += '<label class="mini piena">Nota del master<input class="campo" id="var-nota" maxlength="160" autocomplete="off" placeholder="Per esempio: trovata nella cripta di Valombra" value="' + esc(v.nota || '') + '"></label>';
    const mod = Object.keys(v).some(k => v[k] !== '' && v[k] != null && !(k === 'bonus' && o.bonus && Number(v[k]) === 1));
    if (mod) h += '<button type="button" class="btn quieto" id="var-ripristina">Ripristina</button><p class="nota-variante">Personalizzato: la carta e la scheda usano questi valori. L’originale resta com’è.</p>';
    return h;
  };

  const disegnaScheda = () => {
    const base = Dati.trova(stato.sel);
    $('#vuoto-dettaglio').hidden = !!base;
    $('#pannello-scheda').hidden = !base;
    if (!base) return;
    const m = oggettoCorrente();
    $('#variante').innerHTML = barraVariante(base);
    const st = Dati.pref('stile');
    $('#palco').innerHTML = Schede.disegna(m, st, Pocket.opzSchede());
    barraCarta(base, st);
    $('#btn-modifica').hidden = base._ed !== 'homebrew';
    $('#btn-salva-hb').textContent = base._ed === 'homebrew' ? 'Duplica' : 'Salva tra i miei';
    $('#menu-altro [data-azione="elimina"]').hidden = base._ed !== 'homebrew';
    $('#menu-altro [data-azione="manda-gm"]').hidden = base._ed !== 'homebrew';
    $('#menu-altro [data-azione="confronta"]').hidden = !Dati.gemello(base);
    $('#menu-altro [data-azione="togli-immagine"]').hidden = !Immagini.haPropria(base._ref);
    $('#menu-altro [data-azione="immagine"]').textContent = Immagini.haPropria(base._ref) ? 'Cambia la tua immagine' : 'Usa una tua immagine';
    document.title = m.nome + ' · Pocket Inventory';
  };

  const POSIZIONI = [['fronte', 'Fronte'], ['retro', 'Retro'], ['entrambi', 'Fronte e retro'], ['nessuna', 'Nessuna']];
  const leggiInq = () => { try { return JSON.parse(localStorage.getItem('pi_inq') || '{}'); } catch (e) { return {}; } };
  const scriviInq = (o) => { try { localStorage.setItem('pi_inq', JSON.stringify(o)); } catch (e) {} };
  const segmenti = (nome, lista, val) => lista.map(([v, t]) => '<button type="button" data-' + nome + '="' + v + '" aria-pressed="' + (v === val) + '">' + t + '</button>').join('');
  const barraCarta = (base, st) => {
    const b = $('#barra-carta');
    b.hidden = st !== 'carta';
    if (b.hidden) return;
    const pos = Dati.pref('posizione') || 'fronte', alt = Dati.pref('altezza') || 'media';
    const q = leggiInq()[base._ref] || {};
    const conImg = pos !== 'nessuna';
    b.innerHTML = '<div class="gruppo"><span class="etichetta">Illustrazione</span><div class="segmenti" role="group" aria-label="Dove va l’illustrazione">' + segmenti('pos', POSIZIONI, pos) + '</div></div>' +
      (conImg && pos !== 'retro' ? '<div class="gruppo"><span class="etichetta">Altezza sul fronte</span><div class="segmenti" role="group" aria-label="Altezza dell’illustrazione">' + segmenti('alt', [['bassa', 'Bassa'], ['media', 'Media'], ['alta', 'Alta']], alt) + '</div></div>' : '') +
      (conImg ? '<div class="gruppo"><span class="etichetta">Inquadratura di questo oggetto</span><label class="cursore">Su e giù <input type="range" id="inq-y" min="0" max="100" value="' + (q.y ?? 50) + '"></label><label class="cursore">Zoom <input type="range" id="inq-z" min="100" max="300" value="' + Math.round((q.z ?? 1) * 100) + '"></label><button type="button" class="btn quieto piccolo" id="inq-reset"' + (q.y != null || q.z != null ? '' : ' hidden') + '>Centra</button></div>' : '');
  };

  const apriOggetto = (ref, { scorri = true } = {}) => {
    stato.sel = ref;
    document.querySelectorAll('#lista button[aria-current]').forEach(b => b.removeAttribute('aria-current'));
    const b = document.querySelector('#lista button[data-ref="' + CSS.escape(ref) + '"]');
    if (b) b.setAttribute('aria-current', 'true');
    disegnaScheda();
    $('#lavoro-inventario').classList.add('con-scheda');
    if (scorri && matchMedia('(max-width: 880px)').matches) window.scrollTo({ top: 0 });
    history.replaceState(null, '', '#inventario/' + ref);
  };

  const cambiaVariante = (k, val) => {
    const ref = stato.sel;
    stato.varianti[ref] = { ...(stato.varianti[ref] || {}), [k]: val };
    const v = stato.varianti[ref];
    Object.keys(v).forEach(x => { if (v[x] === '' || v[x] == null) delete v[x]; });
    if (!Object.keys(v).length) delete stato.varianti[ref];
    const att = document.activeElement?.id;
    disegnaScheda();
    if (att) document.getElementById(att)?.focus();
  };

  // ── Viste ──
  const mostraVista = (nome) => {
    document.querySelectorAll('.vista').forEach(v => { v.hidden = v.dataset.vista !== nome; });
    document.querySelectorAll('.voce').forEach(v => { if (v.dataset.vista === nome) v.setAttribute('aria-current', 'page'); else v.removeAttribute('aria-current'); });
  };

  const instrada = () => {
    const [vista, ref] = decodeURIComponent(location.hash.slice(1)).split('/');
    if (vista === 'crea') {
      mostraVista('crea');
      const o = ref ? Dati.trova(ref) : null;
      Editor.apri(o && o._ed === 'homebrew' ? o : null, (salvato) => { riepilogo(); disegnaElenco(); location.hash = '#inventario/' + salvato._ref; });
      document.title = 'Crea · Pocket Inventory';
    } else if (vista === 'mazzo') {
      mostraVista('mazzo'); Mazzo.disegna(); document.title = 'Mazzo · Pocket Inventory';
    } else {
      mostraVista('inventario');
      if (ref && Dati.trova(ref)) { if (ref !== stato.sel) apriOggetto(ref, { scorri: false }); else disegnaScheda(); }
      else document.title = 'Pocket Inventory';
    }
    window.scrollTo(0, 0);
  };

  // ── Impostazioni ──
  const applicaTema = () => {
    let t = Dati.pref('tema');
    if (t === 'sistema') t = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    document.documentElement.dataset.theme = t;
    const c = Dati.pref('colore');
    if (c && c !== 'ottone') document.documentElement.dataset.colore = c; else delete document.documentElement.dataset.colore;
    document.querySelector('meta[name="theme-color"]').content = getComputedStyle(document.body).backgroundColor;
    document.querySelectorAll('#temi button').forEach(b => b.setAttribute('aria-pressed', b.dataset.tema === Dati.pref('tema')));
    document.querySelectorAll('#tavolozze button').forEach(b => b.setAttribute('aria-pressed', b.dataset.colore === (c || 'ottone')));
  };

  const scaricaFile = (nome, testo) => {
    const url = URL.createObjectURL(new Blob([testo], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: nome });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // ── Avvio ──
  const collega = () => {
    let t = null;
    $('#cerca').addEventListener('input', (e) => { stato.q = e.target.value; clearTimeout(t); t = setTimeout(disegnaElenco, 90); });
    $('#cerca').addEventListener('keydown', (e) => { if (e.key === 'ArrowDown') { e.preventDefault(); $('#lista button')?.focus(); } if (e.key === 'Enter') { const b = $('#lista button'); if (b) apriOggetto(b.dataset.ref); } });
    document.querySelector('.filtri').addEventListener('click', (e) => {
      const b = e.target.closest('[data-ed]'); if (!b) return;
      stato.ed = b.dataset.ed;
      document.querySelectorAll('[data-ed]').forEach(x => x.setAttribute('aria-pressed', x === b));
      disegnaElenco();
    });
    $('#filtro-cat').addEventListener('change', (e) => { stato.cat = e.target.value; aggiornaFiltriMagici(); disegnaElenco(); });
    $('#filtro-rar').addEventListener('change', (e) => { stato.rar = e.target.value; disegnaElenco(); });
    $('#filtro-sint').addEventListener('change', (e) => { stato.sint = e.target.value; disegnaElenco(); });
    $('#lista').addEventListener('click', (e) => { const b = e.target.closest('button[data-ref]'); if (b) apriOggetto(b.dataset.ref); });
    $('#lista').addEventListener('keydown', (e) => {
      const b = e.target.closest('button[data-ref]'); if (!b) return;
      const li = b.parentElement;
      if (e.key === 'ArrowDown') { e.preventDefault(); li.nextElementSibling?.querySelector('button')?.focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); (li.previousElementSibling?.querySelector('button') || $('#cerca')).focus(); }
    });

    $('#torna-elenco').addEventListener('click', () => {
      $('#lavoro-inventario').classList.remove('con-scheda');
      history.replaceState(null, '', '#inventario');
      const b = document.querySelector('#lista button[aria-current="true"]');
      if (b) { b.scrollIntoView({ block: 'center' }); b.focus({ preventScroll: true }); }
    });

    // stili
    const st = $('#stili');
    st.innerHTML = '<div class="segmenti" role="group" aria-label="Stile della scheda">' + Schede.STILI.map(s => '<button type="button" data-stile="' + s.id + '" aria-pressed="' + (s.id === Dati.pref('stile')) + '">' + s.nome + '</button>').join('') + '</div><div class="interruttori" role="group" aria-label="Opzioni di visualizzazione">' +
      '<button type="button" data-illustrazioni aria-pressed="' + (Dati.pref('illustrazioni') !== false) + '">Illustrazioni</button></div>';
    st.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-illustrazioni')) { Dati.pref('illustrazioni', Dati.pref('illustrazioni') === false); b.setAttribute('aria-pressed', Dati.pref('illustrazioni') !== false); disegnaElenco(); }
      else { Dati.pref('stile', b.dataset.stile); st.querySelectorAll('[data-stile]').forEach(x => x.setAttribute('aria-pressed', x === b)); }
      disegnaScheda();
    });

    // personalizzazione
    const vr = $('#variante');
    vr.addEventListener('change', (e) => {
      const id = e.target.id;
      if (id === 'var-base') cambiaVariante('base', e.target.value);
      if (id === 'var-nome') cambiaVariante('nome', e.target.value);
      if (id === 'var-nota') cambiaVariante('nota', e.target.value);
      if (id === 'var-cariche') cambiaVariante('cariche', e.target.value);
      if (id === 'var-prezzo') cambiaVariante('prezzo', e.target.value);
    });
    vr.addEventListener('keydown', (e) => { if (['var-nome', 'var-nota', 'var-cariche', 'var-prezzo'].includes(e.target.id) && e.key === 'Enter') e.target.dispatchEvent(new Event('change', { bubbles: true })); });
    vr.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.bonus != null) { cambiaVariante('bonus', b.dataset.bonus === '0' ? '' : b.dataset.bonus); document.querySelector('[data-bonus="' + b.dataset.bonus + '"]')?.focus(); }
      if (b.id === 'var-ripristina') { delete stato.varianti[stato.sel]; disegnaScheda(); }
    });

    // dadi
    document.addEventListener('click', (e) => {
      const d = e.target.closest('.dado'); if (!d) return;
      const r = T.tira(d.dataset.dado); if (!r) return;
      avviso(d.dataset.dado + ' → ' + r.totale + (r.dadi.length > 1 || r.bonus ? '  (' + r.dadi.join(' + ') + (r.bonus ? (r.bonus > 0 ? ' + ' : ' − ') + Math.abs(r.bonus) : '') + ')' : ''));
    });

    // azioni della scheda
    $('#btn-mazzo').addEventListener('click', () => { Dati.aggiungiMazzo(stato.sel, stato.varianti[stato.sel]); aggiornaConta(); avviso(oggettoCorrente().nome + ' è nel mazzo'); });
    $('#btn-salva-hb').addEventListener('click', () => {
      const base = Dati.trova(stato.sel);
      const m = oggettoCorrente();
      const copia = Editor.comeOggetto(m);
      copia.id = '';
      copia.origine = base.origine || (base._ed !== 'homebrew' ? base.id : undefined);
      if (base._ed === 'homebrew' && !stato.varianti[stato.sel]?.nome) copia.nome = m.nome + ' (copia)';
      const s = Dati.salvaHB(copia);
      if (!s) { avviso('Non riesco a salvare: lo spazio del browser è pieno.'); return; }
      delete stato.varianti[stato.sel];
      riepilogo(); disegnaElenco(); avviso('Salvato tra i tuoi: ' + s.nome); apriOggetto(s._ref, { scorri: false });
    });
    $('#btn-modifica').addEventListener('click', () => { location.hash = '#crea/' + stato.sel; });
    const menu = $('#menu-altro'), altro = $('#btn-altro');
    const chiudiMenu = () => { menu.hidden = true; altro.setAttribute('aria-expanded', 'false'); };
    altro.addEventListener('click', (e) => { e.stopPropagation(); const ap = menu.hidden; menu.hidden = !ap; altro.setAttribute('aria-expanded', String(ap)); if (ap) menu.querySelector('button:not([hidden])')?.focus(); });
    document.addEventListener('click', (e) => { if (!menu.hidden && !e.target.closest('#menu-altro')) chiudiMenu(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { chiudiMenu(); altro.focus(); } });
    menu.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-azione]'); if (!b) return;
      const az = b.dataset.azione;
      if (az === 'elimina' && !b.dataset.conferma) { b.dataset.conferma = '1'; b.textContent = 'Tocca ancora per eliminare'; return; }
      chiudiMenu();
      const m = oggettoCorrente();
      if (az === 'manda-gm') { Passaggio.manda([Dati.trova(stato.sel)]); return; }
      if (az === 'immagine') { $('#file-immagine').click(); return; }
      if (az === 'togli-immagine') { await Immagini.togli(stato.sel); disegnaElenco(); disegnaScheda(); avviso('Torna l’illustrazione dell’app'); return; }
      if (az === 'stampa') { if (Dati.pref('stile') === 'carta') { Dati.aggiungiMazzo(stato.sel, stato.varianti[stato.sel]); aggiornaConta(); Mazzo.stampa(); } else window.print(); }
      if (az === 'testo') {
        try { await navigator.clipboard.writeText(Schede.testoSemplice(m)); avviso('Scheda copiata come testo'); } catch (err) { avviso('Il browser non ha permesso la copia'); }
      }
      if (az === 'confronta') {
        const base = Dati.trova(stato.sel), altra = Dati.gemello(base);
        const [a, c] = base._ed === '2014' ? [base, altra] : [altra, base];
        $('#confronto-griglia').innerHTML = [a, c].map(x => '<div>' + Schede.disegna(x, Dati.pref('stile') === 'carta' ? 'manuale' : Dati.pref('stile'), {}) + '</div>').join('');
        $('#titolo-confronto').textContent = a.nome + ': 2014 e 2024';
        $('#confronto').showModal();
      }
      if (az === 'elimina') {
        const nome = m.nome;
        Dati.eliminaHB(stato.sel); stato.sel = null; aggiornaConta(); riepilogo(); disegnaElenco(); disegnaScheda();
        history.replaceState(null, '', '#inventario'); avviso(nome + ' eliminato');
        b.textContent = 'Elimina dai miei'; delete b.dataset.conferma;
      }
    });

    // regolazioni della carta
    const bc = $('#barra-carta');
    bc.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.pos) { Dati.pref('posizione', b.dataset.pos); disegnaScheda(); }
      else if (b.dataset.alt) { Dati.pref('altezza', b.dataset.alt); disegnaScheda(); }
      else if (b.id === 'inq-reset') { const o = leggiInq(); delete o[stato.sel]; scriviInq(o); disegnaScheda(); }
    });
    bc.addEventListener('input', (e) => {
      if (e.target.id !== 'inq-y' && e.target.id !== 'inq-z') return;
      const o = leggiInq(); const q = o[stato.sel] || {};
      if (e.target.id === 'inq-y') q.y = +e.target.value; else q.z = +e.target.value / 100;
      o[stato.sel] = q; scriviInq(o);
      document.querySelectorAll('#palco .c-fig img, #palco .rt-fig img').forEach(img => {
        img.style.objectPosition = '50% ' + (q.y ?? 50) + '%';
        img.style.transform = 'scale(' + (q.z ?? 1) + ')'; img.style.transformOrigin = '50% ' + (q.y ?? 50) + '%';
      });
      const r = bc.querySelector('#inq-reset'); if (r) r.hidden = false;
    });
    bc.addEventListener('change', (e) => { if (e.target.id === 'inq-y' || e.target.id === 'inq-z') disegnaScheda(); });

    // illustrazione in grande
    const lente = $('#lente');
    const apriLente = (el) => { $('#lente-img').src = el.dataset.ingrandisci; $('#lente-nome').textContent = el.dataset.nome || ''; lente.classList.toggle('propria', el.classList.contains('propria')); lente.showModal(); };
    document.addEventListener('click', (e) => { const f = e.target.closest('[data-ingrandisci]'); if (f) apriLente(f); });
    document.addEventListener('keydown', (e) => { const f = e.target.closest && e.target.closest('[data-ingrandisci]'); if (f && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); apriLente(f); } });
    lente.addEventListener('click', (e) => { if (e.target === lente || e.target.closest('.tavola')) lente.close(); });

    // immagine propria
    $('#file-immagine').addEventListener('change', async (e) => {
      const f = e.target.files[0]; e.target.value = ''; if (!f || !stato.sel) return;
      if (f.size > 15e6) { avviso('L’immagine è troppo grande: scegline una sotto i 15 MB'); return; }
      try { await Immagini.imposta(stato.sel, f); disegnaElenco(); disegnaScheda(); avviso('Immagine aggiornata: la vedi anche sulle carte'); }
      catch (err) { avviso('Non riesco a leggere questa immagine. Prova con un JPG, PNG o WebP.'); }
    });

    // account
    const contoInfo = (i) => {
      const b = $('#apri-account');
      b.dataset.stato = i.dentro ? i.stato : '';
      const img = b.querySelector('img'); if (i.foto) { img.src = i.foto; img.hidden = false; } else img.hidden = true;
      b.setAttribute('aria-label', i.dentro ? 'Account: ' + i.email : 'Accedi per salvare i tuoi oggetti ovunque');
      $('#conto-fuori').hidden = i.dentro; $('#conto-dentro').hidden = !i.dentro;
      if (i.dentro) {
        $('#conto-chi').textContent = i.nome ? i.nome + ' · ' + i.email : i.email;
        const ora = i.ultima ? ' alle ' + new Date(i.ultima).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) : '';
        $('#conto-stato').textContent = { sincronizzo: 'Sto sincronizzando…', ok: 'Tutto salvato online' + ora + '.', offline: 'Sei offline: salvo qui e sincronizzo appena torni online.', errore: Account.errore() || 'La sincronizzazione non è riuscita.' }[i.stato] || '';
      }
    };
    Account.ascolta(contoInfo);
    document.addEventListener('pi:sincronizzato', () => { riepilogo(); disegnaElenco(); aggiornaConta(); });
    const erroreConto = (e) => { const p = $('#conto-errore'); p.textContent = Account.messaggio(e); p.hidden = false; };
    const conto = async (fn) => { $('#conto-errore').hidden = true; try { await fn(); } catch (e) { erroreConto(e); } };
    $('#apri-account').addEventListener('click', () => { applicaTema(); $('#impostazioni').showModal(); Account.caricaFirebase().catch(() => {}); });
    $('#conto-google').addEventListener('click', () => conto(() => Account.conGoogle()));
    $('#conto-entra').addEventListener('click', () => conto(() => Account.conEmail($('#conto-mail').value.trim(), $('#conto-pw').value, false)));
    $('#conto-crea').addEventListener('click', () => conto(() => Account.conEmail($('#conto-mail').value.trim(), $('#conto-pw').value, true)));
    $('#conto-recupera').addEventListener('click', () => conto(async () => { const m = $('#conto-mail').value.trim(); if (!m) throw { code: 'auth/invalid-email' }; await Account.recupera(m); avviso('Ti ho mandato un’email per scegliere una nuova password'); }));
    $('#conto-esci').addEventListener('click', () => conto(() => Account.esci()));
    $('#conto-elimina').addEventListener('click', () => EliminaAccount.chiedi({
      cancella: ['L’account, che è lo stesso di Pocket Bestiary, Pocket Inventory e Pocket Grimoire.', 'Tutto quello che hai salvato online in queste tre app: mostri, oggetti, incantesimi, mazzi, immagini e link condivisi.'],
      resta: ['Quello che vedi su questo dispositivo. Per sicurezza salvalo prima in un file.'],
      password: Account.haPassword(), esegui: Account.elimina, messaggio: Account.messaggio,
      fatto: () => avviso('Account eliminato'),
    }));
    $('#conto-sync').addEventListener('click', () => conto(() => Account.sincronizza()));

    // impostazioni
    $('#apri-impostazioni').addEventListener('click', () => { applicaTema(); $('#impostazioni').showModal(); });
    $('#temi').addEventListener('click', (e) => { const b = e.target.closest('[data-tema]'); if (!b) return; Dati.pref('tema', b.dataset.tema); applicaTema(); });
    $('#tavolozze').innerHTML = TAVOLOZZE.map(([id, col]) => '<button type="button" data-colore="' + id + '" style="background:' + col + '" aria-label="Tavolozza ' + id + '" title="' + id + '"></button>').join('');
    $('#tavolozze').addEventListener('click', (e) => { const b = e.target.closest('[data-colore]'); if (!b) return; Dati.pref('colore', b.dataset.colore); applicaTema(); });
    matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => { if (Dati.pref('tema') === 'sistema') applicaTema(); });
    $('#esporta').addEventListener('click', () => {
      if (!Dati.homebrew.length) { avviso('Non hai ancora oggetti tuoi da salvare'); return; }
      scaricaFile('pocket-inventory-oggetti.json', Dati.esportaHB()); avviso(Dati.homebrew.length + (Dati.homebrew.length === 1 ? ' oggetto salvato nel file' : ' oggetti salvati nel file'));
    });
    $('#manda-gm').addEventListener('click', () => { $('#impostazioni').close(); Passaggio.manda(Dati.homebrew); });
    $('#ricevi-gm').addEventListener('click', () => { $('#impostazioni').close(); Passaggio.incolla(); });
    $('#importa').addEventListener('change', async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try { const n = Dati.importaHB(await f.text()); riepilogo(); disegnaElenco(); avviso(n ? n + (n === 1 ? ' oggetto caricato' : ' oggetti caricati') : 'Nel file non ho trovato oggetti'); }
      catch (err) { avviso('Il file non è un salvataggio di Pocket Inventory'); }
      e.target.value = '';
    });

    window.addEventListener('hashchange', () => { if (!Passaggio.daIndirizzo()) instrada(); });
    Mazzo.collega();
  };

  const avvia = async () => {
    collega();
    applicaTema();
    aggiornaConta();
    try {
      await Promise.all([Dati.carica(), Immagini.carica()]);
    } catch (e) {
      $('#riepilogo').textContent = 'Non riesco a caricare gli oggetti. Se hai aperto il file direttamente dal computer, avvia l’app da un server (vedi LEGGIMI).';
      return;
    }
    Account.avvia();
    riempiFiltri();
    riepilogo();
    disegnaElenco();
    if (!location.hash) history.replaceState(null, '', '#inventario');
    const arrivo = location.hash.startsWith('#ricevi=') ? location.hash : '';
    if (arrivo) history.replaceState(null, '', '#inventario');
    instrada();
    if (arrivo) Passaggio.daTesto(arrivo);
    if (!stato.sel && matchMedia('(min-width: 881px)').matches && (location.hash === '#inventario' || location.hash === '')) {
      const primo = Dati.trova('2024:borsa_conservante') || Dati.srd.find(o => o.cat === 'magico');
      if (primo) apriOggetto(primo._ref, { scorri: false });
    }
    if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !/^(localhost|127\.)/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => {});
  };

  document.addEventListener('DOMContentLoaded', avvia);
  return { avviso, aggiornaConta, opzSchede: () => ({ formato: Dati.pref('formato'), coloreTipo: Dati.pref('coloreTipo'), illustrazioni: Dati.pref('illustrazioni') !== false, immagine: (Dati.pref('posizione') || 'fronte') !== 'nessuna', posizione: Dati.pref('posizione') || 'fronte', altezza: Dati.pref('altezza') || 'media' }) };
})();
