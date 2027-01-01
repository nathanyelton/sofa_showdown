'use strict';
/* Sofa Showdown — a party quiz for USB buzzer controllers (WebHID) or keyboard. */

// ================= Constants =================
const HW_ORDER = ['red', 'yellow', 'green', 'orange', 'blue'];      // bit order inside each buzzer's 5 bits
const ANSWER_COLORS = ['blue', 'orange', 'green', 'yellow'];        // top-to-bottom on the buzzer
const AVATARS = ['🦊','🐼','🐸','🦁','🐯','🐵','🐙','🦄','🐲','👽','🤖','🎃','👻','🦖','🐧','🦉',
  '🐨','🐰','🐷','🐮','🐹','🦀','🐝','🦩','🐢','🦈','🧙','🧛','🥷','🧑‍🚀','🧑‍🍳','🦸','🤠','🥸','😎','🐳',
  // Christmas
  '🎅','🤶','🧑‍🎄','🦌','⛄','🎄','🧝','🧝‍♀️','🍪','🎁','🔔','⭐','🐻‍❄️','🦃','🧦','🕯️'];
const XMAS_AVATAR_START = AVATARS.indexOf('🎅');
const COLORS = ['#ff4d6d','#4dabff','#ffd43b','#51cf66','#cc5de8','#ff922b','#22d3ee','#f783ac','#a9e34b','#ffffff'];
const BUZZ_FILTERS = [{ vendorId: 0x054c, productId: 0x1000 }, { vendorId: 0x054c, productId: 0x0002 }];
const KEY_ROWS = ['12345', 'qwert', 'asdfg', 'zxcvb'];   // keyboard players: red, blue, orange, green, yellow
const KEY_BTNS = ['red', 'blue', 'orange', 'green', 'yellow'];
const KEY_SLOT_BASE = 100;                                 // keyboard players use slots 100..103 (never clash with buzzer sets)

// Round types, timers, points and the round line-up live in config.js (edited on admin.html).
const Cfg = window.SofaConfig;
const roundLook = r => Cfg.look(r, isXmas());

// ================= Helpers =================
const $ = s => document.querySelector(s);
const app = $('#app');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const store = {
  get(k, d) { try { const v = localStorage.getItem('sofa_' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('sofa_' + k, JSON.stringify(v)); } catch {} },
};
function toast(msg, ms = 3500) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), ms);
}
let laterIds = [];
const later = (fn, ms) => { const id = setTimeout(fn, ms); laterIds.push(id); return id; };
const clearLater = () => { laterIds.forEach(clearTimeout); laterIds = []; };
const slotLabel = s => s >= KEY_SLOT_BASE ? `Keyboard ${s - KEY_SLOT_BASE + 1} (${KEY_ROWS[s - KEY_SLOT_BASE].toUpperCase().split('').join(' ')})`
                                          : `Set ${Math.floor(s / 4) + 1} · Buzzer ${s % 4 + 1}`;

// ================= Sound (synthesised, no files) =================
const Sound = {
  ctx: null, on: store.get('sound', true),
  init() {
    if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch {} }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },
  tone(f, d, type = 'sine', v = .15, t = 0, slide = null) {
    if (!this.on || !this.ctx) return;
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), s = c.currentTime + t;
    o.type = type; o.frequency.setValueAtTime(f, s);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, s + d);
    g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(v, s + .01); g.gain.exponentialRampToValueAtTime(.0001, s + d);
    o.connect(g).connect(c.destination); o.start(s); o.stop(s + d + .05);
  },
  bell(f, t = 0, v = .12) {   // bright bell: fundamental + inharmonic partials, long decay
    [[1, v], [2.76, v * .35], [5.4, v * .15]].forEach(([m, g]) => this.tone(f * m, 1.1 / Math.sqrt(m), 'sine', g, t));
  },
  sleigh(t = 0, n = 10) { for (let i = 0; i < n; i++) this.tone(2600 + Math.random() * 1600, .07, 'triangle', .035, t + i * .055 + Math.random() * .02); },
  join()    { if (isXmas()) { this.bell(1046); this.bell(1568, .12); this.sleigh(0, 5); return; }
              this.tone(523, .12, 'triangle'); this.tone(784, .2, 'triangle', .15, .1); },
  leave()   { this.tone(500, .15, 'triangle', .1, 0, 250); },
  click()   { this.tone(900, .05, 'square', .05); },
  lock()    { this.tone(660, .08, 'square', .07); this.tone(990, .08, 'square', .05, .06); },
  buzz()    { this.tone(170, .4, 'sawtooth', .22, 0, 120); this.tone(255, .4, 'square', .08); },
  tick()    { this.tone(1300, .04, 'square', .05); },
  go()      { this.tone(880, .12, 'square', .09); this.tone(1320, .25, 'square', .09, .1); },
  freeze()  { this.tone(1800, .18, 'sine', .06, 0, 900); },
  flip()    { this.tone(1100 + Math.random() * 500, .05, 'triangle', .035); },
  correct() { if (isXmas()) { [784, 988, 1175, 1568].forEach((f, i) => this.bell(f, i * .08, .1)); return; }
              [523, 659, 784, 1046].forEach((f, i) => this.tone(f, .2, 'triangle', .15, i * .08)); },
  wrong()   { this.tone(220, .45, 'sawtooth', .14, 0, 100); },
  timeup()  { this.tone(330, .25, 'square', .1); this.tone(220, .45, 'square', .1, .22); },
  whoosh()  { if (isXmas()) this.sleigh(0, 16);
              this.tone(200, .5, 'sine', .12, 0, 1400); this.tone(400, .5, 'triangle', .05, .05, 2000); },
  fanfare() {
    if (isXmas()) {   // "Jingle Bells" chorus opening (traditional, public domain) with sleigh bells
      const E = 659, G = 784, C = 523, D = 587, b = .2;
      [[E, 0], [E, 1], [E, 2], [E, 4], [E, 5], [E, 6], [E, 8], [G, 9], [C, 10.5], [D, 11.5], [E, 12]]
        .forEach(([f, beat]) => this.tone(f, beat === 12 ? .8 : .22, 'triangle', .14, beat * b));
      for (let k = 0; k < 6; k++) this.sleigh(k * 4 * b, 4);
      return;
    }
    [523, 523, 523, 659, 784, 659, 784, 1046].forEach((f, i) => this.tone(f, .25, 'triangle', .14, i * .13));
  },
};

// ================= Input: USB buzzers via WebHID + keyboard =================
const Input = {
  supported: 'hid' in navigator,
  devices: [], pending: new Set(), prevBits: new Map(), ledKey: new Map(), ledChain: new Map(), flashing: new Set(),
  async init() {
    if (!this.supported) return;
    navigator.hid.addEventListener('connect', e => this.add(e.device));
    navigator.hid.addEventListener('disconnect', e => this.remove(e.device));
    for (const d of await navigator.hid.getDevices()) await this.add(d);   // previously-allowed sets reconnect automatically
  },
  async request() {
    if (!this.supported) { toast('Buzzers need Google Chrome (WebHID). Keyboard play still works.'); return; }
    try {
      const ds = await navigator.hid.requestDevice({ filters: BUZZ_FILTERS });
      for (const d of ds) await this.add(d);
      if (ds.length) toast('Connected! Click “Connect buzzers” again to add another set.');
    } catch (e) { console.warn(e); }
  },
  isBuzz: d => BUZZ_FILTERS.some(f => f.vendorId === d.vendorId && f.productId === d.productId),
  async add(d) {
    if (!this.isBuzz(d) || this.devices.includes(d) || this.pending.has(d)) return;
    this.pending.add(d);
    try { if (!d.opened) await d.open(); }
    catch (e) { toast('Could not open a buzzer set: ' + e.message); this.pending.delete(d); return; }
    this.pending.delete(d);
    d.addEventListener('inputreport', e => this.onReport(d, e));
    this.devices.push(d); this.prevBits.set(d, 0); this.ledKey.set(d, null);
    this.flash(d);
    onDevicesChanged();
  },
  sendLeds(d, on) {   // on: array of 4 booleans, one per buzzer
    const prev = this.ledChain.get(d) || Promise.resolve();
    this.ledChain.set(d, prev.then(() => d.sendReport(0, new Uint8Array([0, ...on.map(x => x ? 0xff : 0), 0, 0]))).catch(err => console.warn('LED', err)));
  },
  flash(d, times = 3) {   // blink every light on a newly connected set so you can see it's working
    this.flashing.add(d);
    let n = 0;
    const iv = setInterval(() => {
      if (!this.devices.includes(d)) { clearInterval(iv); this.flashing.delete(d); return; }
      this.sendLeds(d, Array(4).fill(n % 2 === 0));
      if (++n >= times * 2) { clearInterval(iv); this.flashing.delete(d); this.ledKey.set(d, null); updateLights(); }
    }, 220);
  },
  remove(d) {
    const i = this.devices.indexOf(d);
    if (i >= 0) { this.devices.splice(i, 1); onDevicesChanged(); toast('A buzzer set was unplugged'); }
  },
  onReport(d, e) {
    const v = e.data;
    const raw = $('#raw'); if (raw) raw.textContent = 'raw: ' + Array.from(new Uint8Array(v.buffer, v.byteOffset, v.byteLength), b => b.toString(16).padStart(2, '0')).join(' ');
    if (v.byteLength < 5) return;
    const bits = v.getUint8(2) | (v.getUint8(3) << 8) | ((v.getUint8(4) & 0x0f) << 16);
    const prev = this.prevBits.get(d) || 0;
    const pressed = bits & ~prev, released = prev & ~bits;
    this.prevBits.set(d, bits);
    const base = this.devices.indexOf(d) * 4;
    for (let i = 0; i < 20; i++) {
      if (released & (1 << i)) onButtonUp(base + Math.floor(i / 5), HW_ORDER[i % 5]);
      if (pressed & (1 << i)) onButton(base + Math.floor(i / 5), HW_ORDER[i % 5]);
    }
  },
  setLights(slots) {   // slots: Set of slot numbers whose red light should glow
    this.devices.forEach((d, di) => {
      if (this.flashing.has(d)) return;            // don't interrupt the hello-blink
      const b = [0, 1, 2, 3].map(c => slots.has(di * 4 + c));
      const key = b.join();
      if (this.ledKey.get(d) === key) return;
      this.ledKey.set(d, key);
      this.sendLeds(d, b);
    });
  },
};

