// The area tiles, their pop-up sheets and the Progress page. Returns HTML only; actions live in app.js.
import * as c from './core.js';
import * as a from './areas.js';
import * as g from './game.js';
import { sumFood } from './foods.js';
import { DECKS, kindOf, art } from './fun.js';
import { PIC } from './pictures.js';
import { esc, icon, I, fmt, time, plural } from './ui.js';

export const AI = {
  gym: icon('M3 12h18M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5'),
  steps: icon('M8 3c2 0 3 2 3 4.5S10 12 8 12 5.5 9.5 5.5 7.5 6 3 8 3zM6 15h4v2a2 2 0 0 1-4 0zM16 7c2 0 2.5 2.5 2.5 4.5S18 16 16 16s-3-2-3-4.5S14 7 16 7zM14 19h4v1a2 2 0 0 1-4 0z'),
  food: icon('M5 3v6a3 3 0 0 0 6 0V3M8 3v18M18 21V3c-2.5 1-4 4-4 7v3h4'),
  work: icon('M4 8h16v11H4zM9 8V5h6v3M4 13h16'),
  notes: icon('M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h5'),
  sleep: icon('M19 14.5A8 8 0 1 1 10.5 4a6.500 6.500 0 0 0 8.500 10.500z'.replaceAll('.500', '.5')),
  habits: icon('M5 4h14v16H5zM8.5 12l2.5 2.5L15.500 9.500'.replaceAll('.500', '.5')),
  enjoy: icon('M12 3l2.6 5.6 6 .7-4.5 4.1 1.3 6.1L12 16.4 6.6 19.5l1.3-6.1L3.4 9.3l6-.7z'),
};
export const kgText = (x, unit) => x.kg ? `${+x.kg.toFixed(2)} ${unit}` : 'Body weight';
export const thousands = n => Math.round(n).toLocaleString();
export const hours = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
const pct = p => (p ?? 0).toFixed(4);

const VIBES = Object.entries(a.VIBES);
export const vibes = (state, date) => `<div class="chips">${VIBES.map(([k, l]) => `<button data-act="vibe" data-n="${k}" data-k="v${k}" aria-pressed="${a.vibe(state, date) === k}">${l}</button>`).join('')}</div>`;
// Four weeks as dots: the fuller the day, the bigger the dot.
function month(state, now) {
  const days = Array.from({ length: 28 }, (_, i) => c.addDays(now, i - 27));
  return `<div class="head"><h2>Last four weeks</h2></div><div class="dotmonth">${days.map(d => { const v = a.score(state, d).value, vb = a.VIBES[a.vibe(state, d)], t = `${fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })}: ${Math.round(v * 100)}% done${vb ? `, ${vb}` : ''}`;
    return `<a href="#day/${d}" title="${t}" aria-label="${t}"><span><i data-p="${v.toFixed(4)}" data-pk="m${d}"></i></span><small>${+d.slice(8)}</small></a>`; }).join('')}</div>`;
}

const photo = (p, ctx) => `<img data-photo="${esc(p.id)}" ${ctx.photo(p.id) ? `src="${esc(ctx.photo(p.id))}"` : ''} alt="">`;
const snap = (p, ctx) => `<button class="snap" data-act="photo" data-id="${esc(p.id)}" data-k="f${esc(p.id)}" aria-label="Open photo${p.text ? `: ${esc(p.text)}` : ''}"><span class="polaroid">${photo(p, ctx)}<span>${esc(p.text)}</span></span>`;
const polaroid = text => `<span class="polaroid"><svg viewBox="-60 -42 120 84" aria-hidden="true"><path class="t2" d="M-60-42H60V42H-60z"/><g transform="scale(1.15)">${art(kindOf(text))}</g></svg><span>${esc(text)}</span></span>`;
// Eight cabins, one idea in each. The first one is drawn at the top; app.js turns the wheel.
export const cabinAt = (i, turn) => { const r = (i * 45 + turn - 90) * Math.PI / 180; return `translate(${(150 + 96 * Math.cos(r)).toFixed(2)} ${(134 + 96 * Math.sin(r)).toFixed(2)})`; };
const ferris = ideas => `<svg id="ferris" viewBox="0 0 300 282" aria-hidden="true"><path class="t3" d="M144 134h12l46 136h-13L150 160l-39 110H98z"/><path class="t4" d="M76 268h148v8H76z"/><g id="spokes">${[0, 45, 90, 135].map(d => `<path class="fline" transform="rotate(${d} 150 134)" d="M150 38v192"/>`).join('')}<circle class="fring" cx="150" cy="134" r="96"/><circle class="fline" cx="150" cy="134" r="46"/></g><circle class="t4" cx="150" cy="134" r="12"/><circle class="t1" cx="150" cy="134" r="5"/>
  ${ideas.map((t, i) => `<g class="cabin" transform="${cabinAt(i, 0)}"><circle class="t2" r="27"/><circle class="cabring" r="27"/><g transform="scale(.62)">${art(kindOf(t))}</g></g>`).join('')}<path class="t4" d="M141 0h18l-9 9z"/></svg>`;
