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
  assert.equal(readFood('3 chicken tacos')[0].label, '3 × chicken taco');
  assert.equal(kcal('mac and cheese'), 450);
  assert.equal(kcal('bananna'), 105);
  assert.equal(kcal('protein bar 210 kcal'), 210);
  assert.equal(kcal('coffee without sugar'), 5);
  assert.equal(kcal(''), 0);
  assert.equal(kcal('skipped lunch'), 0);
});
test('calories: unknown foods count as a guess, and your own number is used after that', () => {
  const [x] = readFood("mum's special blor"); assert.deepEqual([x.kcal, x.guess], [200, true]);
  assert.equal(readFood('2 idly, blor', {}, true)[1].kcal, null, 'a word still being typed waits');
  assert.equal(readFood('2 blor, ', {}, true)[0].kcal, 400);
  const mine = { [x.key]: { name: x.name, kcal: 300, grams: 0, unit: '' }, egg: { name: 'egg', kcal: 90, grams: 50, unit: '' } };
  assert.equal(kcal("2 mum's special blor", mine), 600);
  assert.equal(kcal('2 eggs', mine), 180);
  assert.equal(foodKey('Eggs'), 'egg');
});
test('fun wheel: always eight ideas, each with a picture', () => {
  for (const d of Object.keys(DECKS)) { const r = ride(d, ['Only one']); assert.equal(r.length, 8); for (const t of r) assert.ok(art(kindOf(t))); }
  assert.deepEqual([...new Set(ride('mine', ['Only one']))], ['Only one']);
});
test('calories: everyday foods are known, in their usual spellings', () => {
  for (const t of ['2 idly', 'chapathi', 'bhindi fry', 'oreos', 'cherries', 'bread jam', 'veg puff', 'bisibelebath', 'chicken wrap', 'hash browns', 'meals', 'pani puri', 'meatballs', 'cold brew', 'sambar rice'])
    for (const x of readFood(t)) assert.ok(!x.guess && x.kcal > 0, t);
  assert.deepEqual(readFood('bhindi okra dondakay').map(x => x.name), ['bhindi', 'okra', 'dondakaya'], 'typed in a row, one with a slip');
  assert.deepEqual(readFood('1 cup rice, 1 cup okra, 1 cup palak dal').map(x => [x.label, x.kcal]), [['1 cup rice', 205], ['1 cup okra', 140], ['1 cup palak dal', 180]]);
  for (const t of ['tomato dal', 'methi dal', 'palak tomato dal', 'gongura pappu', 'beerakaya pappu', 'tomato chutney', 'cucumber raita', 'palak rice', 'onion dosa', 'mango juice', 'rice noodles', 'rice bowl', 'rice pudding', 'rice kheer', 'fried rice']) assert.equal(readFood(t).length, 1, t);
  for (const t of ['rice dal', 'dal roti', 'bhindi roti', 'rice sambar', 'rice palak tomato dal', 'rice chicken curry', 'chapathi egg curry', 'roti paneer curry', 'palak, dal', 'palak 1 cup dal']) assert.equal(readFood(t).length, 2, t);
  assert.equal(kcal('dal roti'), 285);
  assert.equal(kcal('idli vada'), 195);
  assert.equal(kcal('dondakaya fry'), 110, 'a fry is not french fries');
  assert.equal(kcal('french fries'), 365);
});
