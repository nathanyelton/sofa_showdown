'use strict';
/* The pack editor (editor.html): make your own packs of quiz questions, Described Badly films, music songs and pictures.
   serve.py saves each pack as a .json file in the packs folder; the game and the admin page read them from there.
   The built-in packs can't be changed here, but their items can be copied into your packs, or hidden from games. */
const C = window.SofaConfig, K = C.PACK_KINDS;
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const xmas = () => { try { return (JSON.parse(localStorage.getItem('sofa_settings')) || {}).theme === 'christmas'; } catch { return false; } };
const plural = (n, kind) => `${n} ${n === 1 ? K[kind].one : K[kind].many}`;
const clone = x => JSON.parse(JSON.stringify(x));
const PAGE = 150;   // rows shown at once (more on request)
document.body.classList.toggle('xmas', xmas());

// ---------------- Built-in packs (read only) ----------------
const BUILTINS = [
  { key: 'general', kind: 'questions', name: 'General questions', items: () => window.BUILTIN_QUESTIONS },
  { key: 'xmas', kind: 'questions', name: '🎄 Christmas questions', items: () => window.CHRISTMAS_QUESTIONS },
  { key: 'films', kind: 'films', name: 'Described Badly films', items: () => window.DESCRIBED_BADLY },
  { key: 'xfilms', kind: 'films', name: '🎄 Christmas films', items: () => window.DESCRIBED_BADLY_XMAS },
  { key: 'songs', kind: 'songs', name: 'Songs', items: () => window.MUSIC_SONGS },
  { key: 'xsongs', kind: 'songs', name: '🎄 Christmas songs', items: () => window.CHRISTMAS_SONGS },
  ...Object.entries(C.PICTURE_SETS).filter(([k]) => k !== 'mine')
    .map(([k, s]) => ({ key: 'pic-' + k, kind: 'pictures', name: s.label + ' pictures', items: () => (window.PICTURES || {})[k] })),
].map(b => ({ ...b, list: (b.items() || []).map(i => C.cleanItem(b.kind, i)) }));

// ---------------- State ----------------
let server = null;            // { ok } once the packs have been loaded
let packs = [], hidden = {};  // your packs; hidden built-in items: {kind: [itemKey]}
let view = null;              // null (start page) | {pack: id} | {builtin: key}
let draft = null, dirty = false;   // the pack being edited, and whether it has unsaved changes
let filter = '', limit = PAGE, picks = new Set();