// The calories line, and what was understood in each meal. Also redrawn by app.js as you type.
export const kcalLine = (state, date, typed = {}) => {
  const n = Object.keys(a.MEALS).reduce((t, m) => t + sumFood(a.eaten(state, typed[m] ?? a.meal(state, date, m), m === typed.now)), 0), of = a.area(state, 'food')?.kcal;
  return `<b>${thousands(n)}</b><span>kcal${date === c.today() ? ' today' : ''}${of ? `, of about ${thousands(of)}` : ''}</span>`;
};
export const eatenLine = (state, text, typing) => { const xs = a.eaten(state, text, typing); return xs.map(x => {
  const inner = `<span>${esc(x.label)}</span><b>${x.kcal === null ? '...' : x.guess ? `about ${x.kcal}?` : x.kcal}</b>`;
  return x.said ? `<span class="bite">${inner}</span>` : `<button type="button" class="bite ${x.guess ? 'ask' : ''}" data-act="bite" data-food="${esc(x.key)}" data-name="${esc(x.name)}" data-kcal="${x.each ?? ''}" data-grams="${x.grams || ''}" data-unit="${esc(x.unit || '')}" aria-label="${esc(x.label)}, ${x.guess ? 'a guess, set its calories' : `${x.kcal} calories, change`}">${inner}</button>`; }).join('') + (xs.length > 1 && xs.some(x => x.kcal) ? `<span class="bitesum">${thousands(sumFood(xs))} kcal</span>` : ''); };

