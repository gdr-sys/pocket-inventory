/* Pocket Inventory — © 2026 Noemi Marcolini. Tutti i diritti riservati. Vedi LICENSE. */
/* ============================================================
   VARIANTI.JS — Come si personalizza un oggetto senza toccare
   l'originale. Una variante può avere:
     nome      nome nuovo
     base      id dell'arma o armatura su cui poggia l'oggetto magico
               (Ammazzadraghi → spada lunga)
     bonus     0-3: per gli oggetti "+1, +2 o +3" e per rendere
               magica un'arma, un'armatura o uno scudo normali
     cariche   quante cariche disegnare sulla carta
     prezzo    in mo
     nota      una riga del master ("trovata nella cripta")
   Qui c'è anche il glossario breve di proprietà e padronanze.
   ============================================================ */

const Variante = (() => {
  // Genere della parola che regge la rarità: arma rara, anello raro
  const FEMMINILI = /^(arma|armatura|bacchetta|verga|pozione|pergamena|munizione)/i;
  const rar = (k, sotto) => {
    const n = T.nomeRarita(k).toLowerCase();
    if (!FEMMINILI.test(sotto || '')) return n;
    return n.replace(/raro$/, 'rara').replace(/leggendario$/, 'leggendaria').replace(/^artefatto$/, 'manufatto');
  };

  // Rarità di un'arma, armatura o scudo +N
  const RAR_BONUS = { arma: ['non_comune', 'raro', 'molto_raro'], scudo: ['non_comune', 'raro', 'molto_raro'], armatura: ['raro', 'molto_raro', 'leggendario'] };
  // Valore base per rarità (Guida del DM 2024; per il 2014 i prezzi "sensati" della comunità)
  const VALORE = {
    '2024': { comune: 100, non_comune: 400, raro: 4000, molto_raro: 40000, leggendario: 200000 },
    '2014': { comune: 75, non_comune: 300, raro: 2750, molto_raro: 27500, leggendario: 100000 },
  };
  const PREZZO_BONUS_14 = { arma: [1000, 4000, 16000], scudo: [1500, 6000, 24000], armatura: [1500, 6000, 24000] };
  const valore = (k, ed) => (VALORE[ed === '2014' ? '2014' : '2024'][k] || 0);

  // Dalla frase "non comune (+1), rara (+2) o molto rara (+3)" la rarità del bonus N
  const rarDaTesto = (testo, n) => {
    const pezzo = String(testo || '').split(/,| o /).find(p => p.includes('(+' + n + ')'));
    if (!pezzo) return null;
    const x = T.normal(pezzo);
    if (x.includes('leggendari')) return 'leggendario';
    if (x.includes('molto rar')) return 'molto_raro';
    if (x.includes('non comun')) return 'non_comune';
    if (x.includes('rar')) return 'raro';
    if (x.includes('comun')) return 'comune';
    return null;
  };

  const tipoBonus = (o) => o.cat === 'scudo' || /scudo/i.test(o.nome) && o.cat === 'magico' ? 'scudo' : (o.cat === 'armatura' || o.sotto === 'Armatura') ? 'armatura' : 'arma';
  // L'oggetto si può portare a +1/+2/+3?
  const puoBonus = (o) => !!o.bonus || ['arma', 'armatura', 'scudo'].includes(o.cat);
  const bonusIniziale = (o) => (o.bonus ? 1 : 0);

  const applica = (o, v = {}) => {
    const m = JSON.parse(JSON.stringify(o));
    Object.keys(o).forEach(k => { if (k.startsWith('_')) m[k] = o[k]; });
    const ed = o._formato || '2024';
    const vuota = !v || !Object.keys(v).some(k => v[k] !== '' && v[k] != null);
    if (o.bonus && (v.bonus == null || v.bonus === '')) v = { ...v, bonus: 1 };

    // Oggetto di base (arma o armatura vera sotto la magia)
    if (v.base && o.base) {
      const b = Dati.base(ed, v.base);
      if (b) {
        ['danni', 'proprieta', 'padronanza', 'ca', 'forza', 'furtivita', 'peso'].forEach(k => { if (b[k] != null) m[k] = b[k]; });
        m._baseNome = b.nome;
        m._baseCosto = b.costo;
        m.sottotipo = b.nome.toLowerCase();
        if (/^(arma|armatura|munizione|scudo)\s*\+1, \+2 o \+3$/i.test(o.nome)) m.nome = b.nome;
      }
    }

    // Bonus +N
    const n = Number(v.bonus) || 0;
    if (n > 0 && puoBonus(o)) {
      m._bonus = n;
      const tb = tipoBonus(o);
      if (o.cat === 'magico') {
        m.rarita = rarDaTesto(o.rarita_testo, n) || m.rarita;
        m.nome = m.nome.replace(/\s*\+1, \+2 o \+3$/, '') + ' +' + n;
        m.descrizione = String(m.descrizione || '').replace(/bonus ai tiri/, 'bonus di +' + n + ' ai tiri').replace(/bonus alla (CA|Classe Armatura)/, 'bonus di +' + n + ' alla $1');
        if (o.bonus) m.rarita_testo = undefined;
      } else {
        // un'arma o un'armatura normale diventa magica
        m._magico = true;
        m.rarita = RAR_BONUS[tb][n - 1];
        m.nome = m.nome + ' +' + n;
        const frase = tb === 'arma'
          ? 'Arma magica: +' + n + ' ai tiri per colpire e ai tiri per i danni.'
          : tb === 'scudo' ? 'Scudo magico: oltre al normale bonus dello scudo, +' + n + ' alla Classe Armatura.' : 'Armatura magica: +' + n + ' alla Classe Armatura.';
        m.descrizione = frase + (m.descrizione ? '\n' + m.descrizione : '');
        m.prezzo = ed === '2014' ? PREZZO_BONUS_14[tb][n - 1] : valore(m.rarita, ed) + T.leggiMonete(o.costo);
      }
    }

    if (v.nome && String(v.nome).trim()) m.nome = String(v.nome).trim();
    if (v.cariche !== '' && v.cariche != null) m.cariche = Math.max(0, Math.min(50, Number(v.cariche) || 0));
    if (v.prezzo !== '' && v.prezzo != null) m.prezzo = Number(v.prezzo) || 0;
    else if (o.cat === 'magico' && m._baseCosto && ed === '2024' && m.prezzo) m.prezzo = m.prezzo + T.leggiMonete(m._baseCosto);
    if (v.nota && String(v.nota).trim()) m.nota = String(v.nota).trim();
    if (!vuota) m._variante = true;
    return m;
  };

  // Prezzo suggerito per un oggetto (per l'editor e la barra della variante)
  const prezzoSuggerito = (k, ed, consumabile) => { const x = valore(k, ed); return consumabile ? x / 2 : x; };

  // ── Glossario breve, per le carte dei giocatori ──
  const PROPRIETA = {
    accurata: 'Per colpire e per i danni usi Forza o Destrezza, a scelta (lo stesso modificatore per tutti e due).',
    'due mani': 'Serve impugnarla a due mani per attaccare.',
    lancio: 'Si può lanciare per un attacco a distanza, con la stessa caratteristica che useresti in mischia.',
    munizioni: 'Ogni attacco consuma una munizione; finito lo scontro ne recuperi la metà.',
    portata: 'Aggiunge 1,5 m alla tua portata, anche per gli attacchi di opportunità.',
    ricarica: 'Spari un solo colpo per azione, azione bonus o reazione, anche se hai più attacchi.',
    versatile: 'Si usa a una o due mani; a due mani fa il danno tra parentesi.',
    speciale: 'Ha regole proprie, scritte nella descrizione.',
  };
  const PROP_ED = {
    leggera: {
      '2014': 'Con un’arma leggera in ogni mano, puoi usare l’azione bonus per attaccare con l’altra (senza modificatore ai danni).',
      '2024': 'Dopo aver attaccato con un’arma leggera, puoi attaccare con un’altra arma leggera come azione bonus (senza modificatore positivo ai danni).',
    },
    pesante: {
      '2014': 'Le creature Piccole hanno svantaggio ai tiri per colpire.',
      '2024': 'Con Forza (in mischia) o Destrezza (a distanza) sotto 13 hai svantaggio ai tiri per colpire.',
    },
  };
  const PADRONANZA = {
    'colpo di striscio': 'Se manchi una creatura, le infliggi comunque danni pari al modificatore che hai usato per attaccare.',
    'doppio fendente': 'Una volta per turno, dopo un colpo in mischia puoi attaccare un’altra creatura entro 1,5 m dalla prima.',
    fiaccare: 'La creatura colpita ha svantaggio al suo prossimo tiro per colpire, prima dell’inizio del tuo turno.',
    graffio: 'Una volta per turno, l’attacco in più della proprietà leggera rientra nell’azione di Attacco invece che nell’azione bonus.',
    lentezza: 'La creatura colpita perde 3 m di velocità fino all’inizio del tuo prossimo turno.',
    rovesciamento: 'La creatura colpita deve superare un tiro salvezza su Costituzione (CD 8 + modificatore + competenza) o cade prona.',
    spinta: 'Puoi spingere la creatura colpita, se Grande o più piccola, fino a 3 m lontano da te.',
    vessazione: 'Hai vantaggio al tuo prossimo tiro per colpire contro la creatura colpita, prima della fine del tuo prossimo turno.',
  };
  const defProprieta = (p, ed) => {
    const x = T.normal(p).replace(/\s*\(.*$/, '').replace(/\s+\d.*$/, '').trim();
    if (PROP_ED[x]) return PROP_ED[x][ed === '2014' ? '2014' : '2024'];
    return PROPRIETA[x] || '';
  };
  const defPadronanza = (p) => PADRONANZA[T.normal(p)] || '';

  return { applica, rar, puoBonus, bonusIniziale, tipoBonus, prezzoSuggerito, defProprieta, defPadronanza, RAR_BONUS };
})();
