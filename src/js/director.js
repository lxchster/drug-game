// Plays a scripted trip against the timeline of the dose it belongs to.
(() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  window.createDirector = ctx => {
    const { S } = ctx;
    let dose = null, plan = [], index = -1, since = 0, said = 0, lineWait = 0;
    let now = null, before = null;

    // where each beat falls, in seconds of this dose
    function schedule(d) {
      const [on, up, peak, down] = d.curve;
      const span = { onset: [0, on], up: [on, up], peak: [up, peak], down: [peak, down], after: [down, 1.06] };
      const beats = d.trip.beats.map(beat => {
        const [lo, hi] = span[beat.phase];
        return { beat, start: (lo + (hi - lo) * beat.at) * d.duration, phaseEnd: hi * d.duration };
      });
      beats.forEach((x, i) => {
        const next = beats[i + 1];
        x.end = next ? next.start : Math.max(x.phaseEnd, x.start + d.duration * 0.08);
      });
      return beats;
    }

    function reset() { if (dose) dose.pace = 1; dose = null; plan = []; index = -1; now = before = null; }

    // what you hear and think during one part of the story
    const linesOf = (beat, i) => [
      ...(beat.who || []).map(text => ({ text, voice: true })),
      ...(((window.TRIP_THOUGHTS || {})[dose.trip.id] || [])[i] || []).map(text => ({ text }))];
    // how long a part of the story should take, in real seconds: enough to read it
    const length = (beat, i) => Math.max(beat.stay || (beat.place ? 45 : 13), linesOf(beat, i).length * 3.6);

    function pace() {
      if (!dose || !now) return;
      const span = now.end - now.start;
      dose.pace = dose.age < now.end ? clamp(span / length(now.beat, index), 0.03, 2.5) : 1;
    }

    function progress() { return now && dose ? clamp((dose.age - now.start) / (now.end - now.start), 0, 1) : 0; }

    // something you did moves the story on
    function advance() {
      if (!dose || !now) return;
      dose.age = Math.max(dose.age, now.end + 0.01);
    }

    function enter(i) {
      before = now;
      index = i; since = 0; said = 0; lineWait = 0.4;
      const x = plan[i], beat = x.beat;
      now = { ...x, strength: clamp(dose.mult, 0.55, 1) };
      if (beat.m) ctx.events.trigger(beat.m, '');
      if (beat.sfx) ctx.audio.sfx(beat.sfx);
      if (beat.smoke) ctx.actions.phantomSmoke();
      // only deliriants put a body to the voice
      ctx.actions.summon(beat.who && (dose.sub.id === 'datura' || dose.sub.id === 'dph') ? x.end - x.start : 0);
    }

    function update(dt, speed) {
      const lead = [...ctx.doses()].reverse().find(d => d.trip && d.age < d.duration * 1.08);
      if (lead !== dose) {
        if (dose) dose.pace = 1;
        dose = lead || null;
        before = now; now = null; index = -1; since = 0;
        plan = dose ? schedule(dose) : [];
      }
      since += dt;
      if (!dose) return;
      let i = -1;
      while (i + 1 < plan.length && plan[i + 1].start <= dose.age) i++;
      if (i >= 0 && i !== index) enter(i);
      pace();
      if (!now) return;

      // thoughts and voices are spread across the beat
      const lines = linesOf(now.beat, index);
      lineWait -= dt;
      const progress = clamp((dose.age - now.start) / (now.end - now.start), 0, 1);
      // one thought every few seconds; in a long stay they come first, then leave you to look
      const whole = length(now.beat, index), gap = Math.min(8, whole / (lines.length + 0.4));
      if (said < lines.length && lineWait <= 0 && progress * whole >= said * gap && S.blackoutT <= 0) {
        const line = lines[said++];
        if (line.text) {
          ctx.think(line.text, line.voice ? '#e7b8ff' : '#fff1d6', true);
          if (line.voice) ctx.audio.sfx('whisper');
        }
        lineWait = speed > 1 ? 0.9 : 2.9;
      }
    }

    // the next part of the story, and how many real seconds away it is
    function upcoming() {
      const next = dose && plan[index + 1];
      if (!next) return null;
      return { beat: next.beat, secs: Math.max(0, next.start - dose.age) / Math.max(0.03, dose.pace ?? 1) };
    }

    // how present the current and previous beats are right now
    function layers() {
      const out = [];
      // things ease in and out slowly, except with what hits all at once
      const fade = dose && (dose.sub.id === 'salvia' || dose.sub.id === 'dmt') ? 2.5 : 5;
      const k = clamp(since / fade, 0, 1);
      if (before && k < 1) out.push({ item: before, weight: 1 - k });
      if (now && dose) {
        const over = clamp((dose.age - now.end) / (dose.duration * 0.04), 0, 1);
        out.push({ item: now, weight: k * (1 - over) });
      }
      return out;
    }

    // what to draw: up to two overlapping visions
    function visions(comfort, intensity) {
      const out = [];
      for (const { item, weight } of layers()) {
        const beat = item.beat;
        if (!beat.v) continue;
        const w = weight * (beat.w ?? 1) * item.strength * (comfort ? 0.8 : 1) * intensity;
        const progress = dose ? clamp((dose.age - item.start) / (item.end - item.start), 0, 1) : 1;
        const same = out.find(o => o.name === beat.v);
        const k = Math.min(progress, beat.cap ?? 1);
        if (same) { same.w = Math.min(1, same.w + w); same.k = k; }
        else if (w > 0.01) out.push({ name: beat.v, w, k });
      }
      return out;
    }

    function addTo(fx) {
      const out = { ...fx };
      for (const { item, weight } of layers()) {
        for (const c in item.beat.fx) out[c] = (out[c] || 0) + item.beat.fx[c] * weight * item.strength;
      }
      return out;
    }

    // lying down and closing your eyes
    function view(base) {
      for (const { item, weight } of layers()) {
        const beat = item.beat;
        if (beat.lie && !S.seated && !S.loc.realm) { base.up -= 0.85 * weight; base.pitch += 0.4 * weight; base.roll += 0.12 * weight; }
        base.eyes = Math.max(base.eyes || 0, (beat.eyes || 0) * weight);
      }
      return base;
    }

    return {
      update, visions, addTo, view, reset, progress, advance, upcoming,
      get dose() { return dose; },
      get story() { return now && dose ? now : null; },
      get active() { return !!dose; },
      get current() { return now && dose ? { trip: dose.trip.id, beat: index, vision: now.beat.v || null } : null; }
    };
  };
})();