/* ---------- cards ---------- */
const body = {
  gym(state, x, date, ctx) {
    const w = a.workout(state, date), sets = w.exercises.reduce((n, e) => n + e.sets, 0), done = w.exercises.reduce((n, e) => n + e.done, 0), ss = a.splits(state);
    const week = `<div class="gymweek">${c.weekDays(date, ctx.first).map(d => { const y = a.workout(state, d), p = a.progress(state, 'gym', d) || 0, t = `${fmt(d, { weekday: 'long' })}: ${y.picked ? y.title : 'nothing picked'}`;
      return `<a href="#day/${d}/gym" class="${d === date ? 'sel' : ''} ${y.picked ? p >= 1 ? 'did' : 'set' : ''}" aria-label="${esc(t)}" title="${esc(t)}"><span>${fmt(d, { weekday: 'narrow' })}</span><b>${y.picked ? p >= 1 ? I.check : y.no || '+' : ''}</b><small>${y.picked ? y.no ? `Day ${y.no}` : 'Extra' : ''}</small></a>`; }).join('')}</div>`;
    if (!w.picked) {
      const next = a.nextSplit(state, date);
      return ['Pick a day', `${week}<p class="lead">What are you training${date === ctx.now ? ' today' : ''}?</p><ul class="picks">${ss.map((s, i) => { const last = a.lastTrained(state, s.id, date), n = s.exercises.length;
        return `<li><button class="pickday" data-act="${n ? 'train' : 'workout'}" ${n ? `data-id="${esc(s.id)}"` : `data-target="${esc(s.id)}"`} data-k="p${esc(s.id)}"><i>${i + 1}</i><span><b>Day ${i + 1}${s.name ? `, ${esc(s.name)}` : ''}${s.id === next && n ? '<em>Next up</em>' : ''}</b><small>${n ? esc(s.exercises.map(e => e.name).join(', ')) : 'Empty. Tap to add exercises'}</small>${last ? `<small>Last done ${fmt(last, { weekday: 'short', day: 'numeric', month: 'short' })}</small>` : ''}</span></button>
          <button class="ib" data-act="workout" data-target="${esc(s.id)}" aria-label="Edit Day ${i + 1}">${I.pen}</button></li>`; }).join('')}
        <li><button class="pickday free" data-act="freeday"><i>${ss.length + 1}</i><span><b>Day ${ss.length + 1}, your choice</b><small>Nothing planned. Add exercises as you go.</small></span></button></li></ul>
        <button class="text start" data-act="workout" data-target="split:new">Add another fixed day</button>`];
    }
    return [!sets ? 'Add your first exercise' : done === sets ? 'Workout done' : `${done} of ${sets} sets`, `${week}<div class="line"><p class="lead">${esc(w.title)}</p><button class="text" data-act="cleargym">Pick another day</button></div>
      ${sets ? `<ul class="lifts">${w.exercises.map((e, i) => { const last = a.lifts(state, e.name, date)[0];
        return `<li><div><b>${esc(e.name)}</b><small>${last ? `Last time ${kgText(last, x.unit)}` : 'First time'}</small></div>
        <div class="kg"><button data-act="kg" data-i="${i}" data-n="-1" aria-label="Less weight for ${esc(e.name)}">${I.minus}</button><span>${kgText(e, x.unit)}</span><button data-act="kg" data-i="${i}" data-n="1" aria-label="More weight for ${esc(e.name)}">${I.plus}</button></div>
        <div class="sets">${Array.from({ length: e.sets }, (_, n) => `<button data-act="set" data-i="${i}" data-n="${n + 1}" data-k="set${i}-${n}" aria-pressed="${n < e.done}" aria-label="${esc(e.name)}, set ${n + 1}, ${e.reps} reps">${e.reps}</button>`).join('')}<button class="drop" data-act="exdrop" data-i="${i}" aria-label="Remove ${esc(e.name)}">${I.close}</button></div></li>`; }).join('')}</ul>` : ''}
      <form class="addex" data-addex><input id="ex-name" name="name" maxlength="100" placeholder="Add an exercise" aria-label="Exercise to add" list="exknown" autocomplete="off"><label><input name="sets" inputmode="numeric" maxlength="2" value="3" aria-label="Sets"><span>sets</span></label><label><input name="reps" inputmode="numeric" maxlength="3" value="10" aria-label="Reps"><span>reps</span></label><button aria-label="Add exercise">${I.plus}</button></form><datalist id="exknown">${a.exerciseNames(state).map(n => `<option value="${esc(n)}">`).join('')}</datalist>
      ${w.no ? `<p class="hint">What you change here is only for this day.</p>` : ''}<div class="row"><button class="text" data-act="workout" data-target="gym:${date}">Edit sets and reps</button>${w.no ? `<button class="text" data-act="workout" data-target="${esc(w.split)}">Change Day ${w.no} for good</button>` : sets ? '<button class="text" data-act="keepday">Save as a fixed day</button>' : ''}</div>`];
  },
  steps(state, x, date, ctx) {
    const v = a.value(state, 'steps', date), left = x.goal - v, days = Array.from({ length: 7 }, (_, i) => c.addDays(date, i - 6)), top = Math.max(x.goal * 1.15, ...days.map(d => a.value(state, 'steps', d)));
    return [v >= x.goal ? 'Goal reached' : `${thousands(left)} to go`, `<div class="line"><label class="big"><span class="vh">Steps today</span><input id="steps-in" inputmode="numeric" maxlength="7" value="${v ? thousands(v) : ''}" placeholder="0" data-live autocomplete="off"></label><span class="of">of ${thousands(x.goal)}</span></div>
      <div class="chips">${[500, 1000, 2500].map(n => `<button data-act="addsteps" data-n="${n}">+${thousands(n)}</button>`).join('')}</div>
      <div class="bars" role="img" aria-label="Last seven days: ${days.map(d => `${fmt(d, { weekday: 'short' })} ${thousands(a.value(state, 'steps', d))}`).join(', ')}"><i class="goal" data-p="${pct(x.goal / top)}" title="Goal ${thousands(x.goal)}"></i>${days.map(d => { const n = a.value(state, 'steps', d); return `<div class="${d === date ? 'sel' : ''}" title="${fmt(d, { weekday: 'long' })}: ${thousands(n)} steps"><i data-p="${pct(n / top)}" data-pk="s${d}"></i><span>${fmt(d, { weekday: 'narrow' })}</span></div>`; }).join('')}</div>`];
  },
  food(state, x, date, ctx) {
    const w = a.value(state, 'water', date), n = Math.min(20, Math.max(1, x.goal)), meals = Object.keys(a.MEALS).filter(m => m !== 'snacks' && a.meal(state, date, m)).length;
    const seen = [...new Set(c.all(state, 'meal').sort((p, q) => q.updatedAt - p.updatedAt).map(m => m.text).filter(Boolean))].slice(0, 30);
    const all = a.calories(state, date);
    return [all ? `${thousands(all)} kcal` : meals === 3 ? `${w} of ${n} water` : `${meals} of 3 meals`, `<div class="kcal" id="kcal">${kcalLine(state, date)}</div>${Object.entries(a.MEALS).map(([m, l]) => `<form class="mealbox ${a.meal(state, date, m) ? 'saved1' : ''}" data-mealform="${m}"><div class="meal"><label for="meal-${m}">${l}</label><input enterkeyhint="done" id="meal-${m}" data-meal="${m}" data-live list="mealsseen" maxlength="300" autocomplete="off" placeholder="${m === 'snacks' ? 'Anything in between' : m === 'breakfast' ? '2 eggs, toast, coffee' : 'What did you have?'}" value="${esc(a.meal(state, date, m))}"><span class="okay">${I.check}</span><button class="btn">Save</button></div><div class="eaten" data-eaten="${m}">${eatenLine(state, a.meal(state, date, m))}</div></form>`).join('')}<datalist id="mealsseen">${seen.map(t => `<option value="${esc(t)}">`).join('')}</datalist>
      <p class="hint">Counted for you, using usual portions. Amounts help: 200g rice, 2 slices pizza. An outlined food is a guess: tap it to set the right number.</p>
      <p class="sublabel">Water</p><div class="glasses">${Array.from({ length: n }, (_, i) => `<button data-act="water" data-n="${i + 1}" data-k="g${i}" aria-pressed="${i < w}" aria-label="Water, glass ${i + 1}"><svg viewBox="0 0 24 28" aria-hidden="true"><path class="wet" d="M5.3 9h13.4L17.5 25h-11z"/><path d="M4 2h16l-2.5 23.5h-11z"/></svg></button>`).join('')}</div>`];
  },
  work(state, x, date, ctx) {
    const m = a.focusMins(state, date), ts = c.tasksOn(state, date), done = ts.filter(t => c.isDone(state, t, date)).length;
    const status = ts.length ? `${done} of ${ts.length} done` : m ? `${hours(m)} focused` : a.progress(state, 'work', date) === null ? 'Day off' : 'Nothing yet';
    return [status, `${ts.length ? ctx.taskList(ts, date) : ''}${addForm('work', 'Add a task')}
      ${date === ctx.now ? `<div class="focus ${ctx.timer ? 'running' : ''}"><div><b class="clock">${ctx.timer ? ctx.clock() : 'Focus'}</b><small>${m ? `${hours(m)} today` : 'No sessions yet today'}${x.goal ? `, goal ${hours(x.goal)}` : ''}</small></div>${ctx.timer ? '<button class="btn" data-act="stopfocus">Stop</button>' : `<div class="chips">${[15, 25, 50].map(n => `<button data-act="startfocus" data-n="${n}">${n} min</button>`).join('')}</div>`}</div>` : m ? `<p class="sublabel">${hours(m)} of focus time</p>` : ''}`];
  },
  sleep(state, x, date, ctx) {
    const r = a.sleep(state, date), n = a.slept(r), today = date === ctx.now, tonight = today && a.sleep(state, c.addDays(date, 1))?.bed;
    const days = Array.from({ length: 7 }, (_, i) => c.addDays(date, i - 6)), mins = days.map(d => a.slept(a.sleep(state, d))), top = Math.max(600, ...mins), had = mins.filter(Boolean);
    const at = (k, l) => `<label class="sleepat"><span>${l}</span><input type="time" id="sleep-${k}" data-sleep="${k}" data-live value="${esc(r?.[k] || '')}"></label>`;
    return [n ? hours(n) : r?.bed ? `Slept at ${time(r.bed)}` : r?.wake ? `Woke up at ${time(r.wake)}` : 'Nothing logged yet', `${today ? `<div class="sleepnow"><button class="btn" data-act="asleep" data-k="asleep">Going to sleep</button><button class="btn" data-act="awake" data-k="awake">Just woke up</button></div>${tonight ? `<p class="hint">Tonight you went to sleep at ${time(tonight)}.</p>` : ''}` : ''}
      <p class="lead">${today ? 'Last night' : `The night before ${fmt(date, { weekday: 'long' })}`}</p><div class="sleeps">${at('bed', 'Slept at')}${at('wake', 'Woke up at')}</div>
      ${n ? `<div class="kcal"><b>${hours(n)}</b><span>of sleep</span></div>` : ''}
      ${had.length ? `<div class="bars" role="img" aria-label="Last seven nights: ${days.map((d, i) => `${fmt(d, { weekday: 'short' })} ${mins[i] ? hours(mins[i]) : 'nothing'}`).join(', ')}">${days.map((d, i) => `<div class="${d === date ? 'sel' : ''}" title="${fmt(d, { weekday: 'long' })}: ${mins[i] ? hours(mins[i]) : 'nothing logged'}"><i data-p="${pct(mins[i] / top)}" data-pk="z${d}"></i><span>${fmt(d, { weekday: 'narrow' })}</span></div>`).join('')}</div><p class="hint">About ${hours(Math.round(had.reduce((p, q) => p + q, 0) / had.length))} a night over the last seven days.</p>` : ''}`];
  },
  habits(state, x, date, ctx) {
    const hs = a.habitsOn(state, date), done = hs.filter(h => c.isDone(state, h, date)).length, rest = c.all(state, 'habit').filter(h => !hs.includes(h)).sort((p, q) => p.created - q.created);
    const when = h => h.days.length === 7 ? 'Every day' : [1, 2, 3, 4, 5, 6, 0].filter(d => h.days.includes(d)).map(d => fmt(c.addDays('2023-01-01', d), { weekday: h.days.length === 1 ? 'long' : 'short' })).join(', ').replace(/^(?=[^,]+$)/, 'Every ');
    const name = h => { const n = c.streak(state, h, ctx.now); return `<button class="hname" data-act="habit" data-id="${esc(h.id)}" data-k="hn${esc(h.id)}" aria-label="Change ${esc(h.name)}"><b>${esc(h.name)}</b><small>${when(h)}${n > 1 ? `, ${n} in a row` : ''}</small></button>`; };
    return [hs.length ? `${done} of ${hs.length} done` : 'Nothing due', `${hs.length ? `<ul class="hlist">${hs.map(h => { const on = c.isDone(state, h, date); return `<li class="${on ? 'on' : ''}"><button class="htick" data-act="toggle" data-id="${esc(h.id)}" data-date="${date}" data-k="ht${esc(h.id)}" aria-pressed="${on}" aria-label="${on ? 'Undo' : 'Do'} ${esc(h.name)}">${I.check}</button>${name(h)}</li>`; }).join('')}</ul>` : '<p class="hint">No habits for this day.</p>'}
      <form class="add" data-addhabit><input id="habit-in" name="name" maxlength="200" autocomplete="off" enterkeyhint="done" placeholder="Add your own habit" aria-label="Add your own habit"><button aria-label="Add">${I.plus}</button></form><p class="hint">New ones repeat every day. Tap a habit's name to change its days or delete it.</p>
      ${rest.length ? `<p class="sublabel">On other days</p><ul class="hlist other">${rest.map(h => `<li>${name(h)}</li>`).join('')}</ul>` : ''}`];
  },
  notes(state, x, date, ctx) {
    const all = a.notes(state), n = all.filter(j => j.date === date).length;
    return [n ? plural(n, 'note') + (date === ctx.now ? ' today' : ' that day') : date === ctx.now ? 'Nothing written yet' : 'Nothing written', `<form class="write" data-write><textarea id="jot" rows="3" maxlength="100000" placeholder="Write anything: an idea, a plan, how today went" aria-label="New note">${esc(ctx.draft)}</textarea><button class="btn">Save note</button></form>
      ${all.length ? `<ul class="notelist">${all.slice(0, ctx.allNotes ? 1e4 : 12).map(j => `<li><button data-act="note" data-id="${esc(j.id)}" data-k="n${esc(j.id)}"><small>${j.pin ? 'Pinned, ' : ''}${j.date ? fmt(j.date, { weekday: 'short', day: 'numeric', month: 'short', ...(j.date.slice(0, 4) !== ctx.now.slice(0, 4) ? { year: 'numeric' } : {}) }) : 'No date'}</small><span>${esc(j.text.slice(0, 400))}</span></button></li>`).join('')}</ul>${all.length > 12 && !ctx.allNotes ? `<button class="text start" data-act="allnotes">Show all ${all.length} notes</button>` : ''}` : ''}`];
  },
  enjoy(state, x, date, ctx) {
    const f = a.fun(state, date), has = f && f.text, all = a.moments(state), mine = a.photosOn(state, date), today = date === ctx.now, when = m => `<small>${m.date ? fmt(m.date, { day: 'numeric', month: 'short' }) : ''}${a.MOODS[m.mood] ? `, ${a.MOODS[m.mood].toLowerCase()}` : ''}</small>`;
    const shots = `<p class="lead">${today ? 'What did you do today?' : 'Photos from this day'}</p><ul class="scraps shots">${mine.map(p => `<li>${snap(p, ctx)}</button></li>`).join('')}<li><button class="addshot" data-act="addphoto" data-k="addphoto">${icon('M4 8h3l2-3h6l2 3h3v11H4zM12 10a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7z'.replaceAll('.500', '.5'))}<b>${mine.length ? 'Add another' : 'Add a photo'}</b>${mine.length ? '' : '<small>Something new, or anything you like</small>'}</button></li></ul>`;
    const book = all.length ? `<div class="line"><p class="lead">Your scrapbook</p><span class="of">${plural(all.length, 'moment')}</span></div><ul class="scraps">${all.slice(0, ctx.funMax).map(m => `<li>${m.photo ? `${snap(m, ctx).replace('data-k="f', 'data-k="b')}${when(m)}</button>` : `<a href="#day/${m.date}/enjoy">${polaroid(m.text)}${when(m)}</a>`}</li>`).join('')}</ul>${all.length > ctx.funMax ? `<button class="text start" data-act="allfun">Show more</button>` : ''}` : '';
    if (has && f.done) return ['Enjoyed', `${shots}<div class="today">${polaroid(f.text)}<div><p class="lead">One for the scrapbook. How was it?</p><div class="chips">${Object.entries(a.MOODS).map(([k, l]) => `<button data-act="mood" data-n="${k}" aria-pressed="${f.mood === k}">${l}</button>`).join('')}<button class="quiet" data-act="fundone">Not done yet</button></div></div></div>${book}`];
    return [mine.length ? plural(mine.length, 'photo') : has ? 'You have a ticket' : 'Nothing yet', `${shots}<p class="lead">Need an idea?</p><div class="chips decks">${Object.entries(DECKS).filter(([k]) => k !== 'mine' || state.ideas?.items?.length).map(([k, [l]]) => `<button data-act="deck" data-n="${k}" data-k="d${k}" aria-pressed="${ctx.deck === k}">${l}</button>`).join('')}</div>
      <div class="ferris">${ferris(ctx.ride)}<button class="btn" data-act="spin" data-k="spin">${has ? 'Spin again' : 'Spin the wheel'}</button></div>
      <div class="ticket ${has ? 'won' : ''}"><label for="fun-in">${has ? 'Your ticket' : 'Or write your own ticket'}</label><input id="fun-in" class="pick" data-live maxlength="300" autocomplete="off" placeholder="One thing just for you" value="${esc(f?.text)}">${has ? '<button class="btn" data-act="fundone">I did it</button>' : ''}</div>${book}`];
  },
};
const addForm = (k, label) => `<form class="add" data-add="${k}"><input id="add-${k}" name="title" placeholder="${label}" aria-label="${label}" autocomplete="off" maxlength="500"><button aria-label="Add">${I.plus}</button></form>`;

