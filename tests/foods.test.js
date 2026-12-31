import test from 'node:test';
import assert from 'node:assert/strict';
import { readFood, sumFood, foodKey } from '../js/foods.js';
import { DECKS, kindOf, ride, art } from '../js/fun.js';

const kcal = (t, mine) => sumFood(readFood(t, mine));
test('calories: amounts, units and several foods in one line', () => {
  assert.equal(kcal('2 eggs, toast and coffee'), 148 + 80 + 5);
  assert.equal(kcal('Rice 1 cup'), kcal('a cup of rice'));
  assert.equal(kcal('160g rice'), 205);
  assert.equal(kcal('rice 160'), 205, 'a big number alone means grams');
  assert.equal(kcal('1 1/2 cups rice'), 308);
  assert.equal(kcal('half an avocado'), 120);
  assert.equal(kcal('2 glasses of milk'), 300);
  assert.equal(kcal('a handful of almonds'), 163);
  assert.equal(kcal('5 strawberries'), 20);
  assert.equal(kcal('hot dogs'), 300);
  assert.equal(kcal('2 pies'), 600);
});
test('calories: dishes, small typos and numbers you type yourself', () => {
  assert.equal(kcal('chicken tacos'), 210, 'the chicken is part of the taco');
  assert.equal(kcal('3 chicken tacos'), 630);
  assert.equal(kcal('mac and cheese'), 450);
  assert.equal(kcal('bananna'), 105);
  assert.equal(kcal('protein bar 210 kcal'), 210);
  assert.equal(kcal('coffee without sugar'), 5);
  assert.equal(kcal(''), 0);
  assert.equal(kcal('<b>&"'), 0);
});
test('calories: unknown foods ask, and your own number is used after that', () => {
  const [x] = readFood("mum's special stew"); assert.equal(x.kcal, null);
  const mine = { [x.key]: { name: x.name, kcal: 300, grams: 0, unit: '' }, egg: { name: 'egg', kcal: 90, grams: 50, unit: '' } };
  assert.equal(kcal("2 mum's special stew", mine), 600);
  assert.equal(kcal('2 eggs', mine), 180);
  assert.equal(foodKey('Eggs'), 'egg');
});
test('fun wheel: always eight ideas, each with a picture', () => {
  for (const d of Object.keys(DECKS)) { const r = ride(d, ['Only one']); assert.equal(r.length, 8); for (const t of r) assert.ok(art(kindOf(t))); }
  assert.deepEqual([...new Set(ride('mine', ['Only one']))], ['Only one']);
});
