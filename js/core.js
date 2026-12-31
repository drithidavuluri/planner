// Pure planner logic: dates, repeats, merging. No DOM, no network, so it can be tested in Node.
//
// All data is a flat map of records, { [id]: { id, type, updatedAt, ... } }:
//   task   one-off or repeating      list   a coloured group of tasks
//   habit  something to keep up      note   the note for one day
//   area   one of the focus areas and its goals (see areas.js for what is logged in each)
//   tick   "this repeating task or habit was done / skipped on this date"
// Two devices merge record by record and the newest edit wins. Deleted records
// stay behind as small markers so that another device cannot bring them back.

export const pad = n => String(n).padStart(2, '0');
export const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const toDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const today = () => iso(new Date());
export const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return iso(d); };
export const dow = s => toDate(s).getDay();
export const isDate = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && iso(toDate(s)) === s;
const isTime = s => typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
const lastDay = (y, m) => new Date(y, m, 0).getDate();

export const startOfWeek = (s, first = 1) => addDays(s, -((dow(s) - first + 7) % 7));
export const weekDays = (s, first = 1) => { const a = startOfWeek(s, first); return [...Array(7)].map((_, i) => addDays(a, i)); };
export function addMonths(s, n) {
  const [y, m, d] = s.split('-').map(Number);
  const t = new Date(y, m - 1 + n, 1);
  return iso(new Date(t.getFullYear(), t.getMonth(), Math.min(d, lastDay(t.getFullYear(), t.getMonth() + 1))));
}
export function monthGrid(s, first = 1) {
  const start = startOfWeek(s.slice(0, 8) + '01', first);
  const [y, m] = s.split('-').map(Number);
  const cells = (toDate(start).getMonth() + 1 === m ? 0 : (dow(s.slice(0, 8) + '01') - first + 7) % 7) + lastDay(y, m);
  return [...Array(Math.ceil(cells / 7) * 7)].map((_, i) => addDays(start, i));
}

export const REPEATS = { '': 'Never', daily: 'Every day', weekdays: 'Every weekday', weekly: 'Every week', monthly: 'Every month', yearly: 'Every year' };

const str = (v, max = 20000) => typeof v === 'string' ? v.slice(0, max) : '';
const colour = v => Number.isInteger(v) && v >= 0 && v < 7 ? v : 0;

const num = (v, max) => Number.isFinite(v) ? Math.min(Math.max(v, 0), max) : 0;
const week = v => Array.isArray(v) ? v.filter(d => Number.isInteger(d) && d >= 0 && d < 7) : [0, 1, 2, 3, 4, 5, 6];
const exercises = v => (Array.isArray(v) ? v : []).filter(x => x && typeof x === 'object').slice(0, 40).map(x => {
  const sets = Math.round(num(x.sets, 20)) || 1;
  return { name: str(x.name, 100), sets, reps: Math.round(num(x.reps, 999)) || 1, kg: num(x.kg, 2000), done: Math.min(Math.round(num(x.done, 20)), sets) };
});

