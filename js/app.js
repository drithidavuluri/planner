import * as c from './core.js';
import * as a from './areas.js';
import { createSync } from './sync.js';
import * as g from './game.js';
import { town } from './town.js';
import { ride } from './fun.js';
import * as pics from './photos.js';
import { esc, I, fmt, time, plural } from './ui.js';
import { tiles, sheet, vibes, progressPage, dayLines, hours, kgText, kcalLine, eatenLine, cabinAt } from './cards.js';

const $ = (q, el = document) => el.querySelector(q);
const main = $('#main'), dialog = $('#dialog');
/* ---------- storage ---------- */
const DATA = 'planner.data', PREFS = 'planner.prefs', SYNC = 'planner.sync';
let state = c.initialState(), readOnly = false;
try { const saved = localStorage.getItem(DATA); if (saved) state = c.upgrade(c.merge(state, c.deserialise(saved))); }
catch (e) { // keep the unreadable copy rather than writing over it
  try { localStorage.setItem(DATA + '.damaged', localStorage.getItem(DATA)); } catch { readOnly = true; }
}
const read = (k, d) => { try { return { ...d, ...JSON.parse(localStorage.getItem(k)) }; } catch { return d; } };
let prefs = read(PREFS, { theme: '', first: 1 });
const savePrefs = p => { prefs = { ...prefs, ...p }; try { localStorage.setItem(PREFS, JSON.stringify(prefs)); } catch {} applyTheme(); render(); };
let syncCfg = read(SYNC, { repo: '', token: '' });

function persist() {
  if (readOnly) return toast('This browser could not save. Export a backup from Settings.');
  try { localStorage.setItem(DATA, c.serialise(state)); }
  catch { toast('This device is out of storage, so changes are not being saved. Export a backup from Settings.'); }
}
let syncTimer;
const syncSoon = () => { clearTimeout(syncTimer); syncTimer = setTimeout(() => sync.run(), 2500); };

// Every change goes through here. Returns a function that undoes it.
function put(...records) {
  const before = records.map(r => state[r.id] || { id: r.id, deleted: true });
  const next = { ...state };
  for (const r of records) next[r.id] = c.clean({ ...r, updatedAt: Math.max(Date.now(), (state[r.id]?.updatedAt || 0) + 1) });
  const lvl = g.standing(state, now).level.n;
  state = next; persist(); syncSoon();
  const up = g.standing(state, now).level.n; if (up > lvl) setTimeout(() => { toast(`Level ${up}! ${g.UNLOCKS[up] ? `New in town: ${g.UNLOCKS[up][0].toLowerCase()}${g.UNLOCKS[up].slice(1)}.` : 'The town is proud of you.'}`); sparkle(innerWidth / 2, innerHeight * .3, 30); }, 900);
  if (quiet) { stale = true; settleSoon(); } else render();
  return () => put(...before);
}
let quiet = false; // set while saving a field you may still be typing in
const quietly = fn => { quiet = true; try { return fn(); } finally { quiet = false; } };
const remove = r => put({ id: r.id, deleted: true });
const newId = () => [...crypto.getRandomValues(new Uint8Array(9))].map(b => b.toString(36).padStart(2, '0')).join('');

let syncState = { kind: 'off', text: 'Not syncing' }, lastSync = 0;
const sync = createSync({
  getState: () => state, photos: { ...pics, arrived: () => fillPhotos() },
  mergeIn(other) {
    const merged = c.upgrade(c.merge(state, other));
    if (c.serialise(merged) === c.serialise(state)) return;
    state = merged; persist(); renderWhenIdle();
  },
  onStatus(kind, text) {
    syncState = { kind, text }; if (kind === 'ok') lastSync = Date.now();
    renderNav(); const el = $('#syncline'); if (el) el.textContent = syncLine(); const s = $('#saving'); if (s) s.innerHTML = saving();
  },
});
// Says so on the Day page whenever what you log is not reaching your private repo.
const saving = () => !syncCfg.token ? '<p class="notice">Saved only on this device. <a href="#settings">Connect your private repo</a></p>' : syncState.kind === 'error' ? `<p class="notice">Not saving to your private repo. ${esc(syncState.text)} <a href="#settings">Open Settings</a></p>` : '';
const myRepo = /^([\w-]+)\.github\.io$/.exec(location.hostname)?.[1];
const syncLine = () => syncState.kind === 'ok' ? `Synced at ${new Date(lastSync).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}` : syncState.text;

/* ---------- where we are ---------- */
const VIEWS = { day: 'Day', week: 'Week', month: 'Month', tasks: 'Tasks', progress: 'Progress', settings: 'Settings' };
let openedFrom = 'tile'; // where to put the keyboard back when a sheet closes
let open = ''; // the area whose sheet is open
let now = c.today(), view = 'day', date = now, filter = '', query = '', showDone = false;
function route() {
  let [v, d, k] = location.hash.slice(1).split('/');
  if (v === 'habits') v = 'progress'; // its old name
  const was = [view, date, open];
  view = Object.hasOwn(VIEWS, v) ? v : 'day'; date = c.isDate(d) ? d : now;
  open = view === 'day' && a.KEYS.includes(k) && a.area(state, k)?.on ? k : '';
  const moved = was[0] !== view || was[1] !== date;
  render();
  if (open && open !== was[2]) { $('.sheet').classList.add('enter'); $('.shade').classList.add('enter'); $('.sheet').focus({ preventScroll: true }); }
  else if (was[2] && !moved) $(`[data-k="${openedFrom}-${was[2]}"]`)?.focus({ preventScroll: true });
  if (moved) { scrollTo(0, 0); main.classList.add('fresh'); setTimeout(() => main.classList.remove('fresh'), 900); }
}
const link = (v, d = date) => `#${v}/${d}`;
const go = (v, d) => { location.hash = link(v, d); };

/* ---------- pieces ---------- */
const listOf = t => { const l = state[t.list]; return l && l.type === 'list' && !l.deleted ? l : null; };
const checkbox = (r, d, done, label) => `<button class="check" data-act="toggle" data-id="${esc(r.id)}" data-date="${d}" data-k="t${esc(r.id)}${d}" aria-pressed="${done}" aria-label="${esc(label)}">${I.check}</button>`;
function taskRow(t, d, { showDate = false, drag = false } = {}) {
  const done = c.isDone(state, t, d), l = listOf(t);
  const meta = [showDate && t.date && fmt(t.date, { weekday: 'short', day: 'numeric', month: 'short' }), t.time && time(t.time), t.repeat && c.REPEATS[t.repeat]].filter(Boolean);
  return `<li class="task ${done ? 'done' : ''}" ${drag && !t.repeat ? `draggable="true" data-drag="${esc(t.id)}"` : ''}>
    ${checkbox(t, d, done, `${done ? 'Reopen' : 'Complete'} ${t.title}`)}
    <button class="body" data-act="edit" data-id="${esc(t.id)}" data-date="${d}" data-k="e${esc(t.id)}${d}">
      <span class="title">${t.important ? '<b class="bang" title="Important">!</b> ' : ''}${esc(t.title)}</span>
      ${meta.length || l ? `<span class="meta">${meta.map(m => `<span>${esc(m)}</span>`).join('')}${l ? `<span class="tag c${listColor(l)}">${esc(l.name)}</span>` : ''}</span>` : ''}
      ${t.notes ? `<span class="notes">${esc(t.notes)}</span>` : ''}
    </button></li>`;
}
const taskList = (ts, d, o) => `<ul class="tasks">${ts.map(t => taskRow(t, d || t.date || now, o)).join('')}</ul>`;
const stepper = (unit, label) => `<div class="stepper"><button data-act="step" data-n="-1" aria-label="Previous ${unit}">${I.prev}</button>
  <button data-act="today">${label}</button><button data-act="step" data-n="1" aria-label="Next ${unit}">${I.next}</button></div>`;
const habitsOn = d => a.area(state, 'habits')?.on ? [] : a.habitsOn(state, d); // listed on the Day page only when the Habits area is off

let deck = 'any', wheel = [], funMax = 6; // the ideas now on the ferris wheel
const ctx = () => ({ now, timer, clock, taskList, draft, allNotes, funMax, photo: pics.url, deck, first: prefs.first, ride: wheel.length ? wheel : (wheel = ride(deck, state.ideas?.items || [])) });