// ---------------- Server ----------------
async function api(method, path, body) {
  const res = await fetch('api/' + path, { method, cache: 'no-store',
    headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  let j = {}; try { j = await res.json(); } catch {}
  if (!res.ok) throw new Error(j.error || `the server said ${res.status}`);
  return j;
}
async function loadPacks() {
  const r = await C.loadPacks();
  server = { ok: r.ok }; packs = r.packs; hidden = r.hidden;
}
/** Tell the game and the admin page (other tabs) that the packs changed. */
const notify = () => { try { localStorage.setItem('sofa_packsChanged', String(Date.now())); } catch {} };
const NO_SERVER = `<div class="warnbox"><b>Packs can’t be saved right now.</b> The game’s server isn’t running, or it’s an older version from before
  the pack editor. Double-click <b>Stop Sofa Showdown</b> in the game folder, then <b>Start Sofa Showdown</b>, and reload this page.</div>`;

let statusTimer;
function setStatus(text, cls = '', fade = false) {
  const el = $('#status'); el.textContent = text; el.className = cls;
  clearTimeout(statusTimer); if (fade) statusTimer = setTimeout(() => { if (!dirty) el.textContent = ''; }, 2500);
}
function markDirty() { if (!dirty) { dirty = true; setStatus('● Unsaved changes', 'dirty'); } }

function slug(name) {
  const base = String(name).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'pack';
  let id = base === 'hidden' ? 'hidden-pack' : base, n = 2;
  while (packs.some(p => p.id === id)) id = `${base}-${n++}`;
  return id;
}
async function savePack(p) {
  const clean = C.cleanPack(p); delete clean.id;
  await api('PUT', 'packs/' + p.id, clean);
  const saved = { ...clean, id: p.id }, i = packs.findIndex(x => x.id === p.id);
  if (i >= 0) packs[i] = saved; else packs.push(saved);
  packs.sort((a, b) => a.name.localeCompare(b.name));
  notify();
  return saved;
}
/** Make a new pack on the server and open it. */
async function createPack(name, kind, items = [], extra = {}) {
  if (!server.ok) { alert('Packs can’t be saved until the game’s server is restarted (see the message on this page).'); return null; }
  try {
    const p = await savePack({ sofaShowdownPack: 1, kind, name: name.trim() || 'My pack', items, id: slug(name), ...extra });
    open({ pack: p.id }, true);
    return p;
  } catch (e) { alert('Couldn’t create the pack: ' + e.message); return null; }
}

// ---------------- Navigation ----------------
function open(v, force = false) {
  if (!force && dirty && !confirm(`“${draft.name}” has unsaved changes. Leave it without saving them?`)) return false;
  dirty = false; setStatus('');
  view = v; filter = ''; limit = PAGE; picks = new Set();
  const p = v && v.pack && packs.find(x => x.id === v.pack);
  if (v && v.pack && !p) view = null;
  draft = p ? clone(p) : null;
  history.replaceState(null, '', view ? '#' + (view.pack ? 'pack=' + view.pack : 'builtin=' + view.builtin) : location.pathname);
  renderSide(); render();
  window.scrollTo(0, 0);
  return true;
}
function fromHash() {
  const m = /^#(pack|builtin)=(.+)$/.exec(location.hash);
  return m ? { [m[1]]: decodeURIComponent(m[2]) } : null;
}

// ---------------- Side bar ----------------
function renderSide() {
  $('#myPacks').innerHTML = packs.length ? packs.map(p => {
    const it = draft && draft.id === p.id ? draft : p;
    return `<button data-pack="${esc(p.id)}" class="${view && view.pack === p.id ? 'on' : ''}">${K[p.kind].icon} <span>${esc(it.name)}</span>
      <span class="n">${C.usableItems(it).length}</span></button>`;
  }).join('') : `<div class="empty">${server && server.ok ? 'None yet. Make one with “New pack”.' : server ? 'Can’t load them (see the message).' : 'Loading…'}</div>`;
  $('#builtins').innerHTML = BUILTINS.map(b => {
    const h = new Set(hidden[b.kind] || []), nh = b.list.filter(i => h.has(C.itemKey(b.kind, i))).length;
    return `<button data-builtin="${b.key}" class="${view && view.builtin === b.key ? 'on' : ''}">${K[b.kind].icon} <span>${esc(b.name)}</span>
      <span class="n">${b.list.length}${nh ? ` · ${nh} 🙈` : ''}</span></button>`;
  }).join('');
}
document.addEventListener('click', e => {
  const b = e.target.closest('aside [data-pack], aside [data-builtin]'); if (!b) return;
  open(b.dataset.pack ? { pack: b.dataset.pack } : { builtin: b.dataset.builtin });
});

// ---------------- Main view ----------------
function render() {
  if (!view) return renderStart();
  if (view.builtin) return renderBuiltin(BUILTINS.find(b => b.key === view.builtin) || BUILTINS[0]);
  renderPack();
}

function renderStart() {
  let legacy = []; try { legacy = JSON.parse(localStorage.getItem('sofa_custom')) || []; } catch {}
  $('#view').innerHTML = `
    ${server && !server.ok ? NO_SERVER : ''}
    <div class="welcome">
      <h2>Question packs</h2>
      <p class="sub">Make your own packs of questions for the game: family in-jokes, a birthday special, your favourite songs.
        Pick what kind of pack to make:</p>
      <div class="kinds">${Object.entries(K).map(([k, d]) => `<button data-kind="${k}"><b>${d.icon} ${esc(d.label)}</b><span>${esc(d.about)}</span></button>`).join('')}</div>
      ${legacy.length ? `<div class="warnbox" style="margin-top:14px">The lobby has a pack loaded from a file (${legacy.length} questions).
        <button class="ghost" id="fromLegacy" style="margin-left:6px">Make it into a pack here</button></div>` : ''}
      <h2 style="margin-top:22px;font-size:1.1rem">Using your packs in the game</h2>
      <ul class="sub">
        <li>On the <a href="admin.html" target="sofa-admin" style="color:var(--gold)">Game admin</a> page, pick a pack for a round in the
          <b>Pack</b> column: quiz questions for question rounds, films for Described Badly, songs for music rounds, and pictures for picture rounds.</li>
        <li>A question pack can also be picked for the whole game in the lobby, under <b>Questions from</b>.</li>
        <li>Packs are saved as files in the <b>packs</b> folder next to the game. Back that folder up, or copy it to another computer.</li>
        <li>Don’t like a built-in question? Open its pack on the left and hide it, so it never comes up.</li>
      </ul>
    </div>`;
  $('#view').querySelectorAll('[data-kind]').forEach(b => b.onclick = () => newPackDialog(b.dataset.kind));
  const lg = $('#fromLegacy');
  if (lg) lg.onclick = () => createPack('Pack from a file', 'questions', legacy.map(q => [q.cat, q.q, q.correct, ...(q.wrong || [])]));
}

// ---- Your pack ----
const rowsOf = (items, kind) => {
  const f = filter.trim().toLowerCase();
  const idx = items.map((_, i) => i);
  return f ? idx.filter(i => items[i].join(' ').toLowerCase().includes(f)) : idx;
};
function renderPack() {
  const k = K[draft.kind];
  $('#view').innerHTML = `
    ${server.ok ? '' : NO_SERVER}
    <div class="namebar">
      <input class="pname" id="pname" maxlength="60" value="${esc(draft.name)}" aria-label="Pack name">
      <span class="kind">${k.icon} ${esc(k.label)}</span>
    </div>
    <p class="sub">${esc(k.about)}</p>
    ${draft.kind === 'pictures' ? `<label class="row" style="margin-bottom:6px">Question on screen
      <input id="pask" maxlength="80" style="flex:1;max-width:26em" value="${esc(draft.ask || '')}" placeholder="${esc(C.PICTURE_SETS.mine.ask)}"></label>` : ''}
    <div class="toolbar">
      <input class="search" id="search" type="search" placeholder="Search this pack…" value="${esc(filter)}">
      <button id="addRow">＋ Add a ${esc(k.one)}</button>
      <button class="ghost" id="pasteRows" title="Add many at once, copied from a spreadsheet">📋 Paste rows…</button>
      ${draft.kind === 'songs' ? '<button class="ghost" id="checkAll">🍎 Check on Apple Music</button>' : ''}
      <button id="saveBtn" ${server.ok ? '' : 'disabled'}>💾 Save</button>
      <button class="icon" id="dlBtn" title="Download a copy of this pack">⬇</button>
      <button class="icon danger" id="delPack" title="Delete this pack" ${server.ok ? '' : 'disabled'}>🗑</button>
    </div>
    <div class="counts" id="counts"></div>
    <div class="packwarn" id="packwarn"></div>
    <div class="tablewrap"><table>
      <thead><tr><th></th>${k.cols.map(c => `<th>${esc(c.label)}</th>`).join('')}<th>Status</th><th></th></tr></thead>
      <tbody id="rows"></tbody></table></div>
    <div class="more" id="more"></div>`;
  $('#pname').oninput = e => { draft.name = e.target.value; markDirty(); renderSide(); };
  if ($('#pask')) $('#pask').oninput = e => { draft.ask = e.target.value; markDirty(); };
  $('#search').oninput = e => { filter = e.target.value; limit = PAGE; renderRows(); };
  $('#addRow').onclick = addRow;
  $('#pasteRows').onclick = pasteDialog;
  $('#saveBtn').onclick = save;
  $('#dlBtn').onclick = () => download(draft);
  $('#delPack').onclick = deletePack;
  if ($('#checkAll')) $('#checkAll').onclick = () => { draft.items.forEach(it => queueSong(it)); updateCounts(); };
  const tb = $('#rows');
  tb.addEventListener('input', onCellInput);
  tb.addEventListener('change', onCellChange);
  tb.addEventListener('click', onRowClick);
  tb.addEventListener('error', e => { if (e.target.classList.contains('thumb')) { e.target.classList.add('broken'); broken.add(e.target.dataset.p); updateStatus(+e.target.closest('tr').dataset.i); } }, true);
  renderRows();
}

function cellHTML(i, j) {
  const c = K[draft.kind].cols[j], v = draft.items[i][j] ?? '';
  const a = `data-j="${j}" aria-label="${esc(c.label)}"`;
  if (c.options) return `<td class="w-lvl"><select ${a}>${['', ...c.options].map(o => `<option value="${o}" ${o === v ? 'selected' : ''}>${o || '…'}</option>`).join('')}</select></td>`;
  if (c.pic) return `<td class="wide"><div class="picell">${thumbHTML(v)}
      <input ${a} value="${esc(v)}" placeholder="Find one with 🔍, or paste a web address">
      <button class="icon" data-act="find" title="Find a picture">🔍</button></div></td>`;
  if (c.wide) return `<td class="wide"><textarea ${a} rows="1" placeholder="${esc(c.ph || '')}">${esc(v)}</textarea></td>`;
  return `<td class="${c.num ? 'w-y' : ''}"><input ${a} value="${esc(v)}" ${c.num ? 'inputmode="numeric" maxlength="4"' : ''} class="${c.right ? 'right' : ''}" placeholder="${esc(c.ph || '')}"></td>`;
}
const thumbHTML = p => p ? `<img class="thumb" loading="lazy" alt="" data-p="${esc(p)}" src="${esc(C.pictureURL(p, 160))}" title="Click to see it bigger">` : '<span class="thumb"></span>';
function rowHTML(i) {
  const k = K[draft.kind];
  return `<tr data-i="${i}"><td class="num">${i + 1}</td>${k.cols.map((_, j) => cellHTML(i, j)).join('')}
    <td class="st" id="st-${i}">${statusHTML(i)}</td>
    <td class="acts">${draft.kind === 'songs' ? '<button class="icon" data-act="play" title="Play the clip the game will use">▶</button> ' : ''}<button class="icon danger" data-act="del" title="Delete">✕</button></td></tr>`;
}
function renderRows() {
  findDups();   // before drawing, so repeated rows show it
  const idx = rowsOf(draft.items), shown = idx.slice(0, limit);
  $('#rows').innerHTML = shown.length ? shown.map(rowHTML).join('')
    : `<tr><td colspan="9" class="small" style="padding:14px 6px">${draft.items.length ? 'Nothing matches that search.' : `No ${esc(K[draft.kind].many)} yet. Add one, paste some from a spreadsheet, or copy some from a built-in pack on the left.`}</td></tr>`;
  $('#more').innerHTML = idx.length > shown.length ? `Showing ${shown.length} of ${idx.length}. <button class="ghost" id="moreBtn">Show more</button>` : '';
  if ($('#moreBtn')) $('#moreBtn').onclick = () => { limit += PAGE; renderRows(); };
  $('#rows').querySelectorAll('textarea').forEach(fit);
  updateCounts();
}
const fit = ta => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight + 2, 200) + 'px'; };

