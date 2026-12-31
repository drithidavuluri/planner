import * as c from './core.js';
import { createSync } from './sync.js';

const $ = (q, el = document) => el.querySelector(q);
const esc = v => String(v ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m]);
const main = $('#main'), dialog = $('#dialog');
const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const I = {
  day: icon('M4 5h16v15H4zM4 10h16M8 3v4M16 3v4'), week: icon('M4 5h4v14H4zM10 5h4v14h-4zM16 5h4v14h-4z'),
  month: icon('M4 4h16v16H4zM4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16'), tasks: icon('M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17M12 6h8M12 12h8M12 18h8'),
  habits: icon('M20 12a8 8 0 1 1-2.5-5.8M20 3v4h-4M9 12l2 2 4-4'), settings: icon('M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4'),
  prev: icon('M15 5l-7 7 7 7'), next: icon('M9 5l7 7-7 7'), plus: icon('M12 5v14M5 12h14'), check: icon('M5 12.5l4.5 4.5L19 7.5'), repeat: icon('M4 11V9a3 3 0 0 1 3-3h12l-3-3M20 13v2a3 3 0 0 1-3 3H5l3 3'),
};
const fmt = (s, o) => c.toDate(s).toLocaleDateString(undefined, o);
const time = t => new Date(2000, 0, 1, ...t.split(':').map(Number)).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

/* ---------- storage ---------- */
const DATA = 'planner.data', PREFS = 'planner.prefs', SYNC = 'planner.sync';
let state = c.initialState(), readOnly = false;
try { const saved = localStorage.getItem(DATA); if (saved) state = c.merge(state, c.deserialise(saved)); }
catch (e) { // keep the unreadable copy rather than writing over it
  try { localStorage.setItem(DATA + '.damaged', localStorage.getItem(DATA)); } catch { readOnly = true; }
}
const read = (k, d) => { try { return { ...d, ...JSON.parse(localStorage.getItem(k)) }; } catch { return d; } };
let prefs = read(PREFS, { theme: '', first: 1 });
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
  state = next; persist(); render(); syncSoon();
  return () => put(...before);
}
const remove = r => put({ id: r.id, deleted: true });
const newId = () => [...crypto.getRandomValues(new Uint8Array(9))].map(b => b.toString(36).padStart(2, '0')).join('');

let syncState = { kind: 'off', text: 'Not syncing' }, lastSync = 0;
const sync = createSync({
  getState: () => state,
  mergeIn(other) {
    const merged = c.merge(state, other);
    if (c.serialise(merged) === c.serialise(state)) return;
    state = merged; persist(); renderWhenIdle();
  },
  onStatus(kind, text) {
    syncState = { kind, text }; if (kind === 'ok') lastSync = Date.now();
    renderNav(); const el = $('#syncline'); if (el) el.textContent = syncLine();
  },
});
const syncLine = () => syncState.kind === 'ok' ? `Synced at ${new Date(lastSync).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}` : syncState.text;

