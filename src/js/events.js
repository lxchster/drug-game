// "Moments": the specific things that keep turning up in trip reports, acted out.
// Themes are paraphrased from public reports and effect indexes (see README).
(() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pick = a => a[Math.floor(Math.random() * a.length)];

  const NOTES = [
    'THE ROOM IS THE SAME ROOM FROM THE INSIDE', 'time = a spoon??  yes. SPOON.', 'everyone is doing their best. EVERYONE. even the lamp',
    'remember: you were never not here', 'the answer is blue but slower', 'call mum. also: chairs are patient',
    'i have solved it (see other side)', 'who is reading this. it is you. hello', 'do not forget the thing about doors'
  ];

  // fx pulses fade in and out over the moment. start/tick/end handle anything physical.
  const MOMENTS = {
    tracers: { name: 'Trails and afterimages', dur: 14, fx: { trails: .7 } },
    melt: { name: 'Surfaces melting', dur: 16, fx: { melt: 1, warp: .25 } },
    geometry: { name: 'Geometry pouring over everything', dur: 15, fx: { pattern: .7, fractal: .35 } },
    breathing: { name: 'The room breathing', dur: 14, fx: { breathe: .8, warp: .2 } },
    synesthesia: { name: 'Seeing sound', dur: 16, fx: { syn: 1 } },
    faces: { name: 'Faces in the surfaces', dur: 14, fx: { faces: 1 } },
    dejavu: { name: 'Déjà vu', dur: 7, fx: { trails: .6, reverb: .6, sat: .2 }, sfx: 'swell' },
    white: { name: 'Losing the sense of self', dur: 12, fx: { white: 1, reverb: .6, speed: -.5 }, sfx: 'swell', strong: true },
    void: { name: 'Falling into a void', dur: 14, fx: { hole: .75, muffle: .3 }, strong: true },
    waiting: { name: 'The waiting room', dur: 8, fx: { tunnel: .6, pattern: .8, ring: .6, hyper: .25 }, sfx: 'swell' },
    breakthrough: { name: 'Breaking through', dur: 12, fx: { hyper: .5, white: .35, ring: .5 }, sfx: 'crackle', strong: true },
    jester: { name: 'A carnival of beings', dur: 12, fx: { hyper: .35, syn: .5 }, sfx: 'giggle' },
    slices: { name: 'The room slicing into blocks', dur: 12, fx: { slice: 1 }, strong: true },
    flat: { name: 'The world turning flat', dur: 12, fx: { flat: 1, fov: -.2 } },
    stretch: { name: 'Stretching', dur: 11, fx: { stretch: 1 } },
    shrink: { name: 'Shrinking', dur: 12, fx: { fov: .45 }, view: (e, v, k) => { v.up -= .75 * k; } },
    grow: { name: 'Growing enormous', dur: 12, fx: { fov: -.3 }, view: (e, v, k) => { v.up += .8 * k; } },
    float: { name: 'Leaving your body', dur: 14, fx: { trails: .3, muffle: .3 }, view: (e, v, k) => { v.up += 1.0 * k; v.pitch -= .55 * k; v.roll += Math.sin(e.t * .6) * .08 * k; } },
    sink: { name: 'Sinking', dur: 12, fx: { speed: -.5, muffle: .25 }, view: (e, v, k) => { v.up -= .5 * k; } },
    fall: { name: 'Legs giving way', dur: 5, sfx: 'thud', fx: { blur: .3, speed: -.6 }, view: (e, v, k) => { v.up -= .85 * k; v.roll += .45 * k; } },
    wobble: { name: 'The wobbles', dur: 11, fx: { sway: .7, double: .35, spin: .3 } },
    eyes: { name: 'Eyes wiggling', dur: 7, fx: { nyst: 1 }, strong: true },
    glitch: { name: 'Vision skipping frames', dur: 9, fx: { stutter: .55 }, strong: true },
    zaps: { name: 'Brain zaps', dur: 4, fx: { grain: .5, stutter: .25 }, sfx: 'zap', strong: true },
    rush: { name: 'Head rush', dur: 6, fx: { tunnel: .55, ring: .6, glow: .2 }, sfx: 'swell' },
    glow: { name: 'A wave of warmth', dur: 13, fx: { glow: .5, warm: .4, anx: -.2 }, sfx: 'swell' },
    heat: { name: 'Overheating', dur: 11, fx: { warm: .8, blur: .25, temp: .5, breathe: .15 }, sfx: 'breath' },
    cold: { name: 'Cold sweats', dur: 10, fx: { sat: -.35, jitter: .3 }, sfx: 'breath' },
    panic: { name: 'A spike of panic', dur: 13, fx: { anx: .6, bpm: 30, tunnel: .35, grain: .15 }, sfx: 'breath' },
    heartbeat: { name: 'Hearing your own heart', dur: 12, fx: { bpm: 38, anx: .3, muffle: .35 } },
    jaw: { name: 'Jaw clenching', dur: 8, fx: { jitter: .4 }, sfx: 'grind' },
    restless: { name: 'Restless legs', dur: 9, fx: { jitter: .35, anx: .15 }, view: (e, v, k) => { v.up += Math.abs(Math.sin(e.t * 9)) * .025 * k; } },
    itch: { name: 'Itching', dur: 7, fx: { jitter: .15 }, sfx: 'scratch', view: (e, v, k) => { v.roll += Math.sin(e.t * 17) * .012 * k; } },
    yawn: { name: 'Yawning, watering eyes', dur: 4, fx: { blur: .45 }, sfx: 'yawn', start: (e, c) => { c.S.blink = Math.max(c.S.blink, .75); } },
    nod: { name: 'Nodding off', dur: 8, fx: { nod: .55, muffle: .35 }, view: (e, v, k) => { v.pitch -= .55 * k; } },
    thirst: { name: 'Cotton mouth', dur: 6, fx: { thirst: .5 } },
    hunger: { name: 'Sudden hunger', dur: 5, fx: {} },
    forget: { name: 'Losing the thread', dur: 7, fx: { confuse: .5, blur: .15 } },
    insight: {
      name: 'A profound realisation', dur: 9, fx: { glow: .3 },
      start: (e, c) => { const note = pick(NOTES); c.log.notes.push(note); c.notice(`You write it down so you never forget: “${note}”`, 7); c.audio.sfx('scribble'); }
    },
    laugh: { name: 'Unstoppable laughter', dur: 8, fx: { sat: .2 }, sfx: 'giggle', view: (e, v, k) => { v.up += Math.abs(Math.sin(e.t * 11)) * .035 * k; v.pitch += Math.sin(e.t * 11) * .018 * k; } },
    music: { name: 'Lost in the music', dur: 12, fx: { reverb: .5, speed: -.15 } },
    retch: {
      name: 'Being sick', dur: 7, fx: { blur: .5, tunnel: .4, anx: .25, sick: 1 }, strong: true, sfx: 'retch',
      end: (e, c) => c.pulse({ sick: .75 }, 22),       // it ebbs slowly
      view: (e, v, k) => { v.pitch -= (.85 + Math.sin(e.t * 7) * .12) * k; v.up -= .35 * k; },
      start: (e, c) => c.actions.sick()
    },
    loop: {
      name: 'Stuck in a time loop', dur: 14, fx: { trails: .35, reverb: .5 }, strong: true,
      start: (e, c) => { const S = c.S; e.snap = { pos: S.pos.slice(), yaw: S.yaw, pitch: S.pitch }; e.next = 4.2; },
      tick: (e, c) => {
        if (e.t < e.next || e.next > 10) return;
        e.next += 4.2;
        const S = c.S;
        S.pos = e.snap.pos.slice(); S.yaw = e.snap.yaw; S.pitch = e.snap.pitch; S.vel = [0, 0]; S.lookQueue.length = 0;
        c.audio.sfx('rewind');
        if (e.line) c.think(e.line, '#ffd9a8');
        c.pulse({ trails: 1 }, 1.4);
      }
    },
    skip: { name: 'Missing time', dur: 4, fx: {}, strong: true, start: (e, c) => { if (c.S.blackoutT <= 0) c.S.blackoutT = 2; } },
    knock: { name: 'A knock that may not be real', dur: 6, fx: { anx: .25 }, sfx: 'knock' },
    phone: { name: 'Phantom phone buzz', dur: 5, fx: {}, sfx: 'buzz' },
    siren: { name: 'Sounds that seem aimed at you', dur: 9, fx: { anx: .3, sharp: .3 }, sfx: 'siren' },
    voice: { name: 'Someone calling your name', dur: 6, fx: { anx: .15, reverb: .4 }, sfx: 'whisper' },
    presence: { name: 'A presence behind you', dur: 10, fx: { figure: .8, anx: .3 }, sfx: 'whisper', start: (e, c) => c.actions.haunt(false) },
    hatman: { name: 'A tall figure in a hat', dur: 11, fx: { figure: 1, anx: .45, sat: -.4 }, start: (e, c) => c.actions.haunt(true), end: (e, c) => { c.S.hat = 0; } },
    spiders: { name: 'Crawling things', dur: 14, fx: { bugs: 1, anx: .3 }, sfx: 'scratch' },
    redose: { name: 'Craving more', dur: 7, fx: { sharp: .2, anx: .2 }, start: (e, c) => { c.log.cravings++; } },
    object: {
      name: 'Becoming an object', dur: 12, strong: true, sfx: 'swell', fx: { reverb: .8, muffle: .3, fold: .15 },
      start: (e, c) => { e.target = pick(c.objects()); },
      // you are looking out from the thing, back at the room
      view: (e, v, k) => {
        if (!e.target) return;
        const p = e.target.p;
        v.set = [p[0] * .9, p[1] + .12, p[2] * .9];
        v.setYaw = Math.atan2(p[0], p[2]);
        v.mix = clamp(k * 1.6, 0, 1);
      }
    }
  };

  // "phases | moment | what goes through your head"
  const TABLE = {
    caffeine: ['peak|heartbeat|Was my heart always this loud?', 'peak|restless|I should alphabetise something.', 'up|rush|Oh, hello.', 'peak|forget|I opened the cupboard for... what?', 'down|yawn|There it goes.', 'peak|panic|Too much coffee. Too much.'],
    nicotine: ['up,peak|rush|Whoa. Sit down.', 'peak|cold|Clammy hands.', 'up|wobble|Legs went light.', 'down,after|redose|Just one more.', 'after|restless|Cannot settle.'],
    alcohol: ['up|glow|I love this room.', 'up,peak|phone|I should message my ex. Great idea.', 'peak|wobble|Who tilted the floor?', 'peak|retch|Oh no. Bin. Sink. Now.', 'peak|skip|Wasn’t I over there?', 'peak|fall|Meant to do that.', 'peak|forget|I have told this story already, haven’t I?', 'up,peak|laugh|That is the funniest thing ever said.', 'down,after|thirst|My tongue is carpet.', 'after|panic|What did I do last night?'],
    cannabis: ['up|thirst|Mouth. Desert.', 'peak|laugh|Why is a spoon so funny?', 'peak|loop|Wait, did I just get up? Did I just get up?', 'peak|hunger|Toast. Cereal. Toast ON cereal.', 'peak|heartbeat|Is that my heart or someone walking?', 'peak|forget|What were we talking about? Who is we?', 'peak|music|The bass has a texture.', 'peak|knock|Was that the door? Act normal.', 'peak|panic|I took too much and everyone can hear me thinking.', 'peak,down|sink|Gravity doubled. Lovely.', 'down|yawn|Bed.'],
    psilocybin: ['onset,up|yawn|Can’t stop yawning.', 'up|panic|Something is coming and I cannot get off.', 'up|cold|Shivery, then warm.', 'peak|breathing|The walls are breathing with me.', 'peak|melt|The paint is flowing very slowly.', 'peak|faces|There are faces in the wood. Kind ones.', 'peak|laugh|Socks. We wear SOCKS.', 'peak|loop|I understand now. I understand now. I understand—', 'peak|white|where do I stop and the room start', 'peak|glow|I forgive everyone.', 'peak|voice|The plant said something.', 'peak,down|insight|', 'up|retch|Mushroom stomach.', 'down,after|glow|Rinsed clean.'],
    lsd: ['up|tracers|My hand leaves a flipbook behind it.', 'up,peak|rush|Electricity up my spine.', 'peak|geometry|The pattern was always there.', 'peak|melt|The wall is running like warm wax.', 'peak|synesthesia|The bass line is orange.', 'peak|loop|I have had this exact thought. I am having it again.', 'peak|laugh|The lamp. It is just SO lamp.', 'peak|white|nobody is here to be having this', 'peak|grow|The ceiling is a mile down.', 'peak,down|insight|', 'peak,down|dejavu|This already happened.', 'down|geometry|Oh, another wave.', 'after|restless|Lights off. Brain on.'],
    mdma: ['up|panic|Nervous. Very nervous.', 'up,peak|glow|Oh. OH. Everything is fine forever.', 'peak|eyes|My eyes won’t hold still.', 'peak|jaw|Chewing on nothing.', 'peak|synesthesia|The music is stroking my arms.', 'peak|heat|It’s so warm. Water. Sip it.', 'peak,down|faces|There is a face in the coat on the door.', 'peak|rush|Another wave. Hold on.', 'peak|phone|I need to tell them all I love them.', 'down|yawn|Running out.', 'down|redose|Maybe top it up so it doesn’t end.', 'after|zaps|A little electric flick behind my eyes.', 'after|cold|Everything is grey.'],
    cocaine: ['up|rush|Ice and light.', 'peak|jaw|Teeth. Numb. Grinding.', 'peak|heartbeat|Fine. Fine. Heart is fine.', 'peak|phone|I should pitch this idea to someone right now.', 'peak|knock|Who’s there?', 'peak|siren|That’s for me.', 'peak,down|redose|More. Now it’ll be right.', 'peak|presence|Someone’s behind me.', 'down,after|redose|Check the box again. Check.', 'after|panic|Why do I feel like this?'],
    ketamine: ['up|fall|Legs. Gone.', 'up|wobble|Walking on a boat.', 'peak|float|I am up by the ceiling.', 'peak|slices|The room has been cut into cubes.', 'peak|shrink|The table is a skyscraper.', 'peak|void|there is a hole and I am the shape of it', 'peak|eyes|Two of everything, sliding.', 'peak|white|was I born yet', 'peak|voice|Someone is talking to me. Nobody is.', 'peak|stretch|My arm goes on for ages.', 'down|forget|What’s a chair for?'],
    opioid: ['up|glow|Every ache switched off.', 'up|retch|Warm, then violently sick.', 'peak|itch|Scratching my nose. Again. Again.', 'peak|nod|...just resting my eyes.', 'peak|sink|Pouring into the cushions.', 'peak|skip|The song changed. Twice?', 'down,after|redose|It’s leaving. Get it back.', 'after|cold|Goosebumps and sweat.', 'after|restless|My legs kick on their own.'],
    benzo: ['up|glow|Nothing to worry about. Nothing.', 'peak|skip|Hm?', 'peak|forget|Did I already take one? I don’t think so.', 'peak|fall|The floor came up.', 'peak|redose|I don’t feel it. Another would be fine.', 'peak|nod|So reasonable to lie here.', 'after|panic|The worry is back with friends.'],
    nitrous: ['up,peak|loop|wah — wah — wah — wah —', 'peak|white|I AM THE', 'peak|void|rings inside rings', 'peak|dejavu|This has happened a thousand times.', 'peak|insight|', 'peak|stretch|Pulled very long.', 'down|laugh|What was it? It was SO obvious.', 'peak|glitch|st-st-stuttering'],
    salvia: ['up|fall|Yanked sideways.', 'up|laugh|Ha. Haha. Why am I laughing?', 'peak|object|I have been this for years.', 'peak|flat|Everything is a drawing on one sheet.', 'peak|stretch|Split down the middle.', 'peak|loop|Here comes the same row of me again.', 'peak|shrink|The room is a toybox.', 'peak|panic|I broke it. I broke reality.', 'down|forget|Is this a house? Do I live in it?', 'after|cold|Soaked in sweat.'],
    dxm: ['up|retch|Syrup coming back up.', 'up,peak|itch|ITCHY.', 'peak|glitch|Frame. By. Frame.', 'peak|wobble|Left leg. Right leg. Beep boop.', 'peak|void|Falling through the middle of the floor.', 'peak|stretch|Room pulled like gum.', 'peak|synesthesia|The music is the only solid thing.', 'peak|float|Steering my body from behind it.', 'peak|nod|Awake and asleep at once.', 'down|forget|What day have I been in?'],
    datura: ['up|thirst|Cannot swallow.', 'up,peak|zaps|A jolt, like a hiccup made of electricity.', 'up|heat|Burning from inside.', 'peak|voice|"Dinner’s ready." Coming!', 'peak|knock|Come in. Come in, it’s open.', 'peak|phone|I’ve been on this call for an hour. With who?', 'peak|spiders|Just brushing them off.', 'peak|presence|He’s waiting for me to finish.', 'peak|skip|Why am I standing here?', 'peak|forget|I was searching for the... the.', 'peak|loop|Put the cup down. Put the cup down.', 'peak|panic|My heart is going to burst.', 'down,after|forget|None of yesterday exists.'],
    dph: ['up,peak|restless|My legs will NOT lie still.', 'up,peak|zaps|A shock runs up my leg.', 'peak|hatman|Don’t look at him.', 'peak|spiders|Webs in the corner. Moving ones.', 'peak|voice|Mum? You’re at work.', 'peak|phone|It buzzed. It didn’t buzz.', 'peak|nod|Heavy. Horribly heavy.', 'peak|heartbeat|Pounding and pounding.', 'peak|knock|Three knocks.', 'down,after|yawn|Exhausted and wired.'],
    dmt: ['onset,up|waiting|A crackling, then a whine, then a curtain of shapes.', 'up|panic|I am not ready.', 'up,peak|breakthrough|Pushed straight through the wall of it.', 'peak|jester|They’re performing. For me.', 'peak|geometry|Every shape contains all the others.', 'peak|synesthesia|Their voices are colours.', 'peak|white|completely gone, completely here', 'down|insight|', 'after|glow|The kettle is the most beautiful thing.'],
    mescaline: ['onset,up|retch|The nausea has to come first.', 'up|cold|Chills.', 'peak|breathing|Everything swells, gently.', 'peak|geometry|Jewelled latticework.', 'peak|tracers|Colours leave streaks.', 'peak|glow|Deep gratitude for floorboards.', 'peak|laugh|The cushion has a personality.', 'peak,down|insight|', 'down|yawn|A long, good tired.'],
    twocb: ['up|rush|Buzzing all over.', 'up,peak|laugh|Giggling at the ceiling.', 'peak|geometry|Candy-coloured gears.', 'peak|tracers|Streaks everywhere.', 'peak|breathing|Wobbly like jelly.', 'peak|heat|Warm and weird in the stomach.', 'peak|panic|Body feels wrong all of a sudden.'],
    amphetamine: ['up|rush|Locked in.', 'peak|jaw|Biting the inside of my cheek.', 'peak|restless|Cannot sit. Will not sit.', 'peak|forget|Started nine things.', 'peak|heartbeat|Thumping.', 'peak,down|redose|One more and I’ll finish it all.', 'down,after|spiders|Something under my skin.', 'down,after|presence|A shape at the edge of my eye.', 'after|panic|Awake too long.'],
    ghb: ['up|glow|Warm, loose, lovely.', 'up,peak|laugh|Everything is hilarious.', 'peak|wobble|Room swimming.', 'peak|nod|Head... won’t stay up.', 'peak|retch|Sudden, violent sick.', 'peak|skip|...where?', 'peak|fall|Floor.', 'after|restless|Snapped wide awake.'],
    kratom: ['up|retch|Stomach objects.', 'peak|glow|Comfortably warm.', 'peak|itch|Little itches.', 'peak|wobble|The wobbles.', 'peak|nod|Pleasantly heavy.', 'down|yawn|Done for the night.']
  };

  window.createEvents = ctx => {
    const { S } = ctx;
    let active = [], next = 9, recent = [], pulses = [];
    const log = { seen: [], notes: [], cravings: 0 };
    const context = {
      ...ctx, log,
      pulse: (fx, dur) => pulses.push({ fx, dur, t: 0 })
    };

    function reset() {
      active.forEach(e => e.def.end && e.def.end(e, context));
      active = []; pulses = []; recent = []; next = 9; S.hat = 0;
      log.seen.length = 0; log.notes.length = 0; log.cravings = 0;
    }

    function trigger(id, line, power = 1) {
      const def = MOMENTS[id];
      if (!def) return false;
      const e = { id, def, line: line || '', t: 0, dur: def.dur, power };
      active.push(e);
      if (def.sfx) ctx.audio.sfx(def.sfx);
      if (def.start) def.start(e, context);
      if (e.line) ctx.think(e.line, '#ffd9a8');
      if (!log.seen.includes(def.name)) log.seen.push(def.name);
      return true;
    }

    // everything that could happen right now, given what is in your system
    function candidates() {
      const out = [];
      for (const d of ctx.doses()) {
        const phase = ctx.phase(d), strength = clamp(d.mult, .35, 1.4);
        for (const row of TABLE[d.sub.id] || []) {
          const [phases, id, line] = row.split('|');
          if (!phases.split(',').includes(phase)) continue;
          const def = MOMENTS[id];
          // light amounts do not produce the heaviest moments
          if (def.strong && d.st.id === 'light') continue;
          const bad = ['panic', 'retch', 'skip', 'fall', 'hatman', 'presence'].includes(id);
          out.push({ id, line, power: strength, weight: bad ? (d.st.id === 'over' ? 1.6 : d.st.id === 'light' ? .15 : .55) : 1 });
        }
      }
      for (const c of ctx.combos()) {
        for (const row of c.events || []) {
          const [id, line] = row.split('|');
          out.push({ id, line, power: 1, weight: 2.2 });
        }
      }
      return out;
    }

    function update(dt, speed, scripted) {
      const live = ctx.doses().length && S.collapse < 0 && S.blackoutT <= 0 && !ctx.actions.intake && S.mode === 'play' && !S.loc.realm;
      for (const e of active) { e.t += dt; if (e.def.tick) e.def.tick(e, context); }
      active.filter(e => e.t >= e.dur).forEach(e => e.def.end && e.def.end(e, context));
      active = active.filter(e => e.t < e.dur);
      pulses.forEach(p => { p.t += dt; });
      pulses = pulses.filter(p => p.t < p.dur);
      // while a report is being followed, nothing happens that it does not tell of
      if (!live || scripted) return;
      next -= dt * (speed > 1 ? 1.8 : 1);
      if (next > 0 || active.length > 1) return;
      const all = candidates().filter(c => !recent.includes(c.id));
      if (!all.length) { next = 4; return; }
      let r = Math.random() * all.reduce((s, c) => s + c.weight, 0), chosen = all[0];
      for (const c of all) { r -= c.weight; if (r <= 0) { chosen = c; break; } }
      if (S.seated && chosen.id === 'fall') chosen = { ...chosen, id: 'sink' };
      trigger(chosen.id, chosen.line, chosen.power);
      recent.push(chosen.id);
      if (recent.length > 4) recent.shift();
      next = 9 + Math.random() * 11;
    }

    const envelope = e => Math.min(1, e.t / 1.5, (e.dur - e.t) / 2.2);

    // extra effect strength on top of the slow drug curve
    function addTo(fx) {
      const out = { ...fx };
      for (const e of active) {
        const k = clamp(envelope(e), 0, 1) * clamp(e.power, .5, 1.15);
        for (const c in e.def.fx) out[c] = (out[c] || 0) + e.def.fx[c] * k;
      }
      for (const p of pulses) for (const c in p.fx) out[c] = (out[c] || 0) + p.fx[c] * (1 - p.t / p.dur);
      return out;
    }

    // changes to where the eyes are and where they point
    function view(comfort) {
      const v = { up: 0, yaw: 0, pitch: 0, roll: 0, set: null, setYaw: 0, mix: 0 };
      for (const e of active) if (e.def.view) e.def.view(e, v, clamp(envelope(e), 0, 1) * (comfort ? .4 : 1));
      return v;
    }

    return { update, addTo, view, trigger, reset, log, get active() { return active.map(e => e.id); } };
  };
  window.MOMENTS = MOMENTS;
  window.MOMENT_TABLE = TABLE;
})();
