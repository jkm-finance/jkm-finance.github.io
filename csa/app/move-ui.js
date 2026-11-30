// move.html (old address: send) and migrate.html (new address: receive). See transfer.js.
import { dumpAll, summarize, signature, isMove, applyMove } from './transfer.js';
import { NEW_BASE, OLD_ORIGIN } from './host.js';

const NEW_ORIGIN = new URL(NEW_BASE).origin;
const ROLE = document.body.dataset.role;   // 'send' | 'receive'
const T = {
  ko: {
    sTitle: 'CSA — 새 주소(이메일 인증)로 데이터 옮기기', rTitle: 'CSA — 예전 주소의 데이터 받기',
    none: '이 PC(브라우저)에는 예전 주소에 저장된 CSA 데이터가 없습니다. 새 주소로 바로 가시면 됩니다.',
    have: '이 PC(브라우저)에 예전 주소로 저장된 작업공간이 있습니다. 새 주소에서는 자동으로 보이지 않으니 아래 버튼으로 옮겨 주세요. 먼저 같은 브라우저에서 새 주소에 한 번 로그인(이메일 코드)해 두면 가장 매끄럽습니다.',
    list: '옮길 작업공간', finals: '저장된 최종 결과 {n}개', move: '새 주소로 데이터 옮기기', save: '이동 파일로 저장', go: '새 주소로 가기',
    moving: '새 주소 창에서 데이터를 받는 중입니다…', popup: '새 창이 열리지 않았습니다. 팝업 차단을 풀거나, 「이동 파일로 저장」 후 새 주소의 migrate 화면에서 불러오세요.',
    slow: '새 창에서 데이터를 받지 못했습니다(이메일 인증 중 연결이 끊겼을 수 있습니다). 한 번 더 누르거나 「이동 파일로 저장」을 쓰세요.',
    done: '옮기기 완료 — 새 주소 창에서 CSA를 여세요.', failed: '옮기기에 실패했습니다: ', moved: '{n}에 이미 옮겼습니다. 다시 옮겨도 이미 있는 작업공간은 바뀌지 않습니다.',
    note: '예전 주소의 데이터는 지우지 않습니다. 옮긴 뒤에는 새 주소에서만 작업하세요(두 주소에서 따로 작업하면 내용이 갈라집니다). 자동 백업 폴더는 새 주소에서 한 번 다시 지정해 주세요.',
    wait: '예전 주소 창에서 데이터를 기다리는 중입니다…', load: '이동 파일 불러오기', open: 'CSA 열기',
    rDone: '받기 완료 — 추가 {a}개 · 이미 있어 그대로 둔 작업공간 {k}개 · 최종 결과 {f}개.', rIdle: '예전 주소(jkm-finance.github.io/csa/move.html)에서 「새 주소로 데이터 옮기기」를 누르거나, 이동 파일을 불러오세요.',
    bad: '이동 파일이 아닙니다.', invalid: '읽을 수 없는 작업공간 {n}개는 건너뛰었습니다.',
  },
  en: {
    sTitle: 'CSA — Move data to the new (email sign-in) address', rTitle: 'CSA — Receive data from the old address',
    none: 'No CSA data from the old address is stored in this browser. Just go to the new address.',
    have: 'This browser has workspaces saved at the old address. They do not appear at the new address automatically — move them with the button below. It goes most smoothly if you first sign in once at the new address (email code) in this browser.',
    list: 'Workspaces to move', finals: '{n} saved final results', move: 'Move my data to the new address', save: 'Save as move file', go: 'Go to the new address',
    moving: 'The new address window is receiving the data…', popup: 'The new window did not open. Allow pop-ups, or “Save as move file” and load it on the new address migrate page.',
    slow: 'The new window has not received the data (the email sign-in may have cut the link). Press it once more or use “Save as move file”.',
    done: 'Move complete — open CSA in the new address window.', failed: 'Move failed: ', moved: 'Already moved on {n}. Moving again does not change workspaces that are already there.',
    note: 'The data at the old address is not deleted. After moving, work only at the new address (working at both splits the content). Choose the auto-backup folder once more at the new address.',
    wait: 'Waiting for the data from the old address window…', load: 'Load a move file', open: 'Open CSA',
    rDone: 'Received — {a} added · {k} already here and kept · {f} final results.', rIdle: 'At the old address (jkm-finance.github.io/csa/move.html) press “Move my data to the new address”, or load a move file.',
    bad: 'This is not a move file.', invalid: '{n} unreadable workspaces were skipped.',
  },
  ja: {
    sTitle: 'CSA — 新アドレス（メール認証）へデータを移す', rTitle: 'CSA — 旧アドレスのデータを受け取る',
    none: 'このPC（ブラウザ）には旧アドレスで保存したCSAデータがありません。新アドレスへそのまま移動してください。',
    have: 'このPC（ブラウザ）に旧アドレスで保存したワークスペースがあります。新アドレスでは自動で表示されないため、下のボタンで移してください。先に同じブラウザで新アドレスに一度ログイン（メールコード）しておくとスムーズです。',
    list: '移すワークスペース', finals: '保存済みの最終結果 {n} 件', move: '新アドレスへデータを移す', save: '移行ファイルとして保存', go: '新アドレスへ移動',
    moving: '新アドレスのウィンドウでデータを受け取っています…', popup: '新しいウィンドウが開きませんでした。ポップアップを許可するか、「移行ファイルとして保存」して新アドレスの migrate 画面で読み込んでください。',
    slow: '新しいウィンドウでデータを受け取れていません（メール認証で接続が切れた可能性があります）。もう一度押すか「移行ファイルとして保存」を使ってください。',
    done: '移行完了 — 新アドレスのウィンドウで CSA を開いてください。', failed: '移行に失敗しました: ', moved: '{n} に移行済みです。もう一度移しても、すでにあるワークスペースは変わりません。',
    note: '旧アドレスのデータは削除しません。移した後は新アドレスだけで作業してください（両方で作業すると内容が分かれます）。自動バックアップフォルダーは新アドレスでもう一度指定してください。',
    wait: '旧アドレスのウィンドウからのデータを待っています…', load: '移行ファイルを読み込む', open: 'CSA を開く',
    rDone: '受け取り完了 — 追加 {a} 件・既存のため維持 {k} 件・最終結果 {f} 件。', rIdle: '旧アドレス（jkm-finance.github.io/csa/move.html）で「新アドレスへデータを移す」を押すか、移行ファイルを読み込んでください。',
    bad: '移行ファイルではありません。', invalid: '読めないワークスペース {n} 件はスキップしました。',
  },
};
let lang = (() => { try { const l = localStorage.getItem('jkmcsa.lang'); if (T[l]) return l; } catch { /* default */ } const n = (navigator.language || 'ko').slice(0, 2); return T[n] ? n : 'ko'; })();
const tr = (k, v = {}) => Object.keys(v).reduce((s, n) => s.split('{' + n + '}').join(v[n]), T[lang][k]);
const $ = (id) => document.getElementById(id);
const el = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) { if (k === 'text') e.textContent = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v); } kids.flat().forEach((c) => c && e.appendChild(c)); return e; };
function status(cls, text) { const s = $('status'); s.className = 'st ' + cls; s.textContent = text; }

