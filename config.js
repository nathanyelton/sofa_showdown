'use strict';
/* Shared game configuration: round types, their timers/points, and the game plan (round line-up).
   Used by the game (index.html) and the admin page (admin.html). Saved in this browser's localStorage. */
window.SofaConfig = (() => {
  const KEY_TYPES = 'sofa_roundCfg', KEY_PLAN = 'sofa_plan', KEY_QUIZZES = 'sofa_quizzes';

  // Every editable setting of a round type. kind: 'sec' (seconds), 'pts' (points) or 'bets' (4 amounts).
  const TYPES = {
    classic: {
      name: 'Warm-Up', icon: '🔥', xname: 'Mince Pie Warm-Up', xicon: '🥧',
      about: 'Everyone answers every question. A fixed score for each right answer.',
      fields: {
        time:   { kind: 'sec', label: 'Answer time', def: 15, min: 3, max: 120 },
        points: { kind: 'pts', label: 'Points for a right answer', def: 500 },
        reveal: { kind: 'sec', label: 'Show the answer for', def: 4.5, min: 1, max: 30, step: 0.5 },
      },
    },
    fastest: {
      name: 'Quick Draw', icon: '⚡', xname: 'Reindeer Rush', xicon: '🦌',
      about: 'Everyone answers. The faster a right answer, the more it scores.',
      fields: {
        time:      { kind: 'sec', label: 'Answer time', def: 12, min: 3, max: 120 },
        maxPoints: { kind: 'pts', label: 'Points for an instant right answer', def: 1000 },
        minPoints: { kind: 'pts', label: 'Points for a last-second right answer', def: 100 },
        reveal:    { kind: 'sec', label: 'Show the answer for', def: 4.5, min: 1, max: 30, step: 0.5 },
      },
    },
    buzzin: {
      name: 'Hit the Red', icon: '🔴', xname: 'Red Nose Dash', xicon: '🔴',
      about: 'First to press RED gets to answer. Wrong answers are locked out of that question.',
      fields: {
        readTime:   { kind: 'sec', label: 'Reading time before the buzzers open', def: 4, min: 0, max: 20, step: 0.5 },
        earlyFreeze:{ kind: 'sec', label: 'Frozen for pressing RED too early', def: 3, min: 0, max: 15, step: 0.5 },
        time:       { kind: 'sec', label: 'Time for someone to buzz in', def: 15, min: 3, max: 120 },
        answerTime: { kind: 'sec', label: 'Time to answer after buzzing', def: 6, min: 2, max: 60 },
        points:     { kind: 'pts', label: 'Points for a right answer', def: 500 },
        penalty:    { kind: 'pts', label: 'Points lost for a wrong answer', def: 250 },
        reveal:     { kind: 'sec', label: 'Show the answer for', def: 4.5, min: 1, max: 30, step: 0.5 },
      },
    },
    wager: {
      name: 'High Stakes', icon: '💰', xname: 'Santa’s Sack', xicon: '🎁',
      about: 'Players see the category, bet, then answer. Right wins the bet, wrong loses it.',
      fields: {
        wagerTime: { kind: 'sec', label: 'Betting time', def: 10, min: 3, max: 60 },
        time:      { kind: 'sec', label: 'Answer time', def: 15, min: 3, max: 120 },
        bets:      { kind: 'bets', label: 'Bets, highest first (blue, orange, green, yellow)', def: [1000, 750, 500, 250] },
        reveal:    { kind: 'sec', label: 'Show the answer for', def: 4.5, min: 1, max: 30, step: 0.5 },
      },
    },
    lightning: {
      name: 'Lightning Finale', icon: '🌩️', xname: 'Sleigh Ride Finale', xicon: '🛷',
      about: 'Rapid fire with a short clock. Wrong answers cost points.',
      fields: {
        time:    { kind: 'sec', label: 'Answer time', def: 7, min: 2, max: 60 },
        points:  { kind: 'pts', label: 'Points for a right answer', def: 250 },
        penalty: { kind: 'pts', label: 'Points lost for a wrong answer', def: 250 },
        reveal:  { kind: 'sec', label: 'Show the answer for', def: 2.8, min: 1, max: 30, step: 0.5 },
      },
    },
    decade: {
      name: 'Decade Detective', icon: '📻', xname: 'Christmas Time Machine', xicon: '🕰️', music: true,
      about: 'A hit song plays. Which decade is it from? Needs internet for the song clips.',
      fields: {
        time:       { kind: 'sec', label: 'Answer time (the 30 s clip restarts if longer)', def: 20, min: 5, max: 60 },
        points:     { kind: 'pts', label: 'Points for a right answer', def: 500 },
        speedBonus: { kind: 'pts', label: 'Extra for an instant answer (shrinks as the clock runs)', def: 250 },
        reveal:     { kind: 'sec', label: 'Show the answer for', def: 6, min: 1, max: 30, step: 0.5 },
      },
    },
    artist: {
      name: 'Who Sings It?', icon: '🎤', xname: 'Who Sings This Christmas?', xicon: '🎤', music: true,
      about: 'A song plays. Pick who sings it. Needs internet for the song clips.',
      fields: {
        time:       { kind: 'sec', label: 'Answer time (the 30 s clip restarts if longer)', def: 20, min: 5, max: 60 },
        points:     { kind: 'pts', label: 'Points for a right answer', def: 500 },
        speedBonus: { kind: 'pts', label: 'Extra for an instant answer (shrinks as the clock runs)', def: 250 },
        reveal:     { kind: 'sec', label: 'Show the answer for', def: 6, min: 1, max: 30, step: 0.5 },
      },
    },
    songname: {
      name: 'Song Spotter', icon: '🎧', xname: 'Jingle Spotter', xicon: '🔔', music: true,
      about: 'A song plays. Pick its title. Needs internet for the song clips.',
      fields: {
        time:       { kind: 'sec', label: 'Answer time (the 30 s clip restarts if longer)', def: 20, min: 5, max: 60 },
        points:     { kind: 'pts', label: 'Points for a right answer', def: 500 },
        speedBonus: { kind: 'pts', label: 'Extra for an instant answer (shrinks as the clock runs)', def: 250 },
        reveal:     { kind: 'sec', label: 'Show the answer for', def: 6, min: 1, max: 30, step: 0.5 },
      },
    },
    badly: {
      name: 'Described Badly', icon: '🙃', xname: 'Badly Wrapped Films', xicon: '🎀', own: true,
      about: 'A family film, described really badly. Name the film! Goes from easy to sneaky, and sneakier films score more.',
      fields: {
        time:         { kind: 'sec', label: 'Answer time', def: 20, min: 5, max: 120 },
        easyPoints:   { kind: 'pts', label: 'Points for an easy film', def: 300 },
        mediumPoints: { kind: 'pts', label: 'Points for a medium film', def: 500 },
        sneakyPoints: { kind: 'pts', label: 'Points for a sneaky film', def: 750 },
        reveal:       { kind: 'sec', label: 'Show the answer for', def: 5, min: 1, max: 30, step: 0.5 },
      },
    },
    picture: {
      name: 'Picture This', icon: '🖼️', xname: 'Christmas Snapshot', xicon: '📸', own: true, pictures: true,
      about: 'A picture appears. Who or what is it? Pictures come from Wikipedia (needs internet) or your own pictures folder.',
      fields: {
        time:   { kind: 'sec', label: 'Answer time', def: 15, min: 3, max: 120 },
        points: { kind: 'pts', label: 'Points for a right answer', def: 500 },
        reveal: { kind: 'sec', label: 'Show the answer for', def: 5, min: 1, max: 30, step: 0.5 },
      },
    },
    reveal: {
      name: 'Peek-a-Boo', icon: '🧩', xname: 'Advent Doors', xicon: '🚪', own: true, pictures: true,
      about: 'A picture hides behind tiles that flip away one by one. Answer early for more points, but you only get one go.',
      fields: {
        time:      { kind: 'sec', label: 'Answer time (the picture is fully shown near the end)', def: 20, min: 5, max: 60 },
        maxPoints: { kind: 'pts', label: 'Points for a right answer straight away', def: 1000 },
        minPoints: { kind: 'pts', label: 'Points for a last-second right answer', def: 100 },
        reveal:    { kind: 'sec', label: 'Show the answer for', def: 5, min: 1, max: 30, step: 0.5 },
      },
    },
  };

  /** Picture rounds draw from these sets (pictures.js), plus 'mine': the pictures folder next to the game.
      ask = the question on screen. The Christmas set is only used when the Christmas theme is on, unless a round picks it. */
  const PICTURE_SETS = {
    landmarks: { label: '🏛️ Landmarks',   ask: 'Which famous place is this?' },
    animals:   { label: '🐾 Animals',     ask: 'What animal is this?' },
    people:    { label: '⭐ Famous Faces', ask: 'Who is this?' },
    flags:     { label: '🏳️ Flags',       ask: 'Which country’s flag is this?' },
    food:      { label: '🍽️ Food',        ask: 'What food is this?' },
    christmas: { label: '🎄 Christmas',   ask: 'What is this?', xmas: true },
    mine:      { label: '📁 My Pictures', ask: 'Who or what is this?' },
  };
  /** The sets a picture round uses: the ones it picked, or all of them (Christmas only in the Christmas theme). */
  const pictureSets = (round, xmas) => round.sets && round.sets.length ? round.sets
    : Object.keys(PICTURE_SETS).filter(k => xmas || !PICTURE_SETS[k].xmas);
  /** "Animals & Flags" style label ('' when it's every set). packNames: {id: name} for your own picture packs. */
  function setsLabel(sets, packNames = {}) {
    const l = (sets || []).map(k => PICTURE_SETS[k] ? PICTURE_SETS[k].label.replace(/^\S+\s/, '') : packNames[k.slice(5)] || 'a deleted pack');
    return l.length > 1 ? l.slice(0, -1).join(', ') + ' & ' + l[l.length - 1] : l.join('');
  }

  /** Your own pictures: image files in the pictures folder (one level of sub-folders too), read from the
      local server's folder listing. The file name is the answer: 'Auntie Sue.jpg', or 'Auntie Sue (2).jpg' for a second one.
      Returns [{a: answer, g: sub-folder ('' at the top), src}]; [] if there's no folder or it can't be read. */
  async function listOwnPictures() {
    const IMG = /\.(jpe?g|png|gif|webp|avif|bmp)$/i;
    const links = async dir => {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 4000);
      try {
        const res = await fetch(dir, { signal: ctl.signal, cache: 'no-store' });
        if (!res.ok) return [];
        const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
        return [...doc.querySelectorAll('a[href]')].map(a => a.getAttribute('href')).filter(h => !/^([a-z]+:|\/|\?|#|\.\.)/i.test(h));
      } catch { return []; } finally { clearTimeout(t); }
    };
    const name = href => decodeURIComponent(href.split('/').pop()).replace(IMG, '').replace(/_/g, ' ').replace(/\s*\(\d+\)\s*$/, '').trim();
    const out = [];
    for (const h of await links('pictures/')) {
      if (h.endsWith('/')) {
        const g = decodeURIComponent(h.slice(0, -1));
        for (const f of await links('pictures/' + h)) if (IMG.test(f) && !f.includes('/')) out.push({ a: name(f), g, src: 'pictures/' + h + f });
      } else if (IMG.test(h)) out.push({ a: name(h), g: '', src: 'pictures/' + h });
    }
    return out.filter(p => p.a);
  }

  // ---- Your own packs: made on the pack editor page (editor.html), saved by serve.py as .json files in the packs folder ----
  /** The four kinds of pack. cols = the columns of one item, in the same order as the built-in packs store them. */
  const PACK_KINDS = {
    questions: { label: 'Quiz questions', icon: '❓', one: 'question', many: 'questions',
                 about: 'Multiple-choice questions for every round except music, Described Badly and picture rounds.',
                 cols: [{ k: 'cat', label: 'Category', ph: 'General' }, { k: 'q', label: 'Question', wide: true }, { k: 'a', label: 'Right answer', right: true },
                        { k: 'w1', label: 'Wrong answer' }, { k: 'w2', label: 'Wrong answer' }, { k: 'w3', label: 'Wrong answer' }] },
    films:     { label: 'Described Badly films', icon: '🙃', one: 'film', many: 'films',
                 about: 'Films for the Described Badly round. The wrong answers are other films from the same pack, so it needs at least 4.',
                 cols: [{ k: 'lvl', label: 'Level', options: ['easy', 'medium', 'sneaky'] }, { k: 't', label: 'Film title', right: true },
                        { k: 'y', label: 'Year', num: true }, { k: 'd', label: 'Bad description', wide: true }] },
    songs:     { label: 'Music songs', icon: '🎵', one: 'song', many: 'songs',
                 about: 'Songs for the music rounds. Each one needs a preview clip on Apple Music, and the year is the answer in Decade Detective, so use the year it first came out.',
                 cols: [{ k: 't', label: 'Song title', right: true }, { k: 'a', label: 'Artist' }, { k: 'y', label: 'Year', num: true }] },
    pictures:  { label: 'Pictures', icon: '🖼️', one: 'picture', many: 'pictures',
                 about: 'Pictures for the picture rounds. Wrong answers are other pictures from the pack, from the same group where possible, so it needs at least 4 different answers.',
                 cols: [{ k: 'a', label: 'Answer', right: true }, { k: 'g', label: 'Group (optional)', ph: 'e.g. cats' }, { k: 'p', label: 'Picture', pic: true, wide: true }] },
  };
  const str = v => v == null ? '' : String(v).trim();
  /** One item of a pack as an array in its kind's column order, with the text trimmed. */
  function cleanItem(kind, item) {
    const n = PACK_KINDS[kind].cols.length;
    const a = Array.isArray(item) ? item.slice(0, n) : [];
    while (a.length < n) a.push('');
    return a.map((v, i) => PACK_KINDS[kind].cols[i].num && str(v) !== '' && Number.isFinite(Number(v)) ? Number(v) : str(v));   // a year that isn't a number yet stays as typed
  }
  /** What's wrong with an item ('' if it can be used in the game). */
  function itemProblem(kind, item) {
    const x = cleanItem(kind, item), year = y => Number.isInteger(y) && y >= 1900 && y <= 2100;
    switch (kind) {
      case 'questions': {
        if (!x[1]) return 'Needs a question';
        if (!x[2]) return 'Needs the right answer';
        if (x.slice(3).some(w => !w)) return 'Needs 3 wrong answers';
        const l = x.slice(2).map(v => v.toLowerCase());
        if (new Set(l).size < 4) return 'The 4 answers must all be different';
        return '';
      }
      case 'films':
        if (!['easy', 'medium', 'sneaky'].includes(x[0])) return 'Level must be easy, medium or sneaky';
        if (!x[1]) return 'Needs the film title';
        if (!year(x[2])) return 'Needs the year (e.g. 1995)';
        if (!x[3]) return 'Needs the bad description';
        return '';
      case 'songs':
        if (!x[0]) return 'Needs the song title';
        if (!x[1]) return 'Needs the artist';
        if (!year(x[2])) return 'Needs the year it came out (e.g. 1984)';
        return '';
      case 'pictures':
        if (!x[0]) return 'Needs the answer';
        if (!x[2]) return 'Needs a picture';
        return '';
    }
    return 'Unknown kind of pack';
  }
  /** A key that says two items are the same question / film / song / picture (used for duplicates and for hiding built-ins). */
  function itemKey(kind, item) {
    const x = cleanItem(kind, item), low = v => String(v).toLowerCase();
    return kind === 'questions' ? low(x[1]) : kind === 'songs' ? low(x[0] + '|' + x[1]) : low(x[kind === 'films' ? 1 : 0]);
  }
  /** Where a picture item's picture comes from: a web address, a file in the pictures folder, or a Wikimedia Commons file name. */
  const pictureSource = p => /^https?:\/\//i.test(p) ? 'web' : /^pictures\//i.test(p) ? 'folder' : 'commons';
  const commonsURL = (f, width = 1280) => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(String(f).replace(/^File:/i, '').replace(/ /g, '_'))}?width=${width}`;
  const pictureURL = (p, width) => pictureSource(p) === 'commons' ? commonsURL(p, width) : p;
  /** A pack with only valid fields (items that aren't usable yet are kept, so nothing typed is lost). */
  function cleanPack(p) {
    if (!p || typeof p !== 'object' || !PACK_KINDS[p.kind] || !Array.isArray(p.items)) return null;
    const out = { sofaShowdownPack: 1, kind: p.kind, name: str(p.name).slice(0, 60) || 'My pack',
                  items: p.items.map(i => cleanItem(p.kind, i)).filter(i => i.some(v => v !== '')) };
    if (p.id) out.id = String(p.id);
    if (p.kind === 'pictures') out.ask = str(p.ask).slice(0, 80);
    return out;
  }
  /** The items of a pack that can be used in the game. */
  const usableItems = p => p.items.filter(i => !itemProblem(p.kind, i)).map(i => cleanItem(p.kind, i));
  /** Your packs and the hidden built-in items, from the local server: { ok, packs: [...], hidden: {kind: [keys]} }.
      ok is false when the server can't be reached or is an older one without packs (then there are none). */
  async function loadPacks() {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 4000);
    try {
      const res = await fetch('api/packs', { signal: ctl.signal, cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const j = await res.json();
      const hidden = {};
      for (const k of Object.keys(PACK_KINDS)) hidden[k] = Array.isArray(j.hidden && j.hidden[k]) ? j.hidden[k].map(String) : [];
      return { ok: true, packs: (j.packs || []).map(cleanPack).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name)), hidden };
    } catch (e) {
      return { ok: false, packs: [], hidden: { questions: [], films: [], songs: [], pictures: [] } };
    } finally { clearTimeout(t); }
  }

  // ---- Song clips: 30-second previews from Apple's iTunes Search API (used by the game and by the pack editor) ----
  const normTxt = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/\(.*?\)|\[.*?\]/g, ' ').replace(/&/g, ' and ').replace(/\b(the|feat|ft)\b/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
  const compact = t => normTxt(t).replace(/ /g, '');
  const NOT_ORIGINAL = /\b(live|karaoke|remix|instrumental|cover|tribute|acoustic|demo|version|sped up|slowed|re-?recorded|medley)\b/i;
  function sameArtist(ours, theirs) {
    const a = compact(ours), b = compact(theirs);
    if (!a || !b) return false;
    if (a.includes(b) || b.includes(a)) return true;
    const longest = normTxt(ours).split(' ').sort((x, y) => y.length - x.length)[0] || '';
    return longest.length >= 4 && normTxt(theirs).split(' ').includes(longest);
  }
  function sameTitle(ours, theirs) {
    const a = compact(ours), b = compact(theirs);
    return !!a && !!b && (b.startsWith(a) || (a.startsWith(b) && b.length >= Math.max(4, a.length * 0.6)));   // 'Cold' must not match 'Cold Heart'
  }
  /** Find a preview clip for a song {t: title, a: artist, y: year}. Picks the original recording: right artist + title,
      nearest release year, no live/remix/karaoke. Resolves with {url, art, year, track, artist} or null if there's no clip;
      throws if Apple can't be reached. */
  async function findPreview(song) {
    const region = ((navigator.language || 'en-US').split('-')[1] || 'US').toUpperCase();
    const term = (song.a.split(/ & | and /)[0] + ' ' + song.t).replace(/[()[\]!?.,']/g, ' ');
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 6000);
    let res;
    try {
      res = await fetch(`https://itunes.apple.com/search?media=music&entity=song&limit=25&country=${region}&term=${encodeURIComponent(term)}`, { signal: ctl.signal });
    } finally { clearTimeout(timer); }
    if (!res.ok) { if (res.status === 403 || res.status === 429) throw new Error('Apple Music is busy (too many searches)'); return null; }
    const { results = [] } = await res.json();
    const ok = results.filter(r => r.previewUrl && sameArtist(song.a, r.artistName) && sameTitle(song.t, r.trackName));
    if (!ok.length) return null;
    const score = r => Math.abs((parseInt(r.releaseDate) || 3000) - song.y) + (NOT_ORIGINAL.test(r.trackName + ' ' + r.collectionName) ? 40 : 0);
    ok.sort((p, q) => score(p) - score(q));
    const best = ok[0];
    return { url: best.previewUrl, art: (best.artworkUrl100 || '').replace('100x100bb', '400x400bb'),
             year: parseInt(best.releaseDate) || null, track: best.trackName, artist: best.artistName };
  }

  const PRESETS = {
    quick:    { label: 'Quick (3 rounds)',    plan: [['classic', 4], ['fastest', 4], ['lightning', 6]] },
    standard: { label: 'Standard (4 rounds)', plan: [['classic', 5], ['fastest', 5], ['buzzin', 5], ['lightning', 8]] },
    party:    { label: 'Party (5 rounds)',    plan: [['classic', 5], ['fastest', 5], ['buzzin', 5], ['wager', 5], ['lightning', 8]] },
    pictures: { label: 'Picture Show (5 rounds)', plan: [['classic', 5], ['picture', 6], ['fastest', 5], ['reveal', 6], ['lightning', 8]] },
    family:   { label: 'Family Night (5 rounds)', plan: [['classic', 5], ['badly', 6], ['fastest', 5], ['buzzin', 5], ['lightning', 8]] },
    music:    { label: 'Music Night (5 rounds)', plan: [['classic', 5], ['decade', 5], ['artist', 5], ['songname', 5], ['lightning', 8]] },
    marathon: { label: 'Marathon (6 rounds)', plan: [['classic', 6], ['fastest', 6], ['buzzin', 6], ['wager', 5], ['fastest', 6], ['lightning', 10]] },
  };

  const read = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

  function clean(type, key, v) {
    const f = TYPES[type].fields[key];
    if (f.kind === 'bets') {
      const arr = Array.isArray(v) ? v : String(v).split(/[ ,;]+/);
      const nums = arr.map(Number).filter(n => Number.isFinite(n) && n >= 0).map(Math.round);
      return nums.length === 4 ? nums.sort((a, b) => b - a) : f.def.slice();   // highest bet on blue, the top button
    }
    let n = Number(v);
    if (!Number.isFinite(n)) return f.def;
    if (f.kind === 'pts') return Math.max(0, Math.min(100000, Math.round(n)));
    return Math.max(f.min, Math.min(f.max, Math.round(n * 2) / 2));   // seconds, to the nearest half second
  }

  /** Settings for one round type: defaults merged with anything the admin saved. */
  function get(type) {
    const saved = (read(KEY_TYPES, {}) || {})[type] || {};
    const out = {};
    for (const [k, f] of Object.entries(TYPES[type].fields)) out[k] = k in saved ? clean(type, k, saved[k]) : (Array.isArray(f.def) ? f.def.slice() : f.def);
    return out;
  }
  function set(type, key, value) {
    const all = read(KEY_TYPES, {}) || {};
    all[type] = Object.assign({}, all[type], { [key]: clean(type, key, value) });
    write(KEY_TYPES, all);
  }
  function resetType(type) { const all = read(KEY_TYPES, {}) || {}; delete all[type]; write(KEY_TYPES, all); }

  /** One round of the line-up with only valid values.
      cat = only ask questions from this category ('' = any); decades = music rounds only play songs from these ([] = all);
      sets = picture rounds only show pictures from these sets ([] = all; 'pack:<id>' is one of your picture packs);
      pack = take the questions / films / songs from this pack of yours ('' = the usual ones). */
  function cleanRound(r) {
    const decades = isMusic(r.type) && Array.isArray(r.decades)
      ? [...new Set(r.decades.map(Number).filter(d => d >= 1900 && d <= 2100 && d % 10 === 0))].sort((a, b) => a - b) : [];
    const sets = hasSets(r.type) && Array.isArray(r.sets)
      ? Object.keys(PICTURE_SETS).filter(k => r.sets.includes(k)).concat(r.sets.filter(k => /^pack:[a-z0-9-]+$/.test(k))) : [];
    const pack = packKind(r.type) && !hasSets(r.type) && /^[a-z0-9-]{1,60}$/.test(r.pack || '') ? r.pack : '';
    return { type: r.type, count: Math.max(1, Math.min(50, Math.round(+r.count) || 5)), name: String(r.name || '').slice(0, 40),
             cat: ownQuestions(r.type) ? '' : String(r.cat || '').slice(0, 80), decades, sets, pack };
  }
  /** The round line-up: [{type, count, name, cat, decades, sets, pack}] */
  function plan() {
    const p = read(KEY_PLAN, null);
    const ok = Array.isArray(p) && p.length && p.every(r => r && TYPES[r.type]);
    return ok ? p.map(cleanRound) : fromPreset('standard');
  }
  /** "1980s & 1990s" style label for a decade filter ('' when it's all decades). */
  function decadesLabel(decades) {
    const l = (decades || []).map(d => d + 's');
    return l.length > 1 ? l.slice(0, -1).join(', ') + ' & ' + l[l.length - 1] : l.join('');
  }
  function setPlan(p) { write(KEY_PLAN, p); }
  function fromPreset(key) { return PRESETS[key].plan.map(([type, count]) => ({ type, count, name: '', cat: '', decades: [], sets: [], pack: '' })); }
  function resetAll() { localStorage.removeItem(KEY_TYPES); localStorage.removeItem(KEY_PLAN); }

  // ---- Saved quizzes: a named line-up plus the timers & points, kept in this browser or in a file ----
  /** Timers & points with only valid values, for saving or loading. */
  function cleanRoundCfg(cfg) {
    const out = {};
    for (const [type, vals] of Object.entries(cfg || {})) {
      if (!TYPES[type] || !vals || typeof vals !== 'object') continue;
      for (const [k, v] of Object.entries(vals)) if (TYPES[type].fields[k]) (out[type] = out[type] || {})[k] = clean(type, k, v);
    }
    return out;
  }
  /** The current set-up as a quiz object. */
  function currentQuiz(name) {
    return { sofaShowdownQuiz: 1, name: String(name).trim().slice(0, 60), saved: new Date().toISOString(), plan: plan(), roundCfg: cleanRoundCfg(read(KEY_TYPES, {})) };
  }
  /** Check a quiz object (e.g. from a file). Returns a clean copy, or null if it isn't a Sofa Showdown quiz. */
  function checkQuiz(q) {
    if (!q || typeof q !== 'object' || !Array.isArray(q.plan)) return null;
    const rounds = q.plan.filter(r => r && TYPES[r.type]);
    if (!rounds.length) return null;
    return { sofaShowdownQuiz: 1, name: String(q.name || 'Imported quiz').trim().slice(0, 60) || 'Imported quiz', saved: String(q.saved || new Date().toISOString()),
             plan: rounds.map(cleanRound),
             roundCfg: cleanRoundCfg(q.roundCfg) };
  }
  function quizzes() { const l = read(KEY_QUIZZES, []); return Array.isArray(l) ? l.map(checkQuiz).filter(Boolean) : []; }
  /** Save a quiz under its name, replacing one with the same name. */
  function saveQuiz(q) {
    q = checkQuiz(q); if (!q) return false;
    const l = quizzes().filter(x => x.name.toLowerCase() !== q.name.toLowerCase());
    l.push(q); l.sort((a, b) => a.name.localeCompare(b.name)); write(KEY_QUIZZES, l); return true;
  }
  function deleteQuiz(name) { write(KEY_QUIZZES, quizzes().filter(x => x.name !== name)); }
  /** Make a quiz the current set-up: its line-up and its timers & points. */
  function useQuiz(q) { q = checkQuiz(q); if (!q) return false; setPlan(q.plan); write(KEY_TYPES, q.roundCfg); return true; }

  /** How a round looks on screen (custom name > theme name > default name). */
  function look(round, xmas) {
    const t = TYPES[round.type];
    return { name: round.name || (xmas ? t.xname : t.name), icon: xmas ? t.xicon : t.icon };
  }

  /** Player-facing rules text for the round intro screen, built from the live settings. */
  function desc(type, c, xmas) {
    const s = n => `${n} second${n === 1 ? '' : 's'}`;
    switch (type) {
      case 'classic':
        return `Everyone answers with a coloured button. <b>${c.points} points</b> for every correct answer. ${s(c.time)} per question.`;
      case 'fastest':
        return `Answer fast! Points drop as the clock runs: up to <b>${c.maxPoints}</b> for an instant right answer, at least <b>${c.minPoints}</b>. ${s(c.time)} per question.`;
      case 'buzzin':
        return `${xmas ? 'Bop your <b>RED</b> nose button' : 'Slam your <b>RED</b> button'} first, then answer within ${s(c.answerTime)}. Right: <b>+${c.points}</b>. Wrong: <b>−${c.penalty}</b> and you’re out of that question.${c.readTime ? ` Wait for your light: the buzzers open after ${s(c.readTime)}${c.earlyFreeze ? `, and pressing early freezes you for ${s(c.earlyFreeze)}` : ''}.` : ''}`;
      case 'wager': {
        const cols = ['blue', 'orange', 'green', 'yellow'];
        return `You’ll see the category first. Bet with ${c.bets.map((b, i) => `<span class="dot ${cols[i]}"></span> ${b}`).join(' · ')}. Right wins your bet, wrong loses it. (No bet = ${Math.min(...c.bets)})`;
      }
      case 'decade': case 'artist': case 'songname': {
        const ask = { decade: 'Which <b>decade</b> is it from?', artist: '<b>Who sings it?</b>', songname: 'What’s the <b>song called</b>?' }[type];
        return `🎵 ${xmas ? 'A Christmas hit' : 'A hit song'} plays. ${ask} <b>${c.points} points</b>, plus up to <b>${c.speedBonus}</b> more for a fast answer. ${s(c.time)} per song.`;
      }
      case 'badly':
        return `🎬 ${xmas ? 'A Christmas film' : 'A family film'}, described really badly. Which film is it? Easy <b>${c.easyPoints}</b> · Medium <b>${c.mediumPoints}</b> · Sneaky <b>${c.sneakyPoints}</b>. ${s(c.time)} per film.`;
      case 'picture':
        return `🖼️ A picture appears. Who or what is it? <b>${c.points} points</b> for a right answer. ${s(c.time)} per picture.`;
      case 'reveal':
        return `🧩 A picture hides behind ${xmas ? 'advent doors that open' : 'tiles that flip away'} one by one. Answer early for up to <b>${c.maxPoints}</b> points, at least <b>${c.minPoints}</b>. Your first answer is final! ${s(c.time)} per picture.`;
      case 'lightning':
        return `Rapid fire! Only ${s(c.time)} per question. Right <b>+${c.points}</b>, wrong <b>−${c.penalty}</b>. Anything can happen!`;
    }
    return '';
  }

  /** Longest a question of this type can take, in seconds (for the admin's time estimate). */
  function maxSeconds(type) {
    const c = get(type);
    return (c.wagerTime || 0) + (c.readTime || 0) + c.time + (c.answerTime ? c.answerTime * 2 : 0) + c.reveal + 1;
  }

  const isMusic = type => !!(TYPES[type] && TYPES[type].music);
  const hasDecades = type => isMusic(type);
  const isPicture = type => !!(TYPES[type] && TYPES[type].pictures);
  const hasSets = type => isPicture(type);
  /** Rounds that bring their own questions (music clips, badly described films, pictures) rather than using the question pack. */
  const ownQuestions = type => !!(TYPES[type] && (TYPES[type].music || TYPES[type].own));

  /** Which kind of pack of yours a round type can use ('' if none). */
  const packKind = type => !TYPES[type] ? '' : isMusic(type) ? 'songs' : isPicture(type) ? 'pictures' : type === 'badly' ? 'films' : TYPES[type].own ? '' : 'questions';

  /** Rounds that take questions from the pack can be limited to one category. */
  const hasCategory = type => !!TYPES[type] && !ownQuestions(type);

  return { PACK_KINDS, cleanItem, itemProblem, itemKey, cleanPack, usableItems, loadPacks, pictureSource, pictureURL, commonsURL, packKind,
           findPreview, sameArtist, sameTitle,
           TYPES, PRESETS, PICTURE_SETS, pictureSets, setsLabel, listOwnPictures, isPicture, hasSets, isMusic, ownQuestions, hasCategory, hasDecades, decadesLabel, currentQuiz, checkQuiz, quizzes, saveQuiz, deleteQuiz, useQuiz, get, set, resetType, plan, setPlan, fromPreset, resetAll, look, desc, maxSeconds };
})();
