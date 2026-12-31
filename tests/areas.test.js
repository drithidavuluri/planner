import test from 'node:test';
import assert from 'node:assert/strict';
import * as c from '../js/core.js';
import * as a from '../js/areas.js';

// 2026-12-28 is a Monday.
const MON = '2026-12-28', TUE = '2026-12-29', SAT = '2027-01-02';
const make = (...rs) => { const s = c.initialState(); for (const r of rs) s[r.id] = c.clean({ updatedAt: 5, ...r }); return s; };
const bench = (o = {}) => ({ name: 'Bench press', sets: 3, reps: 8, kg: 40, done: 3, ...o });

test('defaults are already clean, so every device starts identical', () => {
  const s = c.initialState();
  assert.deepEqual(c.deserialise(c.serialise(s)), s);
  assert.deepEqual(a.areas(s).map(a.keyOf), ['gym', 'steps', 'food', 'sleep', 'work', 'habits', 'enjoy']);
});
test('gym: planned sets, rest days, and weights carried forward', () => {
  const s = make({ id: 'gym:' + MON, type: 'gym', name: 'Push', exercises: [bench(), bench({ name: 'Dip', done: 0 })] });
  assert.equal(a.progress(s, 'gym', MON), 0.5);
  assert.equal(a.progress(s, 'gym', TUE), null);
  assert.equal(a.fromPlan(s, s['split:1'], '2027-01-04')[0].kg, 40, 'the next Push day starts from the last weight');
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
test('Personal work counts every task, whatever list it is in', () => {
  const t = (id, list, done = false) => ({ id, type: 'task', title: id, date: MON, list, done });
  const s = make(t('w', a.WORK, true), t('p', 'list:personal', true), t('h', 'list:health'), t('n', ''));
  assert.equal(a.progress(s, 'work', MON), .5);
  s['area:work'] = { ...s['area:work'], on: false };
  assert.equal(a.progress(s, 'work', MON), null);
});
test('Work saved by an earlier version is renamed once, and a name you chose is kept', () => {
  const old = { ...c.initialState()['area:work'], updatedAt: 9, goal: 45 }; delete old.v;
  assert.deepEqual([c.clean({ ...old, name: 'Work' }).name, c.clean({ ...old, name: 'Work' }).goal], ['Personal work', 45]);
  assert.equal(c.clean({ ...old, name: 'Thesis' }).name, 'Thesis');
  assert.equal(c.clean({ ...c.clean({ ...old, name: 'Work' }), name: 'Work' }).name, 'Work');
});
test('notes: old day notes and new ones are listed together, pinned first', () => {
  const on = { ...c.initialState()['area:notes'], on: true }, s = make(on, { id: 'note:' + MON, type: 'note', text: 'old kind' }, { id: 'jot:1', type: 'jot', text: 'pinned', date: '2020-01-01', pin: true, created: 1 }, { id: 'jot:2', type: 'jot', text: '  ', date: MON, created: 2 });
  assert.deepEqual(a.notes(s).map(n => n.text), ['pinned', 'old kind']);
  assert.equal(a.progress(s, 'notes', MON), 1);
  assert.equal(a.progress(make(on, { id: 'jot:2', type: 'jot', text: ' ', date: MON }), 'notes', MON), 0);
});

test('work: focus time counts when there are no tasks, and weekends are off', () => {
  const s = make({ id: 'f', type: 'focus', date: MON, mins: 45 });
  assert.equal(a.progress(s, 'work', MON), 0.5);
  assert.equal(a.progress(s, 'work', SAT), null);
});
test('streaks skip rest days and forgive an unfinished today', () => {
  const s = make({ id: 'gym:' + MON, type: 'gym', name: 'Push', exercises: [bench()] }, { id: 'gym:2026-12-25', type: 'gym', name: 'Legs', exercises: [bench({ name: 'Squat' })] });
  assert.equal(a.areaStreak(s, 'gym', '2026-12-30'), 2);
  assert.equal(a.areaStreak(make({ id: 'gym:' + MON, type: 'gym', name: 'Push', exercises: [bench()] }, { id: 'gym:' + TUE, type: 'gym', name: 'Pull', split: 'split:2', exercises: [bench({ done: 1 })] }), 'gym', '2026-12-31'), 0, 'a picked day left unfinished ends it');
});
test('damaged area data is repaired', () => {
  const g = c.clean({ id: 'gym:x', type: 'gym', updatedAt: 1, exercises: [null, { name: 5, sets: -3, reps: 'x', kg: NaN, done: 99 }] });
  assert.deepEqual(g.exercises, [{ name: '', sets: 1, reps: 1, kg: 0, done: 1 }]);
  assert.equal(c.clean({ id: 's', type: 'steps', updatedAt: 1, value: '<b>' }).value, 0);
});

test('gym days: five to start, numbered in order, with the next one suggested', () => {
  const s = c.initialState(), log = (d, id) => ({ id: 'gym:' + d, type: 'gym', name: 'x', split: id, exercises: [bench()] });
  assert.equal(a.splits(s).length, 5);
  assert.equal(a.nextSplit(s, MON), 'split:1');
  assert.equal(a.nextSplit(make(log(MON, 'split:2')), TUE), 'split:3');
  assert.equal(a.nextSplit(make(log(MON, 'split:5')), TUE), 'split:1');
  assert.equal(a.workout(make(log(MON, 'split:2')), MON).title, 'Day 2, x');
  const gone = { ...make(log(MON, 'split:2')), 'split:2': { id: 'split:2', deleted: true, updatedAt: 9 } };
  assert.equal(a.workout(gone, MON).title, 'x', 'a deleted day keeps its old workouts');
  assert.equal(a.splitNo(gone, 'split:3'), 2);
  const free = make({ id: 'gym:' + MON, type: 'gym', name: '', free: true, exercises: [] });
  assert.deepEqual([a.workout(free, MON).picked, a.progress(free, 'gym', MON)], [true, null]);
});
test('changing a fixed day keeps finished sets and your own additions', () => {
  const w = { exercises: [bench({ done: 2, kg: 50 }), bench({ name: 'Dip', done: 0 }), bench({ name: 'Plank', done: 0 })] };
  const was = [bench({ done: 0 }), bench({ name: 'Dip', done: 0 })], now = [bench({ sets: 1, done: 0 }), bench({ name: 'Fly', done: 0 })];
  assert.deepEqual(a.refit(c.initialState(), w, was, now, MON).map(x => [x.name, x.done, x.kg]), [['Bench press', 1, 50], ['Fly', 0, 40], ['Plank', 0, 40]]);
});
test('a weekday plan you made before becomes Day 1, Day 2..., only once', () => {
  const plan = (d, name, n = 5) => ({ id: 'plan:' + d, type: 'plan', name, exercises: name ? [bench({ done: 0 })] : [], updatedAt: n });
  const s = c.upgrade(make(plan(1, 'Arms'), plan(0, 'Run'), plan(3, '')));
  assert.deepEqual(a.splits(s).map(x => x.name), ['Arms', 'Run', '', '', '']);
  assert.equal(c.upgrade(s), s);
  const untouched = make(plan(1, 'Push', 1)); assert.equal(c.upgrade(untouched), untouched);
});
test('a photo completes Enjoyment for its day and joins the scrapbook', () => {
  const s = make({ id: 'photo:a', type: 'photo', date: MON, text: 'Pottery', created: 2 }, { id: 'photo:b', type: 'photo', date: 'x' }, { id: 'fun:' + TUE, type: 'fun', text: 'Film', done: true });
  assert.equal(a.progress(s, 'enjoy', MON), 1); assert.equal(a.progress(s, 'enjoy', SAT), 0);
  assert.deepEqual(a.moments(s).map(m => m.id), ['fun:' + TUE, 'photo:a', 'photo:b']);
});
test('each area says what is left, and nothing once it is complete', () => {
  const s = make({ ...c.initialState()['area:notes'], on: true }, { id: `meal:${MON}:lunch`, type: 'meal', text: 'rice' }, { id: 'water:' + MON, type: 'water', value: 7 }, { id: 'jot:a', type: 'jot', text: 'Hi', date: MON, created: 1 });
  assert.equal(a.left(s, 'food', MON), 'breakfast, dinner, 1 glass of water');
  assert.equal(a.left(s, 'notes', MON), ''); assert.equal(a.left(s, 'notes', TUE), 'save one note');
  assert.match(a.left(s, 'work', TUE), /^finish a task, or focus for \d+ minutes$/);
  for (const k of a.KEYS) assert.equal(a.left(s, k, MON) === '', a.progress(s, k, MON) >= 1, k);
});
test('Notes gives way to Habits once, and turning it back on sticks', () => {
  const old = { ...c.initialState()['area:notes'], on: true, updatedAt: 9 }; delete old.v;
  assert.equal(c.clean(old).on, false); assert.equal(c.clean({ ...c.clean(old), on: true }).on, true);
});
test('habits: only what is due counts, and a weekly one waits for its day', () => {
  const WED = '2027-01-06', THU = '2027-01-07', tick = (h, d) => ({ id: `tick:${h}:${d}`, type: 'tick', value: 'done' });
  const habit = (id, days, created) => ({ id, type: 'habit', name: id, color: 0, start: '2026-12-31', days, created }), all = [0, 1, 2, 3, 4, 5, 6];
  const s = make(habit('Read', all, 1), habit('Water plants', [3], 2), habit('Stretch', all, 3), tick('Read', THU), tick('Stretch', THU), tick('Water plants', WED));
  assert.deepEqual(a.habitsOn(c.initialState(), WED), [], 'the public code starts with no habits');
  assert.deepEqual(a.habitsOn(s, WED).map(h => h.name), ['Read', 'Water plants', 'Stretch']);
  assert.equal(a.progress(s, 'habits', THU), 1); assert.equal(a.progress(s, 'habits', WED), 1 / 3);
  assert.equal(a.left(s, 'habits', WED), 'Read, Stretch');
  assert.equal(a.progress(s, 'habits', '2026-12-01'), null, 'days before they started are not held against you');
});
test('sleep: across midnight, half logged, and which night a bedtime belongs to', () => {
  const D = '2027-01-05', s = make({ id: 'sleep:' + D, type: 'sleep', bed: '23:40', wake: '07:00' }, { id: 'sleep:2027-01-06', type: 'sleep', bed: '01:10', wake: 'x' });
  assert.equal(a.slept(a.sleep(s, D)), 440); assert.equal(a.progress(s, 'sleep', D), 1);
  assert.equal(a.progress(s, 'sleep', '2027-01-06'), .5); assert.equal(a.left(s, 'sleep', '2027-01-06'), 'when you woke up');
  assert.equal(a.progress(s, 'sleep', '2026-12-01'), null);
  assert.equal(a.bedDate(s, D, 23), '2027-01-06'); assert.equal(a.bedDate(s, '2027-01-06', 1), '2027-01-06'); assert.equal(a.bedDate(s, D, 11), '2027-01-06', 'already up today');
});