// ---- old address: send ----
let dump = null, win = null, sent = false;
function stamp() { const n = new Date(), p = (x) => String(x).padStart(2, '0'); return `${n.getFullYear()}-${p(n.getMonth() + 1)}-${p(n.getDate())}_${p(n.getHours())}${p(n.getMinutes())}`; }
function saveFile() {
  const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(dump)], { type: 'application/json' })), download: 'CSA_move_' + stamp() + '.json' });
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
function move() {
  sent = false; win = window.open(NEW_BASE + 'migrate.html', 'csa_move');
  if (!win) { status('bad', tr('popup')); return; }
  status('', tr('moving'));
  setTimeout(() => { if (!sent) status('bad', tr('slow')); }, 90000);
}
function renderSend() {
  const sm = summarize(dump), main = $('main'); main.textContent = '';
  if (!sm.ws.length && !sm.finals) {
    main.append(el('div', { class: 'st', text: tr('none') }), el('a', { class: 'btn', href: NEW_BASE, text: tr('go') }));
  } else {
    let mv = null; try { mv = JSON.parse(localStorage.getItem('jkmcsa.movedTo') || 'null'); } catch { /* none */ }
    main.append(el('div', { class: 'st', text: tr('have') }), el('div', { class: 'st', text: tr('list') }),
      el('ul', {}, sm.ws.map((w) => el('li', { text: `${w.hotel} · ${w.type === 'focus' ? 'Focus' : 'Full'} · ${w.year}` }))),
      sm.finals ? el('div', { class: 'st', text: tr('finals', { n: sm.finals }) }) : null,
      mv && mv.t ? el('div', { class: 'st ok', text: tr('moved', { n: new Date(mv.t).toLocaleString() }) }) : null,
      el('button', { class: 'btn', id: 'move', text: tr('move'), onclick: move }),
      el('button', { class: 'btn o', id: 'save', text: tr('save'), onclick: saveFile }),
      el('a', { class: 'btn o', href: NEW_BASE, text: tr('go') }));
  }
  main.append(el('div', { class: 'st', id: 'status' }));
}
window.addEventListener('message', (e) => {
  const d = e.data; if (!d || typeof d !== 'object') return;
  if (ROLE === 'send') {
    if (e.origin !== NEW_ORIGIN || !win || e.source !== win) return;
    if (d.type === 'csa-move-ready' && !sent) { sent = true; win.postMessage({ type: 'csa-move-data', payload: dump }, NEW_ORIGIN); }
    else if (d.type === 'csa-move-done') {
      try { localStorage.setItem('jkmcsa.movedTo', JSON.stringify({ t: Date.now(), to: NEW_BASE, sig: signature(dump), res: d.res })); } catch { /* shown anyway */ }
      status('ok', '✔ ' + tr('done'));
    } else if (d.type === 'csa-move-failed') { sent = false; status('bad', tr('failed') + (d.error || '')); }
  } else if (e.origin === OLD_ORIGIN && e.source === window.opener && d.type === 'csa-move-data') {
    receive(d.payload).then((res) => window.opener.postMessage({ type: 'csa-move-done', res }, OLD_ORIGIN),
      (err) => window.opener.postMessage({ type: 'csa-move-failed', error: String((err && err.message) || err) }, OLD_ORIGIN));
  }
});

