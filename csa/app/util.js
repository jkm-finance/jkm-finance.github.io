// Small pure helpers shared by browser and Node tests. No DOM access here.

export function uuid() {
  return globalThis.crypto.randomUUID();
}

// Tab state only (sessionStorage): a blocked or full storage must never stop the app.
export const ss = {
  get(k) { try { return globalThis.sessionStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { globalThis.sessionStorage.setItem(k, v); } catch { /* tab state only */ } },
  del(k) { try { globalThis.sessionStorage.removeItem(k); } catch { /* tab state only */ } },
};

export function nowISO() {
  return new Date().toISOString();
}

export function clone(v) {
  return v === undefined ? undefined : JSON.parse(JSON.stringify(v));
}

// Deterministic JSON: object keys sorted, no whitespace. Used for checksums and hashes.
export function canonicalJSON(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v === undefined ? null : v);
  if (Array.isArray(v)) return '[' + v.map(canonicalJSON).join(',') + ']';
  const keys = Object.keys(v).filter((k) => v[k] !== undefined).sort();
  return '{' + keys.map((k) => JSON.stringify(k) + ':' + canonicalJSON(v[k])).join(',') + '}';
}

export async function sha256Hex(text) {
  const buf = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashOf(value) {
  return 'sha256:' + (await sha256Hex(canonicalJSON(value)));
}

// Trim and unify line endings so that equal text compares equal across PCs.
export function normText(s) {
  if (s === null || s === undefined) return '';
  return String(s).replace(/\r\n?/g, '\n').trim();
}

export function isISODate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

export function todayLocal() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// Hotel name for file names only (never for identification).
export function fileSafe(s, max = 40) {
  const t = String(s || '').replace(/[\\/:*?"<>|\s]+/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '');
  return (t || 'hotel').slice(0, max);
}

// Evidence text -> folder/file paths and web links, one per line (SPEC §5.2, proposal ⑦).
// A web page cannot open L:\ or \\server paths, so the screen offers "copy path" for them.
// Windows paths may contain spaces, so a path runs to the end of its line.
export function pathsIn(text, max = 10) {
  const out = [];
  for (const raw of String(text || '').split(/\r?\n/)) {
    const m = /([A-Za-z]:\\[^\t"<>|]*|\\\\[^\t"<>|]+|https?:\/\/[^\s"<>]+)/.exec(raw);
    if (!m) continue;
    const p = m[1].trim().replace(/[)\].,;]+$/, '');
    const url = /^https?:\/\//i.test(p);
    if (p.length > 3 && !out.some((o) => o.text === p)) out.push({ text: p, url });
    if (out.length >= max) break;
  }
  return out;
}
