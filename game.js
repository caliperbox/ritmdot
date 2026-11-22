(() => {
const $ = s => document.querySelector(s), S = RITM.songs, vid = $('#vid'), B = document.body;
const C = ['#ff4a1c', '#ffc83d', '#4fe3b0', '#6aa8ff'], PW = 50, OKW = 115, APP = 1250;
const cfg = Object.assign({ keys: ['a', 's', 'k', 'l'], vol: .8, dim: .35, off: 0, speed: 1.15 }, JSON.parse(localStorage.ritmCfg || '{}'));
const best = JSON.parse(localStorage.ritmBest || '{}');
const save = () => { localStorage.ritmCfg = JSON.stringify(cfg); localStorage.ritmBest = JSON.stringify(best) };
const ease = p => 1 - Math.pow(1 - p, 3), pad = n => String(n).padStart(2, '0');
let mode = 'home', sel = null, si = 0, view = S, G = null, an, ctxA, sfxCtx, rebind = -1, ang = 0, P = [], shake = 0, pulseV = 0, dt = 16, recording = null, lastUiSfxAt = 0;
const videoUrls = new Map();
let W = innerWidth, H = innerHeight, L = {}, fake = location.protocol === 'file:', bins = new Uint8Array(64), pt;
const applyCfg = () => B.style.setProperty('--dim', cfg.dim);
const videoSource = s => videoUrls.get(s.id) || `vids/${s.video}`;

/* ---------- UI sounds (never played during gameplay or recording) ---------- */
function uiSound(type) {
  if (mode === 'wait' || mode === 'record' || (mode === 'game' && G && (G.state === 'count' || G.state === 'play'))) return;
  if ((type === 'hover' || type === 'select') && performance.now() - lastUiSfxAt < 55) return;
  if (!sfxCtx) return;
  lastUiSfxAt = performance.now();
  const tones = {
    hover: { notes: [880], level: .12 },
    select: { notes: [620], level: .2 },
    click: { notes: [470], level: .24 },
    confirm: { notes: [540, 810], level: .32 },
    back: { notes: [660, 420], level: .28 }
  }[type] || { notes: [470], level: .24 };
  const play = () => {
    const now = sfxCtx.currentTime;
    tones.notes.forEach((frequency, i) => {
      const start = now + i * .045, oscillator = sfxCtx.createOscillator(), gain = sfxCtx.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(.0001, start);
      gain.gain.exponentialRampToValueAtTime(tones.level, start + .006);
      gain.gain.exponentialRampToValueAtTime(.0001, start + .055);
      oscillator.connect(gain); gain.connect(sfxCtx.destination);
      oscillator.start(start); oscillator.stop(start + .06);
    });
  };
  if (sfxCtx.state === 'suspended') {
    sfxCtx.resume().then(play).catch(error => console.error('Could not resume UI sound audio:', error));
  } else play();
}

/* ---------- audio / spectrum (real analyser on a server, synthetic on file://) ---------- */
function initAudio() {
  if (!an && !fake) try {
    ctxA = new AudioContext(); const s = ctxA.createMediaElementSource(vid);
    an = ctxA.createAnalyser(); an.fftSize = 128; an.smoothingTimeConstant = .78; s.connect(an); an.connect(ctxA.destination);
  } catch (e) { fake = true }
  if (!sfxCtx && window.AudioContext) try { sfxCtx = new AudioContext() } catch (e) { console.error('Could not initialize UI sounds:', e) }
  if (sfxCtx && sfxCtx.state === 'suspended') sfxCtx.resume().catch(error => console.error('Could not resume UI sound audio:', error));
  if (ctxA) ctxA.resume(); if (mode === 'home') preview();
}
addEventListener('pointerdown', initAudio, { once: true, capture: true }); addEventListener('keydown', initAudio, { once: true, capture: true });
document.addEventListener('pointerover', e => {
  const item = e.target.closest('button, input, textarea, select, #list li[data-i]');
  if (item && !item.contains(e.relatedTarget)) uiSound('hover');
});
document.addEventListener('focusin', e => {
  if (e.target.matches('input, textarea, select')) uiSound('select');
});
document.addEventListener('change', e => {
  if (e.target.matches('input, textarea, select')) uiSound('select');
});
document.addEventListener('click', e => {
  const item = e.target.closest('button, #list li[data-i]');
  if (!item) return;
  if (item.id === 'quit' || item.id === 'closeSet' || item.id === 'cancelRecord' || item.id === 'closeRecorder' || item.id === 'bk') uiSound('back');
  else if (item.id === 'play' || item.id === 'startRecord' || item.id === 'playRecorded' || item.id === 'resume' || item.id === 'rt' || item.id === 'createSong') uiSound('confirm');
  else uiSound(item.matches('#list li[data-i]') && +item.dataset.i !== si ? 'select' : 'click');
}, true);
function spec(t) {
  if (an && !vid.paused) return an.getByteFrequencyData(bins);
  const b = Math.pow(1 - (((t / 1000) * ((sel && sel.bpm) || 100) / 60) % 1), 3);
  for (let i = 0; i < 64; i++) bins[i] = Math.max(0, 30 + (b * 140 + Math.sin(i * .7 + t / 300) * 36 + Math.sin(i * 1.9 - t / 170) * 20) * (1 - i / 90));
}

/* ---------- screens ---------- */
const show = (...ids) => document.querySelectorAll('.screen').forEach(e => e.classList.toggle('on', ids.includes(e.id)));
function wipe(fn) { const w = $('#wipe'); w.className = 'in'; setTimeout(() => { fn(); w.className = 'out' }, 520); setTimeout(() => w.className = '', 1100) }

/* ---------- home ---------- */
function renderList() {
  const q = $('#q').value.trim().toLowerCase();
  view = S.filter(s => (s.title + ' ' + s.artist).toLowerCase().includes(q));
  $('#list').innerHTML = view.length ? view.map((s, i) => `<li data-i="${i}" tabindex="0"><b>${pad(i + 1)}</b><div><strong>${s.title}</strong><small>${s.artist} Â· ${s.bpm} BPM</small></div><span class="pips">${[0, 1, 2, 3, 4].map(k => `<i class="${k < s.difficulty ? 'on' : ''}"></i>`).join('')}</span></li>`).join('') : '<li class="none">nothing in the crate.</li>';
  if (view.length) pick(0); else { sel = null; $('#info').innerHTML = '' }
}
function pick(i) {
  if (!view.length) return; si = (i + view.length) % view.length; sel = view[si];
  [...$('#list').children].forEach((e, j) => e.classList.toggle('sel', j === si));
  $('#list').children[si].scrollIntoView({ block: 'center', behavior: 'smooth' });
  const b = best[sel.id];
  $('#info').innerHTML = `<h3>${sel.title}</h3><p>${sel.artist} â€” ${sel.bpm} bpm</p><div><button class="go" id="play">play <span>â–¸</span></button>${b ? `<span class="best">best ${b.score.toLocaleString()} Â· ${b.rank}</span>` : ''}</div>`;
  $('#play').onclick = play; clearTimeout(pt); pt = setTimeout(preview, 260);
}
function preview() {
  if (mode !== 'home' || !sel) return;
  const src = videoSource(sel);
  if (vid.getAttribute('src') !== src) vid.src = src;
  vid.loop = true; vid.muted = false; vid.volume = cfg.vol * .55;
  vid.onerror = () => {
    if (mode === 'home') {
      const hint = location.protocol === 'file:' ? 'Run the app on a local server; file:// may block video.' : 'Check vids/ and use a browser-supported format.';
      $('#info').insertAdjacentHTML('beforeend', `<p class="recordError">Video could not load. ${hint}</p>`);
      console.error(`Could not load preview video: ${vid.currentSrc}`);
    }
  };
  vid.onloadedmetadata = () => { vid.currentTime = sel.preview < vid.duration - 8 ? sel.preview : 0 };
  vid.play().catch(() => {});
}
$('#q').oninput = renderList;
$('#list').onclick = e => { const li = e.target.closest('li[data-i]'); if (!li) return; +li.dataset.i === si ? play() : pick(+li.dataset.i) };
function play() { if (!sel || mode !== 'home') return;
  // Start media in the user's tap gesture so mobile browsers allow audible playback after the count-in.
  const src = videoSource(sel); if (vid.getAttribute('src') !== src) vid.src = src;
  vid.muted = false; vid.volume = cfg.vol; vid.play().catch(error => console.error('Could not unlock song audio from play gesture:', error));
  mode = 'wait'; wipe(() => { mode = 'game'; B.className = 'game'; show('game'); setup(sel) })
}
function home() { G = null; mode = 'home'; B.className = 'home'; show('home'); preview() }

/* ---------- chart recorder ---------- */
function openRecorder() {
  mode = 'recordSetup'; recording = null;
  vid.pause();
  $('#songVideo').value = ''; $('#recordError').textContent = ''; $('#copyStatus').textContent = '';
  $('#recordSetup').hidden = false; $('#recordStage').hidden = true; $('#recordExport').hidden = true;
  show('recorder');
}
$('#createSong').onclick = openRecorder;
$('#startRecord').onclick = () => {
  const file = $('#songVideo').files[0], bpm = Number($('#songBpm').value);
  const title = $('#songTitle').value.trim(), artist = $('#songArtist').value.trim();
  if (!file || !title || !artist || !Number.isFinite(bpm) || bpm < 1 || bpm > 400) {
    $('#recordError').textContent = 'Enter a title, artist, BPM from 1 to 400, and choose a video.';
    return;
  }
  const url = URL.createObjectURL(file);
  const r = recording = { file, url, bpm, title, artist, chart: [], active: false, started: false };
  vid.pause(); vid.src = url; vid.loop = false; vid.volume = cfg.vol;
  vid.onerror = () => {
    if (recording === r) $('#recordStatus').textContent = 'Video could not load. Check its format and browser support.';
    console.error(`Could not load recording video: ${vid.currentSrc}`);
  };
  $('#recordSetup').hidden = true; $('#recordStage').hidden = false; $('#recordExport').hidden = true;
  $('#recordLanes').innerHTML = cfg.keys.map((key, lane) => `<button class="recordLane" data-lane="${lane}" style="--c:${C[lane]}">${key.toUpperCase()}</button>`).join('');
  $('#recordCount').textContent = '0 notes recorded'; $('#recordStatus').textContent = 'Starting videoâ€¦';
  mode = 'record'; B.className = 'game'; show('recorder');
  vid.onended = finishRecording;
  const startPlayback = () => {
    if (recording !== r || r.started) return;
    r.started = true; vid.currentTime = 0;
    vid.play().then(() => {
      if (recording === r) {
        r.active = true;
        $('#recordStatus').textContent = 'Recording â€” play the lane keys in time.';
      }
    }).catch(error => {
      $('#recordStatus').textContent = 'Video could not play. Check the video file and browser support.';
      console.error('Could not play selected recording video:', error);
    });
  };
  vid.onloadedmetadata = startPlayback;
  if (vid.readyState >= 1) startPlayback(); else vid.load();
};
function recordNote(lane) {
  if (!recording || !recording.active) return;
  const beat = +(vid.currentTime * recording.bpm / 60).toFixed(3);
  recording.chart.push([beat, lane]);
  $('#recordCount').textContent = `${recording.chart.length} note${recording.chart.length === 1 ? '' : 's'} recorded`;
}
$('#recordLanes').onclick = e => {
  const lane = e.target.closest('[data-lane]');
  if (lane) recordNote(+lane.dataset.lane);
};
$('#undoNote').onclick = () => {
  if (recording && recording.chart.length) recording.chart.pop();
  if (recording) $('#recordCount').textContent = `${recording.chart.length} note${recording.chart.length === 1 ? '' : 's'} recorded`;
};
$('#restartRecord').onclick = () => {
  if (!recording) return;
  const r = recording;
  r.active = false; r.started = false; r.chart = [];
  $('#recordCount').textContent = '0 notes recorded'; $('#recordStatus').textContent = 'Restarting videoâ€¦';
  vid.currentTime = 0;
  vid.play().then(() => {
    if (recording === r) { r.active = true; $('#recordStatus').textContent = 'Recording â€” play the lane keys in time.' }
  }).catch(error => {
    $('#recordStatus').textContent = 'Video could not play. Check the video file and browser support.';
    console.error('Could not restart selected recording video:', error);
  });
};
function finishRecording() {
  if (!recording) return;
  if (!recording.chart.length) {
    $('#recordStatus').textContent = 'Record at least one note before finishing.';
    return;
  }
  const r = recording;
  r.active = false; vid.pause(); vid.onended = null;
  const id = `${r.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'song'}-${Date.now()}`;
  r.song = { id, title: r.title, artist: r.artist, bpm: r.bpm, offset: 0, difficulty: 3, preview: 0, video: r.file.name, color: '#ff4a1c', chart: r.chart.slice() };
  videoUrls.set(id, r.url); S.push(r.song);
  const songCode = `(window.RITM = window.RITM || { songs: [] }).songs.push({\n` +
    `  id: ${JSON.stringify(r.song.id)}, title: ${JSON.stringify(r.song.title)}, artist: ${JSON.stringify(r.song.artist)},\n` +
    `  bpm: ${r.song.bpm}, offset: 0, difficulty: ${r.song.difficulty}, preview: 0,\n` +
    `  video: ${JSON.stringify(r.song.video)}, color: ${JSON.stringify(r.song.color)}, chart: ${JSON.stringify(r.song.chart)}\n` +
    `});`;
  $('#songCode').value = songCode;
  $('#recordStage').hidden = true; $('#recordExport').hidden = false;
};
$('#stopRecord').onclick = finishRecording;
function closeRecorder() {
  if (recording && !recording.song) URL.revokeObjectURL(recording.url);
  vid.pause(); vid.onended = null; recording = null;
  mode = 'home'; B.className = 'home'; show('home'); preview();
}
$('#cancelRecord').onclick = closeRecorder;
$('#closeRecorder').onclick = closeRecorder;
$('#copySong').onclick = async () => {
  const code = $('#songCode');
  code.focus(); code.select();
  try {
    await navigator.clipboard.writeText(code.value);
    $('#copyStatus').textContent = 'Copied. Paste at the bottom of songs/verity.js, then reload.';
  } catch (error) {
    $('#copyStatus').textContent = 'Copy was blocked; the code is selected so you can copy it manually.';
    console.error('Could not copy generated song code:', error);
  }
};
$('#playRecorded').onclick = () => {
  const song = recording && recording.song;
  if (!song) return;
  vid.pause(); recording = null; mode = 'home'; B.className = 'home'; show('home');
  $('#q').value = ''; renderList(); pick(S.indexOf(song)); play();
};

/* ---------- game setup ---------- */
function setup(s) {
  const notes = s.chart.map(([b, l]) => ({ t: b * 60000 / s.bpm + (s.offset || 0), l, st: 0 })).sort((a, b) => a.t - b.t);
  const g = G = { s, notes, end: notes[notes.length - 1].t, t: 0, ni: 0, state: 'count', score: 0, ds: 0, combo: 0, max: 0, p: 0, o: 0, m: 0, errs: [], pr: [0, 0, 0, 0], fl: [0, 0, 0, 0], hd: [0, 0, 0, 0], intro: 0, red: 0, vok: true };
  P = []; vid.loop = false; vid.onloadedmetadata = () => {
    if (G === g && Number.isFinite(vid.duration)) g.end = Math.max(g.end, vid.duration * 1000);
  }; vid.onerror = () => {
    g.vok = false;
    $('#ttl').textContent = `${s.title} â€” VIDEO ERROR: ${location.protocol === 'file:' ? 'USE LOCAL SERVER' : 'CHECK FORMAT'}`;
    console.error(`Could not load video: ${vid.currentSrc}`);
  };
  vid.onended = () => { if (G === g && g.state === 'play') finish() };
  const src = videoSource(s);
  if (vid.getAttribute('src') !== src) vid.src = src;
  if (vid.readyState >= 1 && Number.isFinite(vid.duration)) g.end = Math.max(g.end, vid.duration * 1000);
  vid.pause(); try { vid.currentTime = 0 } catch (e) {}
  $('#ttl').textContent = `${s.title} â€” ${s.artist}`; $('#cb').textContent = ''; $('#jd').style.opacity = 0; $('#sc').textContent = '0'; $('#ac').textContent = '100.0%';
  const seq = ['3', '2', '1', 'GO'], el = $('#count'); let i = 0;
  const step = () => {
    if (G !== g) return; el.textContent = seq[i]; el.className = ''; void el.offsetWidth; el.className = 'n' + (seq[i] === 'GO' ? ' go' : '');
    P.push({ k: 1, x: W / 2, y: H / 2, l: 0, m: .7, col: seq[i] === 'GO' ? C[0] : '#efe4d0', r: 40, R: Math.min(W, H) * .6, w: 6 }); pulseV = 1;
    if (++i < seq.length) setTimeout(step, 680);
    else setTimeout(() => { if (G === g) { g.state = 'play'; vid.muted = false; vid.volume = cfg.vol; vid.play().catch(error => { g.vok = false; console.error('Could not play song video/audio:', error) }) } }, 520);
  };
  setTimeout(step, 450);
}

/* ---------- judgement ---------- */
const lx = l => L.x0 + (l + .5) * L.lw;
function judge(t, col, glow, sub) {
  const j = $('#jd'); j.innerHTML = t + (sub ? `<small>${sub}</small>` : ''); j.style.color = col; j.style.textShadow = `0 0 28px ${glow}`;
  j.animate([{ opacity: 0, transform: 'translateY(16px) scale(.6) skewX(-8deg)' }, { opacity: 1, transform: 'scale(1.12)', offset: .22 }, { opacity: 1, transform: 'scale(1)', offset: .7 }, { opacity: 0, transform: 'translateY(-10px)' }], { duration: 700, fill: 'forwards' });
}
function bumpCombo(pop) { const e = $('#cb'); e.textContent = G.combo > 1 ? G.combo : ''; if (pop && G.combo > 1) e.animate([{ transform: 'scale(1.3)' }, { transform: 'scale(1)' }], { duration: 200, easing: 'ease-out' }) }
function hit(n, e) {
  const q = Math.abs(e) <= PW ? 2 : 1; n.st = q; G[q === 2 ? 'p' : 'o']++; G.combo++; G.max = Math.max(G.max, G.combo);
  G.score += Math.round((q === 2 ? 300 : 100) * (1 + Math.min(G.combo, 100) / 40)); G.errs.push(e);
  burst(n.l, q); G.fl[n.l] = 1; pulseV = q === 2 ? 1 : .4;
  judge(q === 2 ? 'PERFECT' : 'OK', q === 2 ? '#efe4d0' : 'rgba(239,228,208,.6)', C[n.l], q === 2 ? '' : e < 0 ? 'early' : 'late'); bumpCombo(true);
}
function miss(n, y, reason = '') {
  n.st = -1; G.m++; G.combo = 0; G.red = 1; judge('MISS', '#ff4a1c', '#ff4a1c', reason); bumpCombo();
  P.push({ k: 4, x: lx(n.l), y, l: 0, m: .7, vy: 320, sh: n.l });
}
function press(l) {
  if (G.state !== 'play') return;
  G.pr[l] = 1; const tj = G.t - cfg.off;
  let nearest = null, nearestDelta = Infinity;
  for (let i = G.ni; i < G.notes.length; i++) {
    const n = G.notes[i], delta = Math.abs(n.t - tj);
    if (n.t > tj + OKW) break;
    if (n.st || delta > OKW) continue;
    if (n.l === l) { hit(n, tj - n.t); return }
    if (delta < nearestDelta) { nearest = n; nearestDelta = delta }
  }
  if (nearest) miss(nearest, L.ry, 'wrong note');
}

/* ---------- VFX ---------- */
function burst(l, q) {
  const x = lx(l), y = L.ry, col = C[l], n = q === 2 ? 52 : 16, R = L.lw;
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * Math.PI * (q === 2 ? 1.9 : 1.2), sp = 180 + Math.random() * (q === 2 ? 1000 : 420);
    P.push({ k: 0, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, l: 0, m: .35 + Math.random() * .55, col: Math.random() < .3 ? '#fff' : col, s: 1 + Math.random() * 3 }) }
  P.push({ k: 1, x, y, l: 0, m: .45, col, r: R * .3, R: R * (q === 2 ? 2.2 : 1.2), w: 7 }, { k: 3, x, y, l: 0, m: .3, col, R: R * (q === 2 ? 2.6 : 1.5) });
  if (q === 2) P.push({ k: 1, x, y, l: 0, m: .8, col: '#fff', r: R * .2, R: R * 3.8, w: 2 }, { k: 2, x, y, l: 0, m: .55, col, R: R * 2.6, rot: Math.random() * 6 }, { k: 3, x, y, l: 0, m: .16, col: '#fff', R: R * 1.1 });
  shake = Math.max(shake, q === 2 ? 9 : 3);
}

/* ---------- drawing helpers ---------- */
function shp(c, l, x, y, r) {
  c.beginPath();
  if (l === 0) c.arc(x, y, r, 0, 7);
  else if (l === 1) { c.moveTo(x, y - r * 1.1); c.lineTo(x + r * 1.1, y + r * .8); c.lineTo(x - r * 1.1, y + r * .8); c.closePath() }
  else if (l === 2) { c.moveTo(x, y - r * 1.25); c.lineTo(x + r * 1.25, y); c.lineTo(x, y + r * 1.25); c.lineTo(x - r * 1.25, y); c.closePath() }
  else c.roundRect(x - r, y - r, r * 2, r * 2, r * .3);
}
function fit(cv) { const r = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight; if (cv.width !== Math.round(w * r)) { cv.width = w * r; cv.height = h * r } return [w, h, r] }

function drawDisc(now) {
  const cv = $('#disc'), [w, h, r] = fit(cv), c = cv.getContext('2d'); c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, w, h); spec(now);
  let bass = 0; for (let i = 0; i < 6; i++) bass += bins[i]; bass /= 1530; ang += .0005 * dt + bass * .012;
  const cx = w / 2, cy = h * .46, R = Math.min(w, h) * .28 * (1 + bass * .04);
  c.save(); c.translate(cx, cy); c.rotate(-ang * .4); c.lineCap = 'round'; c.lineWidth = R * .03;
  for (let i = 0; i < 128; i++) { const v = bins[i < 64 ? i : 127 - i] / 255, a = i / 128 * Math.PI * 2, l = R * (.05 + v * .55);
    c.strokeStyle = C[(i >> 5) % 4]; c.globalAlpha = .3 + v * .7; c.beginPath(); c.moveTo(Math.cos(a) * R * 1.12, Math.sin(a) * R * 1.12); c.lineTo(Math.cos(a) * (R * 1.12 + l), Math.sin(a) * (R * 1.12 + l)); c.stroke() }
  c.restore(); c.globalAlpha = 1;
  c.save(); c.translate(cx, cy); c.rotate(ang);
  const g = c.createRadialGradient(0, 0, R * .2, 0, 0, R); g.addColorStop(0, '#201a17'); g.addColorStop(1, '#0a0807');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill();
  c.strokeStyle = 'rgba(239,228,208,.05)'; c.lineWidth = 1; for (let k = .42; k < .98; k += .045) { c.beginPath(); c.arc(0, 0, R * k, 0, 7); c.stroke() }
  c.fillStyle = 'rgba(239,228,208,.07)'; for (let k = 0; k < 2; k++) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R, -.55 + k * Math.PI, .15 + k * Math.PI); c.fill() }
  if (sel) {
    c.fillStyle = sel.color || C[0]; c.beginPath(); c.arc(0, 0, R * .36, 0, 7); c.fill();
    c.fillStyle = '#0f0c0b'; c.textAlign = 'center'; c.font = `800 ${R * .075}px "Bricolage Grotesque",sans-serif`; c.fillText(sel.title.toUpperCase().slice(0, 14), 0, -R * .13);
    c.font = `${R * .042}px "DM Mono",monospace`; c.fillText(sel.artist.slice(0, 20), 0, R * .22);
    c.beginPath(); c.arc(0, 0, R * .028, 0, 7); c.fill();
  }
  c.restore();
}

