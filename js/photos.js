// Your photos. The picture itself is kept in this browser's database, apart from the planner data, which only
// holds its date and words. With sync on, each picture is also one file in the private repo (see sync.js).
const wrap = r => new Promise((yes, no) => { r.onsuccess = () => yes(r.result); r.onerror = () => no(r.error); });
let opened;
const db = () => opened ||= new Promise((yes, no) => {
  const r = indexedDB.open('planner', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('photos'); r.result.createObjectStore('up'); }; // up: already in the repo
  r.onsuccess = () => yes(r.result); r.onerror = () => { opened = null; no(r.error); };
});
const store = async (name, mode = 'readonly') => (await db()).transaction(name, mode).objectStore(name);
const have = new Set(), up = new Set(), urls = new Map(), tried = new Map();
const toB64 = buf => { const b = new Uint8Array(buf); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
const fromB64 = s => Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0)).buffer;

export const ready = (async () => { for (const [n, set] of [['photos', have], ['up', up]]) for (const k of await wrap((await store(n)).getAllKeys())) set.add(k); })().catch(() => {});
export const url = id => urls.get(id) || '';
export async function load(id) {
  if (!urls.has(id)) { const buf = await wrap((await store('photos')).get(id)); if (buf && !urls.has(id)) { have.add(id); urls.set(id, URL.createObjectURL(new Blob([buf], { type: 'image/jpeg' }))); } }
  return url(id);
}
export async function save(id, buf) { await wrap((await store('photos', 'readwrite')).put(buf, id)); have.add(id); }
export const read = async id => { const buf = await wrap((await store('photos')).get(id)); return buf ? toB64(buf) : ''; };
export const write = (id, b64) => save(id, fromB64(b64));
export async function mark(id, on) { const s = await store('up', 'readwrite'); await wrap(on ? s.put(1, id) : s.delete(id)); on ? up.add(id) : up.delete(id); }
export async function forgetUploads() { await wrap((await store('up', 'readwrite')).clear()); up.clear(); tried.clear(); } // a different repo has none of them yet

// What sync has to do: send, fetch, and take away. A photo that is not there yet is tried again after ten minutes.
export function todo(state) {
  const rs = Object.values(state).filter(r => /^photo:[a-z0-9]+$/.test(r.id)), live = rs.filter(r => !r.deleted).sort((a, b) => b.updatedAt - a.updatedAt);
  return { send: live.filter(r => have.has(r.id) && !up.has(r.id)).map(r => r.id), fetch: live.filter(r => !have.has(r.id) && Date.now() - (tried.get(r.id) || 0) > 6e5).slice(0, 20).map(r => r.id), gone: rs.filter(r => r.deleted && up.has(r.id)).map(r => r.id) };
}
export const missing = id => tried.set(id, Date.now());
// Deleted photos are cleared when the app next starts, so Undo always works.
export async function tidy(state) { for (const id of [...have]) if (state[id]?.deleted && !up.has(id)) { await wrap((await store('photos', 'readwrite')).delete(id)); have.delete(id); } }

// Makes any picture small (about 200 KB). Redrawing it also drops hidden details such as where it was taken.
export async function shrink(file) {
  let img, src = '';
  try { img = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch { src = URL.createObjectURL(file); img = new Image(); img.src = src; try { await img.decode(); } catch { URL.revokeObjectURL(src); throw new Error('This picture cannot be opened here. Try a JPEG or PNG.'); } }
  const w = img.width, h = img.height, k = Math.min(1, 1280 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
  img.close?.(); if (src) URL.revokeObjectURL(src);
  const make = q => new Promise(r => c.toBlob(r, 'image/jpeg', q)); let b = await make(.82); if (b?.size > 500000) b = await make(.62);
  if (!b) throw new Error('This picture could not be made smaller.');
  return b.arrayBuffer();
}
// Remembers which repo the photos were sent to, so connecting to another one sends them again.
export const lastRepo = to => { try { if (to) localStorage.setItem('planner.photorepo', to); return localStorage.getItem('planner.photorepo') || ''; } catch { return ''; } };
