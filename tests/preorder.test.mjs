// Unit tests for the catalogue pre-order logic (preorder.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const load = settings => {
  const shop = { biz: { id: 'b1', preorder_settings: settings, pay_methods: { whish: '70 123 456' } }, products: [{ id: 'p1', lead_days: 5 }, { id: 'p2' }], cart: [{ id: 'p2', qty: 1 }], fmt: v => '$' + Number(v).toFixed(2) };
  const ctx = { window: { MCShop: shop }, document: { getElementById() { return null; } }, Intl, Date, Math, Number, String, Object };
  vm.createContext(ctx); vm.runInContext(readFileSync(new URL('../preorder.js', import.meta.url), 'utf8'), ctx);
  return { P: ctx.window.MCPreorder, shop };
};
const on = { enabled: true, lead_days: 2, deposit_on: true, deposit_kind: 'percent', deposit_value: 30 };

test('off when the shop has not turned pre-orders on', () => {
  assert.equal(load(null).P.active(), false);
  assert.equal(load({ enabled: false }).P.active(), false);
  assert.equal(load(null).P.summaryRows(100), '');
});
test('deposit as a percentage or a fixed amount', () => {
  assert.equal(load(on).P.deposit(100), 30);
  assert.equal(load({ ...on, deposit_kind: 'amount', deposit_value: 50 }).P.deposit(40), 40);
  assert.equal(load({ ...on, deposit_kind: 'amount', deposit_value: 50 }).P.deposit(0), 50);
  assert.equal(load({ ...on, deposit_on: false }).P.deposit(100), 0);
});
test('earliest date follows the product that needs the most days', () => {
  const { P, shop } = load(on);
  const a = P.earliest(); shop.cart.push({ id: 'p1', qty: 1 }); const b = P.earliest();
  const days = (new Date(b) - new Date(a)) / 864e5;
  assert.equal(days, 3);
});
test('empty date is refused before sending', () => {
  const r = load(on).P.extras(100);
  assert.match(String(r.error), /date/i);
});
test('WhatsApp lines carry the date, occasion and deposit', () => {
  const lines = load(on).P.waLines({ date: '2027-02-14', time: '18:00', occ: 'Wedding', dep: 30 });
  const txt = lines.join('\n');
  assert.match(txt, /14\/02\/2027 · 18:00/); assert.match(txt, /Wedding/); assert.match(txt, /\$30\.00/); assert.match(txt, /Whish 70 123 456/);
});