// Tiles. The picture is the button: tapping it does the next small thing (a set, 500 steps, a glass of water).
// Tapping anywhere else on the tile opens its sheet, where everything for that area lives.
export function nextStep(state, k, date, ctx) {
  if (k === 'gym') { const w = a.workout(state, date); return !w.picked ? 'Pick a day' : !w.exercises.length ? 'Add exercise' : w.exercises.some(e => e.done < e.sets) ? 'Next set' : ''; }
  if (k === 'steps') return '500 steps';
  if (k === 'food') return a.value(state, 'water', date) < a.area(state, 'food').goal ? 'Water' : '';
  if (k === 'work') return date !== ctx.now || ctx.timer ? '' : '25 min focus';
  if (k === 'notes') return 'Write a note';
  if (k === 'sleep') return date !== ctx.now ? '' : !a.sleep(state, date)?.wake && new Date().getHours() < 18 ? 'Just woke up' : a.sleep(state, a.bedDate(state, date, new Date().getHours()))?.bed ? '' : 'Going to sleep';
  if (k === 'habits') return a.habitsOn(state, date).find(h => !c.isDone(state, h, date))?.name || '';
  const f = a.fun(state, date); return f?.text && !f.done ? 'I did it' : a.progress(state, k, date) >= 1 ? '' : 'Add a photo';
}
const scene = { steps: () => `<span class="road"></span>${icon('M6 21V4M6 4c5-3 8 3 13 0v9c-5 3-8-3-13 0').replace('<svg', '<svg class="flag"')}<span class="walker">${PIC.steps}</span>`,
  enjoy: (f, p, ctx) => `${PIC.enjoy}<span class="print ${p || f?.done ? 'done' : f?.text ? 'wait' : ''}">${p ? photo(p, ctx) : ''}<svg ${p ? 'class="off"' : ''} viewBox="0 0 120 84" aria-hidden="true"><path class="t2" d="M0 0h120v84H0z"/><circle class="t1" cx="84" cy="30" r="14"/><path class="t3" d="M0 62c22-24 42-22 62-4 18-12 38-12 58 4v22H0z"/><path class="t4" d="M0 74c30-14 80-14 120 0v10H0z"/></svg><span class="cap">${esc(p ? p.text : f?.text || '')}</span></span>` };