// row problems, duplicates and (for songs) the Apple Music check
const broken = new Set();   // pictures that failed to load
let dupOf = new Map();
function findDups() {
  const first = new Map(); dupOf = new Map();
  draft.items.forEach((it, i) => {
    if (C.itemProblem(draft.kind, it)) return;
    const key = C.itemKey(draft.kind, it);
    if (first.has(key)) dupOf.set(i, first.get(key)); else first.set(key, i);
  });
}
const blank = it => it.every(v => String(v).trim() === '');
function statusHTML(i) {
  const it = draft.items[i]; if (!it) return '';
  if (blank(it)) return '<span class="wait">New: fill it in</span>';
  const prob = C.itemProblem(draft.kind, it);
  if (prob) return `<span class="bad">⚠ ${esc(prob)}</span>`;
  const noClip = draft.kind === 'songs' && songState(it).s === 'none';
  let out = dupOf.has(i) ? `<span class="warn">⚠ Same as row ${dupOf.get(i) + 1}</span>` : noClip ? '' : '<span class="ok">✓ Ready</span>';
  if (draft.kind === 'songs') out += appleHTML(it);
  if (draft.kind === 'pictures' && broken.has(it[2])) out += '<span class="bad apple">⚠ The picture won’t load: check the name or address</span>';
  return out;
}
function updateStatus(i) { const el = document.getElementById('st-' + i); if (el) el.innerHTML = statusHTML(i); }
function updateCounts() {
  if (!draft || !$('#counts')) return;
  findDups();
  const kind = draft.kind, items = draft.items.filter(it => !blank(it)), ok = items.filter(it => !C.itemProblem(kind, it));
  const todo = items.length - ok.length;
  let txt = `<b>${ok.length}</b> ready to play${todo ? ` · <b>${todo}</b> to finish (the game skips them until they are)` : ''}${dupOf.size ? ` · <b>${dupOf.size}</b> repeated` : ''}`;
  if (kind === 'songs') {
    const st = ok.map(it => songState(it).s), n = s => st.filter(x => x === s).length;
    const waiting = n('queued') + n('checking');
    txt += ` · 🍎 <b>${n('ok')}</b> on Apple Music${n('none') ? ` · <b>${n('none')}</b> not found` : ''}${waiting ? ` · checking ${waiting}…` : ''}${n('') ? ` · ${n('')} not checked yet` : ''}`;
  }
  $('#counts').innerHTML = txt;
  const distinct = i => new Set(ok.map(it => String(it[i]).toLowerCase())).size;
  const warn = kind === 'films' && ok.length < 4 ? 'A Described Badly round needs at least 4 films (the wrong answers are the other films).'
    : kind === 'songs' && ok.length < 4 ? 'A music round needs at least 4 songs.'
    : kind === 'songs' && distinct(1) < 4 ? '“Who Sings It?” needs songs by at least 4 different artists.'
    : kind === 'pictures' && distinct(0) < 4 ? 'A picture round needs at least 4 different answers.' : '';
  $('#packwarn').textContent = warn ? '⚠ ' + warn : '';
  renderSideCount();
}
function renderSideCount() { const n = document.querySelector(`aside [data-pack="${CSS.escape(draft.id)}"] .n`); if (n) n.textContent = C.usableItems(draft).length; }