document.addEventListener('keydown', e => {
  Sound.init();
  const tag = e.target.tagName;
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') { if (e.key === 'Enter') e.target.blur(); return; }
  const k = e.key.toLowerCase();
  if (k === 'f') { toggleFullscreen(); return; }
  if (k === 'd') { const r = $('#raw'); if (r) r.classList.toggle('show'); return; }
  if (k === 'enter' || k === ' ') { e.preventDefault(); if (S.next) S.next(); return; }
  if (k === 'escape') { if (S.phase !== 'lobby' && confirm('Quit this game and go back to the lobby?')) toLobby(); return; }
  for (let r = 0; r < KEY_ROWS.length; r++) {
    const i = KEY_ROWS[r].indexOf(k);
    if (i >= 0) { if (!e.repeat) onButton(KEY_SLOT_BASE + r, KEY_BTNS[i]); return; }   // holding is handled by onButtonUp
  }
});
document.addEventListener('keyup', e => {
  const k = e.key.toLowerCase();
  for (let r = 0; r < KEY_ROWS.length; r++) {
    const i = KEY_ROWS[r].indexOf(k);
    if (i >= 0) { onButtonUp(KEY_SLOT_BASE + r, KEY_BTNS[i]); return; }
  }
});
document.addEventListener('pointerdown', () => Sound.init());

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {});
}
$('#fsBtn').onclick = toggleFullscreen;
const soundBtn = $('#soundBtn');
soundBtn.textContent = Sound.on ? '🔊' : '🔇';
soundBtn.onclick = () => { Sound.on = !Sound.on; store.set('sound', Sound.on); soundBtn.textContent = Sound.on ? '🔊' : '🔇'; Music.mute(!Sound.on); };

// ================= State =================
const S = {
  phase: 'lobby', next: null, canNextAt: 0,
  lobby: new Map(),     // slot -> profile {name, avatar, color}
  naming: new Map(),    // slot -> {letter, before}: players typing their name with the buzzer
  repeat: new Map(),    // 'slot:btn' -> timer, for hold-to-scroll
  settings: Object.assign({ source: 'builtin', difficulty: 'any',
                          theme: new Date().getMonth() === 11 ? 'christmas' : 'classic' }, store.get('settings', {})),
  players: [], bySlot: new Map(),
  rounds: [], roundIdx: -1, round: null, qIdx: 0, pool: [],
  q: null, answers: new Map(), delta: new Map(), wagers: new Map(), locked: new Set(), buzzer: null, answerTimer: null,
  blink: null,
  songQueues: {}, musicNext: null, musicOffline: false, musicWarned: false, qToken: null,
  ownPics: [], picQueue: [], picNext: null, picOffline: false, picWarned: false, askedPics: new Set(),
  packs: { ok: false, packs: [], hidden: { questions: [], films: [], songs: [], pictures: [] } },   // your packs (packs folder) and hidden built-ins
  packPools: {}, packWarned: new Set(),
};

function onButton(slot, btn) {
  Sound.init();
  switch (S.phase) {
    case 'lobby':      return lobbyButton(slot, btn);
    case 'intro':
    case 'roundEnd':   if (btn === 'red' && S.bySlot.has(slot) && performance.now() > S.canNextAt && S.next) S.next(); return;
    case 'question':   return answer(slot, btn);
    case 'wager':      return placeWager(slot, btn);
    case 'buzzWait':   if (btn === 'red') earlyPress(slot); return;
    case 'buzz':       if (btn === 'red') (isFrozen(slot) ? earlyPress(slot) : buzzIn(slot)); return;
    case 'buzzAnswer': return buzzAnswer(slot, btn);
  }
}

// ================= Timer (drives the bar + ticks) =================
const Timer = {
  end: null, total: 1, paused: null, onEnd: null, lastSec: null,
  start(sec, onEnd) { this.total = sec * 1000; this.end = performance.now() + this.total; this.paused = null; this.onEnd = onEnd; this.lastSec = null; },
  pause()  { if (this.end != null && this.paused == null) this.paused = this.remaining(); },
  resume() { if (this.paused != null) { this.end = performance.now() + this.paused; this.paused = null; } },
  stop()   { this.end = null; this.onEnd = null; this.paused = null; },
  remaining() { if (this.end == null) return 0; if (this.paused != null) return this.paused; return Math.max(0, this.end - performance.now()); },
};
(function loop() {
  requestAnimationFrame(loop);
  if (Timer.end == null) return;
  const r = Timer.remaining();
  const bar = $('#tbar'), num = $('#tnum');
  if (bar) { bar.style.width = (100 * r / Timer.total) + '%'; bar.classList.toggle('low', r < 3500); }
  const sec = Math.ceil(r / 1000);
  if (num) num.textContent = sec;
  if (S.phase === 'question' && S.q && S.q.pic && S.q.pic.order) updateTiles(1 - r / Timer.total);
  if (Timer.paused == null && sec !== Timer.lastSec) { if (sec <= 3 && sec > 0 && Timer.lastSec != null) Sound.tick(); Timer.lastSec = sec; }
  if (r <= 0 && Timer.paused == null) { const f = Timer.onEnd; Timer.stop(); if (f) f(); }
})();

// ================= LEDs =================
function updateLights() {
  clearInterval(S.blink); S.blink = null;
  const all = new Set(S.players.map(p => p.slot));
  let on = new Set();
  switch (S.phase) {
    case 'lobby':      on = new Set(S.lobby.keys()); break;
    case 'question':   on = new Set([...all].filter(s => !S.answers.has(s))); break;
    case 'wager':      on = new Set([...all].filter(s => !S.wagers.has(s))); break;
    case 'buzz':       on = new Set([...all].filter(s => !S.locked.has(s) && !isFrozen(s))); break;
    case 'buzzAnswer': on = new Set([S.buzzer]); break;
    case 'reveal':     on = new Set([...S.delta].filter(([, d]) => d > 0).map(([s]) => s)); break;
    case 'intro': case 'roundEnd': on = all; break;
    case 'final': {
      const top = Math.max(...S.players.map(p => p.score));
      const winners = new Set(S.players.filter(p => p.score === top).map(p => p.slot));
      let flip = false;
      S.blink = setInterval(() => { flip = !flip; Input.setLights(flip ? winners : new Set()); }, 350);
      on = winners; break;
    }
  }
  if (S.flashing) for (const [slot, lit] of S.flashing) lit ? on.add(slot) : on.delete(slot);
  Input.setLights(on);
}

// ================= Lobby =================
function loadProfile(slot) {
  const n = S.lobby.size;
  const avatar = isXmas() ? XMAS_AVATAR_START + (slot % (AVATARS.length - XMAS_AVATAR_START)) : (slot * 5) % XMAS_AVATAR_START;
  return Object.assign({ name: `Player ${n + 1}`, avatar, color: slot % COLORS.length }, store.get('p' + slot, {}));
}
function lobbyButton(slot, btn) {
  let p = S.lobby.get(slot);
  if (p && S.naming.has(slot)) return nameButton(slot, p, btn);
  if (btn === 'red') {
    if (p) { S.lobby.delete(slot); Sound.leave(); }
    else { p = loadProfile(slot); S.lobby.set(slot, p); Sound.join(); }
    if (slot >= KEY_SLOT_BASE) renderSlots(); else updateSlot(slot);
    updateLights(); updateStartBtn(); return;
  }
  if (!p) return;
  if (btn === 'blue')   p.avatar = (p.avatar - 1 + AVATARS.length) % AVATARS.length;
  if (btn === 'orange') p.avatar = (p.avatar + 1) % AVATARS.length;
  if (btn === 'green')  p.color = (p.color + 1) % COLORS.length;
  if (btn === 'yellow') return startNaming(slot, p);
  Sound.click(); store.set('p' + slot, p); updateSlot(slot);
}

// ---- Typing a name with the buzzer: a letter wheel ----
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' + ' -!' + '0123456789';
const NAME_MAX = 14;
function startNaming(slot, p) {
  // a default "Player 3" name starts empty; a real name can be edited
  if (/^Player \d+$/.test(p.name)) p.name = '';
  S.naming.set(slot, { letter: 0, before: p.name });
  Sound.join(); updateSlot(slot);
}
// the letter as it would be added: a capital at the start or after a space/hyphen, otherwise lowercase
function nextChar(name, letter) {
  const c = LETTERS[letter];
  return (!name || /[ -]$/.test(name)) ? c : c.toLowerCase();
}
function nameButton(slot, p, btn) {
  const n = S.naming.get(slot);
  if (btn === 'blue' || btn === 'orange') {
    const step = () => { n.letter = (n.letter + (btn === 'blue' ? -1 : 1) + LETTERS.length) % LETTERS.length; Sound.tick(); updateSlot(slot); };
    step();
    holdRepeat(slot, btn, step);
    return;
  }
  if (btn === 'green') {
    if (p.name.length >= NAME_MAX) { Sound.wrong(); return; }
    const c = nextChar(p.name, n.letter);
    if (c === ' ' && (!p.name || p.name.endsWith(' '))) { Sound.wrong(); return; }   // no leading/double spaces
    p.name += c; Sound.lock();
  }
  if (btn === 'yellow') {
    if (!p.name) { Sound.wrong(); return; }
    p.name = p.name.slice(0, -1); Sound.leave();
    holdRepeat(slot, btn, () => { if (p.name) { p.name = p.name.slice(0, -1); Sound.tick(); store.set('p' + slot, p); updateSlot(slot); } });
  }
  if (btn === 'red') {   // done
    p.name = p.name.trim() || n.before.trim() || `Player ${[...S.lobby.keys()].indexOf(slot) + 1}`;
    S.naming.delete(slot); stopRepeats(slot); Sound.correct();
  }
  store.set('p' + slot, p); updateSlot(slot);
}
// hold a button to keep stepping: starts after 0.4 s, then about 9 steps a second
function holdRepeat(slot, btn, fn) {
  const key = slot + ':' + btn;
  clearTimeout(S.repeat.get(key));
  const tick = () => { if (!S.naming.has(slot)) return; fn(); S.repeat.set(key, setTimeout(tick, 110)); };
  S.repeat.set(key, setTimeout(tick, 400));
}
function stopRepeats(slot) {
  for (const [k, t] of S.repeat) if (slot == null || k.startsWith(slot + ':')) { clearTimeout(t); S.repeat.delete(k); }
}
function onButtonUp(slot, btn) {
  const key = slot + ':' + btn;
  if (S.repeat.has(key)) { clearTimeout(S.repeat.get(key)); S.repeat.delete(key); }
}
function finishAllNaming() {   // e.g. the game starts while someone is still typing
  for (const [slot, n] of S.naming) { const p = S.lobby.get(slot); if (p) { p.name = p.name.trim() || n.before.trim() || 'Player'; store.set('p' + slot, p); } }
  S.naming.clear(); stopRepeats();
}

