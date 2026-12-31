// The focus areas: what is logged for each day, and how full each one is. Pure logic, no DOM.
//
//   gym:DATE    the workout for a day     split:ID       a fixed gym day (Day 1, Day 2...), picked on any date
//   food:KEY    calories you set yourself for a food
//   steps:DATE  water:DATE                meal:DATE:lunch
//   focus:ID    one finished focus session                fun:DATE   the enjoyable thing for a day
//   photo:ID   a photo for a day (the picture itself is in photos.js)
//   sleep:DATE the night that ended on this day: when you slept and when you woke up
//   vibe:DATE  how the day feels
//   note:DATE  the first note of a day    jot:ID     any other note
// Personal work is made of ordinary tasks, whatever list they are in, plus focus time.
import { all, dow, addDays, tasksOn, isDone, habitDue } from './core.js';
import { readFood, sumFood } from './foods.js';

export const KEYS = ['gym', 'steps', 'food', 'sleep', 'work', 'habits', 'enjoy', 'notes'];
export const MEALS = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', snacks: 'Snacks' };
export const MOODS = { ok: 'It was OK', good: 'Good', great: 'Loved it' };
export const VIBES = { soft: 'Soft', focused: 'Locked in', glowing: 'Glowing', tired: 'Low battery', chaotic: 'Chaotic' };
export const WORK = 'list:work';

const live = (state, id) => { const r = state[id]; return r && !r.deleted ? r : null; };
export const area = (state, key) => live(state, 'area:' + key);
export const areas = (state, withOff = false) => KEYS.map(k => area(state, k)).filter(a => a && (withOff || a.on)).sort((a, b) => a.order - b.order || KEYS.indexOf(keyOf(a)) - KEYS.indexOf(keyOf(b)));
export const keyOf = a => a.id.slice(5);

export const value = (state, kind, date) => live(state, `${kind}:${date}`)?.value || 0;
export const meal = (state, date, m) => live(state, `meal:${date}:${m}`)?.text || '';
export const fun = (state, date) => live(state, 'fun:' + date);
export const vibe = (state, date) => { const v = live(state, 'vibe:' + date)?.value; return Object.hasOwn(VIBES, v ?? '') ? v : ''; };
export const sleep = (state, date) => live(state, 'sleep:' + date);
const clockMins = t => +t.slice(0, 2) * 60 + +t.slice(3);
export const slept = r => r?.bed && r.wake ? (clockMins(r.wake) - clockMins(r.bed) + 1440) % 1440 : 0;
// The day a bedtime belongs to: this morning if it is after midnight and you have not woken up yet, otherwise tomorrow.
export const bedDate = (state, now, hour) => hour < 12 && !sleep(state, now)?.wake ? now : addDays(now, 1);
export const habitsOn = (state, date) => all(state, 'habit').filter(h => habitDue(h, date)).sort((x, y) => x.created - y.created || x.id.localeCompare(y.id));
// Your fixed gym days in order. A day's number is its place in this list.
export const splits = state => all(state, 'split').sort((x, y) => x.order - y.order || x.id.localeCompare(y.id));
export const splitNo = (state, id) => splits(state).findIndex(s => s.id === id) + 1;
export const focusMins = (state, date) => all(state, 'focus').reduce((n, f) => n + (f.date === date ? f.mins : 0), 0);

const myFoods = state => Object.fromEntries(all(state, 'food').map(f => [f.id.slice(5), f]));
export const eaten = (state, text, typing) => readFood(text, myFoods(state), typing);
export const calories = (state, date) => Object.keys(MEALS).reduce((n, m) => n + sumFood(eaten(state, meal(state, date, m))), 0);
export const photosOn = (state, date) => all(state, 'photo').filter(p => p.date === date).sort((x, y) => x.created - y.created);
// Everything you enjoyed, newest first: [{ id, date, text, mood, photo }]
export const moments = state => [...all(state, 'fun').filter(f => f.done && f.text).map(f => ({ ...f, date: f.id.slice(4), created: 0 })), ...all(state, 'photo').map(p => ({ ...p, photo: true }))]
  .sort((x, y) => y.date.localeCompare(x.date) || y.created - x.created);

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
export const exerciseNames = state => [...new Map([...all(state, 'split'), ...all(state, 'gym')].flatMap(r => r.exercises.map(x => [x.name.trim().toLowerCase(), x.name]))).values()].filter(Boolean).sort();
// The workout picked for a day. Nothing is due until you pick one, so days off never count against you.
export function workout(state, date) {
  const w = live(state, 'gym:' + date);
  if (!w || (!w.exercises.length && !w.free)) return { name: '', title: '', exercises: [], picked: false };
  const no = w.split ? splitNo(state, w.split) : 0;
  return { ...w, picked: true, no, title: no ? `Day ${no}${w.name ? `, ${w.name}` : ''}` : w.name || (w.free ? 'Extra day' : 'Workout') };
}
const trained = (state, id, before) => all(state, 'gym').filter(r => r.split === id && r.id.slice(4) < before && r.exercises.some(x => x.done)).map(r => r.id.slice(4)).sort().at(-1) || '';
export const lastTrained = (state, id, before = '9999') => trained(state, id, before);
// The fixed day after the one you did last, going back to Day 1 at the end.
export function nextSplit(state, date) {
  const ss = splits(state).filter(s => s.exercises.length), last = ss.map((s, i) => [trained(state, s.id, date), i]).filter(([d]) => d).sort().at(-1);
  return last ? ss[(last[1] + 1) % ss.length].id : ss[0]?.id || '';
}
// Today's workout after its fixed day was changed: sets you did and things you added stay.
export function refit(state, w, was, now, date) {
  const old = x => was.some(p => same(p.name, x.name)), had = n => w.exercises.find(x => same(x.name, n));
  return [...fromPlan(state, { exercises: now }, date).map(x => { const h = had(x.name); return h ? { ...x, kg: h.done ? h.kg : x.kg, done: Math.min(h.done, x.sets) } : x; }),
    ...w.exercises.filter(x => !now.some(p => same(p.name, x.name)) && (x.done || !old(x)))];
}
export const fromPlan = (state, p, date) => p.exercises.map(x => ({ ...x, done: 0, kg: lifts(state, x.name, date)[0]?.kg ?? x.kg }));