export function tiles(state, date, ctx) {
  return `<div class="tiles">${a.areas(state).map(x => { const k = a.keyOf(x), p = a.progress(state, k, date), [status] = body[k](state, x, date, ctx), next = nextStep(state, k, date, ctx), icn = k === 'notes' ? I.pen : k === 'habits' ? I.check : k === 'enjoy' || k === 'sleep' || next === 'Pick a day' ? '' : I.plus;
    const label = k === 'gym' && status === 'Pick a day' ? date < ctx.now ? 'No workout' : 'Nothing picked yet' : k === 'work' && ctx.timer ? `<span class="clock">${ctx.clock()}</span> left` : status;
    return `<div class="tile c${x.color} t-${k} ${p >= 1 ? 'full' : ''}" data-tile="${k}" data-p="${pct(p)}" data-pk="t-${k}"><a class="open" href="#day/${date}/${k}" data-k="tile-${k}"><span class="tname">${esc(x.name)}</span><span class="tstat">${label}</span></a>
      <button class="scene" ${next ? `data-act="quick" data-key="${k}"` : `data-act="opensheet" data-key="${k}"`} tabindex="-1" aria-hidden="true">${scene[k] ? scene[k](a.fun(state, date), a.photosOn(state, date).at(-1), ctx) : PIC[k]}</button>
      ${next ? `<button class="pill" data-act="quick" data-key="${k}" data-k="q-${k}" aria-label="${esc(x.name)}: ${esc(next)}">${icn}<span>${esc(next)}</span></button>` : p >= 1 ? `<span class="pill donepill">${I.check}<span>Done</span></span>` : `<button class="pill" data-act="opensheet" data-key="${k}" data-k="q-${k}"><span>Open</span></button>`}</div>`; }).join('')}</div>`;
}
// How far along the year goal is.
const yearLine = (state, k, year) => { const n = g.yearCount(state, k, year), of = g.yearTarget(state, k);
  return `<div class="year"><span><b>${year}</b> ${thousands(n)} of ${thousands(of)} ${g.YEAR[k][1]}</span><span class="track"><i data-p="${pct(Math.min(1, n / of))}" data-pk="y-${k}"></i></span></div>`; };
