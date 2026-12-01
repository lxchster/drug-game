// Four small tests. Do them sober first, then again while altered, and compare.
// Each receives (body, api) and returns a cleanup function.
window.MINIGAMES = {
  reaction: {
    title: 'Reaction test', label: 'Reaction (TV)', unit: 'ms', better: 'lower',
    run(body, api) {
      body.innerHTML = `<p>Click the panel or press Space the moment it turns green. Three rounds.</p>
        <div class="pad" id="pad" tabindex="0">Click to begin</div>`;
      const pad = body.querySelector('#pad');
      let state = 'idle', timer = 0, t0 = 0, times = [];
      const arm = () => {
        state = 'wait'; pad.className = 'pad wait'; pad.textContent = 'Wait...';
        timer = setTimeout(() => {
          // altered perception: the signal itself arrives late
          timer = setTimeout(() => { state = 'go'; pad.className = 'pad go'; pad.textContent = 'NOW'; }, api.fx().lag * 350 * Math.random());
          t0 = performance.now();
        }, 1200 + Math.random() * 2500);
      };
      const hit = () => {
        if (state === 'idle') { times = []; arm(); return; }
        if (state === 'wait') { clearTimeout(timer); pad.textContent = 'Too early! Click to retry'; pad.className = 'pad'; state = 'retry'; return; }
        if (state === 'retry') { arm(); return; }
        if (state === 'go') {
          state = 'hold';
          const pressed = performance.now();
          // and the body answers late
          timer = setTimeout(() => {
            const ms = Math.round(pressed - t0 + api.fx().lag * 450 * (0.7 + Math.random() * 0.6) - Math.max(0, api.fx().sharp) * 15);
            times.push(ms);
            pad.className = 'pad';
            pad.textContent = ms + ' ms' + (times.length < 3 ? ' (click to continue)' : '');
            if (times.length < 3) state = 'retry';
            else {
              const avg = Math.round(times.reduce((a, b) => a + b, 0) / 3);
              pad.textContent = `Average ${avg} ms (click to go again)`;
              state = 'idle';
              api.result(avg);
            }
          }, api.fx().lag * 400);
        }
      };
      const key = e => { if (e.code === 'Space' && !e.repeat) { e.preventDefault(); hit(); } };
      pad.addEventListener('pointerdown', hit);
      window.addEventListener('keydown', key);
      return () => { clearTimeout(timer); window.removeEventListener('keydown', key); };
    }
  },

  time: {
    title: 'Sense of time', label: 'Time sense (clock)', unit: 's off', better: 'lower',
    run(body, api) {
      body.innerHTML = `<p>The dot pulses once a second, by your brain's clock. Press start, count <b>10 pulses</b>, then press stop.</p>
        <div class="pad" id="pad"><div class="dot" id="dot"></div></div>
        <button class="primary" id="go">Start</button><p id="out"></p>`;
      const dot = body.querySelector('#dot'), go = body.querySelector('#go'), out = body.querySelector('#out');
      let running = false, t0 = 0, phase = 0, last = performance.now(), raf = 0;
      const tick = now => {
        const dt = Math.min(0.1, (now - last) / 1000); last = now;
        // when time drags, the inner clock races: pulses arrive faster than real seconds
        const t = api.fx().time;
        const rate = Math.max(0.45, 1 + t * 0.75) * (1 + Math.sin(now / 900) * Math.abs(t) * 0.35);
        phase += dt * rate;
        const k = Math.exp(-(phase % 1) * 5);
        dot.style.transform = `scale(${0.55 + k * 0.8})`;
        dot.style.opacity = 0.35 + k * 0.65;
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      go.onclick = () => {
        if (!running) { running = true; t0 = performance.now(); phase = 0; go.textContent = 'Stop'; out.textContent = 'Counting...'; }
        else {
          running = false; go.textContent = 'Start';
          const real = (performance.now() - t0) / 1000;
          out.textContent = `Real time that passed: ${real.toFixed(1)} s. You counted it as 10.`;
          api.result(+Math.abs(real - 10).toFixed(1));
        }
      };
      return () => cancelAnimationFrame(raf);
    }
  },

  typing: {
    title: 'Reply to your friend', label: 'Texting (phone)', unit: 'score', better: 'higher',
    run(body, api) {
      const lines = [
        'yeah all good, just having a quiet night in',
        'can you pick me up around nine tomorrow',
        'i left your jacket by the front door',
        'sorry for the late reply, talk in the morning'
      ];
      const target = lines[Math.floor(Math.random() * lines.length)];
      body.innerHTML = `<div class="phone"><div class="bubble">hey, you ok? text me back x</div>
        <div id="type-target"></div>
        <input id="type-input" autocomplete="off" spellcheck="false" placeholder="Type the message above"></div>
        <button class="primary" id="send">Send</button><p id="out"></p>`;
      const tg = body.querySelector('#type-target'), inp = body.querySelector('#type-input');
      const send = body.querySelector('#send'), out = body.querySelector('#out');
      tg.textContent = target;
      const near = { a: 'sqz', b: 'vn', c: 'xv', d: 'sf', e: 'wr', f: 'dg', g: 'fh', h: 'gj', i: 'uo', j: 'hk', k: 'jl', l: 'ko', m: 'n', n: 'bm', o: 'ip', p: 'ol', q: 'wa', r: 'et', s: 'ad', t: 'ry', u: 'yi', v: 'cb', w: 'qe', x: 'zc', y: 'tu', z: 'xa' };
      let t0 = 0, sent = false;
      const timers = new Set();
      const insert = ch => { if (!sent) inp.value += ch; };
      inp.addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); send.click(); return; }
        if (e.key.length !== 1 || e.ctrlKey || e.metaKey) return;
        e.preventDefault();
        if (!t0) t0 = performance.now();
        const f = api.fx();
        let ch = e.key;
        if (Math.random() < f.confuse * 0.1) return;                                   // dropped
        if (Math.random() < f.jitter * 0.07 + f.double * 0.07 + f.sway * 0.03 && near[ch]) {
          ch = near[ch][Math.floor(Math.random() * near[ch].length)];                  // fat finger
        }
        if (Math.random() < f.jitter * 0.07 + f.confuse * 0.03) ch += ch;              // doubled
        const id = setTimeout(() => { timers.delete(id); insert(ch); }, f.lag * 420);
        timers.add(id);
      });
      const warble = setInterval(() => {
        const f = api.fx();
        const k = Math.min(1, f.warp + f.confuse * 0.7 + f.pattern * 0.5);
        tg.innerHTML = '';
        const t = performance.now() / 500;
        [...target].forEach((c, i) => {
          const s = document.createElement('span');
          s.textContent = Math.random() < f.confuse * 0.025 ? target[Math.floor(Math.random() * target.length)] : c;
          if (c !== ' ') { s.style.display = 'inline-block'; s.style.transform = `translateY(${Math.sin(t + i * 0.7) * k * 6}px) rotate(${Math.sin(t * 0.8 + i) * k * 14}deg)`; }
          tg.appendChild(s);
        });
      }, 120);
      send.onclick = () => {
        if (sent || !inp.value.trim()) return;
        sent = true;
        const a = inp.value.trim().toLowerCase();
        // edit distance
        let prev = Array.from({ length: target.length + 1 }, (_, i) => i);
        for (let i = 1; i <= a.length; i++) {
          const cur = [i];
          for (let j = 1; j <= target.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === target[j - 1] ? 0 : 1));
          prev = cur;
        }
        const acc = Math.max(0, 1 - prev[target.length] / target.length);
        const secs = (performance.now() - t0) / 1000;
        const wpm = (a.length / 5) / Math.max(secs / 60, 0.03);
        const score = Math.round(acc * acc * Math.min(wpm, 80));
        out.textContent = `Sent: "${a}". Accuracy ${Math.round(acc * 100)}%, ${Math.round(wpm)} wpm, score ${score}.`;
        api.result(score);
      };
      setTimeout(() => inp.focus(), 50);
      return () => { clearInterval(warble); timers.forEach(clearTimeout); };
    }
  },

  balance: {
    title: 'Walk the line', label: 'Balance (floor line)', unit: '% steady', better: 'higher',
    run(body, api) {
      body.innerHTML = `<p>Hold <kbd>A</kbd> / <kbd>D</kbd> (or arrow keys) to stay inside the green zone for 12 seconds.</p>
        <div class="track"><div class="safe"></div><div class="you" id="you"></div></div>
        <button class="primary" id="go">Start walking</button><p id="out"></p>`;
      const you = body.querySelector('#you'), go = body.querySelector('#go'), out = body.querySelector('#out');
      let run = false, x = 0, v = 0, t = 0, inside = 0, last = performance.now(), raf = 0;
      const keys = {}, queue = [];
      const down = e => { keys[e.code] = true; };
      const up = e => { keys[e.code] = false; };
      window.addEventListener('keydown', down);
      window.addEventListener('keyup', up);
      const tick = now => {
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (run) {
          const f = api.fx();
          t += dt;
          const input = ((keys.KeyD || keys.ArrowRight) ? 1 : 0) - ((keys.KeyA || keys.ArrowLeft) ? 1 : 0);
          queue.push([now, input]);
          let applied = 0;
          while (queue.length > 1 && queue[1][0] <= now - f.lag * 600) queue.shift();
          if (queue[0][0] <= now - f.lag * 600) applied = queue[0][1];
          const wob = 0.35 + f.sway * 2.2 + f.spin * 1.2 + f.jitter * 0.7;
          v += (Math.sin(t * 1.7) * 0.6 + Math.sin(t * 3.9 + 1) * 0.4) * wob * dt;
          v += x * 0.9 * dt + applied * 2.6 * dt;
          v *= Math.pow(0.3, dt);
          x += v * dt;
          if (Math.abs(x) > 1) { x = Math.sign(x); v = 0; }
          if (Math.abs(x) < 0.4) inside += dt;
          you.style.left = (50 + x * 48) + '%';
          out.textContent = `${Math.max(0, 12 - t).toFixed(1)} s`;
          if (t >= 12) {
            run = false;
            const pct = Math.round(inside / t * 100);
            out.textContent = `You stayed steady ${pct}% of the time.`;
            api.result(pct);
          }
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      go.onclick = () => { run = true; x = v = t = inside = 0; queue.length = 0; go.blur(); };
      return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
    }
  }
};