function onCellInput(e) {
  const tr = e.target.closest('tr[data-i]'); if (!tr || e.target.dataset.j == null) return;
  const i = +tr.dataset.i, j = +e.target.dataset.j;
  draft.items[i][j] = e.target.value;
  if (e.target.tagName === 'TEXTAREA') fit(e.target);
  if (K[draft.kind].cols[j].pic) refreshThumb(tr, e.target.value);
  markDirty(); updateCounts(); updateStatus(i);
}
let thumbTimer;
function refreshThumb(tr, p) {
  clearTimeout(thumbTimer);
  thumbTimer = setTimeout(() => { const old = tr.querySelector('.thumb'); old.outerHTML = thumbHTML(p.trim()); }, 600);
}
function onCellChange(e) {
  const tr = e.target.closest('tr[data-i]'); if (!tr) return;
  if (e.target.tagName === 'SELECT') onCellInput(e);
  if (draft.kind === 'songs') { const it = draft.items[+tr.dataset.i]; if (!C.itemProblem('songs', it)) queueSong(it, true); }   // check a new or changed song straight away
}
function onRowClick(e) {
  const b = e.target.closest('[data-act]'), tr = e.target.closest('tr[data-i]');
  if (e.target.classList.contains('thumb') && !e.target.classList.contains('broken') && e.target.src) return showBig(e.target.dataset.p);
  if (!b || !tr) return;
  const i = +tr.dataset.i;
  if (b.dataset.act === 'del') {
    const it = draft.items[i];
    if (!blank(it) && !confirm(`Delete this ${K[draft.kind].one}?\n\n${it.filter(Boolean).slice(0, 3).join(' · ')}`)) return;
    draft.items.splice(i, 1); markDirty(); renderRows();
  }
  if (b.dataset.act === 'find') findPicture(i);
  if (b.dataset.act === 'play') playSong(draft.items[i], b);
}
function addRow() {
  draft.items.push(C.cleanItem(draft.kind, []));
  filter = ''; $('#search').value = ''; limit = Math.max(limit, draft.items.length);
  markDirty(); renderRows();
  const tr = $(`#rows tr[data-i="${draft.items.length - 1}"]`);
  tr.scrollIntoView({ block: 'center' }); tr.querySelector('input, textarea, select').focus(); tr.classList.add('flash');
}