function visibleSlots() {
  const n = Math.max(1, Input.devices.length) * 4;
  const slots = [];
  if (Input.devices.length) for (let i = 0; i < n; i++) slots.push(i);
  for (let k = 0; k < KEY_ROWS.length; k++) if (S.lobby.has(KEY_SLOT_BASE + k)) slots.push(KEY_SLOT_BASE + k);
  if (!Input.devices.length) for (let k = 0; k < KEY_ROWS.length; k++) if (!slots.includes(KEY_SLOT_BASE + k)) slots.push(KEY_SLOT_BASE + k);
  return slots;
}

function showLobby() {
  S.phase = 'lobby'; S.next = () => startGame(); Timer.stop(); clearLater();
  const st = S.settings;
  app.innerHTML = `
    <div class="logo"><h1 class="bulbs">Sofa Showdown</h1><p>${isXmas() ? '🎄 The Christmas Special 🎄' : 'The living-room quiz battle'}</p></div>
    <div class="lobby">
      <section class="panel players">
        <h2>Players <small>Press <span class="redDot"></span> RED to join</small></h2>
        <div class="slots" id="slots"></div>
        <div class="help">
          On your buzzer: <span class="dot red"></span> join / leave ·
          <span class="dot blue"></span> <span class="dot orange"></span> change avatar ·
          <span class="dot green"></span> change colour · <span class="dot yellow"></span> type your name
          (or click a name to type it on the keyboard).<br>
          <span class="small">No buzzers? Keyboard players use <b>1 2 3 4 5</b>, <b>Q W E R T</b>, <b>A S D F G</b> or <b>Z X C V B</b>
          (red, blue, orange, green, yellow). Host: <b>Enter</b> = next · <b>F</b> = full screen · <b>Esc</b> = quit.</span>
        </div>
      </section>
      <aside class="panel setup">
        <div id="devstatus" class="devstatus"></div>
        <button id="connectBtn">🔌 Connect buzzers</button>
        <div id="raw"></div>
        <h2 style="margin-top:6px">Game setup</h2>
        <label>Theme <select id="setTheme">
          ${[['christmas', '🎄 Christmas'], ['classic', '📺 Studio']].map(([v, t]) => `<option value="${v}" ${v === st.theme ? 'selected' : ''}>${t}</option>`).join('')}
        </select></label>
        <label>Questions from <select id="setSource">
          ${sourceOptions()}
        </select></label>
        <label id="diffRow">Online difficulty <select id="setDiff">
          ${['any', 'easy', 'medium', 'hard'].map(v => `<option ${v === st.difficulty ? 'selected' : ''}>${v}</option>`).join('')}
        </select></label>
        <div class="row" id="customRow">
          <button class="ghost" id="loadPack">📂 Load pack (.json)</button>
          <span class="small" id="packInfo"></span>
          <input type="file" id="packFile" accept=".json,application/json" hidden>
        </div>
        <div class="lineup" id="lineup"></div>
        <div class="row"><button class="ghost" id="adminBtn">⚙️ Rounds, timers &amp; points…</button>
          <button class="ghost" id="editorBtn">✏️ Question packs…</button></div>
        <div style="flex:1"></div>
        <button class="big" id="startBtn">Start game ▶</button>
      </aside>
    </div>`;
  $('#connectBtn').onclick = () => Input.request();
  $('#startBtn').onclick = () => startGame();
  const saveSettings = () => {
    st.source = $('#setSource').value; st.difficulty = $('#setDiff').value;
    store.set('settings', st); updateSetupInfo();
  };
  ['#setSource', '#setDiff'].forEach(id => $(id).onchange = saveSettings);
  $('#adminBtn').onclick = () => window.open('admin.html', 'sofa-admin');
  $('#editorBtn').onclick = () => window.open('editor.html', 'sofa-editor');
  $('#setTheme').onchange = () => {
    st.theme = $('#setTheme').value;
    // follow the theme with the matching question pack, unless a different source was picked on purpose
    if (st.theme === 'christmas' && (st.source === 'builtin' || st.source === 'mix')) st.source = 'christmas';
    if (st.theme === 'classic' && (st.source === 'christmas' || st.source === 'xmasmix')) st.source = 'builtin';
    store.set('settings', st); applyTheme(); showLobby();
  };
  $('#loadPack').onclick = () => $('#packFile').click();
  $('#packFile').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      const list = (Array.isArray(data) ? data : data.questions || []).map(normalizeQ).filter(Boolean);
      if (!list.length) throw new Error('no valid questions found');
      store.set('custom', list); st.source = 'custom'; $('#setSource').value = 'custom'; saveSettings();
      toast(`Loaded ${list.length} questions from ${f.name}`);
    } catch (err) { toast('Could not read that pack: ' + err.message); }
  };
  renderSlots(); onDevicesChanged(); updateSetupInfo(); updateLights(); updateStartBtn();
}

/** The "Questions from" choices: the built-in packs, online, the old one-file pack, and your question packs. */
function sourceOptions() {
  const st = S.settings, opt = (v, t) => `<option value="${esc(v)}" ${v === st.source ? 'selected' : ''}>${esc(t)}</option>`;
  const mine = packsOf('questions').map(p => opt('pack:' + p.id, `📝 ${p.name} (${Cfg.usableItems(p).length})`));
  if (st.source.startsWith('pack:') && !packById(st.source.slice(5))) mine.push(opt(st.source, S.packs.ok ? '📝 (a deleted pack)' : '📝 (your pack)'));
  return [['christmas', '🎄 Christmas pack'], ['xmasmix', '🎄 Christmas + general'], ['builtin', 'General pack'], ['online', 'Online (Open Trivia DB)'], ['mix', 'General + online'], ['custom', 'Pack from a file (.json)']]
    .map(([v, t]) => opt(v, t)).join('') + (mine.length ? `<optgroup label="My packs (pack editor)">${mine.join('')}</optgroup>` : '');
}

function updateSetupInfo() {
  const st = S.settings;
  $('#diffRow').style.display = (st.source === 'online' || st.source === 'mix') ? '' : 'none';
  $('#customRow').style.display = st.source === 'custom' ? '' : 'none';
  $('#packInfo').textContent = `${store.get('custom', []).length} questions loaded`;
  const plan = Cfg.plan();
  $('#lineup').innerHTML = `<b>Round line-up</b> (${plan.reduce((a, r) => a + r.count, 0)} questions):<br>` +
    plan.map(r => {
      const l = roundLook(r), pk = r.pack && packById(r.pack);
      const note = [pk && pk.name, r.cat, Cfg.decadesLabel(r.decades)].filter(Boolean).join(', ');
      return `${l.icon} ${esc(l.name)}${note ? ` <span class="small">(${esc(note)})</span>` : ''} <span class="small">×${r.count}</span>`;
    }).join(' → ');
}
function updateStartBtn() { const b = $('#startBtn'); if (b) b.disabled = S.lobby.size === 0; }

function onDevicesChanged() {
  if (S.phase !== 'lobby') { updateLights(); return; }
  const el = $('#devstatus'); if (!el) return;
  const n = Input.devices.length;
  el.className = 'devstatus ' + (n ? 'ok' : 'none');
  el.innerHTML = !Input.supported ? '⚠️ This browser can’t talk to USB buzzers. Open in <b>Google Chrome</b>.'
    : n ? `✅ ${n} buzzer set${n > 1 ? 's' : ''} connected (${n * 4} buzzers)`
        : '🔌 No buzzers yet. Click <b>Connect buzzers</b> and pick a <i>Buzz</i> device (once per set).';
  renderSlots(); updateLights();
}

function renderSlots() {
  const box = $('#slots'); if (!box) return;
  box.innerHTML = visibleSlots().map(s => `
    <div class="pcard" data-slot="${s}">
      <div class="pavatar" title="Click to join / change avatar"></div>
      <input type="text" class="pname" maxlength="14" spellcheck="false">
      <div class="pnaming">
        <div class="ptyped"></div>
        <div class="wheel"><span class="wl"></span><b class="wc"></b><span class="wr"></span></div>
        <div class="whelp"><span class="dot blue"></span><span class="dot orange"></span> letter · <span class="dot green"></span> add ·
          <span class="dot yellow"></span> delete · <span class="dot red"></span> done</div>
      </div>
      <div class="pjoin">Press <span class="redDot"></span> to join</div>
      <div class="plabel">${slotLabel(s)}</div>
    </div>`).join('');
  box.querySelectorAll('.pcard').forEach(card => {
    const s = +card.dataset.slot;
    card.querySelector('.pavatar').onclick = () => lobbyButton(s, S.lobby.has(s) ? 'orange' : 'red');
    const inp = card.querySelector('.pname');
    inp.oninput = () => { const p = S.lobby.get(s); if (p) { p.name = inp.value; store.set('p' + s, p); } };
    inp.onfocus = () => inp.select();
    updateSlot(s);
  });
}
function updateSlot(s) {
  const card = document.querySelector(`.pcard[data-slot="${s}"]`); if (!card) return;
  const p = S.lobby.get(s);
  card.classList.toggle('joined', !!p);
  card.style.setProperty('--pc', p ? COLORS[p.color] : '#888');
  card.querySelector('.pavatar').textContent = p ? AVATARS[p.avatar] : isXmas() ? '🎁' : AVATARS[(s * 5) % XMAS_AVATAR_START];
  const inp = card.querySelector('.pname');
  if (document.activeElement !== inp) inp.value = p ? p.name : '';
  const n = p && S.naming.get(s);
  card.classList.toggle('naming', !!n);
  if (n) {
    const L = LETTERS.length, show = c => c === ' ' ? '␣' : c;
    card.querySelector('.ptyped').innerHTML = `${esc(p.name)}<span class="caret">${esc(show(nextChar(p.name, n.letter)))}</span>`;
    card.querySelector('.wl').textContent = [-2, -1].map(o => show(LETTERS[(n.letter + o + L) % L])).join(' ');
    card.querySelector('.wc').textContent = show(LETTERS[n.letter]);
    card.querySelector('.wr').textContent = [1, 2].map(o => show(LETTERS[(n.letter + o) % L])).join(' ');
  }
}