// Makes a record from a file or the network safe to use; null if it is not one.
// Unknown fields and types are kept, so an older copy of the app never drops newer data.
export function clean(r) {
  if (!r || typeof r !== 'object' || typeof r.id !== 'string' || !r.id || r.id === '__proto__' || !Number.isFinite(r.updatedAt)) return null;
  if (r.deleted) return { id: r.id, updatedAt: r.updatedAt, deleted: true };
  if (r.type === 'task') return { ...r, title: str(r.title, 500), notes: str(r.notes), date: isDate(r.date) ? r.date : '', time: isTime(r.time) ? r.time : '', list: str(r.list, 100), important: !!r.important, done: !!r.done, repeat: isDate(r.date) && Object.hasOwn(REPEATS, r.repeat) ? r.repeat : '', created: Number(r.created) || 0 };
  if (r.type === 'habit') return { ...r, name: str(r.name, 200), color: colour(r.color), start: isDate(r.start) ? r.start : '2020-01-01', days: week(r.days), created: Number(r.created) || 0 };
  if (r.type === 'list') return { ...r, name: str(r.name, 100), color: colour(r.color) };
  if (r.type === 'note') return { ...r, text: str(r.text, 100000), ...(r.pin ? { pin: true } : {}) };
  if (r.type === 'jot') return { ...r, text: str(r.text, 100000), date: isDate(r.date) ? r.date : '', created: Number(r.created) || 0, pin: !!r.pin };
  if (r.type === 'tick') return { ...r, value: str(r.value, 10) };
  if (r.id === 'area:work' && r.type === 'area' && !r.v) r = { ...r, v: 2, name: r.name === 'Work' ? 'Personal work' : r.name }; // Work was renamed once
  if (r.id === 'area:notes' && r.type === 'area' && !r.v) r = { ...r, v: 2, on: false }; // Habits took its place once; the notes are kept
  if (r.type === 'sleep') return { ...r, bed: isTime(r.bed) ? r.bed : '', wake: isTime(r.wake) ? r.wake : '' };
  if (r.type === 'area') return { ...r, name: str(r.name, 60), color: colour(r.color), on: r.on !== false, days: week(r.days), goal: num(r.goal, 200000), order: num(r.order, 99), ...(r.year ? { year: Math.round(num(r.year, 1e8)) } : {}), unit: r.unit === 'lb' ? 'lb' : 'kg', ...(r.kcal ? { kcal: Math.round(num(r.kcal, 20000)) } : {}) };
  if (r.type === 'steps' || r.type === 'water') return { ...r, value: Math.round(num(r.value, 200000)) };
  if (r.type === 'me') return { ...r, name: str(r.name, 40) };
  if (r.type === 'vibe') return { ...r, value: str(r.value, 20) };
  if (r.type === 'meal') return { ...r, text: str(r.text, 300) };
  if (r.type === 'focus') return { ...r, date: isDate(r.date) ? r.date : '', mins: Math.round(num(r.mins, 1440)) };
  if (r.type === 'gym' || r.type === 'plan' || r.type === 'split') return { ...r, name: str(r.name, 60), exercises: exercises(r.exercises), ...(r.type === 'split' ? { order: num(r.order, 999) } : {}), ...(r.split ? { split: str(r.split, 60) } : {}) };
  if (r.type === 'food') return { ...r, name: str(r.name, 100), kcal: Math.round(num(r.kcal, 10000)), grams: num(r.grams, 5000), unit: str(r.unit, 20) };
  if (r.type === 'photo') return { ...r, date: isDate(r.date) ? r.date : '', text: str(r.text, 300), created: Number(r.created) || 0 };
  if (r.type === 'fun') return { ...r, text: str(r.text, 300), done: !!r.done, mood: str(r.mood, 10) };
  if (r.type === 'ideas') return { ...r, items: (Array.isArray(r.items) ? r.items : []).filter(x => typeof x === 'string' && x.trim()).map(x => x.slice(0, 300)).slice(0, 200) };
  return r;
}

const EVERY = [0, 1, 2, 3, 4, 5, 6];
const DEFAULT_AREAS = [
  ['gym', 'Gym', 6, 0, EVERY], ['steps', 'Steps', 4, 8000, EVERY], ['food', 'Food', 2, 8, EVERY], ['sleep', 'Sleep', 3, 0, EVERY, 2.5],
  ['work', 'Personal work', 5, 90, [1, 2, 3, 4, 5], 3], ['habits', 'Habits', 0, 0, EVERY, 4], ['enjoy', 'Enjoyment', 1, 0, EVERY, 5], ['notes', 'Notes', 0, 0, EVERY, 6],
];
const SINCE = '2026-12-31'; // Sleep is never expected before this day
// Five fixed gym days to start from. They belong to no weekday: you pick one on the day you go.
// Weights are left at 0 for you to fill in.
const DEFAULT_SPLITS = [
  ['Push', [['Bench press', 3, 8], ['Shoulder press', 3, 10], ['Triceps pushdown', 3, 12]]],
  ['Pull', [['Lat pulldown', 3, 10], ['Seated row', 3, 10], ['Biceps curl', 3, 12]]],
  ['Legs', [['Squat', 3, 8], ['Romanian deadlift', 3, 10], ['Calf raise', 3, 15]]],
  ['Upper body', [['Incline dumbbell press', 3, 10], ['One-arm row', 3, 10], ['Lateral raise', 3, 12]]],
  ['Glutes and core', [['Hip thrust', 3, 10], ['Walking lunge', 3, 12], ['Hanging knee raise', 3, 12]]],
];
const DEFAULT_IDEAS = ['Watch a film', 'Call a friend', 'Cook something new', 'Walk somewhere new', 'Read a novel for an hour', 'Listen to a whole album', 'Play a game', 'Coffee somewhere nice', 'Do nothing, on purpose'];