function drawGame() {
  const cv = $('#cv'), [w, h, r] = fit(cv), c = cv.getContext('2d'); W = w; H = h; c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, w, h);
  const s = dt / 1000, fullWidthLanes = w <= 800 || matchMedia('(pointer: coarse)').matches, lw = fullWidthLanes ? w / 4 : Math.min(118, w / 6.5); L = { lw, x0: fullWidthLanes ? 0 : (w - lw * 4) / 2, ry: Math.max(110, h * .17), D: 0 }; L.D = h - L.ry - 50;
  if (G.state === 'play') {
    if (!(G.vok && vid.readyState < 3)) G.t += dt;
    if (G.vok && vid.currentTime > 0 && !vid.paused) { const d = vid.currentTime * 1000 - G.t; G.t += Math.abs(d) > 90 ? d : d * .08 }
    if (G.t > G.end + 2500) finish();
  }
  if (G.state !== 'pause') G.intro = Math.min(1, G.intro + s / .9);
  const e = ease(G.intro), tj = G.t - cfg.off, N = G.notes.length, bd = 60000 / G.s.bpm, approach = APP / cfg.speed, pul = Math.pow(1 - (((tj / bd) % 1) + 1) % 1, 3);
  if (G.state === 'play') while (G.ni < N && G.notes[G.ni].t < tj - OKW) { const n = G.notes[G.ni++]; if (!n.st) miss(n, L.ry) }
  pulseV = Math.max(0, pulseV - s * 3.5); B.style.setProperty('--pu', Math.min(1, pul * .5 + pulseV).toFixed(3));
  $('#prog').style.transform = `scaleX(${Math.min(1, G.t / G.end)})`;
  G.ds += (G.score - G.ds) * Math.min(1, s * 10); const sc = Math.round(G.ds).toLocaleString(); if ($('#sc').textContent !== sc) $('#sc').textContent = sc;
  const tot = G.p + G.o + G.m; $('#ac').textContent = (tot ? (G.p + G.o * .5) / tot * 100 : 100).toFixed(1) + '%';
  c.save(); shake *= Math.exp(-s * 14); c.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
  c.globalAlpha = e; c.fillStyle = 'rgba(12,9,8,.62)'; c.fillRect(L.x0, 0, lw * 4, h); c.fillStyle = 'rgba(239,228,208,.07)';
  for (let i = 0; i <= 4; i++) c.fillRect(L.x0 + i * lw - .5, 0, 1, h);
  c.globalCompositeOperation = 'lighter';
  for (let l = 0; l < 4; l++) { G.pr[l] = Math.max(0, G.pr[l] - s * 6); G.fl[l] = Math.max(0, G.fl[l] - s * 3);
    if (G.fl[l] > 0) { const x = L.x0 + l * lw, g = c.createLinearGradient(0, L.ry, 0, L.ry + h * .6); g.addColorStop(0, C[l]); g.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = G.fl[l] * .4 * e; c.fillStyle = g; c.fillRect(x, L.ry, lw, h * .6) } }
  c.globalCompositeOperation = 'source-over';
  const ry = L.ry - (1 - e) * 140, rr = lw * .3;
  for (let l = 0; l < 4; l++) { const sc2 = 1 + pul * .05 + G.pr[l] * .16;
    shp(c, l, lx(l), ry, rr * sc2 * 1.1); c.globalAlpha = e * (.08 + G.pr[l] * .55); c.fillStyle = C[l]; c.fill();
    c.globalAlpha = e * .9; c.strokeStyle = C[l]; c.lineWidth = 3; c.stroke();
    c.globalAlpha = e * (.5 + G.pr[l] * .5); c.fillStyle = G.pr[l] > .3 ? '#0f0c0b' : '#efe4d0'; c.font = '800 20px "Bricolage Grotesque",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(cfg.keys[l].toUpperCase(), lx(l), ry + 1) }
  for (let i = G.ni; i < N; i++) { const n = G.notes[i], dtn = n.t - tj; if (dtn > approach) break; if (n.st) continue;
    const y = L.ry + dtn / approach * L.D, a = Math.min(1, dtn > approach - 160 ? (approach - dtn) / 160 : 1), x = lx(n.l), col = C[n.l];
    c.save(); c.globalAlpha = a * e * .3; const tg = c.createLinearGradient(0, y, 0, y + lw * 1.1); tg.addColorStop(0, col); tg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = tg; c.fillRect(x - rr * .3, y, rr * .6, lw * 1.1);
    c.globalAlpha = a * e; c.shadowColor = col; c.shadowBlur = 22; shp(c, n.l, x, y, rr); c.fillStyle = col; c.fill(); c.shadowBlur = 0;
    c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.8)'; c.stroke(); shp(c, n.l, x, y, rr * .45); c.fillStyle = 'rgba(15,12,11,.55)'; c.fill(); c.restore() }
  c.globalAlpha = 1; c.globalCompositeOperation = 'lighter';
  for (let i = P.length; i--;) { const p = P[i]; if (G.state !== 'pause') p.l += s; const q = p.l / p.m; if (q >= 1) { P.splice(i, 1); continue }
    if (p.k === 0) { if (G.state !== 'pause') { const f = Math.pow(.02, s); p.vx *= f; p.vy = p.vy * f + 520 * s; p.x += p.vx * s; p.y += p.vy * s }
      c.strokeStyle = p.col; c.globalAlpha = 1 - q; c.lineWidth = p.s * (1 - q * .6); c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); c.stroke() }
    else if (p.k === 1) { c.strokeStyle = p.col; c.globalAlpha = (1 - q) * .9; c.lineWidth = Math.max(.5, (1 - q) * p.w); c.beginPath(); c.arc(p.x, p.y, p.r + (p.R - p.r) * ease(q), 0, 7); c.stroke() }
    else if (p.k === 2) { const a = ease(q); c.strokeStyle = p.col; c.globalAlpha = 1 - q; c.lineWidth = 3 * (1 - q); for (let j = 0; j < 10; j++) { const t = p.rot + j * Math.PI / 5, ca = Math.cos(t), sa = Math.sin(t); c.beginPath(); c.moveTo(p.x + ca * p.R * .3 * a, p.y + sa * p.R * .3 * a); c.lineTo(p.x + ca * p.R * a, p.y + sa * p.R * a); c.stroke() } }
    else if (p.k === 3) { const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.R); g.addColorStop(0, p.col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = (1 - q) * .8; c.fillStyle = g; c.fillRect(p.x - p.R, p.y - p.R, p.R * 2, p.R * 2) }
    else { c.globalAlpha = (1 - q) * .35; c.fillStyle = '#8a7f78'; shp(c, p.sh, p.x, p.y + p.vy * p.l, rr * .9); c.fill() } }
  c.restore(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  if (G.red > 0) { G.red = Math.max(0, G.red - s * 2.2); const g = c.createRadialGradient(w / 2, h / 2, h * .3, w / 2, h / 2, h * .95); g.addColorStop(0, 'rgba(255,74,28,0)'); g.addColorStop(1, `rgba(255,74,28,${G.red * .45})`); c.fillStyle = g; c.fillRect(0, 0, w, h) }
}