// ================= Questions =================
function normalizeQ(x) {
  let cat, q, correct, wrong;
  if (Array.isArray(x)) [cat, q, correct, ...wrong] = x;
  else if (x && typeof x === 'object') {
    cat = x.category || x.cat || 'General'; q = x.question || x.q; correct = x.correct || x.answer || x.correct_answer;
    wrong = x.wrong || x.incorrect || x.incorrect_answers || [];
  }
  if (!q || correct == null || !Array.isArray(wrong) || wrong.length < 3) return null;
  return { cat: String(cat || 'General'), q: String(q), correct: String(correct), wrong: shuffle(wrong.map(String)).slice(0, 3) };
}
const decodeHtml = s => { const t = document.createElement('textarea'); t.innerHTML = s; return t.value; };
async function fetchOnline(diff) {
  const url = `https://opentdb.com/api.php?amount=50&type=multiple${diff && diff !== 'any' ? '&difficulty=' + diff : ''}`;
  const r = await fetch(url);
  const j = await r.json();
  if (j.response_code !== 0) throw new Error('Open Trivia DB code ' + j.response_code);
  return j.results.map(x => normalizeQ({
    category: decodeHtml(x.category).replace(/^(Entertainment|Science): /, ''),
    question: decodeHtml(x.question), correct: decodeHtml(x.correct_answer), wrong: x.incorrect_answers.map(decodeHtml),
  })).filter(Boolean);
}
// ---- Your own packs (made on the pack editor page, saved in the packs folder) ----
const packById = id => S.packs.packs.find(p => p.id === id) || null;
const packsOf = kind => S.packs.packs.filter(p => p.kind === kind);
/** Built-in items of a kind minus the ones hidden on the pack editor page. */
const notHidden = (kind, items) => { const h = new Set(S.packs.hidden[kind] || []); return h.size ? (items || []).filter(i => !h.has(Cfg.itemKey(kind, i))) : (items || []); };
/** A round's own pack of the right kind, with enough usable items; otherwise null (with a one-off message). */
function roundPack(round, kind, min = 1) {
  if (!round || !round.pack) return null;
  const p = packById(round.pack), warn = m => { if (!S.packWarned.has(round.pack)) { S.packWarned.add(round.pack); toast(m); } };
  if (!p || p.kind !== kind) { warn('A round’s pack is missing (was it deleted, or is the server an old one?), so it uses the usual ones'); return null; }
  const items = Cfg.usableItems(p);
  if (items.length < min) { warn(`The pack “${p.name}” needs at least ${min} ${Cfg.PACK_KINDS[kind].many} for this round, so it uses the usual ones`); return null; }
  return { ...p, items };
}
async function loadPacks() { S.packs = await Cfg.loadPacks(); return S.packs; }

async function buildPool(needed) {
  const st = S.settings;
  let list = [];
  const builtin = () => notHidden('questions', window.BUILTIN_QUESTIONS).map(normalizeQ).filter(Boolean);
  const xmas = () => notHidden('questions', window.CHRISTMAS_QUESTIONS).map(normalizeQ).filter(Boolean);
  if (st.source === 'christmas' || st.source === 'xmasmix') list = xmas();
  if (st.source === 'custom') { list = store.get('custom', []).map(normalizeQ).filter(Boolean); if (!list.length) toast('No custom pack loaded, using the built-in questions'); }
  if (st.source.startsWith('pack:')) {
    const pk = packById(st.source.slice(5));
    list = pk && pk.kind === 'questions' ? Cfg.usableItems(pk).map(normalizeQ).filter(Boolean) : [];
    if (!list.length) toast(pk ? `The pack “${pk.name}” has no finished questions yet, so the game uses the built-in ones` : 'That question pack can’t be found, so the game uses the built-in questions');
  }
  if (st.source === 'online' || st.source === 'mix') {
    try { list = list.concat(await fetchOnline(st.difficulty)); }
    catch (e) { console.warn(e); toast('Could not fetch online questions, using the built-in pack'); }
  }
  if (st.source === 'builtin' || st.source === 'mix' || st.source === 'xmasmix' || list.length < needed) list = list.concat(builtin());
  // de-duplicate, then prefer questions this household hasn't seen recently
  const seen = new Set(); list = list.filter(x => !seen.has(x.q) && seen.add(x.q));
  const used = new Set(store.get('used', []));
  let fresh = shuffle(list.filter(x => !used.has(x.q))), stale = shuffle(list.filter(x => used.has(x.q)));
  if (st.source === 'christmas') {   // festive questions first, general ones only to top up
    const festive = new Set((window.CHRISTMAS_QUESTIONS || []).map(x => x[1]));
    const byFestive = a => a.filter(x => festive.has(x.q)).concat(a.filter(x => !festive.has(x.q)));
    const all = byFestive(fresh.concat(stale));
    if (fresh.length < needed) store.set('used', []);
    return all;
  }
  if (fresh.length < needed) store.set('used', []);   // everything's been seen: start the cycle again
  return fresh.concat(stale);
}
/** A round's own question pack, shuffled with unseen questions first (made once per game, shared by rounds using that pack). */
function packPool(round) {
  const pk = roundPack(round, 'questions'); if (!pk) return null;
  if (!S.packPools[pk.id]) {
    const used = new Set(store.get('used', [])), l = pk.items.map(normalizeQ).filter(Boolean);
    S.packPools[pk.id] = shuffle(l.filter(x => !used.has(x.q))).concat(shuffle(l.filter(x => used.has(x.q))));
  }
  return S.packPools[pk.id];
}
/** Is there a question left for this round? */
const questionsLeft = round => !!S.pool.length || !!(packPool(round) || []).some(x => !S.asked.has(x.q));
/** Next question for a round: from its own pack if it has one, and from its chosen category if it has one,
    otherwise the next in the shuffled pool. A pack that runs out is topped up from the pool. */
function takeQuestion(round) {
  const cat = round.cat, pp = packPool(round);
  if (pp) {
    let i; while ((i = pp.findIndex(x => !cat || x.cat === cat)) >= 0) { const x = pp.splice(i, 1)[0]; if (!S.asked.has(x.q)) return x; }
    const pk = packById(round.pack);
    if (!S.packWarned.has('out:' + round.pack)) { S.packWarned.add('out:' + round.pack); toast(`That’s all the questions in “${pk.name}”${cat ? ` (${cat})` : ''}, so the rest are from the usual pack`); }
  }
  if (cat && !pp) {
    const i = S.pool.findIndex(x => x.cat === cat);
    if (i >= 0) return S.pool.splice(i, 1)[0];
    // not among this game's questions (e.g. a general category in the Christmas theme): borrow from the other packs
    const used = new Set(store.get('used', []));
    const extra = [...notHidden('questions', window.BUILTIN_QUESTIONS), ...notHidden('questions', window.CHRISTMAS_QUESTIONS), ...store.get('custom', [])]
      .map(normalizeQ).filter(x => x && x.cat === cat && !S.asked.has(x.q));
    if (extra.length) { const fresh = extra.filter(x => !used.has(x.q)); return shuffle(fresh.length ? fresh : extra)[0]; }
    if (!S.catWarned.has(cat)) { S.catWarned.add(cat); toast(`That’s all the “${cat}” questions, so the rest of this round is a mix`); }
  }
  return S.pool.shift();
}
function markUsed(q) { const u = store.get('used', []); u.push(q); store.set('used', u.slice(-3000)); }

// ================= Music rounds (30-second previews from Apple's iTunes Search API) =================
const Music = {
  el: null, VOL: 0.85,
  play(audio) {
    this.stop(true);
    this.el = audio; audio.loop = true; audio.volume = Sound.on ? this.VOL : 0; audio.currentTime = 0;
    audio.play().catch(e => { console.warn(e); toast('Music is blocked: click anywhere on the page once, then it will play'); });
  },
  stop(now = false) {
    const a = this.el; if (!a) return; this.el = null;
    if (now) { a.pause(); return; }
    const v0 = a.volume, t0 = performance.now();
    const step = () => { const k = (performance.now() - t0) / 700; if (k >= 1) { a.pause(); return; } a.volume = v0 * (1 - k); requestAnimationFrame(step); };
    step();
  },
  mute(m) { if (this.el) this.el.volume = m ? 0 : this.VOL; },
};
const isMusicRound = () => !!S.round && Cfg.isMusic(S.round.type);
const songObjs = (arr, x, cat) => { const l = (arr || []).map(([t, a, y]) => ({ t, a, y, x, cat })); l.forEach(z => z.list = l); return l; };
/** Songs for a round, freshest first: from the round's own song pack, or the built-in songs (Christmas ones first in the Christmas theme). */
function buildSongQueue(round) {
  const used = new Set(store.get('usedSongs', []));
  const order = l => {
    const fresh = shuffle(l.filter(z => !used.has(z.t + '|' + z.a))), stale = shuffle(l.filter(z => used.has(z.t + '|' + z.a)));
    if (fresh.length < 10) store.set('usedSongs', []);
    return fresh.concat(stale);
  };
  const pk = roundPack(round, 'songs', 4);
  if (pk) return order(songObjs(pk.items, false, '🎵 ' + pk.name));
  const gen = order(songObjs(notHidden('songs', window.MUSIC_SONGS), false));
  return isXmas() ? order(songObjs(notHidden('songs', window.CHRISTMAS_SONGS), true)).concat(gen) : gen;
}
const markSongUsed = z => { const u = store.get('usedSongs', []); u.push(z.t + '|' + z.a); store.set('usedSongs', u.slice(-500)); };

