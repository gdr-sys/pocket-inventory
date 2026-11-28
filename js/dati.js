/* Pocket Inventory — © 2026 Noemi Marcolini. Tutti i diritti riservati. Vedi LICENSE. */
/* ============================================================
   DATI.JS — Gli oggetti: SRD 5.1 (2014), SRD 5.2.1 (2024) e quelli
   dell'utente (homebrew, in localStorage). Ogni oggetto ha:
     _ref      chiave unica ("2014:borsa_conservante", "hb:k3x9…")
     _ed       '2014' | '2024' | 'homebrew'
     _formato  '2014' | '2024'  (come si impagina la scheda)
   Il mazzo delle carte e le preferenze stanno qui accanto.
   ============================================================ */

const Dati = (() => {
  const CHIAVI = { hb: 'pi_homebrew', mazzo: 'pi_mazzo', prefs: 'pi_prefs' };
  const leggi = (k, def) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? def; } catch (e) { return def; } };
  const scrivi = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };

  let srd = [];
  let homebrew = leggi(CHIAVI.hb, []);
  let mazzo = leggi(CHIAVI.mazzo, []);
  let prefs = { tema: 'sistema', colore: 'ottone', stile: 'manuale', formato: 'poker', taglio: true, retro: false, coloreTipo: true, ...leggi(CHIAVI.prefs, {}) };

  const prepara = (o, ed, formato) => {
    o._ed = ed;
    o._formato = formato;
    o._ref = (ed === 'homebrew' ? 'hb' : ed) + ':' + o.id;
    o._cerca = T.normal(o.nome);
    return o;
  };

  const testoCompleto = (o) => {
    if (o._testo) return o._testo;
    const parti = [o.nome, o.sotto, o.sottotipo, o.descrizione, (o.proprieta || []).join(' '), o.padronanza];
    (o.tabelle || []).forEach(t => parti.push(t.titolo, t.righe.flat().join(' ')));
    o._testo = T.normal(parti.join(' '));
    return o._testo;
  };

  let equip = { '2014': new Map(), '2024': new Map() };
  const carica = async () => {
    const [a, b] = await Promise.all([
      fetch('data/oggetti-2014.json').then(r => r.json()),
      fetch('data/oggetti-2024.json').then(r => r.json()),
    ]);
    srd = [...a.map(o => prepara(o, '2014', '2014')), ...b.map(o => prepara(o, '2024', '2024'))];
    equip = { '2014': new Map(a.filter(o => o.cat !== 'magico').map(o => [o.id, o])), '2024': new Map(b.filter(o => o.cat !== 'magico').map(o => [o.id, o])) };
    homebrew.forEach(o => prepara(o, 'homebrew', o.formato === '2014' ? '2014' : '2024'));
  };

  const tutti = () => [...homebrew, ...srd];
  const trova = (ref) => tutti().find(o => o._ref === ref) || null;
  // Armi e armature normali di un'edizione, per scegliere l'oggetto di base
  const base = (ed, id) => equip[ed === '2014' ? '2014' : '2024'].get(id) || null;
  const armi = (ed) => [...equip[ed === '2014' ? '2014' : '2024'].values()].filter(o => o.cat === 'arma');
  const armature = (ed) => [...equip[ed === '2014' ? '2014' : '2024'].values()].filter(o => o.cat === 'armatura');
  // Lo stesso oggetto nell'altra edizione (per il confronto)
  const gemello = (o) => {
    if (o._ed === 'homebrew') return null;
    const altra = o._ed === '2014' ? '2024' : '2014';
    const n = T.normal(o.nome);
    return srd.find(x => x._ed === altra && x.cat === o.cat && (x.id === o.id || T.normal(x.nome) === n)) || null;
  };

  // ── Homebrew ──
  const pulisci = (o) => {
    const c = JSON.parse(JSON.stringify(o));
    Object.keys(c).forEach(k => { if (k.startsWith('_')) delete c[k]; });
    return c;
  };
  const sync = (tipo, dato) => { if (typeof Account !== 'undefined') Account.cambiato(tipo, dato); };
  const salvaHB = (o, { daRemoto = false } = {}) => {
    const c = pulisci(o);
    if (!c.id || !String(c.id).startsWith('hb')) c.id = 'hb' + T.id();
    if (!daRemoto || !c.aggiornato) c.aggiornato = new Date().toISOString();
    const i = homebrew.findIndex(x => x.id === c.id);
    prepara(c, 'homebrew', c.formato === '2014' ? '2014' : '2024');
    if (i >= 0) homebrew[i] = c; else homebrew.unshift(c);
    const ok = scrivi(CHIAVI.hb, homebrew.map(pulisci));
    if (ok && !daRemoto) sync('oggetto', c);
    return ok ? c : null;
  };
  const eliminaHB = (ref) => {
    const via = homebrew.find(o => o._ref === ref);
    if (via) sync('elimina', via.id);
    homebrew = homebrew.filter(o => o._ref !== ref);
    scrivi(CHIAVI.hb, homebrew.map(pulisci));
    mazzo = mazzo.filter(x => x.ref !== ref);
    scrivi(CHIAVI.mazzo, mazzo);
  };
  const esportaHB = () => JSON.stringify({ app: 'Pocket Inventory', versione: 1, oggetti: homebrew.map(pulisci) }, null, 2);
  const importaHB = (testo) => {
    const d = JSON.parse(testo);
    const lista = Array.isArray(d) ? d : (d.oggetti || []);
    let n = 0;
    lista.forEach(o => { if (o && o.nome && o.cat) { salvaHB(o); n++; } });
    return n;
  };

  // ── Mazzo ──
  const aggiungiMazzo = (ref, varianti) => { mazzo.push({ k: T.id(), ref, varianti: { ...(varianti || {}) } }); scrivi(CHIAVI.mazzo, mazzo); sync('stato'); };
  const togliMazzo = (k) => { mazzo = mazzo.filter(x => x.k !== k); scrivi(CHIAVI.mazzo, mazzo); sync('stato'); };
  const svuotaMazzo = () => { mazzo = []; scrivi(CHIAVI.mazzo, mazzo); sync('stato'); };
  const spostaMazzo = (k, d) => {
    const i = mazzo.findIndex(x => x.k === k), j = i + d;
    if (i < 0 || j < 0 || j >= mazzo.length) return;
    [mazzo[i], mazzo[j]] = [mazzo[j], mazzo[i]];
    scrivi(CHIAVI.mazzo, mazzo);
  };
  const duplicaMazzo = (k) => {
    const i = mazzo.findIndex(x => x.k === k); if (i < 0) return;
    mazzo.splice(i + 1, 0, { ...mazzo[i], k: T.id(), varianti: { ...mazzo[i].varianti } });
    scrivi(CHIAVI.mazzo, mazzo); sync('stato');
  };

  const pref = (k, v) => { if (v === undefined) return prefs[k]; prefs[k] = v; scrivi(CHIAVI.prefs, prefs); sync('stato'); return v; };

  return {
    carica, tutti, trova, base, armi, armature, gemello, testoCompleto,
    get srd() { return srd; }, get homebrew() { return homebrew; }, get mazzo() { return mazzo; },
    salvaHB, eliminaHB, esportaHB, importaHB,
    aggiungiMazzo, togliMazzo, svuotaMazzo, spostaMazzo, duplicaMazzo, pref,
  };
})();