/* ---------- finish / results ---------- */
function finish() {
  if (G.state === 'end') return; const g = G; g.state = 'end'; g.notes.forEach(n => { if (!n.st) { n.st = -1; g.m++ } });
  const f = setInterval(() => { vid.volume = Math.max(0, vid.volume - .05); if (!vid.volume) { vid.pause(); clearInterval(f) } }, 50);
  setTimeout(() => G === g && results(), 900);
}
function results() {
  const g = G, tot = g.p + g.o + g.m, acc = (g.p + g.o * .5) / tot, rank = acc >= .95 ? 'S' : acc >= .88 ? 'A' : acc >= .75 ? 'B' : acc >= .6 ? 'C' : 'D';
  const rc = { S: '#ffc83d', A: '#4fe3b0', B: '#6aa8ff', C: '#efe4d0', D: '#ff4a1c' }[rank], pb = best[g.s.id], nb = !pb || g.score > pb.score;
  if (nb) { best[g.s.id] = { score: g.score, rank }; save() }
  const bins = Array(11).fill(0); g.errs.forEach(e => bins[Math.max(0, Math.min(10, Math.round(e / OKW * 5) + 5))]++); const mx = Math.max(1, ...bins);
  const rows = [['perfect', g.p], ['ok', g.o], ['missed', g.m], ['max combo', g.max], ['accuracy', (acc * 100).toFixed(2) + '%'], ['score', g.score]];
  $('#results').innerHTML = `<div class="rwrap"><div class="rk" style="color:${rc};text-shadow:0 0 80px ${rc}66">${rank}</div><div class="rs">
  <h4>${g.s.title}<em>${g.m === 0 ? 'FULL COMBO' : ''}${nb ? ' NEW BEST' : ''}</em></h4>
  ${rows.map((r, i) => `<div class="row" style="animation-delay:${.5 + i * .09}s"><span>${r[0]}</span><b data-n="${typeof r[1] === 'number' ? r[1] : ''}">${r[1]}</b></div>`).join('')}
  <div class="hist">${bins.map((v, i) => `<i class="${i === 5 ? 'c' : ''}" style="height:${Math.max(4, v / mx * 100)}%;animation-delay:${1.1 + i * .04}s"></i>`).join('')}</div>
  <div class="row" style="border:0;animation-delay:1.5s"><span>early</span><span>late</span></div>
  <div class="btns"><button id="rt">retry</button><button id="bk">crate</button></div></div></div>`;
  $('#results').querySelectorAll('b[data-n]').forEach(b => { const to = +b.dataset.n; if (b.dataset.n === '') return; const t0 = performance.now() + 500; const tick = now => { const q = Math.max(0, Math.min(1, (now - t0) / 1100)); b.textContent = Math.round(to * ease(q)).toLocaleString(); if (q < 1) requestAnimationFrame(tick) }; requestAnimationFrame(tick) });
  $('#rt').onclick = () => wipe(() => { show('game'); setup(g.s) }); $('#bk').onclick = () => wipe(() => { $('#results').classList.remove('on'); home() });
  show('game', 'results'); pulseV = 1; shake = 12;
}