async function save() {
  if (!draft || !server.ok) return;
  $('#saveBtn').disabled = true; setStatus('Saving…');
  try {
    const before = draft.items.length, saved = await savePack(draft);
    dirty = false;
    const todo = saved.items.filter(it => C.itemProblem(saved.kind, it)).length;
    setStatus(todo ? `✓ Saved (${plural(todo, saved.kind)} still to finish)` : '✓ Saved', 'ok', !todo);
    draft = clone(saved);
    if (saved.items.length !== before) renderRows();   // empty rows were dropped
    renderSide();
  } catch (e) { setStatus('✕ Not saved: ' + e.message, 'err'); }
  finally { $('#saveBtn').disabled = false; }
}
async function deletePack() {
  if (!confirm(`Delete the pack “${draft.name}” and all its ${K[draft.kind].many}? This can’t be undone (download a copy first with ⬇ if you might want it back).`)) return;
  try {
    await api('DELETE', 'packs/' + draft.id);
    packs = packs.filter(p => p.id !== draft.id); notify();
    open(null, true); setStatus('Pack deleted', 'ok', true);
  } catch (e) { alert('Couldn’t delete it: ' + e.message); }
}
function download(p) {
  const out = C.cleanPack(p); delete out.id;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' }));
  a.download = (out.name.replace(/[^\w\- ]+/g, '').trim() || 'pack') + '.sofa-pack.json';
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------------- Songs: is there a clip on Apple Music? ----------------
// Uses the game's own search (SofaConfig.findPreview), so a song that passes here will play in the game.
// Apple allows about 20 searches a minute, so checks are queued and spaced out. Results are remembered in this browser.
const CHECKS_KEY = 'sofa_songChecks', GAP = 3200;
let checks = {}; try { checks = JSON.parse(localStorage.getItem(CHECKS_KEY)) || {}; } catch {}
const live = {};   // in progress: key -> 'queued' | 'checking'
const songKey = it => (String(it[0]).trim() + '|' + String(it[1]).trim()).toLowerCase();
const songState = it => { const k = songKey(it); return live[k] ? { s: live[k] } : checks[k] || { s: '' }; };
let queue = [], pumping = false, lastAt = 0;
function queueSong(it, first = false) {
  if (C.itemProblem('songs', it)) return;
  const k = songKey(it), c = checks[k];
  if (live[k] || (c && (c.s === 'ok' || c.s === 'none') && !first)) return;   // already known (changing a song checks it again)
  if (c && first && c.y === Number(it[2]) && c.s !== 'error') return;      // unchanged
  const job = { k, t: String(it[0]).trim(), a: String(it[1]).trim(), y: Number(it[2]) };
  queue = queue.filter(q => q.k !== k); first ? queue.unshift(job) : queue.push(job);
  live[k] = 'queued'; refreshSong(k); pump();
}
async function pump() {
  if (pumping) return; pumping = true;
  while (queue.length) {
    const wait = lastAt + GAP - Date.now(); if (wait > 0) await new Promise(r => setTimeout(r, wait));
    const job = queue.shift(); if (!job) break;
    live[job.k] = 'checking'; refreshSong(job.k);
    lastAt = Date.now();
    try {
      const hit = await C.findPreview(job);
      checks[job.k] = hit ? { s: 'ok', y: job.y, url: hit.url, year: hit.year, track: hit.track, artist: hit.artist } : { s: 'none', y: job.y };
    } catch (e) {
      const busy = /busy/.test(e.message);
      checks[job.k] = { s: 'error', msg: busy ? 'Apple Music is busy: trying again in a minute' : 'Couldn’t reach Apple Music (no internet?)' };
      if (busy) { queue.unshift(job); lastAt = Date.now() + 60000; }
    }
    delete live[job.k];
    if (queue.some(q => q.k === job.k)) live[job.k] = 'queued';
    try { localStorage.setItem(CHECKS_KEY, JSON.stringify(Object.fromEntries(Object.entries(checks).filter(([, v]) => v.s !== 'error').slice(-5000)))); } catch {}
    refreshSong(job.k);
  }
  pumping = false;
}
function refreshSong(k) {
  if (!draft || draft.kind !== 'songs') return;
  draft.items.forEach((it, i) => { if (songKey(it) === k) updateStatus(i); });
  updateCounts();
}
function appleHTML(it) {
  const c = songState(it);
  switch (c.s) {
    case 'queued': return '<span class="apple wait">🍎 Waiting to check…</span>';
    case 'checking': return '<span class="apple wait">🍎 Checking Apple Music…</span>';
    case 'ok': {
      const off = c.year && Math.abs(c.year - Number(it[2])) > 1;
      return `<span class="apple ok" title="${esc(c.track + ' · ' + c.artist)}">🍎 On Apple Music</span>` +
        (off ? `<span class="apple warn">Apple’s nearest release is ${c.year}: is ${esc(it[2])} right?</span>` : '');
    }
    case 'none': return '<span class="apple bad">⚠ No clip on Apple Music, so the game will skip it. Check the spelling of the title and artist.</span>';
    case 'error': return `<span class="apple warn">🍎 ${esc(c.msg)}</span>`;
  }
  return '<span class="apple wait">🍎 Not checked yet</span>';
}
const player = new Audio();
let playingBtn = null;
player.onended = () => { if (playingBtn) playingBtn.textContent = '▶'; playingBtn = null; };
async function playSong(it, btn) {
  if (playingBtn) { player.pause(); const was = playingBtn; playingBtn.textContent = '▶'; playingBtn = null; if (was === btn) return; }
  if (C.itemProblem('songs', it)) return alert('Fill in the title, artist and year first.');
  let c = checks[songKey(it)];
  if (!c || c.s !== 'ok') {
    btn.textContent = '⏳';
    try { const hit = await C.findPreview({ t: String(it[0]), a: String(it[1]), y: Number(it[2]) });
          c = checks[songKey(it)] = hit ? { s: 'ok', y: Number(it[2]), url: hit.url, year: hit.year, track: hit.track, artist: hit.artist } : { s: 'none', y: Number(it[2]) }; }
    catch (e) { btn.textContent = '▶'; return alert('Couldn’t reach Apple Music: ' + e.message); }
    refreshSong(songKey(it));
    btn.textContent = '▶';
    if (c.s !== 'ok') return;
  }
  player.src = c.url; player.currentTime = 0;
  player.play().then(() => { playingBtn = btn; btn.textContent = '⏸'; }).catch(e => alert('Couldn’t play it: ' + e.message));
}

// ---------------- Pictures: find one on Wikipedia / Wikimedia Commons, or in the pictures folder ----------------
let ownPictures = null;
async function wikiSearch(q) {
  const get = async url => { const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status); return (await r.json()).query || {}; };
  const enc = encodeURIComponent;
  const [wiki, commons] = await Promise.all([
    get(`https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrsearch=${enc(q)}&gsrlimit=8&prop=pageimages&piprop=thumbnail|name&pithumbsize=300`).catch(() => ({})),
    get(`https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrsearch=${enc(q + ' filetype:bitmap')}&gsrlimit=30&prop=imageinfo&iiprop=url&iiurlwidth=300`).catch(() => ({})),
  ]);
  const byIndex = o => Object.values(o.pages || {}).sort((a, b) => a.index - b.index);
  return {
    wiki: byIndex(wiki).filter(p => p.pageimage && p.thumbnail).map(p => ({ p: p.pageimage, thumb: p.thumbnail.source, label: p.title })),
    commons: byIndex(commons).filter(p => p.imageinfo && p.imageinfo[0].thumburl).map(p => ({ p: p.title.replace(/^File:/, ''), thumb: p.imageinfo[0].thumburl, label: p.title.replace(/^File:/, '') })),
  };
}
async function findPicture(i) {
  const it = draft.items[i], dlg = $('#dlg');
  dlg.innerHTML = `<h3>🔍 Find a picture${it[0] ? ` of “${esc(it[0])}”` : ''}</h3>
    <p class="small" style="margin:0 0 10px">Pick one the players won’t find too easy: no names or captions in the picture.
      Wikipedia pictures load from the internet during the game.</p>
    <form class="row" id="fsForm"><input id="fsQ" style="flex:1" value="${esc(it[0] || '')}" placeholder="Search Wikipedia"><button>Search</button></form>
    <div class="pgrid" id="fsRes"></div>
    <div class="row" style="margin-top:12px"><input id="fsOwn" style="flex:1" placeholder="…or paste a web address of a picture, or a Wikimedia Commons file name" value="${esc(it[2] || '')}">
      <button class="ghost" id="fsUse">Use this</button></div>
    <div class="dfoot"><button class="ghost" id="fsClose">Cancel</button></div>`;
  const choose = p => {
    draft.items[i][2] = p; markDirty(); dlg.close();
    const tr = $(`#rows tr[data-i="${i}"]`);
    if (tr) { tr.querySelector('input[data-j="2"]').value = p; tr.querySelector('.thumb').outerHTML = thumbHTML(p); }
    updateCounts(); updateStatus(i);
  };
  const tile = x => `<button type="button" data-p="${esc(x.p)}"><img loading="lazy" src="${esc(x.thumb)}" alt=""><small>${esc(x.label)}</small></button>`;
  const search = async () => {
    const q = $('#fsQ').value.trim(); if (!q) return;
    $('#fsRes').innerHTML = '<p class="small">Searching…</p>';
    if (ownPictures == null) ownPictures = await C.listOwnPictures();
    const words = q.toLowerCase().split(/\s+/);
    const mine = ownPictures.filter(p => words.every(w => (p.a + ' ' + p.g).toLowerCase().includes(w))).map(p => ({ p: p.src, thumb: p.src, label: p.src.replace(/^pictures\//, '') }));
    const r = await wikiSearch(q);
    const part = (title, l) => l.length ? `<h4>${title}</h4>${l.map(tile).join('')}` : '';
    $('#fsRes').innerHTML = part('Your pictures folder', mine) + part('Main pictures of Wikipedia pages', r.wiki) + part('More on Wikimedia Commons', r.commons)
      || '<p class="small">Nothing found. Try other words, or check the internet connection.</p>';
  };
  $('#fsForm').onsubmit = e => { e.preventDefault(); search(); };
  $('#fsRes').onclick = e => { const b = e.target.closest('[data-p]'); if (b) choose(b.dataset.p); };
  $('#fsUse').onclick = () => { const v = $('#fsOwn').value.trim(); if (v) choose(v); };
  $('#fsClose').onclick = () => dlg.close();
  dlg.showModal(); $('#fsQ').select();
  if (it[0]) search();
}
function showBig(p) {
  const dlg = $('#dlg');
  dlg.innerHTML = `<div id="bigPic"><img src="${esc(C.pictureURL(p, 1280))}" alt=""></div><p class="small" style="word-break:break-all">${esc(p)}</p>
    <div class="dfoot"><button class="ghost" id="bigClose">Close</button></div>`;
  $('#bigClose').onclick = () => dlg.close(); dlg.showModal();
}

// ---------------- Adding many at once: paste from a spreadsheet, or import a file ----------------
/** Rows from pasted text: tab-separated (copied from a spreadsheet) or comma-separated with "quotes". */
function parseRows(text) {
  const lines = text.replace(/\r\n?/g, '\n').split('\n').filter(l => l.trim());
  const rows = [];
  for (const l of lines) {
    if (l.includes('\t')) { rows.push(l.split('\t')); continue; }
    const out = []; let cur = '', q = false;
    for (let i = 0; i < l.length; i++) {
      const ch = l[i];
      if (q) { if (ch === '"' && l[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
      else if (ch === '"' && !cur.trim()) q = true;
      else if (ch === ',') { out.push(cur); cur = ''; }
      else cur += ch;
    }
    out.push(cur); rows.push(out);
  }
  return rows;
}
function rowsToItems(kind, rows) {
  const cols = K[kind].cols;
  if (rows.length && cols.every((c, j) => !rows[0][j] || c.label.toLowerCase().startsWith(String(rows[0][j]).trim().toLowerCase().slice(0, 4)))) rows = rows.slice(1);   // a header row
  return rows.map(r => {
    const it = C.cleanItem(kind, r.map(v => String(v).trim()));
    if (kind === 'films') it[0] = String(it[0]).toLowerCase();
    return it;
  }).filter(it => !blank(it));
}
function pasteDialog() {
  const k = K[draft.kind], dlg = $('#dlg');
  dlg.innerHTML = `<h3>📋 Paste ${esc(k.many)}</h3>
    <p class="small" style="margin:0 0 10px">Copy rows from a spreadsheet (Excel, Numbers or Google Sheets) and paste them here, one ${esc(k.one)} per row,
      with the columns in this order: <b>${k.cols.map(c => esc(c.label)).join(' · ')}</b>. Lines with commas between the columns work too.</p>
    <textarea id="pasteText" placeholder="${esc(k.cols.map(c => c.label).join('\t'))}"></textarea>
    <p class="small" id="pasteInfo"></p>
    <div class="dfoot"><button class="ghost" id="pasteCancel">Cancel</button><button id="pasteAdd" disabled>Add them</button></div>`;
  let items = [];
  $('#pasteText').oninput = e => {
    items = rowsToItems(draft.kind, parseRows(e.target.value));
    const bad = items.filter(it => C.itemProblem(draft.kind, it)).length;
    $('#pasteInfo').textContent = items.length ? `${plural(items.length, draft.kind)} found${bad ? `, ${bad} with something missing (you can finish them after)` : ''}.` : '';
    $('#pasteAdd').disabled = !items.length;
  };
  $('#pasteCancel').onclick = () => dlg.close();
  $('#pasteAdd').onclick = () => {
    const from = draft.items.length;
    draft.items.push(...items); dlg.close(); markDirty();
    filter = ''; limit = Math.max(limit, draft.items.length); renderPack();
    if (draft.kind === 'songs') items.forEach(it => queueSong(it));
    const tr = $(`#rows tr[data-i="${from}"]`); if (tr) tr.scrollIntoView({ block: 'center' });
    setStatus(`● Added ${plural(items.length, draft.kind)}: remember to save`, 'dirty');
  };
  dlg.showModal(); $('#pasteText').focus();
}

$('#importBtn').onclick = () => $('#importFile').click();
$('#importFile').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  let data; try { data = JSON.parse(await f.text()); } catch { return alert('That file isn’t a pack (it isn’t a JSON file).'); }
  if (data && data.sofaShowdownQuiz) return alert('That’s a saved quiz (a round line-up), not a pack. Load it on the Game admin page, under “Saved quizzes”.');
  let pack = C.cleanPack(data);
  if (!pack) {   // an old one-file question pack: a list of questions, or {questions: [...]}
    const list = Array.isArray(data) ? data : data && Array.isArray(data.questions) ? data.questions : null;
    if (!list) return alert('That file isn’t a Sofa Showdown pack.');
    const items = list.map(x => Array.isArray(x) ? x : x && typeof x === 'object'
      ? [x.category || x.cat || '', x.question || x.q || '', x.correct || x.answer || x.correct_answer || '', ...(x.wrong || x.incorrect || x.incorrect_answers || [])] : null).filter(Boolean);
    pack = C.cleanPack({ kind: 'questions', name: f.name.replace(/(\.sofa-pack)?\.json$/i, ''), items });
  }
  if (!pack.items.length) return alert('There’s nothing in that pack.');
  const p = await createPack(pack.name, pack.kind, pack.items, pack.kind === 'pictures' ? { ask: pack.ask } : {});
  if (p) { setStatus(`✓ Imported ${plural(p.items.length, p.kind)}`, 'ok', true); if (p.kind === 'songs') p.items.forEach(it => queueSong(it)); }
};

// ---------------- New pack ----------------
function newPackDialog(kind) {
  const dlg = $('#dlg');
  dlg.innerHTML = `<h3>＋ New pack</h3>
    <form id="npForm">
      <label class="row">Name <input id="npName" maxlength="60" style="flex:1" placeholder="e.g. The Smith Family Quiz" required></label>
      <div class="kinds">${Object.entries(K).map(([k, d]) => `<button type="button" data-kind="${k}" class="${k === kind ? 'on' : ''}"><b>${d.icon} ${esc(d.label)}</b><span>${esc(d.about)}</span></button>`).join('')}</div>
      <div class="dfoot"><button type="button" class="ghost" id="npCancel">Cancel</button><button id="npMake">Make the pack</button></div>
    </form>`;
  let pick = kind || 'questions';
  const mark = () => dlg.querySelectorAll('[data-kind]').forEach(b => b.classList.toggle('on', b.dataset.kind === pick));
  mark();
  dlg.querySelectorAll('[data-kind]').forEach(b => b.onclick = () => { pick = b.dataset.kind; mark(); });
  $('#npCancel').onclick = () => dlg.close();
  $('#npForm').onsubmit = async e => {
    e.preventDefault();
    if (dirty && !confirm(`“${draft.name}” has unsaved changes. Leave it without saving them?`)) return;
    dlg.close();
    const p = await createPack($('#npName').value, pick);
    if (p) addRow();
  };
  dlg.showModal(); $('#npName').focus();
}
$('#newBtn').onclick = () => newPackDialog(view && view.pack && draft ? draft.kind : view && view.builtin ? BUILTINS.find(b => b.key === view.builtin).kind : 'questions');

// ---------------- A built-in pack: copy items into your packs, or hide them ----------------
function renderBuiltin(b) {
  const k = K[b.kind], h = () => new Set(hidden[b.kind] || []);
  $('#view').innerHTML = `
    ${server.ok ? '' : NO_SERVER}
    <div class="namebar"><span class="pname">${esc(b.name)}</span><span class="kind">${k.icon} ${esc(k.label)} · built in</span></div>
    <p class="sub">These come with the game and can’t be changed here. Tick some to <b>copy</b> them into one of your packs (and change them there),
      or <b>hide</b> them so they never come up in a game.</p>
    <div class="toolbar">
      <input class="search" id="search" type="search" placeholder="Search…" value="${esc(filter)}">
      <button class="ghost" id="tickAll">Tick all shown</button>
      <button class="ghost" id="untick">Untick all</button>
    </div>
    <div class="toolbar">
      <span id="ticked" class="small"></span>
      <select id="copyTo"><option value="">Copy ticked to…</option>
        ${packs.filter(p => p.kind === b.kind).map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}
        <option value="+">＋ A new pack…</option></select>
      <button id="copyBtn" ${server.ok ? '' : 'disabled'}>Copy</button>
      <button class="ghost" id="hideBtn" ${server.ok ? '' : 'disabled'}>🙈 Hide ticked</button>
      <button class="ghost" id="showBtn" ${server.ok ? '' : 'disabled'}>👁 Unhide ticked</button>
    </div>
    <div class="counts" id="counts"></div>
    <div class="tablewrap"><table>
      <thead><tr><th></th><th></th>${k.cols.map(c => `<th>${esc(c.label)}</th>`).join('')}<th></th></tr></thead>
      <tbody id="rows"></tbody></table></div>
    <div class="more" id="more"></div>`;
  const rows = () => {
    const f = filter.trim().toLowerCase();
    return b.list.map((_, i) => i).filter(i => !f || b.list[i].join(' ').toLowerCase().includes(f));
  };
  const counts = () => {
    const hs = h(), nh = b.list.filter(i => hs.has(C.itemKey(b.kind, i))).length;
    $('#counts').innerHTML = `<b>${b.list.length}</b> ${esc(k.many)}${nh ? ` · <b>${nh}</b> hidden from games` : ''}`;
    $('#ticked').textContent = picks.size ? `${picks.size} ticked` : 'Tick some first';
    ['#copyBtn', '#hideBtn', '#showBtn'].forEach(s => $(s).disabled = !server.ok || !picks.size);
  };
  const cell = (c, v) => c.pic ? `<td>${thumbHTML(v)}</td>` : `<td class="txt ${c.right ? 'right' : ''}">${esc(v)}</td>`;
  const draw = () => {
    const hs = h(), idx = rows(), shown = idx.slice(0, limit);
    $('#rows').innerHTML = shown.map(i => {
      const it = b.list[i], off = hs.has(C.itemKey(b.kind, it));
      return `<tr data-i="${i}" class="${off ? 'hidden' : ''}"><td class="pick"><input type="checkbox" ${picks.has(i) ? 'checked' : ''} aria-label="Tick"></td>
        <td class="num">${i + 1}</td>${k.cols.map((c, j) => cell(c, it[j])).join('')}
        <td class="acts">${off ? '<span class="small">🙈 Hidden</span>' : ''}</td></tr>`;
    }).join('') || '<tr><td colspan="9" class="small" style="padding:14px 6px">Nothing matches that search.</td></tr>';
    $('#more').innerHTML = idx.length > shown.length ? `Showing ${shown.length} of ${idx.length}. <button class="ghost" id="moreBtn">Show more</button>` : '';
    if ($('#moreBtn')) $('#moreBtn').onclick = () => { limit += PAGE; draw(); };
    counts();
  };
  $('#search').oninput = e => { filter = e.target.value; limit = PAGE; draw(); };
  $('#rows').addEventListener('change', e => {
    const tr = e.target.closest('tr[data-i]'); if (!tr) return;
    e.target.checked ? picks.add(+tr.dataset.i) : picks.delete(+tr.dataset.i); counts();
  });
  $('#rows').addEventListener('click', e => { if (e.target.classList.contains('thumb') && !e.target.classList.contains('broken')) showBig(e.target.dataset.p); });
  $('#rows').addEventListener('error', e => { if (e.target.classList.contains('thumb')) e.target.classList.add('broken'); }, true);
  $('#tickAll').onclick = () => { rows().forEach(i => picks.add(i)); draw(); };
  $('#untick').onclick = () => { picks.clear(); draw(); };
  const setHidden = async on => {
    const hs = h(); picks.forEach(i => { const key = C.itemKey(b.kind, b.list[i]); on ? hs.add(key) : hs.delete(key); });
    const next = { ...hidden, [b.kind]: [...hs] };
    try { await api('PUT', 'hidden', next); hidden = next; notify(); picks.clear(); draw(); renderSide();
          setStatus(on ? '✓ Hidden from games' : '✓ They can come up again', 'ok', true); }
    catch (e) { alert('Couldn’t save that: ' + e.message); }
  };
  $('#hideBtn').onclick = () => setHidden(true);
  $('#showBtn').onclick = () => setHidden(false);
  $('#copyBtn').onclick = async () => {
    const to = $('#copyTo').value, items = [...picks].sort((x, y) => x - y).map(i => b.list[i].slice());
    if (!to) return $('#copyTo').focus();
    if (to === '+') {
      const name = prompt('Name for the new pack:', 'My ' + k.many); if (!name) return;
      const p = await createPack(name, b.kind, items);
      if (p) setStatus(`✓ Copied ${plural(items.length, b.kind)} into “${p.name}”`, 'ok', true);
      return;
    }
    const p = clone(packs.find(x => x.id === to)), have = new Set(p.items.map(it => C.itemKey(b.kind, it)));
    const add = items.filter(it => !have.has(C.itemKey(b.kind, it)));
    p.items.push(...add);
    try {
      await savePack(p); picks.clear(); draw(); renderSide();
      const skipped = items.length - add.length;
      setStatus(`✓ Copied ${plural(add.length, b.kind)} into “${p.name}”${skipped ? ` (${skipped} already there)` : ''}`, 'ok', true);
    } catch (e) { alert('Couldn’t copy them: ' + e.message); }
  };
  draw();
}

// ---------------- Start ----------------
addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key === 's' && draft) { e.preventDefault(); save(); } });
addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
addEventListener('storage', async e => {   // another editor tab saved: refresh, unless there's unsaved work here
  if (e.key !== 'sofa_packsChanged' || dirty) return;
  await loadPacks(); if (view && view.pack && !packs.some(p => p.id === view.pack)) view = null;
  draft = view && view.pack ? clone(packs.find(p => p.id === view.pack)) : null; renderSide(); render();
});
renderSide(); $('#view').innerHTML = '<p class="sub">Loading your packs…</p>';
loadPacks().then(() => { open(fromHash(), true); });
