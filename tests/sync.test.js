import test from 'node:test';
import assert from 'node:assert/strict';
import { createSync } from '../js/sync.js';
import { merge, initialState, serialise } from '../js/core.js';

// A small stand-in for GitHub's API that refuses stale writes, as the real one does.
function github({ isPrivate = true, big = false } = {}) {
  const g = { pics: {}, file: null, n: 0, writes: 0, beforePut: null, fail: 0, down: false };
  const reply = (status, body, headers = {}) => new Response(status === 304 ? null : JSON.stringify(body), { status, headers });
  g.fetch = async (url, o) => {
    if (g.down) throw new TypeError('network');
    if (g.fail) return reply(g.fail, {});
    if (!url.includes('/contents/') && !url.includes('/git/')) return reply(200, { private: isPrivate });
    const pic = url.match(/photos\/(\w+)\.jpg/)?.[1];
    if (pic) {
      const old = g.pics[pic], b = o.body && JSON.parse(o.body);
      if (o.method === 'PUT') { if (old) return reply(422, {}); g.pics[pic] = { sha: 'p' + ++g.n, content: b.content, encoding: 'base64' }; return reply(201, {}); }
      if (!old) return reply(404, {});
      if (o.method === 'DELETE') { if (b.sha !== old.sha) return reply(409, {}); delete g.pics[pic]; return reply(200, {}); }
      return reply(200, old);
    }
    if (url.includes('/git/blobs/')) return reply(200, { encoding: 'base64', content: g.file.content });
    if (o.method === 'PUT') {
      const hook = g.beforePut; g.beforePut = null; if (hook) await hook();
      const b = JSON.parse(o.body);
      if (b.sha !== g.file?.sha) return reply(g.file && !b.sha ? 422 : 409, {});
      g.file = { sha: 's' + ++g.n, content: b.content }; g.writes++;
      return reply(200, { content: { sha: g.file.sha } });
    }
    if (!g.file) return reply(404, {});
    if (o.headers['If-None-Match'] === g.file.sha) return reply(304);
    return reply(200, big ? { sha: g.file.sha, encoding: 'none', content: '' } : { ...g.file, encoding: 'base64' }, { etag: g.file.sha });
  };
  return g;
}
let clock = 100;
function device(g) {
  const d = { state: initialState(), status: '', have: {}, up: new Set() };
  const photos = { // the same rules as js/photos.js, kept in memory
    todo: s => { const rs = Object.values(s).filter(r => r.id.startsWith('photo:')); return { send: rs.filter(r => !r.deleted && d.have[r.id] && !d.up.has(r.id)).map(r => r.id), fetch: rs.filter(r => !r.deleted && !d.have[r.id]).map(r => r.id), gone: rs.filter(r => r.deleted && d.up.has(r.id)).map(r => r.id) }; },
    read: async id => d.have[id], write: async (id, b) => { d.have[id] = b; }, mark: async (id, on) => { on ? d.up.add(id) : d.up.delete(id); }, missing() {},
  };
  d.sync = createSync({ getState: () => d.state, mergeIn: s => { d.state = merge(d.state, s); }, onStatus: s => { d.status = s; }, photos, fetcher: g.fetch, delay: 1 });
  d.sync.set({ repo: 'me/data', token: 'x' });
  d.add = (id, text = id) => { d.state = { ...d.state, [id]: { id, type: 'note', text, updatedAt: ++clock } }; };
  return d;
}

test('laptop and phone end up the same, with unicode intact', async () => {
  const g = github(), a = device(g), b = device(g);
  a.add('one', 'Café 🎉'); await a.sync.run();
  b.add('two'); await b.sync.run(); await a.sync.run();
  assert.equal(serialise(a.state), serialise(b.state));
  assert.equal(b.state.one.text, 'Café 🎉');
  const w = g.writes; await a.sync.run(); await b.sync.run();
  assert.equal(g.writes, w, 'nothing changed, so nothing is written');
});
test('both saving at the same moment loses nothing', async () => {
  const g = github(), a = device(g), b = device(g);
  await a.sync.run(); a.add('one'); b.add('two');
  g.beforePut = () => b.sync.run();
  await a.sync.run(); await b.sync.run();
  assert.equal(a.status, 'ok'); assert.ok(a.state.one && a.state.two && b.state.one && b.state.two);
});
test('first ever save colliding on two devices loses nothing', async () => {
  const g = github(), a = device(g), b = device(g);
  a.add('one'); b.add('two'); g.beforePut = () => b.sync.run();
  await a.sync.run(); await b.sync.run();
  assert.ok(a.state.two && b.state.one);
});
test('an edit made while a sync is running is sent too', async () => {
  const g = github(), a = device(g), b = device(g);
  a.add('one'); g.beforePut = async () => { a.add('late'); a.sync.run(); };
  await a.sync.run(); await b.sync.run();
  assert.ok(b.state.late);
});
test('offline keeps changes and sends them later', async () => {
  const g = github(), a = device(g); g.down = true; a.add('one'); await a.sync.run();
  assert.equal(a.status, 'offline'); assert.ok(a.state.one);
  g.down = false; await a.sync.run(); assert.equal(a.status, 'ok'); assert.equal(g.writes, 1);
});
test('damaged remote data is never overwritten', async () => {
  const g = github(), a = device(g); g.file = { sha: 'bad', content: btoa('oops') }; a.add('one'); await a.sync.run();
  assert.equal(a.status, 'error'); assert.equal(g.writes, 0);
});
test('large files, public repos and expired tokens', async () => {
  const g = github({ big: true }), a = device(g), b = device(g);
  a.add('one'); await a.sync.run(); await b.sync.run(); assert.ok(b.state.one);
  await assert.rejects(device(github({ isPrivate: false })).sync.check({ repo: 'me/data', token: 'x' }), /public/);
  g.fail = 401; await a.sync.run(); assert.equal(a.status, 'error');
});
test('photos reach the other device, and deleting removes the file', async () => {
  const g = github(), a = device(g), b = device(g), rec = o => ({ id: 'photo:abc', type: 'photo', date: '2026-12-31', text: 'Pottery', created: 1, updatedAt: ++clock, ...o });
  a.state = { ...a.state, 'photo:abc': rec() }; await b.sync.run();
  a.have['photo:abc'] = 'aGk='; await a.sync.run(); assert.equal(g.pics.abc.content, 'aGk=');
  await b.sync.run(); assert.equal(b.have['photo:abc'], 'aGk='); assert.equal(b.state['photo:abc'].text, 'Pottery');
  const n = g.n; await a.sync.run(); await b.sync.run(); assert.equal(g.n, n, 'a photo is sent once');
  b.state = { ...b.state, 'photo:abc': { id: 'photo:abc', deleted: true, updatedAt: ++clock } };
  await b.sync.run(); assert.equal(g.pics.abc, undefined); await a.sync.run(); assert.equal(a.status, 'ok'); assert.equal(a.up.size, 0);
  a.state = { ...a.state, 'photo:abc': rec() }; await a.sync.run(); assert.ok(g.pics.abc, 'undo sends it again');
});
test('a photo that is not there yet does not stop syncing', async () => {
  const g = github(), a = device(g); a.state = { ...a.state, 'photo:x': { id: 'photo:x', type: 'photo', date: '2026-12-31', text: '', updatedAt: ++clock } };
  await a.sync.run(); assert.equal(a.status, 'ok'); assert.equal(g.writes, 1);
});