const findPreview = Cfg.findPreview;   // shared with the pack editor, which checks new songs have a clip
/** Next playable song, with its clip already loading. null if offline or nothing found. */
/** Does a song fit the round's decade filter? (No filter = every decade.) */
const songFits = (z, round) => !round || !round.decades || !round.decades.length || round.decades.includes(Math.floor(z.y / 10) * 10);
/** The next song for a round: the first in the shuffled queue that fits its decades (refilling the queue if needed). */
function takeSong(round) {
  const k = (round && round.pack) || '', Q = S.songQueues;   // one queue for the built-in songs, one per song pack
  if (!Q[k] || !Q[k].length) Q[k] = buildSongQueue(round);
  let i = Q[k].findIndex(z => songFits(z, round));
  if (i < 0) { Q[k] = buildSongQueue(round); i = Q[k].findIndex(z => songFits(z, round)); }   // all used up: start again
  return Q[k].splice(Math.max(0, i), 1)[0];
}
async function nextTrack(round = S.round) {
  for (let tries = 0; tries < 6 && !S.musicOffline; tries++) {
    const song = takeSong(round); if (!song) return null;
    try {
      const hit = await findPreview(song);
      if (hit) { const audio = new Audio(); audio.preload = 'auto'; audio.src = hit.url; return { song, audio, art: hit.art }; }
    } catch (e) { console.warn('Music lookup failed', e); S.musicOffline = true; }
  }
  return null;
}
const decadeLabel = d => d + 's';
function musicQuestion(type, tr) {
  const z = tr.song, dec = Math.floor(z.y / 10) * 10;
  const chosen = S.round.decades || [];
  // with a decade filter, wrong answers come from the chosen decades too (if there are enough of them)
  const inRound = z.list.filter(x => songFits(x, S.round));
  const list = inRound.length >= 4 ? inRound : z.list;
  let text, options, correct;
  if (type === 'decade') {
    if (chosen.length >= 2 && chosen.includes(dec)) {   // only offer the decades the round was limited to: up to 4 of them, in time order, around the right one
      const at = chosen.indexOf(dec), n = Math.min(4, chosen.length);
      const first = Math.max(0, Math.min(at - Math.floor(Math.random() * n), chosen.length - n));
      options = chosen.slice(first, first + n).map(decadeLabel);
    } else {
      const decs = z.list.map(x => Math.floor(x.y / 10) * 10), lo = Math.min(...decs), hi = Math.max(...decs, lo + 30);
      const start = Math.max(lo, Math.min(dec - 10 * Math.floor(Math.random() * 4), hi - 30));
      options = [0, 1, 2, 3].map(i => decadeLabel(start + 10 * i));   // in time order, not shuffled
    }
    correct = decadeLabel(dec);
    text = 'Which decade is this song from?';
  } else {
    const key = type === 'artist' ? 'a' : 't';
    const pick = pool => shuffle([...new Set(pool.map(x => x[key]))].filter(v => v !== z[key]));
    let wrong = pick(list.filter(x => Math.abs(x.y - z.y) <= 15)).slice(0, 3);   // similar era = harder
    if (wrong.length < 3) wrong = wrong.concat(pick(list).filter(v => !wrong.includes(v))).slice(0, 3);
    options = shuffle([z[key], ...wrong]);
    correct = z[key];
    text = type === 'artist' ? 'Who sings this song?' : 'What is this song called?';
  }
  return { text, cat: z.cat || (z.x ? '🎵 Christmas Hits' : '🎵 Music'), options, correctIdx: options.indexOf(correct), music: { ...z, art: tr.art } };
}
async function startMusicQuestion() {
  const token = S.qToken = {};
  S.phase = 'loading'; updateLights();
  const slow = setTimeout(() => { if (S.qToken === token && S.phase === 'loading') app.innerHTML = '<div class="loading">🎵 Cueing up the next song…</div>'; }, 400);
  const tr = await (S.musicNext || nextTrack());
  S.musicNext = null; clearTimeout(slow);
  if (S.qToken !== token || S.phase !== 'loading') return;   // the game moved on meanwhile (e.g. back to the lobby)
  if (!tr) {   // no internet or no clips found: play an ordinary question instead
    if (!S.musicWarned) { S.musicWarned = true; toast(S.musicOffline ? 'Can’t reach Apple Music for song clips (no internet?), so this round uses normal questions' : 'Couldn’t find a song clip, so here’s a normal question'); }
    if (!S.pool.length) return showRoundEnd();
    const raw = S.pool.shift(); markUsed(raw.q);
    const options = shuffle([raw.correct, ...raw.wrong]);
    S.q = { text: raw.q, cat: raw.cat, options, correctIdx: options.indexOf(raw.correct) };
    return startAsk();
  }
  markSongUsed(tr.song);
  S.q = musicQuestion(S.round.type, tr);
  if (S.qIdx + 1 < S.round.count) S.musicNext = nextTrack();   // get the next clip loading while this one plays
  startAsk();
  Music.play(tr.audio);
}

// ================= Described Badly rounds (films summed up badly, from described-badly.js) =================
const BADLY_LEVELS = ['easy', 'medium', 'sneaky'];
const BADLY_LABEL = { easy: '🟢 Easy', medium: '🟠 Medium', sneaky: '🔴 Sneaky' };
/** Films for one round, easy first and sneaky last; Christmas films first in the Christmas theme. Prefers films not seen recently. */
function buildBadlyQueue(round) {
  const count = round.count;
  const pack = arr => { const l = (arr || []).map(([lvl, t, y, d]) => ({ lvl, t, y, d })); l.forEach(f => f.pack = l); return l; };
  const own = roundPack(round, 'films', 4);   // your own film pack: at least 4 films, for the 4 answers
  const sources = own ? [pack(own.items)]
    : isXmas() ? [pack(notHidden('films', window.DESCRIBED_BADLY_XMAS)), pack(notHidden('films', window.DESCRIBED_BADLY))] : [pack(notHidden('films', window.DESCRIBED_BADLY))];
  const used = new Set(store.get('usedBadly', []));
  const taken = new Set(), queue = [];
  const pick = lvl => {
    for (const fresh of [true, false]) for (const src of sources) {
      const ok = shuffle(src.filter(f => (!lvl || f.lvl === lvl) && !taken.has(f.t) && used.has(f.t) !== fresh));
      if (ok.length) return ok[0];
    }
    return null;
  };
  for (let i = 0; i < count; i++) {
    const f = pick(BADLY_LEVELS[Math.min(2, Math.floor(i * 3 / count))]) || pick(null);
    if (!f) break;
    taken.add(f.t); queue.push(f);
  }
  return queue.sort((a, b) => BADLY_LEVELS.indexOf(a.lvl) - BADLY_LEVELS.indexOf(b.lvl));
}
function startBadly() {
  const f = S.badlyQueue && S.badlyQueue.shift();
  if (!f) return showRoundEnd();
  const u = store.get('usedBadly', []); u.push(f.t); store.set('usedBadly', u.slice(-150));
  const others = shuffle(f.pack.filter(x => x.t !== f.t)).slice(0, 3).map(x => x.t);
  const options = shuffle([f.t, ...others]);
  S.q = { text: f.d, cat: BADLY_LABEL[f.lvl], options, correctIdx: options.indexOf(f.t), badly: f };
  startAsk();
}

// ================= Picture rounds (Wikimedia Commons pictures from pictures.js, or the pictures folder) =================
const isPictureRound = () => !!S.round && Cfg.isPicture(S.round.type);
const picKey = z => z.set + '|' + z.a;
const sameAnswer = (x, y) => x.trim().toLowerCase() === y.trim().toLowerCase();
/** Pictures for one round, freshest first: from the sets it picked (or all), never one already shown this game.
    In the Christmas theme with no sets picked, the Christmas pictures come first. */
function buildPicQueue(round) {
  const sets = Cfg.pictureSets(round, isXmas());
  const used = new Set(store.get('usedPictures', []));
  const groups = [];
  for (const set of sets) {
    let l;
    if (set === 'mine') {
      l = S.ownPics.map(p => ({ a: p.a, g: p.g, src: p.src, set, own: true, cat: p.g || Cfg.PICTURE_SETS.mine.label, ask: Cfg.PICTURE_SETS.mine.ask }));
    } else if (set.startsWith('pack:')) {   // one of your picture packs
      const pk = packById(set.slice(5));
      if (!pk || pk.kind !== 'pictures') continue;
      l = Cfg.usableItems(pk).map(([a, g, pic]) => {
        const from = Cfg.pictureSource(pic);
        return { a, g, src: Cfg.pictureURL(pic), set, own: from === 'folder', commons: from === 'commons', cat: '🖼️ ' + pk.name, ask: pk.ask || Cfg.PICTURE_SETS.mine.ask };
      });
    } else {
      l = notHidden('pictures', ((window.PICTURES || {})[set] || []).map(x => [x[0], x[1], x[2], set])).map(([a, g, f]) =>
        ({ a, g, src: Cfg.commonsURL(f), set, commons: true, cat: Cfg.PICTURE_SETS[set].label, ask: Cfg.PICTURE_SETS[set].ask }));
    }
    if ((set === 'mine' || set.startsWith('pack:')) && new Set(l.map(z => z.a.toLowerCase())).size < 4) continue;   // need 4 different answers for the buttons
    l.forEach(z => z.pool = l);
    groups.push(l);
  }
  const all = [].concat(...groups).filter(z => !S.askedPics.has(z.a.toLowerCase()));
  const fresh = shuffle(all.filter(z => !used.has(picKey(z)))), stale = shuffle(all.filter(z => used.has(picKey(z))));
  const first = z => isXmas() && !(round.sets && round.sets.length) && z.set === 'christmas' ? 0 : 1;
  const queue = fresh.sort((x, y) => first(x) - first(y)).concat(stale), seen = new Set();
  return queue.filter(z => !seen.has(z.a.toLowerCase()) && seen.add(z.a.toLowerCase()));   // one of each answer
}
const markPicUsed = z => { const u = store.get('usedPictures', []); u.push(picKey(z)); store.set('usedPictures', u.slice(-500)); };
/** Load a picture. Resolves with the <img> once it can be shown, or null if it fails or takes too long. */
function loadImage(src, ms = 9000) {
  return new Promise(resolve => {
    const img = new Image(), t = setTimeout(() => done(null), ms);
    const done = v => { clearTimeout(t); img.onload = img.onerror = null; resolve(v); };
    img.onload = () => done(img.naturalWidth ? img : null);
    img.onerror = () => done(null);
    img.src = src;
  });
}
/** The next picture that loads, with its <img>. null if nothing loads (e.g. no internet and no pictures folder). */
async function nextPicture() {
  let fails = 0;
  for (let tries = 0; tries < 8; tries++) {
    const i = S.picQueue.findIndex(z => z.own || !S.picOffline);
    if (i < 0) return null;
    const z = S.picQueue.splice(i, 1)[0];
    const img = await loadImage(z.src);
    if (img) return { z, img };
    console.warn('Picture failed to load', z.src);
    if (!z.own && ++fails >= 3) S.picOffline = true;   // three Wikimedia pictures in a row: probably no internet
  }
  return null;
}
/** Four answers: the right one and three others from the same set, alike where possible (same group). */
function pictureOptions(z) {
  const pick = l => shuffle([...new Set(l.map(x => x.a))]).filter(a => !sameAnswer(a, z.a));
  let wrong = pick(z.pool.filter(x => x.g === z.g)).slice(0, 3);
  if (wrong.length < 3) wrong = wrong.concat(pick(z.pool).filter(a => !wrong.some(w => sameAnswer(w, a)))).slice(0, 3);
  return shuffle([z.a, ...wrong]);
}
const TILES = 24;
async function startPictureQuestion() {
  const token = S.qToken = {};
  S.phase = 'loading'; updateLights();
  const slow = setTimeout(() => { if (S.qToken === token && S.phase === 'loading') app.innerHTML = '<div class="loading">🖼️ Finding the next picture…</div>'; }, 400);
  const hit = await (S.picNext || nextPicture());
  S.picNext = null; clearTimeout(slow);
  if (S.qToken !== token || S.phase !== 'loading') return;   // the game moved on meanwhile
  if (!hit) {   // nothing loads: play an ordinary question instead
    if (!S.picWarned) { S.picWarned = true; toast(S.picOffline ? 'Can’t load pictures from Wikipedia (no internet?), so this round uses normal questions' : 'Ran out of pictures, so here’s a normal question'); }
    if (!S.pool.length) return showRoundEnd();
    const raw = S.pool.shift(); markUsed(raw.q);
    const options = shuffle([raw.correct, ...raw.wrong]);
    S.q = { text: raw.q, cat: raw.cat, options, correctIdx: options.indexOf(raw.correct) };
    return startAsk();
  }
  const { z, img } = hit;
  markPicUsed(z); S.askedPics.add(z.a.toLowerCase());
  const options = pictureOptions(z);
  const ar = img.naturalWidth / img.naturalHeight;
  const pic = { src: img.src, ar, a: z.a, credit: !!z.commons };
  if (S.round.type === 'reveal') {
    pic.cols = ar >= 1.2 ? 6 : ar >= 0.85 ? 5 : 4;
    pic.rows = Math.max(3, Math.round(TILES / pic.cols));
    pic.order = shuffle([...Array(pic.cols * pic.rows).keys()]);
    pic.opened = 0;
  }
  S.q = { text: z.ask, cat: z.cat, options, correctIdx: options.indexOf(z.a), pic };
  if (S.qIdx + 1 < S.round.count) S.picNext = nextPicture();   // get the next picture loading meanwhile
  startAsk();
}
/** Peek-a-Boo: open tiles as the clock runs (frac 0 → 1). One tile is open at the start; all are open at 85% of the time. */
function updateTiles(frac) {
  const p = S.q.pic, n = p.order.length;
  const want = Math.min(n, 1 + Math.floor(Math.min(1, frac / 0.85) * (n - 1)));
  const tiles = document.querySelectorAll('#tiles .tile');
  if (want > p.opened && tiles.length) {
    for (let k = p.opened; k < want; k++) tiles[p.order[k]]?.classList.add('open');
    if (p.opened) Sound.flip();
    p.opened = want;
  }
  const w = $('#worth'); if (w) w.textContent = revealPoints(Timer.remaining());
}
const revealPoints = remaining => { const c = S.round.cfg; return Math.max(c.minPoints, Math.round(c.maxPoints * remaining / (c.time * 1000) / 10) * 10); };
/** Size the picture to fit its box, keeping its shape (the tiles must cover the picture exactly). */
function fitPicture() {
  const box = $('#pbox'), el = $('#pic'); if (!box || !el || !S.q || !S.q.pic) return;
  const { width: bw, height: bh } = box.getBoundingClientRect(), ar = S.q.pic.ar;
  const w = Math.min(bw, bh * ar);
  el.style.width = Math.floor(w) + 'px'; el.style.height = Math.floor(w / ar) + 'px';
}
addEventListener('resize', fitPicture);

