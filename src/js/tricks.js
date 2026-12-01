// Smoke tricks: after drawing in, choose how to let it out. Each trick is a short timing
// game; how well you hit the marks shapes the smoke.
window.createTricks = ctx => {
  const { S, audio, think, smoke } = ctx;
  const $ = id => document.getElementById(id);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

  // at: where the mark sits on the bar (0..1). sweep: seconds to cross it. rest: pause after.
  const stage = (text, at, sweep, rest, sound, act) => ({ text, at, sweep, rest, sound, act });
  const ring = n => stage(`Ring ${n}: pop your jaw`, 0.4 + 0.17 * n, 1.25, 0.55, 'puff', a => smoke.ring(a));
  const TRICKS = [
    { id: 'french', name: 'French inhale', show: 2.6, stages: [
      stage('Ease it out of your mouth', 0.55, 1.7, 0.6, 'puff', a => smoke.pool(a)),
      stage('Now draw it up your nose', 0.5, 1.5, 0.2, 'sniffsoft', (a, got) => smoke.french(got[0], a))] },
    { id: 'ghost', name: 'Ghost inhale', show: 1.8, stages: [
      stage('Push out a ball of smoke', 0.6, 1.5, 0.45, 'puff', a => smoke.ghostOut(a)),
      stage('Snap it back in', 0.45, 1.25, 0.2, 'snap', (a, got) => smoke.ghostIn(got[0], a))] },
    { id: 'rings', name: 'Smoke rings', show: 2.2, stages: [ring(1), ring(2), ring(3)] },
    { id: 'dragon', name: 'Dragon exhale', show: 2, stages: [
      stage('Send it all through your nose', 0.65, 1.5, 0.2, 'exhale', a => smoke.dragon(a))] },
    { id: 'waterfall', name: 'Waterfall', only: 'vape', show: 2.6, stages: [
      stage('Tip it gently over your lip', 0.7, 2.2, 0.2, 'puff', a => smoke.waterfall(a))] }
  ];

  const mark = a => a >= 0.97 ? 'Perfect' : a >= 0.65 ? 'Good' : a >= 0.25 ? 'Close' : 'Missed';
  const verdict = q => q >= 0.9 ? 'Flawless' : q >= 0.7 ? 'Clean' : q >= 0.45 ? 'Decent' : q >= 0.2 ? 'Sloppy' : 'Botched it';
  const best = {};
  let current = null;

  // is your reflection in front of your eyes?
  function watching() {
    const m = S.loc.mirror;
    if (!m) return false;
    const dx = m[0] - S.pos[0], dz = m[2] - S.pos[2], flat = Math.hypot(dx, dz);
    if (flat > 3.8 || flat < 0.2) return false;
    return (-Math.sin(S.yaw) * dx - Math.cos(S.yaw) * dz) / flat > 0.82 && Math.abs(S.pitch) < 0.6;
  }

  function show(parts) {
    const box = $('trick');
    box.classList.toggle('hidden', !parts);
    if (!parts) return;
    const set = (id, text) => { if ($(id).textContent !== text) $(id).textContent = text; };
    set('trick-title', parts.title);
    set('trick-list', parts.list || '');
    set('trick-hint', parts.hint || '');
    $('trick-meter').classList.toggle('hidden', parts.mark === undefined);
    if (parts.mark !== undefined) {
      $('trick-near').style.left = (parts.at - 0.17) * 100 + '%';
      $('trick-zone').style.left = (parts.at - 0.04) * 100 + '%';
      $('trick-mark').style.left = clamp(parts.mark) * 100 + '%';
    }
  }

  // method: 'smoke' or 'vape'. allowed: false for things you would not play with.
  function begin(method, allowed) {
    const list = allowed ? TRICKS.filter(t => !t.only || t.only === method) : [];
    smoke.colour(method === 'vape');
    const state = { mode: 'choose', t: 0, trick: null, i: 0, x: 0, got: [], said: '', pressed: false, picked: null, list };

    function plain() {
      smoke.exhale(); audio.sfx('exhale');
      state.mode = 'show'; state.t = 0; state.trick = null;
    }
    function land(a) {
      const st = state.trick.stages[state.i];
      state.got.push(a);
      state.said = mark(a);
      audio.sfx(st.sound);
      st.act(a, state.got);
      state.mode = 'rest'; state.t = 0;
    }
    function finish() {
      const q = state.got.reduce((n, a) => n + a, 0) / state.got.length, name = state.trick.name;
      const record = q > (best[state.trick.id] || 0) && q >= 0.45;
      if (record) best[state.trick.id] = q;
      state.said = `${verdict(q)} — ${Math.round(q * 100)}%${record ? ', your best yet' : ''}`;
      if (q < 0.2) { audio.sfx('cough'); think('*cough* ...that went everywhere.', '#ffd9a8'); }
      else {
        if (q >= 0.7) audio.chime(true);
        think(watching() ? (q >= 0.7 ? 'Look at that.' : 'I saw where that went wrong.') : 'Could barely see it. The mirror would help.', '#cdd6ff');
      }
      state.mode = 'result'; state.t = 0;
    }

    current = {
      get mode() { return state.mode; },
      get walking() { return state.mode === 'choose' || state.mode === 'result'; },
      // a number key picks a trick
      key(code) {
        const m = /^(?:Digit|Numpad)([1-9])$/.exec(code);
        if (m) state.picked = +m[1] - 1;
        if (code === 'Space') state.pressed = true;
        if (code === 'KeyQ') state.quit = true;           // never mind: just breathe out
      },
      press() { state.pressed = true; },
      // returns true when you are finished
      update(dt) {
        const pressed = state.pressed, picked = state.picked, fx = S.fx;
        state.pressed = false; state.picked = null;
        state.t += dt;
        if (state.quit) { state.quit = false; if (state.mode !== 'show') plain(); }
        const mirror = watching() ? 'Watching in the mirror.' : 'Face the mirror to see it properly.';
        if (state.mode === 'choose') {
          if (!state.list.length) { plain(); return false; }
          if (picked !== null && state.list[picked]) { state.trick = state.list[picked]; state.mode = 'ready'; state.t = 0; }
          else if (pressed || state.t > 30) { plain(); return false; }
          show({ title: 'Holding it. How do you let it out?', list: state.list.map((t, i) => `${i + 1}  ${t.name}`).join('\n') + '\nE  Just breathe out', hint: mirror + ' You can still walk.' });
        } else if (state.mode === 'ready' || state.mode === 'aim') {
          const st = state.trick.stages[state.i];
          if (state.mode === 'ready' && state.t > 0.45) { state.mode = 'aim'; state.t = 0; }
          state.x = state.mode === 'aim' ? state.t / st.sweep : 0;
          // unsteady hands shake the marker; slow reactions land late
          const shown = state.x + (Math.sin(S.t * 17) * fx.jitter * 0.025 + Math.sin(S.t * 4.3) * (fx.sway + fx.confuse) * 0.025) * (state.mode === 'aim' ? 1 : 0);
          show({ title: `${state.trick.name} · ${st.text}`, hint: `Press E, Space or click on the bright mark. ${mirror}`, mark: shown, at: st.at });
          if (state.mode === 'aim' && pressed) {
            const miss = Math.abs(shown + (fx.lag || 0) * 0.12 / st.sweep - st.at);
            land(clamp(1 - (miss - 0.035) / 0.2));
          } else if (state.x >= 1) land(0);
        } else if (state.mode === 'rest') {
          const st = state.trick.stages[state.i];
          show({ title: `${state.trick.name} · ${state.said}`, hint: mirror });
          if (state.t > st.rest) {
            state.i++; state.t = 0;
            if (state.i >= state.trick.stages.length) finish(); else state.mode = 'ready';
          }
        } else if (state.mode === 'result') {
          show({ title: `${state.trick.name}: ${state.said}`, hint: mirror });
          if (state.t > state.trick.show) { current = null; show(null); return true; }
        } else if (state.mode === 'show') {
          show(null);
          if (state.t > 1.7) { current = null; return true; }
        }
        return false;
      }
    };
    return current;
  }

  return {
    begin, watching,
    cancel() { current = null; show(null); },
    get active() { return !!current && current.mode !== 'show'; },
    list: TRICKS
  };
};
