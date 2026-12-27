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
  };

  const PRESETS = {
    quick:    { label: 'Quick (3 rounds)',    plan: [['classic', 4], ['fastest', 4], ['lightning', 6]] },
    standard: { label: 'Standard (4 rounds)', plan: [['classic', 5], ['fastest', 5], ['buzzin', 5], ['lightning', 8]] },
    party:    { label: 'Party (5 rounds)',    plan: [['classic', 5], ['fastest', 5], ['buzzin', 5], ['wager', 5], ['lightning', 8]] },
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
      cat = only ask questions from this category ('' = any); decades = music rounds only play songs from these ([] = all). */
  function cleanRound(r) {
    const decades = isMusic(r.type) && Array.isArray(r.decades)
      ? [...new Set(r.decades.map(Number).filter(d => d >= 1900 && d <= 2100 && d % 10 === 0))].sort((a, b) => a - b) : [];
    return { type: r.type, count: Math.max(1, Math.min(50, Math.round(+r.count) || 5)), name: String(r.name || '').slice(0, 40),
             cat: ownQuestions(r.type) ? '' : String(r.cat || '').slice(0, 80), decades };
  }
  /** The round line-up: [{type, count, name, cat, decades}] */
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
  function fromPreset(key) { return PRESETS[key].plan.map(([type, count]) => ({ type, count, name: '', cat: '', decades: [] })); }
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
  /** Rounds that bring their own questions (music clips, badly described films) rather than using the question pack. */
  const hasDecades = type => isMusic(type);
  const ownQuestions = type => !!(TYPES[type] && (TYPES[type].music || TYPES[type].own));

  /** Rounds that take questions from the pack can be limited to one category. */
  const hasCategory = type => !!TYPES[type] && !ownQuestions(type);

  return { TYPES, PRESETS, isMusic, ownQuestions, hasCategory, hasDecades, decadesLabel, currentQuiz, checkQuiz, quizzes, saveQuiz, deleteQuiz, useQuiz, get, set, resetType, plan, setPlan, fromPreset, resetAll, look, desc, maxSeconds };
})();