// ================= Game flow =================
async function startGame(keepPlayers = false) {
  finishAllNaming();
  if (!keepPlayers) {
    if (!S.lobby.size) { toast('At least one player must press RED to join'); return; }
    S.players = [...S.lobby.entries()].sort((a, b) => a[0] - b[0]).map(([slot, p]) => ({
      slot, name: (p.name || '').trim() || 'Player', avatar: AVATARS[p.avatar], color: COLORS[p.color], score: 0,
    }));
  }
  S.players.forEach(p => { p.score = 0; p.roundStart = 0; });
  S.bySlot = new Map(S.players.map(p => [p.slot, p]));
  S.rounds = Cfg.plan();
  S.songQueues = {}; S.musicNext = null; S.musicOffline = false; S.musicWarned = false;
  S.asked = new Set(); S.catWarned = new Set();
  S.picQueue = []; S.picNext = null; S.picOffline = false; S.picWarned = false; S.askedPics = new Set();
  S.packPools = {}; S.packWarned = new Set();
  S.phase = 'loading'; S.next = null; updateLights();
  app.innerHTML = '<div class="loading">🎲 Shuffling the questions…</div>';
  const own = S.rounds.some(r => Cfg.isPicture(r.type) && Cfg.pictureSets(r, isXmas()).includes('mine')) ? Cfg.listOwnPictures() : [];
  await loadPacks();   // your packs may have changed on the pack editor page since the lobby opened
  S.pool = await buildPool(S.rounds.reduce((a, r) => a + r.count, 0));
  S.ownPics = await own;
  S.roundIdx = -1;
  nextRound();
}

function nextRound() {
  clearLater(); Timer.stop();
  S.roundIdx++;
  if (S.roundIdx >= S.rounds.length || !S.pool.length) return showFinal();
  S.round = S.rounds[S.roundIdx]; S.qIdx = 0;
  S.round.cfg = Cfg.get(S.round.type);   // timers & points as set on the admin page (fixed for the whole round)
  S.players.forEach(p => p.roundStart = p.score);
  const r = Object.assign(roundLook(S.round), { desc: Cfg.desc(S.round.type, S.round.cfg, isXmas()) });
  S.phase = 'intro'; S.canNextAt = performance.now() + 1500; S.next = nextQuestion;
  if (Cfg.isMusic(S.round.type) && !S.musicNext) S.musicNext = nextTrack();   // fetch the first clip during the intro
  if (S.round.type === 'badly') S.badlyQueue = buildBadlyQueue(S.round);
  if (Cfg.isPicture(S.round.type)) { S.picQueue = buildPicQueue(S.round); S.picNext = nextPicture(); }   // load the first picture during the intro
  S.delta = new Map();
  app.innerHTML = `
    <div class="center">
      <div class="rnum">Round ${S.roundIdx + 1} of ${S.rounds.length}${S.roundIdx === S.rounds.length - 1 ? ' · Final round' : ''}</div>
      <div class="ricon">${r.icon}</div>
      <h1 class="rtitle bulbs">${esc(r.name)}</h1>
      <div class="rdesc">${r.desc}</div>
      ${S.round.cat ? `<div class="rcat">Category: <b>${esc(S.round.cat)}</b></div>` : ''}
      ${S.round.decades && S.round.decades.length ? `<div class="rcat">Songs from the <b>${esc(Cfg.decadesLabel(S.round.decades))}</b></div>` : ''}
      ${S.round.sets && S.round.sets.length ? `<div class="rcat">Pictures: <b>${esc(Cfg.setsLabel(S.round.sets, Object.fromEntries(S.packs.packs.map(p => [p.id, p.name]))))}</b></div>` : ''}
      ${S.round.pack && packById(S.round.pack) ? `<div class="rcat">From the pack <b>${esc(packById(S.round.pack).name)}</b></div>` : ''}
      <div class="strip">${stripHTML()}</div>
      <div class="prompt">Anyone press <span class="redDot"></span> RED (or host presses Enter) to begin</div>
    </div>`;
  Sound.whoosh(); updateLights();
}

function nextQuestion() {
  clearLater(); Timer.stop(); clearTimeout(S.answerTimer); Music.stop();
  const music = isMusicRound();
  if (S.qIdx >= S.round.count || (!Cfg.ownQuestions(S.round.type) && !questionsLeft(S.round))) return showRoundEnd();
  S.answers = new Map(); S.delta = new Map(); S.wagers = new Map(); S.locked = new Set(); S.buzzer = null;
  S.next = null;
  if (music) return startMusicQuestion();
  if (S.round.type === 'badly') return startBadly();
  if (isPictureRound()) return startPictureQuestion();
  const raw = takeQuestion(S.round); S.asked.add(raw.q); markUsed(raw.q);
  const options = shuffle([raw.correct, ...raw.wrong]);
  S.q = { text: raw.q, cat: raw.cat, options, correctIdx: options.indexOf(raw.correct) };
  if (S.round.type === 'wager') startWager();
  else if (S.round.type === 'buzzin') startBuzz();
  else startAsk();
}

function startAsk() {
  clearLater();
  S.phase = 'question';
  S.next = () => endQuestion();   // host can cut the timer short
  renderQuestion();
  Timer.start(S.round.cfg.time, endQuestion);
  updateLights();
}

function answer(slot, btn) {
  if (!S.bySlot.has(slot) || S.answers.has(slot)) return;
  const idx = ANSWER_COLORS.indexOf(btn); if (idx < 0) return;
  S.answers.set(slot, { choice: idx, remaining: Timer.remaining() });
  Sound.lock(); updateStrip(); updateLights();
  if (S.answers.size === S.players.length) later(endQuestion, 500);
}

function endQuestion() {
  if (S.phase !== 'question') return;
  Timer.stop(); clearLater();
  const t = S.round.type, c = S.round.cfg, total = c.time * 1000;
  let anyRight = false;
  for (const p of S.players) {
    const a = S.answers.get(p.slot), ok = !!a && a.choice === S.q.correctIdx;
    if (ok) anyRight = true;
    let d = 0;
    if (t === 'classic') d = ok ? c.points : 0;
    else if (t === 'fastest') d = ok ? Math.max(c.minPoints, Math.round(c.maxPoints * a.remaining / total / 10) * 10) : 0;
    else if (t === 'wager') { const bet = S.wagers.get(p.slot) || Math.min(...c.bets); d = ok ? bet : -bet; }
    else if (t === 'lightning') d = ok ? c.points : (a ? -c.penalty : 0);
    else if (t === 'badly') d = ok ? c[S.q.badly.lvl + 'Points'] : 0;
    else if (t === 'picture') d = ok ? c.points : 0;
    else if (t === 'reveal') d = ok ? revealPoints(a.remaining) : 0;
    else if (Cfg.isMusic(t)) d = ok ? c.points + Math.round(c.speedBonus * a.remaining / total / 10) * 10 : 0;
    applyDelta(p, d);
  }
  anyRight ? Sound.correct() : Sound.timeup();
  reveal();
}

function applyDelta(p, d) {
  const before = p.score;
  p.score = Math.max(0, p.score + d);
  const actual = p.score - before;
  if (actual || d) S.delta.set(p.slot, (S.delta.get(p.slot) || 0) + actual);
}

function reveal() {
  S.phase = 'reveal';
  renderQuestion();
  updateLights();
  const go = () => { S.qIdx++; nextQuestion(); };
  S.next = go;
  later(go, S.round.cfg.reveal * 1000);
}

// ---- Wager round ----
function startWager() {
  S.phase = 'wager';
  const c = S.round.cfg;
  app.innerHTML = `
    <div class="game">
      ${topbarHTML()}
      <div class="timer"><div id="tbar" class="tbar"></div><div id="tnum" class="tnum"></div></div>
      <div class="wager">
        <div class="wlabel">The category is…</div>
        <div class="wcat">${esc(S.q.cat)}</div>
        <div class="wlabel">Place your bets!</div>
        <div class="bets">${c.bets.map((b, i) => `<div class="bet ${ANSWER_COLORS[i]}">${b}</div>`).join('')}</div>
      </div>
      <div id="strip" class="strip">${stripHTML()}</div>
    </div>`;
  S.next = () => startAsk();
  Timer.start(c.wagerTime, startAsk);
  updateLights();
}
function placeWager(slot, btn) {
  if (!S.bySlot.has(slot) || S.wagers.has(slot)) return;
  const idx = ANSWER_COLORS.indexOf(btn); if (idx < 0) return;
  S.wagers.set(slot, S.round.cfg.bets[idx]);
  Sound.lock(); updateStrip(); updateLights();
  if (S.wagers.size === S.players.length) { Timer.stop(); later(startAsk, 800); }
}