/* ---------- where we are ---------- */
const VIEWS = { day: 'Day', week: 'Week', month: 'Month', tasks: 'Tasks', habits: 'Habits', settings: 'Settings' };
let now = c.today(), view = 'day', date = now, filter = '', query = '', showDone = false;
function route() {
  const [v, d] = location.hash.slice(1).split('/');
  view = Object.hasOwn(VIEWS, v) ? v : 'day'; date = c.isDate(d) ? d : now;
  render(); scrollTo(0, 0);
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
      ${meta.length || l ? `<span class="meta">${meta.map(m => `<span>${esc(m)}</span>`).join('')}${l ? `<span class="tag c${l.color}">${esc(l.name)}</span>` : ''}</span>` : ''}
      ${t.notes ? `<span class="notes">${esc(t.notes)}</span>` : ''}
    </button></li>`;
}
const taskList = (ts, d, o) => `<ul class="tasks">${ts.map(t => taskRow(t, d || t.date || now, o)).join('')}</ul>`;
const stepper = (unit, label) => `<div class="stepper"><button data-act="step" data-n="-1" aria-label="Previous ${unit}">${I.prev}</button>
  <button data-act="today">${label}</button><button data-act="step" data-n="1" aria-label="Next ${unit}">${I.next}</button></div>`;
const habitsOn = d => c.all(state, 'habit').filter(h => c.habitDue(h, d)).sort((a, b) => a.created - b.created);

/* ---------- views ---------- */
const views = {
  day() {
    const tasks = c.tasksOn(state, date), habits = habitsOn(date), late = date === now ? c.overdue(state, now) : [];
    const total = tasks.length + habits.length, done = [...tasks, ...habits].filter(t => c.isDone(state, t, date)).length;
    const away = Math.round((c.toDate(date) - c.toDate(now)) / 864e5);
    const when = away === 0 ? 'Today' : away === 1 ? 'Tomorrow' : away === -1 ? 'Yesterday' : away > 0 ? `In ${away} days` : `${-away} days ago`;
    const timed = tasks.filter(t => t.time), any = tasks.filter(t => !t.time), note = state['note:' + date];
    return `<header class="band w${c.dow(date)}">
      <div class="bandtop"><p>${when}</p>${stepper('day', 'Today')}</div>
      <h1><span class="num">${+date.slice(8)}</span><span class="name">${fmt(date, { weekday: 'long' })}<small>${fmt(date, { month: 'long', year: 'numeric' })}</small></span></h1>
      <p class="score">${!total ? 'Nothing planned yet' : done === total ? 'All done. Enjoy the rest of the day.' : `${done} of ${total} done`}</p>
      ${total ? `<progress max="${total}" value="${done}" aria-label="Done"></progress>` : ''}
      <div class="strip">${c.weekDays(date, prefs.first).map(d => `<a href="${link('day', d)}" ${d === date ? 'aria-current="date"' : ''} aria-label="${fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })}"><span>${fmt(d, { weekday: 'short' })}</span><b>${+d.slice(8)}</b><i class="${c.tasksOn(state, d).some(t => !c.isDone(state, t, d)) ? 'on' : ''}"></i></a>`).join('')}</div>
    </header>
    <div class="cols"><section>
      ${late.length ? `<div class="head"><h2>Left over</h2><button class="text" data-act="carry">Move all to today</button></div>${taskList(late, '', { showDate: true })}` : ''}
      ${timed.length ? `<div class="head"><h2>Scheduled</h2></div>${taskList(timed, date)}` : ''}
      <div class="head"><h2>${timed.length ? 'Any time' : 'To do'}</h2><button class="text" data-act="new" data-date="${date}">Add</button></div>
      ${any.length ? taskList(any, date) : `<p class="empty">${timed.length ? 'Nothing else for this day.' : 'A clear day. Add something you want to get done.'}</p>`}
    </section><aside>
      <div class="head"><h2>Habits</h2><button class="text" data-act="habit">New habit</button></div>
      ${habits.length ? `<ul class="tasks">${habits.map(h => { const on = c.isDone(state, h, date), n = c.streak(state, h, now); return `<li class="task habit c${h.color} ${on ? 'done' : ''}">${checkbox(h, date, on, `${on ? 'Undo' : 'Do'} ${h.name}`)}<span class="body"><span class="title">${esc(h.name)}</span></span>${n > 1 ? `<span class="streak">${n} in a row</span>` : ''}</li>`; }).join('')}</ul>` : '<p class="empty">Small things worth repeating, like a walk or ten pages.</p>'}
      <div class="head"><h2><label for="note">Notes for the day</label></h2></div>
      <textarea id="note" data-date="${date}" rows="7" placeholder="Anything to remember">${esc(note && !note.deleted ? note.text : '')}</textarea>
    </aside></div>`;
  },
  week() {
    const days = c.weekDays(date, prefs.first), a = days[0], b = days[6];
    return `<header class="top"><h1>${fmt(a, { day: 'numeric', month: 'short' })} to ${fmt(b, { day: 'numeric', month: 'short' })}</h1>${stepper('week', 'This week')}</header>
      <div class="week">${days.map(d => { const ts = c.tasksOn(state, d); return `<section data-drop="${d}" class="${d === now ? 'now' : ''}">
        <a class="dayhead w${c.dow(d)}" href="${link('day', d)}"><span>${fmt(d, { weekday: 'short' })}</span><b>${+d.slice(8)}</b></a>
        ${taskList(ts, d, { drag: true })}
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
      <div class="filters"><button data-act="filter" data-id="" aria-pressed="${!filter}">All</button>${lists.map(l => `<button class="c${l.color}" data-act="filter" data-id="${esc(l.id)}" aria-pressed="${filter === l.id}">${esc(l.name)}</button>`).join('')}</div>
      <div id="results">${results()}</div>`;
  },
  habits() {
    const hs = c.all(state, 'habit').sort((a, b) => a.created - b.created), days = c.weekDays(date, prefs.first);
    return `<header class="top"><h1>Habits</h1>${stepper('week', 'This week')}</header>
      ${hs.length ? `<ul class="habits">${hs.map(h => { const n = c.streak(state, h, now);
        let due = 0, hit = 0; for (let i = 0; i < 30; i++) { const d = c.addDays(now, -i); if (c.habitDue(h, d)) { due++; hit += c.isDone(state, h, d); } }
        return `<li class="c${h.color}"><div><button class="hname" data-act="habit" data-id="${esc(h.id)}">${esc(h.name)}</button><p>${n ? `${n} in a row` : 'No streak yet'}${due ? `, ${hit} of ${due} in the last 30 days` : ''}</p></div>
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
        <form id="connect"><label>Private repo<input name="repo" placeholder="your-username/planner-data" autocapitalize="none" autocorrect="off" spellcheck="false" required></label>
        <label>Access token<input name="token" type="password" autocomplete="off" required></label><p class="hint">Use a fine-grained token limited to that one repo, with Contents set to Read and write. It is kept in this browser and sent only to GitHub.</p>
        <p class="error" role="alert"></p><button class="btn">Connect</button></form>`}</section>
      <section><h2>Lists</h2><ul class="lists">${lists.map(l => `<li><button class="swatch c${l.color}" data-act="recolor" data-id="${esc(l.id)}" aria-label="Change colour of ${esc(l.name)}"></button><input data-list="${esc(l.id)}" value="${esc(l.name)}" aria-label="List name" maxlength="100"><button class="text" data-act="dellist" data-id="${esc(l.id)}">Delete</button></li>`).join('')}</ul>
        <form id="addlist" class="row"><input name="name" placeholder="New list" aria-label="New list name" maxlength="100" required><button class="btn">Add list</button></form></section>
      <section><h2>Appearance</h2><label>Theme<select data-pref="theme">${opt('', 'Match this device', prefs.theme)}${opt('light', 'Light', prefs.theme)}${opt('dark', 'Dark', prefs.theme)}</select></label>
        <label>Week starts on<select data-pref="first">${opt(1, 'Monday', prefs.first)}${opt(0, 'Sunday', prefs.first)}${opt(6, 'Saturday', prefs.first)}</select></label></section>
      <section><h2>Backup</h2><p>A backup file holds everything except your access token. Importing adds to what is here and keeps the newest version of each item.</p><p class="row"><button class="btn" data-act="export">Export backup</button><label class="btn file">Import backup<input id="import" type="file" accept=".json,application/json"></label></p></section>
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
function renderNav() {
  const label = { off: 'Not syncing', busy: 'Syncing', ok: 'Synced', offline: 'Offline', error: 'Sync problem' }[syncState.kind];
  $('#nav').innerHTML = `<strong class="brand">Planner</strong>` + Object.entries(VIEWS).map(([k, l]) => `<a href="${link(k)}" ${k === view ? 'aria-current="page"' : ''}>${I[k]}<span>${l}</span>${k === 'settings' ? `<i class="dot ${syncState.kind}" title="${label}"></i>` : ''}</a>`).join('') + `<p class="syncstate"><i class="dot ${syncState.kind}"></i>${label}</p>`;
}
let stale = false;
function render() {
  stale = false;
  const a = document.activeElement, key = main.contains(a) && (a.id ? '#' + CSS.escape(a.id) : a.dataset.k && `[data-k="${CSS.escape(a.dataset.k)}"]`);
  const sel = a?.matches?.('textarea,input[type=search]') ? [a.selectionStart, a.selectionEnd] : null;
  main.innerHTML = views[view](); main.className = 'v-' + view;
  if (key) { const el = $(key, main); el?.focus({ preventScroll: true }); if (el && sel) el.setSelectionRange(...sel); }
  renderNav();
  document.title = view === 'day' && date === now ? 'Planner' : `${VIEWS[view]} · Planner`;
}
// Changes arriving from another device must not interrupt typing.
const typing = () => main.contains(document.activeElement) && document.activeElement.matches('input,textarea,select');
function renderWhenIdle() { if (typing()) stale = true; else render(); }
main.addEventListener('focusout', () => setTimeout(() => { if (stale && !typing()) render(); }, 150));

function applyTheme() {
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
let editing = null;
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
    <fieldset><legend>On these days</legend><div class="days">${c.weekDays(now, prefs.first).map(d => `<label><input type="checkbox" name="days" value="${c.dow(d)}" ${h.days.includes(c.dow(d)) ? 'checked' : ''}><span>${fmt(d, { weekday: 'short' })}</span></label>`).join('')}</div></fieldset>
    <fieldset><legend>Colour</legend><div class="colors">${[0, 1, 2, 3, 4, 5, 6].map(i => `<label><input type="radio" name="color" value="${i}" ${i === h.color ? 'checked' : ''} aria-label="Colour ${i + 1}"><span class="swatch c${i}"></span></label>`).join('')}</div></fieldset>
    <p class="error" role="alert"></p>
    <div class="row"><button class="btn">${isNew ? 'Add habit' : 'Save'}</button><button type="button" class="text" data-act="close">Cancel</button>${isNew ? '' : '<span class="gap"></span><button type="button" class="text danger" data-act="delete">Delete</button>'}</div></form>`;
  dialog.showModal();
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
  const base = { ...editing.base, ...(state[editing.id]?.deleted ? {} : state[editing.id]) };
  if (editing.kind === 'habit') {
    const name = f.elements.name.value.trim(), days = [...f.querySelectorAll('[name=days]:checked')].map(x => +x.value);
    if (!name) return err('Give the habit a name.');
    if (!days.length) return err('Pick at least one day.');
    dialog.close(); put({ ...base, name, days, color: +f.elements.color.value }); return;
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
dialog.addEventListener('click', e => { if (e.target === dialog && editing && !editing.isNew) dialog.close(); });

/* ---------- actions ---------- */
const act = {
  new: b => openTask(null, b.dataset.date),
  edit: b => { const t = state[b.dataset.id]; if (t && !t.deleted) openTask(t, b.dataset.date); },
  habit: b => openHabit(b.dataset.id ? state[b.dataset.id] : null),
  close: () => dialog.close(),
  toggle(b) {
    const r = state[b.dataset.id], d = b.dataset.date; if (!r || r.deleted) return;
    const done = c.isDone(state, r, d);
    const back = r.type === 'habit' || r.repeat ? put({ id: c.tickId(r.id, d), type: 'tick', value: done ? '' : 'done' }) : put({ ...r, done: !done });
    if (r.type === 'task' && !done) toast('Done', back);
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
  recolor(b) { const l = state[b.dataset.id]; put({ ...l, color: (l.color + 1) % 7 }); },
  dellist(b) { const l = state[b.dataset.id]; toast(`Deleted the list "${l.name}". Its tasks are kept.`, remove(l)); },
  export() {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([c.serialise(state)], { type: 'application/json' }));
    a.download = `planner-backup-${now}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) act[b.dataset.act](b); });

let noteTimer;
function saveNote(el) {
  clearTimeout(noteTimer); const id = 'note:' + el.dataset.date, old = state[id];
  if ((old && !old.deleted ? old.text : '') === el.value) return;
  put(el.value.trim() ? { id, type: 'note', text: el.value } : { id, deleted: true });
}
main.addEventListener('input', e => {
  if (e.target.id === 'note') { clearTimeout(noteTimer); noteTimer = setTimeout(() => saveNote(e.target), 500); }
  if (e.target.id === 'search') { query = e.target.value; $('#results').innerHTML = results(); }
});
main.addEventListener('change', async e => {
  const el = e.target;
  if (el.id === 'note') saveNote(el);
  else if (el.dataset.list) { const l = state[el.dataset.list], name = el.value.trim(); if (name && l && !l.deleted) put({ ...l, name }); else el.value = l?.name || ''; }
  else if (el.dataset.pref) { prefs = { ...prefs, [el.dataset.pref]: el.dataset.pref === 'first' ? +el.value : el.value }; try { localStorage.setItem(PREFS, JSON.stringify(prefs)); } catch {} applyTheme(); render(); }
  else if (el.id === 'import' && el.files[0]) {
    try { state = c.merge(state, c.deserialise(await el.files[0].text())); persist(); render(); syncSoon(); toast('Backup imported'); }
    catch (err) { toast(err.message); }
    el.value = '';
  }
});
main.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target;
  if (f.id === 'addlist') { const name = f.elements.name.value.trim(); if (name) put({ id: newId(), type: 'list', name, color: c.all(state, 'list').length % 7 }); return; }
  if (f.id !== 'connect') return;
  const cfg = { repo: f.elements.repo.value.trim().replace(/^https:\/\/github\.com\//, '').replace(/(\.git)?\/?$/, ''), token: f.elements.token.value.trim() };
  const err = $('.error', f), b = $('button', f);
  if (!/^[\w.-]+\/[\w.-]+$/.test(cfg.repo)) { err.textContent = 'Write the repo as your-username/planner-data.'; return; }
  err.textContent = ''; b.disabled = true; b.textContent = 'Connecting';
  try { await sync.check(cfg); syncCfg = cfg; localStorage.setItem(SYNC, JSON.stringify(cfg)); sync.set(cfg); render(); await sync.run(); }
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
  if (e.metaKey || e.ctrlKey || e.altKey || dialog.open || e.target.matches('input,textarea,select')) return;
  const v = { d: 'day', w: 'week', m: 'month', k: 'tasks', h: 'habits' }[e.key];
  if (v) go(v); else if (e.key === 'n') { e.preventDefault(); openTask(null); } else if (e.key === 't') go(view, now);
  else if (e.key === '/') { e.preventDefault(); go('tasks'); setTimeout(() => $('#search')?.focus(), 50); }
  else if (e.key.startsWith('Arrow') && /Left|Right/.test(e.key) && $('.stepper', main)) act.step({ dataset: { n: e.key === 'ArrowLeft' ? -1 : 1 } });
});

/* ---------- staying current ---------- */
function newDay() { const t = c.today(); if (t === now) return; const wasToday = date === now; now = t; if (wasToday) date = t; renderWhenIdle(); }
addEventListener('hashchange', route);
addEventListener('storage', e => { if (e.key === DATA && e.newValue) { try { state = c.merge(state, c.deserialise(e.newValue)); renderWhenIdle(); } catch {} } });
addEventListener('online', () => sync.run());
document.addEventListener('visibilitychange', () => { const n = $('#note'); if (document.hidden && n) saveNote(n); newDay(); sync.run(); });
setInterval(() => { newDay(); if (!document.hidden) sync.run(); }, 60000);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

applyTheme(); route();
if (syncCfg.token) { sync.set(syncCfg); sync.run(); }
navigator.storage?.persist?.();
navigator.serviceWorker?.register('sw.js').catch(() => {});
