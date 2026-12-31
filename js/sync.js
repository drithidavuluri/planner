// Keeps this device and one JSON file in a private GitHub repo in step.
// Always read, merge, then write. GitHub refuses a write based on an old copy
// (409), and then we read and merge again, so no device overwrites another.
import { serialise, deserialise } from './core.js';

const FILE = 'planner.json';
const encode = text => { const b = new TextEncoder().encode(text); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
const decode = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), c => c.charCodeAt(0)));
const wait = ms => new Promise(r => setTimeout(r, ms));

export function createSync({ getState, mergeIn, onStatus, photos = null, fetcher = (...a) => fetch(...a), delay = 800 }) {
  let cfg = null, running = null, again = false, remote = null, etag = '';

  async function api(c, path, opts = {}) {
    let res;
    try {
      res = await fetcher(`https://api.github.com/repos/${c.repo}${path}`, {
        ...opts, cache: 'no-store', signal: AbortSignal.timeout(20000),
        headers: { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', Authorization: `Bearer ${c.token}`, ...opts.headers },
      });
    } catch { throw Object.assign(new Error('Offline. Changes are saved here and will sync later.'), { offline: true }); }
    if (res.status === 401) throw new Error('GitHub did not accept the token. It may have expired: create a new one and connect again.');
    if (res.status === 429 || (res.status === 403 && res.headers.get('x-ratelimit-remaining') === '0')) throw new Error('GitHub asked us to slow down. Sync will retry shortly.');
    if (res.status === 403) throw new Error('The token needs "Contents: Read and write" permission on this repo.');
    return res;
  }

  async function check(c) {
    const res = await api(c, '');
    if (res.status === 404) throw new Error(`Cannot find ${c.repo}. Check the name, and that the token has access to it.`);
    if (!res.ok) throw new Error(`GitHub returned an error (${res.status}).`);
    if (!(await res.json()).private) throw new Error('That repo is public, so anyone could read your plans. Make it private first.');
  }

  async function pull(c) {
    const res = await api(c, `/contents/${FILE}`, { headers: etag && remote ? { 'If-None-Match': etag } : {} });
    if (res.status === 304) return;
    if (res.status === 404) { remote = { sha: undefined, text: '' }; etag = ''; return; }
    if (!res.ok) throw new Error(`GitHub returned an error (${res.status}).`);
    let file = await res.json();
    const sha = file.sha, tag = res.headers.get('etag') || '';
    if (file.encoding !== 'base64') { // files over 1 MB come through a different address
      const blob = await api(c, `/git/blobs/${sha}`);
      if (!blob.ok) throw new Error(`GitHub returned an error (${blob.status}).`);
      file = await blob.json();
    }
    const text = decode(file.content), state = deserialise(text);
    if (cfg !== c) return;
    remote = { sha, text }; etag = tag;
    mergeIn(state);
  }

  async function once(c) {
    for (let i = 0; i < 5; i++) {
      await pull(c);
      if (cfg !== c) return;
      const text = serialise(getState());
      if (text === remote.text) return;
      const res = await api(c, `/contents/${FILE}`, { method: 'PUT', body: JSON.stringify({ message: 'Update planner', content: encode(text), sha: remote.sha }) });
      if (res.ok) { remote = { sha: (await res.json()).content.sha, text }; etag = ''; return; }
      if (res.status !== 409 && res.status !== 422) throw new Error(res.status === 404 ? 'The token needs "Contents: Read and write" permission on this repo.' : `GitHub returned an error (${res.status}).`);
      etag = '';
      await wait(delay * (i + 1));
    }
    throw new Error('Another device is syncing right now. This will retry shortly.');
  }

  // Each photo is its own file, photos/ID.jpg. They never change, so one is only ever sent, fetched or removed.
  async function pictures(c) {
    const { send, fetch, gone } = photos.todo(getState()), at = id => `/contents/photos/${id.slice(6)}.jpg`, bad = res => new Error(`A photo could not sync. GitHub returned an error (${res.status}).`);
    for (const id of send) {
      if (cfg !== c) return;
      for (let i = 0; ; i++) {
        const res = await api(c, at(id), { method: 'PUT', body: JSON.stringify({ message: 'Add photo', content: await photos.read(id) }) });
        if (res.ok || res.status === 422) { await photos.mark(id, true); break; } // 422: it is already there
        if (res.status !== 409 || i > 3) throw bad(res);
        await wait(delay * (i + 1));
      }
    }
    for (const id of fetch) {
      if (cfg !== c) return;
      const res = await api(c, at(id));
      if (res.status === 404) { photos.missing(id); continue; } // the other device has not sent it yet
      if (!res.ok) throw bad(res);
      let file = await res.json();
      if (file.encoding !== 'base64') { const blob = await api(c, `/git/blobs/${file.sha}`); if (!blob.ok) throw bad(blob); file = await blob.json(); }
      await photos.write(id, file.content); await photos.mark(id, true); photos.arrived?.(id);
    }
    for (const id of gone) {
      if (cfg !== c) return;
      const res = await api(c, at(id));
      if (res.ok) { const del = await api(c, at(id), { method: 'DELETE', body: JSON.stringify({ message: 'Remove photo', sha: (await res.json()).sha }) }); if (!del.ok && del.status !== 404) throw bad(del); }
      else if (res.status !== 404) throw bad(res);
      await photos.mark(id, false);
    }
  }

  function run() {
    if (!cfg) return Promise.resolve();
    if (running) { again = true; return running; }
    const c = cfg;
    onStatus('busy', 'Syncing');
    running = (async () => {
      try {
        do { again = false; await once(c); if (photos && cfg === c) await pictures(c); } while (again && cfg === c);
        if (cfg === c) onStatus('ok', 'Synced');
      } catch (e) { if (cfg === c) onStatus(e.offline ? 'offline' : 'error', e.message); }
    })().finally(() => { running = null; if (cfg && cfg !== c) run(); });
    return running;
  }

  return {
    run, check,
    set(c) { cfg = c; remote = null; etag = ''; if (!c) onStatus('off', 'Not syncing'); },
  };
}