/* ---------- pause ---------- */
function togglePause(fromButton = false) {
  if (!G) return;
  if (G.state === 'play') { G.state = 'pause'; vid.pause(); $('#pause').classList.add('on'); uiSound('confirm') }
  else if (G.state === 'pause') { if (!fromButton) uiSound('back'); G.state = 'play'; vid.play().catch(() => {}); $('#pause').classList.remove('on') }
}
$('#resume').onclick = () => togglePause(true); $('#quit').onclick = () => wipe(() => { $('#pause').classList.remove('on'); home() });

/* ---------- full-screen pointer lanes ---------- */
const touchPointers = new Map();
$('#game').addEventListener('pointerdown', e => {
  if (mode !== 'game' || !G || G.state !== 'play') return;
  e.preventDefault();
  const rect = $('#game').getBoundingClientRect();
  const gameX = e.clientX - rect.left;
  const lane = Math.max(0, Math.min(3, Math.floor((gameX - L.x0) / (L.lw * 4) * 4)));
  touchPointers.set(e.pointerId, lane);
  G.hd[lane] = 1; press(lane);
});
function releaseTouch(e) {
  const lane = touchPointers.get(e.pointerId);
  if (lane === undefined) return;
  touchPointers.delete(e.pointerId);
  if (G && ![...touchPointers.values()].includes(lane)) G.hd[lane] = 0;
}
addEventListener('pointerup', releaseTouch); addEventListener('pointercancel', releaseTouch);