// Every note, pinned first and then newest first: [{ id, type, text, date, pin }]
export const notes = state => [...all(state, 'note').map(n => ({ ...n, date: n.id.slice(5), created: 0 })), ...all(state, 'jot')].filter(n => n.text.trim())
  .sort((a, b) => !!b.pin - !!a.pin || b.date.localeCompare(a.date) || b.created - a.created);
export const wrote = (state, date) => !!live(state, 'note:' + date)?.text.trim() || all(state, 'jot').some(j => j.date === date && j.text.trim());

const ratio = (a, b) => b > 0 ? Math.min(1, a / b) : a > 0 ? 1 : 0;
// How complete an area is on a day, 0 to 1, or null when there is nothing to do (a rest day, no tasks).
export function progress(state, key, date) {
  const a = area(state, key); if (!a?.on) return null;
  let p = 0;
  if (key === 'gym') {
    const ex = workout(state, date).exercises;
    if (!ex.length) return null;
    p = ratio(ex.reduce((n, x) => n + x.done, 0), ex.reduce((n, x) => n + x.sets, 0));
  } else if (key === 'steps') p = ratio(value(state, 'steps', date), a.goal);
  else if (key === 'food') p = ['breakfast', 'lunch', 'dinner'].filter(m => meal(state, date, m)).length / 6 + ratio(value(state, 'water', date), a.goal) / 2;
  else if (key === 'sleep') { const r = sleep(state, date); p = (r?.bed ? .5 : 0) + (r?.wake ? .5 : 0); if (!p && date < (a.since || '')) return null; }
  else if (key === 'habits') { const hs = habitsOn(state, date); if (!hs.length) return null; p = hs.filter(h => isDone(state, h, date)).length / hs.length; }
  else if (key === 'notes') p = wrote(state, date) ? 1 : 0;
  else if (key === 'enjoy') p = fun(state, date)?.done || photosOn(state, date).length ? 1 : 0;
  else {
    const ts = tasksOn(state, date);
    if (ts.length) return ts.filter(t => isDone(state, t, date)).length / ts.length;
    p = ratio(focusMins(state, date), a.goal);
  }
  return p === 0 && !a.days.includes(dow(date)) ? null : p;
}
// What is still missing before an area counts as complete, in plain words. '' when it is.
export function left(state, key, date) {
  if (progress(state, key, date) >= 1) return '';
  const a = area(state, key), n = (x, one, many = one + 's') => `${x.toLocaleString()} ${x === 1 ? one : many}`;
  if (key === 'gym') { const ex = workout(state, date).exercises; return ex.length ? n(ex.reduce((t, x) => t + x.sets - x.done, 0), 'more set') : 'pick a day and finish its sets'; }
  if (key === 'steps') return n(a.goal - value(state, 'steps', date), 'more step');
  if (key === 'food') {
    const ms = ['breakfast', 'lunch', 'dinner'].filter(m => !meal(state, date, m)), w = a.goal - value(state, 'water', date);
    return [...ms, ...(w > 0 ? [n(w, 'glass of water', 'glasses of water')] : [])].join(', ');
  }
  if (key === 'sleep') { const r = sleep(state, date); return [r?.bed ? '' : 'when you slept', r?.wake ? '' : 'when you woke up'].filter(Boolean).join(' and '); }
  if (key === 'habits') return habitsOn(state, date).filter(h => !isDone(state, h, date)).map(h => h.name).join(', ') || 'add a habit';
  if (key === 'notes') return 'save one note';
  if (key === 'enjoy') return 'add a photo, or do one fun thing';
  const ts = tasksOn(state, date), open = ts.filter(t => !isDone(state, t, date)).length;
  return ts.length ? `tick off ${n(open, 'task')}` : `finish a task, or focus for ${n(a.goal - focusMins(state, date), 'minute')}`;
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