// Everything saved on a day, one short line per area, for the Week page.
export function dayLines(state, d) {
  return a.areas(state).map(x => { const k = a.keyOf(x); let t = '';
    if (k === 'gym') { const w = a.workout(state, d); t = w.exercises.length ? w.title : ''; }
    else if (k === 'steps') { const n = a.value(state, 'steps', d); t = n ? `${thousands(n)} steps` : ''; }
    else if (k === 'food') { const n = a.calories(state, d), w = a.value(state, 'water', d), ms = Object.keys(a.MEALS).filter(m => a.meal(state, d, m)).length; t = n ? `${thousands(n)} kcal` : ms ? plural(ms, 'meal') : w ? `${w} of ${x.goal} water` : ''; }
    else if (k === 'work') { const n = a.focusMins(state, d); t = n ? `${hours(n)} focus` : ''; }
    else if (k === 'sleep') { const r = a.sleep(state, d); t = a.slept(r) ? `${hours(a.slept(r))} sleep` : r?.bed ? `Slept ${time(r.bed)}` : r?.wake ? `Woke ${time(r.wake)}` : ''; }
    else if (k === 'habits') { const hs = a.habitsOn(state, d), n = hs.filter(h => c.isDone(state, h, d)).length; t = n ? `${n} of ${plural(hs.length, 'habit')}` : ''; }
    else if (k === 'notes') { const ns = a.notes(state).filter(n => n.date === d); t = ns.length > 1 ? plural(ns.length, 'note') : ns[0]?.text.slice(0, 80) || ''; }
    else { const ms = a.moments(state).filter(m => m.date === d), said = ms.find(m => m.text); t = ms.length > 1 ? plural(ms.length, 'moment') : said ? said.text.slice(0, 80) : ms.length ? '1 photo' : ''; }
    const lit = a.progress(state, k, d) >= 1;
    return t ? `<a class="saved c${x.color} ${lit ? 'lit1' : ''}" href="#day/${d}/${k}" aria-label="${esc(x.name)}: ${esc(t)}${lit ? ', complete' : ''}">${AI[k]}<span>${esc(t)}</span></a>` : ''; }).join('');
}
export function sheet(state, date, k, ctx) {
  const x = a.area(state, k), [status, inner] = body[k](state, x, date, ctx);
  return `<div class="shade" data-act="closesheet"></div><section class="sheet k-${k} c${x.color}" data-p="${pct(a.progress(state, k, date))}" data-pk="s-${k}" id="a-${k}" role="dialog" aria-modal="true" aria-label="${esc(x.name)}" tabindex="-1">${PIC[k]}
    <header><button data-act="area" data-key="${k}" aria-label="Change ${esc(x.name)}">${I.settings}</button><button data-act="closesheet" aria-label="Close">${I.close}</button></header>
    <div class="in" id="sheetin"><div class="title2"><h2>${esc(x.name)}</h2><span>${status}</span></div><span class="track"><i data-p="${pct(a.progress(state, k, date))}" data-pk="c-${k}"></i></span><p class="hint glow">${a.left(state, k, date) ? `To light it up: ${esc(a.left(state, k, date))}` : 'All lit up'}</p>${inner}${yearLine(state, k, date.slice(0, 4))}</div></section>`;
}