// ---- Buzz-in round ----
function startBuzz() {
  const read = S.round.cfg.readTime || 0;
  S.frozen = new Map();
  S.openAt = performance.now() + read * 1000;
  if (!read) return openBuzzers();
  S.phase = 'buzzWait';   // time to read the question: the lights stay off and RED does nothing but freeze you
  S.next = () => openBuzzers();   // the host can open the buzzers early
  renderQuestion();
  Timer.start(read, openBuzzers);
  updateLights();
}
function openBuzzers() {
  const wasWaiting = S.phase === 'buzzWait';
  S.phase = 'buzz'; S.openAt = performance.now();
  // if the host opened the buzzers early, nobody stays frozen longer than the usual freeze from now
  const cap = S.openAt + (S.round.cfg.earlyFreeze || 0) * 1000;
  for (const [slot, until] of S.frozen || []) S.frozen.set(slot, Math.min(until, cap));
  S.next = () => endBuzzQuestion();
  if (wasWaiting) { updateBanner(); updateStrip(); Sound.go(); } else renderQuestion();
  Timer.start(S.round.cfg.time, endBuzzQuestion);
  updateLights();
}
/** Is this player frozen for pressing RED too early? */
const isFrozen = slot => (S.frozen?.get(slot) || 0) > performance.now();
/** RED before the buzzers open (or while frozen): frozen until a few seconds after they open. Each press starts it again. */
function earlyPress(slot) {
  const freeze = S.round.cfg.earlyFreeze || 0;
  if (!S.bySlot.has(slot) || S.locked.has(slot) || !freeze) return;
  const until = Math.max(performance.now(), S.openAt) + freeze * 1000;
  const fresh = !isFrozen(slot);
  S.frozen.set(slot, until);
  if (fresh) { Sound.freeze(); flashLight(slot); updateStrip(); updateBanner(); updateLights(); }   // once per freeze, so spamming doesn't turn into a noise
  else shakeChip(slot);   // pressing again while frozen: show it was seen, and that it only made things worse
  tickFrozen();
  if (!S.freezeTick) S.freezeTick = setInterval(tickFrozen, 200);
}
const BUZZ_PHASES = ['buzzWait', 'buzz', 'buzzAnswer'];
/** Frozen players in the order they were frozen. */
const frozenPlayers = () => S.players.filter(p => isFrozen(p.slot));
/** Keep the ❄️ countdowns on the chips up to date, and tidy up when a freeze ends. */
function tickFrozen() {
  if (!BUZZ_PHASES.includes(S.phase)) { clearInterval(S.freezeTick); S.freezeTick = null; return; }
  let ended = false;
  for (const [slot, until] of S.frozen) {
    const left = until - performance.now();
    const badge = document.querySelector(`.pchip[data-slot="${slot}"] .badge`);
    if (left > 0) { if (badge) badge.textContent = `❄️ ${Math.ceil(left / 1000)}`; }
    else { S.frozen.delete(slot); ended = true; }
  }
  if (ended) { if (S.phase !== 'buzzAnswer') updateStrip(); updateBanner(); updateLights(); }
  if (!S.frozen.size) { clearInterval(S.freezeTick); S.freezeTick = null; }
}
/** Blink a player's buzzer light a few times, so they know from their own hand that they're frozen. */
function flashLight(slot) {
  if (!S.flashing) S.flashing = new Map();
  let n = 0;
  const step = () => {
    if (n >= 6 || !BUZZ_PHASES.includes(S.phase)) { S.flashing.delete(slot); updateLights(); return; }
    S.flashing.set(slot, n % 2 === 0); n++; updateLights(); setTimeout(step, 160);
  };
  step();
}
function shakeChip(slot) {
  const el = document.querySelector(`.pchip[data-slot="${slot}"]`); if (!el) return;
  el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
}
function buzzIn(slot) {
  if (!S.bySlot.has(slot) || S.locked.has(slot)) return;
  S.phase = 'buzzAnswer'; S.buzzer = slot;
  Timer.pause(); Sound.buzz();
  S.answerTimer = setTimeout(() => buzzAnswer(slot, null), S.round.cfg.answerTime * 1000);
  updateBanner(); updateStrip(); updateLights();
}
function buzzAnswer(slot, btn) {
  if (slot !== S.buzzer || S.phase !== 'buzzAnswer') return;
  const idx = btn == null ? -1 : ANSWER_COLORS.indexOf(btn);
  if (btn != null && idx < 0) return;           // ignore red while answering
  clearTimeout(S.answerTimer);
  const p = S.bySlot.get(slot);
  S.answers.set(slot, { choice: idx });
  if (idx === S.q.correctIdx) {
    applyDelta(p, S.round.cfg.points); Sound.correct(); S.buzzer = null;
    return endBuzzQuestion(true);
  }
  applyDelta(p, -S.round.cfg.penalty); Sound.wrong();
  S.locked.add(slot); S.buzzer = null;
  if (idx >= 0) document.querySelectorAll('.ans')[idx]?.classList.add('struck');
  if (S.locked.size >= S.players.length) return endBuzzQuestion();
  S.phase = 'buzz'; Timer.resume();
  updateBanner(); updateStrip(); updateLights();
}
function endBuzzQuestion(someoneRight = false) {
  if (!BUZZ_PHASES.includes(S.phase)) return;
  clearInterval(S.freezeTick); S.freezeTick = null; S.frozen = new Map(); S.flashing = new Map();
  clearTimeout(S.answerTimer); Timer.stop();
  if (!someoneRight) Sound.timeup();
  reveal();
}

function showRoundEnd() {
  clearLater(); Timer.stop(); Music.stop();
  S.phase = 'roundEnd'; S.canNextAt = performance.now() + 2500;
  const last = S.roundIdx >= S.rounds.length - 1 || !S.pool.length;
  S.next = nextRound;
  const sorted = [...S.players].sort((a, b) => b.score - a.score);
  const max = Math.max(1, ...sorted.map(p => p.score));
  app.innerHTML = `
    <div class="center">
      <div class="rnum">End of round ${S.roundIdx + 1}</div>
      <h1 class="rtitle" style="font-size:clamp(2rem,5vw,4rem)">${roundLook(S.round).icon} Scores</h1>
      <div class="board">${sorted.map((p, i) => `
        <div class="brow" style="--pc:${p.color};animation-delay:${i * .1}s">
          <div>${rankOf(sorted, i)}</div><div class="bav">${p.avatar}</div>
          <div class="bbar"><div class="bfill" style="width:${100 * p.roundStart / max}%" data-w="${100 * p.score / max}"></div><div class="bname">${esc(p.name)} <span class="small">${p.score - p.roundStart >= 0 ? '+' : ''}${p.score - p.roundStart}</span></div></div>
          <div class="bscore">${p.score}</div>
        </div>`).join('')}</div>
      <div class="prompt">${last ? 'Press RED or Enter for the final results! 🏆' : `Next up: ${roundLook(S.rounds[S.roundIdx + 1]).icon} ${esc(roundLook(S.rounds[S.roundIdx + 1]).name)} · press RED or Enter`}</div>
    </div>`;
  later(() => document.querySelectorAll('.bfill').forEach(el => el.style.width = el.dataset.w + '%'), 300);
  Sound.fanfare(); updateLights();
}
function rankOf(sorted, i) {
  let r = i; while (r > 0 && sorted[r - 1].score === sorted[i].score) r--;
  return ['🥇', '🥈', '🥉'][r] || (r + 1) + '.';
}

function showFinal() {
  clearLater(); Timer.stop();
  S.phase = 'final'; S.next = null;
  const sorted = [...S.players].sort((a, b) => b.score - a.score);
  const tie = sorted.length > 1 && sorted[0].score === sorted[1].score;
  const podium = sorted.slice(0, 3);
  app.innerHTML = `
    <div class="center">
      <div class="rnum">And the winner is…</div>
      <h1 class="rtitle">${tie ? 'It’s a tie! 🤝' : esc(sorted[0].name) + '!'}</h1>
      <div class="podium">${podium.map((p, i) => `
        <div class="pod p${i + 1}" style="--pc:${p.color}">
          <div class="pav">${p.avatar}</div><div class="pnm">${esc(p.name)}</div>
          <div class="pblock">${['🥇', '🥈', '🥉'][i]}<small>${p.score}</small></div>
        </div>`).join('')}</div>
      ${sorted.length > 3 ? `<div class="others">${sorted.slice(3).map((p, i) => `<span>${i + 4}. ${p.avatar} ${esc(p.name)} <b>${p.score}</b></span>`).join('')}</div>` : ''}
      <div class="btnrow">
        <button class="big" id="againBtn">🔁 Play again</button>
        <button class="ghost" id="lobbyBtn">👥 Change players / settings</button>
      </div>
    </div>`;
  $('#againBtn').onclick = () => startGame(true);
  $('#lobbyBtn').onclick = toLobby;
  S.next = () => startGame(true);
  setTimeout(() => { Sound.fanfare(); confetti(); }, 1300);
  updateLights();
}
function confetti() {
  const bits = isXmas() ? ['❄️', '🎁', '⭐', '❄️', '🔔', '🎄', '✨', '❄️', '🍬'] : ['🎉', '⭐', '✨', '🎊', '🟨', '🟦', '🟥', '🟩', '🟧'];
  for (let i = 0; i < 90; i++) {
    const c = document.createElement('div'); c.className = 'confetti';
    c.textContent = bits[i % bits.length];
    c.style.left = Math.random() * 100 + 'vw'; c.style.fontSize = (14 + Math.random() * 22) + 'px';
    c.style.animationDuration = (2.5 + Math.random() * 3) + 's'; c.style.animationDelay = Math.random() * 1.5 + 's';
    document.body.appendChild(c); setTimeout(() => c.remove(), 7500);
  }
}
function toLobby() {
  clearLater(); Timer.stop(); clearTimeout(S.answerTimer); clearInterval(S.blink); Music.stop(true); S.musicNext = null;
  S.players = []; S.bySlot = new Map();
  showLobby();
}

