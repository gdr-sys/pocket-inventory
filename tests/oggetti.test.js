// Monete, varianti e dati degli oggetti.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const leggi = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

const OGGETTI = { 2014: JSON.parse(leggi('data/oggetti-2014.json')), 2024: JSON.parse(leggi('data/oggetti-2024.json')) };
const ctx = vm.createContext({ Dati: { base: (ed, id) => OGGETTI[ed].find((o) => o.id === id) } });
for (const f of ['js/testi.js', 'js/varianti.js']) vm.runInContext(leggi(f), ctx);
const T = vm.runInContext('T', ctx);
const Variante = vm.runInContext('Variante', ctx);

test('le monete si scrivono e si rileggono', () => {
  assert.equal(T.monete(1500), '1.500 mo');
  assert.equal(T.monete(0.5), '5 ma');
  assert.equal(T.monete(0.05), '5 mr');
  assert.equal(T.monete(0), '');
  assert.equal(T.leggiMonete('1.500 mo'), 1500);
  assert.equal(T.leggiMonete('5 ma'), 0.5);
});

test('i tiri restano nei limiti della formula', () => {
  for (let i = 0; i < 300; i++) {
    const r = T.tira('2d6 + 3');
    assert.ok(r.totale >= 5 && r.totale <= 15);
  }
  assert.equal(T.tira('niente'), null);
});

test('ogni oggetto ha nome, categoria nota e un id tutto suo', () => {
  for (const elenco of Object.values(OGGETTI)) {
    assert.ok(elenco.length > 400);
    assert.equal(new Set(elenco.map((o) => o.id)).size, elenco.length);
    for (const o of elenco) {
      assert.ok(o.nome, o.id);
      assert.ok(T.nomeCategoria(o.cat), o.id);
      if (o.cat === 'magico') assert.ok(T.nomeRarita(o.rarita), o.id);
    }
  }
});

test('un’arma normale diventa magica con il bonus', () => {
  const arma = OGGETTI[2024].find((o) => o.cat === 'arma'), prima = JSON.stringify(arma);
  const m = Variante.applica(arma, { bonus: 2 }, '2024');
  assert.equal(m.nome, arma.nome + ' +2');
  assert.equal(m.rarita, 'raro');
  assert.equal(JSON.stringify(arma), prima);
});