/* ---------- settings ---------- */
function drawKeys() { $('#keys').innerHTML = cfg.keys.map((k, i) => `<button class="k${rebind === i ? ' w' : ''}" data-i="${i}" style="--c:${C[i]}">${rebind === i ? 'â€¦' : k.toUpperCase()}</button>`).join('') }
$('#keys').onclick = e => { const b = e.target.closest('.k'); if (b) { rebind = +b.dataset.i; drawKeys() } };
$('#openSet').onclick = () => { $('#vol').value = cfg.vol; $('#dim').value = cfg.dim; $('#off').value = cfg.off; $('#offv').textContent = cfg.off; $('#speed').value = cfg.speed; $('#speedv').textContent = `${cfg.speed.toFixed(2)}Ã—`; drawKeys(); $('#settings').classList.add('on') };
const closeSet = () => { $('#settings').classList.remove('on'); save() }; $('#closeSet').onclick = closeSet;
$('#vol').oninput = e => { cfg.vol = +e.target.value; vid.muted = false; vid.volume = cfg.vol * .55 };
$('#dim').oninput = e => { cfg.dim = +e.target.value; applyCfg() };
$('#off').oninput = e => { cfg.off = +e.target.value; $('#offv').textContent = cfg.off };
$('#speed').oninput = e => { cfg.speed = +e.target.value; $('#speedv').textContent = `${cfg.speed.toFixed(2)}Ã—` };