// ================= Game screen rendering =================
function topbarHTML() {
  const r = roundLook(S.round);
  return `<div class="topbar"><div class="rname">${r.icon} ${esc(r.name)}</div>
    <div>Question ${S.qIdx + 1} / ${S.round.count}</div><div class="cat">${esc(S.q.cat)}</div></div>`;
}
function renderQuestion() {
  const rev = S.phase === 'reveal';
  const timer = `<div class="timer"><div id="tbar" class="tbar" ${rev ? 'style="width:0"' : ''}></div><div id="tnum" class="tnum"></div></div>`;
  if (S.q.pic) {   // picture on the left, question and answers on the right
    app.innerHTML = `
      <div class="game pgame">
        ${topbarHTML()}
        ${timer}
        <div class="prow">
          <div id="pbox" class="pbox">${pictureHTML(rev)}</div>
          <div class="pside">
            <div class="qtext pask bulbs">${esc(S.q.text)}</div>
            <div id="banner" class="banner">${bannerHTML()}</div>
            <div class="answers">${answersHTML(rev)}</div>
          </div>
        </div>
        <div id="strip" class="strip">${stripHTML()}</div>
      </div>`;
    fitPicture();
    return;
  }
  app.innerHTML = `
    <div class="game">
      ${topbarHTML()}
      ${timer}
      <div class="qtext bulbs ${S.q.music ? 'mq' : S.q.badly ? 'bq' : ''}">${S.q.music ? musicHTML(rev) : S.q.badly ? badlyHTML(rev) : esc(S.q.text)}</div>
      <div id="banner" class="banner">${bannerHTML()}</div>
      <div class="answers">${answersHTML(rev)}</div>
      <div id="strip" class="strip">${stripHTML()}</div>
    </div>`;
  if (S.round.type === 'buzzin') S.locked.forEach(s => { const a = S.answers.get(s); if (a && a.choice >= 0 && !rev) document.querySelectorAll('.ans')[a.choice]?.classList.add('struck'); });
}
function answersHTML(rev) {
  return S.q.options.map((o, i) => `
        <div class="ans ${ANSWER_COLORS[i]} ${rev ? (i === S.q.correctIdx ? 'correct' : 'dim') : ''}" style="${rev ? 'animation:none' : ''}">
          <div class="key"></div><div class="atext">${esc(o)}</div>
          <div class="pickers">${rev ? pickersHTML(i) : ''}</div>
        </div>`).join('');
}
function pictureHTML(rev) {
  const p = S.q.pic;
  const tiles = p.order && !rev ? `<div id="tiles" class="tiles" style="--cols:${p.cols};--rows:${p.rows}">${
    p.order.map((_, i) => `<div class="tile ${p.order.indexOf(i) < p.opened ? 'open' : ''}"><span>${isXmas() ? p.order.indexOf(i) + 1 : '?'}</span></div>`).join('')}</div>` : '';
  return `<div id="pic" class="pic"><img src="${esc(p.src)}" alt="">${tiles}
    ${rev ? `<div class="pcap">${esc(p.a)}</div>${p.credit ? '<div class="pcredit">📷 Wikimedia Commons</div>' : ''}` : ''}</div>`;
}
function badlyHTML(rev) {
  const f = S.q.badly;
  return `<div class="bdesc">“${esc(f.d)}”</div>${rev ? `<div class="bfilm">🎬 ${esc(f.t)} · ${f.y}</div>` : ''}`;
}
function musicHTML(rev) {
  const m = S.q.music;
  if (!rev) return `<div class="eq">${'<i></i>'.repeat(9)}</div><div class="mprompt">${esc(S.q.text)}</div>`;
  return `${m.art ? `<img class="mart" src="${esc(m.art)}" alt="">` : '<div class="mart">🎵</div>'}
    <div class="minfo"><div class="mtitle">${esc(m.t)}</div><div class="martist">${esc(m.a)} · ${m.y}</div></div>`;
}
function pickersHTML(i) {
  return S.players.filter(p => S.answers.get(p.slot)?.choice === i)
    .map((p, k) => `<span style="--pc:${p.color};animation-delay:${k * .08}s" title="${esc(p.name)}">${p.avatar}</span>`).join('');
}
function bannerHTML() {
  const t = S.round.type;
  if (S.phase === 'buzzAnswer') {
    const p = S.bySlot.get(S.buzzer);
    return `<span class="who" style="--pc:${p.color}">${p.avatar} ${esc(p.name)}, answer now!</span>`;
  }
  if (S.phase === 'buzzWait' || S.phase === 'buzz') {
    const msg = S.phase === 'buzzWait' ? 'Read the question… wait for your light! Press too early and you’re frozen ❄️'
      : S.locked.size ? 'Wrong! Anyone else? Hit RED!' : 'GO! Hit <span class="redDot"></span> RED to answer!';
    const fz = frozenPlayers();
    if (!fz.length) return msg;
    const names = fz.map(p => `<span class="who frozenWho" style="--pc:${p.color}">${p.avatar} ${esc(p.name)}</span>`).join(' ');
    return `${msg}<div class="frozenMsg">❄️ ${names} pressed too early: frozen!</div>`;
  }
  if (S.phase === 'reveal') {
    if (t === 'buzzin') {
      const w = S.players.find(p => S.answers.get(p.slot)?.choice === S.q.correctIdx);
      return w ? `${w.avatar} ${esc(w.name)} got it!` : 'Nobody got it!';
    }
    const n = S.players.filter(p => S.answers.get(p.slot)?.choice === S.q.correctIdx).length;
    return n === 0 ? 'Nobody got it! 😱' : n === S.players.length && n > 1 ? 'Everybody got it! 🎉' : '';
  }
  if (t === 'fastest') return 'Faster answers score more!';
  if (t === 'reveal' && S.q.pic && S.phase === 'question') return `Worth <b id="worth">${revealPoints(Timer.remaining() || S.round.cfg.time * 1000)}</b> points now. One go each!`;
  return '';
}
function stripHTML() {
  if (S.phase === 'buzzAnswer' && S.bySlot.has(S.buzzer)) {
    const p = S.bySlot.get(S.buzzer);
    return `<div class="spot" style="--pc:${p.color}">
      <div class="spav">${p.avatar}</div>
      <div class="spmid"><div class="spname">${esc(p.name)}</div><div class="spscore">${p.score}</div></div>
      <div class="spav">${p.avatar}</div>
      <div class="spclock" style="animation-duration:${S.round.cfg.answerTime}s"></div>
    </div>`;
  }
  return S.players.map(p => {
    let cls = '', badge = '';
    const a = S.answers.get(p.slot);
    if (S.phase === 'question' && a) { cls = 'locked'; badge = '✔'; }
    if (S.phase === 'wager' && S.wagers.has(p.slot)) { cls = 'locked'; badge = S.wagers.get(p.slot); }
    if (S.phase === 'question' && S.round.type === 'wager') badge = (a ? '✔ ' : '') + (S.wagers.get(p.slot) || Math.min(...S.round.cfg.bets));
    if ((S.phase === 'buzz' || S.phase === 'buzzAnswer') && S.locked.has(p.slot)) cls = 'out';
    else if (BUZZ_PHASES.includes(S.phase) && isFrozen(p.slot)) { cls = 'frozen'; badge = `❄️ ${Math.ceil((S.frozen.get(p.slot) - performance.now()) / 1000)}`; }
    if (S.phase === 'buzzAnswer' && S.buzzer === p.slot) cls = 'buzzing';
    if (S.phase === 'reveal') cls = (S.delta.get(p.slot) || 0) > 0 ? 'right' : a ? 'wrong' : '';
    const d = S.phase === 'reveal' || S.phase === 'buzz' ? S.delta.get(p.slot) : 0;
    return `<div class="pchip ${cls}" data-slot="${p.slot}" style="--pc:${p.color}">
      ${badge ? `<div class="badge">${badge}</div>` : ''}
      ${d ? `<div class="cdelta ${d > 0 ? 'up' : 'down'}">${d > 0 ? '+' : ''}${d}</div>` : ''}
      <div class="cav">${p.avatar}</div><div class="cname">${esc(p.name)}</div><div class="cscore">${p.score}</div>
    </div>`;
  }).join('');
}
function updateStrip()  { const el = $('#strip');  if (el) el.innerHTML = stripHTML(); }
function updateBanner() { const el = $('#banner'); if (el) el.innerHTML = bannerHTML(); }

// ================= Theme (Christmas / Studio) =================
function isXmas() { return S.settings.theme === 'christmas'; }
function applyTheme() {
  const x = isXmas();
  document.body.classList.toggle('xmas', x);
  document.title = x ? 'Sofa Showdown · Christmas Special' : 'Sofa Showdown';
  const lights = $('#lights');
  if (x && !lights.children.length) {
    const cols = ['#ff3b3b', '#ffd21f', '#2fd15d', '#4dabff', '#ff8a1f', '#cc5de8'];
    for (let i = 0; i < 40; i++) {
      const b = document.createElement('i');
      b.style.left = (i * 2.5 + 0.6) + '%';
      b.style.top = (10 + Math.sin(i / 39 * Math.PI * 8) * 3) + 'px';
      b.style.setProperty('--b', cols[i % cols.length]);
      b.style.animationDelay = (Math.random() * 1.6) + 's';
      lights.appendChild(b);
    }
  }
}
// gentle snowfall on a canvas (only drawn while the Christmas theme is on)
(function snow() {
  const cv = $('#snow'), ctx = cv.getContext('2d');
  let flakes = [];
  const resize = () => {
    cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio;
    flakes = Array.from({ length: 110 }, () => ({ x: Math.random() * cv.width, y: Math.random() * cv.height,
      r: (1 + Math.random() * 2.6) * devicePixelRatio, s: .3 + Math.random() * .9, w: Math.random() * Math.PI * 2 }));
  };
  addEventListener('resize', resize); resize();
  (function draw() {
    requestAnimationFrame(draw);
    if (!isXmas()) return;
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    for (const f of flakes) {
      f.y += f.s * devicePixelRatio; f.w += .01; f.x += Math.sin(f.w) * .4 * devicePixelRatio;
      if (f.y > cv.height + 5) { f.y = -5; f.x = Math.random() * cv.width; }
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
    }
  })();
})();

// ================= Boot =================
// first Christmas run: switch the default question pack to the festive one
if (isXmas() && !S.settings.xmasDefaulted) {
  if (S.settings.source === 'builtin') S.settings.source = 'christmas';
  S.settings.xmasDefaulted = true; store.set('settings', S.settings);
}
applyTheme();
showLobby();
/** Your packs changed (or first loaded): refresh the lobby's pack choices without redrawing it (keeps any name being typed). */
async function refreshPacks() {
  await loadPacks();
  if (S.phase !== 'lobby' || !$('#setSource')) return;
  $('#setSource').innerHTML = sourceOptions(); updateSetupInfo();
}
refreshPacks();
// the admin page (another tab) saves to localStorage: refresh the lobby's summary when it does
addEventListener('storage', e => {
  if (e.key === 'sofa_packsChanged') return refreshPacks();   // saved on the pack editor page
  if (!['sofa_plan', 'sofa_roundCfg', 'sofa_settings'].includes(e.key) || S.phase !== 'lobby') return;
  if (e.key === 'sofa_settings') { Object.assign(S.settings, store.get('settings', {})); applyTheme(); showLobby(); }
  else updateSetupInfo();   // line-up / timers changed: just refresh the summary (keeps any name being typed)
});
Input.init();
