import test from 'node:test';
import assert from 'node:assert/strict';
import * as c from '../js/core.js';
import * as g from '../js/game.js';

const make = (...rs) => { const s = c.initialState(); for (const r of rs) s[r.id] = c.clean({ updatedAt: 5, ...r }); return s; };
const D = '2027-01-05'; // a Tuesday, so no workout is planned

test('levels take 100 points, then 50 more each time', () => {
  assert.deepEqual(g.level(0), { n: 1, into: 0, need: 100 });
  assert.deepEqual(g.level(99), { n: 1, into: 99, need: 100 });
  assert.deepEqual(g.level(100), { n: 2, into: 0, need: 150 });
  assert.deepEqual(g.level(260), { n: 3, into: 10, need: 200 });
});
test('points follow how full each area is, and undoing takes them back', () => {
  assert.equal(g.standing(make({ id: 'steps:' + D, type: 'steps', value: 4000 }), D).points, 5);
  assert.equal(g.standing(make({ id: 'steps:' + D, type: 'steps', value: 99999 }), D).points, 10);
  assert.equal(g.standing(make(), D).points, 0);
  assert.equal(g.standing(make({ id: 'steps:2027-01-09', type: 'steps', value: 9000 }), D).points, 0, 'future days do not count');
});
const good = d => [{ id: 'steps:' + d, type: 'steps', value: 9000 }, { id: 'fun:' + d, type: 'fun', text: 'x', done: true }, { id: 'focus:' + d, type: 'focus', date: d, mins: 90 },
  { id: 'water:' + d, type: 'water', value: 8 }, ...['breakfast', 'lunch', 'dinner'].map(m => ({ id: `meal:${d}:${m}`, type: 'meal', text: 'x' }))];
test('finishing everything earns a bonus', () => assert.equal(g.dayPoints(make(...good(D), { id: 'sleep:' + D, type: 'sleep', bed: '23:00', wake: '07:00' }, { id: 'h', type: 'habit', name: 'Read', days: [0, 1, 2, 3, 4, 5, 6], start: '2026-12-31', created: 1 }, { id: 'tick:h:' + D, type: 'tick', value: 'done' }), D), 70));
test('a streak needs three areas, and today may still be open', () => {
  const s = make(...good('2027-01-02'), ...good('2027-01-03'), ...good('2027-01-04'));
  assert.equal(g.streak(s, D), 3);
  assert.equal(g.streak(s, '2027-01-06'), 0);
  assert.equal(g.streak(make(), D), 0);
});
test('year goals count only that year', () => {
  const s = make(...good(D), ...good('2026-12-31'), { id: 't1', type: 'task', title: 'a', date: D, done: true, list: 'list:personal' }, { id: 't2', type: 'task', title: 'b', date: D, done: true, list: 'list:work' },
    { id: 'r1', type: 'task', title: 'c', date: '2026-01-01', repeat: 'daily', list: '' }, { id: 'tick:r1:' + D, type: 'tick', value: 'done' }, { id: 'note:' + D, type: 'note', text: 'x' }, { id: 'jot:1', type: 'jot', text: 'y', date: D }, { id: 'jot:2', type: 'jot', text: 'y', date: '2026-05-05' });
  assert.deepEqual(['gym', 'steps', 'food', 'work', 'notes', 'enjoy'].map(k => g.yearCount(s, k, '2027')), [0, 9000, 1, 1, 2, 1]);
  assert.equal(g.yearTarget(s, 'gym'), 150);
  assert.equal(g.yearTarget(make({ ...c.initialState()['area:gym'], year: 90 }), 'gym'), 90);
});
test('a full year of records is worked out quickly', () => {
  const rs = []; for (let i = 0, d = D; i < 730; i++, d = c.addDays(d, -1)) rs.push(...good(d));
  const s = make(...rs), t = performance.now(); g.standing(s, D); const ms = performance.now() - t;
  console.log(`two years: ${Math.round(ms)} ms`); assert.ok(ms < 400);
});
test('splitting by day gives the same points as reading everything', () => {
  const s = make(...good('2027-01-04'), ...good(D), { id: 'a', type: 'task', title: 'a', date: D, list: '' }, { id: 'b', type: 'task', title: 'b', date: '2027-01-01', repeat: 'daily', list: '' }, { id: 'tick:b:' + D, type: 'tick', value: 'done' });
  const days = g.byDay(s); for (const d of ['2027-01-04', D]) assert.equal(g.dayPoints(days.on(d), d), g.dayPoints(s, d));
});
test('points and streaks earned with notes are kept after Notes is turned off', () => {
  const day = '2026-06-01', s = make({ id: 'note:' + day, type: 'note', text: 'x' }); assert.equal(g.dayPoints(s, day), 10);
  const t = make({ id: 'h', type: 'habit', name: 'Read', days: [0, 1, 2, 3, 4, 5, 6], start: '2026-12-31', created: 1 }, { id: 'tick:h:2027-01-05', type: 'tick', value: 'done' }, { id: 'sleep:2027-01-05', type: 'sleep', bed: '23:00', wake: '07:00' });
  assert.deepEqual([g.yearCount(t, 'habits', '2027'), g.yearCount(t, 'sleep', '2027')], [1, 1]);
});
