// The six area cards, the day wheel and the Progress page. Returns HTML only; actions live in app.js.
import * as c from './core.js';
import * as a from './areas.js';
import { esc, icon, I, fmt, time, plural } from './ui.js';

export const AI = {
  gym: icon('M3 12h18M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5'),
  steps: icon('M8 3c2 0 3 2 3 4.5S10 12 8 12 5.5 9.5 5.5 7.5 6 3 8 3zM6 15h4v2a2 2 0 0 1-4 0zM16 7c2 0 2.5 2.5 2.5 4.5S18 16 16 16s-3-2-3-4.5S14 7 16 7zM14 19h4v1a2 2 0 0 1-4 0z'),
  food: icon('M5 3v6a3 3 0 0 0 6 0V3M8 3v18M18 21V3c-2.5 1-4 4-4 7v3h4'),
  work: icon('M4 8h16v11H4zM9 8V5h6v3M4 13h16'),
  personal: icon('M4 11l8-7 8 7M6 10v10h12V10M10 20v-5h4v5'),
  enjoy: icon('M12 3l2.6 5.6 6 .7-4.5 4.1 1.3 6.1L12 16.4 6.6 19.5l1.3-6.1L3.4 9.3l6-.7z'),
};
export const kgText = (x, unit) => x.kg ? `${+x.kg.toFixed(2)} ${unit}` : 'Body weight';
export const thousands = n => Math.round(n).toLocaleString();
export const hours = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
const pct = p => (p ?? 0).toFixed(4);

/* ---------- wheel: one slice per area, filling outwards ---------- */
export function wheel(state, date) {
  const list = a.areas(state), n = list.length, s = a.score(state, date), R = 100;
  if (!n) return '';
  const at = (r, t) => `${(r * Math.sin(t)).toFixed(2)} ${(-r * Math.cos(t)).toFixed(2)}`;
  const slice = (i, r) => { if (n === 1) return `M0 ${-r}A${r} ${r} 0 1 1 0 ${r}A${r} ${r} 0 1 1 0 ${-r}Z`; const t = Math.PI * 2 / n, x = i * t, y = x + t; return `M0 0L${at(r, x)}A${r} ${r} 0 ${t > Math.PI ? 1 : 0} 1 ${at(r, y)}Z`; };
  return `<svg class="wheel ${s.total && s.done === s.total ? 'full' : ''}" viewBox="-106 -106 212 212" role="group" aria-label="${s.done} of ${s.total} areas complete"><circle class="disc" r="106"/>
    ${list.map((x, i) => { const k = a.keyOf(x), p = a.progress(state, k, date), [ix, iy] = at(74, (i + .5) * Math.PI * 2 / n).split(' ');
      return `<a href="#" data-act="jump" data-key="${k}" class="c${x.color} ${p === null ? 'rest' : ''}" aria-label="${esc(x.name)}, ${p === null ? 'nothing due' : Math.round(p * 100) + '%'}"><title>${esc(x.name)}: ${p === null ? 'nothing due' : Math.round(p * 100) + '%'}</title>
        <path class="base" d="${slice(i, R)}"/><path class="fill" d="${slice(i, R)}" data-p="${pct(p)}" data-pk="w-${k}" data-from=".3"/>
        <g transform="translate(${ix} ${iy})" class="${p > .72 ? 'on' : ''}"><g transform="translate(-13 -13) scale(1.08)">${AI[k].replace(/<svg[^>]*>|<\/svg>/g, '')}</g></g></a>`; }).join('')}
    <circle class="hub" r="34"/><text y="-1">${s.done}/${s.total}</text><text class="sub" y="15">done</text></svg>`;
}

/* ---------- cards ---------- */
const card = (state, x, date, status, inner) => { const k = a.keyOf(x), p = a.progress(state, k, date);
  return `<section class="area c${x.color} k-${k}" id="a-${k}" tabindex="-1" aria-label="${esc(x.name)}"><header data-p="${pct(p)}" data-pk="c-${k}"><h2>${AI[k]}${esc(x.name)}</h2><span>${status}</span><button data-act="area" data-key="${k}" aria-label="Change ${esc(x.name)}">${I.settings}</button></header><div class="in">${inner}</div></section>`; };

