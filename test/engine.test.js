import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, advance, preview, coach, DEFAULT_DECISION, inventoryValue, quantity, validateDecision } from '../src/engine.js';
const d = extra => ({ ...DEFAULT_DECISION, ...extra });
test('opening balance sheet reconciles with invested capital', () => {
  const s = createGame(); assert.equal(s.cash + inventoryValue(s), s.initialCapital);
});
test('same seed and decisions reproduce all six rounds without mutating previous state', () => {
  const play = () => { let s = createGame(); for (let i = 0; i < 6; i++) s = advance(s, d({ supplier: 'agile', orderQty: 11000, safetyWeeks: 0 })); return s; };
  assert.deepEqual(play(), play());
  const s = createGame(), before = structuredClone(s); advance(s, d()); assert.deepEqual(s, before);
});
test('cash plus inventory equals initial capital plus cumulative earnings for many policies', () => {
  for (let seed = 0; seed < 80; seed++) {
    let s = createGame(seed);
    for (let round = 0; round < 6; round++) {
      const supplier = ['agile', 'balanced', 'economy'][(seed + round) % 3];
      const decision = d({ supplier, orderQty: 8500 + ((seed + round) % 5) * 1000, safetyWeeks: (round % 3) / 2, promotion: seed % 3 === 0, price: 9 + seed % 4 });
      try { s = advance(s, decision); } catch (e) { assert.match(e.message, /现金不足/); break; }
      assert.ok(Math.abs(s.cash + inventoryValue(s) - s.initialCapital - s.cumulativeProfit) < 0.15);
      for (const b of [...s.raw, ...s.finished, ...s.pipeline]) assert.ok(b.qty > 0 && b.unitCost > 0);
      const r = s.history.at(-1); assert.equal(r.sold + r.shortage, r.demand); assert.ok(r.service >= 0 && r.service <= 1);
      assert.ok(r.produced <= r.capacity);
    }
  }
});
test('one round lead time does not arrive in the ordering round', () => {
  const s = advance(createGame(), d()); assert.equal(s.history[0].arrived, 0); assert.equal(s.pipeline[0].due, 2); assert.equal(s.history[0].produced, 6000);
});
test('local supply arrives in time for production', () => {
  const s = advance(createGame(), d({ supplier: 'agile', orderQty: 10000 }));
  assert.equal(s.history[0].arrived, 10000); assert.equal(s.history[0].produced, 11000);
});
test('material and finished goods cannot disappear except sales or documented waste', () => {
  let s = createGame();
  for (let i = 0; i < 6; i++) {
    const before = quantity(s.raw) + quantity(s.finished) + quantity(s.pipeline);
    s = advance(s, d({ orderQty: 10000, supplier: 'agile', forecast: 16000, price: 15 }));
    const r = s.history.at(-1);
    assert.equal(before + 10000, quantity(s.raw) + quantity(s.finished) + quantity(s.pipeline) + r.sold + r.wasteQty);
  }
});
test('old stock expires and is charged to earnings', () => {
  const initial = createGame();
  initial.finished = [{ qty: 30000, unitCost: 5, expires: 1 }]; initial.initialCapital = initial.cash + inventoryValue(initial);
  const s = advance(initial, d({ orderQty: 0, forecast: 1000, safetyWeeks: 0, price: 15 }));
  assert.ok(s.history[0].wasteQty > 0); assert.ok(s.history[0].costs.waste > 0); assert.equal(quantity(s.finished), 0);
});
test('higher prices reduce demand and promotions increase demand for the same seed', () => {
  const run = extra => advance(createGame(), d(extra)).history[0];
  assert.ok(run({ price: 12 }).demand < run({ price: 10 }).demand);
  assert.ok(run({ promotion: true }).demand > run({ promotion: false }).demand);
});
test('preview reflects maintenance and overtime, without changing state', () => {
  let s = createGame(); for (let i = 0; i < 3; i++) s = advance(s, d({ supplier: 'agile', orderQty: 11000 }));
  const before = structuredClone(s), p = preview(s, d({ overtime: true }));
  assert.equal(p.capacity, 12000); assert.deepEqual(s, before);
});
test('insufficient cash and invalid decisions fail atomically', () => {
  const s = createGame(), before = structuredClone(s);
  assert.throws(() => advance(s, d({ supplier: 'agile', orderQty: 30000 })), /现金不足/); assert.deepEqual(s, before);
  for (const input of [d({ price: NaN }), d({ orderQty: -1 }), d({ orderQty: 1.5 }), d({ supplier: '__proto__' }), d({ promotion: 'false' }), d({ forecast: '10000' })]) assert.throws(() => validateDecision(input));
});
test('completed sessions reject extra rounds and still provide a debrief', () => {
  let s = createGame(); for (let i = 0; i < 6; i++) s = advance(s, d({ supplier: 'agile', orderQty: 10000 }));
  assert.throws(() => advance(s, d()), /已完成/); assert.ok(coach(s).length);
});
