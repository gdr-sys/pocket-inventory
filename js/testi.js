/* Pocket Inventory — © 2026 Noemi Marcolini. Tutti i diritti riservati. Vedi LICENSE. */
/* ============================================================
   TESTI.JS — Piccoli attrezzi condivisi: escape, testo con
   *corsivo*, rarità e categorie con i loro nomi, monete, tiro
   dei dadi.
   ============================================================ */

const T = (() => {
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  // *corsivo* e **grassetto** come nei dati SRD; i dadi diventano pulsanti da tirare
  const inline = (s, { dadi = false } = {}) => {
    let h = esc(s)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>');
    if (dadi) h = h.replace(/\b(\d+d\d+(?:\s*[+\-−]\s*\d+)?)/g, '<button type="button" class="dado" data-dado="$1">$1</button>');
    return h;
  };
  const paragrafi = (s, opz) => String(s ?? '').split(/\n+/).filter(x => x.trim()).map(x => inline(x, opz));

  // Rarità: chiave e nome
  const RARITA = [
    ['comune', 'Comune'], ['non_comune', 'Non comune'], ['raro', 'Raro'], ['molto_raro', 'Molto raro'],
    ['leggendario', 'Leggendario'], ['artefatto', 'Artefatto'], ['variabile', 'Rarità variabile'],
  ];
  const nomeRarita = (k) => (RARITA.find(r => r[0] === k) || [0, ''])[1];
  const ordineRarita = (k) => { const i = RARITA.findIndex(r => r[0] === k); return i < 0 ? 9 : i; };

  const CATEGORIE = [
    ['magico', 'Oggetti magici', 'Oggetto magico'], ['arma', 'Armi', 'Arma'], ['armatura', 'Armature', 'Armatura'], ['scudo', 'Scudi', 'Scudo'],
    ['equip', 'Equipaggiamento', 'Equipaggiamento'], ['strumento', 'Strumenti', 'Strumento'], ['cavalcatura', 'Cavalcature', 'Cavalcatura'], ['veicolo', 'Veicoli', 'Veicolo'],
  ];
  const nomeCategoria = (k, singolare) => { const c = CATEGORIE.find(x => x[0] === k); return c ? c[singolare ? 2 : 1] : ''; };

  // 1500 → "1.500 mo"; 0.5 → "5 ma"; 0.05 → "5 mr"
  const num = (n) => String(Math.round(Number(n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const monete = (mo) => {
    const v = Number(mo);
    if (!isFinite(v) || v <= 0) return '';
    if (v >= 1) return num(v) + ' mo';
    if (v >= 0.1) return num(v * 10) + ' ma';
    return num(v * 100) + ' mr';
  };
  // "1.500 mo" → 1500 (per sommare il costo dell'arma al valore magico)
  const leggiMonete = (s) => {
    const m = String(s || '').replace(/\.(?=\d{3})/g, '').replace(',', '.').match(/([\d.]+)\s*(mo|ma|mr|me|mp)\b/i);
    if (!m) return 0;
    return Number(m[1]) * ({ mo: 1, ma: 0.1, mr: 0.01, me: 0.5, mp: 10 }[m[2].toLowerCase()] || 1);
  };

  const segno = (n) => (n >= 0 ? '+' : '−') + Math.abs(n);
  const maiuscola = (s) => String(s || '').replace(/^./, c => c.toUpperCase());

  // Tiro di una formula "2d6 + 3"
  const tira = (formula) => {
    const m = String(formula).replace(/−/g, '-').match(/(\d+)d(\d+)(?:\s*([+-])\s*(\d+))?/);
    if (!m) return null;
    const n = +m[1], f = +m[2], b = m[4] ? (m[3] === '-' ? -1 : 1) * +m[4] : 0;
    const dadi = Array.from({ length: Math.min(n, 100) }, () => 1 + Math.floor(Math.random() * f));
    return { totale: dadi.reduce((a, x) => a + x, 0) + b, dadi, bonus: b };
  };

  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const normal = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, "'");

  return { esc, inline, paragrafi, RARITA, nomeRarita, ordineRarita, CATEGORIE, nomeCategoria, num, monete, leggiMonete, segno, maiuscola, tira, id, normal };
})();