const body = {
  gym(state, x, date, ctx) {
    const w = a.workout(state, date), sets = w.exercises.reduce((n, e) => n + e.sets, 0), done = w.exercises.reduce((n, e) => n + e.done, 0);
    if (!w.exercises.length) {
      const plans = [1, 2, 3, 4, 5, 6, 0].map(d => [d, a.plan(state, d)]).filter(([, p]) => p.exercises.length);
      return ['Rest day', `<p class="lead">Nothing planned. Recover well.</p><div class="chips">${plans.map(([d, p]) => `<button data-act="train" data-dow="${d}">Do ${esc(p.name || 'workout')} today</button>`).join('')}<button data-act="workout" data-target="gym:${date}">Build a workout</button>${w.logged ? '<button data-act="cleargym">Back to plan</button>' : ''}</div>`];
    }
    return [done === sets ? 'Workout done' : `${done} of ${sets} sets`, `<div class="line"><p class="lead">${esc(w.name || 'Workout')}</p><button class="text" data-act="workout" data-target="gym:${date}">Edit</button></div>
      <ul class="lifts">${w.exercises.map((e, i) => { const last = a.lifts(state, e.name, date)[0];
        return `<li><div><b>${esc(e.name)}</b><small>${last ? `Last time ${kgText(last, x.unit)}` : 'First time'}</small></div>
        <div class="kg"><button data-act="kg" data-i="${i}" data-n="-1" aria-label="Less weight for ${esc(e.name)}">${I.minus}</button><span>${kgText(e, x.unit)}</span><button data-act="kg" data-i="${i}" data-n="1" aria-label="More weight for ${esc(e.name)}">${I.plus}</button></div>
        <div class="sets">${Array.from({ length: e.sets }, (_, n) => `<button data-act="set" data-i="${i}" data-n="${n + 1}" data-k="set${i}-${n}" aria-pressed="${n < e.done}" aria-label="${esc(e.name)}, set ${n + 1}, ${e.reps} reps">${e.reps}</button>`).join('')}</div></li>`; }).join('')}</ul>
      ${done ? '' : '<button class="text" data-act="restday">Rest today instead</button>'}`];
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
    return [`${meals} of 3 meals, ${w} of ${n} water`, `${Object.entries(a.MEALS).map(([m, l]) => `<label class="meal"><span>${l}</span><input id="meal-${m}" data-meal="${m}" data-live list="mealsseen" maxlength="300" autocomplete="off" placeholder="${m === 'snacks' ? 'Anything in between' : 'What did you have?'}" value="${esc(a.meal(state, date, m))}"></label>`).join('')}<datalist id="mealsseen">${seen.map(t => `<option value="${esc(t)}">`).join('')}</datalist>
      <p class="sublabel">Water</p><div class="glasses">${Array.from({ length: n }, (_, i) => `<button data-act="water" data-n="${i + 1}" data-k="g${i}" aria-pressed="${i < w}" aria-label="Water, glass ${i + 1}"><svg viewBox="0 0 24 28" aria-hidden="true"><path class="wet" d="M5.3 9h13.4L17.5 25h-11z"/><path d="M4 2h16l-2.5 23.5h-11z"/></svg></button>`).join('')}</div>`];
  },
  work(state, x, date, ctx) {
    const m = a.focusMins(state, date), ts = a.tasksIn(state, 'work', date), done = ts.filter(t => c.isDone(state, t, date)).length;
    const status = ts.length ? `${done} of ${ts.length} done` : m ? `${hours(m)} focused` : a.progress(state, 'work', date) === null ? 'Day off' : 'Nothing yet';
    return [status, `${ts.length ? ctx.taskList(ts, date) : ''}${addForm('work', 'Add a work task')}
      ${date === ctx.now ? `<div class="focus ${ctx.timer ? 'running' : ''}"><div><b id="clock">${ctx.timer ? ctx.clock() : 'Focus'}</b><small>${m ? `${hours(m)} today` : 'No sessions yet today'}${x.goal ? `, goal ${hours(x.goal)}` : ''}</small></div>${ctx.timer ? '<button class="btn" data-act="stopfocus">Stop</button>' : `<div class="chips">${[15, 25, 50].map(n => `<button data-act="startfocus" data-n="${n}">${n} min</button>`).join('')}</div>`}</div>` : m ? `<p class="sublabel">${hours(m)} of focus time</p>` : ''}`];
  },
  personal(state, x, date, ctx) {
    const ts = a.tasksIn(state, 'personal', date), done = ts.filter(t => c.isDone(state, t, date)).length;
    return [ts.length ? `${done} of ${ts.length} done` : 'Nothing planned', `${ts.length ? ctx.taskList(ts, date) : ''}${addForm('personal', 'Add errands, bills, calls')}`];
  },
  enjoy(state, x, date, ctx) {
    const f = a.fun(state, date), has = f && f.text;
    if (has && f.done) return ['Enjoyed', `<p class="pick">${esc(f.text)}</p><p class="sublabel">How was it?</p><div class="chips">${Object.entries(a.MOODS).map(([k, l]) => `<button data-act="mood" data-n="${k}" aria-pressed="${f.mood === k}">${l}</button>`).join('')}<button class="quiet" data-act="fundone">Not done yet</button></div>`];
    return [has ? 'Looking forward to it' : 'Pick one thing', `<label class="vh" for="fun-in">One thing to enjoy</label><input id="fun-in" class="pick" data-live maxlength="300" autocomplete="off" placeholder="One thing just for you" value="${esc(f?.text)}">
      <div class="chips"><button data-act="surprise">${has ? 'Something else' : 'Surprise me'}</button>${has ? '<button class="solid" data-act="fundone">I did it</button>' : ''}</div>`];
  },
};
const addForm = (k, label) => `<form class="add" data-add="${k}"><input id="add-${k}" name="title" placeholder="${label}" aria-label="${label}" autocomplete="off" maxlength="500"><button aria-label="Add">${I.plus}</button></form>`;

