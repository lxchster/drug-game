// Takes the player into the places a trip describes: the change from one reality to the
// next, moving about in them, the beings there, and the things that can be done (there
// and, during a trip, in the room).
(() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = x => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
  const ECHO = 14;      // seconds the strangeness takes to leave you after coming back

  window.createPlaces = ctx => {
    const { S } = ctx;
    let home = null, realm = null, state = {}, beat = {}, ents = [], queue = [], wait = 0;
    let held = null, progress = 0, clock = 0, used = new Set(), told = false;
    let blend = null;                       // a change of reality in progress
    let style = TRANSITIONS.styles.melt;
    let coming = { amount: 0, sound: null, style }, echo = 0;
    const flat = new Float32Array(48);

    function realmLocation(def) {
      return {
        id: 'realm', realm: def, name: def.name, shader: 'r:' + def.name, spawn: [def.spawn[0], 1.6, def.spawn[1]], yaw: def.yaw,
        spots: [], seats: [], solids: [], litter: home.loc.litter, visitors: home.loc.visitors, figures: home.loc.figures,
        objects: home.loc.objects, words: home.loc.words, chores: home.loc.chores, speaker: home.loc.speaker, faceDir: 1,
        blocked: (x, z) => def.blocked(x, S.pos[1], z),
        surface: () => def.step,
        random: () => [S.pos[0], S.pos[2]]
      };
    }

    function place(def) {
      const [x, z] = def.spawn;
      const y = def.move === 'walk' || def.move === 'skate' ? def.ground(x, z) + def.eye : def.height;
      S.pos = [x, y, z]; S.yaw = def.yaw; S.pitch = def.pitch; S.vel = [0, 0, 0];
      S.lookQueue.length = 0; S.moveHistory.length = 0; S.bodyHist.length = 0;
    }

    // remember how things looked, so they can go on being drawn while they give way
    function snapshot() {
      const shot = { shader: S.loc.shader, pos: S.pos.slice(), yaw: S.yaw, pitch: S.pitch, faceDir: S.loc.faceDir, realm: !!realm, sound: realm ? realm.sound : null };
      if (realm) Object.assign(shot, { v: state.v || 0, K: state.K || 0, ents: flat.slice() });
      else shot.pos[1] = S.seated && S.seat ? S.seat.eye[1] : S.pos[1];
      if (S.seated && S.seat && !realm) shot.pos = S.seat.eye.slice();
      return shot;
    }

    function change(from, entering) {
      const seconds = entering ? style.enter : style.leave;
      blend = { from, t: 0, seconds, style, entering, yaw0: S.yaw, pitch0: S.pitch };
    }

    function enter(name) {
      const def = REALMS[name];
      if (!def) return;
      const from = snapshot();
      if (!realm) {
        ctx.actions.drop(true);
        S.seated = false; S.sit = 0;
        home = { loc: S.loc, pos: S.pos.slice(), yaw: S.yaw, pitch: S.pitch };
      }
      realm = def; state = {}; used = new Set(); queue = []; held = null;
      S.loc = realmLocation(def);
      place(def);
      S.figure = [0, 0, 0, 0]; S.figureHold = 0;
      state.v = beat.var || 0; state.K = 0;
      entities();
      change(from, true);
      coming.amount = 0;
      ctx.ambienceChanged();
    }

    function leave(instant) {
      queue = []; held = null;
      if (instant) { blend = null; coming.amount = 0; echo = 0; }
      if (!realm) return;
      const from = snapshot();
      realm = null;
      S.loc = home.loc; S.pos = home.pos.slice(); S.yaw = home.yaw; S.pitch = home.pitch; S.vel = [0, 0];
      S.lookQueue.length = 0; S.moveHistory.length = 0; S.bodyHist.length = 0;
      if (!instant) { change(from, false); echo = 1; }
      home = null;
      ctx.ambienceChanged();
    }

    // follow the story: which place, which variant, who is there
    function sync(now) {
      const next = now ? now.beat : {};
      if (next !== beat) { used = new Set(); held = null; }
      beat = next;
      if (ctx.director.dose) style = TRANSITIONS.forDose(ctx.director.dose);
      if (beat.place) {
        if (!realm || realm.name !== beat.place || (state.v !== undefined && state.v !== (beat.var || 0))) enter(beat.place);
        state.v = beat.var || 0;
      } else if (realm) leave(false);
    }

    // the signs that something is about to change
    function anticipate(dt) {
      const next = ctx.director.upcoming();
      let amount = 0, sound = coming.sound;
      if (next && !blend) {
        const to = next.beat.place || null;
        const moving = to !== (realm ? realm.name : null) || (to && (next.beat.var || 0) !== (state.v || 0));
        if (moving && next.secs < style.lead) {
          amount = ease(1 - next.secs / style.lead);
          sound = to ? REALMS[to].sound : null;
          if (to) ctx.renderer.prepare('r:' + to);
        }
      }
      // rises as it approaches, and settles if the moment passes
      coming.amount += clamp(amount - coming.amount, -dt * 0.35, dt * 0.8);
      coming.sound = coming.amount > 0.01 ? sound : null;
      coming.style = style;
    }

    function entities() {
      const near = (x, z, r) => Math.hypot(S.pos[0] - x, S.pos[2] - z) < r;
      ents = realm.ents.call(realm, clock, { pos: S.pos, yaw: S.yaw, beat, state, near, v: state.v || 0, K: state.K || 0 });
      flat.fill(0);
      ents.slice(0, 12).forEach((e, i) => flat.set(e, i * 4));
      // some moving things depend on what you have done
      if (realm.name === 'words') flat[3] = state.pushed || 0;
    }

    /* ---- things to do ---- */

    function spots() {
      const out = [];
      // nothing can be touched while the world is still arriving
      if (blend && blend.t / blend.seconds < 0.7) return out;
      if (realm) {
        const own = realm.spots.filter(s => s.onlyVar === undefined || s.onlyVar === (state.v || 0));
        const story = (beat.use || []).map(u => {
          const e = ents[0] || [0, 1, -3];
          return { id: u.at, p: [e[0], e[1] + 0.75, e[2]], r: 0.9, far: 14, ...u };
        });
        for (const s of [...story, ...own]) {
          if (used.has(s.id) || out.some(o => o.id === s.id)) continue;
          let p = s.p;
          if (s.ent !== undefined) {
            const e = ents[s.ent];
            if (!e) continue;
            p = [e[0], e[1] + (s.dy ?? 1.3), e[2]];
          }
          // 'ahead' follows you down a tunnel
          if (p[2] === 'ahead') p = [0, 0, S.pos[2] - 12];
          out.push({ ...s, p, story: true, dynamic: true, hold: s.hold ? true : undefined, seconds: s.hold });
        }
      } else {
        for (const u of beat.use || []) {
          if (used.has(u.at)) continue;
          const at = S.loc.spots.find(s => s.id === u.at);
          if (at) out.push({ ...at, ...u, id: u.at, at: u.at, label: u.label, game: false, story: true, dynamic: true, weight: -0.8, hold: u.hold ? true : undefined, seconds: u.hold });
        }
      }
      return out;
    }

    function use(s) {
      if (s.hold && s !== true) return;       // held actions finish in update()
      act(s);
    }

    function act(s) {
      if (s.sfx) ctx.audio.sfx(s.sfx);
      (s.say || []).forEach(text => queue.push(text));
      wait = 0;
      if (s.turn) state.turned = (state.turned || 0) + 3;
      if (s.push) state.pushed = (state.pushed || 0) + 1;
      if (s.ride) { state.ride = s.ride; state.rideTime = 0; state.back = S.pos.slice(); }
      if (s.lie) state.lie = 9;
      if (s.light) { S.lamp = true; S.lampBright = 1.5; S.fx.bugs = 0; }
      // one-off things cannot be repeated
      if (s.advance || s.light) used.add(s.id);
      if (s.advance) state.advanceIn = Math.min(6, 1.2 + (s.say || []).length * 1.5);
    }

    function update(dt, target) {
      clock += dt;
      if (blend) {
        blend.t += dt;
        if (blend.t >= blend.seconds) {
          if (blend.entering && !told) {
            told = true;
            ctx.notice('Look around. WASD to move' + (realm && realm.move === 'float' ? ', Space and C to rise and sink' : '') + ', E to touch things.', 4.5);
          }
          blend = null;
        }
      }
      echo = Math.max(0, echo - dt / ECHO);
      anticipate(dt);
      if (realm) {
        state.K = ctx.director.progress();
        entities();
      }
      if (queue.length) {
        wait -= dt;
        if (wait <= 0) { ctx.think(queue.shift(), '#c9f5ff'); wait = 1.5; }
      }
      // holding E on something that takes effort
      if (target && target.story && target.hold && S.keys.KeyE) {
        if (!held || held !== target.id) { held = target.id; progress = 0; }
        progress += dt / target.seconds;
        if (progress >= 1) { act(target); held = null; progress = 0; S.keys.KeyE = false; }
      } else { held = null; progress = 0; }
      if (state.advanceIn !== undefined) {
        state.advanceIn -= dt;
        if (state.advanceIn <= 0) { delete state.advanceIn; ctx.director.advance(); }
      }
    }

    // extra perception while a change approaches, happens, and wears off
    function signs(fx, strength) {
      const out = { ...fx };
      const add = (list, k) => { if (k > 0.001) for (const c in list) out[c] = (out[c] || 0) + list[c] * k * strength; };
      add(coming.style.signs, coming.amount);
      if (blend) add(blend.style.signs, 1 - ease(blend.t / (blend.seconds * (blend.entering ? 0.8 : 1))));
      else add(style.echo, echo);
      return out;
    }

    /* ---- moving ---- */

    function move(dt) {
      const def = realm, k = S.keys;
      let mx = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), mz = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0);
      const len = Math.hypot(mx, mz) || 1;
      mx /= len; mz /= len;
      // a slower, heavier way of getting about than in the room
      const speed = 2.15 * def.speed * (1 + clamp(S.seen.speed || 0, -0.5, 0.4));
      const sy = Math.sin(S.yaw), cy = Math.cos(S.yaw), cp = Math.cos(S.pitch);
      const blocked = (x, y, z) => def.blocked(x, y, z);
      if (state.lie > 0) { state.lie -= dt; if (mx || mz) state.lie = 0; return; }

      if (state.ride) {
        state.rideTime += dt;
        if (state.ride === 'surf') { S.pos[0] = Math.sin(state.rideTime * 0.8) * 5; S.pos[2] -= dt * 4.5; S.pos[1] = 1.0 + Math.sin(state.rideTime * 3) * 0.35; if (S.pos[2] < -45) S.pos[2] = -4; }
        else { S.pos[0] += dt * 14; S.pos[2] = 9.8; S.pos[1] = 1.35; if (S.pos[0] > 28) S.pos[0] = -28; }
        if (state.rideTime > 22) { state.ride = null; S.pos = state.back; }
        return;
      }

      if (def.move === 'ride') {
        S.pos[2] -= def.rideSpeed * dt;
        const nx = S.pos[0] + (mx * cy) * dt * 2, ny = S.pos[1] + mz * dt * 1.5;
        if (!blocked(nx, ny, S.pos[2])) { S.pos[0] = nx; S.pos[1] = ny; }
        return;
      }
      if (def.move === 'thrown') {
        // you are not the one moving
        const i = Math.floor(clock / 3.8) % def.anchors.length;
        const [ax, az] = def.anchors[i], f = def.faces[i];
        if (state.at !== i) { state.at = i; if (state.started) ctx.audio.sfx('thud'); state.started = true; state.turn = 0.8; }
        const pull = Math.min(1, dt * 4.5);
        S.pos[0] += (ax - S.pos[0]) * pull; S.pos[2] += (az - S.pos[2]) * pull;
        if (state.turn > 0) {
          state.turn -= dt;
          const want = Math.atan2(-(f[0] - ax), -(f[1] - az));
          S.yaw += Math.atan2(Math.sin(want - S.yaw), Math.cos(want - S.yaw)) * Math.min(1, dt * 7);
          S.pitch += (0.02 - S.pitch) * Math.min(1, dt * 6);
        }
        return;
      }
      if (def.move === 'float') {
        const rise = (k.Space ? 1 : 0) - (k.KeyC ? 1 : 0);
        const want = [
          (cy * mx - sy * cp * mz) * speed * 0.8,
          (Math.sin(S.pitch) * mz + rise) * speed * 0.8,
          (-sy * mx - cy * cp * mz) * speed * 0.8
        ];
        S.vel = [0, 1, 2].map(i => (S.vel[i] || 0) + (want[i] - (S.vel[i] || 0)) * Math.min(1, dt * 1.2));
        const next = [S.pos[0] + S.vel[0] * dt, S.pos[1] + S.vel[1] * dt + Math.sin(clock * 0.9) * dt * 0.08, S.pos[2] + S.vel[2] * dt];
        if (!blocked(next[0], next[1], next[2])) S.pos = next; else S.vel = [0, 0, 0];
        return;
      }
      // walking, or gliding on ice
      const grip = def.move === 'skate' ? 0.9 : 6;
      const fast = def.move === 'skate' ? 1.9 : 1;
      const wx = (cy * mx - sy * mz) * speed * fast, wz = (-sy * mx - cy * mz) * speed * fast;
      const a = Math.min(1, dt * (mx || mz ? Math.max(grip, 1.8) : grip * 0.7));
      S.vel[0] += (wx - S.vel[0]) * a; S.vel[1] += (wz - S.vel[1]) * a;
      const px = S.pos[0], pz = S.pos[2];
      const nx = px + S.vel[0] * dt, nz = pz + S.vel[1] * dt;
      if (!blocked(nx, S.pos[1], S.pos[2])) S.pos[0] = nx; else S.vel[0] = 0;
      if (!blocked(S.pos[0], S.pos[1], nz)) S.pos[2] = nz; else S.vel[1] = 0;
      const floor = def.ground(S.pos[0], S.pos[2]) + def.eye;
      S.pos[1] += (floor - S.pos[1]) * Math.min(1, dt * 9);
      if (def.move === 'walk') {
        S.stepDist += Math.hypot(S.pos[0] - px, S.pos[2] - pz);
        if (S.stepDist > 0.72) { S.stepDist = 0; ctx.audio.sfx('step-' + def.step); }
      }
    }

    function view(base) {
      if (realm && state.lie > 0) {
        const k = Math.min(1, state.lie, (9 - state.lie) * 1.5);
        base.up -= 1.1 * k; base.pitch += 0.75 * k; base.roll += 0.1 * k;
      }
      return base;
    }

    function uniforms(v) {
      if (!realm) return;
      v.uVar = state.v || 0;
      v.uK = state.K || 0;
      v['uE[0]'] = flat;
    }

    // what is left of the place being left, for the renderer. camera(yaw, pitch) builds its view.
    function fading(v, yaw, pitch, camera) {
      if (!blend) return null;
      const from = blend.from, p = clamp(blend.t / blend.seconds, 0, 1);
      // your head still turns in the one you are leaving
      const y = from.yaw + (yaw - blend.yaw0), x = clamp(from.pitch + (pitch - blend.pitch0), -1.35, 1.35);
      const cam = camera(y, x);
      // and it drifts toward you as it goes
      const drift = ease(p) * 0.45;
      const values = { ...v, scene: from.shader, uFaceDir: from.faceDir, uCamRot: cam.m, uHeld: 0,
        uBody: [0, 0, 0, 0], uFigure: [0, 0, 0, 0],
        uCamPos: from.pos.map((c, i) => c + cam.fwd[i] * drift * (i === 1 ? 0.3 : 1)) };
      if (from.realm) Object.assign(values, { uVar: from.v, uK: from.K, 'uE[0]': from.ents });
      return { values, p: ease(p), raw: p, style: blend.style.id };
    }

    // get shaders ready before they are needed
    function prepare(trip) {
      const names = [...new Set(trip.beats.map(x => x.place).filter(Boolean))];
      names.forEach((name, i) => setTimeout(() => ctx.renderer.prepare('r:' + name), 300 + i * 500));
    }

    return {
      sync, leave, enter, spots, use, update, move, view, uniforms, prepare, signs, fading,
      get active() { return realm ? realm.name : null; },
      get sound() { return realm ? realm.sound : null; },
      get held() { return held ? progress : null; },
      get ents() { return ents; },
      // 0 in the room, 1 fully somewhere else
      get amount() {
        if (!blend) return realm ? 1 : 0;
        const p = ease(blend.t / blend.seconds);
        return blend.entering ? (blend.from.realm ? 1 : p) : 1 - p;
      },
      get coming() { return coming; },
      // the room you left, while you are somewhere else
      get room() { return home ? home.loc.id : null; },
      // other places that can be heard: the one ahead, and the one fading behind
      get echoes() {
        const out = [];
        if (coming.sound) out.push({ sound: coming.sound, amount: coming.amount });
        if (blend && blend.from.sound) out.push({ sound: blend.from.sound, amount: 1 - ease(blend.t / blend.seconds) });
        return out;
      },
      get changing() { return blend ? { p: blend.t / blend.seconds, entering: blend.entering } : null; }
    };
  };
})();