/* ---------- views ---------- */
const views = {
  day() {
    const habits = habitsOn(date), late = date === now ? c.overdue(state, now) : [], sc = a.score(state, date);
    const away = Math.round((c.toDate(date) - c.toDate(now)) / 864e5);
    const when = away === 0 ? 'Today' : away === 1 ? 'Tomorrow' : away === -1 ? 'Yesterday' : away > 0 ? `In ${away} days` : `${-away} days ago`;
    const loose = a.area(state, 'work')?.on ? [] : c.tasksOn(state, date);
    const says = !sc.total ? '' : sc.done === sc.total ? 'The whole town is lit up.' : sc.done ? `${sc.done} of ${sc.total} places lit up.` : 'Tap a place to begin.';
    const me = state.me?.name || '', st = g.standing(state, now), h = new Date().getHours(), hi = h < 5 ? 'Still up' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
    const sky = h < 9 ? 'dawn' : h < 17 ? 'day' : 'dusk', long = fmt(date, { weekday: 'long', day: 'numeric', month: 'long' });
    return `<header class="world sky-${sky}"><div class="band"><div class="bandtop"><p>${date === now ? long : when}</p>${stepper('day', 'Today')}</div>
      <div class="hero"><div><h1>${date === now ? `${hi}${me ? `, ${esc(me)}` : ''}` : fmt(date, { weekday: 'long' })}</h1><p>${date === now ? '' : `${fmt(date, { day: 'numeric', month: 'long' })}. `}${says} ${date === now ? `<button class="text" data-act="myname">${me ? 'Change name' : 'Add your name'}</button>` : ''}</p></div>
      <button class="stand" data-act="town" data-k="stand" aria-label="Level ${st.level.n}, ${st.points} points, ${plural(st.streak, 'day')} in a row. See what comes next."><span><b>${st.streak}</b> day streak</span><span><b>${st.points.toLocaleString()}</b> points</span><span class="lv">Level <b>${st.level.n}</b><i><em data-p="${(st.level.into / st.level.need).toFixed(4)}" data-pk="lv${st.level.n}"></em></i></span></button></div></div>
      <button class="orb" data-act="orb" aria-label="Switch between light and dark"><svg viewBox="0 0 60 60" aria-hidden="true"><circle class="sun" cx="30" cy="30" r="27"/><path class="moon" d="M38 7a24 24 0 1 0 15 33A20 20 0 0 1 38 7z"/></svg></button>
      ${town(state, date, { narrow: narrow.matches, lvl: st.level.n, finished: sc.total > 1 && sc.done === sc.total })}</header>
    <div class="page"><div id="saving">${saving()}</div>
      <div class="strip">${c.weekDays(date, prefs.first).map(d => { const v = d > now ? 0 : a.score(state, d).value; return `<a href="${link('day', d)}" ${d === date ? 'aria-current="date"' : ''} aria-label="${fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })}, ${Math.round(v * 100)}% complete"><span>${fmt(d, { weekday: 'narrow' })}</span><b>${+d.slice(8)}</b><i>${d > now ? '' : a.areas(state).filter(x => a.progress(state, a.keyOf(x), d) >= 1).map(x => `<em class="c${x.color}"></em>`).join('')}</i></a>`; }).join('')}</div>
      ${tiles(state, date, ctx())}
      ${late.length ? `<section class="late"><div class="head"><h2>Left over from before</h2><button class="text" data-act="carry">Move all to today</button></div>${taskList(late, '', { showDate: true })}</section>` : ''}
      <div class="two"><section><div class="head"><h2>${date <= now ? 'How does it feel?' : 'Set the mood'}</h2></div>${vibes(state, date)}</section>
      <section>${loose.length ? `<div class="head"><h2>Tasks</h2></div>${taskList(loose, date)}` : ''}${a.area(state, 'habits')?.on ? '' : `<div class="head"><h2>Small habits</h2><button class="text" data-act="habit">New habit</button></div>`}
      ${habits.length ? `<ul class="tasks">${habits.map(h => { const on = c.isDone(state, h, date), n = c.streak(state, h, now); return `<li class="task habit ${on ? 'done' : ''}">${checkbox(h, date, on, `${on ? 'Undo' : 'Do'} ${h.name}`)}<span class="body"><span class="title">${esc(h.name)}</span></span>${n > 1 ? `<span class="streak">${n} in a row</span>` : ''}</li>`; }).join('')}</ul>` : ''}</section></div>
    </div>${open ? sheet(state, date, open, ctx()) : ''}`;
  },
  week() {
    const days = c.weekDays(date, prefs.first);
    return `<header class="top"><h1>${fmt(days[0], { day: 'numeric', month: 'short' })} to ${fmt(days[6], { day: 'numeric', month: 'short' })}</h1>${stepper('week', 'This week')}</header>
      <div class="week">${days.map(d => { const ts = c.tasksOn(state, d), saved = dayLines(state, d); return `<section data-drop="${d}" class="${d === now ? 'now' : ''}">
        <a class="dayhead w${c.dow(d)}" href="${link('day', d)}"><span>${fmt(d, { weekday: 'short' })}</span><b>${+d.slice(8)}</b></a>
        <div>${saved ? `<div class="savedlist">${saved}</div>` : ''}${taskList(ts, d, { drag: true })}</div>
        <button class="addhere" data-act="new" data-date="${d}" aria-label="Add a task on ${fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })}">${I.plus}</button></section>`; }).join('')}</div>`;
  },
  month() {
    const days = c.monthGrid(date, prefs.first);
    return `<header class="top"><h1>${fmt(date, { month: 'long', year: 'numeric' })}</h1>${stepper('month', 'This month')}</header>
      <div class="month">${days.slice(0, 7).map(d => `<div class="wd w${c.dow(d)}">${fmt(d, { weekday: 'short' })}</div>`).join('')}
      ${days.map(d => { const ts = c.tasksOn(state, d), open = ts.filter(t => !c.isDone(state, t, d)).length; return `<div data-drop="${d}" class="cell w${c.dow(d)} ${d.slice(0, 7) !== date.slice(0, 7) ? 'out' : ''} ${d === now ? 'now' : ''}">
        <a href="${link('day', d)}" aria-label="${fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })}, ${plural(open, 'open task')}"><b>${+d.slice(8)}</b>${open ? `<i>${open}</i>` : ''}</a>
        ${ts.slice(0, 3).map(t => `<button class="chip ${c.isDone(state, t, d) ? 'done' : ''}" data-act="edit" data-id="${esc(t.id)}" data-date="${d}" ${t.repeat ? '' : `draggable="true" data-drag="${esc(t.id)}"`}>${esc(t.title)}</button>`).join('')}
        ${ts.length > 3 ? `<a class="more" href="${link('day', d)}">${ts.length - 3} more</a>` : ''}</div>`; }).join('')}</div>`;
  },
  tasks() {
    const lists = c.all(state, 'list').sort((a, b) => a.name.localeCompare(b.name));
    if (filter && !lists.some(l => l.id === filter)) filter = '';
    return `<header class="top"><h1>Tasks</h1></header>
      <input id="search" type="search" placeholder="Search titles and notes" aria-label="Search tasks" value="${esc(query)}">
      <div class="filters"><button data-act="filter" data-id="" aria-pressed="${!filter}">All</button>${lists.map(l => `<button class="c${listColor(l)}" data-act="filter" data-id="${esc(l.id)}" aria-pressed="${filter === l.id}">${esc(l.name)}</button>`).join('')}</div>
      <div id="results">${results()}</div>`;
  },
  progress() {
    const hs = c.all(state, 'habit').sort((a, b) => a.created - b.created), days = c.weekDays(date, prefs.first);
    return `<header class="top"><h1>Progress</h1>${stepper('week', 'This week')}</header>${progressPage(state, date, now, prefs.first)}
      <div class="head"><h2>Habits</h2></div>${hs.length ? `<ul class="habits">${hs.map(h => { const n = c.streak(state, h, now);
        let due = 0, hit = 0; for (let i = 0; i < 30; i++) { const d = c.addDays(now, -i); if (c.habitDue(h, d)) { due++; hit += c.isDone(state, h, d); } }
        return `<li><div><button class="hname" data-act="habit" data-id="${esc(h.id)}">${esc(h.name)}</button><p>${n ? `${n} in a row` : 'No streak yet'}${due ? `, ${hit} of ${due} in the last 30 days` : ''}</p></div>
        <div class="dots">${days.map(d => `<div><span>${fmt(d, { weekday: 'narrow' })}</span>${c.habitDue(h, d) && d <= now ? checkbox(h, d, c.isDone(state, h, d), `${h.name}, ${fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })}`) : '<i class="off"></i>'}</div>`).join('')}</div></li>`; }).join('')}</ul>` : '<p class="empty">No habits yet. Start with one small thing.</p>'}
      <button class="btn" data-act="habit">New habit</button>`;
  },
  settings() {
    const lists = c.all(state, 'list').sort((a, b) => a.name.localeCompare(b.name));
    const opt = (v, l, cur) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${l}</option>`;
    return `<header class="top"><h1>Settings</h1></header><div class="settings">
      <section><h2>Sync between devices</h2>
        ${syncCfg.token ? `<p>Connected to <b>${esc(syncCfg.repo)}</b>. <span id="syncline">${esc(syncLine())}</span></p><p class="row"><button class="btn" data-act="sync">Sync now</button><button class="text" data-act="disconnect">Disconnect this device</button></p>`
        : `<p>Your plans are only on this device. Connect a private GitHub repo to share them with your other devices.</p>
        <form id="connect"><label>Private repo<input name="repo" value="${myRepo ? `${myRepo}/planner-data` : ''}" placeholder="your-username/planner-data" autocapitalize="none" autocorrect="off" spellcheck="false" required></label>
        <label>Access token<input name="token" type="password" autocomplete="off" required></label><p class="hint">Use a fine-grained token limited to that one repo, with Contents set to Read and write. It is kept in this browser and sent only to GitHub. <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Create a token on GitHub</a></p>
        <p class="error" role="alert"></p><button class="btn">Connect</button></form>`}</section>
      <section><h2>Your areas</h2><p>Turn areas on or off, put them in your order, and set goals.</p><ul class="lists">${a.areas(state, true).map((x, i, l) => { const k = a.keyOf(x); return `<li class="c${x.color}"><label class="tick"><input type="checkbox" data-area="${k}" ${x.on ? 'checked' : ''}>${esc(x.name)}</label><span class="gap"></span><button class="ib up" data-act="move" data-key="${k}" data-n="-1" ${i ? '' : 'disabled'} aria-label="Move ${esc(x.name)} up">${I.next}</button><button class="ib down" data-act="move" data-key="${k}" data-n="1" ${i < l.length - 1 ? '' : 'disabled'} aria-label="Move ${esc(x.name)} down">${I.next}</button><button class="text" data-act="area" data-key="${k}">Change</button></li>`; }).join('')}</ul></section>
      <section><h2>Lists</h2><ul class="lists">${lists.map(l => `<li><input data-list="${esc(l.id)}" value="${esc(l.name)}" aria-label="List name" maxlength="100"><button class="text" data-act="dellist" data-id="${esc(l.id)}">Delete</button></li>`).join('')}</ul>
        <form id="addlist" class="row"><input name="name" placeholder="New list" aria-label="New list name" maxlength="100" required><button class="btn">Add list</button></form></section>
      <section><h2>Appearance</h2><label>Theme<select data-pref="theme">${opt('', 'Match this device', prefs.theme)}${opt('light', 'Light', prefs.theme)}${opt('dark', 'Dark', prefs.theme)}</select></label>
        <label>Week starts on<select data-pref="first">${opt(1, 'Monday', prefs.first)}${opt(0, 'Sunday', prefs.first)}${opt(6, 'Saturday', prefs.first)}</select></label></section>
      <section><h2>Backup</h2><p>A backup file holds everything, photos included, except your access token. Importing adds to what is here and keeps the newest version of each item.</p><p class="row"><button class="btn" data-act="export">Export backup</button><label class="btn file">Import backup<input id="import" type="file" accept=".json,application/json"></label></p></section>
    </div>`;
  },
};
function results() {
  const q = query.trim().toLowerCase();
  const ts = c.all(state, 'task').filter(t => (!filter || t.list === filter) && (!q || (t.title + ' ' + t.notes).toLowerCase().includes(q)));
  const by = (a, b) => (a.date || '').localeCompare(b.date || '') || (a.time || '99').localeCompare(b.time || '99') || b.important - a.important || a.created - b.created;
  const open = ts.filter(t => !t.done || t.repeat).sort(by), done = ts.filter(t => t.done && !t.repeat).sort((a, b) => b.updatedAt - a.updatedAt);
  const group = (name, x, o) => x.length ? `<div class="head"><h2>${name}</h2></div>${taskList(x, '', o)}` : '';
  const one = open.filter(t => !t.repeat);
  return (group('Left over', one.filter(t => t.date && t.date < now), { showDate: true }) + group('Today', one.filter(t => t.date === now)) + group('Coming up', one.filter(t => t.date > now), { showDate: true })
    + group('No date', one.filter(t => !t.date))
    + (open.some(t => t.repeat) ? `<div class="head"><h2>Repeating</h2></div><ul class="tasks">${open.filter(t => t.repeat).map(t => `<li class="task"><span class="loop">${I.repeat}</span><button class="body" data-act="edit" data-id="${esc(t.id)}"><span class="title">${esc(t.title)}</span><span class="meta"><span>${c.REPEATS[t.repeat]}</span>${t.time ? `<span>${esc(time(t.time))}</span>` : ''}</span></button></li>`).join('')}</ul>` : '')
    || `<p class="empty">${q ? 'No open tasks match that search.' : 'No open tasks here.'}</p>`)
    + (done.length ? `<button class="text" data-act="showdone" aria-expanded="${showDone}">${showDone ? 'Hide' : 'Show'} ${plural(done.length, 'finished task')}</button>${showDone ? taskList(done.slice(0, 200), '', { showDate: true }) : ''}` : '');
}

/* ---------- drawing ---------- */
function fillPhotos() { for (const el of document.querySelectorAll('img[data-photo]:not([src])')) pics.load(el.dataset.photo).then(u => { if (u) el.src = u; }, () => {}); }
// The picker lives outside the page, because the page may redraw while the camera is open.
const picker = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*', multiple: true, className: 'vh', tabIndex: -1 });
picker.setAttribute('aria-hidden', 'true'); document.body.append(picker);
let shotDate = '', busy = false;
async function keepPhoto(buf, text, day) {
  const id = 'photo:' + newId(); await pics.save(id, buf);
  return { id, type: 'photo', date: day, text, created: Date.now() };
}
function addPhotos(recs, day) {
  const was = day === date ? a.progress(state, 'enjoy', date) : null, had = g.standing(state, now).points, back = quietly(() => put(...recs)); render();
  toast(recs.length > 1 ? `${recs.length} photos added` : 'Photo added', back); point = [innerWidth / 2, innerHeight * .4]; celebrate('enjoy', was);
  const won = g.standing(state, now).points - had; if (won > 0) plus(won, ...point);
}
const noRoom = 'This browser could not keep the photo. It may be out of space, or in private mode.';
picker.addEventListener('change', async () => {
  const files = [...picker.files].slice(0, 12), day = shotDate; picker.value = ''; if (!files.length || busy) return;
  busy = true; toast(files.length > 1 ? 'Getting your photos ready' : 'Getting your photo ready');
  try {
    if (files.length === 1) {
      const buf = await pics.shrink(files[0]), src = URL.createObjectURL(new Blob([buf], { type: 'image/jpeg' })); $('#toast').innerHTML = '';
      editing = { kind: 'photo', isNew: true, buf, day, src }; showPhoto(src, '');
    } else {
      const recs = []; let bad = 0;
      for (const f of files) { let buf; try { buf = await pics.shrink(f); } catch { bad++; continue; } try { recs.push(await keepPhoto(buf, '', day)); } catch { throw new Error(noRoom); } }
      if (recs.length) addPhotos(recs, day); if (bad) toast(`${plural(bad, 'picture')} could not be opened. Try JPEG or PNG.`);
    }
  } catch (e) { toast(e.message); } finally { busy = false; }
});
function showPhoto(src, text, old) {
  show(`<form method="dialog" id="editor" class="photoform"><h2 tabindex="-1" autofocus>${old ? fmt(old.date, { weekday: 'long', day: 'numeric', month: 'long' }) : 'New photo'}</h2><img class="shot" ${old ? `data-photo="${esc(old.id)}"` : ''} ${src ? `src="${esc(src)}"` : ''} alt="${esc(text || 'Your photo')}">
    <label>What was it?<input name="text" value="${esc(text)}" maxlength="300" autocomplete="off" placeholder="Tried pottery for the first time"></label><p class="error" role="alert"></p>
    <div class="row"><button class="btn">Save</button><button type="button" class="text" data-act="close">${old ? 'Close' : 'Cancel'}</button>${old ? `<span class="gap"></span><button type="button" class="text" data-act="savephoto">Download</button><button type="button" class="text danger" data-act="delphoto">Delete</button>` : ''}</div></form>`);
  fillPhotos();
}
dialog.addEventListener('close', () => { if (editing?.src) { URL.revokeObjectURL(editing.src); editing.src = ''; } });
function renderNav() {
  const label = { off: 'Not syncing', busy: 'Syncing', ok: 'Synced', offline: 'Offline', error: 'Sync problem' }[syncState.kind];
  $('#nav').innerHTML = `<strong class="brand">Planner</strong>` + Object.entries(VIEWS).map(([k, l]) => `<a href="${link(k)}" ${k === view ? 'aria-current="page"' : ''}>${I[k]}<span>${l}</span>${k === 'settings' ? `<i class="dot ${syncState.kind}" title="${label}"></i>` : ''}</a>`).join('') + `<p class="syncstate"><i class="dot ${syncState.kind}"></i>${label}</p>`;
}
let stale = false;
// Fills grow from where they were. Widths are set from script because the page allows no inline styles.
const shown = new Map();
function paint() {
  const els = [...main.querySelectorAll('[data-p]')];
  const set = (el, p) => el.style.setProperty('--p', el.dataset.from && p > 0 ? +el.dataset.from + (1 - el.dataset.from) * p : p);
  for (const el of els) set(el, shown.get(el.dataset.pk) ?? 0);
  main.getBoundingClientRect(); // makes the browser take the starting values, so the change animates
  for (const el of els) { set(el, +el.dataset.p); if (el.dataset.pk) shown.set(el.dataset.pk, +el.dataset.p); }
}
/* ---------- walking about the town ---------- */
const narrow = matchMedia('(max-width:760px)');
narrow.addEventListener('change', () => { walk.at = null; renderWhenIdle(); });
const walk = { spot: '', at: null, raf: 0, seen: {} }; // at: how far along the road you are, 0 to 1
function stand(f, stepping, back) {
  const me = $('#me'), r = $('#road'); if (!me || !r) return;
  const p = r.getPointAtLength(f * r.getTotalLength()), s = narrow.matches ? .66 : 1.1;
  me.setAttribute('transform', `translate(${p.x.toFixed(1)} ${(p.y + 3).toFixed(1)}) scale(${back ? -s : s} ${s})`); me.classList.toggle('walking', stepping);
}
function walkTown() {
  cancelAnimationFrame(walk.raf); const r = $('#road'); if (!r) return;
  // redrawing must not restart what is already moving: clouds, wheel, duck and fireworks carry on from where they were
  walk.fire = $('.fire') ? walk.fire ?? document.timeline.currentTime : null;
  for (const m of $('.town').getAnimations({ subtree: true })) { const n = m.effect.getTiming().iterations; if (n === Infinity) m.startTime = 0; else if (n === 4) m.startTime = walk.fire; }
  // whichever area just moved forward is where you go
  const ps = Object.fromEntries(a.areas(state).map(x => [a.keyOf(x), a.progress(state, a.keyOf(x), date) || 0])), was = walk.seen;
  if (was.date === date) for (const k in ps) if (ps[k] > (was.ps[k] ?? 0)) walk.spot = k;
  if (open) walk.spot = open;
  walk.seen = { date, ps };
  if (!(walk.spot in ps)) walk.spot = Object.keys(ps)[0];
  const place = $(`[data-place="${walk.spot}"]`), len = r.getTotalLength(); let to = .1;
  if (place) { // the point of the road straight in front of the door
    const m = place.transform.baseVal[0].matrix, x = m.e + $('.lab rect', place).width.baseVal.value / 2 * (narrow.matches ? .8 : 1) + (narrow.matches ? 12 : 18), y = m.f + (narrow.matches ? 39 : 48); let best = 1e9;
    for (let i = 0; i <= 240; i++) { const p = r.getPointAtLength(len * i / 240), d = Math.hypot(p.x - x, p.y - y); if (d < best) { best = d; to = i / 240; } }
  }
  const from = walk.at ?? to, back = to < from; walk.at = from; stand(from, false, back);
  if (Math.abs(to - from) < .004 || calm()) { walk.at = to; stand(to, false, false); return; }
  const t0 = performance.now(), ms = 500 + Math.abs(to - from) * 2600;
  const go1 = t => { const q = Math.min(1, Math.max(0, (t - t0) / ms)), e = q < .5 ? 2 * q * q : 1 - (2 - 2 * q) ** 2 / 2; walk.at = from + (to - from) * e; stand(walk.at, q < 1, back && q < 1); if (q < 1) walk.raf = requestAnimationFrame(go1); };
  walk.raf = requestAnimationFrame(go1);
}
function render() {
  stale = false;
  const el0 = document.activeElement, key = main.contains(el0) && (el0.id ? '#' + CSS.escape(el0.id) : el0.dataset.k && `[data-k="${CSS.escape(el0.dataset.k)}"]`);
  const sel = el0?.matches?.('textarea,input[type=search]') ? [el0.selectionStart, el0.selectionEnd] : null;
  const at = $('#sheetin')?.scrollTop, fresh = main.classList.contains('fresh');
  main.innerHTML = views[view](); fillPhotos(); main.className = 'v-' + view + (fresh ? ' fresh' : ''); paint(); walkTown();
  if (open && at) $('#sheetin').scrollTop = at;
  document.documentElement.classList.toggle('locked', !!open);
  for (const el of [$('#nav'), $('#fab'), ...(view === 'day' ? main.children : [])]) el.inert = !!open && !el.matches('.sheet,.shade');
  if (key) { const el = $(key, main); el?.focus({ preventScroll: true }); if (el && sel) el.setSelectionRange(...sel); }
  renderNav();
  document.title = timer ? `${clock()} focus` : view === 'day' && date === now ? 'Planner' : `${VIEWS[view]} · Planner`;
}
// Redrawing must not interrupt typing, or replace a button while a finger is on it.
let pressed = false, settleTimer;
const typing = () => main.contains(document.activeElement) && document.activeElement.matches('input:not([type=checkbox]),textarea,select');
function settle() { if (!stale) return; if (typing()) return; if (pressed) return settleSoon(); render(); }
function settleSoon() { clearTimeout(settleTimer); settleTimer = setTimeout(settle, 120); }
function renderWhenIdle() { stale = true; settle(); }
main.addEventListener('focusout', settleSoon);
addEventListener('pointerdown', () => { pressed = true; }, true);
for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => { setTimeout(() => { pressed = false; }, 60); }, true);

function applyTheme() {
  document.documentElement.toggleAttribute('data-dark', prefs.theme ? prefs.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);
  if (prefs.theme) document.documentElement.dataset.theme = prefs.theme; else delete document.documentElement.dataset.theme;
  $('meta[name=theme-color]').content = getComputedStyle(document.body).backgroundColor;
}
let toastTimer, undo;
function toast(text, undoFn) {
  undo = undoFn; clearTimeout(toastTimer);
  $('#toast').innerHTML = `<div><span>${esc(text)}</span>${undoFn ? '<button data-act="undo">Undo</button>' : ''}</div>`;
  toastTimer = setTimeout(() => { $('#toast').innerHTML = ''; undo = null; }, 7000);
}

/* ---------- editors ---------- */
const listColor = l => l.color;
let editing = null;
const colorPicker = color => `<div class="colors">${[6, 1, 5, 4, 3, 2, 0].map(i => `<label><input type="radio" name="color" value="${i}" ${i === color ? 'checked' : ''} aria-label="${['Butter', 'Pink', 'Mint', 'Aqua', 'Sky', 'Lilac', 'Coral'][i]}"><span class="swatch c${i}"></span></label>`).join('')}</div>`;
const dayPicker = days => `<div class="days">${c.weekDays(now, prefs.first).map(d => `<label><input type="checkbox" name="days" value="${c.dow(d)}" ${days.includes(c.dow(d)) ? 'checked' : ''}><span>${fmt(d, { weekday: 'short' })}</span></label>`).join('')}</div>`;
function openTask(t, d) {
  const isNew = !t;
  t ||= { id: newId(), type: 'task', title: '', date: d ?? (view === 'day' ? date : now), time: '', list: filter || '', notes: '', repeat: '', important: false, done: false, created: Date.now() };
  editing = { kind: 'task', id: t.id, base: t, isNew, seen: {}, date: d, listName: '' };
  const lists = c.all(state, 'list').sort((a, b) => a.name.localeCompare(b.name));
  dialog.innerHTML = `<form method="dialog" id="editor"><h2 ${isNew ? '' : 'tabindex="-1" autofocus'}>${isNew ? 'New task' : 'Edit task'}</h2>
    <label>What needs doing?<input name="title" value="${esc(t.title)}" maxlength="500" required autocomplete="off" ${isNew ? 'autofocus' : ''}></label>
    ${isNew ? '<p class="hint" id="preview">Try: Gym tomorrow 6pm #health</p>' : ''}
    <div class="pair"><label>${t.repeat ? 'Starts on' : 'Date'}<input type="date" name="date" value="${t.date}"></label><label>Time<input type="time" name="time" value="${t.time}"></label></div>
    <div class="pair"><label>Repeat<select name="repeat">${Object.entries(c.REPEATS).map(([k, l]) => `<option value="${k}" ${k === t.repeat ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label>List<select name="list"><option value="">None</option>${lists.map(l => `<option value="${esc(l.id)}" ${l.id === t.list ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select></label></div>
    <label class="tick"><input type="checkbox" name="important" ${t.important ? 'checked' : ''}> Important</label>
    <label>Notes<textarea name="notes" rows="3">${esc(t.notes)}</textarea></label>
    <p class="error" role="alert"></p>
    <div class="row"><button class="btn">${isNew ? 'Add task' : 'Save'}</button><button type="button" class="text" data-act="close">Cancel</button>
    ${isNew ? '' : `<span class="gap"></span>${t.repeat && d ? '<button type="button" class="text" data-act="skip">Skip this day</button>' : ''}<button type="button" class="text danger" data-act="delete">Delete${t.repeat ? ' all' : ''}</button>`}</div></form>`;
  dialog.showModal();
}
function openHabit(h) {
  const isNew = !h;
  h ||= { id: newId(), type: 'habit', name: '', color: c.all(state, 'habit').length % 7, days: [0, 1, 2, 3, 4, 5, 6], start: now, created: Date.now() };
  editing = { kind: 'habit', id: h.id, base: h, isNew };
  dialog.innerHTML = `<form method="dialog" id="editor"><h2 ${isNew ? '' : 'tabindex="-1" autofocus'}>${isNew ? 'New habit' : 'Edit habit'}</h2>
    <label>Habit<input name="name" value="${esc(h.name)}" maxlength="200" required autocomplete="off" placeholder="Read ten pages" ${isNew ? 'autofocus' : ''}></label>
    <fieldset><legend>On these days</legend>${dayPicker(h.days)}</fieldset>
    <p class="error" role="alert"></p>
    <div class="row"><button class="btn">${isNew ? 'Add habit' : 'Save'}</button><button type="button" class="text" data-act="close">Cancel</button>${isNew ? '' : '<span class="gap"></span><button type="button" class="text danger" data-act="delete">Delete</button>'}</div></form>`;
  dialog.showModal();
}
const show = html => { dialog.innerHTML = html; if (!dialog.open) dialog.showModal(); };
const exRow = x => `<li class="ex"><input name="name" value="${esc(x.name)}" maxlength="100" placeholder="Exercise" aria-label="Exercise" list="exseen" autocomplete="off"><input name="sets" inputmode="numeric" value="${x.sets}" aria-label="Sets"><input name="reps" inputmode="numeric" value="${x.reps}" aria-label="Reps"><input name="kg" inputmode="decimal" value="${x.kg || ''}" placeholder="0" aria-label="Weight"><button type="button" class="ib" data-act="exremove" aria-label="Remove ${esc(x.name || 'exercise')}">${I.close}</button></li>`;
function openWorkout(target) {
  const isPlan = target.startsWith('split:'), at = target.slice(target.indexOf(':') + 1), isNew = at === 'new', ss = a.splits(state), unit = a.area(state, 'gym')?.unit || 'kg';
  const w = isPlan ? ss.find(s => s.id === target) || { name: '', exercises: [] } : a.workout(state, at), no = isNew ? ss.length + 1 : a.splitNo(state, target);
  editing = { kind: 'workout', id: isNew ? 'split:' + newId() : target, isPlan, no, before: w.exercises, isNew: true };
  show(`<form method="dialog" id="editor"><h2 tabindex="-1" autofocus>${isPlan ? `Day ${no}` : 'Workout for this day'}</h2>
    ${isPlan ? '<p class="hint">A fixed plan. Pick it on any date you like.</p>' : ''}
    ${isPlan || !w.no ? `<label>Name<input name="title" value="${esc(w.name)}" maxlength="60" placeholder="Push, Legs, Full body" autocomplete="off"></label>` : ''}
    <div><div class="ex exhead" aria-hidden="true"><span>Exercise</span><span>Sets</span><span>Reps</span><span>${unit}</span><span></span></div><ul id="exs">${(w.exercises.length ? w.exercises : [{ name: '', sets: 3, reps: 10, kg: 0 }]).map(exRow).join('')}</ul></div><datalist id="exseen">${a.exerciseNames(state).map(n => `<option value="${esc(n)}">`).join('')}</datalist>
    <button type="button" class="text start" data-act="exadd">Add exercise</button>
    <div class="row"><button class="btn">Save</button><button type="button" class="text" data-act="close">Cancel</button>${isPlan && !isNew ? `<span class="gap"></span><button type="button" class="text danger" data-act="delsplit">Delete Day ${no}</button>` : ''}</div></form>`);
}
function openArea(k) {
  const x = a.area(state, k); if (!x) return;
  editing = { kind: 'area', id: x.id, base: x, key: k, isNew: true };
  const goal = { steps: 'Daily goal, in steps', food: 'Glasses of water a day', work: 'Focus goal a day, in minutes' }[k];
  show(`<form method="dialog" id="editor"><h2 tabindex="-1" autofocus>Change ${esc(x.name)}</h2>
    <label>Name<input name="name" value="${esc(x.name)}" maxlength="60" required autocomplete="off"></label>
    ${goal ? `<label>${goal}<input name="goal" inputmode="numeric" value="${x.goal}" required></label>` : ''}
    <label>Goal for ${date.slice(0, 4)}, in ${g.YEAR[k][1]}<input name="year" inputmode="numeric" value="${g.yearTarget(state, k)}" required></label>
    ${k === 'food' ? `<label>Calories to aim for a day (leave empty for none)<input name="kcal" inputmode="numeric" value="${x.kcal || ''}" placeholder="None"></label>` : ''}
    ${k === 'gym' ? `<fieldset><legend>Your fixed days</legend><ul class="planlist">${a.splits(state).map((s, i) => `<li><button type="button" data-act="workout" data-target="${esc(s.id)}"><b>Day ${i + 1}</b><span>${s.exercises.length ? `${esc(s.name || 'Workout')}, ${plural(s.exercises.length, 'exercise')}` : 'Empty'}</span>${I.next}</button></li>`).join('')}</ul><button type="button" class="text start" data-act="workout" data-target="split:new">Add another fixed day</button></fieldset>
      <label>Weights in<select name="unit"><option value="kg" ${x.unit === 'kg' ? 'selected' : ''}>Kilograms</option><option value="lb" ${x.unit === 'lb' ? 'selected' : ''}>Pounds</option></select></label>` : ''}
    ${k === 'enjoy' ? `<label>Your own ideas for the wheel, one per line<textarea name="ideas" rows="7">${esc((state.ideas?.items || []).join('\n'))}</textarea></label>` : ''}
    ${['gym', 'notes', 'sleep', 'habits'].includes(k) ? '' : `<fieldset><legend>On these days</legend>${dayPicker(x.days)}</fieldset>`}
    <fieldset><legend>Colour</legend>${colorPicker(x.color)}</fieldset>
    <p class="error" role="alert"></p>
    <div class="row"><button class="btn">Save</button><button type="button" class="text" data-act="close">Cancel</button><span class="gap"></span><button type="button" class="text" data-act="areaoff">Turn off</button></div></form>`);
}
const findList = name => c.all(state, 'list').find(l => l.name.toLowerCase().replace(/\s+/g, '-') === name.toLowerCase() || l.name.toLowerCase() === name.toLowerCase());
dialog.addEventListener('input', e => {
  if (editing?.kind !== 'task' || !editing.isNew || e.target.name !== 'title') return;
  const f = e.target.form, p = c.parseQuick(e.target.value, now);
  for (const k of ['date', 'time', 'repeat', 'important']) { // fill a field only when the typed words changed, so manual choices stay
    if (p[k] === editing.seen[k]) continue;
    editing.seen[k] = p[k];
    if (k === 'important') f.important.checked = !!p[k]; else f[k].value = p[k] ?? editing.base[k];
  }
  if (p.list !== editing.seen.list) { editing.seen.list = p.list; const l = p.list && findList(p.list); editing.listName = p.list && !l ? p.list : ''; f.list.value = l ? l.id : p.list ? '' : editing.base.list; }
  const changed = p.title !== e.target.value.trim();
  $('#preview').textContent = changed ? `Adds "${p.title}"${editing.listName ? ` to a new list, ${editing.listName}` : ''}` : 'Try: Gym tomorrow 6pm #health';
});
dialog.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target, err = m => { $('.error', f).textContent = m; };
  if (editing.kind === 'workout') {
    const { id, isPlan, before } = editing, used = new Set();
    const ex = [...f.querySelectorAll('#exs .ex')].map(li => { const v = n => $(`[name=${n}]`, li).value.trim(), num = n => parseFloat(v(n).replace(',', '.')) || 0;
      const i = before.findIndex((b, n) => b.name === v('name') && !used.has(n)); used.add(i);
      return { name: v('name'), sets: num('sets'), reps: num('reps'), kg: num('kg'), done: isPlan ? 0 : before[i]?.done || 0 }; }).filter(x => x.name);
    const old = state[id]?.deleted ? {} : state[id] || {}, name = f.elements.title ? f.elements.title.value.trim() : old.name, recs = [isPlan ? { order: Math.max(0, ...a.splits(state).map(s => s.order)) + 1, ...old, id, type: 'split', name, exercises: ex } : { ...old, id, type: 'gym', name, exercises: ex, ...(old.split ? {} : { free: true }) }];
    const w = a.workout(state, date); // changing a fixed day also changes it where it is open now
    if (isPlan && w.split === id && date >= now) recs.push({ ...state['gym:' + date], name, exercises: a.refit(state, w, before, ex, date) });
    dialog.close(); toast(isPlan ? `Day ${editing.no} saved` : 'Workout saved', put(...recs)); return;
  }
  if (editing.kind === 'food') {
    const n = digits(f.elements.kcal.value); if (!f.elements.kcal.value.trim() || n > 10000) return err('Write a number up to 10,000.');
    dialog.close(); toast(`${editing.name} saved`, put({ id: 'food:' + editing.key, type: 'food', name: editing.name, kcal: n, grams: editing.grams, unit: editing.unit })); return;
  }
  if (editing.kind === 'note') { const text = f.elements.text.value.trim(), n = { ...editing.base, ...state[editing.id] }; dialog.close(); toast(text ? 'Note saved' : 'Note deleted', text ? put({ ...n, deleted: undefined, type: editing.base.type, text, pin: f.elements.pin.checked }) : remove(n)); return; }
  if (editing.kind === 'photo') {
    const text = f.elements.text.value.trim(), e0 = editing;
    if (e0.id) { const p = state[e0.id]; dialog.close(); if (p && !p.deleted && p.text !== text) toast('Saved', put({ ...p, text })); return; }
    if (e0.saving) return; e0.saving = true;
    keepPhoto(e0.buf, text, e0.day).then(r => { dialog.close(); addPhotos([r], e0.day); }, () => { e0.saving = false; err(noRoom); }); return;
  }
  if (editing.kind === 'info') return dialog.close();
  if (editing.kind === 'me') { dialog.close(); put({ id: 'me', type: 'me', name: f.elements.name.value.trim() }); return; }
  if (editing.kind === 'area') {
    const el = f.elements, x = { ...editing.base, ...state[editing.id], name: el.name.value.trim(), color: +el.color.value }, extra = [];
    if (!x.name) return err('Give this area a name.');
    if (el.goal) { x.goal = digits(el.goal.value); if (!x.goal) return err('Set a goal above zero.'); if (editing.key === 'food' && x.goal > 20) return err('Keep water to 20 glasses or fewer.'); }
    x.year = parseInt(el.year.value.replace(/\D/g, '').slice(0, 8), 10) || 0; if (!x.year) return err('Set a year goal above zero.');
    if (el.unit) x.unit = el.unit.value;
    if (el.kcal) x.kcal = digits(el.kcal.value) || undefined;
    if (el.days) { x.days = [...f.querySelectorAll('[name=days]:checked')].map(n => +n.value); if (!x.days.length) return err('Pick at least one day, or turn this area off.'); }
    if (el.ideas) extra.push({ id: 'ideas', type: 'ideas', items: el.ideas.value.split('\n').map(t => t.trim()).filter(Boolean) }), wheel = [];
    dialog.close(); toast('Saved', put(x, ...extra)); return;
  }
  const base = { ...editing.base, ...(state[editing.id]?.deleted ? {} : state[editing.id]) };
  if (editing.kind === 'habit') {
    const name = f.elements.name.value.trim(), days = [...f.querySelectorAll('[name=days]:checked')].map(x => +x.value);
    if (!name) return err('Give the habit a name.');
    if (!days.length) return err('Pick at least one day.');
    dialog.close(); put({ ...base, name, days }); return;
  }
  const el = f.elements, title = editing.isNew ? c.parseQuick(el.title.value, now).title : el.title.value.trim();
  if (!title) return err('Give the task a name.');
  if (el.repeat.value && !el.date.value) return err('A repeating task needs a start date.');
  const extra = []; let list = el.list.value;
  if (!list && editing.listName) { const l = { id: newId(), type: 'list', name: editing.listName, color: c.all(state, 'list').length % 7 }; extra.push(l); list = l.id; }
  const t = { ...base, title, date: el.date.value, time: el.time.value, repeat: el.repeat.value, list, important: el.important.checked, notes: el.notes.value.trim() };
  if (t.repeat) t.done = false;
  const isNew = editing.isNew;
  dialog.close(); put(...extra, t);
  if (isNew && !(view === 'day' && t.date === date)) toast(t.date ? `Added for ${fmt(t.date, { weekday: 'long', day: 'numeric', month: 'long' })}` : 'Added to Tasks, no date');
});
dialog.addEventListener('click', e => { if (e.target === dialog && editing && !editing.isNew && editing.kind !== 'note') dialog.close(); });

/* ---------- actions ---------- */
const digits = v => parseInt(String(v).replace(/\D/g, '').slice(0, 7), 10) || 0;
const step = (kind, v) => put({ id: `${kind}:${date}`, type: kind, value: Math.max(0, v) });
const celebrate = (k, was) => { if (was !== null && was < 1 && a.progress(state, k, date) >= 1) { const s = a.score(state, date); const el = $('#a-' + k) || $(`[data-tile="${k}"]`); el?.classList.add('won'); if (point) sparkle(...point, 14, el || undefined);
  if (s.done === s.total && s.total > 1) { toast('Everything done. Beautiful.'); sparkle(innerWidth / 2, innerHeight * .35, 36); } return true; } };
function gymChange(fn) {
  const w = a.workout(state, date), was = a.progress(state, 'gym', date), ex = w.exercises.map(x => ({ ...x })); fn(ex);
  if (!w.picked) return;
  put({ ...state['gym:' + date], exercises: ex }); return celebrate('gym', was);
}
let point = null, spinning = false; // where the last tap was; whether the ferris wheel is turning
/* focus timer: kept as start and end times, so it stays right if the app is closed */
const TIMER = 'planner.timer';
let timer = null;
try { const t = JSON.parse(localStorage.getItem(TIMER)); if (t && Number.isFinite(t.start) && Number.isFinite(t.end) && c.isDate(t.date)) timer = t; } catch {}
const clock = () => { const s = Math.max(0, Math.ceil((timer.end - Date.now()) / 1000)); return `${Math.floor(s / 60)}:${c.pad(s % 60)}`; };
function endFocus() {
  const t = timer, mins = Math.round((Math.min(Date.now(), t.end) - t.start) / 60000); timer = null; localStorage.removeItem(TIMER);
  if (mins < 1) { render(); return toast('Stopped. Under a minute is not counted.'); }
  const back = quietly(() => put({ id: `focus:${t.start}`, type: 'focus', date: t.date, mins })); renderWhenIdle(); toast(`${hours(mins)} of focus logged`, back);
}
setInterval(() => { if (!timer) return; if (Date.now() >= timer.end) return endFocus(); for (const el of document.querySelectorAll('.clock')) el.textContent = clock(); document.title = `${clock()} focus`; }, 500);

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// A few sparkles for finishing something.
function sparkle(x, y, n, from = document.documentElement) {
  if (calm()) return;
  for (let i = 0; i < n; i++) {
    const el = document.createElement('i'); el.innerHTML = `<svg class="spark" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0c1 8 4 11 12 12-8 1-11 4-12 12-1-8-4-11-12-12 8-1 11-4 12-12z"/></svg>`;
    const s = el.firstChild; s.style.fill = getComputedStyle(from).getPropertyValue('--g'); document.body.append(s);
    const t = Math.random() * Math.PI * 2, r = (n > 12 ? 90 : 34) * (.5 + Math.random()), size = .5 + Math.random() * .9, at = (dx, dy, k, turn) => `translate(${x + dx}px,${y + dy}px) scale(${k}) rotate(${turn}deg)`;
    s.animate([{ transform: at(0, 0, 0, 0), opacity: 1 }, { transform: at(Math.cos(t) * r, Math.sin(t) * r, size, 60), opacity: 1, offset: .5 }, { transform: at(Math.cos(t) * r * 1.2, Math.sin(t) * r * 1.2 + 26, 0, 140), opacity: 0 }], { duration: 650 + Math.random() * 500, easing: 'cubic-bezier(.2,.8,.4,1)' });
    setTimeout(() => s.remove(), 1300);
  }
}
// The points you just earned, floating up from your finger.
function plus(n, x, y) {
  const el = document.createElement('b'); el.className = 'plus'; el.textContent = `+${n}`; el.setAttribute('aria-hidden', 'true'); document.body.append(el);
  const to = (dy, k) => `translate(${Math.min(innerWidth - 60, x)}px,${Math.max(20, y - 30 + dy)}px) scale(${k})`;
  el.animate([{ transform: to(10, .5), opacity: 0 }, { transform: to(-6, 1.15), opacity: 1, offset: .25 }, { transform: to(-46, 1), opacity: 0 }], { duration: calm() ? 1 : 1100, easing: 'ease-out', fill: 'forwards' }); setTimeout(() => el.remove(), 1150);
}
// How each picture moves when you tap it.
const MOVES = {
  gym: [{}, { transform: 'translateY(-34px) rotate(-3deg)' }, { transform: 'translateY(4px)' }, {}],
  steps: [{}, { transform: 'translateY(-16px) rotate(-12deg)' }, { transform: 'translateY(0) rotate(4deg)' }, { transform: 'translateY(-9px) rotate(-7deg)' }, {}],
  food: [{}, { transform: 'rotate(-7deg)' }, { transform: 'rotate(6deg)' }, { transform: 'rotate(-3deg)' }, {}],
  work: [{}, { transform: 'scale(1.08) translateY(-6px)' }, {}],
  notes: [{}, { transform: 'translateY(-18px) scale(.96,1.06)' }, { transform: 'translateY(0) scale(1.06,.94)' }, {}],
  enjoy: [{}, { transform: 'scale(.94)', filter: 'brightness(1.5)' }, { transform: 'scale(1.05)' }, {}],
};
function react(k) { if (!calm()) $(`[data-tile="${k}"] .pic`)?.animate(MOVES[k], { duration: 620, easing: 'cubic-bezier(.3,.9,.4,1)' }); }
const act = {
  vibe(b) { put({ id: 'vibe:' + date, type: 'vibe', value: a.vibe(state, date) === b.dataset.n ? '' : b.dataset.n }); },
  orb() { const dark = matchMedia('(prefers-color-scheme: dark)').matches, cur = prefs.theme || (dark ? 'dark' : 'light'); savePrefs({ theme: cur === 'dark' ? 'light' : 'dark' }); },
  allnotes() { allNotes = true; render(); },
  note(b) {
    const n = state[b.dataset.id]; if (!n || n.deleted) return;
    editing = { kind: 'note', id: n.id, isNew: false, base: n };
    show(`<form method="dialog" id="editor"><h2 tabindex="-1" autofocus>Note</h2><textarea name="text" rows="10" maxlength="100000" aria-label="Note">${esc(n.text)}</textarea><label class="tick"><input type="checkbox" name="pin" ${n.pin ? 'checked' : ''}>Keep at the top</label>
      <div class="row"><button class="btn">Save</button><button type="button" class="text" data-act="close">Cancel</button><span class="gap"></span><button type="button" class="text danger" data-act="delnote">Delete</button></div></form>`);
  },
  delnote() { const r = state[editing.id]; dialog.close(); if (r) toast('Note deleted', remove(r)); },
  myname() {
    editing = { kind: 'me', isNew: true };
    show(`<form method="dialog" id="editor"><h2 tabindex="-1">What should I call you?</h2><label>Name<input name="name" value="${esc(state.me?.name || '')}" maxlength="40" autocomplete="off" autofocus></label><p class="hint">Saved with your plans, so it shows on your other devices too.</p><div class="row"><button class="btn">Save</button><button type="button" class="text" data-act="close">Cancel</button></div></form>`);
  },
  town() {
    const s = g.standing(state, now), l = s.level;
    editing = { kind: 'info', isNew: false };
    show(`<form method="dialog" id="editor"><h2 tabindex="-1" autofocus>Level ${l.n}</h2><p>${l.need - l.into} points to level ${l.n + 1}.</p><ul class="unlocks">${Object.entries(g.UNLOCKS).map(([n, t]) => `<li class="${l.n >= n ? 'got' : ''}"><b>${l.n >= n ? I.check : n}</b><span>${t}</span></li>`).join('')}</ul>
      <p class="hint">Each area is worth up to 10 points a day, plus 10 more for finishing everything. Three finished areas keep your streak going.</p><div class="row"><button type="button" class="btn" data-act="close">Close</button></div></form>`);
  },
  opensheet: b => go('day', `${date}/${b.dataset.key}`),
  quick(b) {
    const k = b.dataset.key;
    if (k === 'gym') { const ex = a.workout(state, date).exercises, i = ex.findIndex(x => x.done < x.sets); if (i < 0) { openedFrom = 'tile'; go('day', `${date}/gym`); return; } act.set({ dataset: { i, n: ex[i].done + 1 } }); }
    if (k === 'steps') act.addsteps({ dataset: { n: 500 } });
    if (k === 'food') act.water({ dataset: { n: a.value(state, 'water', date) + 1 } });
    if (k === 'work') act.startfocus({ dataset: { n: 25 } });
    if (k === 'notes') { openedFrom = 'tile'; go('day', `${date}/notes`); return setTimeout(() => $('#jot')?.focus(), 60); }
    if (k === 'sleep') !a.sleep(state, date)?.wake && new Date().getHours() < 18 ? act.awake() : act.asleep();
    if (k === 'habits') { const h = a.habitsOn(state, date).find(x => !c.isDone(state, x, date)); if (h) act.toggle({ dataset: { id: h.id, date } }); }
    if (k === 'enjoy') { const f = a.fun(state, date); f?.text && !f.done ? act.fundone() : act.addphoto(); }
    react(k);
  },
  asleep() { const t = new Date(), d = a.bedDate(state, now, t.getHours()), at = hhmm(t); saveSleep(d, { bed: at }, `Slept at ${time(at)}. Sleep well.`); },
  awake() { const at = hhmm(new Date()); saveSleep(now, { wake: at }, `Good morning. Woke up at ${time(at)}.`); },
  closesheet: () => go('day', date),
  area: b => openArea(b.dataset.key),
  areaoff() { const x = state[editing.id]; dialog.close(); if (open) go('day', date); toast(`${x.name} is off. Turn it back on in Settings.`, put({ ...x, on: false })); },
  move(b) { const l = a.areas(state, true), i = l.findIndex(x => a.keyOf(x) === b.dataset.key), [x] = l.splice(i, 1); l.splice(i + +b.dataset.n, 0, x); put(...l.map((r, order) => ({ ...r, order }))); },
  workout: b => openWorkout(b.dataset.target),
  exadd() { $('#exs').insertAdjacentHTML('beforeend', exRow({ name: '', sets: 3, reps: 10, kg: 0 })); $('#exs li:last-child input').focus(); },
  exremove: b => b.closest('li').remove(),
  set(b) {
    const i = +b.dataset.i, n = +b.dataset.n, before = a.workout(state, date).exercises[i]; if (!before) return;
    const best = Math.max(0, ...a.lifts(state, before.name, date).map(l => l.kg));
    const won = gymChange(ex => { ex[i].done = ex[i].done === n ? n - 1 : n; });
    if (!before.done && best && before.kg > best) toast(`New best: ${before.name}, ${kgText(before, a.area(state, 'gym').unit)}`); else if (won && a.score(state, date).done < a.score(state, date).total) toast('Workout done. Strong.');
  },
  kg(b) { const s = a.area(state, 'gym').unit === 'lb' ? 5 : 2.5; gymChange(ex => { const x = ex[+b.dataset.i]; if (x) x.kg = Math.max(0, x.kg + s * b.dataset.n); }); },
  train(b) { const p = state[b.dataset.id]; if (!p || p.deleted) return; toast(`Day ${a.splitNo(state, p.id)} it is`, put({ id: 'gym:' + date, type: 'gym', name: p.name, split: p.id, exercises: a.fromPlan(state, p, date) })); },
  freeday() { put({ id: 'gym:' + date, type: 'gym', name: '', free: true, exercises: [] }); setTimeout(() => $('#ex-name')?.focus(), 60); },
  cleargym() { const w = a.workout(state, date), back = put({ id: 'gym:' + date, deleted: true }); if (w.exercises.length) toast(`${w.title} taken off this day`, back); },
  exdrop(b) { const was = state['gym:' + date], x = was?.exercises[+b.dataset.i]; if (!x) return; toast(`${x.name} removed`, put({ ...was, free: was.free || !was.split || was.exercises.length === 1, exercises: was.exercises.filter((_, i) => i !== +b.dataset.i) })); },
  keepday() {
    const w = a.workout(state, date), n = a.splits(state).length + 1, id = 'split:' + newId();
    toast(`Saved as Day ${n}`, put({ id, type: 'split', name: w.name, order: Math.max(0, ...a.splits(state).map(s => s.order)) + 1, exercises: w.exercises.map(x => ({ ...x, done: 0 })) }, { ...state['gym:' + date], split: id, free: false }));
  },
  delsplit() { const r = state[editing.id], n = editing.no; dialog.close(); if (r) toast(`Day ${n} deleted`, remove(r)); },
  bite(b) {
    const { food: key, name, kcal, grams, unit } = b.dataset, own = state['food:' + key], mine = own && !own.deleted;
    editing = { kind: 'food', isNew: true, key, name, grams: +grams || 0, unit };
    show(`<form method="dialog" id="editor"><h2 tabindex="-1">${esc(name)}</h2><label>Calories in one ${unit ? esc(unit) : 'serving'}${+grams ? `, about ${+grams} g` : ''}<input name="kcal" inputmode="numeric" maxlength="5" value="${esc(kcal)}" autocomplete="off" autofocus></label><p class="hint">Used every time you type ${esc(name)}, on past days too.</p><p class="error" role="alert"></p>
      <div class="row"><button class="btn">Save</button><button type="button" class="text" data-act="close">Cancel</button>${mine ? '<span class="gap"></span><button type="button" class="text danger" data-act="delfood">Forget my number</button>' : ''}</div></form>`);
  },
  delfood() { const r = state['food:' + editing.key]; dialog.close(); if (r) toast('Your number is forgotten', remove(r)); },
  deck(b) { if (spinning) return; deck = b.dataset.n; wheel = []; render(); },
  allfun() { funMax += 24; render(); },
  spin() {
    if (spinning) return;
    const ideas = wheel, cur = a.fun(state, date)?.text, d = date, can = ideas.map((_, i) => i).filter(i => ideas[i] !== cur), i = can[Math.floor(Math.random() * can.length)] ?? 0;
    const end = () => { spinning = false; wheel = [...ideas.slice(i), ...ideas.slice(0, i)]; document.activeElement?.matches('#fun-in') && document.activeElement.blur(); put({ id: 'fun:' + d, type: 'fun', text: ideas[i], done: false, mood: '' });
      const r = $('.cabin')?.getBoundingClientRect(); if (r && open === 'enjoy') { sparkle(r.left + r.width / 2, r.top + r.height / 2, 16, $('.sheet')); $('.ticket')?.animate([{ transform: 'translateY(-30px) scale(.8) rotate(-4deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: calm() ? 1 : 520, easing: 'cubic-bezier(.3,1.5,.5,1)' }); } };
    if (calm()) return end();
    spinning = true; const t0 = performance.now(), full = 360 * 3 - i * 45, ms = 2800; $('.ferris .btn').disabled = true;
    const turn = t => { const q = Math.min(1, Math.max(0, (t - t0) / ms)), at = full * (1 - (1 - q) ** 3); $('#spokes')?.setAttribute('transform', `rotate(${at} 150 134)`); document.querySelectorAll('.cabin').forEach((el, n) => el.setAttribute('transform', cabinAt(n, at)));
      if (q < 1 && $('#ferris') && date === d) requestAnimationFrame(turn); else if (q < 1) spinning = false; else end(); };
    requestAnimationFrame(turn);
  },
  addsteps(b) { const was = a.progress(state, 'steps', date), el = $('#steps-in'); step('steps', (el ? digits(el.value) : a.value(state, 'steps', date)) + +b.dataset.n); celebrate('steps', was); },
  water(b) { const n = +b.dataset.n, w = a.value(state, 'water', date), was = a.progress(state, 'food', date); step('water', w === n ? n - 1 : n); celebrate('food', was); },
  startfocus(b) { const start = Date.now(); timer = { start, end: start + b.dataset.n * 60000, date: now }; try { localStorage.setItem(TIMER, JSON.stringify(timer)); } catch {} render(); },
  stopfocus: () => endFocus(),
  addphoto() { shotDate = date; picker.click(); },
  photo(b) { const p = state[b.dataset.id]; if (!p || p.deleted) return; editing = { kind: 'photo', isNew: false, id: p.id }; showPhoto(pics.url(p.id), p.text, p); },
  delphoto() { const p = state[editing.id]; dialog.close(); if (p) toast('Photo deleted', remove(p)); },
  async savephoto() { const p = state[editing.id], u = await pics.load(p.id).catch(() => ''); if (!u) return toast('This photo is still on its way to this device.'); const l = document.createElement('a'); l.href = u; l.download = `photo-${p.date}.jpg`; l.click(); },
  fundone() { const f = a.fun(state, date), typed = $('#fun-in')?.value.trim(), was = a.progress(state, 'enjoy', date); const text = typed || f?.text; if (!text) return; put({ ...f, id: 'fun:' + date, type: 'fun', text, done: !f?.done, mood: '' }); celebrate('enjoy', was); },
  mood(b) { const f = a.fun(state, date); put({ ...f, mood: f.mood === b.dataset.n ? '' : b.dataset.n }); },
  new: b => openTask(null, b.dataset.date),
  edit: b => { const t = state[b.dataset.id]; if (t && !t.deleted) openTask(t, b.dataset.date); },
  habit: b => openHabit(b.dataset.id ? state[b.dataset.id] : null),
  close: () => dialog.close(),
  toggle(b) {
    const r = state[b.dataset.id], d = b.dataset.date; if (!r || r.deleted) return;
    const done = c.isDone(state, r, d), k = view === 'day' && d === date ? r.type === 'task' ? 'work' : 'habits' : '', was = k && a.progress(state, k, d);
    const back = r.type === 'habit' || r.repeat ? put({ id: c.tickId(r.id, d), type: 'tick', value: done ? '' : 'done' }) : put({ ...r, done: !done });
    if (r.type === 'task' && !done) toast('Done', back);
    if (k) celebrate(k, was);
  },
  delete() { const r = state[editing.id]; dialog.close(); if (r) toast(`Deleted "${r.title ?? r.name}"`, remove(r)); },
  skip() { const id = c.tickId(editing.id, editing.date); dialog.close(); toast('Skipped for this day', put({ id, type: 'tick', value: 'skip' })); },
  undo() { const u = undo; $('#toast').innerHTML = ''; undo = null; u?.(); },
  carry() { const ts = c.overdue(state, now); toast(`Moved ${plural(ts.length, 'task')} to today`, put(...ts.map(t => ({ ...t, date: now })))); },
  step(b) { const n = +b.dataset.n; go(view, view === 'day' ? c.addDays(date, n) : view === 'month' ? c.addMonths(date.slice(0, 8) + '01', n) : c.addDays(date, 7 * n)); },
  today: () => go(view, now),
  filter(b) { filter = b.dataset.id; render(); },
  showdone() { showDone = !showDone; render(); },
  sync: () => sync.run(),
  disconnect() { syncCfg = { repo: '', token: '' }; localStorage.removeItem(SYNC); sync.set(null); render(); toast('Disconnected. Your plans are still on this device.'); },
  dellist(b) { const l = state[b.dataset.id]; toast(`Deleted the list "${l.name}". Its tasks are kept.`, remove(l)); },
  async export() {
    const photos = {}; for (const p of c.all(state, 'photo')) { const b = await pics.read(p.id).catch(() => ''); if (b) photos[p.id] = b; }
    const l = document.createElement('a'); l.href = URL.createObjectURL(new Blob([c.serialise(state).replace(/\]}\n$/, `],"photos":${JSON.stringify(photos)}}\n`)], { type: 'application/json' }));
    l.download = `planner-backup-${now}.json`; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 10000);
  },
};
document.addEventListener('click', e => { if (e.target.closest('[data-place]')) openedFrom = 'town'; else if (e.target.closest('.tile')) openedFrom = 'tile'; const b = e.target.closest('[data-act]'); if (b?.matches('a')) e.preventDefault(); if (!b) return;
  const r = b.getBoundingClientRect(), name = b.dataset.act;
  point = e.clientX || e.clientY ? [e.clientX, e.clientY] : [r.left + r.width / 2, r.top + r.height / 2];
  const did = name === 'addsteps' || (['set', 'water', 'toggle', 'vibe', 'mood'].includes(name) && b.getAttribute('aria-pressed') === 'false');
  const had = view === 'day' ? g.standing(state, now).points : 0;
  act[name](b);
  const won = view === 'day' ? g.standing(state, now).points - had : 0; if (won > 0 && name !== 'undo') plus(won, ...point);
  if (did && !calm()) { const el = name === 'addsteps' ? $('#steps-in') : b.dataset.k && $(`[data-k="${CSS.escape(b.dataset.k)}"]`); el?.animate([{ transform: 'scale(.8)' }, { transform: 'scale(1.16)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'cubic-bezier(.3,1.4,.5,1)' }); }
  if (did && e.isTrusted) navigator.vibrate?.(12);
});
// Swipe the top of the Day page to change day.
let swipe = null;
main.addEventListener('touchstart', e => { swipe = e.touches.length === 1 && !open && e.target.closest('.world') ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
main.addEventListener('touchend', e => { if (!swipe) return; const t = e.changedTouches[0], dx = t.clientX - swipe[0], dy = t.clientY - swipe[1]; swipe = null; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go('day', c.addDays(date, dx < 0 ? 1 : -1)); }, { passive: true });

// What you are typing in Notes is kept as you go, so closing the pop-up or the app never loses it.
const DRAFT = 'planner.draft';
let draft = localStorage.getItem(DRAFT) || '', allNotes = false;
const setDraft = t => { draft = t; try { t ? localStorage.setItem(DRAFT, t) : localStorage.removeItem(DRAFT); } catch {} };
main.addEventListener('input', e => {
  if (e.target.id === 'jot') setDraft(e.target.value);
  if (e.target.dataset.meal) { // count while you type
    const typed = Object.fromEntries([...main.querySelectorAll('[data-meal]')].map(i => [i.dataset.meal, i.value])); typed.now = e.target.dataset.meal;
    $('#kcal').innerHTML = kcalLine(state, date, typed); $(`[data-eaten="${e.target.dataset.meal}"]`).innerHTML = eatenLine(state, e.target.value, true);
    e.target.form.classList.toggle('dirty', e.target.value.trim() !== a.meal(state, date, e.target.dataset.meal));
  }
  if (e.target.id === 'search') { query = e.target.value; $('#results').innerHTML = results(); }
});
const hhmm = t => `${c.pad(t.getHours())}:${c.pad(t.getMinutes())}`;
function saveSleep(d, change, text) {
  const id = 'sleep:' + d, r = { bed: '', wake: '', ...(state[id]?.deleted ? {} : state[id]), ...change }, was = d === date ? a.progress(state, 'sleep', date) : null;
  const back = quietly(() => put(r.bed || r.wake ? { ...r, id, type: 'sleep' } : { id, deleted: true })); if (text) toast(text, back); if (was !== null) celebrate('sleep', was);
}
// Saved by the button, by Enter, or just by moving on to something else.
function saveMeal(el) {
  const m = el.dataset.meal, id = `meal:${date}:${m}`, text = el.value.trim(); if (text === a.meal(state, date, m)) return;
  const was = a.progress(state, 'food', date), back = quietly(() => put(text ? { id, type: 'meal', text } : { id, deleted: true }));
  el.form.classList.remove('dirty'); el.form.classList.toggle('saved1', !!text); $(`[data-eaten="${m}"]`).innerHTML = eatenLine(state, text);
  toast(`${a.MEALS[m]} ${text ? 'saved' : 'cleared'}`, back); celebrate('food', was);
}
main.addEventListener('change', async e => {
  const el = e.target;
  if (el.id === 'steps-in') { const v = digits(el.value); el.value = v ? v.toLocaleString() : ''; quietly(() => step('steps', v)); }
  else if (el.dataset.meal) saveMeal(el);
  else if (el.dataset.sleep) saveSleep(date, { [el.dataset.sleep]: el.value });
  else if (el.id === 'fun-in') { const id = 'fun:' + date, text = el.value.trim(); quietly(() => put(text ? { id, type: 'fun', text, done: false, mood: '' } : { id, deleted: true })); }
  else if (el.dataset.area) put({ ...state['area:' + el.dataset.area], on: el.checked });
  else if (el.dataset.list) { const l = state[el.dataset.list], name = el.value.trim(); if (name && l && !l.deleted) put({ ...l, name }); else el.value = l?.name || ''; }
  else if (el.dataset.pref) savePrefs({ [el.dataset.pref]: el.dataset.pref === 'first' ? +el.value : el.value });
  else if (el.id === 'import' && el.files[0]) {
    try { const text = await el.files[0].text(), next = c.upgrade(c.merge(state, c.deserialise(text))), kept = JSON.parse(text).photos || {};
      for (const id of Object.keys(kept)) if (next[id]?.type === 'photo' && typeof kept[id] === 'string') await pics.write(id, kept[id]).catch(() => { throw new Error(noRoom); });
      state = c.upgrade(c.merge(state, next)); persist(); render(); syncSoon(); toast('Backup imported'); }
    catch (err) { toast(err.message); }
    el.value = '';
  }
});
main.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target;
  if (f.dataset.mealform) { saveMeal($('input', f)); $('.sheet')?.focus({ preventScroll: true }); return; }
  if ('write' in f.dataset) {
    const text = $('#jot').value.trim(); if (!text) return $('#jot').focus();
    const was = a.progress(state, 'notes', date), made = Date.now(); setDraft(''); $('#jot').value = ''; $('#jot').blur();
    const back = quietly(() => put({ id: 'jot:' + newId(), type: 'jot', text, date, created: made, pin: false })); render(); toast('Note saved', back); celebrate('notes', was); return;
  }
  if ('addhabit' in f.dataset) {
    const name = f.elements.name.value.trim(); if (!name) return f.elements.name.focus();
    f.elements.name.value = ''; const h = { id: newId(), type: 'habit', name, color: 0, days: [0, 1, 2, 3, 4, 5, 6], start: date < now ? date : now, created: Date.now() };
    toast(`${name} added, every day`, put(h)); return $('#habit-in')?.focus({ preventScroll: true });
  }
  if ('addex' in f.dataset) {
    const el = f.elements, name = el.name.value.trim(), w = state['gym:' + date]; if (!name || !w || w.deleted) return el.name.focus();
    const x = { name, sets: digits(el.sets.value) || 3, reps: digits(el.reps.value) || 10, kg: 0, done: 0 }; x.kg = a.lifts(state, name, date)[0]?.kg || 0;
    el.name.value = ''; put({ ...w, exercises: [...w.exercises, x] }); return $('#ex-name')?.focus({ preventScroll: true });
  }
  if (f.dataset.add) {
    const p = c.parseQuick(f.elements.title.value, now); if (!p.title) return;
    const extra = []; let list = '';
    if (p.list) { let l = findList(p.list); if (!l) { l = { id: newId(), type: 'list', name: p.list, color: c.all(state, 'list').length % 7 }; extra.push(l); } list = l.id; }
    const t = { id: newId(), type: 'task', title: p.title, date: p.date || date, time: p.time || '', repeat: p.repeat || '', important: !!p.important, list, notes: '', done: false, created: Date.now() };
    const back = put(...extra, t); if (t.date !== date) toast(`Added for ${fmt(t.date, { weekday: 'long', day: 'numeric', month: 'long' })}`, back); return;
  }
  if (f.id === 'addlist') { const name = f.elements.name.value.trim(); if (name) put({ id: newId(), type: 'list', name, color: c.all(state, 'list').length % 7 }); return; }
  if (f.id !== 'connect') return;
  const cfg = { repo: f.elements.repo.value.trim().replace(/^https:\/\/github\.com\//, '').replace(/(\.git)?\/?$/, ''), token: f.elements.token.value.trim() };
  const err = $('.error', f), b = $('button', f);
  if (!/^[\w.-]+\/[\w.-]+$/.test(cfg.repo)) { err.textContent = 'Write the repo as your-username/planner-data.'; return; }
  err.textContent = ''; b.disabled = true; b.textContent = 'Connecting';
  try { await sync.check(cfg); if (cfg.repo !== pics.lastRepo()) await pics.forgetUploads().catch(() => {}); pics.lastRepo(cfg.repo); syncCfg = cfg; localStorage.setItem(SYNC, JSON.stringify(cfg)); sync.set(cfg); render(); await sync.run(); }
  catch (x) { err.textContent = x.message; b.disabled = false; b.textContent = 'Connect'; }
});

// Drag a task to another day (laptop). On a phone, tap the task and change its date.
document.addEventListener('dragstart', e => { const el = e.target.closest?.('[data-drag]'); if (el) { e.dataTransfer.setData('text/x-planner', el.dataset.drag); e.dataTransfer.effectAllowed = 'move'; } });
document.addEventListener('dragover', e => { const el = e.target.closest?.('[data-drop]'); if (el && e.dataTransfer.types.includes('text/x-planner')) { e.preventDefault(); el.classList.add('over'); } });
document.addEventListener('dragleave', e => { const el = e.target.closest?.('[data-drop]'); if (el && !el.contains(e.relatedTarget)) el.classList.remove('over'); });
document.addEventListener('drop', e => {
  const el = e.target.closest?.('[data-drop]'), t = state[e.dataTransfer.getData('text/x-planner')]; if (!el || !t) return;
  e.preventDefault(); el.classList.remove('over');
  if (t.date !== el.dataset.drop) toast(`Moved to ${fmt(el.dataset.drop, { weekday: 'long', day: 'numeric', month: 'long' })}`, put({ ...t, date: el.dataset.drop }));
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && open && !dialog.open) return go('day', date);
  if (open || e.metaKey || e.ctrlKey || e.altKey || dialog.open || e.target.matches('input,textarea,select')) return;
  const v = { d: 'day', w: 'week', m: 'month', k: 'tasks', p: 'progress' }[e.key];
  if (v) go(v); else if (e.key === 'n') { e.preventDefault(); openTask(null); } else if (e.key === 't') go(view, now);
  else if (e.key === '/') { e.preventDefault(); go('tasks'); setTimeout(() => $('#search')?.focus(), 50); }
  else if (e.key.startsWith('Arrow') && /Left|Right/.test(e.key) && $('.stepper', main)) act.step({ dataset: { n: e.key === 'ArrowLeft' ? -1 : 1 } });
});

/* ---------- staying current ---------- */
function newDay() { const t = c.today(); if (t === now) return; const wasToday = date === now; now = t; if (wasToday) date = t; renderWhenIdle(); }
addEventListener('hashchange', route);
addEventListener('storage', e => { if (e.key === DATA && e.newValue) { try { state = c.upgrade(c.merge(state, c.deserialise(e.newValue))); renderWhenIdle(); } catch {} } });
addEventListener('online', () => sync.run());
document.addEventListener('visibilitychange', () => { if (document.hidden && document.activeElement?.matches('[data-live]')) document.activeElement.blur(); newDay(); sync.run(); });
setInterval(() => { newDay(); if (!document.hidden) sync.run(); }, 60000);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

applyTheme(); route();
pics.ready.then(() => { pics.tidy(state).catch(() => {}); if (syncCfg.token) { sync.set(syncCfg); sync.run(); } });
navigator.storage?.persist?.();
navigator.serviceWorker?.register('sw.js').catch(() => {});