export const DEFAULT_LISTS = [['personal', 'Personal', 4], ['work', 'Work', 0], ['health', 'Health', 2]];
export function initialState() {
  const s = {};
  for (const [k, name, color] of DEFAULT_LISTS) s['list:' + k] = { id: 'list:' + k, type: 'list', name, color, updatedAt: 1 };
  DEFAULT_AREAS.forEach(([k, name, color, goal, days, at], i) => { const order = at ?? i; s['area:' + k] = { id: 'area:' + k, type: 'area', name, color, goal, days: [...days], order, on: k !== 'notes', unit: 'kg', ...(k === 'work' || k === 'notes' ? { v: 2 } : {}), ...(k === 'sleep' ? { since: SINCE } : {}), updatedAt: 1 }; });
  DEFAULT_SPLITS.forEach(([name, ex], i) => { s['split:' + (i + 1)] = { id: 'split:' + (i + 1), type: 'split', name, exercises: ex.map(([n, sets, reps]) => ({ name: n, sets, reps, kg: 0, done: 0 })), order: i + 1, updatedAt: 1 }; });
  s.ideas = { id: 'ideas', type: 'ideas', items: [...DEFAULT_IDEAS], updatedAt: 1 };
  return s;
}

// Gym plans used to belong to weekdays. A week you had changed yourself becomes Day 1, Day 2 and so on, once.
// The result depends only on the data, so every device ends up with the same days.
export function upgrade(state) {
  const plans = [1, 2, 3, 4, 5, 6, 0].map(d => state['plan:' + d]).filter(p => p && !p.deleted), at = Math.max(0, ...plans.map(p => p.updatedAt));
  if (at <= 1 || Object.values(state).some(r => r.id.startsWith('split:') && r.updatedAt > 1)) return state;
  const mine = plans.filter(p => p.exercises.length); if (!mine.length) return state;
  const out = { ...state };
  for (let i = 1; i <= Math.max(5, mine.length); i++) { const p = mine[i - 1]; out['split:' + i] = { id: 'split:' + i, type: 'split', name: p?.name || '', exercises: p?.exercises || [], order: i, updatedAt: at }; }
  return out;
}

// The same whichever way round it is called, so every device ends up with the same result.
function newer(a, b) {
  if (!a) return b;
  if (!b) return a;
  if (a.updatedAt !== b.updatedAt) return a.updatedAt > b.updatedAt ? a : b;
  return JSON.stringify(a) >= JSON.stringify(b) ? a : b;
}
export function merge(a, b) {
  const out = { ...a };
  for (const id of Object.keys(b)) out[id] = newer(Object.hasOwn(a, id) ? a[id] : null, b[id]);
  return out;
}

export function serialise(state) {
  const rows = Object.keys(state).sort().map(id => JSON.stringify(state[id]));
  return `{"app":"planner","version":1,"records":[\n${rows.join(',\n')}\n]}\n`;
}
export function deserialise(text) {
  let data;
  try { data = JSON.parse(text); } catch { throw new Error('That file is not readable planner data.'); }
  if (data?.app !== 'planner' || !Array.isArray(data.records)) throw new Error('That file is not planner data.');
  if (data.version !== 1) throw new Error('This data is from a newer planner. Reload the app to update it.');
  const out = {};
  for (const raw of data.records) { const r = clean(raw); if (r) out[r.id] = r; }
  return out;
}

