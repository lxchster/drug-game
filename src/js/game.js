// Game state, effect simulation, movement, interaction and UI.
(() => {
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a || 1e-6), 0, 1); return t * t * (3 - 2 * t); };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const byId = Object.fromEntries(SUBSTANCES.map(s => [s.id, s]));

  const CHANNELS = ['warp', 'breathe', 'hue', 'sat', 'bright', 'warm', 'chroma', 'trails', 'double', 'blur', 'tunnel',
    'pattern', 'fractal', 'grain', 'glow', 'sharp', 'nod', 'hole', 'figure', 'sway', 'spin', 'fov', 'jitter', 'lag',
    'speed', 'confuse', 'muffle', 'reverb', 'wobble', 'ring', 'bpm', 'temp', 'resp', 'anx', 'thirst', 'time', 'depress', 'blackout',
    'stutter', 'fold', 'pull', 'hyper', 'bugs', 'delirium', 'readblur',
    'melt', 'nyst', 'white', 'syn', 'stretch', 'slice', 'flat', 'faces', 'flange', 'sick'];
  const zero = () => Object.fromEntries(CHANNELS.map(c => [c, 0]));

  const S = {
    started: false, mode: 'title', t: 0, doses: [], used: {},
    fx: zero(), target: zero(),
    pos: [0.2, 1.6, 2.4], yaw: 0, pitch: -0.08, vel: [0, 0],
    keys: {}, lookQueue: [], moveHistory: [],
    water: 1, calm: 0, moodAnx: 0,
    loc: LOCATIONS.city, tripSeen: {}, seat: null, fire: 0.45, hat: 0, figureHold: 0, stepDist: 0, seen: zero(), travelling: false,
    lampBright: 1, lampWarm: 0.667, blinds: 0, blindsClosed: false, sens: 1, seated: false, sit: 0, look: 0, lastRender: 0,
    intensity: 1, comfort: false, lamp: true,
    baseline: {}, results: {}, session: null,
    overTime: 0, blink: 0, blackoutT: 0, nextBlackout: 20, collapse: -1,
    nextThought: 3, figure: [3.4, 0, 4.4, 0], 
    bpm: 70, temp: 36.8, resp: 14, anx: 0, clock: 22 * 60, bodyHist: [],
    target3d: null, noticeTimer: 0, frameAvg: 16, qualityCap: .6,
    fpsLimit: 60, monitorHz: 60, shake: [0, 0, 0, 0], shookAt: 0, playedFps: 0
  };

  const audio = new GameAudio();
  const ears = createHearing();
  const canvas = $('view');
  let renderer;
  try { renderer = new Renderer(canvas); }
  catch (e) {
    console.error(e);
    $('error').textContent = 'Could not start graphics: ' + e.message;
    $('btn-start').disabled = true;
    return;
  }

  /* ---------- substances ---------- */

  function phaseOf(d) {
    const [on, up, peak, down] = d.curve, k = d.age / d.duration;
    return k < on ? 'onset' : k < up ? 'up' : k < peak ? 'peak' : k < down ? 'down' : 'after';
  }
  const PHASE_NAMES = { onset: 'Waiting for it', up: 'Coming up', peak: 'Peak', down: 'Coming down', after: 'Aftermath' };

  function doseLevels(d) {
    const k = d.age / d.duration;
    const [on, up, peak, down] = d.curve;
    let main = smooth(on * .5, up, k) * (1 - smooth(peak, down + .04, k));
    const after = smooth((peak + down) / 2, down + .06, k) * (1 - 0.55 * smooth(.9, 1, k)) * (1 - smooth(1, 1.12, k));
    // some arrive in steps, some roll in waves, some are a straight line
    if (d.sub.steps) {
      const x = main * d.sub.steps;
      main = (Math.floor(x) + smooth(0.7, 1, x % 1)) / d.sub.steps;
    } else {
      const [amp, rate] = d.sub.waves || [0.1, 0.1];
      main *= 1 + amp * Math.sin(d.age * rate * 2) * Math.sin(d.age * rate * 0.62 + 1);
    }
    // things that belong only to the way up
    const come = smooth(on * .6, (on + up) / 2, k) * (1 - smooth(up, up + (peak - up) * .4, k));
    return { main, after, come, k };
  }

  // how the way you take it changes timing and force
  function shape(sub, key, m) {
    const [on, up, peak, down] = sub.curve;
    const on2 = clamp(on * m.onset, .004, .4);
    const up2 = clamp(on2 + (up - on) * m.onset, on2 + .02, .6);
    const peak2 = clamp(Math.max(peak, up2 + .08), 0, .84);
    const down2 = clamp(Math.max(down, peak2 + .12), 0, .95);
    const power = sub.id === 'salvia' && key === 'eat' ? .55 : m.power;
    return { curve: [on2, up2, peak2, down2], duration: sub.duration * m.dur, power };
  }

  // a reported trip at random, not one that has come up lately
  const awayTrip = t => t.elsewhere || t.beats.some(b => b.place);
  function chooseTrip(id, wanted, inside, strength) {
    let pool = tripPool(id, inside);
    if (wanted === 'none' || !pool.length) return null;
    const asked = pool.find(t => t.id === wanted);
    if (asked) return asked;
    // being taken somewhere else is for far too much, except with what does that anyway
    pool = pool.filter(t => goesPlaces(id, strength) || !awayTrip(t));
    // a mixture with nothing left to offer falls back on the substance itself
    if (!pool.length) pool = (TRIPS[id] || []).filter(t => goesPlaces(id, strength) || !awayTrip(t));
    if (!pool.length) return null;
    let seen = S.tripSeen[id] || [];
    let fresh = pool.filter(t => !seen.includes(t.id));
    if (!fresh.length) { fresh = pool.filter(t => t.id !== seen[seen.length - 1]); seen = []; }
    const trip = pick(fresh.length ? fresh : pool);
    S.tripSeen[id] = [...seen, trip.id];
    return trip;
  }

  function takeSubstance(id, strengthId, methodKey, tripId) {
    const sub = byId[id], st = STRENGTHS.find(s => s.id === strengthId);
    const entry = methodsFor(id).find(m => m.key === methodKey) || methodsFor(id)[0];
    const form = shape(sub, entry.key, entry.method);
    if (!S.session) {
      S.session = { used: [], trips: [], results: {}, warnings: [], peakAnx: 0, water: 0, breaths: 0, chores: 0, start: S.clock };
    }
    const times = S.used[id] || 0;
    S.used[id] = times + 1;
    const tolerance = Math.pow(0.78, times);
    const trip = chooseTrip(id, tripId, S.doses.filter(d => d.age < d.duration).map(d => d.sub.id), strengthId);
    S.doses.push({ sub, st, age: 0, mult: st.mult * tolerance * form.power, tolerance, curve: form.curve, duration: form.duration, trip });
    if (trip) { S.session.trips.push(trip.title); places.prepare(trip); }
    S.session.used.push({ id, strength: st.name, method: entry.method.name });
    S.overTime = 0;
    S.nextBlackout = 6;
    notice(`${sub.icon} ${sub.name} — ${st.name.toLowerCase()}. Hold F to skip ahead.` +
      (times ? ' Tolerance: it hits less this time, but the risks do not shrink to match.' : ''));
    const ids = S.doses.map(d => d.sub.id);
    for (const c of COMBOS) {
      // combinations that this dose has just completed
      if (!c.text || !comboActive(c, ids) || comboActive(c, ids.filter(x => x !== id))) continue;
      if (!S.session.warnings.includes(c.text)) S.session.warnings.push(c.text);
      setTimeout(() => notice('⚠ ' + c.text, 9), 2500);
    }
  }

  const presentIds = () => S.doses.filter(d => doseLevels(d).main > 0.2).map(d => d.sub.id);
  const activeCombos = () => { const ids = presentIds(); return ids.length > 1 ? COMBOS.filter(c => comboActive(c, ids)) : []; };

  function computeEffects(dt) {
    const e = zero();
    let overdo = 0;
    for (const d of S.doses) {
      const { main, after, come } = doseLevels(d);
      const m = main * d.mult, a = after * (0.7 + 0.3 * d.mult) * (1 + (1 - d.tolerance) * 0.6);
      // a scripted trip turns down whatever would drown it out
      const quiet = c => d.trip?.mute?.[c] ?? 1;
      for (const c in d.sub.peak) e[c] += d.sub.peak[c] * m * quiet(c);
      for (const c in d.sub.come) e[c] += d.sub.come[c] * come * d.mult;
      for (const c in d.sub.after) e[c] += d.sub.after[c] * a;
      if (d.st.id === 'over') {
        const o = main * d.tolerance;
        for (const c in d.sub.overdo) e[c] += d.sub.overdo[c] * o * quiet(c);
        overdo = Math.max(overdo, o);
      }
    }
    for (const c of activeCombos()) {
      for (const k in c) if (typeof c[k] === 'number') e[k] += c[k];
    }

    // set and setting: surroundings and actions move anxiety
    const intox = clamp(e.warp + e.fractal + e.pattern + e.confuse * 0.5 + e.figure, 0, 1);
    const dark = S.lamp ? clamp(1 - S.lampBright / 0.5, 0, 1) : 1;
    const harsh = S.lamp ? clamp(S.lampBright - 1, 0, .5) * clamp(1 - S.lampWarm * 2, 0, 1) : 0;
    S.moodAnx += dt * (0.025 * dark + 0.03 * harsh) * intox;
    if (!audio.musicOn) S.moodAnx += dt * 0.008 * intox;
    const cosy = dark < .3 && S.lampWarm > .45 && audio.musicOn;
    S.moodAnx -= dt * (0.006 + (cosy ? 0.006 : 0) + (S.seated ? 0.004 : 0));
    S.moodAnx -= dt * S.calm * 0.07;
    S.moodAnx = clamp(S.moodAnx, -0.35, 0.6);
    e.anx += S.moodAnx * Math.min(1, intox + Math.abs(e.anx));
    e.anx -= S.calm * 0.25;
    // closed blinds ease the feeling of being watched
    e.anx -= S.blinds * clamp(e.figure, 0, 1) * 0.1;
    if (S.seated) { e.sway *= .35; e.spin *= .75; e.jitter *= .85; e.anx -= .04; e.nod *= 1.15; }

    // dehydration
    const thirst = e.thirst + Math.max(0, e.temp) * 0.3;
    S.water = clamp(S.water - dt * thirst * 0.007 + (thirst < 0.05 ? dt * 0.004 : 0), 0, 1);
    const dry = smooth(0.5, 0.05, S.water);
    e.blur += dry * 0.15; e.tunnel += dry * 0.2; e.ring += dry * 0.15; e.temp += dry * 0.5; e.bpm += dry * 12;

    e.anx = clamp(e.anx, 0, 1.3);
    // feeling sick: from what you took, from the room spinning, or from puff after puff
    e.sick = clamp(e.sick + clamp(e.spin - 0.45, 0, 1) * 0.6 + clamp((S.puffSick || 0) - 0.35, 0, 0.9), 0, 1);
    e.figure *= clamp(0.35 + e.anx, 0, 1);
    e.speed = clamp(e.speed, -0.75, 0.6);
    e.lag = clamp(e.lag, 0, 0.9);
    e.nod = clamp(e.nod, 0, 0.92);
    e.time = clamp(e.time, -0.8, 1.2);
    e.delirium = clamp(e.delirium, 0, 1.3);
    e.stutter = clamp(e.stutter, 0, 1);
    for (const c of ['fractal', 'pattern', 'hue', 'warp', 'hyper', 'depress']) e[c] = Math.max(0, e[c]);
    return e;
  }

  /* ---------- UI ---------- */

  function notice(text, secs = 6) {
    const n = $('notice');
    n.textContent = text;
    n.classList.add('show');
    S.noticeTimer = secs;
  }

  // story: part of a trip being followed, set out to be read in order
  let storyLine = 0;
  function think(text, cls, story) {
    const box = $('thoughts');
    if (box.children.length > (story ? 2 : 4)) box.firstChild.remove();
    const el = document.createElement('div');
    el.className = story ? 'thought story' : 'thought';
    el.textContent = text;
    if (story) {
      // each below the last, then back to the top, so they can be followed
      el.style.left = (50 + (Math.random() - 0.5) * 8) + '%';
      el.style.top = [22, 68, 31, 76][storyLine++ % 4] + '%';
    } else {
      el.style.left = (28 + Math.random() * 44) + '%';
      el.style.top = (Math.random() < 0.5 ? 20 + Math.random() * 18 : 64 + Math.random() * 14) + '%';
      el.style.fontSize = (18 + Math.random() * 9) + 'px';
    }
    if (cls) el.style.color = cls;
    box.appendChild(el);
    setTimeout(() => el.remove(), 6200);
  }

  function setMode(mode) {
    if (mode === 'pause') S.pausedAt = performance.now();
    S.mode = mode;
    for (const id of ['title', 'cabinet', 'mini', 'pause', 'report', 'radio', 'lamp']) $(id).classList.toggle('hidden', id !== mode);
    $('hud').classList.toggle('hidden', mode === 'title' || mode === 'report');
    if (mode === 'pause') $('btn-travel').textContent = S.loc.id === 'city' ? 'Go to the forest hut' : 'Go back to the city';
    if (mode === 'pause') { S.playedFps = S.hasPlayed ? Math.round(1000 / S.frameAvg) : 0; askMonitor(); }
    S.keys = {};
    S.lookQueue.length = 0;
    S.moveHistory.length = 0;
    if (mode !== 'play') {
      if (document.pointerLockElement) document.exitPointerLock();
      $('breath').classList.add('hidden');
    }
  }

  function lockPointer() {
    try {
      const p = canvas.requestPointerLock();
      if (p && p.catch) p.catch(() => {});
    } catch (e) { /* drag-to-look still works */ }
  }

  function resume() { closeMini(); setMode('play'); lockPointer(); }

  /* cabinet */
  let chosen = null, chosenStrength = 'strong', chosenMethod = null;
  function openCabinet() {
    setMode('cabinet');
    chosen = null;
    $('detail').classList.add('hidden');
    const act = S.doses.filter(d => d.age < d.duration);
    $('active-warning').textContent = act.length
      ? `Already in your system: ${act.map(d => d.sub.name).join(', ')}. Mixing changes everything, and some mixes are deadly.` : '';
    const grid = $('grid');
    grid.innerHTML = '';
    for (const s of SUBSTANCES) {
      const b = document.createElement('button');
      b.style.setProperty('--c', s.color);
      b.innerHTML = `${s.icon} ${s.name}<small>${s.category}</small>`;
      b.onclick = () => {
        chosen = s.id;
        chosenMethod = methodsFor(s.id)[0].key;
        [...grid.children].forEach(x => x.classList.toggle('sel', x === b));
        showDetail();
      };
      grid.appendChild(b);
    }
  }

  function showDetail() {
    const s = byId[chosen];
    $('detail').classList.remove('hidden');
    $('d-name').textContent = `${s.icon} ${s.name}`;
    const entry = methodsFor(s.id).find(m => m.key === chosenMethod);
    const form = shape(s, entry.key, entry.method);
    const speed = entry.method.onset < .6 ? 'Hits fast and fades sooner.' : entry.method.onset > 1.3 ? 'Slow to start, long and hard to predict.' : '';
    $('d-blurb').textContent = `${s.blurb} Represents about ${s.hours < 1 ? 'a few minutes' : s.hours + ' hours'}, played in about ${Math.round(form.duration / 60 * 10) / 10} minutes. ${speed}`;
    const ways = $('d-method');
    ways.innerHTML = '';
    for (const m of methodsFor(s.id)) {
      const b = document.createElement('button');
      b.textContent = m.label === m.method.name ? m.label : `${m.label} · ${m.method.name.toLowerCase()}`;
      b.classList.toggle('sel', m.key === chosenMethod);
      b.onclick = () => { chosenMethod = m.key; showDetail(); };
      ways.appendChild(b);
    }
    const box = $('d-strength');
    box.innerHTML = '';
    for (const st of STRENGTHS) {
      const b = document.createElement('button');
      b.textContent = `${st.name} — ${st.desc}`;
      b.classList.toggle('sel', st.id === chosenStrength);
      b.onclick = () => { chosenStrength = st.id; showDetail(); };
      box.appendChild(b);
    }
    const inside = S.doses.filter(d => d.age < d.duration).map(d => d.sub.id);
    const warns = COMBOS.filter(c => c.text && comboActive(c, [...inside, chosen]) && !comboActive(c, inside));
    $('d-warn').textContent = warns.map(w => '⚠ ' + w.text).join(' ');
    $('btn-take').scrollIntoView({ block: 'nearest' });
  }

  /* mini games */
  let miniCleanup = null;
  function openMini(id) {
    closeMini();
    const g = MINIGAMES[id];
    setMode('mini');
    $('m-title').textContent = g.title;
    miniCleanup = g.run($('m-body'), {
      fx: () => S.fx,
      result: value => {
        const sober = !S.doses.some(d => d.age < d.duration);
        if (sober) {
          S.baseline[id] = value;
          addLine(`Saved as your sober baseline: ${value} ${g.unit}.`);
        } else {
          const list = S.session.results[id] || (S.session.results[id] = []);
          list.push(value);
          const base = S.baseline[id];
          addLine(base === undefined ? 'No sober baseline yet to compare with.' : `Your sober baseline: ${base} ${g.unit}.`);
        }
        S.results[id] = value;
        audio.chime(true);
        renderTasks();
      }
    });
    function addLine(text) {
      let p = $('m-body').querySelector('.cmp');
      if (!p) { p = document.createElement('p'); p.className = 'cmp'; $('m-body').appendChild(p); }
      p.textContent = text;
    }
  }
  function closeMini() { if (miniCleanup) { miniCleanup(); miniCleanup = null; } }

  function renderTasks() {
    const box = $('tasks');
    box.innerHTML = '<h4>Tests (try sober first)</h4>';
    tasksKey = taskSignature();
    for (const id in MINIGAMES) {
      const g = MINIGAMES[id], row = document.createElement('div');
      const b = S.baseline[id], r = S.results[id];
      row.className = r !== undefined ? 'done' : '';
      row.innerHTML = `<span>${g.label}</span><span>${r === undefined ? '—' : r + ' ' + g.unit}${b !== undefined && r !== b ? ` (${b})` : ''}</span>`;
      box.appendChild(row);
    }
    const head = document.createElement('h4');
    head.textContent = 'Chores';
    box.appendChild(head);
    for (const c of actions.list()) {
      const row = document.createElement('div');
      row.className = c.done ? 'done' : '';
      row.innerHTML = '<span>' + c.name + '</span><span>' + (c.done ? '✓' : '—') + '</span>';
      box.appendChild(row);
    }
  }
  let tasksKey = '';
  function taskSignature() { return actions.list().map(c => c.name + c.done).join('|'); }

  /* report */
  function endSession(reason) {
    const ses = S.session;
    places.leave(true);
    const choresDone = actions.doneCount;
    closeMini();
    S.doses = [];
    S.fx = zero();
    S.moodAnx = 0;
    S.water = 1;
    S.collapse = -1;
    S.blackoutT = 0;
    S.overTime = 0;
    const lived = { seen: events.log.seen.slice(), notes: events.log.notes.slice(), cravings: events.log.cravings };
    events.reset();
    director.reset();
    S.results = { ...S.baseline };
    S.session = null;
    actions.reset();
    S.blindsClosed = false; S.blinds = 0; S.sit = 0; S.pos = S.loc.spawn.slice(); S.yaw = S.loc.yaw; S.lamp = true;
    S.figure = [0, 0, 0, 0]; S.figureHold = 0;
    S.used = {};
    $('thoughts').innerHTML = '';
    renderTasks();
    if (!ses) { resume(); notice('Nothing to report yet. Open the box by the door wall to begin.'); return; }
    setMode('report');
    $('r-title').textContent = reason === 'collapse' ? 'You stopped breathing' : 'The morning after';
    let h = '';
    if (reason === 'collapse') {
      h += `<p class="bad">Your breathing slowed until it stopped. There is no pleasant version of this part, and often nobody is there to notice.</p>
      <h3>If this happens to someone near you</h3><ul>
      <li>Call emergency services immediately. Say they are not breathing properly.</li>
      <li>Give naloxone if opioids might be involved. It is safe to try if you are unsure.</li>
      <li>If they are not breathing normally, start CPR as the call handler directs. If they are breathing, roll them onto their side.</li>
      <li>Do not leave them to "sleep it off".</li></ul>`;
    }
    h += `<p>You experienced: <b>${ses.used.map(u => `${byId[u.id].name} (${u.strength.toLowerCase()}, ${u.method.toLowerCase()})`).join(', ')}</b>.</p>`;
    h += `<p>Highest anxiety reached: <b>${Math.round(Math.min(1, ses.peakAnx) * 100)}%</b>. Water drunk: <b>${ses.water}</b>. Times you stopped to breathe: <b>${ses.breaths}</b>. Chores finished: <b>${choresDone}</b>. Times you craved more: <b>${lived.cravings}</b>.</p>`;
    if (ses.trips.length) h += `<h3>Your trip</h3><p><b>${ses.trips.join(' · ')}</b></p><p class="small">Retold from first-person reports on PsychonautWiki (CC BY-SA 4.0). Each report is credited in SOURCES.md. One person's night, not a prediction of anyone else's.</p>`;
    if (lived.seen.length) h += `<h3>What happened to you</h3><p>${lived.seen.join(' · ')}</p>`;
    if (lived.notes.length) h += `<h3>The notes you were sure were important</h3><ul>${lived.notes.map(n => `<li><i>“${n}”</i></li>`).join('')}</ul>`;
    const ids = Object.keys(ses.results);
    if (ids.length) {
      h += '<h3>What it did to you</h3><table><tr><th>Test</th><th>Sober</th><th>Altered (worst)</th><th>Change</th></tr>';
      for (const id of ids) {
        const g = MINIGAMES[id], vals = ses.results[id];
        const worst = g.better === 'lower' ? Math.max(...vals) : Math.min(...vals);
        const base = S.baseline[id];
        let ch = '—';
        if (base !== undefined) {
          const diff = g.better === 'lower' ? worst - base : base - worst;
          ch = diff > 0 ? `<span class="bad">worse by ${+diff.toFixed(1)} ${g.unit}</span>` : 'held up';
        }
        h += `<tr><td>${g.label}</td><td>${base === undefined ? '—' : base + ' ' + g.unit}</td><td>${worst} ${g.unit}</td><td>${ch}</td></tr>`;
      }
      h += '</table>';
    }
    if (ses.warnings.length) h += `<h3>The mix</h3><ul>${ses.warnings.map(w => `<li class="bad">${w}</li>`).join('')}</ul>`;
    for (const id of new Set(ses.used.map(u => u.id))) {
      const s = byId[id];
      h += `<h3>${s.icon} What a screen cannot show: ${s.name}</h3><ul>${s.facts.map(f => `<li>${f}</li>`).join('')}</ul>`;
    }
    h += `<div class="help"><b>If you or someone you know needs help:</b> call your local emergency number (000 Australia, 111 New Zealand, 911 US/Canada, 999 UK, 112 EU) if anyone is in danger. A doctor, pharmacist or local alcohol and drug helpline can talk confidentially, without judgement.</div>`;
    $('r-body').innerHTML = h;
    $('report').scrollTop = 0;
  }

  function soberUp() {
    places.leave(true);
    ears.reset();
    if (actions.intake) actions.cancel();
    actions.sober();
    if (!S.doses.length && !S.session) { notice('You are already sober.'); return; }
    events.reset();
    director.reset();
    S.doses = [];
    S.moodAnx = 0; S.water = 1; S.overTime = 0; S.blackoutT = 0; S.collapse = -1;
    S.fx = zero();
    $('thoughts').innerHTML = '';
    notice('Back to sober. (Real life has no key for this.) Go to bed to read your report.', 8);
  }

  /* interaction */
  function toggleBlinds() {
    S.blindsClosed = !S.blindsClosed;
    audio.sfx('blinds');
    const f = S.fx, trippy = f.fractal + f.pattern + f.warp, w = S.loc.words;
    if (S.blindsClosed) {
      think(f.figure > .25 ? 'There. Now they cannot see in.' : trippy > .5 ? 'The slats are breathing.' : w.closed, '#cdd6ff');
      if (f.figure > .25) S.moodAnx -= .1;
    } else {
      S.moodAnx -= .05;
      think(trippy > .5 ? pick(w.trippy) : f.anx > .5 ? w.fear : f.sway > .3 ? 'Two moons. Pick one.' : w.open, '#cdd6ff');
    }
  }

  function travel(to, force) {
    if (S.travelling || S.loc.id === to) return;
    if (S.loc.realm) { notice('There is no way back from here yet.', 4); return; }
    const f = S.fx;
    if (!force && f.sway + f.confuse + f.fractal + f.hole + f.nod > 0.7) { think('I am not going anywhere like this.'); return; }
    S.travelling = true;
    const fade = $('fade');
    fade.textContent = to === 'forest' ? 'Walking out to the forest hut…' : 'Heading back to the city…';
    fade.classList.add('on');
    audio.sfx('door');
    for (let i = 0; i < 6; i++) setTimeout(() => audio.sfx('step-' + (i < 3 ? 'wood' : to === 'forest' ? 'grass' : 'stone')), 150 + i * 230);
    const arrive = () => {
      try {
        if (!renderer.ready(LOCATIONS[to].shader)) {
          fade.textContent = 'Getting the place ready…';
          return setTimeout(arrive, 150);
        }
        renderer.scene(LOCATIONS[to].shader);
        S.loc = LOCATIONS[to];
        S.pos = S.loc.spawn.slice(); S.yaw = S.loc.yaw; S.pitch = -0.08; S.vel = [0, 0]; S.sit = 0;
        S.lookQueue.length = 0; S.moveHistory.length = 0; S.bodyHist.length = 0;
        S.figure = [0, 0, 0, 0]; S.figureHold = 0; S.blindsClosed = false; S.blinds = 0; S.target3d = null;
        actions.arrive();
        audio.setSpeaker(S.loc.speaker);
        renderTasks();
        notice(to === 'forest' ? 'The forest hut. The door is open; the clearing, the campfire and the stream are outside.' : 'Home. The city hums beyond the window.', 7);
      } catch (e) {
        console.error(e);
        notice('Could not load that place: ' + e.message, 10);
      }
      S.travelling = false;
      fade.classList.remove('on');
    };
    setTimeout(arrive, 1500);
  }

  function interact() {
    const sp = S.target3d;
    if (actions.intake) return actions.tap();
    actions.tap();
    if (!sp) { if (S.seated) actions.stand(); return; }
    if (sp.story) return places.use(sp);
    if (sp.dynamic) return actions.interact(sp);
    const f = S.fx, high = S.doses.length > 0;
    const trippy = f.fractal + f.pattern + f.warp;
    if (sp.game) return openMini(sp.id);
    switch (sp.id) {
      case 'cabinet': return openCabinet();
      case 'bed': return endSession('sleep');
      case 'water':
        S.water = clamp(S.water + 0.25, 0, 1);
        if (S.session) S.session.water++;
        audio.chime(true);
        think(f.thirst > 0.3 ? 'Oh. Water is incredible.' : 'Cool and plain. Good.', '#bfe6ff');
        break;
      case 'radio': setMode('radio'); radio.render(); break;
      case 'lamp': setMode('lamp'); lamp.render(); break;
      case 'window': toggleBlinds(); break;
      case 'travel': travel(sp.to); break;
      case 'fire':
        S.moodAnx -= 0.12;
        think(trippy > 0.4 ? pick(['There are whole cities in the embers.', 'The flames are talking in turns.']) : high ? 'I could watch this forever.' : 'It crackles.', '#ffc890');
        break;
      case 'stream':
        S.moodAnx -= 0.12;
        think(trippy > 0.4 ? 'The water is saying words.' : f.anx > 0.5 ? 'Is someone wading?' : 'Cold, quick water.', '#bfe6ff');
        break;
      case 'stars':
        think(trippy > 0.4 ? 'The sky is a net and it is moving.' : f.hole > 0.2 ? 'Falling upward.' : f.double > 0.3 ? 'Two moons. Pick one.' : 'So many stars out here.', '#cdd6ff');
        break;
      case 'mirror':
        if (trippy > 0.6) { think(pick(['That face keeps rearranging.', 'How old is that person?']), '#ffb0e0'); S.moodAnx += 0.15; }
        else if (f.hole > 0.2) think('That is someone I used to be.');
        else if (f.anx > 0.5) think('I look terrible. Do they know?', '#ffb0b0');
        else if (f.glow > 0.4) think('I look... kind of beautiful?');
        else if (high) think('Eyes look strange.');
        else think('Just me.');
        break;
      case 'plant':
        S.moodAnx -= 0.15;
        think(trippy > 0.4 ? 'We are breathing together.' : high ? 'Nice leaf. Very nice leaf.' : 'Needs watering.', '#c4ffb8');
        break;
      case 'painting':
        think(trippy > 0.4 ? 'It is moving. It has always been moving.' : f.time > 0.4 ? 'I have been staring for ages.' : 'I still do not get it.');
        break;
    }
  }

  function findTarget(eye, fwd) {
    let best = null, bestScore = 1e9;
    const story = places.spots();
    const dynamic = [...story, ...actions.spots().map(sp => ({ ...sp, dynamic: true }))];
    // things in your hands decide what matters right now
    const fixed = S.loc.spots.filter(sp => !story.some(s => s.at === sp.id)).filter(sp => !(actions.carrying === 'can' && sp.id === 'plant') && !(actions.carrying === 'cloth' && sp.id === 'water'));
    for (const sp of [...dynamic, ...fixed]) {
      const v = [sp.p[0] - eye[0], sp.p[1] - eye[1], sp.p[2] - eye[2]];
      const along = v[0] * fwd[0] + v[1] * fwd[1] + v[2] * fwd[2];
      if (along <= 0) continue;
      const off = Math.sqrt(Math.max(0, v[0] * v[0] + v[1] * v[1] + v[2] * v[2] - along * along));
      if (off > sp.r || along > (typeof sp.far === 'number' ? sp.far : sp.far ? 5.5 : 3.4)) continue;
      const score = along + off / sp.r + (sp.weight || 0) - (sp.dynamic && !sp.weight ? .4 : 0);
      if (score < bestScore) { bestScore = score; best = sp; }
    }
    return best;
  }

  /* ---------- movement ---------- */

  function blocked(x, z) { return S.loc.blocked(x, z); }

  function updateMovement(dt, now) {
    const f = S.seen, k = S.keys;
    // looking: input is delayed and smeared when impaired
    const delay = f.lag * 420;
    let remain = [];
    for (const q of S.lookQueue) {
      if (now - q.t >= delay) { q.age = (q.age || 0) + dt; }
      else { remain.push(q); continue; }
      const share = delay < 1 ? 1 : Math.min(1, dt * (14 - 11 * f.lag));
      S.yaw -= q.x * share; S.pitch -= q.y * share;
      q.x *= 1 - share; q.y *= 1 - share;
      if (share < 1 && q.age < 1.5) remain.push(q);
    }
    S.lookQueue = remain;
    const ax = (k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0);
    const ay = (k.ArrowDown ? 1 : 0) - (k.ArrowUp ? 1 : 0);
    if (ax || ay) S.lookQueue.push({ t: now, x: ax * dt * 1.9 * S.sens, y: ay * dt * 1.3 * S.sens });
    S.pitch = clamp(S.pitch, -1.35, 1.35);
    if (S.loc.realm) return places.move(dt);

    let mx = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0);
    let mz = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0);
    if (actions.rooted) mx = mz = 0;
    if (S.seated) {
      if (mx || mz) actions.stand();
      return;
    }
    S.moveHistory.push({ t: now, x: mx, z: mz });
    while (S.moveHistory.length > 1 && S.moveHistory[1].t <= now - delay) S.moveHistory.shift();
    const m = S.moveHistory[0].t <= now - delay + 1 ? S.moveHistory[0] : { x: 0, z: 0 };
    mx = m.x; mz = m.z;
    const len = Math.hypot(mx, mz) || 1;
    const speed = 2.1 * (1 + f.speed);
    // stumbling
    const drift = f.sway * Math.sin(S.t * 1.3) * 0.55 * (mx || mz ? 1 : 0.12) - f.pull * 0.35;
    const sy = Math.sin(S.yaw), cy = Math.cos(S.yaw);
    const wx = (cy * (mx / len + drift) - sy * (mz / len)) * speed;
    const wz = (-sy * (mx / len + drift) - cy * (mz / len)) * speed;
    const accel = Math.min(1, dt * (11 - 9 * clamp(f.sway + f.lag, 0, 1)));
    S.vel[0] += (wx - S.vel[0]) * accel;
    S.vel[1] += (wz - S.vel[1]) * accel;
    const nx = S.pos[0] + S.vel[0] * dt, nz = S.pos[2] + S.vel[1] * dt;
    const px = S.pos[0], pz = S.pos[2];
    if (!blocked(nx, S.pos[2])) S.pos[0] = nx; else S.vel[0] = 0;
    if (!blocked(S.pos[0], nz)) S.pos[2] = nz; else S.vel[1] = 0;
    S.stepDist += Math.hypot(S.pos[0] - px, S.pos[2] - pz);
    if (S.stepDist > 0.68) {
      S.stepDist = 0;
      audio.sfx('step-' + S.loc.surface(S.pos[0], S.pos[2]));
    }
  }

  function cameraMatrix(yaw, pitch, roll) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
    const right = [cy, 0, -sy];
    const up = [sy * sp, cp, cy * sp];
    const back = [sy * cp, -sp, cy * cp];
    const r = right.map((v, i) => v * cr + up[i] * sr);
    const u = up.map((v, i) => v * cr - right[i] * sr);
    return { m: [...r, ...u, ...back], fwd: back.map(v => -v) };
  }

  /* ---------- main loop ---------- */

  // the slow drug curve, plus whatever is happening right now
  function perceived(f) {
    return places.signs(events.addTo(director.addTo(f)), S.intensity * (S.comfort ? 0.6 : 1));
  }

  function simulate(dt) {
    const ff = S.keys.KeyF && S.doses.length ? 7 : 1;
    const sdt = dt * ff;
    S.t += dt;
    // a scripted trip sets its own pace, so there is time to be where it takes you
    for (const d of S.doses) d.age += sdt * (d.pace ?? 1);
    const lead = S.doses[S.doses.length - 1];
    const finished = S.doses.filter(d => d.age > d.duration * 1.12);
    if (finished.length) {
      S.doses = S.doses.filter(d => !finished.includes(d));
      if (!S.doses.length) notice('It has worn off. Go to bed to read your report, or open the box again.', 10);
    }
    S.clock += lead ? sdt * lead.sub.hours * 60 / lead.duration : dt / 12;

    const target = computeEffects(sdt);
    const rate = 1 - Math.exp(-dt * 1.6);
    for (const c of CHANNELS) S.fx[c] += (target[c] - S.fx[c]) * rate;
    const f = S.fx;
    if (S.session) S.session.peakAnx = Math.max(S.session.peakAnx, f.anx);

    // vitals
    const now = S.seen = perceived(f);
    S.bpm = clamp(68 + now.bpm + now.anx * 34 - S.calm * 8 + Math.sin(S.t * .7) * 2, 32, 190);
    S.temp = 36.8 + now.temp;
    S.resp = clamp(14 + now.resp + now.anx * 8 - now.depress * 5, 3, 34);

    // thoughts
    S.nextThought -= sdt > dt ? dt * 1.5 : dt;
    if (S.nextThought <= 0) {
      if (lead && lead.age < lead.duration && !S.doses.some(x => x.trip && x.age < x.duration)) {
        const d = pick(S.doses);
        const ph = phaseOf(d);
        if (d.st.id === 'over' && (ph === 'peak' || ph === 'up') && Math.random() < 0.55) think(pick(d.sub.over), '#ffb0b0');
        else if (f.anx > 0.7 && f.delirium < 0.3 && Math.random() < 0.4) think(pick(['Breathe. Hold B.', 'It is the drug. It will pass.', 'Something is wrong.']), '#ffb0b0');
        else think(pick(d.sub.thoughts[ph]));
      }
      S.nextThought = (5 + Math.random() * 6) * (1 - 0.45 * clamp(f.anx + f.confuse * .4, 0, 1));
    }

    // shadow figure waits at the edge of vision and leaves when looked at
    S.figureHold = Math.max(0, S.figureHold - dt);
    if (S.figureHold > 0) S.figure[3] = Math.min(1, S.figure[3] + dt * 0.5);
    else if (f.figure > 0.12) {
      S.hat = 0;
      const dx = S.figure[0] - S.pos[0], dz = S.figure[2] - S.pos[2];
      const dist = Math.hypot(dx, dz) || 1;
      const facing = (-Math.sin(S.yaw) * dx - Math.cos(S.yaw) * dz) / dist;
      if (facing > 0.9 || dist < 1.6) S.figure[3] = Math.max(0, S.figure[3] - dt * 1.8);
      else S.figure[3] = Math.min(clamp(f.figure, 0, 1), S.figure[3] + dt * 0.25);
      if (S.figure[3] <= 0.01 && facing < 0.4) {
        const behind = S.loc.figures.filter(p => (-Math.sin(S.yaw) * (p[0] - S.pos[0]) - Math.cos(S.yaw) * (p[1] - S.pos[2])) < 1.5 && Math.hypot(p[0] - S.pos[0], p[1] - S.pos[2]) > 2.2);
        if (behind.length) { const p = pick(behind); S.figure[0] = p[0]; S.figure[2] = p[1]; S.figure[3] = 0.02; }
      }
    } else S.figure[3] = Math.max(0, S.figure[3] - dt);

    // blackouts: time and place go missing
    if (S.blackoutT > 0) {
      S.blackoutT -= dt;
      S.blink = Math.min(1, S.blink + dt * 3);
      if (S.blackoutT <= 0) {
        let x, z, n = 0;
        if (S.loc.realm) { [x, z] = [S.pos[0], S.pos[2]]; } else do { [x, z] = S.loc.random(); } while (blocked(x, z) && ++n < 50);
        if (!blocked(x, z)) { S.pos[0] = x; S.pos[2] = z; }
        S.yaw = Math.random() * 6.28; S.pitch = -Math.random() * 0.8;
        S.seated = false; actions.drop(true);
        const skip = 15 + Math.random() * 15;
        S.doses.forEach(d => { if (!d.trip) d.age += Math.min(skip, Math.max(0, d.duration * d.curve[2] - d.age)); });
        S.clock += 20 + Math.random() * 50;
        S.lamp = Math.random() < 0.5 ? !S.lamp : S.lamp;
        if (!director.active) think('...how did I get here?', '#ffb0b0');
        notice('Memory gap. You were awake, but your brain was not recording.', 5);
      }
    } else {
      S.blink = Math.max(0, S.blink - dt * 0.8);
      if (f.blackout > 0.45) {
        S.nextBlackout -= sdt > dt ? dt * 3 : dt;
        if (S.nextBlackout <= 0) { S.blackoutT = 3; S.nextBlackout = 22 + Math.random() * 18; }
      }
      // ordinary blinking / nodding off
      if (f.nod > 0.45) S.blink = Math.max(S.blink, clamp(Math.pow(Math.max(0, Math.sin(S.t * 0.5) * Math.sin(S.t * 0.17 + 2)), 0.6) * (f.nod - 0.25) * 1.5, 0, 0.97));
    }

    // breathing suppression
    if (f.depress > 1.35) {
      if (S.overTime === 0) notice('⚠ Your breathing is getting dangerously slow. In real life you may not be able to ask for help.', 12);
      S.overTime += sdt; // measured in experience time, so skipping ahead cannot dodge it
      if (S.overTime > 22 && S.collapse < 0) { places.leave(true); S.collapse = 0; if (actions.intake) actions.cancel(); if (S.mode !== 'play') resume(); }
    } else if (S.collapse < 0) S.overTime = Math.max(0, S.overTime - dt);
    if (S.collapse >= 0) {
      S.collapse += dt;
      const c = S.collapse;
      S.blink = smooth(1, 10, c);
      S.pitch += (-0.9 - S.pitch) * dt * 0.3;
      S.pos[1] = 1.6 - smooth(3, 8, c) * 1.25;
      f.muffle = Math.max(f.muffle, smooth(0, 7, c));
      f.depress = 1.8;
      S.bpm = Math.max(0, S.bpm * (1 - smooth(4, 13, c)));
      S.resp = Math.max(0, S.resp * (1 - smooth(1, 10, c)));
      if (c > 14) { S.pos[1] = 1.6; S.blink = 0; endSession('collapse'); }
    }

    S.blinds += clamp((S.blindsClosed ? 1 : 0) - S.blinds, -dt * 1.3, dt * 1.3);
    S.scripted = director.active;
    actions.update(dt, S.target3d);
    events.update(dt, ff, director.active);
    director.update(dt, ff);
    places.sync(S.collapse < 0 ? director.story : null);
    places.update(dt, S.target3d);

    if (S.noticeTimer > 0) { S.noticeTimer -= dt; if (S.noticeTimer <= 0) $('notice').classList.remove('show'); }
  }

  function updateBreathing(dt) {
    const on = S.mode === 'play' && !!S.keys.KeyB;
    if (on && S.calm === 0 && S.session) S.session.breaths++;
    S.calm = clamp(S.calm + (on ? dt * 0.35 : -dt * 0.6), 0, 1);
    $('breath').classList.toggle('hidden', !on);
    if (!on) { S.breathT = 0; return; }
    S.breathT = (S.breathT || 0) + dt;
    const c = S.breathT % 10;
    const size = c < 4 ? smooth(0, 4, c) : 1 - smooth(4, 10, c);
    $('breath-ring').style.transform = `scale(${0.4 + size * 0.6})`;
    $('breath-text').textContent = c < 4 ? 'Breathe in' : 'Breathe out slowly';
  }

  const written = new Map();
  function write(id, text) {
    if (written.get(id) === text) return;
    written.set(id, text);
    $(id).textContent = text;
  }
  function style(id, key, value) {
    const el = $(id);
    if (el.style[key] !== value) el.style[key] = value;
  }

  let hudTimer = 0;
  function updateHud(dt) {
    hudTimer -= dt;
    if (hudTimer > 0) return;
    hudTimer = 0.2;
    const f = S.fx;
    const d = S.doses[S.doses.length - 1];
    if (d) {
      const k = d.age / d.duration;
      $('s-name').textContent = S.doses.map(x => `${x.sub.icon} ${x.sub.name}`).join(' + ');
      $('s-phase').textContent = `${PHASE_NAMES[phaseOf(d)]} · ${d.st.name}${S.keys.KeyF ? ' · ⏩' : ''}`;
      $('s-progress').style.width = clamp(k / 1.12 * 100, 0, 100) + '%';
    } else {
      $('s-name').textContent = 'Sober';
      $('s-phase').textContent = S.session ? 'Go to bed for your report' : 'Take the tests, then open the box';
      $('s-progress').style.width = '0';
    }
    // the clock itself becomes unreliable
    let mins = Math.floor(S.clock) % 1440;
    let text = `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
    if (f.confuse > 0.45 && Math.random() < (f.confuse - 0.3) * 0.5) text = pick(['??:??', '88:88', text.split('').reverse().join(''), 'later']);
    $('s-clock').textContent = text + (f.time > 0.4 ? ' · time is crawling' : f.time < -0.3 ? ' · time is flying' : '');

    const set = (id, txt, bad) => { write(id, txt); $(id).classList.toggle('danger', bad); };
    set('v-bpm', `${Math.round(S.bpm)} bpm`, S.bpm > 125 || S.bpm < 50);
    set('v-temp', `${S.temp.toFixed(1)} °C`, S.temp > 38.2 || S.temp < 36.2);
    set('v-resp', `${Math.round(S.resp)} /min`, S.resp < 9 || S.resp > 26);
    style('v-anx', 'width', clamp(S.seen.anx * 100, 0, 100).toFixed(0) + '%');
    style('v-water', 'width', (S.water * 100).toFixed(0) + '%');

    // the interface is perceived through the same eyes
    const comfort = S.comfort ? 0.4 : 1;
    const blur = Math.max(0, f.blur - 0.15) * 2.2 * S.intensity;
    const hue = Math.sin(S.t * 0.4) * f.hue * 90 * comfort * S.intensity;
    // some drugs stop the eyes focusing on anything close
    const near = f.readblur * 2.6 * S.intensity;
    for (const id of ['status', 'vitals', 'tasks', 'mini-card']) {
      const amount = (id === 'mini-card' ? blur * 0.5 : blur) + (id === 'vitals' ? near * 0.5 : near);
      // an empty filter costs nothing; even a filter that does nothing is redrawn every frame
      const bent = Math.round(hue);
      style(id, 'filter', amount < 0.05 && !bent ? '' : `blur(${amount.toFixed(1)}px) hue-rotate(${bent}deg)`);
    }
    if (taskSignature() !== tasksKey) renderTasks();
  }

  let last = performance.now();
  let due = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    // 60 a second in play unless you ask for the monitor's own rate; 30 in menus
    const playing = S.mode === 'play' || S.mode === 'mini';
    const limit = playing ? S.fpsLimit : 30;        // 0: every time the monitor redraws
    if (limit) {
      const gap = 1000 / limit;
      if (now < due - 2) return;
      due = Math.max(due + gap, now + gap - 6);
    }
    const dt = Math.min(0.06, Math.max(0.001, (now - last) / 1000));
    const raw = now - last;
    last = now;
    const live = ['play', 'mini', 'cabinet', 'radio', 'lamp'].includes(S.mode);
    if (S.mode === 'title') S.t += dt;
    if (live) {
      // choosing from the box pauses the clock
      if (S.mode !== 'cabinet') simulate(dt); else S.t += dt;
      updateBreathing(dt);
      if (S.mode === 'play' && S.collapse < 0 && S.blackoutT <= 0) updateMovement(dt, now);
    }

    // build the perceived frame
    const f = S.seen = perceived(S.fx), I = S.intensity, soft = S.comfort ? 0.4 : 1;
    const moment = places.view(director.view(events.view(S.comfort)));
    // the picture moves with the heartbeat you hear, and visibly beats once it races
    const throb = audio.heart ? audio.heart.throb() : 0;
    const pounding = live ? smooth(98, 148, S.bpm) * (1 - (ears.state.gone || 0) ** 2 * 0.9) * Math.min(1.2, I) : 0;
    const v = { uTime: S.t, uClock: S.clock, uPulse: throb * soft, uThrob: throb * pounding * soft, uCalm: S.calm, uBlink: S.blink,
      uLamp: S.lamp ? S.lampBright : 0.04, uLampColor: lampColour(S.lampWarm), uBlinds: S.blinds,
      uMusic: audio.playing && audio.audible > 0.2 ? 1 : 0, uBeat: audio.playing ? audio.beat * audio.audible * (S.comfort ? .35 : 1) : 0 };
    for (const c of CHANNELS) v['e_' + c] = f[c] * I;
    for (const c of ['hue', 'chroma', 'warp', 'breathe', 'pattern', 'trails', 'double', 'grain']) v['e_' + c] *= soft;
    v.e_nod = f.nod * I * 0.55;
    v.uBlink = Math.max(v.uBlink, (moment.eyes || 0) * 0.75 * I);
    if (S.comfort) { v.e_fold *= .6; v.e_stutter *= .3; v.e_hyper *= .85; v.e_pull *= .4; v.e_nyst *= .15; v.e_slice *= .5; v.e_white *= .7; }
    v.scene = S.loc.shader; v.uFaceDir = S.loc.faceDir; v.uHat = S.hat;
    // the fire gutters low and bright
    v.uFire = S.fire;

    if (now - S.shookAt >= 15) { S.shookAt = now; S.shake = S.shake.map(() => Math.random() - 0.5); }
    const jit = f.jitter * I * soft * 0.006;
    const sway = f.sway * I * soft, spin = f.spin * I * soft, breathe = f.breathe * I * soft;
    let yaw = S.yaw + Math.sin(S.t * 0.71) * sway * 0.11 + S.shake[0] * jit + Math.sin(S.t * 0.9) * spin * 0.2;
    let pitch = S.pitch + Math.sin(S.t * 0.93 + 1) * sway * 0.07 + S.shake[1] * jit + Math.sin(S.t * 0.6) * spin * 0.05;
    const pull = v.e_pull;
    let roll = Math.sin(S.t * 0.57) * sway * 0.13 + Math.sin(S.t * 0.33) * spin * 0.35 + Math.sin(S.t * .4) * breathe * .025;
    roll += pull * (0.45 + 0.3 * Math.sin(S.t * 0.45));
    yaw += pull * Math.sin(S.t * 0.28) * 0.22;
    // tipping the head back to drink, dipping to sniff
    const look = actions.intake ? actions.intake.look || 0 : 0;
    S.look += (look - S.look) * Math.min(1, dt * 3.5);
    pitch += S.look + moment.pitch;
    roll += moment.roll;
    if (S.mode === 'title') { yaw = Math.sin(S.t * 0.08) * 0.8; pitch = -0.08; }
    // somewhere else, your head floats a little
    const adrift = places.amount * (S.comfort ? 0.3 : 1);
    yaw += Math.sin(S.t * 0.23) * 0.014 * adrift;
    pitch += Math.sin(S.t * 0.31 + 2) * 0.009 * adrift;
    roll += Math.sin(S.t * 0.17) * 0.012 * adrift;
    const cam = cameraMatrix(yaw, pitch, roll);
    const moving = Math.hypot(S.vel[0], S.vel[1]);
    S.bob = (S.bob || 0) + moving * dt * 4.2;
    const eye = [S.pos[0], S.pos[1] + Math.sin(S.bob) * (0.025 + 0.018 * adrift) * Math.min(1, moving) + Math.sin(S.t * 1.4) * (0.006 + 0.016 * adrift), S.pos[2]];
    // settling into the couch, and sinking into it
    S.sit += ((S.seated ? 1 : 0) - S.sit) * Math.min(1, dt * 4);
    if (S.sit > 0.002) {
      const seat = (S.seat || S.loc.seats[0]).eye.slice();
      seat[1] -= clamp(f.hole + f.fold + f.nod * 0.3, 0, 1) * 0.2 + Math.max(0, 1.6 - S.pos[1]) * 0.3;
      for (let i = 0; i < 3; i++) eye[i] += (seat[i] - eye[i]) * S.sit;
    }
    eye[1] = S.loc.realm ? eye[1] + moment.up : Math.max(0.25, eye[1] + moment.up);
    let view = cam;
    if (moment.set && moment.mix > 0.01) {
      for (let i = 0; i < 3; i++) eye[i] += (moment.set[i] - eye[i]) * moment.mix;
      const turn = Math.atan2(Math.sin(moment.setYaw - yaw), Math.cos(moment.setYaw - yaw));
      view = cameraMatrix(yaw + turn * moment.mix, pitch * (1 - moment.mix) - 0.15 * moment.mix, roll);
    }
    // dissociation: the viewpoint drifts up and out of the body
    const out = S.loc.realm ? 0 : clamp((f.fov - 0.35) * 1.6 + f.hole * 0.4, 0, 1) * I;
    if (out > 0) {
      eye[1] += out * (0.65 + 0.15 * Math.sin(S.t * 0.4));
      const bx = eye[0] - cam.fwd[0] * out * 0.8, bz = eye[2] - cam.fwd[2] * out * 0.8;
      if (!blocked(bx, bz)) { eye[0] = bx; eye[2] = bz; }
      if (S.loc.surface(eye[0], eye[2]) === 'wood' && S.loc.id === 'forest') eye[1] = Math.min(eye[1], 2.25);
    }
    v.uCamPos = eye;
    v.uCamRot = view.m;
    v.uFov = clamp(1.25 + adrift * 0.08 + f.fov * I * 0.65 + breathe * 0.08 * Math.sin(S.t * 1.1) + Math.sin(S.t * 0.8) * f.hole * 0.2, 0.9, 2.1);

    // your reflection follows with a delay when things are strange
    S.bodyHist.push({ t: now, p: [...S.pos] });
    const behind = now - clamp(f.fractal + f.hole + f.confuse * 0.5, 0, 1.2) * 1100;
    while (S.bodyHist.length > 1 && S.bodyHist[1].t <= behind) S.bodyHist.shift();
    v.uBody = [...S.bodyHist[0].p, clamp((f.fractal + f.warp - 0.3) * I, 0, 1)];
    v.uFigure = [S.figure[0], 0, S.figure[2], S.figure[3] * I];

    actions.uniforms(v);
    // leaning in to your reflection while you perform
    S.focus = (S.focus || 0) + ((tricks.active && tricks.watching() ? 1 : 0) - (S.focus || 0)) * Math.min(1, dt * 2.5);
    v.uFov *= 1 - 0.36 * S.focus;
    places.uniforms(v);
    // the room's own wear and tear does not follow you
    const gone = places.amount;
    v.uLiminal = gone * (S.comfort ? 0.6 : 1);
    if (gone > 0) {
      v.uHeld = 0;
      for (const c of ['hole', 'hyper', 'fold']) v['e_' + c] *= 1 - 0.8 * gone;
      for (const c of ['blur', 'double', 'tunnel', 'trails', 'pattern', 'grain']) v['e_' + c] *= 1 - 0.55 * gone;
      v.e_nod *= 1 - 0.7 * gone;
    }
    if (S.mode === 'title' || S.mode === 'report') { v.uHeld = v.uSmoke = 0; v.uCloud = [0, 0, 0, 0]; }
    else {
      v.visions = director.visions(S.comfort, I).map(x => ({ id: VISIONS[x.name], w: x.w, k: x.k }));
      v.blend = places.fading(v, yaw, pitch, (y, x) => cameraMatrix(y, x, roll));
    }
    // a world that only updates a few times a second
    const hold = v.e_stutter > 0.04 ? v.e_stutter * 210 : 0;
    // behind the pause menu and the report nothing moves, so one picture will do
    const still = S.mode === 'pause' || S.mode === 'report'
      ? [S.mode, S.intensity, S.comfort, S.qualityCap, canvas.clientWidth, canvas.clientHeight, S.loc.id].join() : '';
    // how many sixtieths of a second this picture stands for, so that trails fade at one speed
    v.uStep = hold ? 1 : clamp(dt * 60, 0.2, 4);
    if (now - S.lastRender >= hold && (!still || still !== S.drawn) && renderer.render(v)) { S.lastRender = now; S.drawn = still; }
    audio.listener(eye, view.fwd);
    const quiet = S.mode === 'title' || S.mode === 'report';
    if (quiet) ears.reset();
    const ear = quiet ? ears.state : ears.update(dt, {
      doses: S.doses.map(d => ({ id: d.sub.id, m: doseLevels(d).main * d.mult })), fx: f,
      away: places.amount, near: places.coming.sound ? places.coming.amount : 0,
      beat: director.story && director.story.beat, blackout: S.blackoutT > 0 || S.collapse > 8,
      intensity: S.intensity, comfort: S.comfort
    });
    audio.update(quiet ? zero() : f, { bpm: live ? S.bpm : 68, resp: S.resp }, S.calm > 0.1, ear);
    ambience.update(S.loc.realm ? 'realm:' + places.sound : S.loc.id, {
      playing: S.mode !== 'title', blinds: S.blinds, fire: S.fire, fx: quiet ? zero() : f,
      room: places.room || S.loc.id, roomLevel: 1 - places.amount, echoes: places.echoes,
      indoors: places.room ? places.room === 'city' : S.loc.id === 'city' || (Math.abs(eye[0]) < 3 && Math.abs(eye[2]) < 3.1)
    });
    // the readouts belong to the room, and fade when you are not really in it
    document.body.classList.toggle('elsewhere', S.mode === 'play' && !S.keys.Tab && (places.amount > 0.1 || ear.gone > 0.65));

    if (live) {
      updateHud(dt);
      S.target3d = S.mode === 'play' && S.collapse < 0 && !S.travelling ? findTarget(eye, view.fwd) : null;
      const doing = places.held !== null ? { progress: places.held } : actions.prompt(), sp = S.target3d;
      $('tasks').classList.toggle('hidden', !!S.loc.realm);
      const label = !sp ? '' : sp.label === 'blinds' ? S.loc.words.blinds[S.blindsClosed ? 1 : 0] : sp.label;
      let text = doing && doing.text !== undefined ? doing.text : label ? (sp.hold !== undefined ? label : `E · ${label}`) : '';
      if (!doing && S.mode === 'play') {
        if (actions.carrying) text += (text ? '   ·   ' : '') + 'Q to put down';
        else if (S.seated && !sp) text = 'E or WASD to stand up';
        else if (!sp && actions.lit) text = `T · another puff (${actions.lit.left} left)`;
      }
      write('prompt', text);
      const bar = S.mode === 'play' && !!doing && doing.progress !== null;
      $('hold').classList.toggle('hidden', !bar);
      if (bar) $('hold').firstElementChild.style.width = clamp(doing.progress * 100, 0, 100) + '%';
    }

    // keep the frame rate comfortable, leaving the graphics card time to rest
    if (raw < 200 && !hold && playing) { S.frameAvg += (raw - S.frameAvg) * 0.04; S.hasPlayed = true; }
    S.qTimer = (S.qTimer || 0) + dt;
    if (S.qTimer > 1.5) {
      S.qTimer = 0;
      const busy = renderer.gpuTime;      // 0 where it cannot be measured
      // the time each frame may take; a fast monitor leaves less to spare for resting
      const target = S.fpsLimit || S.monitorHz, budget = 1000 / target, fast = target > 90;
      if ((S.frameAvg > budget * 1.5 || busy > budget * (fast ? 0.85 : 0.69)) && renderer.scale > 0.3) renderer.scale = Math.max(0.3, renderer.scale - 0.08);
      else if (S.frameAvg < budget * 1.11 && busy < budget * (fast ? 0.6 : 0.45) && renderer.scale < S.qualityCap) renderer.scale = Math.min(S.qualityCap, renderer.scale + 0.05);
    }
  }

  /* ---------- input ---------- */

  window.addEventListener('keydown', e => {
    if (e.code === 'Escape') {
      // one press can arrive both as a pointer release and as a key: do not undo the pause
      if (e.repeat || (S.mode === 'pause' && performance.now() - S.pausedAt < 300)) return;
      if (S.mode === 'play') setMode('pause');
      else if (['pause', 'cabinet', 'mini', 'radio', 'lamp'].includes(S.mode)) { closeMini(); setMode('play'); }
      return;
    }
    if (e.target.tagName === 'INPUT') return;
    if (e.code === 'KeyX' && !e.repeat && (S.mode === 'play' || S.mode === 'mini')) soberUp();
    if (S.mode !== 'play') return;
    if (e.code.startsWith('Arrow') || e.code === 'Space' || e.code === 'Tab') e.preventDefault();
    S.keys[e.code] = true;
    if (actions.tricking && (e.code === 'Space' || e.code === 'KeyQ' || /^(Digit|Numpad)\d$/.test(e.code))) { if (!e.repeat) actions.trickKey(e.code); return; }
    if (e.code === 'KeyT' && !e.repeat) actions.puff();
    if (e.code === 'KeyE' && !e.repeat) { e.preventDefault(); interact(); }
    if (e.code === 'KeyQ' && !e.repeat) actions.cancel();
    if (e.code === 'Space' && S.seated) actions.stand();
    if (e.code === 'KeyP') setMode('pause');
  });
  window.addEventListener('keyup', e => { S.keys[e.code] = false; });
  window.addEventListener('blur', () => { S.keys = {}; });

  let dragging = false;
  canvas.addEventListener('pointerdown', () => {
    if (S.mode !== 'play') return;
    dragging = true;
    if (document.pointerLockElement === canvas) { S.keys.KeyE = true; interact(); }
    else lockPointer();
  });
  window.addEventListener('pointerup', () => { if (dragging) S.keys.KeyE = false; dragging = false; });
  window.addEventListener('mousemove', e => {
    if (S.mode !== 'play' || (document.pointerLockElement !== canvas && !dragging)) return;
    S.lookQueue.push({ t: performance.now(), x: e.movementX * 0.0022 * S.sens, y: e.movementY * 0.0022 * S.sens });
  });
  // Esc releases the pointer without sending a keydown, so open the menu from here
  document.addEventListener('pointerlockchange', () => {
    if (!document.pointerLockElement && S.mode === 'play' && S.collapse < 0) setMode('pause');
  });
  document.addEventListener('visibilitychange', () => {
    S.drawn = '';                      // a still picture is drawn again on the way back
    if (!audio.ctx) return;
    if (document.hidden) audio.ctx.suspend(); else audio.ctx.resume();
  });

  // settings are remembered between launches
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('altered.settings')) || {}; } catch (e) { /* start fresh */ }
  const save = (key, value) => {
    saved[key] = value;
    try { localStorage.setItem('altered.settings', JSON.stringify(saved)); } catch (e) { /* not essential */ }
  };

  function setComfort(v) {
    S.comfort = v;
    $('opt-comfort').checked = $('opt-comfort2').checked = v;
  }
  $('opt-comfort').onchange = $('opt-comfort2').onchange = e => { setComfort(e.target.checked); save('comfort', e.target.checked); };
  setComfort(saved.comfort ?? window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const slider = (id, key, apply) => {
    const el = $(id);
    if (saved[key] !== undefined) { el.value = saved[key]; apply(el.value); }
    el.oninput = () => { apply(el.value); save(key, +el.value); };
  };
  slider('opt-intensity', 'intensity', x => { S.intensity = x / 100; });
  slider('opt-volume', 'volume', x => { audio.volume = x / 100; });
  slider('opt-quality', 'quality', x => { S.qualityCap = 0.3 + x / 100 * 0.6; renderer.scale = S.qualityCap; renderer.scenePixels = 0.35e6 + x / 100 * 1.15e6; });
  // asked again each time the menu opens, in case the window has moved to another screen
  function showRate() {
    $('opt-fps').options[1].textContent = `Match my monitor (${S.monitorHz} Hz)`;
    const wanted = S.fpsLimit || S.monitorHz;
    $('fps-note').textContent = (S.playedFps ? `Last in play: ${S.playedFps} fps. ` : '') +
      (wanted > 60 ? 'Higher rates work the graphics card harder, and may lower the resolution to keep up.' : '');
  }
  function askMonitor() {
    showRate();
    const asked = window.desktop && window.desktop.refreshRate ? window.desktop.refreshRate() : null;
    if (asked) asked.then(hz => { if (hz > 1) S.monitorHz = Math.round(hz); showRate(); }).catch(() => {});
  }
  const rate = $('opt-fps');
  rate.onchange = () => { S.fpsLimit = +rate.value; save('fps', +rate.value); S.frameAvg = 1000 / (S.fpsLimit || S.monitorHz); S.playedFps = 0; showRate(); };
  if (saved.fps === 0 || saved.fps === 60) { S.fpsLimit = saved.fps; rate.value = String(saved.fps); }
  askMonitor();
  makeKnob($('knob-sens'), {
    min: 0.2, max: 3, step: 0.05, value: saved.sens ?? 1,
    format: x => x.toFixed(2) + '×',
    onChange: x => { S.sens = x; save('sens', x); }
  });

  function prepareGraphics() {
    const buttons = [$('btn-start'), $('btn-forest')], note = $('loading');
    buttons.forEach(b => { b.disabled = true; });
    note.classList.remove('hidden');
    // let the menu appear first
    requestAnimationFrame(() => setTimeout(() => {
      try { renderer.compile(); }
      catch (e) {
        console.error(e);
        $('error').textContent = 'Could not start graphics: ' + e.message;
        return;
      }
      buttons.forEach(b => { b.disabled = false; });
      note.classList.add('hidden');
    }, 60));
  }

  const begin = (e, where) => {
    e.target.blur();
    audio.start();
    audio.setSpeaker(LOCATIONS[where].speaker);
    resume();
    if (where === S.loc.id) notice('Tip: try the four tests while sober, then open the box on the cabinet.', 10);
    else travel(where, true);
  };
  $('btn-start').onclick = e => begin(e, 'city');
  $('btn-forest').onclick = e => begin(e, 'forest');
  $('btn-travel').onclick = () => { const to = S.loc.id === 'city' ? 'forest' : 'city'; resume(); travel(to, true); };
  $('btn-resume').onclick = resume;
  $('btn-sober').onclick = () => { resume(); soberUp(); };
  $('btn-end').onclick = () => endSession('menu');
  $('btn-again').onclick = resume;
  $('btn-take').onclick = () => {
    if (!chosen) return;
    resume();
    actions.beginIntake(chosen, chosenStrength, chosenMethod);
  };
  document.querySelectorAll('.close').forEach(b => { b.onclick = resume; });
  document.querySelectorAll('.quit').forEach(b => { b.onclick = () => window.close(); });

  const smoke = createSmoke();
  const tricks = createTricks({ S, audio, think, smoke });
  const actions = createActions({ S, audio, think, notice, blocked, takeSubstance, renderTasks, smoke, tricks });
  const events = createEvents({
    S, audio, think, notice, actions,
    doses: () => S.doses.filter(d => d.age < d.duration), phase: phaseOf, combos: activeCombos, objects: () => S.loc.objects
  });
  const director = createDirector({
    S, audio, think, events, actions, doses: () => S.doses
  });
  const ambience = createAmbience(audio);
  const places = createPlaces({ S, audio, think, notice, actions, director, renderer, ambienceChanged: () => {} });
  const radio = RadioPanel(audio, notice);
  const lamp = LampPanel(S, audio);
  renderTasks();
  setMode('title');
  requestAnimationFrame(frame);
  if (renderer) prepareGraphics();

  // handy for debugging from the console
  window.__game = { S, takeSubstance, endSession, setMode, renderer, interact, openMini, actions, audio, radio, events, travel, director, places, smoke, tricks };
})();