// ---- new address: receive ----
async function receive(payload) {
  if (!isMove(payload)) { status('bad', tr('bad')); throw new Error('not a move file'); }
  const res = await applyMove(payload);
  status('ok', '✔ ' + tr('rDone', { a: res.added.length, k: res.kept.length, f: res.finals }) + (res.invalid ? ' ' + tr('invalid', { n: res.invalid }) : ''));
  return res;
}
function renderReceive() {
  const main = $('main'); main.textContent = '';
  const file = el('input', { type: 'file', accept: '.json,application/json', id: 'movefile', class: 'hid' });
  file.addEventListener('change', () => {
    const f = file.files && file.files[0]; file.value = ''; if (!f) return;
    f.text().then((s) => receive(JSON.parse(s))).catch((err) => status('bad', tr('failed') + ((err && err.message) || err)));
  });
  main.append(el('div', { class: 'st', id: 'status', text: window.opener ? tr('wait') : tr('rIdle') }),
    file, el('button', { class: 'btn o', text: tr('load'), onclick: () => file.click() }), el('a', { class: 'btn', href: './', text: tr('open') }));
}

function render() {
  document.documentElement.lang = lang;
  $('t-title').textContent = tr(ROLE === 'send' ? 'sTitle' : 'rTitle');
  $('t-note').textContent = tr('note');
  const a = $('newlink'); a.href = NEW_BASE; a.textContent = NEW_BASE;
  if (ROLE === 'send') { if (dump) renderSend(); } else renderReceive();
}
document.querySelectorAll('.langs button').forEach((b) => b.addEventListener('click', () => { lang = b.dataset.l; render(); }));
if (ROLE === 'send') {
  if (location.origin === NEW_ORIGIN) location.replace(NEW_BASE);
  render();
  dumpAll().then((d) => { dump = d; render(); }, (err) => { $('main').textContent = tr('failed') + ((err && err.message) || err); });
} else {
  render();
  if (window.opener) { try { window.opener.postMessage({ type: 'csa-move-ready' }, OLD_ORIGIN); } catch { /* opened directly */ } }
}
