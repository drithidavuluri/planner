import test from 'node:test';
import assert from 'node:assert/strict';
import * as c from '../js/core.js';
import * as a from '../js/areas.js';

// 2026-12-28 is a Monday (Push), 29 a rest day, 30 Pull.
const MON = '2026-12-28', TUE = '2026-12-29', SAT = '2027-01-02';
const make = (...rs) => { const s = c.initialState(); for (const r of rs) s[r.id] = c.clean({ updatedAt: 5, ...r }); return s; };
const bench = (o = {}) => ({ name: 'Bench press', sets: 3, reps: 8, kg: 40, done: 3, ...o });

test('defaults are already clean, so every device starts identical', () => {
  const s = c.initialState();
  assert.deepEqual(c.deserialise(c.serialise(s)), s);
  assert.equal(a.areas(s).length, 6);
});
test('gym: planned sets, rest days, and weights carried forward', () => {
  const s = make({ id: 'gym:' + MON, type: 'gym', name: 'Push', exercises: [bench(), bench({ name: 'Dip', done: 0 })] });
  assert.equal(a.progress(s, 'gym', MON), 0.5);
  assert.equal(a.progress(s, 'gym', TUE), null);
  assert.equal(a.workout(s, '2027-01-04').exercises[0].kg, 40, 'next Monday starts from the last weight');
  assert.deepEqual(a.lifts(s, ' bench PRESS '), [{ date: MON, kg: 40 }]);
  assert.equal(a.lifts(s, 'Dip').length, 0, 'planned but not done does not count');
});
test('steps, food and enjoyment', () => {
  const s = make({ id: 'steps:' + MON, type: 'steps', value: 4000 }, { id: 'water:' + MON, type: 'water', value: 20 },
    { id: `meal:${MON}:lunch`, type: 'meal', text: 'Dal' }, { id: 'fun:' + MON, type: 'fun', text: 'Film', done: false });
  assert.equal(a.progress(s, 'steps', MON), 0.5);
  assert.ok(Math.abs(a.progress(s, 'food', MON) - (1 / 6 + 0.5)) < 1e-9);
  assert.equal(a.progress(s, 'enjoy', MON), 0);
});
test('every task belongs to exactly one area, even when Work is turned off', () => {
  const t = (id, list) => ({ id, type: 'task', title: id, date: MON, list });
  const s = make(t('w', a.WORK), t('h', 'list:health'), t('n', ''));
  assert.deepEqual(a.tasksIn(s, 'work', MON).map(x => x.id), ['w']);
  assert.deepEqual(a.tasksIn(s, 'personal', MON).map(x => x.id).sort(), ['h', 'n']);
  s['area:work'] = { ...s['area:work'], on: false };
  assert.equal(a.tasksIn(s, 'personal', MON).length, 3);
  assert.equal(a.progress(s, 'work', MON), null);
});
test('work: focus time counts when there are no tasks, and weekends are off', () => {
  const s = make({ id: 'f', type: 'focus', date: MON, mins: 45 });
  assert.equal(a.progress(s, 'work', MON), 0.5);
  assert.equal(a.progress(s, 'work', SAT), null);
});
test('streaks skip rest days and forgive an unfinished today', () => {
  const s = make({ id: 'gym:' + MON, type: 'gym', name: 'Push', exercises: [bench()] }, { id: 'gym:2026-12-25', type: 'gym', name: 'Legs', exercises: [bench({ name: 'Squat' })] });
  assert.equal(a.areaStreak(s, 'gym', '2026-12-30'), 2);
  assert.equal(a.areaStreak(s, 'gym', '2026-12-31'), 0);
});
test('damaged area data is repaired', () => {
  const g = c.clean({ id: 'gym:x', type: 'gym', updatedAt: 1, exercises: [null, { name: 5, sets: -3, reps: 'x', kg: NaN, done: 99 }] });
  assert.deepEqual(g.exercises, [{ name: '', sets: 1, reps: 1, kg: 0, done: 1 }]);
  assert.equal(c.clean({ id: 's', type: 'steps', updatedAt: 1, value: '<b>' }).value, 0);
});
