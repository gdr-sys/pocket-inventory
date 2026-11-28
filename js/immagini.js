/* Pocket Inventory — © 2026 Noemi Marcolini. Tutti i diritti riservati. Vedi LICENSE. */
/* ============================================================
   IMMAGINI.JS — L'illustrazione di ogni oggetto, in quest'ordine:
     1. l'immagine caricata dall'utente (IndexedDB, per oggetto)
     2. l'illustrazione dell'app per quell'oggetto (img/oggetti/<id>.webp)
     3. l'illustrazione della sua forma, dedotta dal nome
        (mantello, stivali, anello…) o dalla categoria
        (img/oggetti/forma-<nome>.webp)
   Le illustrazioni dell'app sono incisioni originali in bianco e
   nero, elencate in img/oggetti/indice.json.
   ============================================================ */

const Immagini = (() => {
  let indice = new Set(), ver = '';
  const proprie = new Map();   // ref → objectURL
  const DB = 'pi_immagini', STORE = 'img';

  const apriDB = () => new Promise((ok, ko) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  });
  const tx = async (modo, fn) => {
    const db = await apriDB();
    return new Promise((ok, ko) => { const t = db.transaction(STORE, modo); const res = fn(t.objectStore(STORE)); t.oncomplete = () => ok(res && res.result); t.onerror = () => ko(t.error); });
  };

  const carica = async () => {
    try { const j = await fetch('img/oggetti/indice.json', { cache: 'no-cache' }).then(r => r.json()); const l = Array.isArray(j) ? j : j.l; ver = Array.isArray(j) ? '' : '?v=' + j.v; indice = new Set(l); } catch (e) { indice = new Set(); }
    const attesa = new Promise(ok => setTimeout(ok, 2000));
    try {
      await Promise.race([attesa, (async () => {
        const db = await apriDB();
        await new Promise((ok) => {
          const t = db.transaction(STORE, 'readonly'), st = t.objectStore(STORE);
          const c = st.openCursor();
          c.onsuccess = () => { const cur = c.result; if (cur) { proprie.set(cur.key, URL.createObjectURL(cur.value)); cur.continue(); } else ok(); };
          c.onerror = () => ok();
        });
      })()]);
    } catch (e) { /* IndexedDB non disponibile: solo le illustrazioni dell'app */ }
  };

  // Forma dell'oggetto: prima le parole del nome, poi la categoria
  const PAROLE = [
    [/\banell/, 'anello'], [/\bbacchett/, 'bacchetta'], [/\bverga\b|\bscettro/, 'verga'], [/\bbaston[ei]\b(?! ferrato)/, 'bastone'],
    [/\bpozion|\bfiltro|\bolio\b|\belisir|\bantitossina|\bacido|\bacqua santa|\bfuoco dell|\bveleno|\bfiala|\bampolla|\bbottiglia/, 'pozione'],
    [/\bpergamen|\bcarta\b/, 'pergamena'], [/\bmantell/, 'mantello'], [/\bstival|\bscarpe|\bpantofol/, 'stivali'], [/\bguant|\bmanopol/, 'guanti'],
    [/\bbraccial/, 'bracciali'], [/\belmo|\bcorona|\bdiadema|\bfascia/, 'elmo'], [/\bcintur/, 'cintura'],
    [/\bamulet|\bmedaglion|\bcollana|\btalisman|\bscarabeo|\bsimbolo sacro|\bspilla|\bperiapt/, 'amuleto'],
    [/\bborsa|\bsacc[oa]\b|\bsacchett|\bbisaccia|\bbuco portatile|\bzaino|\bdotazione/, 'borsa'],
    [/\bgemm|\bpietra|\bperl[ae]\b|\bcristall|\bdiamant|\brubino|\bsmeraldo/, 'gemma'], [/\bsfer[ae]\b|\bglobo|\bbiglia/, 'sfera'],
    [/\blibr|\btomo|\bmanuale|\bvolume|\bgrimorio/, 'libro'], [/\bveste|\btunica|\babit[oi]\b|\bcostume/, 'veste'],
    [/\btappet/, 'tappeto'], [/\bcorno|\bcorno del/, 'corno'], [/\bflaut|\blira|\bliuto|\bstrumento musicale|\btamburo|\bcornamusa|\bviola|\bciaramella|\bdulcimer|\bzampogna|\bcorno da/, 'strumento-musicale'],
    [/\bstatuin|\bfigurin/, 'statuina'], [/\bocchial|\blenti\b|\blente\b|\bcannocchial/, 'occhiali'], [/\bscopa/, 'scopa'], [/\bmazzo di|\bcarte\b/, 'carte'],
    [/\blantern|\blampad|\bcandel/, 'lanterna'], [/\btorcia/, 'torcia'], [/\bcorda|\brampino|\bcatena/, 'corda'], [/\bchiav|\bserratur|\blucchett/, 'chiave'],
    [/\bspecchi/, 'specchio'], [/\bcubo|\bscatol|\bforzier|\bscrigno|\bbaul/, 'forziere'], [/\bali\b|\bpiuma/, 'ali'],
    [/\bfrecc|\bquadrell|\bmunizion|\bproiettil|\baghi\b/, 'freccia'],
  ];
  const ARMI = [[/\barco|\bbalestr|\bfiond|\bcerbottan/, 'arco'], [/\bascia|\baccett|\bbipenne/, 'ascia'], [/\bmartell|\bmazza|\bmaglio|\bmorning|\bmazzafrust|\brandell|\bclava|\bbastone ferrato|\bflagell/, 'mazza'],
    [/\blancia|\btridente|\balabard|\bfalcion|\bpicca|\bgiavellott|\bfalce/, 'lancia'], [/\bpugnal|\bfalcett|\bdaga/, 'pugnale'], [/\bspad|\bscimitarr|\bstocc|\blama\b|\bammazza|\bvendicatore|\bruba nove vite/, 'spada']];
  const forma = (o) => {
    const n = T.normal(o._baseNome ? o._baseNome + ' ' + o.nome : o.nome);
    if (o.cat === 'arma' || o.sotto === 'Arma') { for (const [re, f] of ARMI) if (re.test(n)) return f; if (/munizion|frecc/.test(n)) return 'freccia'; return 'spada'; }
    if (o.cat === 'scudo' || /\bscudo/.test(n)) return 'scudo';
    if (o.cat === 'armatura' || o.sotto === 'Armatura') return 'armatura';
    if (o.cat === 'cavalcatura') return 'cavallo';
    if (o.cat === 'veicolo') return /barca|nave|galea|veliero|drakkar|vascello|chiatta|imbarcaz|aerea|aereo/.test(n) ? 'nave' : 'carro';
    for (const [re, f] of PAROLE) if (re.test(n)) return f;
    if (o.sotto === 'Anello') return 'anello';
    if (o.sotto === 'Bacchetta') return 'bacchetta';
    if (o.sotto === 'Verga') return 'verga';
    if (o.sotto === 'Bastone') return 'bastone';
    if (o.sotto === 'Pozione') return 'pozione';
    if (o.sotto === 'Pergamena') return 'pergamena';
    if (o.cat === 'strumento') return 'strumenti';
    if (o.cat === 'equip') return 'borsa';
    return 'forziere';
  };

  const slug = (id) => T.normal(id).replace(/[^a-z0-9_-]+/g, '_').replace(/_+/g, '_');
  // Restituisce { src, propria, generica }
  const per = (o) => {
    if (!o) return null;
    const ref = o._ref;
    if (ref && proprie.has(ref)) return { src: proprie.get(ref), propria: true };
    if (o.immagine) return { src: o.immagine, propria: true };
    // Il nome del file è l'id senza accenti né apostrofi: le due edizioni dello stesso oggetto condividono l'illustrazione
    const ids = [o.id, o.origine].filter(Boolean).map(slug);
    for (const id of ids) if (indice.has(id)) return { src: 'img/oggetti/' + id + '.webp' + ver };
    const f = 'forma-' + forma(o);
    if (indice.has(f)) return { src: 'img/oggetti/' + f + '.webp' + ver, generica: true };
    return null;
  };

  const riduci = (file, lato = 768) => new Promise((ok, ko) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, lato / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob(b => b ? ok(b) : ko(new Error('conversione')), 'image/webp', .85);
    };
    img.onerror = () => { URL.revokeObjectURL(url); ko(new Error('immagine non leggibile')); };
    img.src = url;
  });

  const imposta = async (ref, file) => {
    const blob = await riduci(file);
    await tx('readwrite', st => st.put(blob, ref));
    if (proprie.has(ref)) URL.revokeObjectURL(proprie.get(ref));
    proprie.set(ref, URL.createObjectURL(blob));
    return blob;
  };
  const togli = async (ref) => {
    await tx('readwrite', st => st.delete(ref));
    if (proprie.has(ref)) URL.revokeObjectURL(proprie.get(ref));
    proprie.delete(ref);
  };
  const haPropria = (ref) => proprie.has(ref);
  const comeDataURL = async (ref) => {
    const b = await tx('readonly', st => st.get(ref));
    if (!b) return null;
    return new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); });
  };
  const daDataURL = async (ref, dataURL) => { const b = await fetch(dataURL).then(r => r.blob()); await tx('readwrite', st => st.put(b, ref)); proprie.set(ref, URL.createObjectURL(b)); };

  return { carica, per, forma, slug, imposta, togli, haPropria, comeDataURL, daDataURL };
})();