/* ---------- directional navigation ---------- */
const focusables = () => [...document.querySelectorAll('button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), li[data-i]')]
  .filter(el => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden' && (!el.closest('.screen') || el.closest('.screen').classList.contains('on')));
function moveFocus(direction) {
  const items = focusables(); if (!items.length) return;
  const current = document.activeElement;
  if (!items.includes(current)) { const initial = mode === 'home' ? document.querySelector('#list li[data-i]') : null; (initial || items[0]).focus(); return }
  const a = current.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
  const candidates = items.filter(el => el !== current).map(el => {
    const r = el.getBoundingClientRect(), dx = r.left + r.width / 2 - ax, dy = r.top + r.height / 2 - ay;
    const primary = direction === 'left' ? -dx : direction === 'right' ? dx : direction === 'up' ? -dy : dy;
    const secondary = direction === 'left' || direction === 'right' ? Math.abs(dy) : Math.abs(dx);
    return { el, primary, score: primary + secondary * 2.2 };
  }).filter(x => x.primary > 2).sort((x, y) => x.score - y.score);
  if (candidates.length) candidates[0].el.focus({ preventScroll: false });
}

/* ---------- input ---------- */
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (rebind >= 0) { e.preventDefault(); uiSound(k === 'escape' ? 'back' : 'confirm'); if (k !== 'escape' && !/^(arrow|enter|tab)/.test(k)) cfg.keys[rebind] = k; rebind = -1; drawKeys(); save(); return }
  if (k.startsWith('arrow') && (mode !== 'game' || (G && G.state !== 'play' && G.state !== 'count'))) {
    const direction = k.slice(5), active = document.activeElement;
    if (!(active.matches('input:not([type=range]), textarea') && (direction === 'left' || direction === 'right')) &&
        !(active.matches('input[type=range]') && (direction === 'left' || direction === 'right'))) {
      e.preventDefault(); moveFocus(direction);
    }
  }
  if ($('#settings').classList.contains('on')) { if (k === 'escape') { uiSound('back'); closeSet() } return }
  if (mode === 'home') {
    if (k === 'enter' && document.activeElement.matches('#list li[data-i]')) { e.preventDefault(); document.activeElement.click() }
    else if (k === 'enter' && document.activeElement === document.body) { e.preventDefault(); $('#list li[data-i]')?.focus() }
    else if (k === '/' && e.target.id !== 'q') { e.preventDefault(); $('#q').focus() } else if (k === 'escape') { uiSound('back'); $('#q').blur() }
  } else if (mode === 'recordSetup' && k === 'escape') {
    uiSound('back'); closeRecorder();
  } else if (mode === 'record' && recording) {
    if (k === 'escape') { closeRecorder(); return }
    if (e.repeat) return;
    const lane = cfg.keys.indexOf(k);
    if (lane > -1) { e.preventDefault(); recordNote(lane) }
  } else if (mode === 'game' && G) {
    if (k === 'escape') return togglePause(); if (e.repeat) return;
    const i = cfg.keys.indexOf(k); if (i > -1) { e.preventDefault(); G.hd[i] = 1; press(i) }
  }
});
addEventListener('keyup', e => { if (G) { const i = cfg.keys.indexOf(e.key.toLowerCase()); if (i > -1) G.hd[i] = 0 } });

/* ---------- main loop ---------- */
let last = performance.now();
function loop(now) { dt = Math.min(now - last, 50); last = now; if (mode === 'home') drawDisc(now); else if (mode === 'game' && G) drawGame(); requestAnimationFrame(loop) }
applyCfg(); renderList(); requestAnimationFrame(loop);
})();
