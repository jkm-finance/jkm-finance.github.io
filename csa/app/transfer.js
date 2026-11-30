// Moving this browser's CSA data from the old address (GitHub) to the email-protected one (Cloudflare).
// Browser storage is per address, so move.html (old) reads everything and hands it to migrate.html (new)
// over postMessage, or as a move file. Nothing is deleted at the old address.
import { openDB, DB } from './store.js';
import { validateDoc } from './model.js';

export const MOVE_FORMAT = 'jkm-csa-move';
const SKIP_KV = /^(backupDir|backupState:|persistRequested$)/;   // per-address: a backup folder is chosen again there

const req = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const done = (tx) => new Promise((res, rej) => { tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error || new Error('aborted')); });
const plain = (v) => { try { return JSON.parse(JSON.stringify(v)); } catch { return undefined; } };

async function dumpDb(name) {
  const db = await openDB(name);
  try {
    const out = {};
    for (const s of db.objectStoreNames) {
      const st = db.transaction(s).objectStore(s);
      if (s === 'kv') {
        const [keys, vals] = await Promise.all([req(st.getAllKeys()), req(st.getAll())]);
        out.kv = keys.map((k, i) => [k, vals[i]]).filter(([k, v]) => typeof k === 'string' && !SKIP_KV.test(k) && plain(v) !== undefined)
          .map(([k, v]) => [k, plain(v)]);
      } else out[s] = await req(st.getAll());
    }
    return out;
  } finally { db.close(); }
}

export async function dumpAll() {
  return { format: MOVE_FORMAT, v: 1, from: location.origin, t: Date.now(),
    work: await dumpDb(DB.work), view: await dumpDb(DB.view), region: await dumpDb(DB.region) };
}

// What a dump holds, for the screens: hotel workspaces and saved final versions.
export function summarize(d) {
  const ws = ((d.work && d.work.ws) || []).map((w) => ({ wsId: w.wsId, hotel: w.hotelName, type: w.serviceType, year: w.year, savedAt: w.savedAt }));
  const finals = ((d.view && d.view.finals) || []).length + ((d.region && d.region.finals) || []).length;
  return { ws, finals };
}

// Changes when anything worth moving changes (the old address then asks to move again).
export function signature(d) {
  const ws = ((d.work && d.work.ws) || []).map((w) => [w.wsId, w.saveSeq || 0, w.savedAt || '']).sort();
  const fin = ['view', 'region'].flatMap((k) => ((d[k] && d[k].finals) || []).map((f) => [k, f.wsId, f.finalVersion])).sort();
  if (!ws.length && !fin.length) return '';
  const s = JSON.stringify([ws, fin]);
  let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36) + '.' + s.length;
}

export function isMove(d) {
  return !!d && typeof d === 'object' && d.format === MOVE_FORMAT && d.v === 1 && d.work && typeof d.work === 'object';
}

// Writes a dump into this address. A workspace that already exists here is kept as it is (never overwritten);
// a saved final version that already exists here is kept. Returns what was added and what was kept.
export async function applyMove(d) {
  if (!isMove(d)) throw new Error('not a CSA move file');
  const res = { added: [], kept: [], invalid: 0, finals: 0, kv: 0 };
  const db = await openDB(DB.work);
  try {
    const have = new Set(await req(db.transaction('ws').objectStore('ws').getAllKeys()));
    const haveKv = new Set(await req(db.transaction('kv').objectStore('kv').getAllKeys()));
    const tx = db.transaction(['ws', 'ws_prev', 'history', 'snaps', 'kv'], 'readwrite');
    for (const w of d.work.ws || []) {
      if (!w || typeof w.wsId !== 'string') { res.invalid += 1; continue; }
      if (have.has(w.wsId)) { res.kept.push(w.hotelName || w.wsId); continue; }
      if (validateDoc(w, w.wsId).length) { res.invalid += 1; continue; }
      tx.objectStore('ws').put(w);
      const prev = (d.work.ws_prev || []).find((p) => p && p.wsId === w.wsId);
      if (prev && !validateDoc(prev, w.wsId).length) tx.objectStore('ws_prev').put(prev);
      for (const e of d.work.history || []) if (e && e.wsId === w.wsId) { const x = { ...e }; delete x.seq; tx.objectStore('history').add(x); }
      for (const s of d.work.snaps || []) if (s && s.wsId === w.wsId) { const x = { ...s }; delete x.id; tx.objectStore('snaps').add(x); }
      res.added.push(w.hotelName || w.wsId);
    }
    for (const [k, v] of d.work.kv || []) if (typeof k === 'string' && !SKIP_KV.test(k) && !haveKv.has(k)) { tx.objectStore('kv').put(v, k); res.kv += 1; }
    await done(tx);
  } finally { db.close(); }
  for (const name of ['view', 'region']) {
    const src = d[name]; if (!src) continue;
    const fdb = await openDB(DB[name]);
    try {
      const have = new Set((await req(fdb.transaction('finals').objectStore('finals').getAllKeys())).map((k) => JSON.stringify(k)));
      const haveKv = new Set(await req(fdb.transaction('kv').objectStore('kv').getAllKeys()));
      const tx = fdb.transaction(['finals', 'kv'], 'readwrite');
      for (const f of src.finals || []) {
        if (!f || typeof f.wsId !== 'string' || f.finalVersion == null) continue;
        if (have.has(JSON.stringify([f.wsId, f.finalVersion]))) continue;
        tx.objectStore('finals').put(f); res.finals += 1;
      }
      for (const [k, v] of src.kv || []) if (typeof k === 'string' && !SKIP_KV.test(k) && !haveKv.has(k)) { tx.objectStore('kv').put(v, k); res.kv += 1; }
      await done(tx);
    } finally { fdb.close(); }
  }
  return res;
}
