// The six focus areas: what is logged for each day, and how full each one is. Pure logic, no DOM.
//
//   gym:DATE    the workout for a day     plan:0..6      the usual workout for each weekday
//   steps:DATE  water:DATE                meal:DATE:lunch
//   focus:ID    one finished focus session                fun:DATE   the enjoyable thing for a day
//   vibe:DATE  how the day feels
// Work and Personal are made of ordinary tasks: Work is the Work list, Personal is everything else.
import { all, dow, addDays, tasksOn, isDone } from './core.js';

export const KEYS = ['gym', 'steps', 'food', 'work', 'personal', 'enjoy'];
export const MEALS = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', snacks: 'Snacks' };
export const MOODS = { ok: 'It was OK', good: 'Good', great: 'Loved it' };
export const VIBES = { soft: 'Soft', focused: 'Locked in', glowing: 'Glowing', tired: 'Low battery', chaotic: 'Chaotic' };
export const WORK = 'list:work', PERSONAL = 'list:personal';

const live = (state, id) => { const r = state[id]; return r && !r.deleted ? r : null; };
export const area = (state, key) => live(state, 'area:' + key);
export const areas = (state, withOff = false) => KEYS.map(k => area(state, k)).filter(a => a && (withOff || a.on)).sort((a, b) => a.order - b.order || KEYS.indexOf(keyOf(a)) - KEYS.indexOf(keyOf(b)));
export const keyOf = a => a.id.slice(5);

export const value = (state, kind, date) => live(state, `${kind}:${date}`)?.value || 0;
export const meal = (state, date, m) => live(state, `meal:${date}:${m}`)?.text || '';
export const fun = (state, date) => live(state, 'fun:' + date);
export const vibe = (state, date) => { const v = live(state, 'vibe:' + date)?.value; return Object.hasOwn(VIBES, v ?? '') ? v : ''; };
export const plan = (state, day) => live(state, 'plan:' + day) || { name: '', exercises: [] };
export const focusMins = (state, date) => all(state, 'focus').reduce((n, f) => n + (f.date === date ? f.mins : 0), 0);

const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
// Every earlier day an exercise was really done, newest first: [{ date, kg }]
export function lifts(state, name, before = '9999') {
  const out = [];
  for (const r of all(state, 'gym')) {
    const date = r.id.slice(4); if (date >= before) continue;
    const kg = Math.max(-1, ...r.exercises.filter(x => x.done && same(x.name, name)).map(x => x.kg));
    if (kg >= 0) out.push({ date, kg });
  }
  return out.sort((a, b) => b.date.localeCompare(a.date));
}
// The workout for a day: what was logged, or the weekday's plan at the weights last used.
export function workout(state, date) {
  const logged = live(state, 'gym:' + date);
  if (logged) return { name: logged.name, exercises: logged.exercises, logged: true };
  const p = plan(state, dow(date));
  return { name: p.name, exercises: fromPlan(state, p, date), logged: false };
}
export const fromPlan = (state, p, date) => p.exercises.map(x => ({ ...x, done: 0, kg: lifts(state, x.name, date)[0]?.kg ?? x.kg }));

const isWork = (state, t) => t.list === WORK && !!area(state, 'work')?.on;
export const tasksIn = (state, key, date) => tasksOn(state, date).filter(t => isWork(state, t) === (key === 'work'));

const ratio = (a, b) => b > 0 ? Math.min(1, a / b) : a > 0 ? 1 : 0;
// How complete an area is on a day, 0 to 1, or null when there is nothing to do (a rest day, no tasks).
export function progress(state, key, date) {
  const a = area(state, key); if (!a?.on) return null;
  let p = 0;
  if (key === 'gym') {
    const ex = (live(state, 'gym:' + date) || plan(state, dow(date))).exercises;
    if (!ex.length) return null;
    p = ratio(ex.reduce((n, x) => n + x.done, 0), ex.reduce((n, x) => n + x.sets, 0));
  } else if (key === 'steps') p = ratio(value(state, 'steps', date), a.goal);
  else if (key === 'food') p = ['breakfast', 'lunch', 'dinner'].filter(m => meal(state, date, m)).length / 6 + ratio(value(state, 'water', date), a.goal) / 2;
  else if (key === 'enjoy') p = fun(state, date)?.done ? 1 : 0;
  else {
    const ts = tasksIn(state, key, date);
    if (ts.length) return ts.filter(t => isDone(state, t, date)).length / ts.length;
    if (key === 'personal') return null;
    p = ratio(focusMins(state, date), a.goal);
  }
  return p === 0 && !a.days.includes(dow(date)) ? null : p;
}
export function score(state, date) {
  const ps = areas(state).map(a => progress(state, keyOf(a), date)).filter(p => p !== null);
  return { total: ps.length, done: ps.filter(p => p >= 1).length, value: ps.length ? ps.reduce((a, b) => a + b, 0) / ps.length : 0 };
}
// Days in a row an area was completed. Days with nothing to do are skipped, and today may still be open.
export function areaStreak(state, key, now) {
  let n = 0;
  for (let i = 0, d = now; i < 366; i++, d = addDays(d, -1)) {
    const p = progress(state, key, d);
    if (p === null) continue;
    if (p >= 1) n++; else if (d !== now) break;
  }
  return n;
}
