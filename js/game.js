// Points, streaks, levels and year goals. Everything is worked out from what you logged, so nothing extra is stored
// and every device agrees. Pure logic, no DOM.
import { all, addDays, isDate } from './core.js';
import * as a from './areas.js';

// What each level brings to the town.
export const UNLOCKS = { 2: 'A hot-air balloon', 3: 'A cat by the road', 4: 'Blossom on the trees', 5: 'String lights', 6: 'A pond with a duck', 7: 'A rainbow', 8: 'Paper lanterns in the sky' };
// Year goals: [starting target, what is counted]
export const YEAR = { gym: [150, 'workouts'], steps: [2500000, 'steps'], food: [200, 'full food days'], work: [250, 'hours of focus'], notes: [150, 'notes written'], sleep: [300, 'nights logged'], habits: [700, 'habits ticked'], enjoy: [150, 'fun days'] };

// Notes written while Notes is turned off still count, so points and streaks from before Habits are never lost.
const kept = (state, date) => !a.area(state, 'notes')?.on && a.wrote(state, date) ? 1 : 0;
// Up to 10 points an area each day, and 10 more for finishing three or more areas with nothing left.
export function dayPoints(state, date) {
  const s = a.score(state, date);
  return a.areas(state).reduce((n, x) => n + Math.round((a.progress(state, a.keyOf(x), date) || 0) * 10), 0) + (s.total >= 3 && s.done === s.total ? 10 : 0) + kept(state, date) * 10;
}
const DATED = new Set(['steps', 'water', 'meal', 'gym', 'fun', 'tick', 'note', 'sleep']);
// Splits the planner into one small state per day, so working out a day never reads the whole history.
export function byDay(state) {
  const base = {}, days = new Map();
  for (const r of Object.values(state)) {
    if (r.deleted) continue;
    const d = DATED.has(r.type) ? r.id.match(/\d{4}-\d\d-\d\d/)?.[0] : r.type === 'focus' || r.type === 'jot' || r.type === 'photo' || (r.type === 'task' && !r.repeat) ? r.date || '-' : '';
    if (!d) { base[r.id] = r; continue; }
    if (!days.has(d)) days.set(d, []);
    days.get(d).push(r);
  }
  const made = new Map();
  return { dates: [...days.keys()].filter(isDate), on(d) {
    if (!made.has(d)) { const s = { ...base }; for (const r of days.get(d) || []) s[r.id] = r; made.set(d, s); }
    return made.get(d);
  } };
}
// Level 2 takes 100 points, and each level after takes 50 more than the one before.
export function level(points) {
  let n = 1, need = 100, left = points;
  while (left >= need) { left -= need; n++; need += 50; }
  return { n, into: left, need };
}
// Days in a row with at least three areas finished (or all of them, if fewer were due).
// Days with nothing due are skipped, and today may still be open.
export function streak(state, now, days = byDay(state)) {
  let n = 0;
  for (let i = 0, d = now; i < 1000; i++, d = addDays(d, -1)) {
    const s = a.score(days.on(d), d), done = s.done + kept(days.on(d), d);
    if (!s.total) { if (i > 60 && !n) break; continue; }
    if (done >= Math.min(3, s.total)) n++; else if (d !== now) break;
  }
  return n;
}
let last = {}; // the state object is replaced on every change, so it can be the cache key
export function standing(state, now) {
  if (last.state === state && last.now === now) return last.out;
  const days = byDay(state), points = days.dates.filter(d => d <= now).reduce((n, d) => n + dayPoints(days.on(d), d), 0);
  last = { state, now, out: { points, streak: streak(state, now, days), level: level(points) } };
  return last.out;
}
export const yearTarget = (state, key) => a.area(state, key)?.year || YEAR[key][0];
export function yearCount(state, key, year) {
  const mine = d => d?.startsWith(year + '-'), sum = (type, f) => all(state, type).reduce((n, r) => n + f(r), 0), day = r => r.id.slice(r.id.indexOf(':') + 1);
  if (key === 'gym') return sum('gym', r => mine(day(r)) && r.exercises.some(x => x.done) ? 1 : 0);
  if (key === 'steps') return sum('steps', r => mine(day(r)) ? r.value : 0);
  if (key === 'food') return sum('water', r => mine(day(r)) && a.progress(state, 'food', day(r)) >= 1 ? 1 : 0);
  if (key === 'work') return Math.floor(sum('focus', r => mine(r.date) ? r.mins : 0) / 60);
  if (key === 'sleep') return sum('sleep', r => mine(day(r)) && r.bed && r.wake ? 1 : 0);
  if (key === 'habits') { const ids = new Set(all(state, 'habit').map(h => h.id)); return sum('tick', r => r.value === 'done' && mine(r.id.slice(-10)) && ids.has(r.id.slice(5, -11)) ? 1 : 0); }
  if (key === 'enjoy') return new Set(a.moments(state).map(m => m.date).filter(mine)).size;
  return a.notes(state).filter(n => mine(n.date)).length;
}