/* ---------- Progress ---------- */
export function progressPage(state, date, now, first) {
  const days = c.weekDays(date, first), past = days.filter(d => d <= now), list = a.areas(state), on = k => list.some(x => a.keyOf(x) === k);
  const unit = a.area(state, 'gym')?.unit || 'kg', walked = past.map(d => a.value(state, 'steps', d)).filter(Boolean);
  const facts = [
    on('gym') && [past.filter(d => a.progress(state, 'gym', d) > 0).length, 'workouts'], on('steps') && [walked.length ? thousands(walked.reduce((p, q) => p + q, 0) / walked.length) : '0', 'average steps'],
    on('work') && [hours(past.reduce((n, d) => n + a.focusMins(state, d), 0)), 'of focus'], on('enjoy') && [past.filter(d => a.progress(state, 'enjoy', d) >= 1).length, 'fun days'],
  ].filter(Boolean);
  const names = [...new Map(c.all(state, 'gym').flatMap(g => g.exercises.filter(e => e.done && e.kg).map(e => [e.name.trim().toLowerCase(), e.name]))).values()];
  const lifts = names.map(n => ({ n, h: a.lifts(state, n) })).filter(l => l.h.length).sort((p, q) => q.h[0].date.localeCompare(p.h[0].date)).slice(0, 12);
  const good = a.moments(state).filter(m => m.text && m.date).slice(0, 8);
  return `<div class="facts">${facts.map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('')}</div>
    <div class="grid"><div class="gridhead"><span></span>${days.map(d => `<a href="#day/${d}" class="${d === now ? 'today' : ''}" aria-label="${fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })}">${fmt(d, { weekday: 'narrow' })}<b>${+d.slice(8)}</b></a>`).join('')}</div>
    ${list.map(x => { const k = a.keyOf(x), s = a.areaStreak(state, k, now); return `<div class="gridrow c${x.color}"><div><b>${esc(x.name)}</b><small>${s ? `${s} in a row` : 'No streak'}</small></div>${days.map(d => { const p = d > now ? null : a.progress(state, k, d), t = `${x.name}, ${fmt(d, { weekday: 'long' })}: ${d > now ? 'still to come' : p === null ? 'nothing due' : Math.round(p * 100) + '%'}`; return `<a href="#day/${d}" class="${p === null ? 'none' : p >= 1 ? 'full' : ''}" title="${esc(t)}" aria-label="${esc(t)}"><i data-p="${pct(p)}" data-pk="g${k}${d}"></i>${p >= 1 ? I.check : ''}</a>`; }).join('')}</div>`; }).join('')}</div>
    <div class="head"><h2>Your ${date.slice(0, 4)}</h2></div><div class="years">${list.map(x => { const k = a.keyOf(x); return `<a class="c${x.color}" href="#day/${now}/${k}"><b>${esc(x.name)}</b>${yearLine(state, k, date.slice(0, 4))}</a>`; }).join('')}</div>
    ${month(state, now)}
    <div class="two"><section><div class="head"><h2>Lifting</h2></div>${lifts.length ? `<ul class="rows">${lifts.map(({ n, h }) => { const best = Math.max(...h.map(e => e.kg)), start = h.at(-1).kg, diff = +(h[0].kg - start).toFixed(2); return `<li><span><b>${esc(n)}</b><small>Best ${kgText({ kg: best }, unit)}, ${plural(h.length, 'session')}</small></span><span><b>${kgText(h[0], unit)}</b><small>${h.length < 2 || !diff ? 'Same as the start' : `${diff > 0 ? 'Up' : 'Down'} ${Math.abs(diff)} ${unit} since the start`}</small></span></li>`; }).join('')}</ul>` : '<p class="empty">Add weights to your workouts and tick off sets. Your lifts will show up here.</p>'}</section>
    <section><div class="head"><h2>Good moments</h2></div>${good.length ? `<ul class="rows">${good.map(f => `<li><span><b>${esc(f.text)}</b><small>${fmt(f.date, { weekday: 'long', day: 'numeric', month: 'long' })}</small></span>${a.MOODS[f.mood] ? `<span><small>${a.MOODS[f.mood]}</small></span>` : ''}</li>`).join('')}</ul>` : '<p class="empty">Things you enjoyed will collect here.</p>'}</section></div>`;
}