export function cards(state, date, ctx) {
  const cols = [[], []];
  a.areas(state).forEach((x, i) => { const [status, inner] = body[a.keyOf(x)](state, x, date, ctx); cols[i % 2].push(card(state, x, date, status, inner).replace('class="area', `class="area o${i}`)); });
  return `<div class="areas"><div>${cols[0].join('')}</div><div>${cols[1].join('')}</div></div>`;
}

/* ---------- Progress ---------- */
export function progressPage(state, date, now, first) {
  const days = c.weekDays(date, first), past = days.filter(d => d <= now), list = a.areas(state), on = k => list.some(x => a.keyOf(x) === k);
  const unit = a.area(state, 'gym')?.unit || 'kg', walked = past.map(d => a.value(state, 'steps', d)).filter(Boolean);
  const facts = [
    on('gym') && [past.filter(d => a.progress(state, 'gym', d) > 0).length, 'workouts'], on('steps') && [walked.length ? thousands(walked.reduce((p, q) => p + q, 0) / walked.length) : '0', 'average steps'],
    on('work') && [hours(past.reduce((n, d) => n + a.focusMins(state, d), 0)), 'of focus'], on('enjoy') && [past.filter(d => a.fun(state, d)?.done).length, 'good moments'],
  ].filter(Boolean);
  const names = [...new Map(c.all(state, 'gym').flatMap(g => g.exercises.filter(e => e.done && e.kg).map(e => [e.name.trim().toLowerCase(), e.name]))).values()];
  const lifts = names.map(n => ({ n, h: a.lifts(state, n) })).filter(l => l.h.length).sort((p, q) => q.h[0].date.localeCompare(p.h[0].date)).slice(0, 12);
  const good = c.all(state, 'fun').filter(f => f.done && f.text).sort((p, q) => q.id.localeCompare(p.id)).slice(0, 8);
  return `<div class="facts">${facts.map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('')}</div>
    <div class="grid"><div class="gridhead"><span></span>${days.map(d => `<a href="#day/${d}" class="${d === now ? 'today' : ''}" aria-label="${fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })}">${fmt(d, { weekday: 'narrow' })}<b>${+d.slice(8)}</b></a>`).join('')}</div>
    ${list.map(x => { const k = a.keyOf(x), s = a.areaStreak(state, k, now); return `<div class="gridrow c${x.color}"><div><b>${AI[k]}${esc(x.name)}</b><small>${s ? `${s} in a row` : 'No streak'}</small></div>${days.map(d => { const p = d > now ? null : a.progress(state, k, d), t = `${x.name}, ${fmt(d, { weekday: 'long' })}: ${d > now ? 'still to come' : p === null ? 'nothing due' : Math.round(p * 100) + '%'}`; return `<a href="#day/${d}" class="${p === null ? 'none' : p >= 1 ? 'full' : ''}" title="${esc(t)}" aria-label="${esc(t)}"><i data-p="${pct(p)}" data-pk="g${k}${d}"></i>${p >= 1 ? I.check : ''}</a>`; }).join('')}</div>`; }).join('')}</div>
    <div class="two"><section><div class="head"><h2>Lifting</h2></div>${lifts.length ? `<ul class="rows">${lifts.map(({ n, h }) => { const best = Math.max(...h.map(e => e.kg)), start = h.at(-1).kg, diff = +(h[0].kg - start).toFixed(2); return `<li><span><b>${esc(n)}</b><small>Best ${kgText({ kg: best }, unit)}, ${plural(h.length, 'session')}</small></span><span><b>${kgText(h[0], unit)}</b><small>${h.length < 2 || !diff ? 'Same as the start' : `${diff > 0 ? 'Up' : 'Down'} ${Math.abs(diff)} ${unit} since the start`}</small></span></li>`; }).join('')}</ul>` : '<p class="empty">Add weights to your workouts and tick off sets. Your lifts will show up here.</p>'}</section>
    <section><div class="head"><h2>Good moments</h2></div>${good.length ? `<ul class="rows">${good.map(f => `<li><span><b>${esc(f.text)}</b><small>${fmt(f.id.slice(4), { weekday: 'long', day: 'numeric', month: 'long' })}</small></span>${a.MOODS[f.mood] ? `<span><small>${a.MOODS[f.mood]}</small></span>` : ''}</li>`).join('')}</ul>` : '<p class="empty">Things you enjoyed will collect here.</p>'}</section></div>`;
}
