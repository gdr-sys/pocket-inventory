/* Pocket Inventory — © 2026 Noemi Marcolini. Tutti i diritti riservati. Vedi LICENSE. */
/* ============================================================
   PASSAGGIO.JS — Gli oggetti creati da te vanno e vengono da
   Pocket GM Screen. Viaggiano dentro il link (dopo il #, quindi non
   passano da nessun server) o in un file. Chi riceve vede l'elenco
   e conferma. Le conversioni tra le due schede le fa Pocket GM
   Screen (js/passaggio.js): qui si legge e si scrive solo il formato
   di questa app. Stesso file in Pocket Bestiary, cambia APP.
   Quello che arriva può venire da altre persone: si tengono solo
   campi semplici, senza codice di pagina.
   ============================================================ */

const Passaggio = (() => {
  const APP = { nome: 'Pocket Inventory', chiave: 'oggetti', uno: 'oggetto', tanti: 'oggetti', evento: 'pi:sincronizzato', vista: '#inventario/', host: 'pocket-inventory' };
  const MAX_CODICE = 400000, MAX_TESTO = 3000000, MAX_VOCI = 300, LINK_LUNGO = 60000;
  const { esc } = T;
  const $ = (s) => document.querySelector(s);
  const quanti = (n) => n + ' ' + (n === 1 ? APP.uno : APP.tanti);

  // Le anteprime di un ramo si parlano tra loro: ramo.pocket-….pages.dev → ramo.pocketgmscreen.pages.dev
  const indirizzo = () => {
    const m = location.hostname.match(/^([\w-]+)\.pocket-[\w-]+\.pages\.dev$/);
    return 'https://' + (m ? m[1] + '.' : '') + 'pocketgmscreen.pages.dev/';
  };

  // ── Il codice nel link: z = compresso, j = testo semplice ──
  const inBase64 = (b) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const daBase64 = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const codifica = async (dati) => {
    const b = new TextEncoder().encode(JSON.stringify(dati));
    if (typeof CompressionStream === 'undefined') return 'j' + inBase64(b);
    return 'z' + inBase64(new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()));
  };
  const decodifica = async (codice) => {
    if (codice.length > MAX_CODICE) throw Error('lungo');
    const b = daBase64(codice.slice(1));
    if (codice[0] === 'j') return JSON.parse(new TextDecoder().decode(b));
    if (codice[0] !== 'z') throw Error('codice');
    const r = new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), pezzi = [];
    for (let n = 0; ;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > MAX_TESTO) { r.cancel(); throw Error('grande'); } pezzi.push(value); }
    return JSON.parse(await new Blob(pezzi).text());
  };

  // ── Pulizia di quello che arriva ──
  const semplice = (v, giro = 0) => {
    if (typeof v === 'string') return v.replace(/[<>]/g, '').slice(0, 20000);
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    if (typeof v === 'boolean') return v;
    if (!v || giro > 5) return undefined;
    if (Array.isArray(v)) return v.slice(0, 100).map((x) => semplice(x, giro + 1)).filter((x) => x !== undefined);
    if (typeof v !== 'object') return undefined;
    const o = {};
    Object.keys(v).slice(0, 80).forEach((k) => { if (!/^[a-z]\w{0,39}$/i.test(k) || k === 'constructor') return; const x = semplice(v[k], giro + 1); if (x !== undefined) o[k] = x; });
    return o;
  };
  const testo = (v, max = 200) => (typeof v === 'string' || typeof v === 'number' ? String(v).slice(0, max) : '');
  // La forma che le schede si aspettano, anche se nel link manca qualcosa
  const TESTI = ['sotto', 'sottotipo', 'costo', 'danni', 'padronanza', 'ca', 'forza', 'furtivita', 'caratteristica', 'velocita', 'capacita', 'equipaggio', 'passeggeri', 'carico', 'pf', 'soglia', 'peso', 'nota'];
  const forma = (v) => {
    if (!T.CATEGORIE.some((c) => c[0] === v.cat)) return null;
    const o = { cat: v.cat, descrizione: testo(v.descrizione, 20000) };
    TESTI.forEach((k) => { const x = testo(v[k], 400); if (x) o[k] = x; });
    if (Array.isArray(v.proprieta)) { const p = v.proprieta.map((x) => testo(x)).filter(Boolean); if (p.length) o.proprieta = p; }
    if (v.cat === 'magico') {
      o.sotto = o.sotto || 'Oggetto meraviglioso';
      o.rarita = T.RARITA.some((r) => r[0] === v.rarita) ? v.rarita : 'comune';
      o.sintonia = v.sintonia === true ? true : testo(v.sintonia) || false;
      if (Number(v.prezzo) > 0) o.prezzo = Number(v.prezzo);
      if (Number(v.cariche) > 0) o.cariche = Math.min(50, Math.round(Number(v.cariche)));
    }
    if (Array.isArray(v.tabelle)) { const l = v.tabelle.filter((x) => x && Array.isArray(x.colonne) && Array.isArray(x.righe)).map((x) => ({ titolo: testo(x.titolo), colonne: x.colonne.map((c) => testo(c)), righe: x.righe.filter(Array.isArray).map((r) => r.map((c) => testo(c, 2000))) })); if (l.length) o.tabelle = l; }
    if (/^\w{1,60}$/.test(v.origine || '')) o.origine = v.origine;
    return o;
  };
  const sotto = (v) => [v.sotto || T.nomeCategoria(v.cat, true), v.rarita ? T.nomeRarita(v.rarita) : ''].filter(Boolean).join(' · ');
  const pulisci = (grezzo) => {
    if (!grezzo || typeof grezzo !== 'object' || Array.isArray(grezzo)) return null;
    const v = semplice(grezzo), nome = testo(v.nome, 120).trim();
    if (!nome) return null;
    const c = forma(v); if (!c) return null;
    c.nome = nome; c.formato = v.formato === '2014' ? '2014' : '2024';
    c.id = /^hb[\w-]{1,60}$/.test(v.id || '') ? v.id : '';
    if (/^https:\/\/[^\s"'()\\]{4,500}$/.test(v.immagine || '')) c.immagine = v.immagine; else delete c.immagine;
    delete c.aggiornato;
    return JSON.parse(JSON.stringify(c));
  };
  const gia = (v) => Dati.homebrew.find((x) => v.id && x.id === v.id) || Dati.homebrew.find((x) => T.normal(x.nome) === T.normal(v.nome)) || null;

  // ── Finestra ──
  const finestra = (titolo, corpo) => {
    let d = $('#passaggio');
    if (!d) { d = document.createElement('dialog'); d.className = 'finestra'; d.id = 'passaggio'; d.setAttribute('aria-labelledby', 'titolo-passaggio'); document.body.appendChild(d); }
    d.innerHTML = '<div class="finestra-corpo"><div class="finestra-testa"><h2 id="titolo-passaggio">' + titolo + '</h2><button type="button" class="tondo" data-chiudi aria-label="Chiudi"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>' + corpo + '</div>';
    d.querySelector('[data-chiudi]').addEventListener('click', () => d.close());
    if (!d.open) d.showModal();
    return d;
  };

  // Manda: il link è già pronto quando si tocca, così il browser non blocca la nuova pagina
  const manda = async (voci) => {
    if (!voci.length) { Pocket.avviso('Non hai ancora ' + APP.tanti + ' tuoi da mandare'); return; }
    const dati = { app: APP.nome, versione: 1, [APP.chiave]: voci.map((v) => { const c = JSON.parse(JSON.stringify(v)); Object.keys(c).forEach((k) => { if (k.startsWith('_')) delete c[k]; }); if (!/^https:/.test(c.immagine || '')) delete c.immagine; return c; }) };
    const link = indirizzo() + '#ricevi=' + await codifica(dati), lungo = link.length > LINK_LUNGO;
    const d = finestra('Manda a Pocket GM Screen',
      '<p>' + (voci.length === 1 ? '«' + esc(voci[0].nome) + '» arriva' : quanti(voci.length) + ' arrivano') + ' tra gli homebrew della campagna che scegli.</p>' +
      (lungo ? '<p class="quieto-testo">Sono troppi per un link solo: scarica il file, poi in Pocket GM Screen apri Compendio, Homebrew, Altre app Pocket.</p>' : '') +
      '<div class="riga-btn">' + (lungo ? '' : '<a class="btn azione" href="' + esc(link) + '" target="_blank" rel="noopener">Apri Pocket GM Screen</a><button type="button" class="btn quieto" data-copia>Copia il link</button>') +
      '<button type="button" class="btn ' + (lungo ? 'azione' : 'quieto') + '" data-file>Scarica il file</button></div>' +
      (lungo ? '' : '<p class="quieto-testo">Se hai messo Pocket GM Screen sulla schermata Home, copia il link e incollalo lì: Compendio, Homebrew, Altre app Pocket. Le immagini caricate da questo dispositivo restano qui.</p>'));
    d.querySelector('[data-copia]')?.addEventListener('click', async () => { try { await navigator.clipboard.writeText(link); Pocket.avviso('Link copiato'); } catch (e) { Pocket.avviso('Il browser non ha permesso la copia: usa il file'); } });
    d.querySelector('[data-file]').addEventListener('click', () => {
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(dati, null, 2)], { type: 'application/json' }));
      a.download = APP.host + '-per-gm-screen.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    });
  };

  // Riceve: elenco con le spunte, poi si salva
  const ricevi = (dati) => {
    const grezzi = dati && Array.isArray(dati[APP.chiave]) ? dati[APP.chiave].slice(0, MAX_VOCI) : [];
    const voci = grezzi.map(pulisci).filter(Boolean);
    if (!voci.length) { Pocket.avviso('Qui dentro non ho trovato ' + APP.tanti); return; }
    const d = finestra(voci.length === 1 ? 'È arrivato un ' + APP.uno : 'Sono arrivati ' + quanti(voci.length),
      '<p>Scegli cosa tenere tra i tuoi.</p><div class="ps-lista">' + voci.map((v, i) => '<label class="ps-voce"><input type="checkbox" data-i="' + i + '" checked><span><strong>' + esc(v.nome) + '</strong><small>' + esc(sotto(v)) + (gia(v) ? ' · ce l’hai già: si aggiorna' : '') + '</small></span></label>').join('') + '</div>' +
      '<div class="riga-btn"><button type="button" class="btn azione" data-salva></button></div>');
    const scelti = () => [...d.querySelectorAll('[data-i]:checked')].map((x) => voci[+x.dataset.i]);
    const conta = () => { const n = scelti().length, b = d.querySelector('[data-salva]'); b.disabled = !n; b.textContent = n ? 'Salva ' + quanti(n) : 'Scegline almeno uno'; };
    d.onchange = conta; conta();
    d.querySelector('[data-salva]').addEventListener('click', () => {
      let ultimo = null, n = 0;
      scelti().forEach((v) => { const p = gia(v); const s = Dati.salvaHB({ ...v, id: p ? p.id : v.id, ...(p && p.immagine && !v.immagine ? { immagine: p.immagine } : {}), ...(p && p.origine && !v.origine ? { origine: p.origine } : {}) }); if (s) { ultimo = s; n++; } });
      d.close();
      if (!n) { Pocket.avviso('Non riesco a salvare: lo spazio del browser è pieno.'); return; }
      document.dispatchEvent(new Event(APP.evento));
      location.hash = APP.vista + ultimo._ref;
      Pocket.avviso(n === 1 ? 'Salvato tra i tuoi: ' + ultimo.nome : quanti(n) + ' salvati tra i tuoi');
    });
  };

  const daTesto = async (t) => {
    t = String(t || '').trim();
    const m = t.match(/#ricevi=([\w-]+)/);
    try { ricevi(m ? await decodifica(m[1]) : JSON.parse(t)); }
    catch (e) { Pocket.avviso('Questo link non si legge: copialo di nuovo, tutto intero'); }
  };
  const incolla = () => {
    const d = finestra('Ricevi da Pocket GM Screen', '<p>In Pocket GM Screen apri Compendio, Homebrew, Altre app Pocket e copia il link per ' + APP.nome + '.</p><label class="campo-lab">Il link<input class="campo" id="ps-link" autocomplete="off" inputmode="url" placeholder="Incolla qui"></label><div class="riga-btn"><button type="button" class="btn azione" data-leggi>Leggi il link</button></div>');
    const vai = () => daTesto($('#ps-link').value);
    d.querySelector('[data-leggi]').addEventListener('click', vai);
    $('#ps-link').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); vai(); } });
    $('#ps-link').focus();
  };

  // Aperti da un link di Pocket GM Screen
  const daIndirizzo = () => { if (!location.hash.startsWith('#ricevi=')) return false; const h = location.hash; history.replaceState(null, '', APP.vista.slice(0, -1)); daTesto(h); return true; };

  return { manda, incolla, ricevi, daTesto, daIndirizzo, _codifica: codifica, _pulisci: pulisci };
})();
