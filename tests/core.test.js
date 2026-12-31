import test from 'node:test';
import assert from 'node:assert/strict';
import * as c from '../js/core.js';

const task = (o = {}) => c.clean({ id: 't', type: 'task', title: 'x', date: '2026-01-31', updatedAt: 5, ...o });
const asState = (...r) => Object.fromEntries(r.map(x => [x.id, x]));

test('dates cross months, years and clock changes', () => {
  assert.equal(c.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(c.addDays('2026-03-07', 2), '2026-03-09');
  assert.equal(c.addMonths('2026-01-31', 1), '2026-02-28');
  assert.equal(c.startOfWeek('2026-12-31', 1), '2026-12-28');
  assert.equal(c.startOfWeek('2026-12-27', 1), '2026-12-21');
  assert.ok(!c.isDate('2026-02-30'));
});
test('month grid covers every day in whole weeks', () => {
  for (const first of [0, 1]) for (let m = 1; m <= 12; m++) {
    const g = c.monthGrid(`2026-${c.pad(m)}-15`, first), n = new Date(2026, m, 0).getDate();
    assert.equal(g.length % 7, 0);
    assert.equal(g.filter(d => +d.slice(5, 7) === m).length, n);
    assert.equal(c.dow(g[0]), first);
    assert.ok(g.length - n < 14);
  }
});
test('repeats', () => {
  const m = task({ repeat: 'monthly' });
  assert.ok(c.occursOn(m, '2026-02-28')); assert.ok(c.occursOn(m, '2026-03-31')); assert.ok(!c.occursOn(m, '2026-03-28')); assert.ok(!c.occursOn(m, '2025-12-31'));
  const w = task({ repeat: 'weekdays', date: '2026-01-02' });
  assert.ok(c.occursOn(w, '2026-01-05')); assert.ok(!c.occursOn(w, '2026-01-04'));
  const y = task({ repeat: 'yearly', date: '2024-02-29' });
  assert.ok(c.occursOn(y, '2025-02-28')); assert.ok(c.occursOn(y, '2028-02-29')); assert.ok(!c.occursOn(y, '2028-02-28'));
});
test('ticking or skipping one repeat leaves the others alone', () => {
  const t = task({ repeat: 'daily', date: '2026-01-01' });
  const k = (d, value) => ({ id: c.tickId('t', d), type: 'tick', value, updatedAt: 1 });
  const s = asState(t, k('2026-01-02', 'done'), k('2026-01-03', 'skip'));
  assert.ok(c.isDone(s, t, '2026-01-02')); assert.ok(!c.isDone(s, t, '2026-01-04'));
  assert.equal(c.tasksOn(s, '2026-01-03').length, 0); assert.equal(c.tasksOn(s, '2026-01-04').length, 1);
});
test('merge: newest wins, order does not matter, deletes stick', () => {
  const a = asState(task({ title: 'old' }), { id: 'z', deleted: true, updatedAt: 9 });
  const b = asState(task({ title: 'new', updatedAt: 6 }), { id: 'z', type: 'note', text: 'hi', updatedAt: 3 });
  assert.equal(c.serialise(c.merge(a, b)), c.serialise(c.merge(b, a)));
  assert.equal(c.merge(a, b).t.title, 'new'); assert.ok(c.merge(a, b).z.deleted);
  const p = asState(task({ title: 'p' })), q = asState(task({ title: 'q' }));
  assert.equal(c.serialise(c.merge(p, q)), c.serialise(c.merge(q, p)));
});
test('saved data survives a round trip; bad data is refused or repaired', () => {
  const s = { ...c.initialState(), ...asState(task({ title: 'Café 🎉 日本' }), { id: 'future', type: 'goal', x: 1, updatedAt: 2 }) };
  assert.deepEqual(c.deserialise(c.serialise(s)), s);
  assert.throws(() => c.deserialise('{')); assert.throws(() => c.deserialise('{"app":"planner","version":2,"records":[]}'));
  const r = c.clean({ id: 'a', type: 'task', title: 4, date: 'junk', repeat: 'constructor', updatedAt: 1 });
  assert.equal(r.title, ''); assert.equal(r.date, ''); assert.equal(r.repeat, '');
});
test('streak ignores days off and an unticked today', () => {
  const h = c.clean({ id: 'h', type: 'habit', name: 'Run', days: [1, 3, 5], start: '2026-01-01', updatedAt: 1 });
  const s = asState(h, ...['2026-01-05', '2026-01-07'].map(d => ({ id: c.tickId('h', d), type: 'tick', value: 'done', updatedAt: 1 })));
  assert.equal(c.streak(s, h, '2026-01-09'), 2); assert.equal(c.streak(s, h, '2026-01-10'), 0);
});
test('quick add', () => {
  const p = t => c.parseQuick(t, '2026-12-31'); // a Thursday
  assert.deepEqual(p('Gym tomorrow 6pm #health !'), { title: 'Gym', date: '2027-01-01', time: '18:00', list: 'health', important: true });
  assert.deepEqual(p('Standup every monday at 9:30'), { title: 'Standup', repeat: 'weekly', date: '2027-01-04', time: '09:30' });
  assert.equal(p('Call 12am').time, '00:00'); assert.equal(p('Lunch 12pm').time, '12:00');
  assert.equal(p('Plan next thursday').date, '2027-01-07');
  assert.deepEqual(p('Buy 3 sunflowers for the monthly party'), { title: 'Buy 3 sunflowers for the monthly party' });
});
