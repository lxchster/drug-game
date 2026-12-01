// Radio and lamp panels, plus the rotary knob used for settings.
(() => {
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // Drag up/down, scroll, or use arrow keys.
  window.makeKnob = (el, { min, max, value, step = 0.05, format, onChange }) => {
    let v = value;
    const dial = el.querySelector('.dial'), out = el.querySelector('output');
    const set = next => {
      v = clamp(Math.round(next / step) * step, min, max);
      const k = (v - min) / (max - min);
      dial.style.transform = `rotate(${-135 + k * 270}deg)`;
      dial.parentElement.style.setProperty('--fill', `${k * 270}deg`);
      out.textContent = format(v);
      el.setAttribute('aria-valuenow', v.toFixed(2));
      el.setAttribute('aria-valuetext', format(v));
      onChange(v);
    };
    el.setAttribute('role', 'slider');
    el.setAttribute('aria-valuemin', min);
    el.setAttribute('aria-valuemax', max);
    el.tabIndex = 0;
    let startY = 0, startV = 0, dragging = false;
    el.addEventListener('pointerdown', e => {
      dragging = true; startY = e.clientY; startV = v;
      el.setPointerCapture(e.pointerId); e.preventDefault(); el.focus();
    });
    el.addEventListener('pointermove', e => { if (dragging) set(startV + (startY - e.clientY) / 160 * (max - min)); });
    el.addEventListener('pointerup', () => { dragging = false; });
    el.addEventListener('wheel', e => { e.preventDefault(); set(v - Math.sign(e.deltaY) * step * 2); }, { passive: false });
    el.addEventListener('keydown', e => {
      const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
      if (d) { e.preventDefault(); set(v + d * step); }
    });
    set(v);
    return { set };
  };

  const SPOTIFY = /^(?:https?:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(?:embed\/)?|spotify:)(track|album|playlist|artist|episode|show)[\/:]([A-Za-z0-9]{8,40})(?:[?\/#].*)?$/i;
  window.parseSpotify = text => {
    const m = String(text).trim().match(SPOTIFY);
    return m ? { type: m[1].toLowerCase(), id: m[2] } : null;
  };

  window.RadioPanel = (audio, say) => {
    const message = text => { $('radio-msg').textContent = text || ''; };

    function spotifyStatus() {
      if (!window.desktop) return 'Spotify only works in the desktop app.';
      switch (audio.tapState) {
        case 'starting': return 'Connecting…';
        case 'waiting': return 'Waiting for the Spotify app. Open it and press play.';
        case 'ready': return audio.hearing ? 'Hearing Spotify. It is playing from the radio in the room.' : 'Connected. Press play in the Spotify app.';
        case 'error': return 'Could not listen to Spotify. Retrying may help: choose another source, then Spotify again.';
        case 'unavailable': return 'The audio helper is missing. Rebuild the game with node build.js.';
        default: return '';
      }
    }

    function render() {
      const src = audio.source;
      $('radio-power').textContent = audio.musicOn ? 'Turn radio off' : 'Turn radio on';
      document.querySelectorAll('#radio-sources button').forEach(b => {
        b.classList.toggle('sel', b.dataset.src === src);
        b.disabled = b.dataset.src === 'file' && !audio.tracks.length;
      });
      const now = !audio.musicOn ? 'Off'
        : src === 'synth' ? 'Built-in station'
        : src === 'spotify' ? 'Spotify'
        : audio.tracks.length ? `${audio.tracks[audio.index].name} (${audio.index + 1} of ${audio.tracks.length})` : 'No files yet';
      $('radio-now').textContent = now;
      $('radio-skip').classList.toggle('hidden', src !== 'file' || audio.tracks.length < 2);
      $('spotify-state').textContent = src === 'spotify' ? spotifyStatus() : '';
    }

    function setSource(src) {
      const was = audio.source;
      audio.setSource(src);
      if (was === 'spotify' && src !== 'spotify') message('Spotify is back to its normal volume. Pause it if you do not want to hear it.');
      else message('');
      render();
    }

    audio.onTrack = text => { if (text) message(text); render(); };
    setInterval(() => { if (audio.source === 'spotify') render(); }, 600);

    $('radio-power').onclick = () => { audio.setPower(!audio.musicOn); render(); };
    document.querySelectorAll('#radio-sources button').forEach(b => { b.onclick = () => setSource(b.dataset.src); });
    $('radio-prev').onclick = () => audio.skip(-1);
    $('radio-next').onclick = () => audio.skip(1);
    $('radio-choose').onclick = () => $('radio-file').click();
    $('radio-file').onchange = e => {
      if (audio.source === 'spotify') audio.setSource('synth');
      const n = audio.addFiles(e.target.files);
      message(n ? `Added ${n} file${n > 1 ? 's' : ''}. It now plays from the radio in the room.` : 'No playable audio in that selection.');
      e.target.value = '';
      render();
    };
    $('radio-link-form').onsubmit = e => {
      e.preventDefault();
      const parsed = parseSpotify($('radio-link').value);
      if (!parsed) { message('Paste a Spotify song, album or playlist link, like https://open.spotify.com/track/…'); return; }
      audio.musicOn = true;
      setSource('spotify');
      if (window.desktop) {
        window.desktop.openSpotify(parsed.type, parsed.id);
        message(`Opened the ${parsed.type} in Spotify. Press play there if it does not start, then come back.`);
      }
    };
    $('spotify-listen').onclick = () => { audio.musicOn = true; setSource('spotify'); };
    $('radio-volume').oninput = e => { audio.radioVolume = e.target.value / 100; };

    // dropping files anywhere also loads them into the radio
    window.addEventListener('dragover', e => e.preventDefault());
    window.addEventListener('drop', e => {
      e.preventDefault();
      if (!e.dataTransfer.files.length) return;
      if (audio.source === 'spotify') audio.setSource('synth');
      const n = audio.addFiles(e.dataTransfer.files);
      if (n) { say(`Added ${n} file${n > 1 ? 's' : ''} to the radio.`); render(); }
    });

    render();
    return { render };
  };

  // Lamp: colour temperature runs from cool daylight to deep candle orange.
  window.lampColour = warmth => {
    const stops = [[0.62, 0.76, 1.0], [0.95, 0.94, 0.9], [1.0, 0.66, 0.36], [1.0, 0.42, 0.1]];
    const x = clamp(warmth, 0, 1) * (stops.length - 1);
    const i = Math.min(stops.length - 2, Math.floor(x)), f = x - i;
    return stops[i].map((c, k) => c + (stops[i + 1][k] - c) * f);
  };

  window.LampPanel = (S, audio) => {
    const render = () => {
      $('lamp-power').textContent = S.lamp ? 'Switch off' : 'Switch on';
      $('lamp-bright').value = Math.round(S.lampBright * 100);
      $('lamp-warm').value = Math.round(S.lampWarm * 100);
      $('lamp-bright-v').textContent = Math.round(S.lampBright * 100) + '%';
      $('lamp-warm-v').textContent = Math.round(6500 - S.lampWarm * 4600) + ' K';
      $('lamp-swatch').style.background = `rgb(${lampColour(S.lampWarm).map(c => Math.round(c * 255 * (S.lamp ? 0.25 + Math.min(1, S.lampBright) * 0.75 : 0.12))).join(',')})`;
    };
    $('lamp-power').onclick = () => { S.lamp = !S.lamp; audio.sfx('switch'); render(); };
    $('lamp-bright').oninput = e => { S.lampBright = e.target.value / 100; S.lamp = true; render(); };
    $('lamp-warm').oninput = e => { S.lampWarm = e.target.value / 100; render(); };
    return { render };
  };
})();