export const all = (state, type) => Object.values(state).filter(r => r.type === type && !r.deleted);
export const tickId = (id, date) => `tick:${id}:${date}`;
const tick = (state, id, date) => { const t = state[tickId(id, date)]; return t && !t.deleted ? t.value : ''; };

export function occursOn(t, date) {
  if (!t.date || date < t.date) return false;
  if (!t.repeat) return t.date === date;
  if (t.repeat === 'daily') return true;
  if (t.repeat === 'weekdays') return dow(date) % 6 !== 0;
  if (t.repeat === 'weekly') return dow(date) === dow(t.date);
  const [y, m, d] = date.split('-').map(Number), [, m0, d0] = t.date.split('-').map(Number);
  return d === Math.min(d0, lastDay(y, m)) && (t.repeat === 'monthly' || m === m0);
}
export const isDone = (state, t, date) => t.type === 'habit' || t.repeat ? tick(state, t.id, date) === 'done' : t.done;

const order = (a, b) => (a.time || '99').localeCompare(b.time || '99') || b.important - a.important || a.created - b.created || a.id.localeCompare(b.id);
export function tasksOn(state, date) {
  return all(state, 'task').filter(t => occursOn(t, date) && !(t.repeat && tick(state, t.id, date) === 'skip'))
    .sort((a, b) => isDone(state, a, date) - isDone(state, b, date) || order(a, b));
}
export const overdue = (state, now) => all(state, 'task').filter(t => !t.repeat && !t.done && t.date && t.date < now).sort((a, b) => a.date.localeCompare(b.date) || order(a, b));

export const habitDue = (h, date) => date >= h.start && h.days.includes(dow(date));
// Consecutive scheduled days done, ending now. Today not being ticked yet does not break it.
export function streak(state, h, now) {
  let n = 0;
  if (!h.days.length) return 0;
  for (let d = now; d >= h.start; d = addDays(d, -1)) {
    if (!h.days.includes(dow(d))) continue;
    if (isDone(state, h, d)) n++;
    else if (d !== now) break;
  }
  return n;
}

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
// "Gym tomorrow 6pm #health !" -> title plus only the fields that were mentioned.
export function parseQuick(text, now) {
  const out = {};
  let s = ` ${text} `;
  const take = (re, fn) => { const m = s.match(re); if (m && fn(m) !== false) s = s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length); };
  const next = d => addDays(now, (d - dow(now) + 7) % 7);
  take(/\s#([\p{L}\p{N}_-]+)(?=\s)/u, m => { out.list = m[1]; });
  take(/\s!(?=\s)/, () => { out.important = true; });
  take(/\severy (day|weekday|week|month|year|sunday|monday|tuesday|wednesday|thursday|friday|saturday)(?=\s)/i, m => {
    const w = m[1].toLowerCase(), i = DAYS.indexOf(w);
    out.repeat = i >= 0 ? 'weekly' : { day: 'daily', weekday: 'weekdays', week: 'weekly', month: 'monthly', year: 'yearly' }[w];
    if (i >= 0) out.date = next(i);
  });
  take(/\s(?:at )?(\d{1,2})(?::([0-5]\d))? ?(am|pm)(?=\s)/i, m => {
    const h = +m[1]; if (h < 1 || h > 12) return false;
    out.time = `${pad(h % 12 + (m[3].toLowerCase() === 'pm' ? 12 : 0))}:${m[2] || '00'}`;
  });
  if (!out.time) take(/\s(?:at )?([01]?\d|2[0-3]):([0-5]\d)(?=\s)/i, m => { out.time = `${pad(+m[1])}:${m[2]}`; });
  if (!out.date) take(/\s(?:on )?(today|tomorrow|(next )?(sunday|monday|tuesday|wednesday|thursday|friday|saturday))(?=\s)/i, m => {
    const w = m[1].toLowerCase();
    if (w === 'today') out.date = now;
    else if (w === 'tomorrow') out.date = addDays(now, 1);
    else { const d = next(DAYS.indexOf(m[3].toLowerCase())); out.date = m[2] && d === now ? addDays(d, 7) : d; }
  });
  out.title = s.replace(/\s+/g, ' ').trim();
  return out;
}
