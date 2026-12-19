(() => {
const $ = s => document.querySelector(s), S = RITM.songs, vid = $('#vid'), titleAudio = $('#titleAudio'), B = document.body;
const C = ['#ff4a1c', '#ffc83d', '#4fe3b0', '#6aa8ff'], C_OTHER = ['#9e6b7b', '#a69668', '#5e968c', '#6c7ea8'], PW = 52, OKW = 115, MISSW = 165, APP = 1250;
const NOTE_STYLES = [
  { id: 'geo', name: 'Geometry', desc: 'Circle, triangle, diamond, square' },
  { id: 'arrows', name: 'Arrows', desc: '4-lane directional arrows' },
  { id: 'bars', name: 'Bars', desc: 'Sleek horizontal mania bars' },
  { id: 'rings', name: 'Vinyl Rings', desc: 'Concentric glowing discs' },
  { id: 'stars', name: 'Starburst', desc: 'Faceted 8-point stars' },
  { id: 'hex', name: 'Hexagons', desc: 'Tactical sci-fi hex cells' }
];
const HOLD_STYLES = ['solid', 'striped', 'taper'];
const FPS_CAPS = [0, 60, 90, 120, 144];
const BASE_AUDIO_OFFSET = 150;
function safeJsonGet(key, fallback) {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback }
  catch (e) { console.error(`Could not parse ${key}:`, e); return fallback }
}
const rawCfg = safeJsonGet('ritmCfg', null);
const cfg = Object.assign({ keys: ['a', 's', 'k', 'l'], midi: [null, null, null, null], vol: .8, dim: .35, laneAlpha: .62, off: 0, offVer: 1, speed: 1.15, down: true, otherVar: 'off', mpFocus: false, perfectSplash: true, splashIntensity: .6, hitSfx: false, missSfx: true, comboFx: true, haptics: true, touchHitbox: 0, autoFs: true, noteStyle: 'geo', noteScale: 1, noteGlow: 1, holdStyle: 'solid', laneWidth: 1, bgSel: null, bgShuffle: false, bgReact: true, showFps: false, fpsCap: 0, vars: {}, mpName: '' }, rawCfg || {});
const audioOffsetMs = () => BASE_AUDIO_OFFSET + cfg.off;
const signedMs = value => `${value > 0 ? '+' : ''}${value}`;
function syncOffsetUI() {
  $('#off').value = cfg.off;
  $('#offv').textContent = `${signedMs(cfg.off)} ms adjustment · effective ${signedMs(audioOffsetMs())} ms`;
}
if (!['off', 'left', 'right'].includes(cfg.otherVar)) cfg.otherVar = 'off';
if (typeof cfg.perfectSplash !== 'boolean') cfg.perfectSplash = true;
if (typeof cfg.splashIntensity !== 'number' || !Number.isFinite(cfg.splashIntensity)) cfg.splashIntensity = .6;
cfg.splashIntensity = Math.max(.25, Math.min(1.75, cfg.splashIntensity));
if (typeof cfg.hitSfx !== 'boolean') cfg.hitSfx = false;
if (typeof cfg.missSfx !== 'boolean') cfg.missSfx = true;
if (typeof cfg.comboFx !== 'boolean') cfg.comboFx = true;
if (typeof cfg.haptics !== 'boolean') cfg.haptics = true;
if (typeof cfg.laneAlpha !== 'number' || !Number.isFinite(cfg.laneAlpha)) cfg.laneAlpha = .62;
cfg.laneAlpha = Math.max(0, Math.min(1, cfg.laneAlpha));
if (!NOTE_STYLES.some(s => s.id === cfg.noteStyle)) cfg.noteStyle = 'geo';
if (typeof cfg.noteScale !== 'number' || !Number.isFinite(cfg.noteScale)) cfg.noteScale = 1;
cfg.noteScale = Math.max(.75, Math.min(1.25, cfg.noteScale));
if (typeof cfg.noteGlow !== 'number' || !Number.isFinite(cfg.noteGlow)) cfg.noteGlow = 1;
cfg.noteGlow = Math.max(0, Math.min(1.5, cfg.noteGlow));
if (!HOLD_STYLES.includes(cfg.holdStyle)) cfg.holdStyle = 'solid';
if (typeof cfg.laneWidth !== 'number' || !Number.isFinite(cfg.laneWidth)) cfg.laneWidth = 1;
cfg.laneWidth = Math.max(.6, Math.min(1.5, cfg.laneWidth));
if (typeof cfg.bgSel !== 'string') cfg.bgSel = 'default';
if (typeof cfg.touchHitbox !== 'number' || !Number.isFinite(cfg.touchHitbox)) cfg.touchHitbox = 0;
cfg.touchHitbox = Math.max(0, Math.min(1, cfg.touchHitbox));
cfg.autoFs = cfg.autoFs !== false;
cfg.bgShuffle = !!cfg.bgShuffle; cfg.bgReact = cfg.bgReact !== false; cfg.showFps = !!cfg.showFps; cfg.mpFocus = !!cfg.mpFocus;
if (!FPS_CAPS.includes(cfg.fpsCap)) cfg.fpsCap = 0;
const coarseMQ = matchMedia('(pointer: coarse)');
let isCoarse = coarseMQ.matches;
if (coarseMQ.addEventListener) coarseMQ.addEventListener('change', e => { isCoarse = e.matches; if (typeof updateViewportMetrics === 'function') updateViewportMetrics() });
if (!Array.isArray(cfg.midi) || cfg.midi.length !== 4) cfg.midi = [null, null, null, null];
cfg.midi = cfg.midi.map(n => Number.isInteger(n) && n >= 0 && n <= 127 ? n : null);
const best = safeJsonGet('ritmBest', {});
const save = () => { try { localStorage.ritmCfg = JSON.stringify(cfg); localStorage.ritmBest = JSON.stringify(best) } catch (e) { console.error('Could not save settings:', e) } };
if (rawCfg && !rawCfg.offVer) {
  if (cfg.off > 0) cfg.off = Math.max(-150, Math.min(150, Math.round((cfg.off - BASE_AUDIO_OFFSET) / 5) * 5));
  cfg.offVer = 1;
  save();
}
const ease = p => 1 - Math.pow(1 - p, 3), pad = n => String(n).padStart(2, '0');
const RITM_PATCHED = true;
const MIME = { mp4: 'video/mp4', m4v: 'video/mp4', webm: 'video/webm', ogv: 'video/ogg', mov: 'video/quicktime', mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', m4a: 'audio/mp4' };
const cleanText = x => String(x == null ? '' : x).replace(/[<>&"'`\\]/g, '').trim().slice(0, 60);
const escHtml = x => String(x == null ? '' : x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const isLink = u => /^https?:\/\//i.test(u);
const OTHER_VAR_MODES = ['off', 'right', 'left'];
const otherVarLabel = v => v === 'left' ? 'left priority' : v === 'right' ? 'right priority' : 'off';

// ---------- variations ----------
const variants = s => s.variations && s.variations.length ? s.variations : [{ name: 'Main', chart: s.chart }];
const varIdx = s => Math.min(Math.max(0, cfg.vars[s.id] | 0), variants(s).length - 1);
const variationStats = (s, i = varIdx(s)) => {
  const chart = variants(s)[i].chart || [], bpm = Number(s.bpm) > 0 ? Number(s.bpm) : 120;
  const endBeat = chart.reduce((end, note) => Math.max(end, (+note[0] || 0) + (+note[2] || 0)), 0);
  const duration = endBeat * 60 / bpm;
  const time = Math.floor(duration), mins = Math.floor(time / 60), secs = String(time % 60).padStart(2, '0');
  return `${chart.length} notes · ${mins ? `${mins}:${secs}` : `${time}s`} · ${(duration ? chart.length / duration : 0).toFixed(1)} notes/s`;
};
const varLabel = (s, i) => variants(s).length > 1 ? ` (${variants(s)[i].name})` : '';
const bestKey = (s, i) => i ? `${s.id}#${i}` : s.id;
const vtag = s => variants(s).length > 1 ? `<span class="vtag">${variants(s)[varIdx(s)].name}</span>` : '';
const varChips = s => {
  const vs = variants(s);
  return vs.length > 1 ? `<div class="vars">${vs.map((v, i) => `<button class="var${i === varIdx(s) ? ' on' : ''}" data-v="${i}">${v.name}</button>`).join('')}</div>` : '';
};
function syncVtag() {
  const row = $('#list').children[si], tag = row && row.querySelector('.vtag');
  if (tag && sel) tag.textContent = variants(sel)[varIdx(sel)].name;
}
function cycleVar() {
  if (!sel || variants(sel).length < 2) return;
  cfg.vars[sel.id] = (varIdx(sel) + 1) % variants(sel).length; save(); syncVtag(); pick(si);
}

// ---------- robust video loading (local files and direct video links) ----------
let vLoad = null, activeBlobUrl = null;
function loadSrc(u) {
  if (activeBlobUrl && activeBlobUrl !== u) { URL.revokeObjectURL(activeBlobUrl); activeBlobUrl = null }
  if (isLink(u)) vid.crossOrigin = 'anonymous'; else vid.removeAttribute('crossorigin');
  vid.src = u;
}
function videoNames(s) {
  if (isLink(s.video)) return [s.video];
  const enc = n => n.split('/').map(encodeURIComponent).join('/');
  return [...new Set([`vids/${enc(s.video)}`, `vids/${s.video}`, `vids/${enc(s.video.toLowerCase())}`])];
}
function setVideo(s, onFail) {
  vid.classList.remove('audioOnly');
  const custom = videoUrls.get(s.id);
  if (custom) {
    vLoad = { id: s.id, custom: true, done: false, busy: false };
    if (onFail) vLoad.onFail = onFail;
    if (vid.getAttribute('src') !== custom) loadSrc(custom);
    return;
  }
  if (!vLoad || vLoad.id !== s.id || vLoad.done || vLoad.custom) {
    vLoad = { id: s.id, list: videoNames(s), i: 0, blob: false, busy: false, done: false };
    loadSrc(vLoad.list[0]);
  }
  if (onFail) vLoad.onFail = onFail;
}
function failVideo(v, code, error) {
  v.done = true;
  const reasons = { 1: 'loading aborted', 2: 'network error', 3: 'cannot decode this video', 4: 'file missing or format/codec unsupported' };
  let detail = (reasons[code] || 'unknown error') + (error ? `, ${error.message}` : '');
  if (v.list && isLink(v.list[0])) detail += '. The link must be a direct video file and its host must allow CORS';
  console.error(`Could not load video "${v.list ? v.list[0] : ''}": ${detail}`);
  if (v.onFail) v.onFail(detail);
}
vid.addEventListener('error', () => {
  const v = vLoad; if (!v || v.custom || v.done || v.busy) return;
  const code = vid.error ? vid.error.code : 0, swap = () => { if (mode === 'home') { vid.loop = true; vid.play().catch(() => {}) } };
  if (v.i + 1 < v.list.length) { loadSrc(v.list[++v.i]); swap(); return }
  if (v.blob) { failVideo(v, code); return }
  v.blob = true; v.busy = true;
  fetch(v.list[0]).then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.blob() }).then(b => {
    if (vLoad !== v) return;
    v.busy = false;
    const blobUrl = URL.createObjectURL(new Blob([b], { type: MIME[v.list[0].split(/[?#]/)[0].split('.').pop().toLowerCase()] || b.type }));
    loadSrc(blobUrl); activeBlobUrl = blobUrl;
    swap();
  }).catch(error => { if (vLoad === v) { v.busy = false; failVideo(v, code, error) } });
});
function startVideo(g, tries = 0) {
  if (G !== g) return;
  if (!g.s.video && !videoUrls.has(g.s.id)) { g.vok = false; g.frameNow = performance.now(); if (g.state !== 'pause') g.state = 'play'; return }
  if (vLoad && vLoad.busy && tries < 300) {
    $('#ttl').textContent = `${g.s.title} - loading video...`;
    g.timers.push(setTimeout(() => startVideo(g, tries + 1), 100)); return;
  }
  if (vLoad && vLoad.done) { g.vok = false; g.frameNow = performance.now(); if (g.state !== 'pause') g.state = 'play'; return }
  vid.pause(); vid.muted = true; vid.volume = cfg.vol; if (g.practice) applyPracticeRate(g);
  try { vid.currentTime = 0 } catch (e) {}
  if (ctxA && ctxA.state !== 'running') ctxA.resume().catch(() => {});
  vid.play().then(() => {
    if (G !== g) return;
    if (g.state === 'pause' || g.resuming) { vid.pause(); return }
    g.frameNow = performance.now(); g.state = 'play'; vid.muted = false;
    $('#ttl').textContent = `${g.s.title} — ${g.s.artist}${varLabel(g.s, g.vi)}`;
  }).catch(error => {
    if (G !== g) return;
    if (error && error.name === 'NotAllowedError') {
      $('#ttl').textContent = `${g.s.title} — TAP OR PRESS ANY KEY TO START`;
      const go = () => { if (g.cleanupStart) g.cleanupStart(); startVideo(g) };
      g.cleanupStart = () => { removeEventListener('pointerdown', go, true); removeEventListener('keydown', go, true); g.cleanupStart = null };
      addEventListener('pointerdown', go, true); addEventListener('keydown', go, true);
      return;
    }
    if (vLoad && !vLoad.done && tries < 20) { g.timers.push(setTimeout(() => startVideo(g, tries + 1), 250)); return }
    g.vok = false; g.frameNow = performance.now(); if (g.state !== 'pause') g.state = 'play';
    console.error('Could not start song video:', error);
  });
}
let mode = 'loading', sel = null, si = 0, view = S, G = null, an, ctxA, sfxCtx, titleAudioSource = null, calibrationRun = null, calibrationReturn = 'settings', calibrationShort = false, rebind = -1, ang = 0, P = [], shake = 0, pulseV = 0, dt = 16, recording = null, lastUiSfxAt = 0, fadeTimer = null;
let welcomeStep = 'hello', welcomeExperience = 'new', welcomeDoTutorial = true, welcomeTutorialPending = false, welcomeRebind = -1;
const videoUrls = new Map();
const HOLD_RECORD_MIN = .18;
let W = innerWidth, H = innerHeight, L = {}, fake = location.protocol === 'file:', bins = new Uint8Array(64), pt, mediaUnlocked = false;
const applyCfg = () => B.style.setProperty('--dim', cfg.dim);
const videoSource = s => videoUrls.get(s.id) || `vids/${s.video}`;
function mediaClockMs() {
  return Math.max(0, vid.currentTime * 1000 - audioOutputDelay(ctxA || sfxCtx));
}
function resetVideoClock(g) {
  g.mediaClockSmooth = undefined;
  g.mediaClockAt = undefined;
}
function gameplayMediaClockMs(g, now) {
  // Free-run between media clock updates so note motion stays smooth even when video frames drop.
  const target = mediaClockMs(), rate = vid.playbackRate || 1;
  if (g.mediaClockSmooth === undefined || g.mediaClockAt === undefined) {
    g.mediaClockSmooth = target; g.mediaClockRaw = target;
  } else {
    if (vid.readyState >= 3) g.mediaClockSmooth += Math.max(0, now - g.mediaClockAt) * rate;
    if (target !== g.mediaClockRaw) {
      g.mediaClockRaw = target;
      const err = target - g.mediaClockSmooth;
      if (Math.abs(err) > 150) g.mediaClockSmooth = target;
      else g.mediaClockSmooth += err * .12;
    }
  }
  g.mediaClockAt = now;
  return g.mediaClockSmooth;
}
function accurateGameClockMs(evTime = 0) {
  if (!G) return 0;
  if (G.state === 'play' && G.frameNow && !(G.vok && vid.readyState < 3)) {
    const now = performance.now();
    const t = (evTime > 0 && evTime <= now && now - evTime < 50) ? evTime : now;
    return Math.max(0, G.t + Math.max(-40, Math.min(50, t - G.frameNow)) * (G.rate || 1));
  }
  return G.t;
}

/* ---------- multiplayer (PeerJS WebRTC party) ---------- */
const MP_PREFIX = 'ritm-party-';
const MP_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const mp = {
  peer: null, conn: null, role: null, code: '',
  myName: cleanText(cfg.mpName) || '', peerName: '',
  connected: false, song: null,
  request: null, requestedSong: null,
  hostVi: 0, guestVi: 0, hostReady: false, guestReady: false,
  startTimer: null, peerResult: null,
  peerScore: 0, peerCombo: 0, peerAcc: 100, lastSyncAt: 0
};
const mpActive = () => !!(mp.role && mp.conn && mp.connected);
const mpSend = msg => { if (mp.conn && mp.conn.open) try { mp.conn.send(msg) } catch (e) {} };
function makeRoomCode() {
  let out = '';
  for (let i = 0; i < 4; i++) out += MP_CHARS[Math.floor(Math.random() * MP_CHARS.length)];
  return out;
}
let mpBoard = {};
try { mpBoard = JSON.parse(localStorage.ritmMpBoard || '{}') || {} } catch (e) { mpBoard = {} }
const mpRecent = [];
const boardEntry = name => { const k = String(name).toLowerCase(); return mpBoard[k] || (mpBoard[k] = { name: String(name), plays: 0, wins: 0, accSum: 0, scoreSum: 0, best: {} }) };
function mpMatchRatings(me, peer) {
  const scoreTotal = Math.max(0, me.score) + Math.max(0, peer.score);
  const meScoreShare = scoreTotal ? Math.max(0, me.score) / scoreTotal : .5;
  const rate = (stats, scoreShare) => {
    const p = Math.max(0, stats.p | 0), o = Math.max(0, stats.o | 0), m = Math.max(0, stats.m | 0);
    const total = Math.max(1, p + o + m);
    return ((p + o * .5) / total) * .35
      + (p / total) * .2
      + (Math.min(total, Math.max(0, stats.max | 0)) / total) * .2
      + (1 - m / total) * .15
      + scoreShare * .1;
  };
  return { me: rate(me, meScoreShare), peer: rate(peer, 1 - meScoreShare) };
}
function logMpMatch(myName, peerName, myAcc, peerAcc, peerScore, myRating, peerRating) {
  const g = G; if (!g || g.mpLogged) return; g.mpLogged = true;
  const me = boardEntry(myName), pe = boardEntry(peerName);
  me.plays++; pe.plays++;
  if (myRating !== peerRating) (myRating > peerRating ? me : pe).wins++;
  me.accSum += myAcc; pe.accSum += peerAcc; me.scoreSum += g.score; pe.scoreSum += peerScore;
  const sid = g.s.id;
  if (!me.best[sid] || g.score > me.best[sid].score) me.best[sid] = { score: Math.round(g.score), acc: myAcc };
  if (!pe.best[sid] || peerScore > pe.best[sid].score) pe.best[sid] = { score: Math.round(peerScore), acc: peerAcc };
  mpRecent.unshift({ title: g.s.title, me: myName, peer: peerName, ms: Math.round(g.score), ps: Math.round(peerScore) });
  if (mpRecent.length > 6) mpRecent.length = 6;
  try { localStorage.ritmMpBoard = JSON.stringify(mpBoard) } catch (e) {}
  renderMpBoard();
}
function renderMpBoard() {
  const el = $('#mpBoard'); if (!el) return;
  if (!mp.role) { el.hidden = true; return }
  const names = [mp.myName || (mp.role === 'host' ? 'Host' : 'Guest')];
  if (mp.peerName) names.push(mp.peerName);
  const rows = names.map(n => mpBoard[n.toLowerCase()] || { name: n, plays: 0, wins: 0, accSum: 0, scoreSum: 0, best: {} });
  rows.sort((a, b) => b.wins - a.wins || b.scoreSum - a.scoreSum);
  const sid = sel && sel.id;
  let h = '<h5>party leaderboard</h5><div class="mbRow mbHead"><span></span><span>player</span><span>record</span><span>avg acc</span><span>best here</span></div>';
  h += rows.map((r, i) => {
    const b = sid && r.best[sid] ? r.best[sid].score.toLocaleString() : '-';
    return '<div class="mbRow"><b>' + (i + 1) + '</b><span>' + escHtml(r.name) + '</span><em>' + r.wins + 'W / ' + r.plays + '</em><em>' + (r.plays ? (r.accSum / r.plays * 100).toFixed(1) : '--') + '%</em><strong>' + b + '</strong></div>';
  }).join('');
  if (mpRecent.length) h += '<h5>recent matches</h5>' + mpRecent.slice(0, 4).map(m => '<div class="mbRecent"><span>' + escHtml(m.title) + '</span><em>' + escHtml(m.me) + ' ' + m.ms.toLocaleString() + ' - ' + m.ps.toLocaleString() + ' ' + escHtml(m.peer) + '</em></div>').join('');
  el.innerHTML = h; el.hidden = false;
}
function syncMpBadge() {
  const requestSuffix = mp.role === 'host' && mp.request ? ` · request: ${mp.request.title}` : '';
  const tb = $('#titleMp'); if (tb) tb.textContent = mp.role ? ('party ' + mp.code + requestSuffix) : 'multiplayer';
  const pbtn = $('#practiceBtn'); if (pbtn) pbtn.hidden = mpActive();
  renderMpBoard();
  const badge = $('#mpBadge');
  if (!mp.role) { badge.hidden = true; return }
  badge.hidden = false;
  badge.textContent = mp.connected
    ? `party · ${mp.code} · ${mp.peerName || 'partner'}${requestSuffix}`
    : `hosting · ${mp.code}${requestSuffix}`;
}
function updateMpRequestUI() {
  const notice = $('#mpRequestNotice');
  if (!notice) return;
  const request = mp.role === 'host' ? mp.request : null;
  notice.hidden = !request;
  if (!request) return;
  $('#mpRequestText').textContent = `${request.name} requested “${request.title}”${request.available ? '.' : ' — you do not have this song.'}`;
  $('#mpShowRequest').hidden = !request.available;
}
function updateMpLobbyUI() {
  const inRoom = !!mp.role;
  $('#mpSetupView').hidden = inRoom;
  $('#mpLobbyView').hidden = !inRoom;
  if (!inRoom) { syncMpBadge(); updateMpRequestUI(); return }
  $('#mpCodeDisplay').textContent = mp.code || '----';
  const hostName = mp.role === 'host' ? (mp.myName || 'Host') : (mp.peerName || 'Host');
  const guestName = mp.role === 'guest' ? (mp.myName || 'Guest') : (mp.connected ? (mp.peerName || 'Guest') : 'Waiting for player…');
  $('#mpHostLabel').textContent = hostName;
  $('#mpGuestLabel').textContent = guestName;
  $('#mpGuestDot').classList.toggle('on', mp.connected);
  $('#mpBrowseBtn').hidden = !(mp.role === 'host' && mp.connected);
  $('#mpLobbyHint').textContent = mp.connected
    ? (mp.role === 'host' ? 'Partner connected! Close or click "pick a song" and hit play on any song.' : (mp.requestedSong ? `Request sent: ${mp.requestedSong.title}. Waiting for the host…` : 'Connected! Waiting for the host to pick a song…'))
    : 'Share this 4-letter code so a friend can join your party.';
  syncMpBadge();
  updateMpRequestUI();
}
function disconnectMp(silent = false) {
  clearTimeout(mp.startTimer);
  if (mp.conn) { try { mp.conn.close() } catch (e) {} mp.conn = null }
  if (mp.peer) { try { mp.peer.destroy() } catch (e) {} mp.peer = null }
  mp.role = null; mp.code = ''; mp.peerName = ''; mp.connected = false;
  mp.song = null; mp.peerResult = null; mp.xfer = null; mp.need = false; mp.guestBusy = false; mp.sending = null; mp.xferErr = false;
  mp.request = null; mp.requestedSong = null;
  $('#mpReady').classList.remove('on');
  $('#mpHud').hidden = true;
  if (!silent) $('#mpStatus').textContent = 'Left the party.';
  updateMpLobbyUI();
}
function bindMpConnection(conn) {
  mp.conn = conn;
  conn.on('open', () => {
    mp.connected = true;
    mpSend({ type: 'mp_hello', name: mp.myName || (mp.role === 'host' ? 'Host' : 'Guest') });
    updateMpLobbyUI();
  });
  conn.on('data', handleMpMessage);
  conn.on('close', () => {
    const wasConnected = mp.connected;
    mp.connected = false; mp.conn = null; mp.peerName = '';
    mp.request = null;
    updateMpRequestUI();
    clearTimeout(mp.startTimer);
    $('#mpReady').classList.remove('on');
    $('#mpHud').hidden = true;
    if (wasConnected) {
      $('#mpStatus').textContent = 'Partner disconnected.';
      if (mode === 'game' && G) $('#ttl').textContent = `${G.s.title} — PARTNER DISCONNECTED`;
    }
    updateMpLobbyUI();
  });
  conn.on('error', err => {
    $('#mpStatus').textContent = `Connection error: ${err?.message || 'lost connection'}`;
  });
}
function openMpModal() {
  $('#mpName').value = mp.myName || cfg.mpName || '';
  $('#mpStatus').textContent = '';
  updateMpLobbyUI();
  $('#mpModal').classList.add('on');
}
function closeMpModal() {
  $('#mpModal').classList.remove('on');
  syncMpBadge();
}
function startHosting(tries = 0) {
  if (typeof Peer === 'undefined') {
    $('#mpStatus').textContent = 'Multiplayer library is still loading or offline. Check your connection.';
    return;
  }
  disconnectMp(true);
  mp.myName = cleanText($('#mpName').value) || 'Host';
  cfg.mpName = mp.myName; save();
  const code = makeRoomCode();
  mp.role = 'host'; mp.code = code;
  $('#mpStatus').textContent = 'Creating party room…';
  updateMpLobbyUI();
  const peer = mp.peer = new Peer(MP_PREFIX + code);
  peer.on('open', () => {
    if (mp.peer !== peer) return;
    $('#mpStatus').textContent = '';
    updateMpLobbyUI();
  });
  peer.on('connection', conn => {
    if (mp.conn && mp.conn.open) { conn.close(); return }
    bindMpConnection(conn);
  });
  peer.on('error', err => {
    if (mp.peer !== peer) return;
    if (err && err.type === 'unavailable-id' && tries < 6) { startHosting(tries + 1); return }
    $('#mpStatus').textContent = `Could not host party (${err?.type || 'network error'}).`;
    disconnectMp(true);
  });
}
function joinParty() {
  if (typeof Peer === 'undefined') {
    $('#mpStatus').textContent = 'Multiplayer library is still loading or offline. Check your connection.';
    return;
  }
  const raw = $('#mpCodeInput').value.trim().toUpperCase().replace(/^RITM-PARTY-/, '').replace(/[^A-Z0-9]/g, '');
  if (raw.length < 4) {
    $('#mpStatus').textContent = 'Enter the 4-character party code.';
    return;
  }
  disconnectMp(true);
  mp.myName = cleanText($('#mpName').value) || 'Guest';
  cfg.mpName = mp.myName; save();
  mp.role = 'guest'; mp.code = raw;
  $('#mpStatus').textContent = `Connecting to ${raw}…`;
  updateMpLobbyUI();
  const peer = mp.peer = new Peer();
  peer.on('open', () => {
    if (mp.peer !== peer) return;
    const conn = peer.connect(MP_PREFIX + raw, { reliable: true });
    bindMpConnection(conn);
  });
  peer.on('error', err => {
    if (mp.peer !== peer) return;
    const msg = err && err.type === 'peer-unavailable'
      ? `No party found with code "${raw}". Check the code and make sure the host is online.`
      : `Could not join party (${err?.type || 'network error'}).`;
    disconnectMp(true);
    $('#mpStatus').textContent = msg;
  });
}
function openMpReady(song, hostVi, guestVi) {
  clearTimeout(mp.startTimer);
  mp.song = song;
  mp.hostVi = hostVi;
  mp.guestVi = guestVi;
  mp.hostReady = false;
  mp.guestReady = false; mp.guestBusy = false; mp.sending = null; mp.xferErr = false;
  $('#mpModal').classList.remove('on');
  $('#mpReady').classList.add('on');
  renderMpReady();
}
function toU8(d) { return d instanceof ArrayBuffer ? new Uint8Array(d) : ArrayBuffer.isView(d) ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength) : new Uint8Array(0) }
function mpXferUI(isHost) {
  if (!mp.song) return;
  const btn = $('#mpReadyBtn'), hint = $('#mpReadyHint'), start = $('#mpStartNow');
  let busy = false;
  if (!isHost && mp.xferErr) { busy = true; hint.textContent = 'The host could not send this song. Ask them to pick another one.' }
  else if (!isHost && mp.need) {
    busy = true;
    const x = mp.xfer, pct = x && x.size ? Math.min(100, Math.floor(x.got / x.size * 100)) : 0;
    hint.textContent = x ? 'Downloading the song from the host... ' + pct + '%' : 'Asking the host to send this song...';
  } else if (isHost && mp.guestBusy) {
    busy = true;
    const sd = mp.sending, pct = sd && sd.total ? Math.min(100, Math.floor(sd.sent / sd.total * 100)) : 0;
    hint.textContent = 'Sending the song to ' + (mp.peerName || 'your partner') + '... ' + pct + '%';
  }
  btn.disabled = busy; start.disabled = busy;
}
async function mpSendSong(id) {
  const s = mp.song, conn = mp.conn;
  if (!s || s.id !== id || !conn) return;
  const fail = () => { mpSend({ type: 'mp_xfer_fail', id }); mp.guestBusy = false; mp.sending = null; renderMpReady() };
  try {
    const custom = videoUrls.get(s.id);
    if (!custom && isLink(s.video)) { fail(); return }
    const r = await fetch(custom || videoNames(s)[0]);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const blob = await r.blob(), buf = await blob.arrayBuffer();
    const ext = String(s.video).split('.').pop().toLowerCase(), total = buf.byteLength, CH = 15000;
    mp.sending = { id, sent: 0, total };
    mpSend({ type: 'mp_xfer_start', id, name: s.video, mime: blob.type || MIME[ext] || 'audio/mpeg', size: total });
    for (let off = 0, n = 0; off < total; off += CH, n++) {
      if (mp.conn !== conn || !conn.open || mp.song !== s || !mp.sending) return;
      while ((conn.dataChannel && conn.dataChannel.bufferedAmount > 1048576) || (conn.bufferSize || 0) > 40) await new Promise(res => setTimeout(res, 25));
      conn.send({ type: 'mp_xfer_chunk', id, data: buf.slice(off, off + CH) });
      if (mp.sending) mp.sending.sent = Math.min(total, off + CH);
      if ((n & 31) === 0) mpXferUI(true);
    }
    mpSend({ type: 'mp_xfer_end', id });
    mpXferUI(true);
  } catch (error) { console.error('Could not send song to partner:', error); fail() }
}
async function finishMpXfer(id) {
  const x = mp.xfer, song = mp.song;
  if (!x || x.id !== id || !song || song.id !== id) return;
  if (x.size && x.got !== x.size) { mp.xfer = null; mp.xferErr = true; mpXferUI(false); mpSend({ type: 'mp_xfer_fail', id }); return }
  const ext = (x.name.split('.').pop() || '').toLowerCase();
  const file = new File(x.parts, x.name, { type: x.mime || MIME[ext] || 'audio/mpeg' });
  mp.xfer = null;
  await installSong(song, file);
  mp.need = false;
  mpSend({ type: 'mp_have', id });
  renderMpReady();
}
function renderMpReady() {
  renderMpReadyBase();
  mpXferUI(mp.role === 'host');
}
function renderMpReadyBase() {
  const s = mp.song; if (!s) return;
  const vs = variants(s);
  const isHost = mp.role === 'host';
  const myVi = isHost ? mp.hostVi : mp.guestVi;
  const peerVi = isHost ? mp.guestVi : mp.hostVi;
  const myReady = isHost ? mp.hostReady : mp.guestReady;
  const peerReady = isHost ? mp.guestReady : mp.hostReady;

  $('#mpSongTitle').textContent = s.title;
  $('#mpSongMeta').textContent = `${s.artist} — ${s.bpm} BPM`;
  $('#mpMeName').textContent = `${mp.myName || (isHost ? 'Host' : 'Guest')} (You)`;
  $('#mpPeerName').textContent = mp.peerName || (isHost ? 'Guest' : 'Host');

  const meTag = $('#mpMeReadyTag');
  meTag.textContent = myReady ? 'ready' : 'choosing';
  meTag.classList.toggle('ready', myReady);

  const peerTag = $('#mpPeerReadyTag');
  peerTag.textContent = peerReady ? 'ready' : 'choosing';
  peerTag.classList.toggle('ready', peerReady);

  $('#mpMyVars').innerHTML = vs.map((v, i) =>
    `<button class="var${i === myVi ? ' on' : ''}" data-mpv="${i}">${v.name}</button>`
  ).join('');
  $('#mpMyVars').querySelectorAll('[data-mpv]').forEach(btn => btn.onclick = () => {
    const idx = +btn.dataset.mpv;
    if (isHost) { mp.hostVi = idx; cfg.vars[s.id] = idx; save(); syncVtag(); }
    else mp.guestVi = idx;
    mpSend({ type: 'mp_var', vi: idx });
    renderMpReady();
  });

  $('#mpPeerVarLabel').textContent = vs[peerVi] ? vs[peerVi].name : 'Main';
  $('#mpMyVarStats').textContent = variationStats(s, myVi);
  $('#mpPeerVarStats').textContent = variationStats(s, peerVi);
  $('#mpReadyBtn').textContent = myReady ? 'unready' : 'ready';
  $('#mpStartNow').hidden = !isHost;
  $('#mpReadyHint').textContent = (mp.hostReady && mp.guestReady)
    ? 'Both players ready — launching song…'
    : (vs.length > 1
      ? 'Pick any variation you want, or hit ready to keep the assigned split.'
      : 'Hit ready when you are set.');
}
function checkMpBothReady() {
  clearTimeout(mp.startTimer);
  if (mp.role === 'host' && mp.hostReady && mp.guestReady && mp.song) {
    mp.startTimer = setTimeout(() => launchMpMatch(), 900);
  }
}
function launchMpMatch() {
  if (!mpActive() || !mp.song || mp.guestBusy) return;
  clearTimeout(mp.startTimer);
  const payload = { type: 'mp_start', hostVi: mp.hostVi, guestVi: mp.guestVi };
  mpSend(payload);
  beginMpSong(mp.hostVi, mp.guestVi);
}
function beginMpSong(hostVi, guestVi) {
  if (mode === 'title') stopTitleAudio();
  const s = mp.song; if (!s) return;
  const isHost = mp.role === 'host';
  const myVi = isHost ? hostVi : guestVi;
  const peerVi = isHost ? guestVi : hostVi;
  mp.peerResult = null;
  mp.peerScore = 0; mp.peerCombo = 0; mp.peerAcc = 100;
  $('#mpReady').classList.remove('on');
  $('#mpModal').classList.remove('on');
  setVideo(s);
  if (ctxA && ctxA.state !== 'running') ctxA.resume().catch(() => {});
  vid.muted = true; vid.volume = cfg.vol;
  vid.play().catch(() => {});
  mode = 'wait';
  wipe(() => {
    mode = 'game'; B.className = 'game'; show('game');
    setup(s, myVi, { peerVi, peerName: mp.peerName || (isHost ? 'Guest' : 'Host') });
  });
}
function updateMpHud() {
  const el = $('#mpHud');
  if (!G || !G.other || !G.other.remote) { el.hidden = true; return }
  el.hidden = false;
  el.innerHTML = `<small>${escHtml(G.other.name)}</small>${Math.round(mp.peerScore).toLocaleString()} · ${mp.peerAcc.toFixed(1)}%`;
}
function handleMpMessage(msg) {
  if (!msg || typeof msg !== 'object') return;
  if (msg.type === 'mp_hello') {
    mp.peerName = cleanText(msg.name) || (mp.role === 'host' ? 'Guest' : 'Host');
    updateMpLobbyUI();
    if ($('#mpReady').classList.contains('on')) renderMpReady();
  } else if (msg.type === 'mp_song') {
    // Guest receives chosen song + assigned different variation
    const incoming = msg.song;
    if (!incoming || typeof incoming !== 'object' || (!Array.isArray(incoming.chart) && !Array.isArray(incoming.variations))) return;
    incoming.title = cleanText(incoming.title) || 'Song'; incoming.artist = cleanText(incoming.artist) || 'Unknown artist';
    incoming.id = String(incoming.id || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 80) || ('song-' + Date.now());
    incoming.bpm = Math.max(1, Math.min(400, +incoming.bpm || 120));
    incoming.color = /^#[0-9a-fA-F]{6}$/.test(incoming.color || '') ? incoming.color : '#ff4a1c';
    incoming.video = isLink(String(incoming.video || '')) ? String(incoming.video) : (cleanText(incoming.video) || 'song.mp3');
    if (Array.isArray(incoming.variations)) incoming.variations.forEach((v, i) => { v.name = cleanText(v.name) || ('Variation ' + (i + 1)); if (!Array.isArray(v.chart)) v.chart = [] });
    const local = S.find(x => x.id === incoming.id) || S.find(x => x.title === incoming.title && x.artist === incoming.artist);
    const songObj = local ? Object.assign({}, incoming, { video: local.video, id: local.id }) : incoming;
    mp.xfer = null; mp.xferErr = false; mp.need = !local && !isLink(incoming.video || '');
    mp.requestedSong = null;
    openMpReady(songObj, msg.hostVi | 0, msg.guestVi | 0);
    updateMpLobbyUI();
    if (mode === 'home' && sel) pick(si);
    if (mp.need) mpSend({ type: 'mp_need', id: incoming.id });
    else if (!local) installSong(songObj, null);
  } else if (msg.type === 'mp_request') {
    if (mp.role !== 'host') return;
    const id = String(msg.id || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 80);
    const title = cleanText(msg.title);
    const artist = cleanText(msg.artist);
    if (!title) return;
    const song = S.find(s => s.id === id) || S.find(s => s.title.toLowerCase() === title.toLowerCase() && s.artist.toLowerCase() === artist.toLowerCase());
    mp.request = {
      id,
      title: song ? song.title : title,
      name: mp.peerName || 'Guest',
      available: !!song
    };
    if (song && mode === 'home') {
      const requestedIndex = view.indexOf(song);
      if (requestedIndex >= 0) pick(requestedIndex);
    }
    updateMpRequestUI();
    syncMpBadge();
    $('#mpStatus').textContent = song
      ? `${mp.request.name} requested "${song.title}".`
      : `${mp.request.name} requested "${title}", but it is not in your crate.`;
  } else if (msg.type === 'mp_var') {
    if (mp.role === 'host') mp.guestVi = msg.vi | 0;
    else mp.hostVi = msg.vi | 0;
    renderMpReady();
  } else if (msg.type === 'mp_ready') {
    if (mp.role === 'host') mp.guestReady = !!msg.ready;
    else mp.hostReady = !!msg.ready;
    renderMpReady();
    checkMpBothReady();
  } else if (msg.type === 'mp_cancel_ready') {
    clearTimeout(mp.startTimer);
    $('#mpReady').classList.remove('on');
    if (mode !== 'home') home();
  } else if (msg.type === 'mp_start') {
    beginMpSong(msg.hostVi | 0, msg.guestVi | 0);
  } else if (msg.type === 'mp_key') {
    if (!G || !G.other || !G.other.remote) return;
    const l = msg.l | 0;
    if (l >= 0 && l < 4) {
      G.other.heldKey[l] = !!msg.down;
      if (msg.down) G.other.pr[l] = 1;
    }
  } else if (msg.type === 'mp_hit') {
    if (!G || !G.other || !G.other.remote) return;
    const l = msg.l | 0, n = G.other.notes[msg.ni];
    if (n && !n.st) {
      n.st = msg.q || 2;
      G.other.fl[l] = .85;
      G.other.pr[l] = 1;
      if (msg.hold) G.other.holds[l] = n;
      else if (G.other.lw > 0) autoBurst(G.other.x0 + (l + .5) * G.other.lw, L.ry, l, G.other.lw);
    }
  } else if (msg.type === 'mp_hold_end') {
    if (!G || !G.other || !G.other.remote) return;
    const l = msg.l | 0, hn = G.other.holds[l] || G.other.notes[msg.ni];
    G.other.holds[l] = null;
    if (hn) {
      hn.st = msg.ok ? 2 : -1;
      if (msg.ok) {
        G.other.fl[l] = .85;
        if (G.other.lw > 0) autoBurst(G.other.x0 + (l + .5) * G.other.lw, L.ry, l, G.other.lw);
      } else if (G.other.fading) {
        hn.missT = G.t;
        G.other.fading.push(hn);
      }
    }
  } else if (msg.type === 'mp_miss') {
    if (!G || !G.other || !G.other.remote) return;
    const n = G.other.notes[msg.ni];
    if (n && !n.st) {
      n.st = -1;
      if (G.other.fading) { n.missT = G.t; G.other.fading.push(n) }
    }
  } else if (msg.type === 'mp_state') {
    mp.peerScore = +msg.score || 0;
    mp.peerCombo = msg.combo | 0;
    mp.peerAcc = Number.isFinite(msg.acc) ? msg.acc : 100;
    updateMpHud();
  } else if (msg.type === 'mp_need') {
    if (mp.role !== 'host' || !mp.song || mp.song.id !== msg.id) return;
    mp.guestBusy = true; renderMpReady(); mpSendSong(msg.id);
  } else if (msg.type === 'mp_have') {
    mp.guestBusy = false; mp.sending = null; renderMpReady();
  } else if (msg.type === 'mp_xfer_start') {
    if (mp.role !== 'guest' || !mp.need || !mp.song || mp.song.id !== msg.id) return;
    mp.xfer = { id: msg.id, name: cleanText(msg.name) || 'song', mime: String(msg.mime || '').slice(0, 60), size: +msg.size || 0, parts: [], got: 0, n: 0 };
    mpXferUI(false);
  } else if (msg.type === 'mp_xfer_chunk') {
    const x = mp.xfer; if (!x || x.id !== msg.id) return;
    const u8 = toU8(msg.data);
    if (x.got + u8.length > 262144000 || (x.size && x.got + u8.length > x.size + 4096)) {
      mp.xfer = null; mp.xferErr = true; mpXferUI(false); mpSend({ type: 'mp_xfer_fail', id: msg.id }); return;
    }
    x.parts.push(u8); x.got += u8.length;
    if ((++x.n & 15) === 0) mpXferUI(false);
  } else if (msg.type === 'mp_xfer_end') {
    finishMpXfer(msg.id);
  } else if (msg.type === 'mp_xfer_fail') {
    if (mp.role === 'guest') { mp.xfer = null; mp.xferErr = true; mpXferUI(false) }
    else { mp.guestBusy = false; mp.sending = null; renderMpReady() }
  } else if (msg.type === 'mp_pause') {
    if (mode === 'game' && G && G.other && G.other.remote) togglePause(false, 'pause');
  } else if (msg.type === 'mp_resume') {
    if (mode === 'game' && G && G.other && G.other.remote) togglePause(false, 'resume');
  } else if (msg.type === 'mp_quit') {
    if (mode === 'game' && G && G.other && G.other.remote) { $('#ttl').textContent = G.s.title + ' - PARTNER LEFT THE SONG'; togglePause(false, 'resume') }
  } else if (msg.type === 'mp_finish') {
    mp.peerResult = msg;
    if (mode === 'game' && G && G.state === 'end') renderMpResultsBanner();
  }
}
function renderMpResultsBanner() {
  const wrap = $('#mpResultsBox');
  if (!wrap || !G || !G.other || !G.other.remote) return;
  const pr = mp.peerResult;
  if (!pr) {
    wrap.innerHTML = `<div class="mpResultsHead"><span>vs ${escHtml(G.other.name)}</span><em>FINISHING…</em></div><div class="mpResultsSub"><span>${Math.round(mp.peerScore).toLocaleString()} pts</span><span>${mp.peerAcc.toFixed(1)}%</span></div>`;
    return;
  }
  const rawMe = mp.myName || (mp.role === 'host' ? 'Host' : 'Guest');
  const peerName = G.other.name || (mp.role === 'host' ? 'Guest' : 'Host');
  const myName = rawMe.toLowerCase() === peerName.toLowerCase() ? `${rawMe} (You)` : rawMe;
  const tot = G.p + G.o + G.m, myAcc = tot ? (G.p + G.o * .5) / tot : 1;
  const peerAcc = Number.isFinite(pr.acc) ? pr.acc : 1;
  const peerScore = +pr.score || 0;
  const peerMisses = pr.m | 0;
  const ratings = mpMatchRatings(
    { score: G.score, p: G.p, o: G.o, m: G.m, max: G.max },
    { score: peerScore, p: pr.p, o: pr.o, m: peerMisses, max: pr.max }
  );
  const outcome = ratings.me > ratings.peer ? 'WIN' : ratings.me < ratings.peer ? 'LOSS' : 'TIE';
  const myVarName = variants(G.s)[G.vi] ? variants(G.s)[G.vi].name : 'Main';
  logMpMatch(myName, peerName, myAcc, peerAcc, peerScore, ratings.me, ratings.peer);
  const myRank = myAcc >= .95 ? 'S' : myAcc >= .88 ? 'A' : myAcc >= .75 ? 'B' : myAcc >= .6 ? 'C' : 'D';
  const statRows = [
    ['match rating', `${(ratings.me * 100).toFixed(2)}%`, `${(ratings.peer * 100).toFixed(2)}%`],
    ['score', Math.round(G.score).toLocaleString(), Math.round(peerScore).toLocaleString()],
    ['accuracy', `${(myAcc * 100).toFixed(2)}%`, `${(peerAcc * 100).toFixed(2)}%`],
    ['perfects', G.p, pr.p | 0],
    ['good hits', G.o, pr.o | 0],
    ['misses', G.m, peerMisses],
    ['max combo', G.max, pr.max | 0],
    ['rank', myRank, pr.rank || '—']
  ];
  wrap.innerHTML = `<div class="mpResultsHead"><span>match vs ${escHtml(peerName)}</span><em>${outcome}</em></div>`
    + `<div class="mpResultsSub"><span>You · ${escHtml(myVarName)}</span><span>${escHtml(peerName)} · ${escHtml(pr.varName || 'Main')}</span></div>`
    + `<div class="mpCompare"><div class="mpCompareRow mpCompareHead"><span>stat</span><strong>you</strong><strong>${escHtml(peerName)}</strong></div>`
    + statRows.map(row => `<div class="mpCompareRow"><span>${row[0]}</span><strong>${escHtml(row[1])}</strong><strong>${escHtml(row[2])}</strong></div>`).join('')
    + `</div><p class="mpRatingHint">Match rating weights: accuracy 35% · perfects 20% · max combo 20% · misses 15% · score 10%.</p>`;
}
$('#openMp').onclick = openMpModal;
$('#mpBadge').onclick = openMpModal;
$('#closeMp').onclick = closeMpModal;
$('#hostMp').onclick = () => startHosting();
$('#joinMp').onclick = joinParty;
$('#mpCodeInput').oninput = e => { e.target.value = e.target.value.toUpperCase() };
$('#mpName').oninput = e => {
  mp.myName = cleanText(e.target.value);
  cfg.mpName = mp.myName; save();
  if (mpActive()) mpSend({ type: 'mp_hello', name: mp.myName || (mp.role === 'host' ? 'Host' : 'Guest') });
  updateMpLobbyUI();
};
$('#copyMpCode').onclick = async () => {
  try {
    await navigator.clipboard.writeText(mp.code);
    $('#mpStatus').textContent = `Copied code ${mp.code}.`;
  } catch (e) {
    $('#mpStatus').textContent = `Room code: ${mp.code}`;
  }
};
$('#mpBrowseBtn').onclick = () => { closeMpModal(); if (mode === 'title') enterMainMenu() };
$('#mpShowRequest').onclick = () => {
  const request = mp.request;
  if (!request || !request.available || mode !== 'home') return;
  $('#q').value = request.title;
  renderList();
  const requestedIndex = view.findIndex(song => song.id === request.id || song.title.toLowerCase() === request.title.toLowerCase());
  if (requestedIndex >= 0) pick(requestedIndex);
};
$('#leaveMp').onclick = () => disconnectMp(false);
$('#mpReadyBtn').onclick = () => {
  if (!mpActive()) return;
  if (mp.role === 'host') mp.hostReady = !mp.hostReady;
  else mp.guestReady = !mp.guestReady;
  mpSend({ type: 'mp_ready', ready: mp.role === 'host' ? mp.hostReady : mp.guestReady });
  renderMpReady();
  checkMpBothReady();
};
$('#mpStartNow').onclick = launchMpMatch;
$('#cancelMpReady').onclick = () => {
  clearTimeout(mp.startTimer);
  $('#mpReady').classList.remove('on');
  if (mpActive()) mpSend({ type: 'mp_cancel_ready' });
};

/* ---------- UI sounds (never played during gameplay or recording) ---------- */
const victoryAudio = new Audio('vids/SVictory.mp3');
victoryAudio.preload = 'auto';
function uiSound(type) {
  if (mode === 'calibration') return;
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
      oscillator.onended = () => { oscillator.disconnect(); gain.disconnect() };
      oscillator.start(start); oscillator.stop(start + .06);
    });
  };
  if (sfxCtx.state === 'suspended') {
    sfxCtx.resume().then(play).catch(error => console.error('Could not resume UI sound audio:', error));
  } else play();
}
function soundCue(type, rank = 'A') {
  if (type === 'hit' && !(cfg.hitSfx || (G && G.practice && G.practice.hit))) return;
  if (type === 'miss' && !cfg.missSfx) return;
  if (type === 'milestone' && !cfg.comboFx) return;
  if (type === 'finish' && (rank === 'S' || rank === 'A')) {
    victoryAudio.pause();
    victoryAudio.currentTime = 0;
    victoryAudio.volume = Math.min(1, cfg.vol * .6); const playback = victoryAudio.play();
    if (playback) playback.catch(error => console.error('Could not play S/A rank victory audio:', error));
    return;
  }
  if (!sfxCtx) return;
  if (sfxCtx.state === 'suspended') sfxCtx.resume().catch(error => console.error('Could not resume sound effects:', error));
  const now = sfxCtx.currentTime;
  if (type === 'hit') {
    const oscillator = sfxCtx.createOscillator(), gain = sfxCtx.createGain();
    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(1050, now); oscillator.frequency.exponentialRampToValueAtTime(260, now + .045);
    gain.gain.setValueAtTime(.0001, now); gain.gain.exponentialRampToValueAtTime(.18, now + .0015); gain.gain.exponentialRampToValueAtTime(.0001, now + .055);
    oscillator.connect(gain); gain.connect(sfxCtx.destination);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect() };
    oscillator.start(now); oscillator.stop(now + .06);
    return;
  }
  if (type === 'miss') {
    const oscillator = sfxCtx.createOscillator(), gain = sfxCtx.createGain();
    oscillator.type = 'sawtooth';
    oscillator.frequency.setValueAtTime(195, now); oscillator.frequency.exponentialRampToValueAtTime(88, now + .085);
    gain.gain.setValueAtTime(.0001, now); gain.gain.exponentialRampToValueAtTime(.13, now + .004); gain.gain.exponentialRampToValueAtTime(.0001, now + .095);
    oscillator.connect(gain); gain.connect(sfxCtx.destination);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect() };
    oscillator.start(now); oscillator.stop(now + .1);
    return;
  }
  if (type === 'milestone') {
    const tones = [[1046.5, 0, .14, .12], [1567.98, .048, .22, .14]];
    for (const [freq, delay, dur, level] of tones) {
      const start = now + delay, oscillator = sfxCtx.createOscillator(), gain = sfxCtx.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(.0001, start); gain.gain.exponentialRampToValueAtTime(level, start + .006); gain.gain.exponentialRampToValueAtTime(.0001, start + dur);
      oscillator.connect(gain); gain.connect(sfxCtx.destination);
      oscillator.onended = () => { oscillator.disconnect(); gain.disconnect() };
      oscillator.start(start); oscillator.stop(start + dur + .01);
    }
    return;
  }
  const notes = (rank === 'S' || rank === 'A' || rank === 'B')
    ? [[523.25, .14, .18], [659.25, .14, .18], [783.99, .16, .2], [987.77, .2, .2], [1046.5, .52, .24]]
    : [[392.00, .14, .16], [493.88, .16, .16], [587.33, .22, .18], [659.25, .42, .2]];
  let at = now;
  for (const [frequency, duration, level] of notes) {
    const oscillator = sfxCtx.createOscillator(), gain = sfxCtx.createGain();
    oscillator.type = 'triangle'; oscillator.frequency.setValueAtTime(frequency, at);
    gain.gain.setValueAtTime(.0001, at); gain.gain.exponentialRampToValueAtTime(level, at + .01); gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
    oscillator.connect(gain); gain.connect(sfxCtx.destination);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect() };
    oscillator.start(at); oscillator.stop(at + duration + .02);
    at += duration * .62;
  }
}
function stopVictoryAudio() {
  victoryAudio.pause();
  victoryAudio.currentTime = 0;
}

/* ---------- audio / spectrum (real analyser on a server, synthetic on file://) ---------- */
function startTitleAudio() {
  if (mode !== 'title' || !titleAudio.paused) return;
  titleAudio.volume = Math.max(0, Math.min(1, cfg.vol * .62));
  const playback = titleAudio.play();
  if (playback) playback.then(() => {
    $('#titleSoundStatus').textContent = 'drum track live · ui reactive';
  }).catch(error => {
    if (error && error.name === 'NotAllowedError') {
      $('#titleSoundStatus').textContent = 'press play to enable sound';
      return;
    }
    $('#titleSoundStatus').textContent = 'drum track unavailable';
    console.error('Could not start title music:', error);
  });
}
function stopTitleAudio() {
  titleAudio.pause();
  try { titleAudio.currentTime = 0 } catch (error) { console.error('Could not reset title music:', error) }
  titleAudio.volume = Math.max(0, Math.min(1, cfg.vol * .62));
}
function initAudio() {
  mediaUnlocked = true;
  if (!an && !fake) try {
    ctxA = new AudioContext({ latencyHint: 'interactive' }); const s = ctxA.createMediaElementSource(vid);
    an = ctxA.createAnalyser(); an.fftSize = 128; an.smoothingTimeConstant = .78; s.connect(an);
    try { titleAudioSource = ctxA.createMediaElementSource(titleAudio); titleAudioSource.connect(an) }
    catch (error) { console.error('Could not analyze title music:', error) }
    an.connect(ctxA.destination);
  } catch (e) {
    fake = true;
    if (ctxA) { ctxA.close().catch(() => {}); ctxA = null }
  }
  if (!sfxCtx && window.AudioContext) try { sfxCtx = new AudioContext({ latencyHint: 'interactive' }) } catch (e) { console.error('Could not initialize UI sounds:', e) }
  if (sfxCtx && sfxCtx.state === 'suspended') sfxCtx.resume().catch(error => console.error('Could not resume UI sound audio:', error));
  if (ctxA) ctxA.resume();
  if (mode === 'title') startTitleAudio(); else if (mode === 'home') preview();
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
  if (item.id === 'quit' || item.id === 'closeSet' || item.id === 'cancelRecord' || item.id === 'closeRecorder' || item.id === 'bk' || item.id === 'closeMp' || item.id === 'leaveMp' || item.id === 'cancelMpReady' || item.id === 'cancelImport' || item.id === 'closeNoteCustom' || item.id === 'closeBgCustom') uiSound('back');
  else if (item.id === 'play' || item.id === 'enterGame' || item.id === 'shuffleSong' || item.id === 'shufflePick' || item.id === 'startRecord' || item.id === 'playRecorded' || item.id === 'resume' || item.id === 'rt' || item.id === 'createSong' || item.id === 'hostMp' || item.id === 'joinMp' || item.id === 'mpReadyBtn' || item.id === 'mpStartNow' || item.id === 'runImport' || item.id === 'openNoteCustom') uiSound('confirm');
  else uiSound(item.matches('#list li[data-i]') && +item.dataset.i !== si ? 'select' : 'click');
}, true);
function spec(t) {
  if (an && (!vid.paused || (mode === 'title' && !titleAudio.paused))) return an.getByteFrequencyData(bins);
  const b = Math.pow(1 - (((t / 1000) * ((sel && sel.bpm) || 100) / 60) % 1), 3);
  for (let i = 0; i < 64; i++) bins[i] = Math.max(0, 30 + (b * 140 + Math.sin(i * .7 + t / 300) * 36 + Math.sin(i * 1.9 - t / 170) * 20) * (1 - i / 90));
}

/* ---------- screens ---------- */
const show = (...ids) => document.querySelectorAll('.screen').forEach(e => e.classList.toggle('on', ids.includes(e.id)));
const WELCOME_STEPS = ['hello', 'experience', 'confirm', 'keybinds', 'calibration', 'tutorialReady', 'speed', 'direction', 'features'];
function renderWelcome() {
  const index = WELCOME_STEPS.indexOf(welcomeStep);
  document.querySelectorAll('.welcomePage').forEach(page => { page.hidden = page.dataset.welcomeStep !== welcomeStep });
  $('#welcomeProgress').textContent = `${String(index + 1).padStart(2, '0')} / ${String(WELCOME_STEPS.length).padStart(2, '0')}`;
  $('#welcomeProgressBar').style.width = `${(index + 1) / WELCOME_STEPS.length * 100}%`;
  $('#welcomeExperienceLabel').textContent = welcomeExperience === 'new' ? 'new to rhythm games' : welcomeExperience === 'some' ? 'played a little' : 'an experienced player';
  $('#welcomeKeys').textContent = cfg.keys.map(key => key.toUpperCase()).join(' · ');
  if ($('#welcomeKeysGrid')) {
    $('#welcomeKeysGrid').innerHTML = cfg.keys.map((key, lane) =>
      `<button class="welcomeKeybind${welcomeRebind === lane ? ' active' : ''}" data-welcome-bind="${lane}" style="--lane-color:${C[lane]}" aria-label="Lane ${lane + 1}, currently ${key.toUpperCase()}"><span>Lane ${lane + 1}</span><strong>${welcomeRebind === lane ? '…' : key.toUpperCase()}</strong></button>`
    ).join('');
  }
  $('#welcomeSpeed').value = cfg.speed;
  $('#welcomeSpeedValue').textContent = `${cfg.speed.toFixed(2)}×`;
  document.querySelectorAll('.speedPreview').forEach(preview => {
    preview.style.setProperty('--speed-duration', `${(2.4 / cfg.speed).toFixed(2)}s`);
    preview.classList.toggle('down', cfg.down);
    preview.classList.toggle('up', !cfg.down);
  });
  document.querySelectorAll('[data-scroll-direction]').forEach(button => {
    const active = (button.dataset.scrollDirection === 'down') === cfg.down;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}
function setWelcomeStep(step) {
  welcomeStep = step;
  renderWelcome();
  uiSound('select');
}
function advanceWelcome() {
  const next = {
    hello: 'experience',
    calibration: welcomeDoTutorial ? 'tutorialReady' : 'speed',
    speed: 'direction',
    direction: 'features'
  }[welcomeStep];
  if (next) setWelcomeStep(next);
}
document.querySelectorAll('[data-welcome-next]').forEach(button => button.addEventListener('click', advanceWelcome));
document.querySelectorAll('[data-experience]').forEach(button => button.addEventListener('click', () => {
  welcomeExperience = button.dataset.experience;
  setWelcomeStep('confirm');
}));
document.querySelectorAll('[data-tutorial-choice]').forEach(button => button.addEventListener('click', () => {
  welcomeDoTutorial = button.dataset.tutorialChoice === 'yes';
  setWelcomeStep('keybinds');
}));
$('#welcomeKeysGrid').addEventListener('click', event => {
  const button = event.target.closest('[data-welcome-bind]');
  if (!button) return;
  welcomeRebind = +button.dataset.welcomeBind;
  $('#welcomeKeybindStatus').textContent = `Press a key for lane ${welcomeRebind + 1}. Escape cancels.`;
  renderWelcome();
  uiSound('select');
});
$('#welcomeKeybindContinue').onclick = () => {
  welcomeRebind = -1;
  $('#welcomeKeybindStatus').textContent = 'Click a lane to change it.';
  save();
  setWelcomeStep('calibration');
};
$('#welcomeCalibrate').onclick = () => startCalibration(false);
$('#welcomeCalibrationContinue').onclick = () => {
  setWelcomeStep(welcomeDoTutorial ? 'tutorialReady' : 'speed');
};
$('#welcomeSpeed').oninput = event => {
  cfg.speed = +event.target.value;
  save();
  renderWelcome();
};
document.querySelectorAll('[data-scroll-direction]').forEach(button => button.addEventListener('click', () => {
  cfg.down = button.dataset.scrollDirection === 'down';
  save();
  renderWelcome();
  uiSound('confirm');
}));
function startWelcomeTutorial() {
  const song = S.find(item => (item.id && item.id.toLowerCase() === 'tutorial') || (item.title && item.title.toLowerCase() === 'tutorial'));
  if (!song) {
    $('#welcomeTutorialError').textContent = 'The tutorial chart is unavailable. Continue to your settings instead.';
    $('#welcomeTutorialError').hidden = false;
    $('#welcomeStartTutorial').innerHTML = 'continue to setup <span>↗</span>';
    $('#welcomeStartTutorial').onclick = () => setWelcomeStep('speed');
    return;
  }
  welcomeTutorialPending = true;
  setVideo(song);
  if (ctxA && ctxA.state !== 'running') ctxA.resume().catch(() => {});
  vid.muted = true; vid.volume = cfg.vol;
  vid.play().catch(error => console.error('Could not start tutorial audio:', error));
  mode = 'wait';
  wipe(() => {
    mode = 'game'; B.className = 'game'; show('game');
    setup(song, 0, null, null);
  });
}
$('#welcomeStartTutorial').onclick = startWelcomeTutorial;
function clearHeldInputs(g = G) {
  touchPointers.clear(); keyboardLanesDown.clear(); midiLanesDown.clear();
  if (g && g.hd) { g.hd[0] = g.hd[1] = g.hd[2] = g.hd[3] = 0 }
}
function buildWelcomeLessons(song) {
  const chart = (variants(song)[0].chart || []).slice().sort((a, b) => (+a[0] || 0) - (+b[0] || 0));
  const bpm = Number(song.bpm) > 0 ? Number(song.bpm) : 120;
  const beatMs = 60000 / bpm, toMs = beat => (+beat || 0) * beatMs + (song.offset || 0) + audioOffsetMs();
  const approach = APP / Math.max(.5, cfg.speed || 1);
  const firstNote = chart[0] ? toMs(chart[0][0]) : 3500;
  const firstHold = chart.find(note => (+note[2] || 0) > 0);
  const holdStart = firstHold ? toMs(firstHold[0]) : null;
  const holdDur = firstHold ? (+firstHold[2] || 0) * beatMs : 0;
  const lastNote = chart[chart.length - 1];
  const lastEnd = lastNote ? toMs((+lastNote[0] || 0) + (+lastNote[2] || 0)) : firstNote + 6000;
  const keysLabel = cfg.keys.map(key => key.toUpperCase()).join(', ');
  const touchTip = isCoarse ? ' You can also tap directly inside each lane.' : '';
  const leadStart = -Math.max(START_LEAD_IN_MS, Math.ceil(approach + 150));

  const lessons = [
    {
      at: Math.max(leadStart + 250, Math.min(800, firstNote - approach * 0.92)),
      title: 'Four lanes. Four keys.',
      copy: `Each column is a lane. Your keys are ${keysLabel} from left to right.${touchTip} No need to press anything yet—get your bearings.`
    },
    {
      at: firstNote - Math.min(540, approach * 0.5),
      title: 'Tap when they meet the line.',
      copy: `Notes travel toward the glowing strumline. Press the matching lane key as each note reaches the line.${touchTip} Clean hits build your combo.`
    }
  ];

  if (holdStart !== null && holdStart - lessons[1].at >= 700) {
    lessons.push({
      at: holdStart - Math.min(560, approach * 0.5),
      title: 'Some notes ask you to hold.',
      copy: 'For a long note, press as the head reaches the line and keep holding until the tail passes, then release.'
    });
    lessons.push({
      at: Math.min(lastEnd + 800, holdStart + holdDur + 1200),
      title: "That's the core loop.",
      copy: 'Read the lane, meet the note at the line, and hold long notes to the end. Next you can dial in scroll speed and direction.',
      finish: true
    });
  } else {
    lessons.push({
      at: Math.max(firstNote + 2500, Math.min(lastEnd + 600, firstNote + 6500)),
      title: "That's the core loop.",
      copy: 'Read the lane and tap each note as it meets the line. Next you can dial in your scroll speed and direction.',
      finish: true
    });
  }

  for (let i = 1; i < lessons.length; i++) {
    if (lessons[i].at < lessons[i - 1].at + 600) lessons[i].at = lessons[i - 1].at + 600;
  }
  return lessons;
}
function pauseForWelcomeLesson(g, lesson) {
  if (G !== g || g.state !== 'play') return;
  if (g.startLeadIn && g.startLeadInTimer) {
    clearTimeout(g.startLeadInTimer);
    g.startLeadInTimer = null;
    g.startLeadInRemaining = Math.max(0, g.startLeadInUntil - performance.now());
  }
  g.state = 'pause';
  g.intro = 1;
  clearHeldInputs(g);
  vid.pause();
  resetVideoClock(g);
  $('#welcomeLessonStep').textContent = `PAUSE ${String(g.welcomeLessonIndex).padStart(2, '0')}`;
  $('#welcomeLessonTitle').textContent = lesson.title;
  $('#welcomeLessonCopy').textContent = lesson.copy;
  $('#welcomeLessonContinue').innerHTML = lesson.finish ? 'finish intro <span>↗</span>' : 'continue <span>▸</span>';
  $('#welcomeLesson').hidden = false;
  uiSound('confirm');
}
function finishWelcomeTutorial() {
  $('#welcomeLesson').hidden = true;
  $('#pause').classList.remove('on');
  $('#results').classList.remove('on');
  clearHeldInputs(G);
  if (G) cleanupGame(G);
  G = null; welcomeTutorialPending = false;
  vid.pause(); vid.defaultPlaybackRate = 1; vid.playbackRate = 1;
  mode = 'welcome'; B.className = 'welcome'; show('welcome');
  setWelcomeStep('speed');
}
function continueWelcomeLesson() {
  const g = G;
  if (!g || g.state !== 'pause' || $('#welcomeLesson').hidden) return;
  const lesson = g.welcomeLessons[g.welcomeLessonIndex - 1];
  if (lesson && lesson.finish) { finishWelcomeTutorial(); return }
  $('#welcomeLesson').hidden = true;
  clearHeldInputs(g);
  g.resuming = true;
  const sequence = ['3', '2', '1', 'GO'], el = $('#count');
  let index = 0;
  const step = () => {
    if (G !== g || !g.resuming) return;
    el.textContent = sequence[index]; el.className = ''; void el.offsetWidth;
    el.className = 'n' + (sequence[index] === 'GO' ? ' countGo' : '');
    if (++index < sequence.length) { g.timers.push(setTimeout(step, 560)); return }
    g.timers.push(setTimeout(() => {
      if (G !== g || !g.resuming) return;
      el.textContent = ''; el.className = '';
      const resume = () => {
        if (G !== g || !g.resuming) return;
        if (g.startLeadIn) {
          const remaining = g.startLeadInRemaining;
          g.resuming = false;
          if (remaining > 0) { beginStartLeadIn(g, remaining); return }
          g.startLeadIn = false; g.startLeadInRemaining = 0; g.t = 0; g.state = 'count';
          startVideo(g);
          return;
        }
        resetVideoClock(g); g.frameNow = performance.now(); g.state = 'play'; g.resuming = false;
      };
      if (!g.vok || g.startLeadIn) { resume(); return }
      vid.play().then(resume).catch(error => {
        if (G !== g || !g.resuming) return;
        console.error('Could not resume tutorial audio:', error);
        g.vok = false; resume();
      });
    }, 380));
  };
  step();
}
$('#welcomeLessonContinue').onclick = continueWelcomeLesson;
$('#welcomeLessonSkip').onclick = finishWelcomeTutorial;
$('#welcomeFinish').onclick = () => {
  localStorage.ritmWelcomeV1 = '1';
  mode = 'transition';
  wipe(() => {
    mode = 'title'; B.className = 'title'; show('title'); startTitleAudio();
  });
};
function startFirstSession() {
  if (localStorage.ritmWelcomeV1 === '1') return false;
  if (rawCfg || Object.keys(best).length || localStorage.ritmMpBoard) {
    localStorage.ritmWelcomeV1 = '1';
    return false;
  }
  mode = 'welcome'; B.className = 'welcome'; show('welcome'); renderWelcome();
  return true;
}
const warmedStartupMedia = [];
function setLoadingProgress(done, total, status, detail) {
  const percent = total ? Math.round(done / total * 100) : 0;
  $('#loadCount').textContent = `${done} / ${total}`;
  $('#loadProgress').setAttribute('aria-valuenow', String(percent));
  $('#loadProgressBar').style.transform = `scaleX(${percent / 100})`;
  $('#loadStatus').textContent = status;
  $('#loadDetail').textContent = detail;
}
function warmMedia(media, sources) {
  return new Promise(resolve => {
    let sourceIndex = -1, timeoutId, settled = false;
    const cleanup = () => {
      clearTimeout(timeoutId);
      media.removeEventListener('canplaythrough', onReady);
      media.removeEventListener('error', onError);
    };
    const finish = ready => {
      if (settled) return;
      settled = true; cleanup();
      if (ready) media.pause();
      if (media !== titleAudio && media !== victoryAudio) {
        try { media.removeAttribute('src'); media.load() } catch (e) {}
      } else if (ready && !warmedStartupMedia.includes(media)) {
        warmedStartupMedia.push(media);
      }
      resolve(ready);
    };
    const loadNext = () => {
      clearTimeout(timeoutId);
      sourceIndex++;
      if (sourceIndex >= sources.length) { finish(false); return }
      try {
        media.src = sources[sourceIndex];
        media.load();
      } catch (error) {
        console.error(`Could not preload media "${sources[sourceIndex]}":`, error);
        loadNext();
        return;
      }
      timeoutId = setTimeout(() => {
        if (sourceIndex + 1 < sources.length) loadNext();
        else finish(false);
      }, 20000);
    };
    const onReady = () => finish(true);
    const onError = () => loadNext();
    media.preload = 'auto';
    media.addEventListener('canplaythrough', onReady);
    media.addEventListener('error', onError);
    if (media.readyState >= 4) { finish(true); return }
    loadNext();
  });
}
function createStartupMediaTask(label, sources, audioOnly) {
  const media = audioOnly ? new Audio() : document.createElement('video');
  media.muted = true;
  if (!audioOnly) media.playsInline = true;
  return { label, run: () => warmMedia(media, sources) };
}
function startupError(error) {
  console.error('Could not complete startup loading:', error);
  $('#loadStatus').textContent = 'Startup could not finish.';
  $('#loadDetail').textContent = 'Check your connection or local media files, then retry.';
  $('#loadRetry').hidden = false;
  $('#loadContinue').hidden = false;
}
function enterAfterStartup() {
  $('#loadRetry').hidden = true;
  $('#loadContinue').hidden = true;
  if (!startFirstSession()) {
    mode = 'title'; B.className = 'title'; show('title'); startTitleAudio();
  }
}
async function initializeStartup() {
  mode = 'loading'; B.className = 'loading'; show('loading');
  $('#loadRetry').hidden = true;
  $('#loadContinue').hidden = true;
  $('#loading').classList.remove('loadingComplete');
  setLoadingProgress(0, 1, 'Loading your library and audio…', 'Reading saved charts and backgrounds');
  await Promise.all([loadSavedSongs(), bgReady]);

  const tasks = [
    { label: 'title music', run: () => warmMedia(titleAudio, [titleAudio.currentSrc || titleAudio.src]) },
    { label: 'results sound', run: () => warmMedia(victoryAudio, [victoryAudio.currentSrc || victoryAudio.src]) }
  ];
  const seenMedia = new Set();
  let remoteCount = 0;
  for (const song of S) {
    const customSource = videoUrls.get(song.id);
    if (!customSource && !song.video) continue;
    if (!customSource && isLink(song.video)) { remoteCount++; continue }
    const sourceKey = (customSource || song.video).toLowerCase();
    if (seenMedia.has(sourceKey)) continue;
    seenMedia.add(sourceKey);
    tasks.push(createStartupMediaTask(
      `${song.title} audio`,
      customSource ? [customSource] : videoNames(song),
      AUDIO_EXT.test(song.video)
    ));
  }
  tasks.push({
    label: 'display fonts',
    run: async () => {
      if (!document.fonts || !document.fonts.ready) return true;
      let timeoutId;
      const ready = await Promise.race([
        document.fonts.ready.then(() => true),
        new Promise(resolve => { timeoutId = setTimeout(() => resolve(false), 8000) })
      ]);
      clearTimeout(timeoutId);
      return ready;
    }
  });

  let nextTask = 0, completed = 0;
  const failures = [];
  const update = label => setLoadingProgress(completed, tasks.length, 'Preparing audio and visuals…', label);
  update(`0 local audio files ready · ${tasks.length} startup assets`);
  if (remoteCount) $('#loadRemoteNote').textContent = `${remoteCount} online track${remoteCount === 1 ? '' : 's'} will load when selected.`;
  else $('#loadRemoteNote').textContent = 'All local tracks are being checked for playback readiness.';
  const worker = async () => {
    while (nextTask < tasks.length) {
      const task = tasks[nextTask++];
      update(`Loading ${task.label}`);
      let ready = false;
      try { ready = await task.run() }
      catch (error) { console.error(`Could not preload ${task.label}:`, error) }
      completed++;
      if (!ready) failures.push(task.label);
      update(`${completed} of ${tasks.length} startup assets checked`);
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, tasks.length) }, worker));
  $('#loading').classList.add('loadingComplete');
  setLoadingProgress(
    tasks.length,
    tasks.length,
    failures.length ? `${tasks.length - failures.length} ready · ${failures.length} could not preload.` : 'Everything is ready.',
    failures.length ? `Unavailable: ${failures.slice(0, 3).join(', ')}${failures.length > 3 ? '…' : ''}. These assets will retry when selected.` : 'Local audio, saved charts, and display assets are ready.'
  );
  if (failures.length) {
    $('#loadRetry').hidden = false;
    $('#loadContinue').hidden = false;
    return;
  }
  await new Promise(resolve => setTimeout(resolve, 450));
  enterAfterStartup();
}
$('#loadRetry').onclick = () => initializeStartup().catch(startupError);
$('#loadContinue').onclick = enterAfterStartup;
function wipe(fn) { const w = $('#wipe'); w.className = 'in'; setTimeout(() => { fn(); w.className = 'out' }, 520); setTimeout(() => w.className = '', 1100) }
function enterMainMenu() {
  if (mode !== 'title') return;
  mode = 'transition';
  $('#title').classList.add('launching');
  const startVolume = titleAudio.volume, startedAt = performance.now();
  const fade = now => {
    const p = Math.min(1, (now - startedAt) / 500);
    titleAudio.volume = startVolume * (1 - p);
    if (p < 1) requestAnimationFrame(fade);
  };
  requestAnimationFrame(fade);
  wipe(() => {
    stopTitleAudio();
    mode = 'home'; B.className = 'home'; $('#title').classList.remove('launching');
    show('home'); syncMpBadge(); preview();
  });
}
$('#enterGame').onclick = enterMainMenu;
$('#titleSettings').onclick = () => $('#openSet').onclick();
$('#titleMp').onclick = openMpModal;
function backToTitle() {
  if (mode !== 'home') return;
  mode = 'transition'; clearTimeout(pt);
  wipe(() => {
    vid.pause(); vid.loop = false; hideHomeBg(); $('#practicePanel').hidden = true;
    mode = 'title'; B.className = 'title'; show('title'); syncMpBadge(); startTitleAudio();
  });
}
$('#backTitle').onclick = backToTitle;
$('#startCalibration').onclick = () => startCalibration(true);

/* ---------- home ---------- */
function renderList() {
  const q = $('#q').value.trim().toLowerCase();
  view = S.filter(s => (s.title + ' ' + s.artist).toLowerCase().includes(q));
  $('#list').innerHTML = view.length ? view.map((s, i) => `<li data-i="${i}" tabindex="0"><b>${pad(i + 1)}</b><div><strong>${s.title}</strong><small>${s.artist} · ${s.bpm} BPM</small>${vtag(s)}</div><span class="pips">${[0, 1, 2, 3, 4].map(k => `<i class="${k < s.difficulty ? 'on' : ''}"></i>`).join('')}</span></li>`).join('') : '<li class="none">nothing in the crate.</li>';
  if (view.length) pick(0); else { sel = null; $('#info').innerHTML = '' }
}
function pick(i) {
  if (!view.length) return; si = (i + view.length) % view.length; sel = view[si];
  [...$('#list').children].forEach((e, j) => e.classList.toggle('sel', j === si));
  $('#list').children[si].scrollIntoView({ block: 'center', behavior: 'smooth' });
  const b = best[bestKey(sel, varIdx(sel))];
  const em = extractedMedia.get(sel.id);
  const playLabel = mp.role === 'guest'
    ? (mp.requestedSong && mp.requestedSong.id === sel.id ? 'request sent' : 'request')
    : 'play';
  $('#info').innerHTML = `<h3>${sel.title}</h3><p>${sel.artist} — ${sel.bpm} BPM</p>${varChips(sel)}<p class="chartStats">${variationStats(sel)}</p><div class="infoActions"><button class="go" id="play">${playLabel} <span>▸</span></button>${mpActive() ? '' : '<button class="pracBtn" id="practiceBtn" title="Practice with modifiers">practice</button>'}<button class="var shuffleBtn" id="shufflePick" title="Play random song & variant">shuffle ⇄</button>${sel.local ? '<button class="var" id="editSelectedSong">edit chart</button>' : ''}${em ? `<a class="var impDlBtn" href="${em.url}" download="${em.name}" title="Download extracted music">download ${em.name}</a>` : ''}${b ? `<span class="best">best ${b.score.toLocaleString()} · ${b.rank}</span>` : ''}</div>`;
  $('#play').onclick = play;
  const prBtn = $('#practiceBtn'); if (prBtn) prBtn.onclick = playPractice;
  $('#shufflePick').onclick = shufflePlay;
  const editBtn = $('#editSelectedSong'); if (editBtn) editBtn.onclick = () => openChartEditor(sel);
  $('#info').querySelectorAll('.var[data-v]').forEach(btn => btn.onclick = () => {
    const n = btn.dataset.v; cfg.vars[sel.id] = +n; save(); syncVtag(); pick(si);
    const again = $(`#info .var[data-v="${n}"]`); if (again) again.focus();
  });
  renderMpBoard(); clearTimeout(pt); pt = setTimeout(preview, 260);
}
function preview() {
  if (mode !== 'home') return;
  if (!sel) { hideHomeBg(); return }
  const previewSong = sel;
  if (!sel.video && !videoUrls.has(sel.id)) {
    vLoad = null;
    vid.pause();
    vid.onloadedmetadata = null;
    vid.onerror = null;
    if (activeBlobUrl) { URL.revokeObjectURL(activeBlobUrl); activeBlobUrl = null }
    vid.removeAttribute('src');
    vid.load();
    hideHomeBg();
    return;
  }
  setVideo(sel, detail => {
    if (mode !== 'home' || sel !== previewSong) return;
    showHomeBg(false);
    const hint = location.protocol === 'file:' ? 'Run the app on a local server; file:// may block video.' : 'Check the vids/ file name (exact case), and re-encode to H.264/AAC mp4 if other devices cannot play it.';
    $('#info').insertAdjacentHTML('beforeend', `<p class="recordError">Video could not load (${detail}). ${hint}</p>`);
  });
  if (isAudioOnly(sel)) syncHomeBg();
  else hideHomeBg();
  vid.loop = true; vid.muted = !mediaUnlocked; vid.volume = cfg.vol * .55;
  vid.onerror = null;
  vid.onloadedmetadata = () => {
    if (mode === 'home' && sel === previewSong) {
      if (vid.videoWidth === 0) showHomeBg(false);
      else hideHomeBg();
    }
    vid.currentTime = previewSong.preview < vid.duration - 8 ? previewSong.preview : 0;
  };
  vid.play().catch(() => {});
}
$('#q').oninput = renderList;
$('#list').onclick = e => {
  if (e.target.closest('.vtag')) { const row = e.target.closest('li[data-i]'); if (+row.dataset.i !== si) pick(+row.dataset.i); cycleVar(); return }
  const li = e.target.closest('li[data-i]'); if (!li) return; +li.dataset.i === si ? play() : pick(+li.dataset.i) };
function play() {
  if (!sel || mode !== 'home') return;
  if (mp.role === 'guest') {
    if (!mpActive()) {
      openMpModal();
      $('#mpStatus').textContent = 'Reconnect to the host before requesting a song.';
      return;
    }
    mp.requestedSong = { id: sel.id, title: sel.title };
    mpSend({ type: 'mp_request', id: sel.id, title: sel.title, artist: sel.artist });
    updateMpLobbyUI();
    pick(si);
    return;
  }
  if (mpActive()) {
    const vs = variants(sel);
    const hostVi = varIdx(sel);
    const guestVi = vs.length > 1 ? (hostVi + 1) % vs.length : 0;
    const shareSong = {
      id: sel.id, title: sel.title, artist: sel.artist, bpm: sel.bpm,
      offset: sel.offset || 0, difficulty: sel.difficulty, preview: sel.preview || 0,
      video: sel.video, color: sel.color,
      ...(sel.variations ? { variations: sel.variations } : { chart: sel.chart })
    };
    mpSend({ type: 'mp_song', song: shareSong, hostVi, guestVi });
    if (mp.request && (mp.request.id === sel.id || mp.request.title.toLowerCase() === sel.title.toLowerCase())) {
      mp.request = null;
      updateMpRequestUI();
      syncMpBadge();
    }
    openMpReady(sel, hostVi, guestVi);
    return;
  }
  // Start media in the user's tap gesture so mobile browsers allow audible playback after the count-in.
  setVideo(sel); if (ctxA && ctxA.state !== 'running') ctxA.resume().catch(() => {});
  vid.muted = true; vid.volume = cfg.vol; vid.play().catch(error => console.error('Could not start song video:', error));
  const prac = practiceNext ? newPractice() : null;
  mode = 'wait'; wipe(() => { mode = 'game'; B.className = 'game'; show('game'); setup(sel, varIdx(sel), null, prac) })
}
function shufflePlay() {
  if (mode !== 'home') return;
  const pool = view.length ? view : S;
  if (!pool.length) return;
  let idx = Math.floor(Math.random() * pool.length);
  if (pool.length > 1 && pool[idx] === sel && variants(sel).length < 2) {
    idx = (idx + 1 + Math.floor(Math.random() * (pool.length - 1))) % pool.length;
  }
  const song = pool[idx], vs = variants(song);
  if (vs.length > 1) {
    let vi = Math.floor(Math.random() * vs.length);
    if (song === sel && vi === varIdx(song)) vi = (vi + 1) % vs.length;
    cfg.vars[song.id] = vi;
    save();
  }
  pick(idx);
  syncVtag();
  play();
}

function cleanupGame(g) {
  clearInterval(fadeTimer); fadeTimer = null;
  clearHeldInputs(g);
  const cnt = $('#count'); if (cnt) { cnt.textContent = ''; cnt.className = '' }
  vid.onended = null; vid.onloadedmetadata = null;
  P.length = 0; noteViz.fill(0); vizActive = false;
  if (!g) return;
  clearTimeout(g.resumeTimer);
  if (g.cleanupStart) g.cleanupStart();
  if (g.cleanupResults) g.cleanupResults();
  if (g.timers) { g.timers.forEach(clearTimeout); g.timers.length = 0 }
}
function home() { stopVictoryAudio(); cleanupGame(G); G = null; $('#practicePanel').hidden = true; vid.defaultPlaybackRate = 1; vid.playbackRate = 1; vid.classList.remove('audioOnly'); bgEl.style.transform = ''; $('#mpHud').hidden = true; mode = 'home'; B.className = 'home'; show('home'); syncMpBadge(); preview() }

/* ---------- chart recorder ---------- */
// ---------- chart import: .fnfc, FNF .json (classic / Psych / v-slice), osu!mania .osu / .osz ----------
let importData = null;
async function unzip(buf) {
  const u8 = new Uint8Array(buf), dv = new DataView(buf), td = new TextDecoder(), out = {};
  let e = u8.length - 22;
  while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('That file is not a valid zip archive.');
  let p = dv.getUint32(e + 16, true);
  for (let i = 0, count = dv.getUint16(e + 10, true); i < count && dv.getUint32(p, true) === 0x02014b50; i++) {
    const method = dv.getUint16(p + 10, true), size = dv.getUint32(p + 20, true), nameLen = dv.getUint16(p + 28, true), extraLen = dv.getUint16(p + 30, true), commentLen = dv.getUint16(p + 32, true), local = dv.getUint32(p + 42, true);
    const name = td.decode(u8.subarray(p + 46, p + 46 + nameLen));
    p += 46 + nameLen + extraLen + commentLen;
    if (name.endsWith('/')) continue;
    const start = local + 30 + dv.getUint16(local + 26, true) + dv.getUint16(local + 28, true), raw = u8.subarray(start, start + size);
    out[name] = async () => {
      if (method === 0) return raw;
      if (method !== 8) throw new Error(`Unsupported zip compression in ${name}.`);
      if (typeof DecompressionStream !== 'function') throw new Error('This browser cannot unzip files. Please update it.');
      return new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    };
  }
  return out;
}
const textOf = u8 => new TextDecoder().decode(u8);
function ritmChartData(data, base) {
  if (!data || !['ritm-chart', 'ritm'].includes(data.format) || data.version !== 1) {
    throw new Error('That is not a supported Ritm chart file.');
  }
  const song = data.song || data, bpm = Number(song.bpm), rawVars = song.variations || [{ name: 'Main', chart: song.chart }];
  if (!Number.isFinite(bpm) || bpm < 1 || bpm > 400 || !Array.isArray(rawVars) || !rawVars.length) {
    throw new Error('The Ritm chart has invalid song metadata or no variations.');
  }
  const vars = rawVars.map((v, i) => {
    if (!v || !Array.isArray(v.chart)) throw new Error(`Variation ${i + 1} has no chart data.`);
    const notes = v.chart.map(n => {
      if (!Array.isArray(n) || !Number.isFinite(+n[0]) || +n[0] < 0 || !Number.isInteger(+n[1]) || +n[1] < 0 || +n[1] > 3 || !Number.isFinite(+(n[2] || 0)) || +(n[2] || 0) < 0) {
        throw new Error(`Variation ${i + 1} contains an invalid note.`);
      }
      return [+n[0] * 60000 / bpm, +n[1], +(n[2] || 0) * 60000 / bpm];
    });
    return { name: cleanText(v.name) || `Variation ${i + 1}`, notes };
  });
  return {
    format: 'ritm',
    title: cleanText(song.title) || base, artist: cleanText(song.artist) || '', bpm,
    offset: Number.isFinite(+song.offset) ? +song.offset : 0,
    video: typeof song.video === 'string' ? song.video : '',
    sets: { 'Ritm chart': vars }
  };
}
function vsliceSets(chart, meta, base) {
  const sets = {}, all = chart.notes || {};
  for (const diff of Object.keys(all)) {
    const bf = [], enemy = [];
    for (const n of all[diff]) { const d = n.d | 0; if (d < 0) continue; (d % 8 < 4 ? bf : enemy).push([+n.t, d % 4, +n.l || 0]) }
    sets[diff] = [{ name: 'BF', notes: bf }, { name: 'Enemy', notes: enemy }];
  }
  const change = meta && meta.timeChanges && meta.timeChanges[0];
  return { title: (meta && meta.songName) || base, artist: (meta && meta.artist) || '', bpm: (change && change.bpm) || 120, sets };
}
function classicSets(json, base) {
  const song = json.song && typeof json.song === 'object' ? json.song : json;
  if (!Array.isArray(song.notes)) throw new Error('This .json is not a Friday Night Funkin chart.');
  const bf = [], enemy = [];
  for (const section of song.notes) for (const n of section.sectionNotes || []) {
    const d = n[1] | 0; if (d < 0) continue;
    ((d % 8 < 4) === !!section.mustHitSection ? bf : enemy).push([+n[0], d % 4, Math.max(0, +n[2] || 0)]);
  }
  return { title: typeof song.song === 'string' ? song.song : base, artist: '', bpm: song.bpm || 120, sets: { default: [{ name: 'BF', notes: bf }, { name: 'Enemy', notes: enemy }] } };
}
function osuMap(text) {
  const info = {}, hits = [], points = []; let section = '';
  for (let line of text.split(/\r?\n/)) {
    line = line.trim(); if (!line || line.startsWith('//')) continue;
    if (line[0] === '[') { section = line.slice(1, line.indexOf(']')); continue }
    if (section === 'HitObjects') hits.push(line);
    else if (section === 'TimingPoints') points.push(line);
    else { const i = line.indexOf(':'); if (i > 0) info[line.slice(0, i).trim()] = line.slice(i + 1).trim() }
  }
  if (info.Mode !== '3') throw new Error('Only osu!mania maps (mode 3) can be imported.');
  const keys = Math.max(1, Math.round(+info.CircleSize || 4)), notes = [];
  for (const line of hits) {
    const p = line.split(','), x = +p[0], t = +p[2], type = +p[3];
    if (!(t >= 0)) continue;
    const col = Math.max(0, Math.min(keys - 1, Math.floor(x * keys / 512))), end = type & 128 ? parseFloat(p[5]) : 0;
    notes.push([t, Math.floor(col * 4 / keys), end > t ? end - t : 0]);
  }
  const red = points.map(l => l.split(',')).find(p => (p[6] === undefined || p[6].trim() === '1') && +p[1] > 0);
  return { title: info.Title, artist: info.Artist, version: info.Version, audio: info.AudioFilename, bpm: red ? Math.round(60000 / +red[1] * 100) / 100 : 120, notes };
}
async function osuResult(maps, base, zip, names) {
  const first = maps[0], used = new Set();
  const list = maps.map((m, i) => { let name = cleanText(m.version) || (i ? `Variation ${i + 1}` : 'Main'); while (used.has(name)) name += '+'; used.add(name); return { name, notes: m.notes } });
  let audio = null, mp3Audio = null, mp4Audio = null;
  if (zip) {
    const want = (first.audio || '').trim().toLowerCase();
    const audioKey = names.find(n => !n.endsWith('/') && n.toLowerCase().split('/').pop() === want);
    const mp3Key = audioKey && /\.mp3$/i.test(audioKey) ? audioKey : names.find(n => /\.mp3$/i.test(n));
    const mp4Key = names.find(n => /\.mp4$/i.test(n));
    const toFile = async key => new File([await zip[key]()], key.split('/').pop(), { type: MIME[key.split('.').pop().toLowerCase()] || 'audio/mpeg' });
    if (mp3Key) mp3Audio = await toFile(mp3Key);
    if (mp4Key) mp4Audio = await toFile(mp4Key);
    audio = mp4Audio || (audioKey ? (audioKey === mp3Key ? mp3Audio : await toFile(audioKey)) : mp3Audio);
    if (!audio) {
      const key = names.find(n => /\.(mp3|ogg|wav|m4a|mp4|webm)$/i.test(n));
      if (key) audio = await toFile(key);
    }
  }
  return { title: first.title || base, artist: first.artist || '', bpm: first.bpm, sets: { default: list }, audio, mp3Audio, mp4Audio };
}
async function parseChartFile(file) {
  const ext = file.name.split('.').pop().toLowerCase(), base = file.name.replace(/\.[^.]+$/, '');
  if (ext === 'ritm') return ritmChartData(JSON.parse(textOf(await file.arrayBuffer())), base);
  if (ext === 'json') {
    const json = JSON.parse(textOf(await file.arrayBuffer()));
    if (json.notes && !Array.isArray(json.notes) && typeof json.notes === 'object') return vsliceSets(json, null, base.replace(/-chart.*$/i, ''));
    if (json.timeChanges && !json.notes) throw new Error('That looks like a metadata file. Import the chart (.fnfc or *-chart.json) instead.');
    return classicSets(json, base);
  }
  if (ext === 'osu') return osuResult([osuMap(textOf(await file.arrayBuffer()))], base, null, []);
  if (ext === 'fnfc' || ext === 'osz' || ext === 'zip') {
    const zip = await unzip(await file.arrayBuffer()), names = Object.keys(zip), osus = names.filter(n => /\.osu$/i.test(n));
    if (osus.length) {
      const maps = [];
      for (const n of osus) { try { maps.push(osuMap(textOf(await zip[n]()))) } catch (error) { console.error(`Skipped ${n}:`, error) } }
      if (!maps.length) throw new Error('No osu!mania maps found in that archive.');
      return osuResult(maps, base, zip, names);
    }
    const chartName = names.find(n => /-chart\.json$/i.test(n)) || names.find(n => /chart[^/]*\.json$/i.test(n));
    if (!chartName) throw new Error('No chart .json found inside that archive.');
    const metaName = names.find(n => /-metadata\.json$/i.test(n)) || names.find(n => /metadata[^/]*\.json$/i.test(n));
    const read = async n => JSON.parse(textOf(await zip[n]()));
    const res = vsliceSets(await read(chartName), metaName ? await read(metaName) : null, base);
    const mediaNames = names.filter(n => /\.(mp3|ogg|wav|m4a|mp4|webm)$/i.test(n));
    const mediaKey = mediaNames.find(n => /inst/i.test(n)) || mediaNames.find(n => !/voices/i.test(n)) || mediaNames[0];
    if (mediaKey) {
      res.audio = new File([await zip[mediaKey]()], mediaKey.split('/').pop(), { type: MIME[mediaKey.split('.').pop().toLowerCase()] || 'audio/ogg' });
    }
    return res;
  }
  throw new Error('Unsupported file type. Use .ritm, .fnfc, .json, .osu or .osz.');
}
function toBeats(notes, bpm) {
  const k = bpm / 60000, last = [-1e9, -1e9, -1e9, -1e9], out = [];
  for (const [t, lane, len] of notes.slice().sort((a, b) => a[0] - b[0])) {
    if (!(t >= 0) || t - last[lane] < 15) continue;
    const hold = len >= 90;
    last[lane] = hold ? t + len : t;
    out.push(hold ? [+(t * k).toFixed(3), lane, +(len * k).toFixed(3)] : [+(t * k).toFixed(3), lane]);
  }
  return out;
}
function rateChart(chart, bpm) {
  if (!chart.length) return 1;
  const nps = chart.length / Math.max(10, chart[chart.length - 1][0] * 60 / bpm);
  return nps < 2 ? 1 : nps < 3.5 ? 2 : nps < 5 ? 3 : nps < 7 ? 4 : 5;
}
function songJs(s) {
  return `(window.RITM = window.RITM || { songs: [] }).songs.push({\n` +
    `  id: ${JSON.stringify(s.id)}, title: ${JSON.stringify(s.title)}, artist: ${JSON.stringify(s.artist)},\n` +
    `  bpm: ${s.bpm}, offset: 0, difficulty: ${s.difficulty}, preview: 0,\n` +
    `  video: ${JSON.stringify(s.video)}, color: ${JSON.stringify(s.color)}, ${s.variations ? `variations: ${JSON.stringify(s.variations)}` : `chart: ${JSON.stringify(s.chart)}`}\n` +
    `});`;
}
function showImpInfo() {
  const d = importData; if (!d) return;
  const set = d.sets[Object.keys(d.sets)[+$('#impDiff').value]] || [];
  $('#impInfo').textContent = 'Variations: ' + set.map(v => `${v.name} (${v.notes.length} notes)`).join(', ');
}
const extractedMedia = new Map();
let practiceNext = false;
/* ---------- saved songs (IndexedDB) ---------- */
const songDbP = new Promise(res => {
  try {
    const rq = indexedDB.open('ritmSongs', 1);
    rq.onupgradeneeded = () => rq.result.createObjectStore('songs', { keyPath: 'id' });
    rq.onsuccess = () => res(rq.result);
    rq.onerror = () => res(null);
  } catch (e) { res(null) }
});
async function songTx(kind, fn) {
  const db = await songDbP; if (!db) throw new Error('IndexedDB unavailable');
  return new Promise((res, rej) => {
    const tx = db.transaction('songs', kind); let req;
    try { req = fn(tx.objectStore('songs')) } catch (e) { rej(e); return }
    tx.oncomplete = () => res(req && req.result);
    tx.onerror = tx.onabort = () => rej(tx.error);
  });
}
async function persistSong(song, file) {
  song.local = true;
  const rec = { id: song.id, song: JSON.parse(JSON.stringify(song)), blob: file || null, mediaName: file && file.name ? file.name : '', savedAt: Date.now() };
  try {
    await songTx('readwrite', st => st.put(rec));
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    return true;
  } catch (error) { console.error('Could not save song to IndexedDB:', error); return false }
}
function refreshCrate() {
  const keep = sel; renderList();
  if (keep && mode === 'home') { const i = view.indexOf(keep); if (i > 0) pick(i) }
}
async function loadSavedSongs() {
  try {
    const rows = await songTx('readonly', st => st.getAll());
    let added = 0;
    for (const row of rows || []) {
      if (!row || !row.song || !row.id || S.some(x => x.id === row.id)) continue;
      const song = row.song; song.local = true;
      if (row.blob) videoUrls.set(song.id, URL.createObjectURL(row.blob));
      S.push(song); added++;
    }
    if (added) refreshCrate();
  } catch (error) { console.error('Could not load saved songs:', error) }
}
async function installSong(song, file) {
  if (!S.some(x => x.id === song.id)) {
    if (file) videoUrls.set(song.id, URL.createObjectURL(file));
    S.push(song);
  }
  await persistSong(song, file);
  refreshCrate();
}
async function removeSong(id) {
  const i = S.findIndex(x => x.id === id && x.local); if (i < 0) return;
  const url = videoUrls.get(id);
  if (url && url.startsWith('blob:')) { if (activeBlobUrl === url) activeBlobUrl = null; URL.revokeObjectURL(url) }
  videoUrls.delete(id); extractedMedia.delete(id); S.splice(i, 1);
  try { await songTx('readwrite', st => st.delete(id)) } catch (error) { console.error('Could not delete saved song:', error) }
  refreshCrate(); renderLibrary();
}
function renderLibrary() {
  const el = $('#libList'); if (!el) return;
  const mine = S.filter(s => s.local);
  el.innerHTML = mine.length
    ? mine.map(s => '<div class="libRow" data-id="' + s.id + '"><div><strong>' + s.title + '</strong><small>' + s.artist + ' \u00b7 ' + s.bpm + ' BPM' + (variants(s).length > 1 ? ' \u00b7 ' + variants(s).length + ' variations' : '') + '</small></div><div class="libBtns"><button type="button" class="var" data-act="edit">edit</button><button type="button" class="var" data-act="show">show</button><button type="button" class="var" data-act="del">remove</button></div></div>').join('')
    : '<p class="recordHint">Nothing saved yet. Imported, recorded and party-received songs appear here and stay on this device.</p>';
}
function openLibrary() { renderLibrary(); $('#libraryModal').classList.add('on') }
function closeLibrary() { $('#libraryModal').classList.remove('on') }
$('#closeLibrary').onclick = closeLibrary;
$('#libList').onclick = e => {
  const b = e.target.closest('[data-act]'), row = e.target.closest('.libRow'); if (!b || !row) return;
  const id = row.dataset.id;
  if (b.dataset.act === 'del') { removeSong(id); return }
  const song = S.find(x => x.id === id); if (!song) return;
  if (b.dataset.act === 'edit') { closeLibrary(); openChartEditor(song); return }
  closeLibrary(); $('#q').value = ''; renderList();
  const i = view.indexOf(song); if (i >= 0) pick(i);
};
function revokeUnusedImportAudio() {
  if (importData && importData.audioUrl && !importData.audioUrlUsed) {
    URL.revokeObjectURL(importData.audioUrl);
    importData.audioUrl = null;
  }
}
function openImporter() {
  revokeUnusedImportAudio();
  mode = 'recordSetup'; recording = null; importData = null; vid.pause();
  $('#impFile').value = ''; $('#impMedia').value = ''; $('#impLink').value = ''; $('#impError').textContent = '';
  $('#impFields').hidden = true; $('#impEmbeddedBox').hidden = true; $('#impMediaWrap').hidden = false; $('#impMediaNote').textContent = ''; $('#impUseMp3').hidden = true;
  $('#recordSetup').hidden = true; $('#recordStage').hidden = true; $('#recordChoice').hidden = true; $('#recordExport').hidden = true; $('#importSetup').hidden = false;
  show('recorder');
}

$('#cancelImport').onclick = () => closeRecorder();
$('#impDiff').onchange = showImpInfo;
$('#impToggleCustomMedia').onclick = () => {
  const wrap = $('#impMediaWrap');
  wrap.hidden = !wrap.hidden;
  $('#impToggleCustomMedia').textContent = wrap.hidden ? 'replace music (optional)' : 'hide upload options';
};
$('#impUseMp3').onclick = () => {
  const d = importData;
  if (!d || !d.mp3Audio || !d.mp4Audio) return;
  if (d.audioUrl && !d.audioUrlUsed) URL.revokeObjectURL(d.audioUrl);
  d.audio = d.audio === d.mp4Audio ? d.mp3Audio : d.mp4Audio;
  d.audioUrl = URL.createObjectURL(d.audio);
  d.audioUrlUsed = false;
  $('#impEmbeddedName').textContent = d.audio.name;
  const dl = $('#impDownloadAudio');
  dl.href = d.audioUrl; dl.download = d.audio.name; dl.textContent = `download ${d.audio.name}`;
  $('#impMediaNote').textContent = `(optional — using embedded ${d.audio.name})`;
  $('#impUseMp3').textContent = d.audio === d.mp4Audio ? 'use MP3 instead' : 'use MP4 instead';
};
$('#impFile').onchange = async () => {
  revokeUnusedImportAudio();
  const file = $('#impFile').files[0]; importData = null; $('#impFields').hidden = true; $('#impEmbeddedBox').hidden = true; $('#impMediaWrap').hidden = false; $('#impError').textContent = ''; $('#impUseMp3').hidden = true;
  if (!file) return;
  try {
    const d = importData = await parseChartFile(file), names = Object.keys(d.sets);
    $('#impTitle').value = cleanText(d.title) || 'Imported song'; $('#impArtist').value = cleanText(d.artist) || 'Unknown artist'; $('#impBpm').value = Math.round(d.bpm * 100) / 100;
    $('#impLink').value = isLink(d.video) ? d.video : '';
    $('#impDiff').innerHTML = names.map((name, i) => `<option value="${i}">${cleanText(name)}</option>`).join('');
    $('#impDiff').value = String(Math.max(0, names.indexOf(['hard', 'normal', 'default'].find(x => names.includes(x)) || names[0])));
    if (d.audio) {
      d.audioUrl = URL.createObjectURL(d.audio);
      $('#impEmbeddedName').textContent = d.audio.name;
      const dl = $('#impDownloadAudio');
      dl.href = d.audioUrl; dl.download = d.audio.name; dl.textContent = `download ${d.audio.name}`;
      $('#impUseMp3').hidden = !(d.mp3Audio && d.mp4Audio);
      $('#impUseMp3').textContent = d.audio === d.mp4Audio ? 'use MP3 instead' : 'use MP4 instead';
      $('#impEmbeddedBox').hidden = false;
      $('#impMediaWrap').hidden = true;
      $('#impToggleCustomMedia').textContent = 'replace music (optional)';
      $('#impMediaNote').textContent = `(optional — using embedded ${d.audio.name})`;
    } else {
      $('#impEmbeddedBox').hidden = true;
      $('#impMediaWrap').hidden = false;
      $('#impMediaNote').textContent = '(required unless you paste a link below)';
    }
    showImpInfo(); $('#impFields').hidden = false;
  } catch (error) {
    $('#impError').textContent = error.message || 'Could not read that chart.';
    console.error('Chart import failed:', error);
  }
};
$('#runImport').onclick = () => {
  const d = importData, err = m => { $('#impError').textContent = m };
  if (!d) return err('Choose a chart file first.');
  const title = cleanText($('#impTitle').value) || 'Imported song', artist = cleanText($('#impArtist').value) || 'Unknown artist', bpm = Number($('#impBpm').value);
  if (!Number.isFinite(bpm) || bpm < 1 || bpm > 400) return err('BPM must be between 1 and 400.');
  const customFile = $('#impMedia').files[0];
  const link = $('#impLink').value.trim(), hasLink = isLink(link), media = customFile || d.audio;
  if (link && !hasLink) return err('The video link must start with http:// or https://');
  if (!media && !hasLink) return err('Choose the song audio/video file or paste a video link.');
  const names = Object.keys(d.sets), set = d.sets[names[+$('#impDiff').value]] || d.sets[names[0]];
  const variations = set.map(v => ({
    name: v.name,
    chart: d.format === 'ritm'
      ? v.notes.map(([t, lane, len]) => [+(t * bpm / 60000).toFixed(3), lane, +(len * bpm / 60000).toFixed(3)])
      : toBeats(v.notes, bpm)
  })).filter(v => v.chart.length);
  if (!variations.length) return err('No playable notes were found in that chart.');
  const usingEmbedded = !!(media && d.audio && media === d.audio && !hasLink);
  let url = null;
  if (usingEmbedded && d.audioUrl) {
    url = d.audioUrl;
    d.audioUrlUsed = true;
  } else if (media) {
    url = URL.createObjectURL(media);
  }
  const id = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'song'}-${Date.now()}`;
  const song = { id, title, artist, bpm, offset: Number.isFinite(d.offset) ? d.offset : 0, difficulty: rateChart(variations[0].chart, bpm), preview: 0, video: hasLink ? link : media.name, color: C[S.length % 4] };
  if (variations.length > 1) song.variations = variations; else song.chart = variations[0].chart;
  if (url) videoUrls.set(id, url);
  persistSong(song, media || null);
  if (usingEmbedded && url) extractedMedia.set(id, { url, name: media.name });
  S.push(song); $('#q').value = ''; renderList();
  recording = { song, url };
  $('#songCode').value = songJs(song); $('#copyStatus').textContent = '';
  const dl = $('#mediaDl'); dl.hidden = !usingEmbedded;
  if (!dl.hidden) { dl.href = url; dl.download = media.name; dl.textContent = `download ${media.name} (save to vids/)` }
  $('#importSetup').hidden = true; $('#recordExport').hidden = false;
};

function openRecorder() {
  mode = 'recordSetup'; recording = null;
  vid.pause();
  $('#songVideo').value = ''; $('#recordError').textContent = ''; $('#copyStatus').textContent = '';
  $('#recordSetup').hidden = false; $('#recordStage').hidden = true; $('#recordExport').hidden = true; $('#recordChoice').hidden = true; $('#importSetup').hidden = true; $('#songLink').value = '';
  show('recorder');
}
function openCreateChoice() { $('#createChoice').classList.add('on') }
function closeCreateChoice() { $('#createChoice').classList.remove('on') }
$('#createSong').onclick = openCreateChoice;
$('#closeCreateChoice').onclick = closeCreateChoice;
$('#chooseImport').onclick = () => { closeCreateChoice(); openImporter() };
$('#chooseEditor').onclick = () => { closeCreateChoice(); openChartEditor() };
$('#chooseRecord').onclick = () => { closeCreateChoice(); openChartEditor(null, true) };
$('#chooseBrowse').onclick = () => { closeCreateChoice(); openLibrary() };
$('#startRecord').onclick = () => {
  const file = $('#songVideo').files[0], bpm = Number($('#songBpm').value);
  const title = $('#songTitle').value.trim(), artist = $('#songArtist').value.trim();
  if (!file || !title || !artist || !Number.isFinite(bpm) || bpm < 1 || bpm > 400) {
    $('#recordError').textContent = 'Enter a title, artist, BPM from 1 to 400, and choose a video.';
    return;
  }
  const url = URL.createObjectURL(file);
  const r = recording = { file, url, bpm, title, artist, chart: [], variations: [], varName: 'Main', link: isLink($('#songLink').value.trim()) ? $('#songLink').value.trim() : '', active: false, started: false };
  vLoad = null; vid.pause(); loadSrc(url); vid.loop = false; vid.muted = true; vid.volume = cfg.vol;
  vid.onerror = () => {
    if (recording === r) $('#recordStatus').textContent = 'Video could not load. Check its format and browser support.';
    console.error(`Could not load recording video: ${vid.currentSrc}`);
  };
  $('#recordSetup').hidden = true; $('#recordStage').hidden = false; $('#recordExport').hidden = true; $('#recordChoice').hidden = true; $('#recordStage h2').textContent = 'play your chart';
  $('#recordLanes').innerHTML = cfg.keys.map((key, lane) => `<button class="recordLane" data-lane="${lane}" style="--c:${C[lane]}">${key.toUpperCase()}</button>`).join('');
  $('#recordCount').textContent = '0 notes recorded'; $('#recordStatus').textContent = 'Starting video…';
  renderRecordedNotes();
  mode = 'record'; B.className = 'game'; show('recorder');
  vid.onended = finishRecording;
  const startPlayback = () => {
    if (recording !== r || r.started) return;
    r.started = true;
    vid.play().then(() => {
      if (recording === r) {
        r.active = true; vid.muted = false;
        $('#recordStatus').textContent = 'Recording — tap a lane, or hold it to record a hold note.';
      }
    }).catch(error => {
      $('#recordStatus').textContent = 'Video could not play. Check the video file and browser support.';
      console.error('Could not play selected recording video:', error);
    });
  };
  // Call play in the file-picker button gesture. Waiting for metadata first is
  // rejected by iOS Safari's media activation rules.
  startPlayback();
};
function recordNote(lane, durationBeats = 0, startBeat = null) {
  if (!recording || !recording.active) return;
  const beat = startBeat === null ? +(mediaClockMs() * recording.bpm / 60000).toFixed(3) : startBeat;
  const length = +durationBeats.toFixed(3);
  recording.chart.push(length >= .05 ? [beat, lane, length] : [beat, lane]);
  $('#recordCount').textContent = `${recording.chart.length} note${recording.chart.length === 1 ? '' : 's'} recorded`;
  renderRecordedNotes();
}
function renderRecordedNotes() {
  if (!recording) return;
  $('#recordedNotes').innerHTML = recording.chart.slice(-8).reverse().map(([beat, lane, duration]) =>
    `<div class="recordedNote"><span>${cfg.keys[lane].toUpperCase()}</span><span>beat ${beat.toFixed(2)}</span>${duration ? `<b>HOLD · ${duration.toFixed(2)} beats</b>` : '<b>TAP</b>'}</div>`
  ).join('') || '<span class="recordHint">Recorded notes will show here.</span>';
}
const recordPresses = new Map();
function showRecordHold(lane, holding) {
  const button = $(`#recordLanes [data-lane="${lane}"]`);
  if (!button) return;
  button.classList.toggle('isHolding', holding);
  button.textContent = holding ? `HOLD ${cfg.keys[lane].toUpperCase()}` : cfg.keys[lane].toUpperCase();
}
$('#recordLanes').addEventListener('pointerdown', e => {
  const button = e.target.closest('[data-lane]'); if (!button || !recording?.active) return;
  e.preventDefault(); button.setPointerCapture(e.pointerId);
  recordPresses.set(e.pointerId, { lane: +button.dataset.lane, at: performance.now(), beat: +(mediaClockMs() * recording.bpm / 60000).toFixed(3) });
  showRecordHold(+button.dataset.lane, true);
});
$('#recordLanes').addEventListener('pointerup', e => {
  const press = recordPresses.get(e.pointerId); if (!press) return;
  recordPresses.delete(e.pointerId); const held = (performance.now() - press.at) / 1000;
  const endBeat = +(mediaClockMs() * recording.bpm / 60000).toFixed(3), durationBeats = Math.max(0, endBeat - press.beat);
  recordNote(press.lane, held >= HOLD_RECORD_MIN ? durationBeats : 0, press.beat);
  showRecordHold(press.lane, false);
  $('#recordStatus').textContent = held >= HOLD_RECORD_MIN
    ? `Recorded hold · ${durationBeats.toFixed(2)} beats on ${cfg.keys[press.lane].toUpperCase()}.`
    : `Recorded tap on ${cfg.keys[press.lane].toUpperCase()}.`;
});
$('#recordLanes').addEventListener('pointercancel', e => {
  const press = recordPresses.get(e.pointerId); recordPresses.delete(e.pointerId);
  if (press) showRecordHold(press.lane, false);
});
$('#recordLanes').addEventListener('click', e => {
  if (e.detail !== 0) return;
  const button = e.target.closest('[data-lane]'); if (button) recordNote(+button.dataset.lane);
});
$('#undoNote').onclick = () => {
  if (recording && recording.chart.length) recording.chart.pop();
  if (recording) { $('#recordCount').textContent = `${recording.chart.length} note${recording.chart.length === 1 ? '' : 's'} recorded`; renderRecordedNotes() }
};
$('#restartRecord').onclick = () => {
  if (!recording) return;
  const r = recording;
  r.active = false; r.started = false; r.chart = [];
  $('#recordCount').textContent = '0 notes recorded'; $('#recordStatus').textContent = 'Restarting video…'; renderRecordedNotes();
  vid.currentTime = 0;
  vid.play().then(() => {
    if (recording === r) { r.active = true; $('#recordStatus').textContent = 'Recording — tap a lane, or hold it to record a hold note.' }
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
  r.variations.push({ name: r.varName, chart: r.chart.slice() });
  $('#choiceInfo').textContent = `"${r.varName}" saved with ${r.chart.length} note${r.chart.length === 1 ? '' : 's'}. Variations so far: ${r.variations.length}.`;
  $('#nextVarName').value = `Variation ${r.variations.length + 1}`;
  $('#recordStage').hidden = true; $('#recordChoice').hidden = false;
}
function wrapRecording() {
  const r = recording; if (!r || !r.variations.length) return;
  r.active = false;
  const id = `${r.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'song'}-${Date.now()}`;
  r.song = { id, title: r.title, artist: r.artist, bpm: r.bpm, offset: 0, difficulty: 3, preview: 0, video: r.link || r.file.name, color: '#ff4a1c', chart: r.variations[0].chart };
  if (r.variations.length > 1) r.song.variations = r.variations;
  videoUrls.set(id, r.url); persistSong(r.song, r.file); S.push(r.song); $('#q').value = ''; renderList(); $('#mediaDl').hidden = true;
  const songCode = `(window.RITM = window.RITM || { songs: [] }).songs.push({\n` +
    `  id: ${JSON.stringify(r.song.id)}, title: ${JSON.stringify(r.song.title)}, artist: ${JSON.stringify(r.song.artist)},\n` +
    `  bpm: ${r.song.bpm}, offset: 0, difficulty: ${r.song.difficulty}, preview: 0,\n` +
    `  video: ${JSON.stringify(r.song.video)}, color: ${JSON.stringify(r.song.color)}, ${r.song.variations ? `variations: ${JSON.stringify(r.song.variations)}` : `chart: ${JSON.stringify(r.song.chart)}`}\n` +
    `});`;
  $('#songCode').value = songCode;
  $('#recordStage').hidden = true; $('#recordExport').hidden = false;
};
$('#stopRecord').onclick = finishRecording;
$('#newVariation').onclick = () => {
  const r = recording; if (!r) return;
  r.varName = cleanText($('#nextVarName').value) || `Variation ${r.variations.length + 1}`;
  $('#recordChoice').hidden = true; $('#recordStage').hidden = false;
  $('#recordStage h2').textContent = `play your chart: ${r.varName}`;
  vid.onended = finishRecording; $('#restartRecord').onclick();
};
$('#wrapRecord').onclick = () => { $('#recordChoice').hidden = true; wrapRecording() };
function closeRecorder() {
  revokeUnusedImportAudio();
  if (recording && !recording.song) URL.revokeObjectURL(recording.url);
  vid.pause(); vid.onended = null; recording = null; importData = null;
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

/* ---------- chart editor ---------- */
let edTest = false, edTaps = [], edTestReturnT = 0;
const ED_DIVS = [1, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64], ED_MIN_HOLD = .05, ED_PITCH = [523, 659, 784, 988];
const edCv = $('#edCv'), edCtx = edCv.getContext('2d'), edRecPress = new Map();
const edTimeEl = $('#edTime'), edSeekEl = $('#edSeek');
const ed = {
  open: false, orig: null, isNew: true, copy: false,
  m: { title: '', artist: '', bpm: 120, offset: 0, difficulty: 3, preview: 0, color: '#ff4a1c', video: '', link: '' },
  vars: [{ name: 'Main', notes: [], maxD: 0 }], vi: 0, tool: 'select', div: 4, zoom: .32, t: 0, playing: false, rate: 1,
  metro: false, tick: true, rec: false, recSnap: true, ghost: true, waveOn: true, wave: null, waveToken: 0,
  sel: new Set(), hist: [], hi: -1, dirty: false, down: true, vok: false, mediaDur: 0, dur: 60000,
  est: undefined, estAt: 0, drag: null, mx: -1, my: -1, clip: null, mediaMode: 'keep', mediaFile: null, pendingUrl: null, mediaBlob: null,
  w: 800, h: 600, x0: 0, lw: 80, lineY: 400, flash: [0, 0, 0, 0], ver: 0, unsorted: false, mini: null, miniVer: -1, miniAt: 0, miniKey: '',
  saving: false, lastTime: '', exitAt: 0, seekDrag: false
};
const edBeatMs = () => 60000 / ed.m.bpm;
const edT = b => b * edBeatMs() + ed.m.offset;
const edB = t => (t - ed.m.offset) / edBeatMs();
const edCur = () => ed.vars[ed.vi];
const edRound = x => Math.round(x * 10000) / 10000;
const edStep = () => ed.div ? 1 / ed.div : .0625;
const edDir = () => ed.down ? -1 : 1;
const edY = t => ed.lineY + edDir() * (t - ed.t) * ed.zoom;
const edTimeAtY = y => ed.t + edDir() * (y - ed.lineY) / ed.zoom;
const edLaneAt = x => { const l = Math.floor((x - ed.x0) / ed.lw); return x >= ed.x0 && l >= 0 && l < 4 ? l : -1 };
function edSnapB(b) { return ed.div ? edRound(Math.max(0, Math.round(b * ed.div) / ed.div)) : edRound(Math.max(0, b)) }
function edUpper(notes, b) { let lo = 0, hi = notes.length; while (lo < hi) { const m = (lo + hi) >> 1; if (notes[m].b <= b) lo = m + 1; else hi = m } return lo }
function edEsc(s) { return String(s).replace(/[<>&"']/g, '') }
function edFmt(ms) { const neg = ms < 0; ms = Math.abs(ms); const m = Math.floor(ms / 60000), s = ms / 1000 - m * 60; return (neg ? '-' : '') + m + ':' + (s < 10 ? '0' : '') + s.toFixed(1) }
function edFmtP(ms) { const neg = ms < 0; ms = Math.abs(ms); const m = Math.floor(ms / 60000), s = (ms - m * 60000) / 1000; return (neg ? '-' : '') + m + ':' + (s < 10 ? '0' : '') + s.toFixed(3) }
function edMsg(text, err) { const el = $('#edStatus'); el.textContent = text || ''; el.classList.toggle('err', !!err) }
function edBeep(f, level, dur) {
  if (!sfxCtx) return;
  if (sfxCtx.state === 'suspended') sfxCtx.resume().catch(() => {});
  const now = sfxCtx.currentTime, o = sfxCtx.createOscillator(), g = sfxCtx.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(f, now);
  g.gain.setValueAtTime(.0001, now); g.gain.exponentialRampToValueAtTime(level, now + .002); g.gain.exponentialRampToValueAtTime(.0001, now + dur);
  o.connect(g); g.connect(sfxCtx.destination); o.onended = () => { o.disconnect(); g.disconnect() };
  o.start(now); o.stop(now + dur + .01);
}

/* ----- data helpers ----- */
function edSortVar(v) {
  const sel = ed.sel;
  v.notes.sort((a, b) => a.b - b.b || a.l - b.l || (sel.has(b) ? 1 : 0) - (sel.has(a) ? 1 : 0));
  const last = [null, null, null, null], out = []; let maxD = 0;
  for (const x of v.notes) {
    const p = last[x.l];
    if (p) {
      if (x.b - p.b < .001) { ed.sel.delete(x); continue }
      if (p.d > 0 && p.b + p.d > x.b - 1e-6) { p.d = edRound(x.b - p.b); if (p.d < ED_MIN_HOLD) p.d = 0 }
    }
    last[x.l] = x; out.push(x); if (x.d > maxD) maxD = x.d;
  }
  v.notes = out; v.maxD = maxD;
}
function edTouch() { edSortVar(edCur()); ed.unsorted = false; ed.ver++ }
function edTouchAll() { for (const v of ed.vars) edSortVar(v); ed.unsorted = false; ed.ver++ }
function edRecalcDur() {
  let end = 0;
  for (const v of ed.vars) for (const n of v.notes) { const t = edT(n.b + n.d); if (t > end) end = t }
  ed.dur = Math.max(ed.mediaDur || 0, end + 3000, 10000);
}
function edSnapshot() {
  return JSON.stringify({ bpm: ed.m.bpm, offset: ed.m.offset, vi: ed.vi, vars: ed.vars.map(v => ({ name: v.name, n: v.notes.map(n => [n.b, n.l, n.d]) })) });
}
function edCommit() {
  const s = edSnapshot();
  ed.ver++;
  ed.hist.length = ed.hi + 1;
  if (ed.hist[ed.hi] !== s) {
    ed.hist.push(s); if (ed.hist.length > 80) ed.hist.shift();
    ed.hi = ed.hist.length - 1;
    ed.dirty = true;
  }
  edRecalcDur(); edSyncAll();
}
function edRestore(s) {
  const o = JSON.parse(s);
  ed.m.bpm = o.bpm; ed.m.offset = o.offset;
  ed.vars = o.vars.map(v => ({ name: v.name, notes: v.n.map(a => ({ b: a[0], l: a[1], d: a[2] })), maxD: 0 }));
  ed.vi = Math.max(0, Math.min(o.vi, ed.vars.length - 1));
  ed.sel.clear(); edTouchAll(); edRecalcDur(); edSyncFields(); edSyncAll();
}
function edUndo() { if (ed.hi > 0) { ed.hi--; edRestore(ed.hist[ed.hi]); ed.dirty = true; edSyncAll() } }
function edRedo() { if (ed.hi < ed.hist.length - 1) { ed.hi++; edRestore(ed.hist[ed.hi]); ed.dirty = true; edSyncAll() } }

/* ----- ui sync ----- */
function edSyncSel() {
  const n = ed.sel.size;
  $('#edSelInfo').textContent = n ? '(' + n + ')' : '';
  document.querySelectorAll('.edNeedSel').forEach(b => { b.disabled = !n });
  $('#edPaste').disabled = !ed.clip;
}
function edSyncVars() {
  $('#edVarSel').innerHTML = ed.vars.map((v, i) => '<option value="' + i + '"' + (i === ed.vi ? ' selected' : '') + '>' + edEsc(v.name) + ' (' + v.notes.length + ')</option>').join('');
  if (document.activeElement !== $('#edVarName')) $('#edVarName').value = edCur().name;
  $('#edVarDel').disabled = ed.vars.length < 2;
}
function edSyncStats() {
  const notes = edCur().notes; let holds = 0, first = Infinity, last = 0;
  for (const n of notes) { if (n.d > 0) holds++; const t = edT(n.b); if (t < first) first = t; const e = edT(n.b + n.d); if (e > last) last = e }
  const span = notes.length > 1 ? Math.max(1, (last - first) / 1000) : 1;
  $('#edStats').textContent = notes.length + ' notes (' + holds + ' holds) - ' + (notes.length / span).toFixed(1) + ' notes/s - ' + ed.vars.length + ' variation' + (ed.vars.length === 1 ? '' : 's');
}
function edSyncAll() {
  $('#edUndo').disabled = ed.hi <= 0; $('#edRedo').disabled = ed.hi >= ed.hist.length - 1;
  $('#edDirty').textContent = ed.dirty ? ' unsaved' : '';
  $('#edTitleLbl').textContent = ed.m.title || 'Untitled';
  edSyncVars(); edSyncSel(); edSyncStats();
}
function edSyncFields() {
  const m = ed.m;
  $('#edTitle').value = m.title; $('#edArtist').value = m.artist; $('#edBpm').value = m.bpm; $('#edOffset').value = m.offset;
  $('#edDiff').value = m.difficulty; $('#edPreview').value = m.preview; $('#edColor').value = m.color; $('#edLink').value = m.link || '';
  edSyncMediaInfo();
}
function edSyncMediaInfo() {
  $('#edMediaInfo').textContent = ed.m.video
    ? 'Using: ' + ed.m.video + (ed.vok ? ' (' + edFmt(ed.mediaDur) + ')' : ' (loading...)') + (ed.wave ? ' - waveform ready' : '')
    : 'No audio yet. Choose a file or paste a link. You can still chart without audio.';
}
function edSyncToggles() {
  document.querySelectorAll('#edTools [data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === ed.tool));
  $('#edPlay').textContent = ed.playing ? 'pause' : 'play';
  $('#edRec').classList.toggle('on', ed.rec); $('#edMetro').classList.toggle('on', ed.metro); $('#edTick').classList.toggle('on', ed.tick);
  $('#edGhost').checked = ed.ghost; $('#edRecSnap').checked = ed.recSnap; $('#edWaveBtn').textContent = 'waveform: ' + (ed.waveOn ? 'on' : 'off');
  $('#edDir').textContent = ed.down ? 'downscroll' : 'upscroll'; $('#edSnap').value = String(ed.div); $('#edRate').value = String(ed.rate); $('#edRateLabel').textContent = `${ed.rate.toFixed(2)}×`;
}

/* ----- media ----- */
function edTempSong() {
  return { id: '__ed', title: ed.m.title, artist: ed.m.artist, bpm: ed.m.bpm, offset: ed.m.offset, difficulty: ed.m.difficulty, preview: ed.m.preview, video: ed.m.video || '', color: ed.m.color };
}
function edOnMeta() {
  if (!ed.open) return;
  ed.vok = true; ed.mediaDur = Number.isFinite(vid.duration) ? vid.duration * 1000 : 0;
  vid.classList.toggle('audioOnly', AUDIO_EXT.test(ed.m.video || '') || vid.videoWidth === 0);
  try { vid.currentTime = (ed.t + audioOutputDelay(ctxA || sfxCtx)) / 1000 } catch (e) {}
  edRecalcDur(); edSyncMediaInfo(); edMsg('Media ready.');
}
function edLoadMedia() {
  ed.vok = false; ed.mediaDur = 0; ed.wave = null; ed.waveToken++;
  vid.pause(); vid.classList.remove('audioOnly'); vid.onended = null; vid.onerror = null;
  const has = videoUrls.has('__ed') || !!ed.m.video;
  if (!has) { vid.onloadedmetadata = null; edSyncMediaInfo(); edMsg('No audio loaded. Pick a song file in the song panel.'); return }
  vLoad = null;
  vid.onloadedmetadata = edOnMeta;
  setVideo(edTempSong(), detail => { ed.vok = false; edMsg('Media could not load: ' + detail, true) });
  vid.loop = false; vid.muted = false; vid.volume = cfg.vol; vid.playbackRate = ed.rate;
  try { vid.preservesPitch = true } catch (e) {}
  if (vid.readyState >= 1) edOnMeta();
  edSyncMediaInfo();
  edLoadWave(ed.waveToken);
}
async function edLoadWave(token) {
  try {
    let url = videoUrls.get('__ed');
    if (!url) { if (!ed.m.video) return; url = videoNames(edTempSong())[0] }
    const r = await fetch(url);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const buf = await r.arrayBuffer();
    if (ed.waveToken !== token || !ed.open || buf.byteLength > 160e6) return;
    const AC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!AC) return;
    const ab = await new AC(1, 44100, 22050).decodeAudioData(buf);
    if (ed.waveToken !== token || !ed.open) return;
    const chs = []; for (let i = 0; i < ab.numberOfChannels; i++) chs.push(ab.getChannelData(i));
    const spb = Math.max(1, Math.floor(ab.sampleRate / 100)), n = Math.ceil(ab.length / spb), peaks = new Float32Array(n);
    let mx = 0;
    for (let i = 0; i < n; i++) {
      let m = 0; const e = Math.min(ab.length, (i + 1) * spb);
      for (const ch of chs) for (let j = i * spb; j < e; j += 3) { const v = Math.abs(ch[j]); if (v > m) m = v }
      peaks[i] = m; if (m > mx) mx = m;
    }
    if (mx > 0) for (let i = 0; i < n; i++) peaks[i] = Math.sqrt(peaks[i] / mx);
    ed.wave = { peaks: peaks, step: spb / ab.sampleRate * 1000 };
    edSyncMediaInfo();
  } catch (error) { console.error('Could not build waveform:', error) }
}
function edSetMediaFile(f) {
  edPause();
  if (ed.pendingUrl && !S.some(s => videoUrls.get(s.id) === ed.pendingUrl)) URL.revokeObjectURL(ed.pendingUrl);
  ed.pendingUrl = URL.createObjectURL(f); ed.mediaFile = f; ed.mediaMode = 'file'; ed.mediaBlob = null;
  ed.m.video = f.name; ed.m.link = ''; $('#edLink').value = '';
  videoUrls.set('__ed', ed.pendingUrl); ed.dirty = true;
  edLoadMedia(); edSyncAll();
}
async function edMediaBlob() {
  if (ed.mediaBlob) return ed.mediaBlob;
  try {
    let url = videoUrls.get('__ed');
    if (!url) { if (!ed.m.video) return null; url = videoNames(edTempSong())[0] }
    const r = await fetch(url);
    if (!r.ok) return null;
    const blob = await r.blob();
    const name = ed.mediaFile ? ed.mediaFile.name : (String(ed.m.video).split(/[\\/]/).pop().split(/[?#]/)[0] || 'audio.mp3');
    ed.mediaBlob = { blob: blob, name: name };
    return ed.mediaBlob;
  } catch (error) { console.error('Could not read media for export:', error); return null }
}

/* ----- selection operations ----- */
function edSelectAll() { ed.sel = new Set(edCur().notes); edSyncSel() }
function edDelSel() { if (!ed.sel.size) return; const v = edCur(); v.notes = v.notes.filter(n => !ed.sel.has(n)); ed.sel.clear(); edTouch(); edCommit() }
function edMirror() { if (!ed.sel.size) return; for (const n of ed.sel) n.l = 3 - n.l; edTouch(); edCommit() }
function edReverse() {
  if (!ed.sel.size) return;
  let mn = Infinity, mx = 0;
  for (const n of ed.sel) { if (n.b < mn) mn = n.b; if (n.b + n.d > mx) mx = n.b + n.d }
  for (const n of ed.sel) n.b = edRound(mn + mx - (n.b + n.d));
  edTouch(); edCommit();
}
function edQuant() {
  if (!ed.sel.size) return;
  for (const n of ed.sel) {
    const e = n.b + n.d; n.b = edSnapB(n.b);
    if (n.d > 0) { n.d = edRound(edSnapB(e) - n.b); if (n.d < ED_MIN_HOLD) n.d = 0 }
  }
  edTouch(); edCommit();
}
function edToTaps() { if (!ed.sel.size) return; for (const n of ed.sel) n.d = 0; edTouch(); edCommit() }
function edHoldApply() {
  if (!ed.sel.size) return;
  const len = Math.max(0, +$('#edHoldLen').value || 0);
  for (const n of ed.sel) n.d = len >= ED_MIN_HOLD ? edRound(len) : 0;
  edTouch(); edCommit();
}
function edNudge(sgn) {
  if (!ed.sel.size) return;
  let mn = Infinity; for (const n of ed.sel) if (n.b < mn) mn = n.b;
  let d = sgn * edStep(); if (mn + d < 0) d = -mn;
  for (const n of ed.sel) n.b = edRound(n.b + d);
  edTouch(); edCommit();
}
function edShiftLane(dl) {
  if (!ed.sel.size) return;
  for (const n of ed.sel) if (n.l + dl < 0 || n.l + dl > 3) return;
  for (const n of ed.sel) n.l += dl;
  edTouch(); edCommit();
}
function edCopy() {
  if (!ed.sel.size) return;
  const arr = [...ed.sel]; let mn = Infinity; for (const n of arr) if (n.b < mn) mn = n.b;
  ed.clip = arr.map(n => ({ db: n.b - mn, l: n.l, d: n.d }));
  edSyncSel(); edMsg(arr.length + ' note' + (arr.length === 1 ? '' : 's') + ' copied.');
}
function edCut() { if (!ed.sel.size) return; edCopy(); edDelSel() }
function edPaste() {
  if (!ed.clip || !ed.clip.length) return;
  const base = edSnapB(edB(ed.t)), v = edCur(), fresh = [];
  for (const c of ed.clip) { const n = { b: edRound(base + c.db), l: c.l, d: c.d }; v.notes.push(n); fresh.push(n) }
  ed.sel = new Set(fresh); edTouch(); edCommit();
  edMsg(fresh.length + ' note' + (fresh.length === 1 ? '' : 's') + ' pasted at the playhead.');
}
function edPlaceCursor(l) {
  const b = edSnapB(edB(ed.t)), v = edCur();
  const ex = v.notes.find(n => n.l === l && Math.abs(n.b - b) < 1e-3);
  if (ex) { v.notes.splice(v.notes.indexOf(ex), 1); ed.sel.delete(ex) }
  else { const n = { b: b, l: l, d: 0 }; v.notes.push(n); ed.sel.clear(); ed.sel.add(n) }
  ed.flash[l] = 1; edBeep(ED_PITCH[l], .12, .05); edTouch(); edCommit();
}
function edSetBpm(v) {
  if (!(v >= 1 && v <= 400)) { $('#edBpm').value = ed.m.bpm; return }
  const old = ed.m.bpm; if (v === old) return;
  if ($('#edRetime').checked) { const f = v / old; for (const vr of ed.vars) for (const n of vr.notes) { n.b = edRound(n.b * f); n.d = edRound(n.d * f) } }
  ed.m.bpm = v; $('#edBpm').value = v; edTouchAll(); edCommit();
}
function edSetOffset(v) {
  v = Math.round(v * 10) / 10;
  if (!Number.isFinite(v)) { $('#edOffset').value = ed.m.offset; return }
  const old = ed.m.offset; if (v === old) return;
  if ($('#edRetime').checked) { const bm = edBeatMs(); for (const vr of ed.vars) for (const n of vr.notes) n.b = edRound(Math.max(0, n.b + (old - v) / bm)) }
  ed.m.offset = v; $('#edOffset').value = v; edTouchAll(); edCommit();
}

/* ----- playback & recording ----- */
function edSeek(ms) {
  ms = Math.max(0, Math.min(ed.dur, ms));
  ed.t = ms; ed.est = undefined;
  if (ed.vok) { try { vid.currentTime = (ms + audioOutputDelay(ctxA || sfxCtx)) / 1000 } catch (e) {} }
}
function edPlay() {
  if (ed.playing) return;
  if (ed.t >= ed.dur - 50) edSeek(0);
  ed.playing = true; ed.est = undefined; ed.estAt = performance.now();
  if (sfxCtx && sfxCtx.state === 'suspended') sfxCtx.resume().catch(() => {});
  if (ed.vok) {
    vid.playbackRate = ed.rate; vid.muted = false; vid.volume = cfg.vol;
    try { vid.currentTime = (ed.t + audioOutputDelay(ctxA || sfxCtx)) / 1000 } catch (e) {}
    vid.play().catch(err => { ed.playing = false; edSyncToggles(); edMsg('Could not play: ' + (err && err.message), true) });
  }
  edSyncToggles();
}
function edPause() {
  if (!ed.playing) return;
  if (ed.rec) edRecStop();
  ed.playing = false; if (ed.vok) vid.pause();
  edSyncToggles();
}
function edTogglePlay() { if (ed.playing) edPause(); else edPlay() }
function edStepSeek(sgn, q) {
  const b = edB(ed.t), nb = sgn > 0 ? (Math.floor(b / q + 1e-6) + 1) * q : (Math.ceil(b / q - 1e-6) - 1) * q;
  edSeek(edT(Math.max(0, nb)));
}
function edClockAt(evTime) {
  const now = performance.now(), tt = (evTime > 0 && evTime <= now && now - evTime < 80) ? evTime : now;
  return ed.t + Math.max(-40, Math.min(60, tt - ed.estAt)) * ed.rate;
}
function edRecDown(l, evTime) {
  if (edRecPress.has(l)) return;
  edRecPress.set(l, { t: edClockAt(evTime) - audioOffsetMs() });
  ed.flash[l] = 1; if (ed.tick) edBeep(ED_PITCH[l], .12, .05);
}
function edRecUp(l, evTime) {
  const p = edRecPress.get(l); if (!p) return;
  edRecPress.delete(l);
  const t1 = (evTime === 0 ? ed.t : edClockAt(evTime)) - audioOffsetMs();
  const hold = (t1 - p.t) >= HOLD_RECORD_MIN * 1000 * ed.rate, b0 = edB(p.t), e0 = edB(t1);
  let b = b0, d = hold ? e0 - b0 : 0;
  if (ed.recSnap) { b = edSnapB(b0); d = hold ? Math.max(0, edSnapB(e0) - b) : 0 }
  if (d < ED_MIN_HOLD) d = 0;
  if (b < 0) b = 0;
  edCur().notes.push({ b: edRound(b), l: l, d: edRound(d) });
  edTouch();
}
function edRecStop() {
  for (const l of [...edRecPress.keys()]) edRecUp(l, 0);
  const was = ed.rec; ed.rec = false;
  if (was) { edCommit(); edSyncToggles(); edMsg('Recording stopped. Undo (Ctrl+Z) removes the whole take.') }
}
function edToggleRec() {
  if (ed.rec) { edRecStop(); return }
  ed.rec = true;
  edMsg('Recording: press your lane keys (' + cfg.keys.map(k => k.toUpperCase()).join(' ') + ') in time. Hold for hold notes. Space stops.');
  if (!ed.playing) edPlay();
  edSyncToggles();
}
function edTicks(t0, t1) {
  const b0 = edB(t0), b1 = edB(t1);
  if (ed.metro) { const k0 = Math.floor(b0 + 1e-9), k1 = Math.floor(b1 + 1e-9); if (k1 > k0 && k1 >= 0) edBeep(k1 % 4 === 0 ? 1320 : 880, .12, .04) }
  if (ed.tick) {
    const notes = edCur().notes; let i = edUpper(notes, b0), c = 0;
    while (i < notes.length && notes[i].b <= b1 && c < 12) { const n = notes[i++]; edBeep(ED_PITCH[n.l], .13, .05); ed.flash[n.l] = 1; c++ }
  }
}
function edUpdateClock(now) {
  if (!ed.playing) { ed.estAt = now; return }
  const prev = ed.t;
  if (ed.vok) {
    const target = mediaClockMs();
    if (ed.est === undefined || Math.abs(target - ed.est) > 140) ed.est = target;
    else { if (vid.readyState >= 3 && !vid.paused) ed.est += (now - ed.estAt) * ed.rate; ed.est += (target - ed.est) * .15 }
    ed.t = ed.est;
  } else {
    ed.t += (now - ed.estAt) * ed.rate;
    if (ed.t > ed.dur - 2000) ed.dur = ed.t + 8000;
  }
  ed.estAt = now;
  if (ed.t > prev && ed.t - prev < 250) edTicks(prev, ed.t);
  if ((ed.vok && vid.ended) || ed.t >= ed.dur) { ed.t = Math.min(ed.t, ed.dur); edPause() }
}
/* ----- canvas & input ----- */
function edMeasureCanvas() {
  const [w, h, dpr] = fit(edCv);
  ed.w = w; ed.h = h; ed.x0 = Math.min(42, w * .12); ed.lw = Math.max(1, (w - ed.x0 - 8) / 4); ed.lineY = h / 2;
  edCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return [w, h];
}
function edRoundRect(c, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  c.beginPath(); c.roundRect(x, y, w, h, rr);
}
function edDrawNote(n, ghost = false) {
  const x = ed.x0 + (n.l + .5) * ed.lw, y = edY(edT(n.b)), r = Math.max(7, Math.min(15, ed.lw * .22));
  const col = C[n.l], bottom = edY(edT(n.b + n.d));
  if (n.d > 0) {
    const top = Math.min(y, bottom), length = Math.abs(bottom - y);
    edCtx.globalAlpha = ghost ? .12 : .3;
    edCtx.fillStyle = col; edRoundRect(edCtx, x - Math.min(12, ed.lw * .18), top, Math.min(24, ed.lw * .36), Math.max(1, length), 8); edCtx.fill();
    edCtx.globalAlpha = ghost ? .22 : .8;
    edCtx.strokeStyle = col; edCtx.lineWidth = ghost ? 1 : 2;
    edCtx.beginPath(); edCtx.moveTo(x, top); edCtx.lineTo(x, top + length); edCtx.stroke();
  }
  edCtx.globalAlpha = ghost ? .22 : 1;
  edCtx.fillStyle = col; edCtx.shadowColor = col; edCtx.shadowBlur = ghost ? 0 : 14;
  edRoundRect(edCtx, x - r, y - r * .63, r * 2, r * 1.26, 5); edCtx.fill();
  edCtx.shadowBlur = 0;
  if (!ghost && ed.sel.has(n)) {
    edCtx.globalAlpha = .95; edCtx.strokeStyle = '#fff'; edCtx.lineWidth = 2;
    edRoundRect(edCtx, x - r - 3, y - r * .63 - 3, r * 2 + 6, r * 1.26 + 6, 7); edCtx.stroke();
  }
  edCtx.globalAlpha = 1;
}
function edDraw(now) {
  if (!ed.open) return;
  const [w, h] = edMeasureCanvas(), c = edCtx;
  if (!(w > 0 && h > 0)) return;
  edUpdateClock(now);
  c.clearRect(0, 0, w, h);
  const bg = c.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#15100f'); bg.addColorStop(1, '#090808'); c.fillStyle = bg; c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(0, 0, ed.x0, h);
  for (let l = 0; l < 4; l++) {
    const x = ed.x0 + l * ed.lw;
    c.fillStyle = l % 2 ? 'rgba(239,228,208,.022)' : 'rgba(239,228,208,.045)'; c.fillRect(x, 0, ed.lw, h);
    c.strokeStyle = 'rgba(239,228,208,.09)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke();
    c.fillStyle = C[l]; c.globalAlpha = .72; c.font = '500 10px var(--m)'; c.textAlign = 'center'; c.fillText(cfg.keys[l].toUpperCase(), x + ed.lw / 2, 18); c.globalAlpha = 1;
  }
  c.strokeStyle = 'rgba(239,228,208,.12)'; c.beginPath(); c.moveTo(ed.x0 + 4 * ed.lw, 0); c.lineTo(ed.x0 + 4 * ed.lw, h); c.stroke();
  const topB = edB(edTimeAtY(0)), botB = edB(edTimeAtY(h)), gridDiv = ed.div || 4;
  const firstB = Math.floor(Math.min(topB, botB) * gridDiv) / gridDiv, lastB = Math.ceil(Math.max(topB, botB) * gridDiv) / gridDiv;
  const gridStep = 1 / gridDiv, lineCount = Math.min(1200, Math.ceil((lastB - firstB) / gridStep));
  for (let i = 0; i <= lineCount; i++) {
    const b = edRound(firstB + i * gridStep);
    if (b < 0) continue;
    const y = edY(edT(b)), beat = Math.round(b), bar = beat % 4 === 0;
    c.strokeStyle = bar ? 'rgba(255,74,28,.32)' : Number.isInteger(b) ? 'rgba(239,228,208,.17)' : 'rgba(239,228,208,.065)';
    c.lineWidth = bar ? 1.5 : 1; c.beginPath(); c.moveTo(ed.x0, y); c.lineTo(ed.x0 + 4 * ed.lw, y); c.stroke();
    if (Number.isInteger(b)) { c.fillStyle = bar ? '#ff7957' : 'rgba(239,228,208,.45)'; c.font = '10px monospace'; c.textAlign = 'right'; c.fillText(String(beat + 1), ed.x0 - 7, y + 3) }
  }
  if (ed.waveOn && ed.wave && ed.wave.peaks.length) {
    c.save(); c.globalAlpha = .13; c.fillStyle = '#4fe3b0';
    const direction = edDir();
    for (let y = 0; y < h; y += 3) {
      const t = ed.t + direction * (y - ed.lineY) / ed.zoom, idx = Math.floor(t / ed.wave.step);
      if (idx < 0 || idx >= ed.wave.peaks.length) continue;
      const half = ed.wave.peaks[idx] * ed.lw * 1.8;
      c.fillRect(ed.x0 + 2 * ed.lw - half, y, half * 2, 2);
    }
    c.restore();
  }
  if (ed.ghost && ed.vars.length > 1) {
    const lo = Math.min(topB, botB), hi = Math.max(topB, botB);
    for (let i = 0; i < ed.vars.length; i++) if (i !== ed.vi) {
      const v = ed.vars[i], from = edUpper(v.notes, lo - v.maxD - 1), to = edUpper(v.notes, hi + 1);
      for (let j = from; j < to; j++) edDrawNote(v.notes[j], true);
    }
  }
  const current = edCur(), viewLo = Math.min(topB, botB), viewHi = Math.max(topB, botB);
  const visibleFrom = edUpper(current.notes, viewLo - current.maxD - 1), visibleTo = edUpper(current.notes, viewHi + 1);
  for (let i = visibleFrom; i < visibleTo; i++) edDrawNote(current.notes[i]);
  c.fillStyle = 'rgba(239,228,208,.1)'; c.fillRect(ed.x0, ed.lineY - 1, ed.lw * 4, 2);
  c.fillStyle = '#ff4a1c'; c.fillRect(ed.x0, ed.lineY - 2, ed.lw * 4, 3);
  c.shadowColor = '#ff4a1c'; c.shadowBlur = 15; c.fillRect(ed.x0, ed.lineY - 1, ed.lw * 4, 1); c.shadowBlur = 0;
  if (ed.mx >= ed.x0 && ed.mx < ed.x0 + 4 * ed.lw) {
    c.strokeStyle = 'rgba(239,228,208,.35)'; c.setLineDash([3, 5]); c.beginPath(); c.moveTo(ed.mx, 0); c.lineTo(ed.mx, h); c.stroke(); c.setLineDash([]);
  }
  if (ed.drag && ed.drag.type === 'box') {
    const x = Math.min(ed.drag.x, ed.drag.x1), y = Math.min(ed.drag.y, ed.drag.y1);
    c.fillStyle = 'rgba(79,227,176,.12)'; c.strokeStyle = '#4fe3b0'; c.setLineDash([5, 4]);
    c.fillRect(x, y, Math.abs(ed.drag.x1 - ed.drag.x), Math.abs(ed.drag.y1 - ed.drag.y));
    c.strokeRect(x, y, Math.abs(ed.drag.x1 - ed.drag.x), Math.abs(ed.drag.y1 - ed.drag.y)); c.setLineDash([]);
  }
  const t = edFmtP(ed.t); if (edTimeEl.textContent !== t) edTimeEl.textContent = t;
  edSeekEl.max = String(Math.max(1000, ed.dur)); if (!ed.seekDrag) edSeekEl.value = String(Math.min(ed.dur, ed.t));
}
function edCanvasPoint(e) {
  const r = edCv.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}
function edHitNote(x, y) {
  const lane = edLaneAt(x); if (lane < 0) return null;
  const b = edB(edTimeAtY(y)), range = Math.max(.08, 18 / (ed.zoom * edBeatMs()));
  const notes = edCur().notes; let i = edUpper(notes, b + range) - 1, bestNote = null, bestDist = Infinity;
  for (; i >= 0; i--) {
    const n = notes[i];
    if (n.b < b - edCur().maxD - range) break;
    if (n.l !== lane) continue;
    const end = n.b + n.d, dist = b < n.b ? n.b - b : b > end ? b - end : 0;
    if (dist <= range && dist < bestDist) { bestDist = dist; bestNote = n }
  }
  return bestNote;
}
function edCanvasDown(e) {
  if (!ed.open || e.button > 1) return;
  e.preventDefault(); edCv.setPointerCapture(e.pointerId);
  const p = edCanvasPoint(e), lane = edLaneAt(p.x), b = edSnapB(edB(edTimeAtY(p.y))), hit = edHitNote(p.x, p.y);
  if (e.button === 2) {
    if (hit) { edCur().notes.splice(edCur().notes.indexOf(hit), 1); ed.sel.delete(hit); edTouch(); edCommit() }
    return;
  }
  if (p.x < ed.x0) { edSeek(edTimeAtY(p.y)); return }
  if (lane < 0) return;
  if (ed.tool === 'erase') {
    if (hit) { edCur().notes.splice(edCur().notes.indexOf(hit), 1); ed.sel.delete(hit); edTouch(); edCommit() }
    return;
  }
  if (ed.tool === 'draw' || ed.tool === 'hold') {
    const note = { b, l: lane, d: 0 };
    edCur().notes.push(note); ed.sel.clear(); ed.sel.add(note);
    ed.drag = { type: 'place', note, y: p.y, moved: false };
    edTouch(); edSyncSel(); return;
  }
  if (hit) {
    if (e.shiftKey) { ed.sel.has(hit) ? ed.sel.delete(hit) : ed.sel.add(hit) }
    else if (!ed.sel.has(hit)) { ed.sel.clear(); ed.sel.add(hit) }
    const bases = new Map([...ed.sel].map(n => [n, { b: n.b, l: n.l }]));
    ed.drag = { type: 'move', x: p.x, y: p.y, b: edB(edTimeAtY(p.y)), lane, bases, moved: false };
  } else {
    const initial = e.shiftKey ? new Set(ed.sel) : new Set();
    if (!e.shiftKey) ed.sel.clear();
    ed.drag = { type: 'box', x: p.x, y: p.y, x1: p.x, y1: p.y, initial, additive: e.shiftKey };
  }
  edSyncSel();
}
function edCanvasMove(e) {
  const p = edCanvasPoint(e); ed.mx = p.x; ed.my = p.y;
  const d = ed.drag; if (!d) return;
  e.preventDefault();
  if (d.type === 'box') {
    d.x1 = p.x; d.y1 = p.y;
    const l0 = edLaneAt(Math.min(d.x, d.x1)), l1 = edLaneAt(Math.max(d.x, d.x1)), b0 = edB(edTimeAtY(Math.max(0, Math.min(d.y, d.y1)))), b1 = edB(edTimeAtY(Math.min(ed.h, Math.max(d.y, d.y1))));
    const lo = Math.min(b0, b1), hi = Math.max(b0, b1), notes = edCur().notes;
    ed.sel = new Set(d.initial);
    if (l0 >= 0 && l1 >= l0) {
      const from = edUpper(notes, lo - 1e-6), to = edUpper(notes, hi);
      for (let i = from; i < to; i++) { const n = notes[i]; if (n.l >= l0 && n.l <= l1) ed.sel.add(n) }
    }
  } else if (d.type === 'move') {
    const db = edSnapB(edB(edTimeAtY(p.y))) - edSnapB(d.b), dl = edLaneAt(p.x) - d.lane;
    if (Math.abs(p.y - d.y) > 3 || Math.abs(p.x - d.x) > 3) d.moved = true;
    for (const [n, base] of d.bases) { n.b = edRound(Math.max(0, base.b + db)); n.l = Math.max(0, Math.min(3, base.l + dl)) }
  } else if (d.type === 'place') {
    if (Math.abs(p.y - d.y) > 4) d.moved = true;
    if (d.moved) d.note.d = Math.max(0, edRound(edSnapB(edB(edTimeAtY(p.y))) - d.note.b));
  }
  edSyncSel();
}
function edCanvasUp() {
  const d = ed.drag; if (!d) return;
  ed.drag = null;
  if (d.type === 'move' && d.moved) { edTouch(); edCommit() }
  else if (d.type === 'place') {
    if (d.note.d < ED_MIN_HOLD || ed.tool === 'draw' && !d.moved) d.note.d = 0;
    edTouch(); edCommit(); edMsg(ed.tool === 'hold' && d.note.d > 0 ? 'Hold note placed.' : 'Note placed.');
  } else edSyncSel();
}
edCv.addEventListener('pointerdown', edCanvasDown);
edCv.addEventListener('pointermove', edCanvasMove);
edCv.addEventListener('pointerup', edCanvasUp);
edCv.addEventListener('pointercancel', edCanvasUp);
edCv.addEventListener('contextmenu', e => e.preventDefault());
edCv.addEventListener('wheel', e => {
  if (!ed.open) return;
  e.preventDefault();
  if (e.ctrlKey || e.metaKey) {
    ed.zoom = Math.max(.08, Math.min(.8, ed.zoom * (e.deltaY < 0 ? 1.12 : .89)));
    $('#edZoom').value = String(ed.zoom);
  } else edSeek(ed.t + e.deltaY * 300);
}, { passive: false });
$('#edTools').addEventListener('click', e => {
  const b = e.target.closest('[data-tool]'); if (!b) return;
  ed.tool = b.dataset.tool; edSyncToggles(); uiSound('select');
});
function edKeydown(e) {
  const k = e.key.toLowerCase(), typing = e.target.matches('input:not([type=range]), textarea, select');
  if (typing || e.target.matches('input[type=range]') && k.startsWith('arrow')) return;
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? edRedo() : edUndo(); return }
  if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); edRedo(); return }
  if ((e.ctrlKey || e.metaKey) && k === 'a') { e.preventDefault(); edSelectAll(); return }
  if ((e.ctrlKey || e.metaKey) && k === 'c') { e.preventDefault(); edCopy(); return }
  if ((e.ctrlKey || e.metaKey) && k === 'x') { e.preventDefault(); edCut(); return }
  if ((e.ctrlKey || e.metaKey) && k === 'v') { e.preventDefault(); edPaste(); return }
  if (e.code === 'Space') { e.preventDefault(); edTogglePlay(); return }
  if (k === 'escape') { e.preventDefault(); closeChartEditor(); return }
  if (k === 'delete' || k === 'backspace') { e.preventDefault(); edDelSel(); return }
  if (k >= '1' && k <= '4') { ed.tool = ['select', 'draw', 'hold', 'erase'][+k - 1]; edSyncToggles(); return }
  if (k === 'arrowup' || k === 'arrowdown') { e.preventDefault(); edNudge(k === 'arrowup' ? -1 : 1); return }
  if (k === 'arrowleft' || k === 'arrowright') { e.preventDefault(); edShiftLane(k === 'arrowleft' ? -1 : 1); return }
  if (!e.repeat) {
    const lane = keyToLane.get(k);
    if (lane !== undefined && ed.rec && ed.playing) { e.preventDefault(); edRecDown(lane, e.timeStamp) }
  }
}
function edKeyup(e) {
  const lane = keyToLane.get(e.key.toLowerCase());
  if (lane !== undefined && edRecPress.has(lane)) edRecUp(lane, e.timeStamp);
}
/* ----- editor lifecycle, persistence & export ----- */
function edResetForSong(song) {
  if (ed.pendingUrl && !S.some(s => videoUrls.get(s.id) === ed.pendingUrl)) URL.revokeObjectURL(ed.pendingUrl);
  videoUrls.delete('__ed');
  ed.open = true; ed.orig = song || null; ed.isNew = !song; ed.copy = false;
  ed.m = song ? {
    id: song.id, title: song.title || '', artist: song.artist || '', bpm: +song.bpm || 120,
    offset: +song.offset || 0, difficulty: +song.difficulty || 3, preview: +song.preview || 0,
    color: /^#[0-9a-f]{6}$/i.test(song.color || '') ? song.color : '#ff4a1c',
    video: song.video || '', link: song.link || (isLink(song.video) ? song.video : '')
  } : { id: '', title: 'New song', artist: 'Unknown artist', bpm: 120, offset: 0, difficulty: 3, preview: 0, color: '#ff4a1c', video: '', link: '' };
  const sourceVars = song ? variants(song) : [{ name: 'Main', chart: [] }];
  ed.vars = sourceVars.map((v, i) => ({
    name: cleanText(v.name) || `Variation ${i + 1}`,
    notes: (v.chart || []).filter(n => Array.isArray(n) && Number.isFinite(+n[0]) && Number.isInteger(+n[1]) && +n[1] >= 0 && +n[1] < 4)
      .map(n => ({ b: Math.max(0, +n[0]), l: +n[1], d: Math.max(0, +n[2] || 0) })),
    maxD: 0
  }));
  if (!ed.vars.length) ed.vars = [{ name: 'Main', notes: [], maxD: 0 }];
  ed.vi = song ? varIdx(song) : 0; ed.tool = 'select'; ed.div = 4; ed.zoom = .32; ed.t = 0;
  ed.playing = false; ed.rate = 1; ed.metro = false; ed.tick = true; ed.rec = false;
  ed.recSnap = true; ed.ghost = true; ed.waveOn = true; ed.wave = null; ed.waveToken++;
  ed.sel.clear(); edRecPress.clear(); ed.hist = []; ed.hi = -1; ed.dirty = false; ed.down = cfg.down;
  ed.vok = false; ed.mediaDur = 0; ed.dur = 60000; ed.est = undefined; ed.estAt = performance.now();
  ed.drag = null; ed.mx = -1; ed.my = -1; ed.clip = null; ed.mediaMode = 'keep'; ed.mediaFile = null;
  ed.pendingUrl = null; ed.mediaBlob = null; ed.saving = false; ed.seekDrag = false;
  if (song && videoUrls.has(song.id)) videoUrls.set('__ed', videoUrls.get(song.id));
  edTouchAll(); edRecalcDur(); ed.hist = [edSnapshot()]; ed.hi = 0;
  if (song && !song.local) edMsg('This built-in chart is a read-only source. Save a copy to edit it.');
  else edMsg(song ? 'Chart loaded from your crate.' : 'Draw notes, record input, or open a chart file.');
}
function openChartEditor(song = null, recordOnOpen = false) {
  if (ed.open && ed.dirty && !confirm('Discard unsaved chart changes?')) return;
  if (ed.open) {
    edPause();
    if (ed.pendingUrl && !S.some(s => videoUrls.get(s.id) === ed.pendingUrl)) URL.revokeObjectURL(ed.pendingUrl);
    videoUrls.delete('__ed');
  }
  edResetForSong(song);
  mode = 'editor'; B.className = 'editor'; vid.pause(); show('chartEditor');
  edSyncFields(); edSyncAll(); edSyncToggles(); edLoadMedia();
  requestAnimationFrame(() => { edMeasureCanvas(); edDraw(performance.now()) });
  if (recordOnOpen) { ed.rec = true; edSyncToggles(); edMsg('Record input armed. Choose media, then press play and perform the chart.') }
}
function closeChartEditor() {
  if (!ed.open) return;
  if (ed.dirty && !confirm('You have unsaved chart changes. Close without saving?')) return;
  edPause();
  if (ed.pendingUrl && !S.some(s => videoUrls.get(s.id) === ed.pendingUrl)) URL.revokeObjectURL(ed.pendingUrl);
  videoUrls.delete('__ed');
  ed.open = false; ed.drag = null; ed.rec = false;
  mode = 'home'; B.className = 'home'; show('home');
  if (ed.orig && ed.orig.local) {
    $('#q').value = ''; renderList();
    const updated = S.find(x => x.id === ed.orig.id), index = view.indexOf(updated);
    if (index >= 0) pick(index);
  } else preview();
}
function edMarkDirty() { ed.dirty = true; edSyncAll() }
function edBuildSong(id = '') {
  const song = {
    id: id || ed.m.id || `${(cleanText(ed.m.title).toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'ritm-chart')}-${Date.now()}`,
    title: cleanText(ed.m.title) || 'Untitled chart',
    artist: cleanText(ed.m.artist) || 'Unknown artist',
    bpm: Math.max(1, Math.min(400, +ed.m.bpm || 120)),
    offset: Number.isFinite(+ed.m.offset) ? +ed.m.offset : 0,
    difficulty: Math.max(1, Math.min(5, +ed.m.difficulty || 3)),
    preview: Math.max(0, +ed.m.preview || 0),
    color: /^#[0-9a-f]{6}$/i.test(ed.m.color || '') ? ed.m.color : '#ff4a1c',
    video: ed.m.link && isLink(ed.m.link) ? ed.m.link : (ed.m.video || '')
  };
  const variations = ed.vars.map((v, i) => ({
    name: cleanText(v.name) || `Variation ${i + 1}`,
    chart: v.notes.map(n => n.d >= ED_MIN_HOLD ? [edRound(n.b), n.l, edRound(n.d)] : [edRound(n.b), n.l])
  }));
  if (variations.length > 1) song.variations = variations;
  else song.chart = variations[0].chart;
  return song;
}
async function edPersistentMedia() {
  if (ed.mediaMode === 'file') return ed.mediaFile;
  if (ed.mediaMode === 'link') return null;
  if (ed.orig && ed.orig.local) {
    const row = await songTx('readonly', st => st.get(ed.orig.id));
    if (row && row.blob) return row.blob;
  }
  return null;
}
async function edSave() {
  if (!ed.open || ed.saving) return;
  if (!(+ed.m.bpm >= 1 && +ed.m.bpm <= 400)) { edMsg('BPM must be between 1 and 400.', true); return }
  if (ed.orig && !ed.orig.local) { edMsg('Built-in charts cannot be overwritten. Use “save a copy” from the crate.', true); return }
  ed.saving = true; $('#edSave').disabled = true; edMsg('Saving chart to this device…');
  try {
    const song = edBuildSong(ed.orig && ed.orig.local ? ed.orig.id : '');
    const file = await edPersistentMedia();
    if (!await persistSong(song, file)) throw new Error('Could not write the chart to this browser’s storage.');
    const previousUrl = videoUrls.get(song.id);
    if (ed.pendingUrl) videoUrls.set(song.id, ed.pendingUrl);
    else if (ed.mediaMode === 'link') videoUrls.delete(song.id);
    if (previousUrl && previousUrl.startsWith('blob:') && previousUrl !== videoUrls.get(song.id) && previousUrl !== activeBlobUrl) URL.revokeObjectURL(previousUrl);
    const index = S.findIndex(x => x.id === song.id);
    if (index >= 0) S[index] = song; else S.push(song);
    ed.orig = song; ed.m.id = song.id; ed.isNew = false; ed.pendingUrl = ed.mediaMode === 'file' ? ed.pendingUrl : null;
    ed.dirty = false; refreshCrate(); edSyncAll(); edMsg('Saved to your crate on this device.');
  } catch (error) {
    console.error('Could not save chart:', error);
    edMsg(error.message || 'Could not save chart. Check browser storage and try again.', true);
  } finally { ed.saving = false; $('#edSave').disabled = false }
}
function edBaseName(ext) {
  const base = cleanText(ed.m.title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'ritm-chart';
  return `${base}.${ext}`;
}
function edDownload(name, data, type) {
  const url = URL.createObjectURL(new Blob([data], { type })), a = document.createElement('a');
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function edExportRitm() {
  const song = edBuildSong();
  const data = { format: 'ritm-chart', version: 1, song: {
    title: song.title, artist: song.artist, bpm: song.bpm, offset: song.offset,
    difficulty: song.difficulty, preview: song.preview, color: song.color, video: song.video,
    ...(song.variations ? { variations: song.variations } : { variations: [{ name: 'Main', chart: song.chart }] })
  } };
  edDownload(edBaseName('ritm'), JSON.stringify(data, null, 2), 'application/json');
  edMsg('Exported a .ritm chart. Media is referenced by name; export or share the audio file separately.');
}
function edExportFnf() {
  const song = edBuildSong(), variant = variants(song)[ed.vi] || variants(song)[0], beatMs = 60000 / song.bpm;
  const bySection = new Map(); let last = 0;
  for (const [b, lane, d] of variant.chart) {
    const section = Math.floor(b / 16), notes = bySection.get(section) || [];
    notes.push([edRound(b * beatMs + song.offset), lane, edRound(d * beatMs)]); bySection.set(section, notes);
    last = Math.max(last, section);
  }
  const sections = Array.from({ length: Math.max(1, last + 1) }, (_, i) => ({
    sectionNotes: bySection.get(i) || [], sectionBeats: 16, mustHitSection: true,
    gfSection: false, altAnim: false, changeBPM: false, bpm: song.bpm
  }));
  const data = { song: {
    song: song.title, bpm: song.bpm, speed: 1, offset: 0, needsVoices: false,
    player1: 'bf', player2: 'dad', gfVersion: 'gf', stage: 'stage', validScore: false, notes: sections
  } };
  edDownload(edBaseName('json'), JSON.stringify(data, null, 2), 'application/json');
  edMsg(`Exported FNF JSON for “${variant.name}”.`);
}
function edExportOsu() {
  const song = edBuildSong(), variant = variants(song)[ed.vi] || variants(song)[0], beatMs = 60000 / song.bpm;
  const audio = (song.video.split(/[\\/]/).pop().split(/[?#]/)[0] || 'audio.mp3').replace(/[\r\n]/g, '');
  const hits = variant.chart.map(([b, lane, d]) => {
    const time = Math.max(0, Math.round(b * beatMs + song.offset)), x = 64 + lane * 128;
    return d >= ED_MIN_HOLD
      ? `${x},192,${time},128,${Math.max(time + 1, Math.round((b + d) * beatMs + song.offset))}:0:0:0:`
      : `${x},192,${time},1,0,0:0:0:0:`;
  });
  const text = [
    'osu file format v14', '', '[General]', `AudioFilename: ${audio}`, 'AudioLeadIn: 0', 'PreviewTime: -1', 'Countdown: 0', 'SampleSet: Normal', 'StackLeniency: 0.7', 'Mode: 3', '',
    '[Editor]', 'DistanceSpacing: 1', 'BeatDivisor: 4', 'GridSize: 4', 'TimelineZoom: 1', '',
    '[Metadata]', `Title:${song.title}`, `TitleUnicode:${song.title}`, `Artist:${song.artist}`, `ArtistUnicode:${song.artist}`, `Creator:Ritm`, `Version:${variant.name}`, 'Source:', 'Tags:ritm', `BeatmapID:${Date.now()}`, 'BeatmapSetID:-1', '',
    '[Difficulty]', 'HPDrainRate:5', 'CircleSize:4', 'OverallDifficulty:8', 'ApproachRate:5', 'SliderMultiplier:1.4', 'SliderTickRate:1', '',
    '[Events]', '', '[TimingPoints]', `${song.offset},${beatMs.toFixed(6)},4,2,0,100,1,0`, '', '[HitObjects]', ...hits, ''
  ].join('\n');
  edDownload(edBaseName('osu'), text, 'text/plain');
  edMsg(`Exported osu!mania for “${variant.name}”.`);
}
async function edDownloadCurrentMedia() {
  const media = await edMediaBlob();
  if (!media) { edMsg('No downloadable local media is available. Remote media may block cross-origin downloads.', true); return }
  edDownload(media.name, media.blob, media.blob.type || MIME[media.name.split('.').pop().toLowerCase()] || 'application/octet-stream');
  edMsg(`Downloaded ${media.name}.`);
}
function edImportRitm(data, base) {
  const parsed = ritmChartData(data, base), source = data.song || data;
  ed.m = {
    id: '', title: parsed.title, artist: parsed.artist, bpm: parsed.bpm, offset: parsed.offset,
    difficulty: +source.difficulty || 3, preview: +source.preview || 0, color: source.color || '#ff4a1c',
    video: parsed.video, link: isLink(parsed.video) ? parsed.video : ''
  };
  ed.vars = parsed.sets['Ritm chart'].map(v => ({
    name: v.name,
    notes: v.notes.map(n => ({ b: edRound(n[0] * parsed.bpm / 60000), l: n[1], d: edRound(n[2] * parsed.bpm / 60000) })),
    maxD: 0
  }));
}
function edReleaseMediaForImport() {
  if (ed.pendingUrl && !S.some(s => videoUrls.get(s.id) === ed.pendingUrl)) URL.revokeObjectURL(ed.pendingUrl);
  ed.pendingUrl = null; ed.mediaFile = null; ed.mediaBlob = null; ed.mediaMode = 'keep';
  videoUrls.delete('__ed');
}
async function edOpenFile(file) {
  if (!file) return;
  if (ed.dirty && !confirm('Replace the current unsaved chart?')) { $('#edImportFile').value = ''; return }
  try {
    const ext = file.name.split('.').pop().toLowerCase();
    if (ext === 'ritm') {
      const data = JSON.parse(textOf(await file.arrayBuffer()));
      ritmChartData(data, file.name.replace(/\.[^.]+$/, ''));
      edReleaseMediaForImport();
      edImportRitm(data, file.name.replace(/\.[^.]+$/, ''));
      ed.orig = null; ed.isNew = true; ed.dirty = true;
      ed.vi = 0; ed.sel.clear(); ed.clip = null; edTouchAll(); edRecalcDur(); edSyncFields(); edSyncAll(); edSyncToggles(); edLoadMedia();
      ed.hist = [edSnapshot()]; ed.hi = 0;
      edMsg('Opened .ritm chart. Add media if needed, then save it into your crate.');
    } else {
      const parsed = await parseChartFile(file), names = Object.keys(parsed.sets), preferred = ['hard', 'normal', 'default'].find(n => names.includes(n));
      const set = parsed.sets[preferred || names[0]] || [];
      if (!set.length) throw new Error('No playable chart variations were found.');
      edReleaseMediaForImport();
      ed.m = {
        id: '', title: cleanText(parsed.title) || file.name.replace(/\.[^.]+$/, ''), artist: cleanText(parsed.artist) || 'Unknown artist',
        bpm: +parsed.bpm || 120, offset: +parsed.offset || 0, difficulty: 3, preview: 0, color: '#ff4a1c',
        video: parsed.video || '', link: isLink(parsed.video) ? parsed.video : ''
      };
      ed.vars = set.map((v, i) => ({ name: cleanText(v.name) || `Variation ${i + 1}`, notes: toBeats(v.notes, ed.m.bpm).map(n => ({ b: n[0], l: n[1], d: n[2] || 0 })), maxD: 0 }));
      ed.vi = 0; ed.orig = null; ed.isNew = true; ed.dirty = true; ed.sel.clear(); ed.clip = null;
      if (parsed.audio) edSetMediaFile(parsed.audio);
      else { edTouchAll(); edRecalcDur(); edSyncFields(); edSyncAll(); edSyncToggles(); edLoadMedia() }
      ed.hist = [edSnapshot()]; ed.hi = 0;
      edMsg(`Opened ${file.name}. Review the chart, then save it into your crate.`);
    }
  } catch (error) {
    console.error('Could not open chart in editor:', error);
    edMsg(error.message || 'Could not open that chart file.', true);
  } finally { $('#edImportFile').value = '' }
}
function edTestPlay() {
  if (!ed.open || edTest) return;
  if (!edCur().notes.length) { edMsg('Add at least one note to this variation before test play.', true); return }
  const song = edBuildSong('__ed');
  edTest = true; edTestReturnT = ed.t; edPause();
  if (song.video || videoUrls.has(song.id)) {
    setVideo(song, detail => { if (edTest) console.error('Editor test media failed:', detail) });
    vid.muted = true; vid.volume = cfg.vol;
    vid.play().catch(() => {});
  }
  mode = 'wait';
  wipe(() => {
    if (!edTest) return;
    mode = 'game'; B.className = 'game'; show('game'); setup(song, ed.vi);
  });
}
function edReturnFromTest() {
  if (!edTest) return false;
  edTest = false; cleanupGame(G); G = null; vid.pause(); vid.onended = null;
  $('#results').classList.remove('on'); $('#pause').classList.remove('on'); $('#practicePanel').hidden = true;
  mode = 'editor'; B.className = 'editor'; show('chartEditor');
  edSeek(edTestReturnT); edLoadMedia(); edSyncToggles();
  return true;
}

$('#edSave').onclick = edSave;
$('#edTestPlay').onclick = edTestPlay;
$('#edClose').onclick = closeChartEditor;
$('#edOpenFileBtn').onclick = () => $('#edImportFile').click();
$('#edImportFile').onchange = e => edOpenFile(e.target.files[0]);
$('#edExportRitm').onclick = edExportRitm;
$('#edExportFnf').onclick = edExportFnf;
$('#edExportOsu').onclick = edExportOsu;
$('#edDownloadMedia').onclick = edDownloadCurrentMedia;
$('#edTitle').oninput = e => { ed.m.title = e.target.value; edMarkDirty() };
$('#edArtist').oninput = e => { ed.m.artist = e.target.value; edMarkDirty() };
$('#edBpm').onchange = e => edSetBpm(+e.target.value);
$('#edOffset').onchange = e => edSetOffset(+e.target.value);
$('#edDiff').onchange = e => { ed.m.difficulty = +e.target.value; edMarkDirty() };
$('#edPreview').onchange = e => { ed.m.preview = Math.max(0, +e.target.value || 0); edMarkDirty() };
$('#edColor').oninput = e => { ed.m.color = e.target.value; edMarkDirty() };
$('#edLink').oninput = e => {
  const old = ed.m.link; ed.m.link = e.target.value.trim();
  if (ed.mediaMode === 'link') ed.m.video = isLink(ed.m.link) ? ed.m.link : '';
  else if (!ed.m.video || ed.m.video === old) ed.m.video = isLink(ed.m.link) ? ed.m.link : '';
  edMarkDirty(); edLoadMedia();
};
$('#edMedia').onchange = e => { const f = e.target.files[0]; if (f) edSetMediaFile(f); e.target.value = '' };
$('#edClearMedia').onclick = () => {
  if (ed.pendingUrl && !S.some(s => videoUrls.get(s.id) === ed.pendingUrl)) URL.revokeObjectURL(ed.pendingUrl);
  ed.pendingUrl = null; ed.mediaFile = null; ed.mediaBlob = null; ed.mediaMode = 'link';
  videoUrls.delete('__ed'); ed.m.video = isLink(ed.m.link) ? ed.m.link : ''; edMarkDirty(); edLoadMedia();
};
$('#edVarSel').onchange = e => { ed.vi = Math.max(0, Math.min(ed.vars.length - 1, +e.target.value)); ed.sel.clear(); edSyncAll() };
$('#edVarName').onchange = e => { edCur().name = cleanText(e.target.value) || `Variation ${ed.vi + 1}`; edMarkDirty(); edSyncVars() };
$('#edVarAdd').onclick = () => { ed.vars.push({ name: `Variation ${ed.vars.length + 1}`, notes: [], maxD: 0 }); ed.vi = ed.vars.length - 1; ed.sel.clear(); edCommit() };
$('#edVarCopy').onclick = () => {
  const copy = { name: `${edCur().name} copy`, notes: edCur().notes.map(n => ({ ...n })), maxD: edCur().maxD };
  ed.vars.splice(ed.vi + 1, 0, copy); ed.vi++; ed.sel.clear(); edCommit();
};
$('#edVarDel').onclick = () => {
  if (ed.vars.length < 2 || !confirm(`Delete variation “${edCur().name}”?`)) return;
  ed.vars.splice(ed.vi, 1); ed.vi = Math.min(ed.vi, ed.vars.length - 1); ed.sel.clear(); edCommit();
};
$('#edUndo').onclick = edUndo; $('#edRedo').onclick = edRedo;
$('#edPlay').onclick = edTogglePlay;
$('#edStop').onclick = () => { edPause(); edSeek(0) };
$('#edRec').onclick = edToggleRec;
$('#edMetro').onclick = () => { ed.metro = !ed.metro; edSyncToggles() };
$('#edTick').onclick = () => { ed.tick = !ed.tick; edSyncToggles() };
$('#edGhost').onchange = e => { ed.ghost = e.target.checked };
$('#edRecSnap').onchange = e => { ed.recSnap = e.target.checked };
$('#edWaveBtn').onclick = () => { ed.waveOn = !ed.waveOn; edSyncToggles() };
$('#edDir').onclick = () => { ed.down = !ed.down; edSyncToggles() };
$('#edSnap').onchange = e => { ed.div = +e.target.value };
$('#edRate').oninput = e => { ed.rate = +e.target.value; if (ed.vok) vid.playbackRate = ed.rate; $('#edRateLabel').textContent = `${ed.rate.toFixed(2)}×` };
$('#edZoom').oninput = e => { ed.zoom = +e.target.value };
edSeekEl.oninput = () => { ed.seekDrag = true; edSeek(+edSeekEl.value) };
edSeekEl.onchange = () => { ed.seekDrag = false };
$('#edDelete').onclick = edDelSel; $('#edCopy').onclick = edCopy; $('#edCut').onclick = edCut; $('#edPaste').onclick = edPaste;
$('#edMirror').onclick = edMirror; $('#edReverse').onclick = edReverse; $('#edQuant').onclick = edQuant; $('#edToTaps').onclick = edToTaps;
$('#edNudgePrev').onclick = () => edNudge(-1); $('#edNudgeNext').onclick = () => edNudge(1);
$('#edLanePrev').onclick = () => edShiftLane(-1); $('#edLaneNext').onclick = () => edShiftLane(1);
$('#edHoldApply').onclick = edHoldApply;
new ResizeObserver(() => { if (ed.open) edMeasureCanvas() }).observe($('#chartEditor'));

/* ---------- skip long intro ---------- */
const INTRO_SKIP_MIN = 3000, INTRO_SKIP_LEAD = 1500;
let skipEl = null;
const skipBtn = () => skipEl || (skipEl = $('#skipIntro'));
// Looks at EVERY variation: the earliest note of any of them decides.
function introSkipTarget(s, vs) {
  let first = Infinity;
  for (const v of vs) for (const n of v.chart) { const t = n[0] * 60000 / s.bpm + (s.offset || 0); if (t < first) first = t }
  return Number.isFinite(first) && first > INTRO_SKIP_MIN ? first - INTRO_SKIP_LEAD : 0;
}
function canSkipIntro() {
  return !!(G && mode === 'game' && G.state === 'play' && !G.startLeadIn && G.skipTo > 0 && !G.skipped && !(G.other && G.other.remote) && G.t < G.skipTo - 250 && !$('#pause').classList.contains('on'));
}
function skipIntro() {
  if (!canSkipIntro()) return false;
  const g = G; g.skipped = true; g.t = g.skipTo;
  if (g.vok) { try { vid.currentTime = (g.skipTo + audioOutputDelay(ctxA || sfxCtx)) / 1000 } catch (e) {} }
  pulseV = 1; pushP({ k: 1, x: W / 2, y: H / 2, l: 0, m: .5, col: C[0], r: 30, R: Math.min(W, H) * .35, w: 5 });
  skipBtn().hidden = true;
  return true;
}
/* ---------- auto-hide HUD during empty parts of the chart ---------- */
const HUD_LEAD = 2000, HUD_DELAY = 500, HUD_MIN = 2000;
// Returns [hideFrom, showAt] windows (ms) where neither chart has a note or an active hold.
function buildHideGaps(g) {
  if (g.welcomeLessons) return [];
  const lead = Math.max(HUD_LEAD, APP / cfg.speed + 600);
  const all = g.other ? g.notes.concat(g.other.notes) : g.notes;
  const iv = all.map(n => [n.t, n.t + n.dur]).sort((a, b) => a[0] - b[0]);
  const gaps = []; let cover = null;
  for (const [a, b] of iv) {
    if (cover === null) gaps.push([-1e9, a - lead]);
    else if (a > cover) gaps.push([cover + HUD_DELAY, a - lead]);
    cover = cover === null ? b : Math.max(cover, b);
  }
  return gaps.filter(x => x[1] - Math.max(0, x[0]) >= HUD_MIN);
}
function updateHud(tj) {
  const g = G; if (!g || !g.gaps) return;
  while (g.gi < g.gaps.length && g.gaps[g.gi][1] <= tj) g.gi++;
  const gp = g.gaps[g.gi], hide = g.state === 'play' && !!gp && tj >= gp[0];
  if (hide !== g.hudOff) { g.hudOff = hide; $game.classList.toggle('hudOff', hide) }
}
function syncSkipBtn() {
  const b = skipBtn(), on = canSkipIntro();
  if (b.hidden === on) b.hidden = !on;
}

/* ---------- game setup ---------- */
const COUNTDOWN_STEP_MS = 680, START_LEAD_IN_MS = 1000;
function beginStartLeadIn(g, duration, resetTimeline = false) {
  if (G !== g) return;
  if (resetTimeline) g.t = -duration;
  g.startLeadIn = true;
  g.startLeadInRemaining = duration;
  g.startLeadInUntil = performance.now() + duration;
  g.frameNow = performance.now();
  g.state = 'play';
  resetVideoClock(g);
  g.startLeadInTimer = setTimeout(() => {
    if (G !== g || !g.startLeadIn) return;
    g.startLeadIn = false; g.startLeadInTimer = null; g.startLeadInRemaining = 0;
    g.t = 0; g.state = 'count';
    startVideo(g);
  }, duration);
  g.timers.push(g.startLeadInTimer);
}
function setup(s, vi = varIdx(s), mpSetup = null, prac = null) {
  vid.defaultPlaybackRate = 1; vid.playbackRate = 1;
  stopVictoryAudio();
  cleanupGame(G);
  updateViewportMetrics();
  const vs = variants(s);
  const welcomeLessons = welcomeTutorialPending ? buildWelcomeLessons(s) : null;
  const startLeadInMs = prac ? 0 : welcomeLessons ? Math.max(START_LEAD_IN_MS, Math.ceil(APP / Math.max(.5, cfg.speed || 1) + 150)) : START_LEAD_IN_MS;
  const parseNotes = chart => chart.map(n => ({ idx: 0, t: n[0] * 60000 / s.bpm + (s.offset || 0), l: n[1], dur: (n[2] || 0) * 60000 / s.bpm, st: 0 })).sort((a, b) => a.t - b.t).map((n, idx) => (n.idx = idx, n));
  const notes = parseNotes(vs[vi].chart);
  let other = null;
  if (mpSetup) {
    const ovi = Math.min(Math.max(0, mpSetup.peerVi | 0), vs.length - 1);
    other = {
      remote: true,
      side: cfg.otherVar === 'left' ? 'left' : 'right',
      focused: cfg.mpFocus,
      vi: ovi,
      name: mpSetup.peerName || 'Partner',
      varName: vs[ovi].name,
      notes: parseNotes(vs[ovi].chart),
      holds: [null, null, null, null],
      heldKey: [false, false, false, false],
      ni: 0, pr: [0, 0, 0, 0], fl: [0, 0, 0, 0], fading: [], x0: 0, lw: 0
    };
  } else if (cfg.otherVar !== 'off' && vs.length > 1) {
    const ovi = (vi + 1) % vs.length;
    other = {
      remote: false,
      priority: cfg.otherVar,
      side: cfg.otherVar,
      vi: ovi,
      name: vs[ovi].name,
      notes: parseNotes(vs[ovi].chart),
      holds: [null, null, null, null],
      ni: 0, pr: [0, 0, 0, 0], fl: [0, 0, 0, 0], fading: [], x0: 0, lw: 0
    };
  }
  const allNotes = other ? notes.concat(other.notes) : notes;
  welcomeTutorialPending = false;
  const g = G = {
    s, vi, notes, other, holds: [null, null, null, null], fading: [], timers: [], cleanupStart: null, startLeadIn: false, startLeadInTimer: null,
    end: allNotes.reduce((mx, n) => Math.max(mx, n.t + n.dur), 0), t: 0, frameNow: 0, ni: 0, state: 'count',
    hbHintAlpha: cfg.touchHitbox > 0 ? 1 : 0,
    score: 0, ds: 0, combo: 0, max: 0, p: 0, o: 0, m: 0, errs: [],
    pr: [0, 0, 0, 0], fl: [0, 0, 0, 0], hd: [0, 0, 0, 0], intro: 0, red: 0, vok: true,
    welcomeLessons, welcomeLessonIndex: 0,
    lastSc: '0', lastScAt: 0, lastAc: '100.0%', lastProg: -1,
    selfLabel: other && other.remote ? `YOU · ${vs[vi].name.toUpperCase()}` : '',
    otherLabel: other ? (other.remote ? `${other.name.toUpperCase()} · ${other.varName.toUpperCase()}` : `AUTO · ${other.name.toUpperCase()}`) : ''
  };
  updateMpHud();
  g.skipTo = welcomeLessons ? 0 : introSkipTarget(s, vs); g.skipped = false; skipBtn().hidden = true; pickBg();
  g.practice = mpSetup ? null : prac; g.auto = false; g.rate = 1; g.scrollMul = 1; $('#practicePanel').hidden = !g.practice; if (g.practice) initPractice(g);
  g.gaps = buildHideGaps(g); g.gi = 0; g.hudOff = false; $game.classList.remove('hudOff');
  P.length = 0; vid.loop = false;
  const syncAudioOnlyClass = () => {
    if (G === g && mode === 'game') {
      vid.classList.toggle('audioOnly', AUDIO_EXT.test(s.video || '') || (vid.readyState >= 1 && vid.videoWidth === 0));
    }
  };
  vid.onloadedmetadata = () => {
    if (G === g && Number.isFinite(vid.duration)) g.end = Math.max(g.end, vid.duration * 1000);
    syncAudioOnlyClass();
  }; vid.onerror = null;
  vid.onended = () => {
    if (G !== g || g.state !== 'play') return;
    g.mediaEnded = true;
    if (g.t >= g.end) finish();
  };
  if (s.video || videoUrls.has(s.id)) {
    setVideo(s, detail => {
      g.vok = false;
      $('#ttl').textContent = `${s.title} — VIDEO ERROR: ${detail}${location.protocol === 'file:' ? ' (run a local server)' : ''}`;
    });
  } else {
    vLoad = null; vid.pause(); vid.removeAttribute('src'); vid.load(); g.vok = false;
  }
  if (vid.readyState >= 1 && Number.isFinite(vid.duration)) g.end = Math.max(g.end, vid.duration * 1000);
  syncAudioOnlyClass();
  vid.pause(); try { vid.currentTime = 0 } catch (e) {}
  $('#ttl').textContent = `${s.title} — ${s.artist}${varLabel(s, vi)}`;
  $cb.textContent = ''; $jd.style.opacity = 0; $sc.textContent = '0'; $ac.textContent = '100.0%'; $prog.style.transform = 'scaleX(0)';
  lastJdText = ''; lastJdSub = ''; $jdTxt.nodeValue = ''; $jdSub.textContent = ''; $jdSub.hidden = true;
  clearMilestoneUI();
  if (jdAnim) { jdAnim.cancel(); jdAnim = null }
  if (cbAnim) { cbAnim.cancel(); cbAnim = null }
  const seq = ['3', '2', '1', 'GO'], el = $('#count'); let i = 0;
  const step = () => {
    if (G !== g) return;
    el.textContent = seq[i]; el.className = ''; void el.offsetWidth;
    el.className = 'n' + (seq[i] === 'GO' ? ' countGo' : '');
    pushP({ k: 1, x: W / 2, y: H / 2, l: 0, m: .7, col: seq[i] === 'GO' ? C[0] : '#efe4d0', r: 40, R: Math.min(W, H) * .6, w: 6 }); pulseV = 1;
    if (++i < seq.length) g.timers.push(setTimeout(step, COUNTDOWN_STEP_MS));
    else g.timers.push(setTimeout(() => {
      if (G !== g) return;
      el.textContent = ''; el.className = '';
      if (!startLeadInMs) { g.state = 'count'; startVideo(g); return }
      beginStartLeadIn(g, startLeadInMs, true);
    }, COUNTDOWN_STEP_MS));
  };
  g.timers.push(setTimeout(step, 450));
}

/* ---------- judgement ---------- */
const $cv = $('#cv'), $disc = $('#disc'), $prog = $('#prog'), $sc = $('#sc'), $ac = $('#ac'), $jd = $('#jd'), $cb = $('#cb'), $cbMile = $('#cbMile');
const $game = $('#game'), $pause = $('#pause'), $bgCustomModal = $('#bgCustomModal'), $noteCustomModal = $('#noteCustomModal'), $settings = $('#settings'), $mpModal = $('#mpModal'), $mpReady = $('#mpReady');
const cvCtx = $cv.getContext('2d', { alpha: true, desynchronized: true }), discCtx = $disc.getContext('2d');
let pvCtx = null;
let viewW = innerWidth, viewH = innerHeight, viewDpr = Math.min(devicePixelRatio || 1, isCoarse ? 1.5 : 2), gameRectLeft = 0;
function updateViewportMetrics() {
  viewW = $cv.clientWidth || innerWidth;
  viewH = $cv.clientHeight || innerHeight;
  viewDpr = Math.min(devicePixelRatio || 1, isCoarse ? 1.5 : 2);
  gameRectLeft = 0;
}
addEventListener('resize', updateViewportMetrics, { passive: true });
if (window.visualViewport) window.visualViewport.addEventListener('resize', updateViewportMetrics, { passive: true });
const $jdTxt = document.createTextNode(''), $jdSub = document.createElement('small');
$jd.textContent = ''; $jd.append($jdTxt, $jdSub);
let jdAnim = null, cbAnim = null, mileAnim = null, mileTimer = null, lastJdText = '', lastJdSub = '', lastJdCol = '', lastJdGlow = '';
const JD_KF = [{ opacity: 0, transform: 'translateY(16px) scale(.6) skewX(-8deg)' }, { opacity: 1, transform: 'scale(1.12)', offset: .22 }, { opacity: 1, transform: 'scale(1)', offset: .7 }, { opacity: 0, transform: 'translateY(-10px)' }];
const JD_OPT = { duration: 700, fill: 'forwards' };
const CB_KF = [{ transform: 'scale(1.3)' }, { transform: 'scale(1)' }];
const CB_OPT = { duration: 200, easing: 'ease-out' };
const MILE_KF = [
  { opacity: 0, transform: 'translateY(8px) scale(.84)' },
  { opacity: 1, transform: 'scale(1.06)', offset: .18 },
  { opacity: 1, transform: 'scale(1)', offset: .78 },
  { opacity: 0, transform: 'translateY(-6px) scale(.96)' }
];
const MILE_OPT = { duration: 1150, fill: 'forwards', easing: 'cubic-bezier(.2,.9,.2,1)' };
const isComboMilestone = c => c === 100 || (c >= 200 && c % 200 === 0);
function clearMilestoneUI() {
  clearTimeout(mileTimer); mileTimer = null;
  if (mileAnim) { mileAnim.cancel(); mileAnim = null }
  $cb.classList.remove('mile');
  $cbMile.hidden = true;
}
function triggerComboMilestone(combo) {
  if (!cfg.comboFx) return;
  soundCue('milestone');
  $cb.classList.add('mile');
  $cbMile.textContent = `${combo} STREAK`;
  $cbMile.hidden = false;
  if (mileAnim) mileAnim.cancel();
  mileAnim = $cbMile.animate(MILE_KF, MILE_OPT);
  clearTimeout(mileTimer);
  mileTimer = setTimeout(() => { $cb.classList.remove('mile'); $cbMile.hidden = true; }, 1150);
  for (let l = 0; l < 4; l++) pulseNoteViz(l, .75);
  if (L.lw > 0) {
    const leftX = Math.max(12, L.x0 - 10), rightX = Math.min(W - 12, L.x0 + L.lw * 4 + 10);
    const y = L.ry;
    for (const sx of [leftX, rightX]) {
      const dirX = sx < W / 2 ? -1 : 1;
      for (let i = 0; i < 10; i++) {
        const a = (dirX < 0 ? Math.PI : 0) + (Math.random() - .5) * 1.4, sp = 140 + Math.random() * 340;
        pushP({ k: 0, x: sx, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 90, l: 0, m: .42 + Math.random() * .32, col: i % 3 === 0 ? '#fff' : '#ffc83d', s: 2 });
      }
      pushP({ k: 1, x: sx, y, l: 0, m: .5, col: '#ffc83d', r: 10, R: L.lw * 1.1, w: 3.5 });
    }
  }
}
const noteViz = new Float32Array(64), noteVizLane = new Uint8Array(64);
let vizActive = false;
function pulseNoteViz(lane, strength = 1) {
  vizActive = true;
  const center = Math.round((lane + .5) * 16), mirror = 63 - center;
  for (let d = -7; d <= 7; d++) {
    const idx = center + d;
    if (idx >= 0 && idx < 64) {
      const v = strength * (1 - Math.abs(d) / 8) * (.86 + Math.random() * .28);
      if (v > noteViz[idx]) { noteViz[idx] = Math.min(1, v); noteVizLane[idx] = lane }
    }
  }
  for (let d = -4; d <= 4; d++) {
    const idx = mirror + d;
    if (idx >= 0 && idx < 64) {
      const v = strength * .42 * (1 - Math.abs(d) / 5);
      if (v > noteViz[idx]) { noteViz[idx] = Math.min(1, v); noteVizLane[idx] = lane }
    }
  }
}
const lx = l => L.x0 + (l + .5) * L.lw;
function judge(t, col, glow, sub) {
  if (lastJdText !== t) { lastJdText = t; $jdTxt.nodeValue = t }
  const s = sub || '';
  if (lastJdSub !== s) { lastJdSub = s; $jdSub.textContent = s; $jdSub.hidden = !s }
  if (lastJdCol !== col) { lastJdCol = col; $jd.style.color = col }
  if (jdAnim) jdAnim.cancel();
  jdAnim = $jd.animate(JD_KF, JD_OPT);
}
function bumpCombo(pop) {
  const txt = G.combo > 1 ? String(G.combo) : '';
  if ($cb.textContent !== txt) $cb.textContent = txt;
  if (pop && G.combo > 1) {
    if (cbAnim) cbAnim.cancel();
    cbAnim = $cb.animate(CB_KF, CB_OPT);
  }
}
function hapticCue(isHold) {
  if (!cfg.haptics || typeof navigator.vibrate !== 'function') return;
  navigator.vibrate(isHold ? 12 : 20);
}
function hit(n, e, playerInput = true) {
  if (playerInput) G.labelsHidden = true;
  if (playerInput) hapticCue(!!n.dur);
  soundCue('hit');
  bgKick(n.l);
  const ni = n.idx, q = Math.abs(e) <= PW ? 2 : 1;
  if (n.dur) {
    n.st = 1; n.hq = q; G.holds[n.l] = n; G.fl[n.l] = 1; pulseV = .7;
    if (!G.holdRing) G.holdRing = [0, 0, 0, 0];
    G.holdRing[n.l] = .09;
    pulseNoteViz(n.l, .9);
    holdStartBurst(n.l, q);
    if (G.other && G.other.remote) mpSend({ type: 'mp_hit', ni, l: n.l, q: 1, hold: true });
    return;
  }
  n.st = q; G[q === 2 ? 'p' : 'o']++; G.combo++; G.max = Math.max(G.max, G.combo);
  G.score += Math.round((q === 2 ? 300 : 100) * (1 + Math.min(G.combo, 100) / 40)); G.errs.push(e);
  if (G.other && G.other.remote) mpSend({ type: 'mp_hit', ni, l: n.l, q, hold: false });
  pulseNoteViz(n.l, q === 2 ? 1 : .72);
  burst(n.l, q); G.fl[n.l] = 1; pulseV = q === 2 ? 1 : .4;
  judge(q === 2 ? 'PERFECT' : 'OK', q === 2 ? '#efe4d0' : 'rgba(239,228,208,.6)', C[n.l], q === 2 ? '' : e < 0 ? 'early' : 'late'); bumpCombo(true);
  if (isComboMilestone(G.combo)) triggerComboMilestone(G.combo);
}
function endHold(lane, evTime = 0) {
  if (!G || !G.holds[lane]) return;
  const nowT = accurateGameClockMs(evTime);
  const n = G.holds[lane]; G.holds[lane] = null;
  const ni = n.idx;
  if (nowT - audioOffsetMs() < n.t + n.dur - OKW) {
    n.st = -1; n.missT = G.t; G.fading.push(n);
    G.m++; G.combo = 0; G.red = 1;
    soundCue('miss');
    if (G.other && G.other.remote) mpSend({ type: 'mp_hold_end', ni, l: lane, ok: false });
    clearMilestoneUI();
    judge('MISS', '#ff4a1c', '#ff4a1c', 'released hold'); bumpCombo(); return;
  }
  const q = n.hq || 2; n.st = q; G[q === 2 ? 'p' : 'o']++; G.combo++; G.max = Math.max(G.max, G.combo);
  G.score += Math.round((q === 2 ? 360 : 180) * (1 + Math.min(G.combo, 100) / 40));
  if (G.other && G.other.remote) mpSend({ type: 'mp_hold_end', ni, l: lane, ok: true });
  pulseNoteViz(lane, .95);
  burst(lane, q); G.fl[lane] = 1; pulseV = 1;
  judge(q === 2 ? 'HOLD' : 'OK', q === 2 ? '#efe4d0' : 'rgba(239,228,208,.6)', C[lane], 'complete'); bumpCombo(true);
  if (isComboMilestone(G.combo)) triggerComboMilestone(G.combo);
}
function miss(n, y, reason = '') {
  n.st = -1; n.missT = G.t; G.fading.push(n);
  G.m++; G.combo = 0; G.red = 1;
  soundCue('miss');
  if (G.other && G.other.remote) mpSend({ type: 'mp_miss', ni: n.idx, l: n.l });
  clearMilestoneUI();
  judge('MISS', '#ff4a1c', '#ff4a1c', reason); bumpCombo();
}
function press(l, evTime = 0) {
  if (!G || G.auto || G.state !== 'play' || G.startLeadIn) return;
  G.pr[l] = 1;
  pulseNoteViz(l, .38);
  if (G.other && G.other.remote) mpSend({ type: 'mp_key', l, down: true });
  const tj = accurateGameClockMs(evTime) - audioOffsetMs();
  let earlyNote = null;
  for (let i = G.ni; i < G.notes.length; i++) {
    const n = G.notes[i], dtNote = n.t - tj, delta = Math.abs(dtNote);
    if (dtNote > MISSW) break;
    if (n.st || n.l !== l) continue;
    if (delta <= OKW) { hit(n, -dtNote); return }
    if (!earlyNote && dtNote > OKW && dtNote <= MISSW) earlyNote = n;
  }
  if (earlyNote) miss(earlyNote, L.ry, 'too early');
}

/* ---------- VFX ---------- */
function pushP(p) {
  if (P.length >= 1200) {
    const drop = Math.floor(Math.random() * P.length);
    P[drop] = P[P.length - 1];
    P.pop();
  }
  P.push(p);
}
const tintCache = {};
function tint(hex, k) {
  const key = hex + k;
  if (tintCache[key]) return tintCache[key];
  const n = parseInt(hex.slice(1), 16), m = v => Math.round(v + (255 - v) * k);
  return tintCache[key] = 'rgb(' + m(n >> 16 & 255) + ',' + m(n >> 8 & 255) + ',' + m(n & 255) + ')';
}
function clearCanvasCache(map) {
  for (const v of map.values()) {
    const list = v instanceof HTMLCanvasElement ? [v] : Array.isArray(v.canvases) ? v.canvases : [...(v.idle || []), ...(v.active || [])];
    for (const cv of list) if (cv) { cv.width = 0; cv.height = 0 }
  }
  map.clear();
}
const glowSpriteCache = new Map();
function getGlowSprite(col) {
  let sp = glowSpriteCache.get(col);
  if (sp) return sp;
  const size = 128, half = 64;
  sp = document.createElement('canvas');
  sp.width = size; sp.height = size;
  const gx = sp.getContext('2d');
  const g = gx.createRadialGradient(half, half, 0, half, half, half);
  g.addColorStop(0, col);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  gx.fillStyle = g;
  gx.fillRect(0, 0, size, size);
  if (glowSpriteCache.size > 32) clearCanvasCache(glowSpriteCache);
  glowSpriteCache.set(col, sp);
  return sp;
}
function stepP(p, s, defDrag = Math.pow(.02, s), defGrav = 520 * s) {
  const f = p.dr === undefined ? defDrag : Math.pow(p.dr, s);
  const g = p.g === undefined ? defGrav : p.g * s;
  p.vx *= f; p.vy = p.vy * f + g;
  p.x += p.vx * s; p.y += p.vy * s;
}
/* OLD_SPLASH */
// Classic perfect-hit splash. Particle count is fixed; "scale" (splash range) only changes size and reach.
function perfectSplash(l, scale, o) {
  const push = o ? o.push : pushP, x = o ? o.x : lx(l), y = o ? o.y : L.ry, base = o ? o.lw : L.lw;
  const col = C[l], n = Math.round(52 * (isCoarse ? .62 : 1)), R = base * scale;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (Math.random() - .5) * Math.PI * 1.9, sp = (180 + Math.random() * 1000) * scale;
    push({ k: 0, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, l: 0, m: .35 + Math.random() * .55, col: Math.random() < .3 ? '#fff' : col, s: 1 + Math.random() * 3 });
  }
  push({ k: 1, x, y, l: 0, m: .45, col, r: R * .3, R: R * .95, w: 4 });
  push({ k: 3, x, y, l: 0, m: .3, col, R: R * 2.6 });
  push({ k: 2, x, y, l: 0, m: .55, col, R: R * 2.6, rot: Math.random() * 6 });
  push({ k: 3, x, y, l: 0, m: .16, col: '#fff', R: R * 1.1 });
}
function drawFx(c, p, q, s, run, defDrag, defGrav) {
  const k = p.k;
  if (k === 0) {
    if (run) stepP(p, s, defDrag, defGrav);
    c.strokeStyle = p.col; c.globalAlpha = 1 - q; c.lineWidth = p.s * (1 - q * .6);
    c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); c.stroke();
  } else if (k === 1) {
    c.strokeStyle = p.col; c.globalAlpha = (1 - q) * .9; c.lineWidth = Math.max(.5, (1 - q) * p.w);
    c.beginPath(); c.arc(p.x, p.y, p.r + (p.R - p.r) * ease(q), 0, 7); c.stroke();
  } else if (k === 2) {
    const a = ease(q), r0 = p.R * .3 * a, r1 = p.R * a;
    c.strokeStyle = p.col; c.globalAlpha = 1 - q; c.lineWidth = 3 * (1 - q);
    c.beginPath();
    for (let j = 0; j < 10; j++) { const t = p.rot + j * Math.PI / 5, ca = Math.cos(t), sa = Math.sin(t); c.moveTo(p.x + ca * r0, p.y + sa * r0); c.lineTo(p.x + ca * r1, p.y + sa * r1) }
    c.stroke();
  } else if (k === 3) {
    c.globalAlpha = (1 - q) * .8;
    c.drawImage(getGlowSprite(p.col), p.x - p.R, p.y - p.R, p.R * 2, p.R * 2);
  } else if (k === 5) { // droplet with tapered tail
    if (run) stepP(p, s, defDrag, defGrav);
    const r = p.s * (1 - q * .55), sp = Math.hypot(p.vx, p.vy) || 1, ux = p.vx / sp, uy = p.vy / sp, tl = Math.min(sp * .05, p.s * 11) * (1 - q * .4);
    c.globalAlpha = Math.min(1, (1 - q) * 1.4); c.fillStyle = p.col;
    c.beginPath(); c.moveTo(p.x - uy * r, p.y + ux * r); c.lineTo(p.x - ux * tl, p.y - uy * tl); c.lineTo(p.x + uy * r, p.y - ux * r); c.closePath(); c.fill();
    c.beginPath(); c.arc(p.x, p.y, r, 0, 7); c.fill();
    if (r > 2) { c.globalAlpha *= .7; c.fillStyle = '#fff'; c.beginPath(); c.arc(p.x - r * .28, p.y - r * .28, r * .38, 0, 7); c.fill() }
  } else if (k === 6) { // ember
    if (run) stepP(p, s, defDrag, defGrav);
    c.globalAlpha = (1 - q) * .8; c.fillStyle = p.col;
    c.beginPath(); c.arc(p.x, p.y, p.s * (1 - q * .4), 0, 7); c.fill();
  } else if (k === 7) { // 4-point sparkle
    if (run) stepP(p, s, defDrag, defGrav);
    const R = p.R * Math.sin(Math.PI * Math.min(1, q));
    if (R < .5) return;
    c.globalAlpha = Math.min(1, (1 - q) * 1.6); c.fillStyle = p.col;
    c.save(); c.translate(p.x, p.y); c.rotate(p.rot + q * p.spin);
    c.beginPath(); c.moveTo(0, -R); c.quadraticCurveTo(R * .12, -R * .12, R, 0); c.quadraticCurveTo(R * .12, R * .12, 0, R); c.quadraticCurveTo(-R * .12, R * .12, -R, 0); c.quadraticCurveTo(-R * .12, -R * .12, 0, -R);
    c.fill(); c.restore();
  } else if (k === 8) { // flattened ripple
    const rad = p.r + (p.R - p.r) * ease(q);
    c.strokeStyle = p.col; c.globalAlpha = (1 - q) * .8; c.lineWidth = Math.max(.5, (1 - q) * p.w);
    c.beginPath(); c.ellipse(p.x, p.y, rad, rad * p.sq, 0, 0, 7); c.stroke();
  } else if (k === 9) { // water spout
    const h = p.R * Math.sin(Math.PI * Math.pow(Math.min(1, q), .6)), w = p.w * (1 - q * .5);
    c.globalAlpha = (1 - q) * .6; c.fillStyle = p.col;
    c.beginPath(); c.moveTo(p.x - w, p.y); c.quadraticCurveTo(p.x - w * .3, p.y + p.sd * h * .6, p.x, p.y + p.sd * h); c.quadraticCurveTo(p.x + w * .3, p.y + p.sd * h * .6, p.x + w, p.y); c.closePath(); c.fill();
  }
}
function holdStartBurst(l, q) {
  if (!(L.lw > 0)) return;
  const x = lx(l), y = L.ry, col = C[l], R = L.lw, sc = q === 2 ? 1 : .74;
  const dir = L.dir || -1, baseA = dir < 0 ? -Math.PI / 2 : Math.PI / 2;
  const n = Math.round((q === 2 ? 18 : 10) * (isCoarse ? .65 : 1));
  for (let i = 0; i < n; i++) {
    const a = baseA + (Math.random() - .5) * Math.PI * 1.45, sp = (140 + Math.random() * 380) * sc;
    pushP({ k: 0, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, l: 0, m: .22 + Math.random() * .26, col: Math.random() < .35 ? '#fff' : col, s: 1.4 + Math.random() * 2.2 });
  }
  pushP({ k: 8, x, y, l: 0, m: .34, col, r: R * .18, R: R * .95 * sc, sq: .42, w: 4.5 });
  pushP({ k: 3, x, y, l: 0, m: .22, col: '#fff', R: R * .62 * sc });
  pushP({ k: 3, x, y, l: 0, m: .28, col, R: R * 1.15 * sc });
}
function holdVfx(l, s, x = lx(l), y = L.ry, R = L.lw, pal = C, isAuto = false, dir = L.dir || -1) {
  if (!(R > 0) || !(s > 0)) return;
  const col = pal[l], mult = (isAuto ? .42 : 1) * (isCoarse ? .65 : 1), scR = R / 92;
  const baseA = dir < 0 ? -Math.PI / 2 : Math.PI / 2;
  const sparkRate = 58 * mult;
  const sn = Math.floor(sparkRate * s) + (Math.random() < (sparkRate * s) % 1 ? 1 : 0);
  const spread = isAuto ? .9 : 1.18;
  for (let i = 0; i < sn; i++) {
    const a = baseA + (Math.random() - .5) * Math.PI * spread;
    const sp = (115 + Math.random() * 290) * scR;
    pushP({
      k: 0, x: x + (Math.random() - .5) * R * .26, y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      l: 0, m: .16 + Math.random() * .2,
      col: Math.random() < .32 ? '#fff' : col,
      s: isAuto ? 1.1 + Math.random() * 1.1 : 1.3 + Math.random() * 1.9,
      g: dir < 0 ? 320 : -320, dr: .08
    });
  }
  if (Math.random() < 18 * mult * s) {
    pushP({
      k: 6, x: x + (Math.random() - .5) * R * .34, y,
      vx: (Math.random() - .5) * R * 1.4,
      vy: dir * (90 + Math.random() * 150) * scR,
      l: 0, m: .26 + Math.random() * .26,
      col: Math.random() < .38 ? '#fff' : col,
      s: 1.5 + Math.random() * 2.1, g: 0, dr: .25
    });
  }
  if (Math.random() < (isAuto ? 5 : 13) * mult * s) {
    pushP({
      k: 7, x: x + (Math.random() - .5) * R * .48, y: y + (Math.random() - .5) * 14,
      vx: (Math.random() - .5) * R * 1.7,
      vy: -dir * (40 + Math.random() * 120) * scR,
      l: 0, m: .24 + Math.random() * .22,
      col: Math.random() < .5 ? '#fff' : col,
      R: Math.max(4, R * (.09 + Math.random() * .09)),
      rot: Math.random() * 6.28, spin: (Math.random() - .5) * 8, g: 0, dr: .2
    });
  }
}
function burst(l, q) {
  if (q === 2 && !cfg.perfectSplash) return;
  if (q === 2) { perfectSplash(l, cfg.splashIntensity); return }
  const x = lx(l), y = L.ry, col = C[l], n = Math.round(16 * (isCoarse ? .62 : 1)), R = L.lw;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (Math.random() - .5) * Math.PI * 1.2, sp = 110 + Math.random() * 210;
    pushP({ k: 0, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, l: 0, m: .26 + Math.random() * .34, col: Math.random() < .32 ? '#fff' : col, s: 1 + Math.random() * 2.8 });
  }
  pushP({ k: 1, x, y, l: 0, m: .38, col, r: R * .24, R: R * .78, w: 6 });
  pushP({ k: 3, x, y, l: 0, m: .26, col, R: R * .85 });
  shake = Math.max(shake, 2.5);
}
function autoBurst(x, y, l, R = L.lw, pal = C) {
  const col = pal[l], n = isCoarse ? 8 : 14;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (Math.random() - .5) * Math.PI * 1.4, sp = 95 + Math.random() * 260;
    pushP({ k: 0, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, l: 0, m: .24 + Math.random() * .28, col: Math.random() < .25 ? '#fff' : col, s: 1 + Math.random() * 2 });
  }
  pushP({ k: 1, x, y, l: 0, m: .32, col, r: R * .22, R: R * 1.05, w: 3.5 });
}

/* ---------- drawing helpers ---------- */
const STAR_PTS = Array.from({ length: 8 }, (_, i) => {
  const a = -Math.PI / 2 + i * Math.PI / 4;
  return [Math.cos(a), Math.sin(a), i % 2 === 0 ? 1.22 : .48];
});
const HEX_PTS = Array.from({ length: 6 }, (_, i) => {
  const a = Math.PI / 6 + i * Math.PI / 3;
  return [Math.cos(a), Math.sin(a)];
});
function shp(c, l, x, y, r, style = cfg.noteStyle, maxHalfW = Infinity) {
  c.beginPath();
  if (style === 'arrows') {
    const R = r * 1.18, tip = R, neck = -R * .08, wing = R * .92, shaft = R * .42, tail = -R * .92;
    if (l === 0) {
      c.moveTo(x - tip, y); c.lineTo(x - neck, y + wing); c.lineTo(x - neck, y + shaft);
      c.lineTo(x - tail, y + shaft); c.lineTo(x - tail, y - shaft); c.lineTo(x - neck, y - shaft); c.lineTo(x - neck, y - wing);
    } else if (l === 1) {
      c.moveTo(x, y + tip); c.lineTo(x + wing, y + neck); c.lineTo(x + shaft, y + neck);
      c.lineTo(x + shaft, y + tail); c.lineTo(x - shaft, y + tail); c.lineTo(x - shaft, y + neck); c.lineTo(x - wing, y + neck);
    } else if (l === 2) {
      c.moveTo(x, y - tip); c.lineTo(x - wing, y - neck); c.lineTo(x - shaft, y - neck);
      c.lineTo(x - shaft, y - tail); c.lineTo(x + shaft, y - tail); c.lineTo(x + shaft, y - neck); c.lineTo(x + wing, y - neck);
    } else {
      c.moveTo(x + tip, y); c.lineTo(x + neck, y - wing); c.lineTo(x + neck, y - shaft);
      c.lineTo(x + tail, y - shaft); c.lineTo(x + tail, y + shaft); c.lineTo(x + neck, y + shaft); c.lineTo(x + neck, y + wing);
    }
    c.closePath();
  } else if (style === 'bars') {
    const bw = Math.min(maxHalfW, r * 1.48), bh = r * .46;
    c.roundRect(x - bw, y - bh, bw * 2, bh * 2, bh * .85);
  } else if (style === 'rings') {
    c.arc(x, y, r * 1.04, 0, Math.PI * 2);
  } else if (style === 'stars') {
    for (let i = 0; i < 8; i++) {
      const pt = STAR_PTS[i], rad = r * pt[2];
      if (i === 0) c.moveTo(x + pt[0] * rad, y + pt[1] * rad);
      else c.lineTo(x + pt[0] * rad, y + pt[1] * rad);
    }
    c.closePath();
  } else if (style === 'hex') {
    const rad = r * 1.12;
    for (let i = 0; i < 6; i++) {
      const pt = HEX_PTS[i];
      if (i === 0) c.moveTo(x + pt[0] * rad, y + pt[1] * rad);
      else c.lineTo(x + pt[0] * rad, y + pt[1] * rad);
    }
    c.closePath();
  } else {
    if (l === 0) c.arc(x, y, r, 0, 7);
    else if (l === 1) { c.moveTo(x, y - r * 1.1); c.lineTo(x + r * 1.1, y + r * .8); c.lineTo(x - r * 1.1, y + r * .8); c.closePath() }
    else if (l === 2) { c.moveTo(x, y - r * 1.25); c.lineTo(x + r * 1.25, y); c.lineTo(x, y + r * 1.25); c.lineTo(x - r * 1.25, y); c.closePath() }
    else c.roundRect(x - r, y - r, r * 2, r * 2, r * .3);
  }
}
function drawNoteCore(ox, l, x, y, rr, style, maxHalfW) {
  if (style === 'bars') {
    const bw = Math.min(maxHalfW, rr * 1.48) * .68, bh = rr * .46 * .3;
    ox.beginPath();
    ox.roundRect(x - bw, y - bh, bw * 2, bh * 2, bh);
    ox.fillStyle = 'rgba(255,255,255,.55)';
    ox.fill();
  } else if (style === 'rings') {
    ox.beginPath(); ox.arc(x, y, rr * .62, 0, Math.PI * 2);
    ox.fillStyle = 'rgba(15,12,11,.85)'; ox.fill();
    ox.beginPath(); ox.arc(x, y, rr * .34, 0, Math.PI * 2);
    ox.lineWidth = 2; ox.strokeStyle = 'rgba(255,255,255,.78)'; ox.stroke();
    ox.beginPath(); ox.arc(x, y, rr * .13, 0, Math.PI * 2);
    ox.fillStyle = '#0f0c0b'; ox.fill();
  } else if (style === 'arrows') {
    shp(ox, l, x, y, rr * .46, 'arrows', maxHalfW);
    ox.fillStyle = 'rgba(15,12,11,.48)';
    ox.fill();
  } else if (style === 'stars') {
    shp(ox, l, x, y, rr * .42, 'stars', maxHalfW);
    ox.fillStyle = 'rgba(255,255,255,.48)';
    ox.fill();
  } else if (style === 'hex') {
    shp(ox, l, x, y, rr * .52, 'hex', maxHalfW);
    ox.fillStyle = 'rgba(15,12,11,.55)';
    ox.fill();
  } else {
    shp(ox, l, x, y, rr * .45, 'geo', maxHalfW);
    ox.fillStyle = 'rgba(15,12,11,.55)';
    ox.fill();
  }
}
function drawHoldBody(c, x, yStart, yEnd, holdW, col, alpha, hLimit = Infinity) {
  const top = Math.min(yStart, yEnd), len = Math.abs(yEnd - yStart);
  if (len <= 0) return;
  const visTop = hLimit < Infinity ? Math.max(top, -holdW) : top;
  const visBot = hLimit < Infinity ? Math.min(top + len, hLimit + holdW) : top + len;
  c.fillStyle = col;
  if (cfg.holdStyle === 'striped') {
    if (visBot > visTop) {
      c.globalAlpha = alpha * .26;
      c.fillRect(x - holdW / 2, visTop, holdW, visBot - visTop);
      const step = Math.max(9, holdW * .44), barH = Math.max(4, step * .45);
      const firstStep = Math.max(0, Math.floor((visTop - top) / step));
      c.globalAlpha = alpha * .92;
      for (let y = top + firstStep * step; y < visBot - 2; y += step) {
        const drawY = Math.max(y, visTop);
        const hBar = Math.min(barH - (drawY - y), top + len - drawY, visBot - drawY);
        if (hBar > 0) c.fillRect(x - holdW * .44, drawY, holdW * .88, hBar);
      }
    }
    if (yEnd >= -holdW && yEnd <= hLimit + holdW) {
      c.globalAlpha = alpha;
      c.beginPath(); c.arc(x, yEnd, holdW / 2, 0, Math.PI * 2); c.fill();
    }
  } else if (cfg.holdStyle === 'taper') {
    const w0 = holdW * .54, w1 = holdW * .16;
    c.globalAlpha = alpha * .85;
    c.beginPath();
    c.moveTo(x - w0, yStart);
    c.lineTo(x + w0, yStart);
    c.lineTo(x + w1, yEnd);
    c.lineTo(x - w1, yEnd);
    c.closePath();
    c.fill();
    if (yEnd >= -holdW && yEnd <= hLimit + holdW) {
      c.globalAlpha = alpha;
      c.beginPath(); c.arc(x, yEnd, w1, 0, Math.PI * 2); c.fill();
    }
  } else {
    if (visBot > visTop) {
      c.globalAlpha = alpha;
      c.fillRect(x - holdW / 2, visTop, holdW, visBot - visTop);
    }
    if (yEnd >= -holdW && yEnd <= hLimit + holdW) {
      c.globalAlpha = alpha;
      c.beginPath(); c.arc(x, yEnd, holdW / 2, 0, Math.PI * 2); c.fill();
    }
  }
}
function fit(cv) {
  const maxRatio = isCoarse ? 1.5 : 2, r = Math.min(devicePixelRatio || 1, maxRatio), w = cv.clientWidth, h = cv.clientHeight;
  const pixelW = Math.round(w * r), pixelH = Math.round(h * r);
  if (cv.width !== pixelW || cv.height !== pixelH) { cv.width = pixelW; cv.height = pixelH }
  return [w, h, r];
}

const noteSpriteCache = new Map();
function getNoteSprites(rr, isAuto, pal, lw = rr / .3, dpr = viewDpr) {
  const key = `${isAuto ? 1 : 0}:${pal === C_OTHER ? 1 : 0}:${cfg.noteStyle}:${Math.round(cfg.noteGlow * 100)}:${Math.round(rr * 2)}:${Math.round(lw)}:${Math.round(dpr * 100)}`;
  let entry = noteSpriteCache.get(key);
  if (entry) return entry;
  const blur = (isAuto ? 14 : 22) * cfg.noteGlow, maxHalfW = lw * .44, pad = Math.ceil(Math.max(rr * 1.35, maxHalfW) + blur * .85 + 2), size = pad * 2;
  const pxSize = Math.ceil(size * dpr);
  const canvases = [0, 1, 2, 3].map(l => {
    const oc = document.createElement('canvas');
    oc.width = pxSize; oc.height = pxSize;
    const ox = oc.getContext('2d'), col = pal[l];
    ox.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (blur > 0) { ox.shadowColor = col; ox.shadowBlur = blur }
    shp(ox, l, pad, pad, rr, cfg.noteStyle, maxHalfW); ox.fillStyle = col; ox.fill();
    ox.shadowBlur = 0;
    ox.lineWidth = isAuto ? 2.2 : 3; ox.strokeStyle = 'rgba(255,255,255,.82)'; ox.stroke();
    drawNoteCore(ox, l, pad, pad, rr, cfg.noteStyle, maxHalfW);
    return oc;
  });
  entry = { canvases, size, half: pad };
  if (noteSpriteCache.size > 16) clearCanvasCache(noteSpriteCache);
  noteSpriteCache.set(key, entry);
  return entry;
}

const recSpriteCache = new Map();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => recSpriteCache.clear());
function getReceptorSprites(rr, isAuto, pal, lw, dpr, noteAlpha, laneLabels) {
  const key = `${isAuto ? 1 : 0}:${pal === C_OTHER ? 1 : 0}:${cfg.noteStyle}:${Math.round(rr * 2)}:${Math.round(lw)}:${Math.round(dpr * 100)}:${Math.round(noteAlpha * 100)}:${isAuto ? '' : laneLabels.join('\0')}`;
  let entry = recSpriteCache.get(key);
  if (entry) return entry;
  const maxHalfW = lw * .44, recR = rr * 1.1, pad = Math.ceil(Math.max(recR * 1.45, maxHalfW) + 5), size = pad * 2;
  const renderScale = Math.min(2.5, dpr * 1.25), pxSize = Math.ceil(size * renderScale);
  const strokeW = isAuto ? 2.2 : 3, recAlpha = isAuto ? .62 : .9;
  const fontStr = isAuto ? '' : `800 ${Math.max(14, Math.min(20, lw * .22))}px "Bricolage Grotesque",sans-serif`;
  const make = active => [0, 1, 2, 3].map(l => {
    const oc = document.createElement('canvas');
    oc.width = pxSize; oc.height = pxSize;
    const ox = oc.getContext('2d'), col = pal[l];
    ox.setTransform(renderScale, 0, 0, renderScale, 0, 0);
    shp(ox, l, pad, pad, recR, cfg.noteStyle, maxHalfW);
    ox.globalAlpha = (active ? .63 : .08) * noteAlpha;
    ox.fillStyle = col;
    ox.fill();
    ox.globalAlpha = recAlpha;
    ox.strokeStyle = col;
    ox.lineWidth = strokeW;
    ox.stroke();
    if (isAuto) {
      shp(ox, l, pad, pad, rr * .22, cfg.noteStyle, maxHalfW);
      ox.globalAlpha = active ? .67 : .22;
      ox.fillStyle = '#efe4d0';
      ox.fill();
    } else {
      ox.globalAlpha = active ? 1 : .5;
      ox.fillStyle = active ? '#0f0c0b' : '#efe4d0';
      ox.font = fontStr;
      ox.textAlign = 'center';
      ox.textBaseline = 'middle';
      ox.fillText(laneLabels[l], pad, pad + 1);
    }
    return oc;
  });
  entry = { idle: make(false), active: make(true), size, half: pad };
  if (recSpriteCache.size > 16) clearCanvasCache(recSpriteCache);
  recSpriteCache.set(key, entry);
  return entry;
}

function drawGameVisualizer(c, w, h, s) {
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = .16;
  c.fillStyle = '#efe4d0';
  c.fillRect(0, h - 2, w, 1.5);
  if (vizActive) {
    const count = noteViz.length, gap = 2, stepW = w / count, barW = Math.max(1, stepW - gap), maxH = Math.min(62, h * .13);
    const decay = Math.exp(-s * 9.5);
    let any = false;
    for (let i = 0; i < count; i++) {
      const level = noteViz[i];
      if (level > .004) {
        any = true;
        noteViz[i] = level * decay;
        const barH = 2.5 + Math.sqrt(level * Math.sqrt(level)) * maxH;
        c.globalAlpha = .16 + level * .58;
        c.fillStyle = level > .02 ? C[noteVizLane[i]] : '#efe4d0';
        c.fillRect(i * stepW + gap * .5, h - barH, barW, barH);
      } else if (level !== 0) {
        noteViz[i] = 0;
      }
    }
    if (!any) vizActive = false;
  }
  c.globalCompositeOperation = 'source-over';
}

const titleCanvas = $('#titleCv'), titleCtx = titleCanvas.getContext('2d');
const titleColors = ['#ff4a1c', '#ffc83d', '#4fe3b0', '#6aa8ff'];
const titleParticles = Array.from({ length: 104 }, (_, i) => ({
  angle: Math.random() * Math.PI * 2,
  radius: .72 + Math.random() * 2.45,
  speed: .000018 + Math.random() * .000045,
  size: .7 + Math.random() * 2,
  bin: i % 64
}));
let titleEnergy = 0, titleHit = 0, titleLastBass = 0, titleLastHitAt = 0, titleRotation = 0;
function drawTitle(now) {
  const [w, h, r] = fit(titleCanvas), c = titleCtx;
  c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, w, h);
  spec(now);
  let bass = 0, body = 0;
  for (let i = 0; i < 8; i++) bass += bins[i];
  for (let i = 8; i < 28; i++) body += bins[i];
  bass /= 8 * 255; body /= 20 * 255;
  const target = Math.min(1, bass * 2.8 + body * .55), sec = Math.min(.05, dt / 1000);
  titleEnergy += (target - titleEnergy) * (target > titleEnergy ? .42 : .12);
  if (bass > .12 && bass - titleLastBass > .035 && now - titleLastHitAt > 150) {
    titleHit = Math.min(1, .34 + bass);
    titleLastHitAt = now;
  }
  titleLastBass += (bass - titleLastBass) * .32;
  titleHit *= Math.exp(-sec * 3.2);
  titleRotation += sec * (.06 + titleEnergy * .11);
  const titleRoot = $('#title');
  titleRoot.style.setProperty('--audio-pulse', titleEnergy.toFixed(3));
  titleRoot.style.setProperty('--logo-scale', (1 + titleEnergy * .028).toFixed(3));
  titleRoot.style.setProperty('--logo-glow', `${16 + titleEnergy * 48}px`);
  titleRoot.style.setProperty('--logo-glow-alpha', (.1 + titleEnergy * .3).toFixed(3));
  titleRoot.style.setProperty('--play-scale', (1 + titleEnergy * .05).toFixed(3));
  titleRoot.style.setProperty('--play-glow', `${20 + titleEnergy * 46}px`);
  titleRoot.style.setProperty('--play-glow-alpha', (.15 + titleEnergy * .34).toFixed(3));
  titleRoot.style.setProperty('--footer-opacity', (.62 + titleEnergy * .38).toFixed(3));

  const cx = w * .5, cy = h * .46, unit = Math.min(w, h), base = unit * (.175 + titleEnergy * .012);
  c.globalCompositeOperation = 'lighter';
  for (let ring = 0; ring < 4; ring++) {
    const rr = base + ring * unit * .025 + titleHit * unit * (.012 + ring * .003);
    c.beginPath(); c.arc(cx, cy, rr, 0, Math.PI * 2);
    c.strokeStyle = ring % 2 ? '#4fe3b0' : '#ff4a1c';
    c.lineWidth = ring === 0 ? 1.4 : .8;
    c.globalAlpha = .12 + titleEnergy * .18 + titleHit * .17 - ring * .018;
    c.stroke();
  }
  for (let i = 0; i < 64; i++) {
    const value = bins[i] / 255, angle = i / 64 * Math.PI * 2 + titleRotation;
    const start = base + unit * .012, length = unit * (.008 + value * .075 + titleHit * .012);
    c.beginPath();
    c.moveTo(cx + Math.cos(angle) * start, cy + Math.sin(angle) * start);
    c.lineTo(cx + Math.cos(angle) * (start + length), cy + Math.sin(angle) * (start + length));
    c.strokeStyle = titleColors[(i >> 4) % titleColors.length];
    c.lineWidth = 1 + value * 2.2; c.globalAlpha = .12 + value * .78;
    c.stroke();
  }
  for (const p of titleParticles) {
    const angle = p.angle + now * p.speed, value = bins[p.bin] / 255;
    const distance = base * (1.45 + p.radius) + titleHit * unit * .08 * p.radius;
    const x = cx + Math.cos(angle) * distance, y = cy + Math.sin(angle) * distance;
    c.fillStyle = titleColors[(p.bin >> 4) % titleColors.length];
    c.globalAlpha = .12 + value * .54 + titleHit * .18;
    c.fillRect(x, y, p.size + value * 2, p.size + value * 2);
  }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
}

let discGrad = null, discGradR = 0;
function drawDisc(now) {
  const [w, h, r] = fit($disc), c = discCtx; c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, w, h); spec(now);
  let bass = 0; for (let i = 0; i < 6; i++) bass += bins[i]; bass /= 1530; ang += .0005 * dt + bass * .012;
  const cx = w / 2, cy = h * .46, R = Math.min(w, h) * .28 * (1 + bass * .04);
  c.save(); c.translate(cx, cy); c.rotate(-ang * .4); c.lineCap = 'round'; c.lineWidth = R * .03;
  for (let i = 0; i < 128; i++) { const v = bins[i < 64 ? i : 127 - i] / 255, a = i / 128 * Math.PI * 2, l = R * (.05 + v * .55);
    c.strokeStyle = C[(i >> 5) % 4]; c.globalAlpha = .3 + v * .7; c.beginPath(); c.moveTo(Math.cos(a) * R * 1.12, Math.sin(a) * R * 1.12); c.lineTo(Math.cos(a) * (R * 1.12 + l), Math.sin(a) * (R * 1.12 + l)); c.stroke() }
  c.restore(); c.globalAlpha = 1;
  c.save(); c.translate(cx, cy); c.rotate(ang);
  if (!discGrad || Math.abs(discGradR - R) > .5) {
    discGradR = R;
    discGrad = c.createRadialGradient(0, 0, R * .2, 0, 0, R);
    discGrad.addColorStop(0, '#201a17'); discGrad.addColorStop(1, '#0a0807');
  }
  c.fillStyle = discGrad; c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill();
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

let flCache = null, flCacheKey = '';
function getFlGrads(c, ry, dir, h, pal) {
  const key = `${ry}:${dir}:${h}:${pal === C_OTHER ? 1 : 0}`;
  if (flCache && flCacheKey === key) return flCache;
  flCacheKey = key;
  flCache = pal.map(col => {
    const g = c.createLinearGradient(0, ry, 0, ry + dir * h * .6);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    return g;
  });
  return flCache;
}

function drawBoard(c, { x0, lw, ry, dir, D, notes, ni, holds, fading, nowT, pr, fl, e, s, h, tj, approach, pul, isAuto, palette = C, noteAlpha = isAuto ? .8 : 1, label, dpr }) {
  const ryIntro = ry - dir * (1 - e) * 140, rr = lw * .3 * cfg.noteScale, maxHalfW = lw * .44;
  const holdBaseW = cfg.noteStyle === 'bars' ? Math.min(lw * .76, rr * 1.9) : rr * 1.2;

  const laneOp = isAuto ? cfg.laneAlpha * .68 : cfg.laneAlpha;
  if (laneOp > .002) {
    c.globalAlpha = e * laneOp;
    c.fillStyle = '#0c0908';
    c.fillRect(x0, 0, lw * 4, h);
  }
  const lineOp = (isAuto ? .04 : .07) * (.25 + .75 * Math.min(1, cfg.laneAlpha / .62));
  c.globalAlpha = e * lineOp;
  c.fillStyle = '#efe4d0';
  for (let i = 0; i <= 4; i++) c.fillRect(x0 + i * lw - .5, 0, 1, h);

  if (label) {
    c.globalAlpha = e * (isAuto ? .48 : .68);
    c.fillStyle = '#efe4d0';
    c.font = `${Math.max(9, Math.min(12, lw * .16))}px "DM Mono",monospace`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(label, x0 + lw * 2, Math.max(12, Math.min(h - 12, ryIntro - dir * (rr * 1.65))));
  }

  c.globalCompositeOperation = 'lighter';
  const flGrads = getFlGrads(c, ry, dir, h, palette);
  const flTop = dir > 0 ? ry : ry - h * .6, flH = h * .6;
  for (let l = 0; l < 4; l++) {
    pr[l] = Math.max(0, pr[l] - s * 6);
    fl[l] = Math.max(0, fl[l] - s * 3);
    if (fl[l] > 0) {
      c.globalAlpha = fl[l] * (isAuto ? .24 : .4) * e;
      c.fillStyle = flGrads[l];
      c.fillRect(x0 + l * lw, flTop, lw, flH);
    }
  }

  for (let l = 0; l < 4; l++) {
    const n = holds[l]; if (!n) continue;
    const x = x0 + (l + .5) * lw, col = palette[l], tailY = ry + dir * Math.max(0, n.t + n.dur - tj) / approach * D;
    const pulse = .5 + .5 * Math.sin(nowT * .028 + l * 1.4);
    const pulseW = holdBaseW * (1 + .09 * Math.sin(nowT * .028 + l * 1.4));
    const glowAmt = Math.min(1.5, cfg.noteGlow), fxAlpha = e * noteAlpha * (isAuto ? .55 : 1);
    if (glowAmt > 0) drawHoldBody(c, x, ry, tailY, holdBaseW * 1.48, col, .24 * fxAlpha * Math.min(1.2, glowAmt), h);
    drawHoldBody(c, x, ry, tailY, holdBaseW, col, .8 * e * noteAlpha, h);
    drawHoldBody(c, x, ry, tailY, holdBaseW * (cfg.holdStyle === 'striped' ? .84 : .38), '#fff', (.34 + .18 * pulse) * fxAlpha, h);
    const len = Math.abs(tailY - ry);
    if (len > 10) {
      const spacing = Math.max(24, pulseW * 1.12), phase = ((nowT * .34) % spacing + spacing) % spacing;
      const chevH = Math.max(5, pulseW * .24);
      c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineJoin = 'round';
      c.lineWidth = Math.max(1.4, (isAuto ? 1.5 : 2.3));
      for (let d = spacing - phase; d < len - 6; d += spacing) {
        const cy = ry + dir * d;
        if (cy < -20 || cy > h + 20) continue;
        const frac = d / len;
        const halfW = cfg.holdStyle === 'taper' ? pulseW * (.5 - .34 * frac) : pulseW * .42;
        const tailFade = Math.min(1, (len - d) / 28);
        const headBoost = 1 - Math.min(1, d / 110);
        c.globalAlpha = (.26 + .48 * headBoost) * tailFade * fxAlpha;
        c.beginPath();
        c.moveTo(x - halfW, cy + dir * chevH);
        c.lineTo(x, cy - dir * chevH);
        c.lineTo(x + halfW, cy + dir * chevH);
        c.stroke();
      }
    }
    if (glowAmt > 0) {
      const gR = lw * (.58 + .14 * pulse) * (isAuto ? .85 : 1);
      c.globalAlpha = (.52 + .22 * pulse) * fxAlpha * Math.min(1.2, glowAmt);
      c.drawImage(getGlowSprite(col), x - gR, ry - gR, gR * 2, gR * 2);
      const wR = lw * (.28 + .08 * pulse) * (isAuto ? .85 : 1);
      c.globalAlpha = (.56 + .24 * pulse) * fxAlpha;
      c.drawImage(getGlowSprite('#fff'), x - wR, ry - wR, wR * 2, wR * 2);
    }
    const fR = Math.max(8, lw * (.26 + .09 * pulse)) * (isAuto ? .8 : 1);
    c.save(); c.translate(x, ry); c.rotate(nowT * .004 + l);
    c.globalAlpha = (.6 + .3 * pulse) * fxAlpha; c.fillStyle = '#fff';
    c.beginPath();
    c.moveTo(0, -fR); c.quadraticCurveTo(fR * .14, -fR * .14, fR, 0);
    c.quadraticCurveTo(fR * .14, fR * .14, 0, fR);
    c.quadraticCurveTo(-fR * .14, fR * .14, -fR, 0);
    c.quadraticCurveTo(-fR * .14, -fR * .14, 0, -fR);
    c.fill(); c.restore();
  }

  c.globalCompositeOperation = 'source-over';
  const laneLabels = G && G.labelsHidden ? ['', '', '', ''] : lastInputMode === 'midi' ? laneLabelsMidi : laneLabelsKey;
  const recs = getReceptorSprites(rr, isAuto, palette, lw, dpr, noteAlpha, laneLabels);
  for (let l = 0; l < 4; l++) {
    const cx = x0 + (l + .5) * lw, pAmt = pr[l], sc2 = 1 + pul * .05 + pAmt * .16;
    const halfS = recs.half * sc2, drawS = recs.size * sc2, dx = cx - halfS, dy = ryIntro - halfS;
    if (pAmt <= .01) {
      c.globalAlpha = e;
      c.drawImage(recs.idle[l], dx, dy, drawS, drawS);
    } else {
      c.globalAlpha = e * (1 - pAmt);
      if (c.globalAlpha > .01) c.drawImage(recs.idle[l], dx, dy, drawS, drawS);
      c.globalAlpha = e * pAmt;
      c.drawImage(recs.active[l], dx, dy, drawS, drawS);
    }
  }

  const sprites = getNoteSprites(rr, isAuto, palette, lw, dpr);
  const invApproachD = D / approach, fadeStart = approach - 160;
  if (fading && fading.length) {
    const MISS_FADE_MS = 380;
    for (let i = fading.length; i--;) {
      const n = fading[i];
      const fade = 1 - (nowT - n.missT) / MISS_FADE_MS;
      if (fade <= 0) { fading[i] = fading[fading.length - 1]; fading.pop(); continue }
      const dtn = n.t - tj;
      const y = ry + dir * dtn * invApproachD;
      const tailY = n.dur ? y + dir * n.dur * invApproachD : y;
      if (dtn < 0 && ((y < -sprites.half && tailY < -sprites.half) || (y > h + sprites.half && tailY > h + sprites.half))) {
        fading[i] = fading[fading.length - 1]; fading.pop(); continue;
      }
      const a = fade * .85 * noteAlpha * e, x = x0 + (n.l + .5) * lw;
      if (n.dur) drawHoldBody(c, x, y, tailY, holdBaseW, palette[n.l], a * .72, h);
      c.globalAlpha = a;
      c.drawImage(sprites.canvases[n.l], x - sprites.half, y - sprites.half, sprites.size, sprites.size);
    }
  }
  for (let i = ni, len = notes.length; i < len; i++) {
    const n = notes[i], dtn = n.t - tj; if (dtn > approach) break; if (n.st) continue;
    const y = ry + dir * dtn * invApproachD;
    const a = (dtn > fadeStart ? Math.max(0, (approach - dtn) / 160) : 1) * noteAlpha, x = x0 + (n.l + .5) * lw;
    if (n.dur) {
      const tailY = y + dir * n.dur * invApproachD;
      drawHoldBody(c, x, y, tailY, holdBaseW, palette[n.l], a * e * .72, h);
    }
    c.globalAlpha = a * e;
    c.drawImage(sprites.canvases[n.l], x - sprites.half, y - sprites.half, sprites.size, sprites.size);
  }
}

let redGrad = null, redGradW = 0, redGradH = 0;
const sparkCols = [], sparkMap = new Map(), sparkBuckets = [];
const SPARK_ALPHA = [.9, .68, .44, .2], SPARK_LW = [2.4, 2.0, 1.5, 1.0];
function getSparkBase(col) {
  let idx = sparkMap.get(col);
  if (idx !== undefined) return idx;
  idx = sparkCols.length * 4;
  sparkCols.push(col);
  sparkMap.set(col, idx);
  sparkBuckets.push([], [], [], []);
  return idx;
}
function drawGame(now) {
  const w = viewW, h = viewH, r = viewDpr;
  const pixelW = Math.round(w * r), pixelH = Math.round(h * r);
  if ($cv.width !== pixelW || $cv.height !== pixelH) { $cv.width = pixelW; $cv.height = pixelH }
  const c = cvCtx; W = w; H = h; c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, w, h);
  const s = dt / 1000, isLandscape = w > h, compactH = isLandscape && h < 540, hasSpace = isLandscape || w > 720, narrowPortrait = !hasSpace;
  const maxByHeight = isLandscape ? Math.max(46, h * (compactH ? .22 : .27)) : 118;
  const singleLw = Math.min(w / 4, (narrowPortrait ? w / 4 : Math.min(118, w / 6.5, maxByHeight)) * cfg.laneWidth);
  const singleX0 = (w - singleLw * 4) / 2;
  const rrRef = singleLw * .3, ryMargin = compactH ? Math.round(rrRef + 14) : Math.max(110, h * .17);
  const ry = cfg.down ? h - ryMargin : ryMargin, dir = cfg.down ? -1 : 1;
  const D = compactH ? (cfg.down ? ry + rrRef : h - ry + rrRef) : (cfg.down ? ry - 50 : h - ry - 50);
  if (G.other && G.other.remote) {
    if (G.other.focused) {
      L.lw = singleLw; L.x0 = singleX0; L.ry = ry; L.D = D; L.dir = dir;
      const gap = Math.max(16, singleLw * .3), edge = Math.max(10, w * .015);
      const availLeft = singleX0 - gap - edge;
      const availRight = w - (singleX0 + singleLw * 4) - gap - edge;
      const order = G.other.side === 'left' ? ['left', 'right'] : ['right', 'left'];
      let chosenSide = null, chosenAvail = 0;
      if (hasSpace) {
        for (const side of order) {
          const av = side === 'left' ? availLeft : availRight;
          if (av >= 64) { chosenSide = side; chosenAvail = av; break }
        }
      }
      if (chosenSide) {
        const olw = Math.min(singleLw * .42, chosenAvail / 4);
        G.other.lw = olw; G.other.side = chosenSide;
        G.other.x0 = chosenSide === 'left'
          ? edge + (chosenAvail - olw * 4) / 2
          : singleX0 + singleLw * 4 + gap + (chosenAvail - olw * 4) / 2;
      } else {
        G.other.lw = 0;
      }
    } else {
      // Multiplayer: side-by-side dual board layout whenever landscape or enough width
      const gap = w <= 800 ? Math.max(14, w * .03) : Math.max(32, w * .045);
      const sideMargin = w <= 900 ? Math.max(8, w * .02) : Math.min(140, w * .11);
      const lw = Math.min(Math.min(96, maxByHeight) * cfg.laneWidth, (w - gap - sideMargin * 2) / 8);
      if (hasSpace && lw >= 36) {
        const boardW = lw * 4, totalW = boardW * 2 + gap, totalX0 = (w - totalW) / 2;
        G.other.lw = lw;
        if (G.other.side === 'left') {
          G.other.x0 = totalX0;
          L.lw = lw; L.x0 = totalX0 + boardW + gap; L.ry = ry; L.D = D; L.dir = dir;
        } else {
          L.lw = lw; L.x0 = totalX0; L.ry = ry; L.D = D; L.dir = dir;
          G.other.x0 = totalX0 + boardW + gap;
        }
      } else {
        G.other.lw = 0;
        L.lw = singleLw; L.x0 = singleX0; L.ry = ry; L.D = D; L.dir = dir;
      }
    }
  } else {
    // Single-player: main board always stays dead-center at full size
    L.lw = singleLw; L.x0 = singleX0; L.ry = ry; L.D = D; L.dir = dir;
    if (G.other) {
      // Place other chart variation smaller and pushed away toward the outer edge
      const gap = Math.max(22, singleLw * .42), edge = Math.max(10, w * .015), minOtherLw = 20;
      const availLeft = L.x0 - gap - edge;
      const availRight = (w - (L.x0 + singleLw * 4)) - gap - edge;
      const order = G.other.priority === 'left' ? ['left', 'right'] : ['right', 'left'];
      let chosenSide = null, chosenAvail = 0;
      if (hasSpace) {
        for (const side of order) {
          const av = side === 'left' ? availLeft : availRight;
          if (av >= minOtherLw * 4) { chosenSide = side; chosenAvail = av; break; }
        }
      }
      if (chosenSide) {
        const olw = Math.min(singleLw * .64, chosenAvail / 4);
        G.other.lw = olw;
        G.other.side = chosenSide;
        if (chosenSide === 'left') {
          const leftMin = edge, leftMax = L.x0 - gap - olw * 4;
          G.other.x0 = leftMin + (leftMax - leftMin) * .35;
        } else {
          const rightMin = L.x0 + singleLw * 4 + gap, rightMax = w - edge - olw * 4;
          G.other.x0 = rightMin + (rightMax - rightMin) * .65;
        }
      } else {
        G.other.lw = 0;
        G.other.side = null;
      }
    }
  }
  if (G.state === 'play') {
    if (G.vok && !vid.paused) G.t = gameplayMediaClockMs(G, now);
    else if (G.frameNow) G.t += Math.max(0, now - G.frameNow) * (G.rate || 1);
    G.frameNow = now;
    if (G.practice) practiceLoop();
    if (G.t > G.end + (G.mediaEnded ? 0 : 2500)) finish();
    for (let l = 0; l < 4; l++) if (G.holds[l]) {
      pulseNoteViz(l, .52);
      if (G.t - audioOffsetMs() >= G.holds[l].t + G.holds[l].dur) endHold(l, now);
      else {
        G.pr[l] = Math.max(G.pr[l], .74 + Math.sin(now * .03 + l) * .08);
        G.fl[l] = Math.max(G.fl[l], .58 + Math.sin(now * .022 + l) * .12);
        if (L.lw > 0) {
          const hx = L.x0 + (l + .5) * L.lw;
          holdVfx(l, s, hx, L.ry, L.lw, C, false, L.dir);
          if (!G.holdRing) G.holdRing = [0, 0, 0, 0];
          G.holdRing[l] -= s;
          if (G.holdRing[l] <= 0) {
            G.holdRing[l] = .11;
            pushP({ k: 8, x: hx, y: L.ry, l: 0, m: .28, col: C[l], r: L.lw * .14, R: L.lw * .82, sq: .42, w: 3.2 });
            pushP({ k: 3, x: hx, y: L.ry, l: 0, m: .16, col: '#fff', R: L.lw * .46 });
          }
        }
      }
    }
  }
  if (G.state === 'play' && G.welcomeLessons && G.welcomeLessonIndex < G.welcomeLessons.length) {
    const lesson = G.welcomeLessons[G.welcomeLessonIndex];
    if (G.t >= lesson.at) {
      G.welcomeLessonIndex++;
      pauseForWelcomeLesson(G, lesson);
    }
  }
  updateBg(s);
  if (G.practice) practiceUI(now);
  if (G.state !== 'pause') G.intro = Math.min(1, G.intro + s / .9);
  const e = ease(G.intro), tj = G.t - audioOffsetMs(), N = G.notes.length, bd = 60000 / G.s.bpm, approach = APP / (cfg.speed * (G.scrollMul || 1)), pul = Math.pow(1 - (((tj / bd) % 1) + 1) % 1, 3);
  pulseV = Math.max(0, pulseV - s * 3.5);
  drawGameVisualizer(c, w, h, s);
  if (G.state === 'play') {
    if (G.auto) for (let i = G.ni; i < N; i++) { const n = G.notes[i]; if (n.t > tj) break; if (!n.st) { G.pr[n.l] = 1; hit(n, 0, false) } }
    while (G.ni < N && G.notes[G.ni].t < tj - OKW) { const n = G.notes[G.ni++]; if (!n.st) miss(n, L.ry) }
    if (G.other) {
      const o = G.other;
      if (o.remote) {
        while (o.ni < o.notes.length && o.notes[o.ni].t < tj - OKW - 180) {
          const n = o.notes[o.ni++];
          if (!n.st) n.st = -1;
        }
        for (let l = 0; l < 4; l++) {
          if (o.heldKey && o.heldKey[l]) o.pr[l] = Math.max(o.pr[l], .7);
          const hn = o.holds[l];
          if (!hn) continue;
          o.pr[l] = Math.max(o.pr[l], .68 + Math.sin(now * .028 + l) * .06);
          o.fl[l] = Math.max(o.fl[l], .48 + Math.sin(now * .02 + l) * .08);
          if (o.lw > 0 && !o.focused) holdVfx(l, s, o.x0 + (l + .5) * o.lw, L.ry, o.lw, C, true, L.dir);
          if (tj >= hn.t + hn.dur + 220) { hn.st = 2; o.holds[l] = null }
        }
      } else {
        while (o.ni < o.notes.length && o.notes[o.ni].t <= tj) {
          const n = o.notes[o.ni++];
          if (n.st) continue;
          o.pr[n.l] = 1; o.fl[n.l] = .85;
          if (n.dur > 0) { n.st = 1; o.holds[n.l] = n }
          else { n.st = 2; if (o.lw > 0) autoBurst(o.x0 + (n.l + .5) * o.lw, L.ry, n.l, o.lw, C_OTHER) }
        }
        for (let l = 0; l < 4; l++) {
          const hn = o.holds[l];
          if (!hn) continue;
          o.pr[l] = Math.max(o.pr[l], .64); o.fl[l] = Math.max(o.fl[l], .44);
          if (tj >= hn.t + hn.dur) {
            hn.st = 2; o.holds[l] = null; o.fl[l] = .85;
            if (o.lw > 0) autoBurst(o.x0 + (l + .5) * o.lw, L.ry, l, o.lw, C_OTHER);
          } else if (o.lw > 0) {
            holdVfx(l, s, o.x0 + (l + .5) * o.lw, L.ry, o.lw, C_OTHER, true, L.dir);
          }
        }
      }
    }
  }
  updateHud(tj);
  syncSkipBtn();
  const prog = G.end > 0 ? Math.min(1, Math.max(0, G.t / G.end)) : 0;
  if (Math.abs(prog - G.lastProg) > .0004) {
    G.lastProg = prog;
    $prog.style.transform = `scaleX(${prog.toFixed(4)})`;
  }
  if (Math.abs(G.score - G.ds) > .25) {
    G.ds += (G.score - G.ds) * Math.min(1, s * 10);
    if (now - G.lastScAt >= 36) {
      G.lastScAt = now;
      const sc = Math.round(G.ds).toLocaleString();
      if (G.lastSc !== sc) { G.lastSc = sc; $sc.textContent = sc }
    }
  } else if (G.ds !== G.score) {
    G.ds = G.score;
    G.lastScAt = now;
    const sc = Math.round(G.ds).toLocaleString();
    if (G.lastSc !== sc) { G.lastSc = sc; $sc.textContent = sc }
  }
  const tot = G.p + G.o + G.m, accPct = tot ? (G.p + G.o * .5) / tot * 100 : 100;
  const acText = accPct.toFixed(1) + '%';
  if (G.lastAc !== acText) { G.lastAc = acText; $ac.textContent = acText }
  if (G.other && G.other.remote && now - mp.lastSyncAt > 180) {
    mp.lastSyncAt = now;
    mpSend({ type: 'mp_state', score: G.score, combo: G.combo, acc: accPct });
  }
  shake *= Math.exp(-s * 14);
  const shaking = shake > .05;
  if (shaking) { c.save(); c.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake) }
  else shake = 0;
  if (cfg.touchHitbox > 0 && G && mode === 'game') drawTouchHitboxHint(c, w, h, e, s);
  if (G.other && G.other.lw > 0) {
    const isRemote = !!G.other.remote;
    drawBoard(c, {
      x0: G.other.x0, lw: G.other.lw, ry: L.ry, dir: L.dir, D: L.D,
      notes: G.other.notes, ni: G.other.ni, holds: G.other.holds, fading: G.other.fading, nowT: G.t, pr: G.other.pr, fl: G.other.fl,
      e, s, h, tj, approach, pul, isAuto: true,       palette: isRemote ? (G.other.focused ? C_OTHER : C) : C_OTHER, noteAlpha: isRemote ? (G.other.focused ? .34 : .85) : .64,
      label: G.otherLabel, dpr: r
    });
  }
  drawBoard(c, {
    x0: L.x0, lw: L.lw, ry: L.ry, dir: L.dir, D: L.D,
    notes: G.notes, ni: G.ni, holds: G.holds, fading: G.fading, nowT: G.t, pr: G.pr, fl: G.fl,
    e, s, h, tj, approach, pul, isAuto: false, palette: C, noteAlpha: 1,
    label: G.selfLabel, dpr: r
  });
  const rr = L.lw * .3, runP = G.state !== 'pause';
  if (P.length) {
    const defDrag = Math.pow(.02, s), defGrav = 520 * s;
    c.globalAlpha = 1; c.globalCompositeOperation = 'lighter';
    for (let i = P.length; i--;) {
      const p = P[i]; if (runP) p.l += s; const q = p.l / p.m;
      if (q >= 1) { P[i] = P[P.length - 1]; P.pop(); continue }
      if (q < 0) continue;
      if (p.k === 0) {
        if (runP) stepP(p, s, defDrag, defGrav);
        const bi = getSparkBase(p.col) + Math.min(3, (q * 4) | 0);
        sparkBuckets[bi].push(p.x, p.y, p.x - p.vx * .035, p.y - p.vy * .035);
      } else if (p.k === 4) {
        c.globalAlpha = (1 - q) * .35; c.fillStyle = '#8a7f78'; shp(c, p.sh, p.x, p.y + p.vy * p.l, rr * .9); c.fill();
      } else {
        drawFx(c, p, q, s, runP, defDrag, defGrav);
      }
    }
    for (let ci = 0; ci < sparkCols.length; ci++) {
      const base = ci * 4;
      let hasAny = false;
      for (let b = 0; b < 4; b++) if (sparkBuckets[base + b].length) { hasAny = true; break }
      if (!hasAny) continue;
      c.strokeStyle = sparkCols[ci];
      for (let b = 0; b < 4; b++) {
        const arr = sparkBuckets[base + b];
        if (!arr.length) continue;
        c.globalAlpha = SPARK_ALPHA[b];
        c.lineWidth = SPARK_LW[b];
        c.beginPath();
        for (let j = 0; j < arr.length; j += 4) {
          c.moveTo(arr[j], arr[j + 1]);
          c.lineTo(arr[j + 2], arr[j + 3]);
        }
        c.stroke();
        arr.length = 0;
      }
    }
    c.globalCompositeOperation = 'source-over';
  }
  if (shaking) c.restore();
  if (G.red > 0) {
    G.red = Math.max(0, G.red - s * 2.2);
    if (!redGrad || redGradW !== w || redGradH !== h) {
      redGradW = w; redGradH = h;
      redGrad = c.createRadialGradient(w / 2, h / 2, h * .3, w / 2, h / 2, h * .95);
      redGrad.addColorStop(0, 'rgba(255,74,28,0)'); redGrad.addColorStop(1, 'rgba(255,74,28,1)');
    }
    c.globalAlpha = G.red * .45; c.fillStyle = redGrad; c.fillRect(0, 0, w, h);
  }
  c.globalAlpha = 1;
}

/* ---------- finish / results ---------- */
function finish() {
  if (G.state === 'end') return; const g = G; g.state = 'end'; $('#practicePanel').hidden = true; g.notes.forEach(n => { if (!n.st) { n.st = -1; g.m++ } });
  if (g.welcomeLessons) {
    clearInterval(fadeTimer);
    fadeTimer = setInterval(() => { vid.volume = Math.max(0, vid.volume - .06); if (!vid.volume) { vid.pause(); clearInterval(fadeTimer); fadeTimer = null } }, 50);
    g.timers.push(setTimeout(() => { if (G === g) finishWelcomeTutorial() }, 550));
    return;
  }
  if (g.other && g.other.remote) {
    const tot = g.p + g.o + g.m, acc = tot ? (g.p + g.o * .5) / tot : 1;
    const rank = acc >= .95 ? 'S' : acc >= .88 ? 'A' : acc >= .75 ? 'B' : acc >= .6 ? 'C' : 'D';
    mpSend({ type: 'mp_finish', score: g.score, acc, rank, p: g.p, o: g.o, m: g.m, max: g.max, varName: g.other.varName });
  }
  clearInterval(fadeTimer);
  fadeTimer = setInterval(() => { vid.volume = Math.max(0, vid.volume - .05); if (!vid.volume) { vid.pause(); clearInterval(fadeTimer); fadeTimer = null } }, 50);
  g.timers.push(setTimeout(() => G === g && results(), 650));
}
function celebrateResults(rc, rank) {
  const bursts = rank === 'S' || rank === 'A' ? 5 : 3;
  const pal = [rc, '#ffc83d', '#4fe3b0', '#6aa8ff', '#fff'];
  for (let b = 0; b < bursts; b++) {
    const cx = W * (.2 + .6 * Math.random()), cy = H * (.22 + .42 * Math.random());
    pushP({ k: 1, x: cx, y: cy, l: 0, m: .75, col: rc, r: 16, R: Math.min(W, H) * .28, w: 4 });
    pushP({ k: 3, x: cx, y: cy, l: 0, m: .45, col: rc, R: Math.min(W, H) * .24 });
    const count = isCoarse ? 14 : 24;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, sp = 140 + Math.random() * 540;
      pushP({ k: 0, x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 120, l: 0, m: .65 + Math.random() * .6, col: pal[i % pal.length], s: 1.5 + Math.random() * 2.8 });
    }
  }
}
// ---------- victory sequence: stats -> suspense -> rank reveal + sfx ----------
// wheel-spin tick: p = 0..1 progress through the spin, last = final lock-in clunk
function spinTick(p, last) {
  if (!sfxCtx) return;
  if (sfxCtx.state === 'suspended') sfxCtx.resume().catch(() => {});
  const now = sfxCtx.currentTime;
  const voice = (type, f0, f1, level, dur) => {
    const o = sfxCtx.createOscillator(), gn = sfxCtx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, now);
    o.frequency.exponentialRampToValueAtTime(f1, now + dur * .8);
    gn.gain.setValueAtTime(.0001, now);
    gn.gain.exponentialRampToValueAtTime(level, now + .002);
    gn.gain.exponentialRampToValueAtTime(.0001, now + dur);
    o.connect(gn); gn.connect(sfxCtx.destination);
    o.onended = () => { o.disconnect(); gn.disconnect() };
    o.start(now); o.stop(now + dur + .01);
  };
  if (last) {
    voice('triangle', 330, 150, .26, .18);
    voice('square', 900, 400, .08, .05);
    voice('sine', 1568, 1568, .12, .38);
    return;
  }
  const f = 700 + p * 900;
  voice('square', f, f * .45, .07 + p * .05, .032);
  voice('sine', f * .5, f * .3, .05, .03);
}

function victorySequence(g, rank, rc) {
  const root = $('#results'), wrap = root.querySelector('.rwrap'), rk = root.querySelector('.rk');
  if (!wrap || !rk) { soundCue('finish', rank); return }
  const RC = { S: '#ffc83d', A: '#4fe3b0', B: '#6aa8ff', C: '#efe4d0', D: '#ff4a1c' };
  const order = ['D', 'C', 'B', 'A', 'S'];
  const POW = { S: 1.6, A: 1.25, B: .9, C: .6, D: .45 }[rank];
  const RAYS = { S: .5, A: .4, B: .3, C: .15, D: 0 }[rank];
  const HOLD = { S: 2400, A: 2200, B: 1700, C: 1300, D: 1200 }[rank];
  const PAL = rank === 'D' ? ['#ff4a1c', '#ff8a5c', '#b8300f'] : rank === 'C' ? ['#efe4d0', '#ffc83d', '#ffffff'] : [rc, '#ffc83d', '#4fe3b0', '#6aa8ff', '#ff6bd0', '#ffffff'];
  const SPIN = 3400, LEAD = 250, NI = 34, P0 = 29, T = 2;
  const rnd = Math.random, pick = a => a[(rnd() * a.length) | 0];

  const cv = document.createElement('canvas'); cv.id = 'vfx';
  const stage = document.createElement('div'); stage.id = 'rkStage';
  const reel = document.createElement('div'); reel.id = 'reel';
  const track = document.createElement('div'); track.id = 'reelTrack';
  reel.appendChild(track); stage.appendChild(reel); root.appendChild(stage); root.appendChild(cv);
  const c = cv.getContext('2d'), parts = [];

  const seq = [];
  for (let j = 0; j < NI; j++) { let L; do { L = order[(rnd() * 5) | 0] } while (j && L === seq[j - 1]); seq.push(L) }
  seq[T] = rank;
  for (const j of [T - 1, T + 1]) {
    const nb = seq[j === T - 1 ? j - 1 : j + 1]; let L;
    do { L = order[(rnd() * 5) | 0] } while (L === rank || L === nb);
    seq[j] = L;
  }
  const items = seq.map(L => {
    const el = document.createElement('span');
    el.textContent = L; el.style.color = RC[L]; el.style.textShadow = '0 0 70px ' + RC[L] + '88';
    track.appendChild(el); return el;
  });

  const V = { p: P0, landed: false, aside: false, placed: false, charge: 0, rays: 0, raysT: 0, flash: 0, shk: 0, zoom: 0, dark: 0, darkT: .8, acc: 0, ringT: 0, amb: 0, ash: 0, rkT: 0, revAt: 0, cx: innerWidth / 2, cy: innerHeight / 2, col: RC[seq[P0]], lastC: -1, lastTickAt: 0, spinStart: performance.now() + LEAD };
  let w = innerWidth, h = innerHeight, dpr = 1, fs = 300, step = 190, last = performance.now(), vigKey = '', vig = null, rayKey = '', rayG = null;

  const measure = () => { fs = parseFloat(getComputedStyle(rk).fontSize) || 300; step = fs * .64; stage.style.setProperty('--fs', fs + 'px') };
  const render = p => {
    track.style.transform = 'translate3d(' + (w / 2 - (p + .5) * step).toFixed(2) + 'px,0,0)';
    const lo = Math.max(0, Math.floor(p) - 4), hi = Math.min(NI - 1, Math.ceil(p) + 4);
    for (let j = lo; j <= hi; j++) {
      const d = Math.abs(j - p), o = Math.max(0, 1 - d * .34), sc = 1 - Math.min(d, 1.5) * .16, el = items[j];
      el.style.opacity = o.toFixed(3); el.style.transform = 'scale(' + sc.toFixed(3) + ')';
    }
  };
  measure(); render(P0);
  const onResize = () => { if (!cv.isConnected) { removeEventListener('resize', onResize); return } w = innerWidth; measure(); if (!V.landed) render(V.p) };
  addEventListener('resize', onResize);
  g.cleanupResults = () => {
    removeEventListener('resize', onResize);
    root.onpointerdown = null;
    parts.length = 0;
    cv.width = 0; cv.height = 0;
    cv.remove(); stage.remove();
    if (g.cleanupResults) g.cleanupResults = null;
  };

  const at = (ms, fn) => { const id = setTimeout(() => { if (G === g) fn() }, ms); g.timers.push(id) };
  const add = p => { if (parts.length < 1100) parts.push(p) };
  const center = () => { const r = reel.getBoundingClientRect(); if (r.width) { V.cx = r.left + r.width / 2; V.cy = r.top + r.height / 2 } };

  const firework = (x, y) => {
    const col = pick(PAL), ring = rnd() < .5, n = Math.round(60 * (isCoarse ? .7 : 1));
    for (let i = 0; i < n; i++) {
      const a = ring ? i / n * Math.PI * 2 : rnd() * Math.PI * 2, sp = ring ? 330 + (i % 2) * 70 : 70 + rnd() * 460;
      add({ k: 0, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, l: 0, m: (ring ? 1 : 1.2) + rnd() * .7, col: rnd() < .18 ? '#ffffff' : col, s: 1.5 + rnd() * 1.8, g: ring ? 240 : 190, dr: ring ? .16 : .3 });
    }
    add({ k: 3, x, y, l: 0, m: .4, col, R: 170 });
    add({ k: 1, x, y, l: 0, m: .55, col, r: 6, R: 120, w: 3 });
    for (let i = 0; i < 4; i++) add({ k: 7, x: x + (rnd() - .5) * 60, y: y + (rnd() - .5) * 60, vx: (rnd() - .5) * 60, vy: (rnd() - .5) * 60, l: 0, m: .7 + rnd() * .5, col: '#ffffff', R: 10 + rnd() * 10, rot: rnd() * 6, spin: (rnd() - .5) * 4, g: 40, dr: .5 });
  };
  const rocket = () => {
    const x = w * (.12 + rnd() * .76), ty = h * (.12 + rnd() * .33), gv = 520, v = Math.sqrt(2 * gv * Math.max(80, h + 10 - ty));
    add({ k: 23, x, y: h + 10, vx: (rnd() - .5) * 90, vy: -v, l: 0, m: v / gv, col: pick(PAL), g: gv });
  };
  const confetti = (x, y, a, sp, n, spread = .55) => {
    for (let i = 0; i < n; i++) {
      const aa = a + (rnd() - .5) * spread, v = sp * (.5 + rnd() * .65);
      add({ k: 20, x, y, vx: Math.cos(aa) * v, vy: Math.sin(aa) * v, l: 0, m: 3 + rnd() * 2, col: pick(PAL), cw: 5 + rnd() * 7, ch: 3 + rnd() * 5, rot: rnd() * 6.28, vr: (rnd() - .5) * 10, fl: rnd() * 6, vf: 4 + rnd() * 8, sw: rnd() * 6, tv: 140 + rnd() * 140 });
    }
  };
  const rain = n => { for (let i = 0; i < n; i++) confetti(rnd() * w, -20 - rnd() * 60, Math.PI / 2, 120, 1, 1.2) };

  const aside = () => {
    if (V.aside || !V.landed) return;
    V.aside = true; V.shk = 0; V.zoom = 0; wrap.style.transform = ''; stage.style.transform = '';
    const a = reel.getBoundingClientRect(), b = rk.getBoundingClientRect();
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    const mv = reel.animate([{ transform: 'translate(0px,0px)' }, { transform: 'translate(' + dx + 'px,' + dy + 'px)' }], { duration: 950, easing: 'cubic-bezier(.65,0,.2,1)', fill: 'forwards' });
    at(420, () => wrap.classList.add('revealed'));
    const place = () => { if (V.placed) return; V.placed = true; wrap.classList.add('placed'); stage.classList.add('done') };
    mv.onfinish = place; at(1100, place);
  };

  const land = () => {
    if (V.landed) return;
    V.landed = true; V.p = T; render(T);
    const cur = items[T];
    cur.classList.add('cur'); reel.classList.add('landed');
    cur.style.color = rc; cur.style.textShadow = '0 0 80px ' + rc + '77'; cur.style.opacity = 1; cur.style.transform = 'scale(1)';
    cur.animate([{ transform: 'scale(.82)' }, { transform: 'scale(1.2)', offset: .3 }, { transform: 'scale(.97)', offset: .62 }, { transform: 'scale(1)' }], { duration: 750, easing: 'cubic-bezier(.2,1.2,.3,1)' });
    spinTick(1, true);
    soundCue('finish', rank);
    const x = w / 2, y = h / 2, mn = Math.min(w, h), big = Math.max(w, h);
    V.cx = x; V.cy = y;
    V.flash = rank === 'D' ? .3 : rank === 'C' ? .5 : .9; V.shk = 22 * POW; V.zoom = .045 * POW; V.rays = 1; V.raysT = RAYS; V.darkT = 0; V.charge = 0; V.revAt = performance.now(); V.rkT = .6;
    add({ k: 1, x, y, l: 0, m: .9, col: rc, r: 20, R: big * .6 * (.7 + POW * .3), w: 16 });
    add({ k: 1, x, y, l: 0, m: 1.15, col: '#ffffff', r: 10, R: big * .5, w: 4 });
    if (rank !== 'D') add({ k: 1, x, y, l: 0, m: 1.5, col: '#ffc83d', r: 30, R: big * .42, w: 9 });
    add({ k: 2, x, y, l: 0, m: .9, col: rc, R: mn * .75 * Math.min(1.3, POW), rot: rnd() * 6 });
    add({ k: 2, x, y, l: 0, m: .6, col: '#ffffff', R: mn * .5, rot: rnd() * 6 });
    add({ k: 3, x, y, l: 0, m: .8, col: rc, R: mn * .75 });
    add({ k: 3, x, y, l: 0, m: .3, col: '#ffffff', R: mn * .3 });
    const n = Math.round(120 * POW * (isCoarse ? .7 : 1));
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, sp = (260 + rnd() * 1200) * Math.min(1.25, .7 + POW * .35);
      add({ k: 0, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, l: 0, m: .6 + rnd(), col: rnd() < .25 ? '#ffffff' : pick(PAL), s: 1.2 + rnd() * 3, g: 420, dr: .26 });
    }
    if (rank === 'S' || rank === 'A') {
      const nR = rank === 'S' ? 7 : 4, nC = rank === 'S' ? 90 : 56, nRain = rank === 'S' ? 150 : 90;
      for (let i = 0; i < nR; i++) at(160 + i * (rank === 'S' ? 260 : 380) + rnd() * 120, rocket);
      at(80, () => { confetti(-10, h + 10, -Math.PI / 2 + .5, 1500, nC); confetti(w + 10, h + 10, -Math.PI / 2 - .5, 1500, nC) });
      at(520, () => { confetti(-10, h * .8, -Math.PI / 2 + .75, 1250, (nC / 2) | 0); confetti(w + 10, h * .8, -Math.PI / 2 - .75, 1250, (nC / 2) | 0) });
      for (let i = 0; i < 6; i++) at(250 + i * 260, () => rain((nRain / 6) | 0));
    } else if (rank === 'B') {
      for (let i = 0; i < 2; i++) at(220 + i * 420, rocket);
      at(100, () => { confetti(-10, h + 10, -Math.PI / 2 + .5, 1300, 26); confetti(w + 10, h + 10, -Math.PI / 2 - .5, 1300, 26) });
      for (let i = 0; i < 3; i++) at(300 + i * 300, () => rain(14));
    } else if (rank === 'C') {
      at(120, () => confetti(x, y, -Math.PI / 2, 700, 28, 2.4));
    }
    at(HOLD, aside);
  };

  root.onpointerdown = e => {
    if (e.target.closest('button')) return;
    if (!V.landed) V.spinStart = performance.now() - SPIN - 10;
    else if (!V.aside) aside();
  };

  const frame = now => {
    if (G !== g || !cv.isConnected || !root.classList.contains('on')) { wrap.style.transform = ''; stage.style.transform = ''; return }
    const s = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;
    dpr = Math.min(devicePixelRatio || 1, isCoarse ? 1.5 : 2); w = innerWidth; h = innerHeight;
    const pw = Math.round(w * dpr), ph = Math.round(h * dpr), mn = Math.min(w, h);
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);

    const spinning = !V.landed;
    if (spinning) {
      const t = Math.min(1, Math.max(0, (now - V.spinStart) / SPIN));
      V.charge = t;
      V.p = T + (P0 - T) * Math.pow(1 - t, 2.2);
      render(V.p);
      const ci = Math.round(V.p);
      if (ci !== V.lastC) {
        if (V.lastC >= 0 && t > 0 && now - V.lastTickAt > 38) { V.lastTickAt = now; spinTick(t, false) }
        V.lastC = ci; V.col = RC[seq[ci]] || rc;
      }
      if (t >= 1) land();
    } else if (V.aside && !V.placed) center();

    V.dark += (V.darkT - V.dark) * (1 - Math.exp(-s * (V.landed ? 3 : 2.2)));
    V.raysT = V.landed ? RAYS : V.charge * .3;
    V.rays += (V.raysT - V.rays) * (1 - Math.exp(-s * (V.landed ? 1.1 : 5)));

    if (!V.landed && now > V.spinStart) {
      V.acc += s * (45 + V.charge * 190);
      while (V.acc >= 1) {
        V.acc -= 1;
        add({ k: 22, a: rnd() * Math.PI * 2, d0: Math.max(w, h) * (.42 + rnd() * .3), d1: mn * .05, l: 0, m: .45 + rnd() * .35, col: rnd() < .3 ? '#ffffff' : V.col, s: 1.2 + rnd() * 1.8 });
      }
      V.ringT -= s;
      if (V.ringT <= 0) { V.ringT = .46 - V.charge * .3; add({ k: 21, l: 0, m: .6, col: V.col, r: mn * .55, R: 40, w: 4 + V.charge * 6 }) }
    }
    if (V.landed) {
      V.amb += s * { S: 24, A: 18, B: 11, C: 5, D: 0 }[rank];
      while (V.amb >= 1) {
        V.amb -= 1;
        add({ k: 7, x: V.cx + (rnd() - .5) * mn * .9, y: V.cy + (rnd() - .5) * mn * .7, vx: (rnd() - .5) * 30, vy: -20 - rnd() * 50, l: 0, m: .8 + rnd() * .9, col: rnd() < .5 ? '#ffffff' : pick(PAL), R: 6 + rnd() * 12, rot: rnd() * 6, spin: (rnd() - .5) * 5, g: 0, dr: .6 });
      }
      if (rank === 'D') {
        V.ash += s * 16;
        while (V.ash >= 1) { V.ash -= 1; add({ k: 6, x: rnd() * w, y: -10, vx: (rnd() - .5) * 30, vy: 40 + rnd() * 70, l: 0, m: 4 + rnd() * 3, col: rnd() < .5 ? '#ff4a1c' : '#b8300f', s: 1.5 + rnd() * 2.5, g: 8, dr: .8 }) }
      }
      if ((rank === 'S' || rank === 'A') && now - V.revAt > 2400 && now - V.revAt < 9000) {
        V.rkT -= s;
        if (V.rkT <= 0) { rocket(); V.rkT = .75 + rnd() * .7 }
      }
    }

    if (V.dark > .01) {
      const key = w + 'x' + h;
      if (vigKey !== key) { vigKey = key; vig = c.createRadialGradient(w / 2, h / 2, mn * .25, w / 2, h / 2, Math.hypot(w, h) * .6); vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,.9)') }
      c.globalAlpha = V.dark; c.fillStyle = vig; c.fillRect(0, 0, w, h);
    }
    c.globalCompositeOperation = 'lighter';
    if (V.rays > .01) {
      const R = Math.hypot(w, h), key = rc + '|' + (V.cx | 0) + '|' + (V.cy | 0) + '|' + (R | 0);
      if (rayKey !== key) { rayKey = key; rayG = c.createRadialGradient(V.cx, V.cy, 0, V.cx, V.cy, R * .75); rayG.addColorStop(0, rc); rayG.addColorStop(1, 'rgba(0,0,0,0)') }
      const rot = now * .00022;
      c.globalAlpha = V.rays * .24; c.fillStyle = rayG; c.beginPath();
      for (let i = 0; i < 14; i++) {
        const a = rot + i * Math.PI * 2 / 14, a1 = a - .05, a2 = a + .05;
        c.moveTo(V.cx, V.cy); c.lineTo(V.cx + Math.cos(a1) * R, V.cy + Math.sin(a1) * R); c.lineTo(V.cx + Math.cos(a2) * R, V.cy + Math.sin(a2) * R); c.closePath();
      }
      c.fill();
    }
    if (!V.landed) {
      const R = mn * (.16 + V.charge * .26) * (1 + Math.sin(now * .02) * .05);
      c.globalAlpha = .2 + V.charge * .5; c.drawImage(getGlowSprite(V.col), V.cx - R, V.cy - R, R * 2, R * 2);
    } else if (!V.placed) {
      const R = mn * .42 * (1 + Math.sin((now - V.revAt) * .006) * .04);
      c.globalAlpha = (rank === 'D' ? .25 : .5) * Math.min(1, (now - V.revAt) / 300); c.drawImage(getGlowSprite(rc), V.cx - R, V.cy - R, R * 2, R * 2);
    }

    const defDrag = Math.pow(.02, s), defGrav = 520 * s;
    for (let i = parts.length; i--;) {
      const p = parts[i]; p.l += s; const q = p.l / p.m;
      if (q >= 1) {
        parts[i] = parts[parts.length - 1]; parts.pop();
        if (p.k === 23) firework(p.x, p.y);
        continue;
      }
      const k = p.k;
      if (k === 20) {
        p.vx *= Math.exp(-s * 1.5); p.vy += (p.tv - p.vy) * (1 - Math.exp(-s * 2));
        p.x += p.vx * s + Math.sin(p.sw + p.l * 3.2) * 26 * s; p.y += p.vy * s; p.rot += p.vr * s;
        if (p.y > h + 40) { p.l = p.m; continue }
        if (p.y < -90) continue;
        c.globalAlpha = (q < .8 ? 1 : (1 - q) / .2) * .95; c.fillStyle = p.col;
        c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.scale(1, Math.cos(p.fl + p.l * p.vf)); c.fillRect(-p.cw / 2, -p.ch / 2, p.cw, p.ch); c.restore();
      } else if (k === 21) {
        c.strokeStyle = p.col; c.globalAlpha = Math.sin(Math.PI * q) * .75; c.lineWidth = p.w * (.4 + q * .8);
        c.beginPath(); c.arc(V.cx, V.cy, p.r + (p.R - p.r) * q * q, 0, 7); c.stroke();
      } else if (k === 22) {
        const d = p.d0 + (p.d1 - p.d0) * q * q, len = (p.d0 - p.d1) * .09 * (1 - q * .5) + 8, ca = Math.cos(p.a), sa = Math.sin(p.a);
        c.strokeStyle = p.col; c.globalAlpha = Math.min(1, q * 5) * (1 - q * .25) * .9; c.lineWidth = p.s;
        c.beginPath(); c.moveTo(V.cx + ca * d, V.cy + sa * d); c.lineTo(V.cx + ca * (d + len), V.cy + sa * (d + len)); c.stroke();
      } else if (k === 23) {
        p.vy += p.g * s; p.x += p.vx * s; p.y += p.vy * s;
        add({ k: 0, x: p.x, y: p.y, vx: (rnd() - .5) * 50, vy: 40 + rnd() * 60, l: 0, m: .3 + rnd() * .25, col: rnd() < .5 ? '#ffc83d' : '#ffffff', s: 1.5, g: 60, dr: .2 });
        c.globalAlpha = 1; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(p.x, p.y, 2.6, 0, 7); c.fill();
      } else drawFx(c, p, q, s, true, defDrag, defGrav);
    }

    if (V.flash > .01) { c.globalCompositeOperation = 'source-over'; c.globalAlpha = V.flash; c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); V.flash *= Math.exp(-s * 5.5) }
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    V.shk *= Math.exp(-s * 5); V.zoom *= Math.exp(-s * 4.5);
    const amp = V.shk + (!V.landed ? V.charge * 2.4 : 0);
    const tf = amp > .05 || V.zoom > .001 ? 'translate(' + ((rnd() - .5) * amp).toFixed(1) + 'px,' + ((rnd() - .5) * amp).toFixed(1) + 'px) scale(' + (1 + V.zoom).toFixed(4) + ')' : '';
    wrap.style.transform = tf; stage.style.transform = tf;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

function results() {
  const g = G, tot = g.p + g.o + g.m, acc = tot ? (g.p + g.o * .5) / tot : 1, rank = acc >= .95 ? 'S' : acc >= .88 ? 'A' : acc >= .75 ? 'B' : acc >= .6 ? 'C' : 'D';
  const rc = { S: '#ffc83d', A: '#4fe3b0', B: '#6aa8ff', C: '#efe4d0', D: '#ff4a1c' }[rank];
  const rankTitle = { S: 'FLAWLESS GROOVE', A: 'ELECTRIC RUN', B: 'IN THE POCKET', C: 'WARMING UP', D: 'ROUGH TAKE' }[rank];
  const pb = edTest ? null : best[bestKey(g.s, g.vi)], nb = !edTest && !g.practice && (!pb || g.score > pb.score);
  if (nb) { best[bestKey(g.s, g.vi)] = { score: g.score, rank }; save() }
  const bins = Array(11).fill(0); g.errs.forEach(e => bins[Math.max(0, Math.min(10, Math.round(e / OKW * 5) + 5))]++); const mx = Math.max(1, ...bins);
  const avgErr = g.errs.length ? Math.round(g.errs.reduce((a, b) => a + b, 0) / g.errs.length) : 0;
  const timingSummary = !g.errs.length ? 'no hits' : Math.abs(avgErr) <= 2 ? 'dead on' : `${Math.abs(avgErr)}ms ${avgErr < 0 ? 'early' : 'late'}`;
  const badges = [
    g.m === 0 && g.o === 0 && g.p > 0 ? '<span class="rbadge gold">ALL PERFECT</span>' : (g.m === 0 && g.p > 0 ? '<span class="rbadge mint">FULL COMBO</span>' : ''),
    nb ? '<span class="rbadge fire">NEW BEST</span>' : ''
  ].filter(Boolean).join('');
  const rows = [
    ['perfect', g.p, '#ffc83d'],
    ['ok', g.o, '#4fe3b0'],
    ['missed', g.m, g.m ? '#ff4a1c' : ''],
    ['max combo', g.max, '#6aa8ff'],
    ['accuracy', (acc * 100).toFixed(2) + '%', ''],
    ['score', g.score, rc]
  ];
  const isMp = !!(g.other && g.other.remote);
  if (g.cleanupResults) g.cleanupResults();
  $('#results').style.setProperty('--rc', rc);
  $('#results').innerHTML = `<div class="rwrap"><div class="rkWrap"><div class="rkAura"></div><div class="rk" style="color:${rc};text-shadow:0 0 80px ${rc}77">${rank}</div><span class="rkSub" style="color:${rc}">${rankTitle}</span></div><div class="rs">
  <p class="rArtist">${g.s.artist}${varLabel(g.s, g.vi)}</p>
  <h4>${g.s.title}${badges ? `<span class="rbadges">${badges}</span>` : ''}</h4>
  ${rows.map((r, i) => `<div class="row${r[0] === 'score' ? ' scRow' : ''}" style="animation-delay:${.28 + i * .07}s"><span>${r[0]}</span><b style="${r[2] ? `color:${r[2]}` : ''}" data-n="${typeof r[1] === 'number' ? r[1] : ''}">${r[1]}</b></div>`).join('')}
  ${isMp ? '<div id="mpResultsBox" class="mpResults"></div>' : ''}
  <div class="histHead"><span>timing spread</span><span>${timingSummary}</span></div>
  <div class="hist">${bins.map((v, i) => `<i class="${i === 5 ? 'c' : ''}" style="${i === 5 ? `background:${rc};` : ''}height:${Math.max(4, v / mx * 100)}%;animation-delay:${.8 + i * .035}s"></i>`).join('')}</div>
  <div class="row" style="border:0;animation-delay:1.15s"><span>early</span><span>late</span></div>
  <div class="btns">${isMp ? '' : '<button id="rt">retry</button>'}<button id="bk">crate</button></div></div></div>`;
  if (isMp) renderMpResultsBanner();
  $('#results').querySelectorAll('b[data-n]').forEach(b => { const to = +b.dataset.n; if (b.dataset.n === '') return; let t0 = 0; const tick = now => { if (!b.isConnected) return; if (!t0) { if (!document.querySelector('#results .rwrap.revealed')) { requestAnimationFrame(tick); return } t0 = now + 280 } const q = Math.max(0, Math.min(1, (now - t0) / 950)); b.textContent = Math.round(to * ease(q)).toLocaleString(); if (q < 1) requestAnimationFrame(tick) }; requestAnimationFrame(tick) });
  if ($('#rt')) $('#rt').onclick = () => wipe(() => { show('game'); setup(g.s, g.vi, null, g.practice) });
  $('#bk').onclick = () => {
    stopVictoryAudio();
    if (edTest) { wipe(() => edReturnFromTest()); return }
    wipe(() => { $('#results').classList.remove('on'); home() });
  };
  victorySequence(g, rank, rc);
  show('game', 'results'); pulseV = 1; shake = 10;
}

/* ---------- pause ---------- */
function togglePause(fromButton = false, remote = '') {
  if (!G) return;
  const g = G, isMp = !!(g.other && g.other.remote);
  if (remote === 'pause' && !(g.resuming || g.state === 'play')) return;
  if (remote === 'resume' && !$('#pause').classList.contains('on')) return;
  const notify = t => { if (isMp && !remote) mpSend({ type: t }) };
  const setNote = () => { $('#pauseNote').textContent = remote === 'pause' ? (mp.peerName || 'Partner') + ' paused - the whole party is paused' : (isMp ? 'You paused - the whole party is paused' : ''); $('#restart').hidden = isMp };
  if (g.resuming) {
    clearTimeout(g.resumeTimer);
    g.resumeTimer = null;
    g.resuming = false;
    g.state = 'pause';
    vid.pause(); resetVideoClock(g); notify('mp_pause'); setNote();
    $('#count').textContent = ''; $('#count').className = '';
    $('#pause').classList.add('on');
  } else if (g.state === 'play') {
    if (g.startLeadIn) {
      clearTimeout(g.startLeadInTimer);
      g.startLeadInTimer = null;
      g.startLeadInRemaining = Math.max(0, g.startLeadInUntil - performance.now());
    }
    g.state = 'pause'; vid.pause(); resetVideoClock(g); notify('mp_pause'); setNote();
    $('#pause').classList.add('on'); uiSound('confirm');
  } else if ($('#pause').classList.contains('on')) {
    if (!fromButton) uiSound('back');
    $('#pause').classList.remove('on');
    notify('mp_resume');
    g.resuming = true;
    const sequence = ['3', '2', '1', 'GO'], el = $('#count');
    let i = 0;
    const step = () => {
      if (G !== g || !g.resuming) return;
      el.textContent = sequence[i]; el.className = ''; void el.offsetWidth;
      el.className = 'n' + (sequence[i] === 'GO' ? ' countGo' : '');
      if (++i < sequence.length) { g.resumeTimer = setTimeout(step, 680); return }
      g.resumeTimer = setTimeout(() => {
        g.resumeTimer = null;
        if (G !== g || !g.resuming) return;
        el.textContent = ''; el.className = '';
        const resume = () => {
          if (G !== g || !g.resuming) return;
          if (g.startLeadIn) {
            const remaining = g.startLeadInRemaining;
            g.resuming = false;
            if (remaining > 0) { beginStartLeadIn(g, remaining); return }
            g.startLeadIn = false; g.startLeadInRemaining = 0; g.t = 0; g.state = 'count';
            startVideo(g);
            return;
          }
          resetVideoClock(g);
          g.frameNow = performance.now();
          g.state = 'play'; g.resuming = false;
        };
        if (!g.vok || g.startLeadIn) { resume(); return }
        vid.play().then(resume).catch(error => {
          if (G !== g || !g.resuming) return;
          g.resuming = false; g.state = 'pause';
          $('#pause').classList.add('on');
          console.error('Could not resume song video:', error);
        });
      }, 520);
    };
    step();
  }
}
$('#resume').onclick = () => togglePause(true);
$('#restart').onclick = () => {
  const g = G; if (!g || g.restarting || (g.other && g.other.remote)) return;
  g.restarting = true;
  wipe(() => { show('game'); setup(g.s, g.vi, null, g.practice) });
};
$('#quit').onclick = () => {
  if (G && G.other && G.other.remote) mpSend({ type: 'mp_quit' });
  if (G && G.welcomeLessons) { wipe(() => finishWelcomeTutorial()); return }
  if (edTest) { wipe(() => edReturnFromTest()); return }
  wipe(() => { $('#pause').classList.remove('on'); home() });
};

/* ---------- practice mode ---------- */
function playPractice() {
  if (mode !== 'home' || !sel) return;
  if (mpActive()) { openMpModal(); $('#mpStatus').textContent = 'Practice is not available during a party.'; return }
  practiceNext = true;
  try { play() } finally { practiceNext = false }
}
function newPractice() { return { rate: 1, auto: false, hit: false, scroll: 1, a: null, b: null, loopOn: false, uiAt: 0, drag: false, open: !isCoarse } }
const fmtT = ms => { const t = Math.max(0, Math.round(ms / 1000)); return Math.floor(t / 60) + ':' + pad(t % 60) };
function applyPracticeRate(g) {
  const p = g.practice; if (!p) return;
  g.rate = p.rate; g.auto = p.auto; g.scrollMul = p.scroll;
  vid.defaultPlaybackRate = p.rate; vid.playbackRate = p.rate;
  try { vid.preservesPitch = true; vid.mozPreservesPitch = true; vid.webkitPreservesPitch = true } catch (e) {}
}
function initPractice(g) {
  const p = g.practice;
  p.uiAt = 0; p.drag = false; g.skipped = true; skipBtn().hidden = true;
  applyPracticeRate(g);
  $('#prBody').hidden = !p.open;
  syncPracticeUI();
}
function syncPracticeUI() {
  const g = G; if (!g || !g.practice) return; const p = g.practice;
  $('#prRate').value = p.rate; $('#prRateV').textContent = p.rate.toFixed(2) + 'x';
  $('#prScroll').value = p.scroll; $('#prScrollV').textContent = p.scroll.toFixed(2) + 'x';
  $('#prAuto').textContent = 'autoplay: ' + (p.auto ? 'on' : 'off'); $('#prAuto').classList.toggle('on', p.auto);
  $('#prHit').textContent = 'hit sfx: ' + (p.hit ? 'on' : 'off'); $('#prHit').classList.toggle('on', p.hit);
  $('#prA').textContent = p.a === null ? 'set A' : 'A ' + fmtT(p.a);
  $('#prB').textContent = p.b === null ? 'set B' : 'B ' + fmtT(p.b);
  $('#prLoop').textContent = p.loopOn ? 'loop: on' : 'loop: off'; $('#prLoop').classList.toggle('on', p.loopOn);
}
function practiceUI(now) {
  const p = G.practice; if (now - p.uiAt < 120) return; p.uiAt = now;
  if (!p.drag) $('#prSeek').value = G.end > 0 && isFinite(G.end) ? Math.round(Math.min(1, G.t / G.end) * 1000) : 0;
  $('#prPos').textContent = fmtT(G.t) + ' / ' + fmtT(G.end);
  const lab = $('#pause').classList.contains('on') ? 'resume' : 'pause';
  if ($('#prPause').textContent !== lab) $('#prPause').textContent = lab;
}
function practiceLoop() {
  const p = G.practice;
  if (p.loopOn && p.a !== null && p.b !== null && G.t >= p.b) practiceSeek(p.a);
}
function practiceSeek(ms) {
  const g = G; if (!g || !g.practice || (g.state !== 'play' && g.state !== 'pause')) return;
  ms = Math.max(0, Math.min(Math.max(0, g.end - 400), ms));
  g.t = ms; g.frameNow = performance.now(); resetVideoClock(g);
  if (g.vok) { try { vid.currentTime = (ms + audioOutputDelay(ctxA || sfxCtx)) / 1000 } catch (e) {} }
  const tj = ms - audioOffsetMs();
  const reset = (arr, lim) => { let first = arr.length; for (let i = 0; i < arr.length; i++) { const n = arr[i]; if (n.t < lim) n.st = 2; else { n.st = 0; if (first === arr.length) first = i } } return first };
  g.ni = reset(g.notes, tj - OKW);
  if (g.other && !g.other.remote) { g.other.ni = reset(g.other.notes, tj); g.other.holds = [null, null, null, null]; g.other.fading.length = 0 }
  g.holds = [null, null, null, null]; g.fading.length = 0; g.hd = [0, 0, 0, 0];
  g.p = g.o = g.m = 0; g.combo = 0; g.max = 0; g.score = 0; g.ds = 0; g.errs = []; g.red = 0; g.gi = 0;
  $sc.textContent = '0'; g.lastSc = '0';
  bumpCombo(); clearMilestoneUI();
}
const prOn = () => G && G.practice;
$('#practicePanel').addEventListener('click', e => { const b = e.target.closest('button'); if (b) b.blur() });
$('#practicePanel').addEventListener('change', e => { if (e.target && e.target.blur) e.target.blur() });
$('#prToggle').onclick = () => { const p = prOn(); if (!p) return; p.open = !p.open; $('#prBody').hidden = !p.open };
$('#prRate').oninput = e => { const p = prOn(); if (!p) return; p.rate = Math.max(.25, Math.min(2, +e.target.value || 1)); applyPracticeRate(G); syncPracticeUI() };
$('#prScroll').oninput = e => { const p = prOn(); if (!p) return; p.scroll = Math.max(.5, Math.min(3, +e.target.value || 1)); applyPracticeRate(G); syncPracticeUI() };
$('#prSeek').oninput = e => { const p = prOn(); if (!p) return; p.drag = true; $('#prPos').textContent = fmtT(+e.target.value / 1000 * G.end) + ' / ' + fmtT(G.end) };
$('#prSeek').onchange = e => { const p = prOn(); if (!p) return; p.drag = false; practiceSeek(+e.target.value / 1000 * G.end) };
$('#prBack').onclick = () => { if (prOn()) practiceSeek(G.t - 5000) };
$('#prFwd').onclick = () => { if (prOn()) practiceSeek(G.t + 5000) };
$('#prPause').onclick = () => { if (!prOn()) return; togglePause(true); practiceUI(1e9) };
$('#prA').onclick = () => { const p = prOn(); if (!p) return; p.a = G.t; if (p.b !== null && p.b <= p.a) { p.b = null; p.loopOn = false } syncPracticeUI() };
$('#prB').onclick = () => { const p = prOn(); if (!p) return; if (p.a === null) p.a = 0; if (G.t > p.a + 500) { p.b = G.t; p.loopOn = true } syncPracticeUI() };
$('#prLoop').onclick = () => { const p = prOn(); if (!p) return; if (p.a !== null && p.b !== null) p.loopOn = !p.loopOn; syncPracticeUI() };
$('#prClr').onclick = () => { const p = prOn(); if (!p) return; p.a = null; p.b = null; p.loopOn = false; syncPracticeUI() };
$('#prAuto').onclick = () => { const p = prOn(); if (!p) return; p.auto = !p.auto; G.auto = p.auto; if (p.auto) G.hd = [0, 0, 0, 0]; syncPracticeUI() };
$('#prHit').onclick = () => { const p = prOn(); if (!p) return; p.hit = !p.hit; syncPracticeUI() };
$('#prRestart').onclick = () => $('#restart').onclick();
addEventListener('keydown', e => {
  if (mode !== 'game' || !G || !G.practice || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key; if (keyToLane.has(k.toLowerCase())) return;
  if (k === '[') practiceSeek(G.t - 5000);
  else if (k === ']') practiceSeek(G.t + 5000);
  else if (k === '-' || k === '=') { const p = G.practice; p.rate = Math.max(.25, Math.min(2, Math.round((p.rate + (k === '=' ? .05 : -.05)) * 100) / 100)); applyPracticeRate(G); syncPracticeUI() }
});

/* ---------- full-screen pointer lanes ---------- */
const touchPointers = new Map(), keyboardLanesDown = new Set(), midiLanesDown = new Set();
let lastInputMode = 'key';
function hasTouchLane(lane) {
  for (const v of touchPointers.values()) if (v === lane) return true;
  return false;
}
function syncLaneHeld(lane, evTime = 0) {
  if (G && G.auto) return;
  if (lane < 0) return;
  if (!G) return;
  const down = keyboardLanesDown.has(lane) || midiLanesDown.has(lane) || hasTouchLane(lane), wasDown = G.hd[lane] > 0;
  G.hd[lane] = down ? 1 : 0;
  if (wasDown && !down) {
    if (G.other && G.other.remote) mpSend({ type: 'mp_key', l: lane, down: false });
    endHold(lane, evTime);
  }
}
function touchHitboxBounds(w = viewW) {
  const t = cfg.touchHitbox;
  const b0 = L.x0 || 0, b1 = b0 + (L.lw || 0) * 4;
  if (!(t > 0) || !(L.lw > 0)) return { x0: b0, x1: b1, w: b1 - b0, lw: L.lw || 0 };
  const x0 = b0 * (1 - t);
  const x1 = b1 + (w - b1) * t;
  const hw = x1 - x0;
  return { x0, x1, w: hw, lw: hw / 4 };
}
function drawTouchHitboxHint(c, w, h, e, s) {
  if (!G) return;
  if (G.labelsHidden) G.hbHintAlpha = Math.max(0, (G.hbHintAlpha || 0) - s * 2.8);
  else if (G.hbHintAlpha === undefined || G.hbHintAlpha < 1) G.hbHintAlpha = Math.min(1, (G.hbHintAlpha || 0) + s * 3.5);
  const a = (G.hbHintAlpha || 0) * e;
  if (a <= .005) return;
  const hb = touchHitboxBounds(w);
  c.save();
  const labels = lastInputMode === 'midi' ? laneLabelsMidi : laneLabelsKey;
  for (let l = 0; l < 4; l++) {
    const lx0 = hb.x0 + l * hb.lw;
    c.globalAlpha = a * .055;
    c.fillStyle = C[l];
    c.fillRect(lx0, 0, hb.lw, h);
    c.globalAlpha = a * .5;
    c.fillStyle = C[l];
    c.font = '500 10px "DM Mono",monospace';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const ly = cfg.down ? Math.max(46, Math.min(h * .28, L.ry - 110)) : Math.min(h - 46, Math.max(h * .72, L.ry + 110));
    c.fillText(`TOUCH ${labels[l]}`, lx0 + hb.lw / 2, ly);
  }
  c.setLineDash([7, 7]);
  c.lineWidth = 1.5;
  for (let i = 0; i <= 4; i++) {
    const x = hb.x0 + i * hb.lw;
    c.globalAlpha = a * (i === 0 || i === 4 ? .55 : .38);
    c.strokeStyle = i === 0 || i === 4 ? '#efe4d0' : C[Math.min(3, i)];
    c.beginPath();
    c.moveTo(x, 0); c.lineTo(x, h);
    c.stroke();
  }
  c.setLineDash([]);
  c.restore();
}
function pointerLane(e) {
  const gameX = e.clientX - gameRectLeft;
  const hb = touchHitboxBounds(W || viewW);
  const rel = hb.w > 0 ? (gameX - hb.x0) / hb.w : -1;
  if (!(rel >= 0 && rel < 1)) return -1;
  return Math.min(3, Math.floor(rel * 4));
}
$game.addEventListener('pointerdown', e => {
  if (mode !== 'game' || !G || G.state !== 'play') return;
  if (!(cfg.touchHitbox > 0) && G.other && G.other.lw > 0) {
    const gameX = e.clientX - gameRectLeft;
    if (gameX >= G.other.x0 && gameX <= G.other.x0 + G.other.lw * 4) return;
  }
  e.preventDefault();
  try { $game.setPointerCapture(e.pointerId) } catch (error) {}
  const lane = pointerLane(e);
  if (lane < 0) return;
  touchPointers.set(e.pointerId, lane);
  syncLaneHeld(lane, e.timeStamp); press(lane, e.timeStamp);
}, { passive: false });
$game.addEventListener('pointermove', e => {
  if (mode !== 'game' || !G || G.state !== 'play' || !touchPointers.has(e.pointerId)) return;
  e.preventDefault();
  const samples = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [];
  for (const sample of samples.length ? samples : [e]) {
    const from = touchPointers.get(e.pointerId), to = pointerLane(sample), sampleTime = sample.timeStamp || e.timeStamp;
    if (from === to) continue;
    if (to < 0) { touchPointers.set(e.pointerId, -1); syncLaneHeld(from, sampleTime); continue }
    if (from < 0) { touchPointers.set(e.pointerId, to); syncLaneHeld(to, sampleTime); press(to, sampleTime); continue }
    const step = to > from ? 1 : -1;
    for (let lane = from + step; ; lane += step) {
      touchPointers.set(e.pointerId, lane); syncLaneHeld(lane - step, sampleTime); syncLaneHeld(lane, sampleTime); press(lane, sampleTime);
      if (lane === to) break;
    }
  }
}, { passive: false });
function releaseTouch(e) {
  const lane = touchPointers.get(e.pointerId);
  if (lane === undefined) return;
  touchPointers.delete(e.pointerId);
  syncLaneHeld(lane, e.timeStamp);
}
addEventListener('pointerup', releaseTouch, { passive: true }); addEventListener('pointercancel', releaseTouch, { passive: true });

/* ---------- fullscreen & Web MIDI ---------- */
const MIDI_NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const midiNoteName = n => Number.isInteger(n) && n >= 0 && n <= 127 ? `${MIDI_NOTES[n % 12]}${Math.floor(n / 12) - 1}` : '';
let keyToLane = new Map(), laneLabelsKey = [], laneLabelsMidi = [];
function rebuildInputCache() {
  keyToLane.clear();
  for (let i = 0; i < 4; i++) {
    keyToLane.set(cfg.keys[i], i);
    laneLabelsKey[i] = cfg.keys[i].toUpperCase();
    laneLabelsMidi[i] = cfg.midi[i] !== null ? midiNoteName(cfg.midi[i]) : laneLabelsKey[i];
  }
}
rebuildInputCache();
let midiAccess = null, midiToastTimer = null;
const connectedMidiInputs = new Map();

function isFullscreen() {
  return !!(document.fullscreenElement || document.webkitFullscreenElement);
}
let autoFsTried = false, autoFsManualExit = false;
function syncFullscreenUI() {
  updateViewportMetrics();
  const on = isFullscreen();
  const btns = [$('#fsBtn'), $('#fsTitleBtn')], setBtn = $('#fsSetBtn'), autoBtn = $('#autoFs');
  for (const btn of btns) if (btn) { btn.textContent = on ? 'exit fullscreen' : 'fullscreen'; btn.classList.toggle('on', on); }
  if (setBtn) setBtn.textContent = on ? 'exit fullscreen' : 'enter fullscreen';
  if (autoBtn) autoBtn.textContent = cfg.autoFs ? 'on' : 'off';
}
async function enterFullscreen() {
  if (isFullscreen()) return;
  const el = document.documentElement;
  const req = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!req) return;
  try { await req.call(el) } catch (e) {} finally { syncFullscreenUI() }
}
async function toggleFullscreen() {
  try {
    if (!isFullscreen()) {
      autoFsManualExit = false;
      const el = document.documentElement;
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (req) await req.call(el);
    } else {
      autoFsManualExit = true;
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) await exit.call(document);
    }
  } catch (e) {
    console.error('Fullscreen toggle failed:', e);
  } finally {
    syncFullscreenUI();
  }
}
function tryAutoFullscreen(e) {
  if (!cfg.autoFs || autoFsTried || autoFsManualExit || isFullscreen()) return;
  if (e && e.target && e.target.closest && e.target.closest('#fsBtn, #fsTitleBtn, #fsSetBtn, #autoFs, input, textarea, select')) return;
  if (e && e.type === 'keydown' && e.key === 'Escape') return;
  autoFsTried = true;
  enterFullscreen();
}
addEventListener('pointerdown', tryAutoFullscreen, { capture: true });
addEventListener('keydown', tryAutoFullscreen, { capture: true });
$('#fsBtn').onclick = toggleFullscreen;
$('#fsTitleBtn').onclick = toggleFullscreen;
$('#fsSetBtn').onclick = toggleFullscreen;
document.addEventListener('fullscreenchange', syncFullscreenUI);
document.addEventListener('webkitfullscreenchange', syncFullscreenUI);

function showMidiToast(names) {
  const el = $('#midiToast');
  if (!el || !names.length) return;
  const label = names.length === 1 ? cleanText(names[0]) || 'MIDI Controller' : `${names.length} MIDI devices`;
  el.innerHTML = `<b>MIDI DETECTED</b> · ${label} — click to remap lanes`;
  el.hidden = false;
  requestAnimationFrame(() => el.classList.add('on'));
  clearTimeout(midiToastTimer);
  midiToastTimer = setTimeout(() => {
    el.classList.remove('on');
    setTimeout(() => { if (!el.classList.contains('on')) el.hidden = true; }, 320);
  }, 6000);
}
$('#midiToast').onclick = () => {
  $('#midiToast').classList.remove('on');
  $('#openSet').click();
};
function updateMidiStatus() {
  const el = $('#midiStatus');
  if (!el) return;
  const names = [...connectedMidiInputs.values()];
  if (!navigator.requestMIDIAccess) {
    el.textContent = 'Web MIDI is not supported in this browser.';
  } else if (names.length) {
    el.textContent = `MIDI connected: ${names.join(', ')}`;
  } else {
    el.textContent = 'No MIDI controller connected — plug one in to bind MIDI notes.';
  }
}
function handleMidiNoteOn(note, evTime = 0) {
  lastInputMode = 'midi';
  if ($settings.classList.contains('on') && rebind >= 0) {
    cfg.midi[rebind] = note;
    rebind = -1;
    rebuildInputCache();
    drawKeys();
    save();
    uiSound('confirm');
    return;
  }
  if (mode === 'calibration') {
    if (!$('#calibrationTap').hidden) calibrationTap(evTime);
    return;
  }
  if (mode === 'editor' && ed.open) {
    if (ed.rec && ed.playing) for (let i = 0; i < 4; i++) if (cfg.midi[i] === note) edRecDown(i, evTime);
    return;
  }
  if (mode === 'record' && recording && recording.active) {
    for (let i = 0; i < 4; i++) {
      if (cfg.midi[i] === note) {
        recordPresses.set(`midi:${i}`, { lane: i, at: performance.now(), beat: +(mediaClockMs() * recording.bpm / 60000).toFixed(3) });
        showRecordHold(i, true);
      }
    }
    return;
  }
  if (mode === 'game' && G && G.state === 'play') {
    for (let i = 0; i < 4; i++) {
      if (cfg.midi[i] === note && !midiLanesDown.has(i)) {
        midiLanesDown.add(i);
        syncLaneHeld(i, evTime);
        press(i, evTime);
      }
    }
  }
}
function handleMidiNoteOff(note, evTime = 0) {
  if (mode === 'editor' && ed.open) {
    for (let i = 0; i < 4; i++) if (cfg.midi[i] === note && edRecPress.has(i)) edRecUp(i, evTime);
    return;
  }
  if (mode === 'record' && recording) {
    for (let i = 0; i < 4; i++) {
      if (cfg.midi[i] !== note) continue;
      const press = recordPresses.get(`midi:${i}`);
      recordPresses.delete(`midi:${i}`);
      if (press) {
        const held = (performance.now() - press.at) / 1000, endBeat = +(mediaClockMs() * recording.bpm / 60000).toFixed(3), durationBeats = Math.max(0, endBeat - press.beat);
        recordNote(i, held >= HOLD_RECORD_MIN ? durationBeats : 0, press.beat);
        showRecordHold(i, false);
        $('#recordStatus').textContent = held >= HOLD_RECORD_MIN
          ? `Recorded hold · ${durationBeats.toFixed(2)} beats on ${midiNoteName(note)}.`
          : `Recorded tap on ${midiNoteName(note)}.`;
      }
    }
  }
  for (let i = 0; i < 4; i++) {
    if (cfg.midi[i] === note && midiLanesDown.has(i)) {
      midiLanesDown.delete(i);
      syncLaneHeld(i, evTime);
    }
  }
}
function onMidiMessage(e) {
  const data = e.data;
  if (!data || data.length < 2) return;
  const status = data[0] & 0xf0, note = data[1], vel = data.length > 2 ? data[2] : 0;
  if (status === 0x90 && vel > 0) handleMidiNoteOn(note, e.timeStamp);
  else if (status === 0x80 || (status === 0x90 && vel === 0)) handleMidiNoteOff(note, e.timeStamp);
}
function syncMidiInputs(notifyNew = false) {
  if (!midiAccess) return;
  const fresh = [];
  const seenIds = new Set();
  for (const input of midiAccess.inputs.values()) {
    if (input.state === 'connected') {
      seenIds.add(input.id);
      input.onmidimessage = onMidiMessage;
      if (!connectedMidiInputs.has(input.id)) {
        const name = cleanText(input.name) || 'MIDI Device';
        connectedMidiInputs.set(input.id, name);
        fresh.push(name);
      }
    }
  }
  for (const id of [...connectedMidiInputs.keys()]) {
    if (!seenIds.has(id)) connectedMidiInputs.delete(id);
  }
  updateMidiStatus();
  if (notifyNew && fresh.length) {
    if (cfg.midi.some(n => n !== null)) lastInputMode = 'midi';
    showMidiToast(fresh);
  }
}
function initMidi() {
  updateMidiStatus();
  if (!navigator.requestMIDIAccess) return;
  navigator.requestMIDIAccess({ sysex: false }).then(access => {
    midiAccess = access;
    syncMidiInputs(true);
    access.onstatechange = () => syncMidiInputs(true);
  }).catch(() => {
    updateMidiStatus();
  });
}

/* ---------- background media (shown behind audio-only songs) + fps ---------- */
const bgMedia = [{ id: 'default', name: 'default background', type: 'image', url: 'icons/defaultbackground.jpg', builtIn: true }], bgEl = $('#bgImg'), bgVideoEl = $('#bgVideo'), bgOff = { x: 0, y: 0 }, fpsEl = $('#fps');
const BG_DIRS = [[-1, 0], [0, 1], [0, -1], [1, 0]];
const BG_SHIFT = .004; // fraction of screen height moved per hit (tiny on purpose)
const AUDIO_EXT = /\.(mp3|ogg|oga|wav|m4a|aac|flac|opus)([?#]|$)/i;
let bgCur = null, bgLastId = null, bgShown = '', bgVideoFailed = false, fpsN = 0, fpsT = 0;
const isAudioOnly = s => !!s && (AUDIO_EXT.test(s.video || '') || (vid.readyState >= 1 && vid.videoWidth === 0));
const bgDbP = new Promise(res => {
  try {
    const rq = indexedDB.open('ritmBg', 1);
    rq.onupgradeneeded = () => rq.result.createObjectStore('imgs', { keyPath: 'id' });
    rq.onsuccess = () => res(rq.result);
    rq.onerror = () => res(null);
  } catch (e) { res(null) }
});
async function bgTx(kind, fn) {
  const db = await bgDbP; if (!db) throw new Error('IndexedDB unavailable');
  return new Promise((res, rej) => {
    const tx = db.transaction('imgs', kind); let req;
    try { req = fn(tx.objectStore('imgs')) } catch (e) { rej(e); return }
    tx.oncomplete = () => res(req && req.result);
    tx.onerror = tx.onabort = () => rej(tx.error);
  });
}
function bgStatus(t) { const el = $('#bgStatus'); if (el) el.textContent = t || '' }
function formatStorageBytes(bytes) {
  if (bytes < 1024 * 1024) return `${Math.ceil(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
async function updateBgStorageStatus(pendingBytes = 0) {
  const el = $('#bgStorageStatus');
  if (!navigator.storage || typeof navigator.storage.estimate !== 'function') {
    el.textContent = 'This browser does not report storage usage or limits. Browser storage may still be limited.';
    return;
  }
  try {
    const estimate = await navigator.storage.estimate();
    if (!Number.isFinite(estimate.quota) || !Number.isFinite(estimate.usage)) {
      el.textContent = 'Storage usage estimate is unavailable. The browser may still enforce a storage limit.';
      return;
    }
    const available = Math.max(0, estimate.quota - estimate.usage);
    el.textContent = `Browser storage: ${formatStorageBytes(estimate.usage)} used of an estimated ${formatStorageBytes(estimate.quota)} quota; about ${formatStorageBytes(available)} available. Limits vary by browser and device.${pendingBytes > available ? ' The selected files exceed this estimate and may not save.' : ''}`;
  } catch (error) {
    console.error('Could not estimate browser storage:', error);
    el.textContent = 'Could not estimate browser storage. The browser may still enforce a storage limit.';
  }
}
function renderBgList() {
  const grid = $('#bgGrid'); if (!grid) return;
  grid.innerHTML = bgMedia.length
    ? bgMedia.map(x => '<div class="bgCard' + (x.type === 'video' ? ' videoCard' : '') + (!cfg.bgShuffle && cfg.bgSel === x.id ? ' on' : '') + '" data-id="' + x.id + '" role="button" tabindex="0"' + (x.type === 'image' ? ' style="background-image:url(' + x.url + ')"' : '') + '>' + (x.type === 'video' ? 'VIDEO' : '') + '<span>' + x.name + '</span>' + (x.builtIn ? '' : '<button type="button" class="bgDel" data-del="' + x.id + '" aria-label="Remove background">&times;</button>') + '</div>').join('')
    : '<p class="recordHint">No backgrounds yet. Upload images or videos and they will show behind audio-only songs.</p>';
  $('#bgShuffleBtn').textContent = cfg.bgShuffle ? 'random shuffle: on' : 'random shuffle: off';
  $('#bgReact').checked = cfg.bgReact;
}
async function bgAdd(files) {
  let added = 0;
  const failures = [];
  const accepted = files.filter(file => /^image\//.test(file.type) || /^video\//.test(file.type));
  await updateBgStorageStatus(accepted.reduce((total, file) => total + file.size, 0));
  for (const f of files) {
    const type = f.type.startsWith('video/') ? 'video' : f.type.startsWith('image/') ? 'image' : null;
    if (!type) continue;
    const rec = { id: 'bg-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7), name: cleanText(f.name.replace(/\.[^.]+$/, '')) || type, type, blob: f };
    let saved = true;
    try { await bgTx('readwrite', st => st.put(rec)) } catch (error) {
      saved = false;
      console.error(`Could not store background ${type}:`, error);
      failures.push(`${rec.name}: ${error.name === 'QuotaExceededError' ? 'browser storage limit reached' : 'could not save to browser storage'}`);
    }
    bgMedia.push({ id: rec.id, name: rec.name, type, url: URL.createObjectURL(f) });
    if (!cfg.bgSel) cfg.bgSel = rec.id;
    added++;
    if (!saved) bgStatus('Some files are available for this session only because browser storage failed.');
  }
  save(); renderBgList(); await updateBgStorageStatus();
  if (!added) bgStatus('Choose image or video files supported by your browser.');
  else if (failures.length) bgStatus(`Added ${added} background${added > 1 ? 's' : ''}, but some will only be available until reload. ${failures.join('; ')}.`);
  else bgStatus(`Added ${added} background${added > 1 ? 's' : ''}.`);
}
async function bgRemove(id) {
  const i = bgMedia.findIndex(x => x.id === id); if (i < 0) return;
  const removedUrl = bgMedia[i].url;
  const wasCurrent = bgCur && bgCur.id === id;
  if (wasCurrent) {
    bgCur = null; bgShown = ''; hideHomeBg();
  }
  if (wasCurrent) { bgVideoEl.pause(); bgVideoEl.removeAttribute('src'); bgVideoEl.load() }
  URL.revokeObjectURL(removedUrl); bgMedia.splice(i, 1);
  if (wasCurrent && mode === 'game' && G && isAudioOnly(G.s)) { pickBg(); showBgMedia() }
  try { await bgTx('readwrite', st => st.delete(id)) } catch (error) {
    console.error('Could not delete background media:', error);
    bgStatus('Removed for this session, but could not delete it from browser storage.');
  }
  if (cfg.bgSel === id) cfg.bgSel = bgMedia.length ? bgMedia[0].id : null;
  save(); renderBgList(); await updateBgStorageStatus();
}
async function bgLoad() {
  try {
    const rows = await bgTx('readonly', st => st.getAll());
    for (const row of rows || []) if (row.blob && !bgMedia.some(x => x.id === row.id)) bgMedia.push({ id: row.id, name: row.name, type: row.type || (row.blob.type && row.blob.type.startsWith('video/') ? 'video' : 'image'), url: URL.createObjectURL(row.blob) });
    if (!bgMedia.some(x => x.id === cfg.bgSel)) cfg.bgSel = bgMedia[0].id;
  } catch (error) { console.error('Could not load background images:', error) }
  renderBgList(); await updateBgStorageStatus();
  if (mode === 'home') syncHomeBg();
}
function pickBg() {
  bgOff.x = bgOff.y = 0; bgCur = null;
  let pool = cfg.bgShuffle ? bgMedia.slice() : bgMedia.filter(x => x.id === cfg.bgSel);
  if (cfg.bgShuffle && pool.length > 1) pool = pool.filter(x => x.id !== bgLastId);
  if (pool.length) { bgCur = pool[Math.floor(Math.random() * pool.length)]; bgLastId = bgCur.id }
}
function showBgMedia() {
  if (!bgCur) pickBg();
  if (!bgCur) { hideHomeBg(); return }
  const isVideo = bgCur.type === 'video';
  if (bgShown !== bgCur.id) {
    bgShown = bgCur.id;
    bgVideoFailed = false;
    bgEl.style.transform = ''; bgVideoEl.style.transform = '';
    if (isVideo) {
      bgVideoEl.pause(); bgVideoEl.src = bgCur.url; bgVideoEl.load();
    } else {
      bgVideoEl.pause(); bgVideoEl.removeAttribute('src'); bgVideoEl.load();
      bgEl.style.backgroundImage = 'url("' + bgCur.url + '")';
    }
  }
  bgVideoEl.muted = true; bgVideoEl.volume = 0;
  bgVideoEl.classList.toggle('on', isVideo);
  bgEl.classList.toggle('on', !isVideo);
  if (isVideo && bgVideoEl.paused && !bgVideoFailed) {
    const activeId = bgCur.id;
    bgVideoEl.play().catch(error => {
      if (bgShown !== activeId) return;
      bgVideoFailed = true;
      console.error('Could not play muted background video:', error);
      bgStatus('Could not play the selected background video. Its format may not be supported by this browser.');
    });
  }
}
function showHomeBg() { showBgMedia() }
function hideHomeBg() {
  bgEl.classList.remove('on');
  bgVideoEl.classList.remove('on');
  bgVideoEl.pause();
  bgEl.style.transform = '';
  bgVideoEl.style.transform = '';
}
function syncHomeBg() {
  if (mode === 'home' && isAudioOnly(sel)) { pickBg(); showHomeBg() }
  else hideHomeBg();
}
function bgKick(l) {
  if (!cfg.bgReact || !bgCur) return;
  const m = Math.max(2, Math.min(W, H) * BG_SHIFT), d = BG_DIRS[l] || [0, 0];
  bgOff.x = Math.max(-m * 1.5, Math.min(m * 1.5, bgOff.x + d[0] * m));
  bgOff.y = Math.max(-m * 1.5, Math.min(m * 1.5, bgOff.y + d[1] * m));
}
let bgIdle = true;
function updateBg(s) {
  const show = !!(bgCur && mode === 'game' && G && isAudioOnly(G.s));
  if (!show) { if (bgEl.classList.contains('on') || bgVideoEl.classList.contains('on')) { hideHomeBg(); bgIdle = true } return }
  showBgMedia();
  const active = bgCur.type === 'video' ? bgVideoEl : bgEl;
  if (Math.abs(bgOff.x) > .05 || Math.abs(bgOff.y) > .05) {
    const k = Math.exp(-s * 7); bgOff.x *= k; bgOff.y *= k;
    active.style.transform = 'translate3d(' + bgOff.x.toFixed(1) + 'px,' + bgOff.y.toFixed(1) + 'px,0) scale(1.06)';
    bgIdle = false;
  } else if (!bgIdle) {
    bgOff.x = 0; bgOff.y = 0;
    active.style.transform = 'translate3d(0,0,0) scale(1.06)';
    bgIdle = true;
  }
}
function fpsTick(now) {
  if (!cfg.showFps) return;
  fpsN++; if (!fpsT) fpsT = now;
  if (now - fpsT >= 500) { fpsEl.textContent = Math.round(fpsN * 1000 / (now - fpsT)) + ' FPS'; fpsN = 0; fpsT = now }
}
function syncFps() {
  fpsEl.hidden = !cfg.showFps; fpsEl.textContent = '-- FPS'; fpsN = 0; fpsT = 0;
  $('#showFps').textContent = cfg.showFps ? 'on' : 'off';
}
function openBgCustom() { renderBgList(); bgStatus(''); updateBgStorageStatus(); $('#bgCustomModal').classList.add('on') }
function closeBgCustom() { $('#bgCustomModal').classList.remove('on'); save() }
$('#openBgCustom').onclick = openBgCustom;
$('#closeBgCustom').onclick = closeBgCustom;
$('#showFps').onclick = () => { cfg.showFps = !cfg.showFps; syncFps(); save() };
$('#bgFile').onchange = async () => { const files = [...$('#bgFile').files]; $('#bgFile').value = ''; await bgAdd(files) };
$('#bgShuffleBtn').onclick = () => { cfg.bgShuffle = !cfg.bgShuffle; save(); renderBgList(); syncHomeBg() };
$('#bgReact').onchange = e => { cfg.bgReact = e.target.checked; save() };
$('#bgGrid').onclick = e => {
  const del = e.target.closest('[data-del]');
  if (del) { bgRemove(del.dataset.del); return }
  const card = e.target.closest('.bgCard'); if (!card) return;
  cfg.bgSel = card.dataset.id; cfg.bgShuffle = false; save(); renderBgList(); syncHomeBg();
};
$('#bgGrid').onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.bgCard')) { e.preventDefault(); e.target.click() } };
syncFps(); renderBgList(); const bgReady = bgLoad();

/* ---------- settings ---------- */
function drawKeys() {
  $('#keys').innerHTML = cfg.keys.map((k, i) => {
    const m = cfg.midi[i] !== null ? `<small class="kMidi">${midiNoteName(cfg.midi[i])}</small>` : '';
    return `<button class="k${rebind === i ? ' w' : ''}" data-i="${i}" style="--c:${C[i]}">${rebind === i ? '…' : `<span>${k.toUpperCase()}</span>${m}`}</button>`;
  }).join('');
  const clr = $('#clearMidi');
  if (clr) clr.hidden = !cfg.midi.some(n => n !== null);
}
$('#keys').onclick = e => { const b = e.target.closest('.k'); if (b) { rebind = +b.dataset.i; drawKeys() } };
$('#clearMidi').onclick = () => { cfg.midi = [null, null, null, null]; lastInputMode = 'key'; rebuildInputCache(); save(); drawKeys(); };
const noteStyleName = id => (NOTE_STYLES.find(x => x.id === id) || NOTE_STYLES[0]).name;
function syncNoteCustomUI() {
  const pct = `${Math.round(cfg.laneAlpha * 100)}%`;
  $('#laneAlpha').value = cfg.laneAlpha; $('#laneAlphaV').textContent = pct;
  $('#ncLaneAlpha').value = cfg.laneAlpha; $('#ncLaneAlphaV').textContent = pct;
  $('#noteStyleLabel').textContent = noteStyleName(cfg.noteStyle);
  $('#laneWidth').value = cfg.laneWidth; $('#laneWidthV').textContent = Math.round(cfg.laneWidth * 100) + '%';
  $('#noteScale').value = cfg.noteScale; $('#noteScaleV').textContent = `${cfg.noteScale.toFixed(2)}×`;
  $('#noteGlow').value = cfg.noteGlow; $('#noteGlowV').textContent = `${Math.round(cfg.noteGlow * 100)}%`;
  $('#holdStyleBtn').textContent = cfg.holdStyle;
  $('#perfectSplash').textContent = cfg.perfectSplash ? 'on' : 'off';
  $('#splashIntensity').value = cfg.splashIntensity; $('#splashIntensityV').textContent = `${Math.round(cfg.splashIntensity * 100)}%`;
  $('#noteStyleGrid').innerHTML = NOTE_STYLES.map(st =>
    `<button type="button" class="noteStyleCard${cfg.noteStyle === st.id ? ' on' : ''}" data-nstyle="${st.id}"><strong>${st.name}</strong><small>${st.desc}</small></button>`
  ).join('');
  $('#noteStyleGrid').querySelectorAll('[data-nstyle]').forEach(btn => btn.onclick = () => {
    cfg.noteStyle = btn.dataset.nstyle;
    noteSpriteCache.clear();
    save(); syncNoteCustomUI(); uiSound('select');
  });
}
function openNoteCustom() {
  syncNoteCustomUI();
  $('#noteCustomModal').classList.add('on');
}
function closeNoteCustom() {
  $('#noteCustomModal').classList.remove('on');
  PV.length = 0; pvBeat = -1;
  save();
}
const PV = []; let pvBeat = -1;
function drawNotePreview(now) {
  const cv = $('#notePreviewCv');
  if (!cv) return;
  if (!pvCtx) pvCtx = cv.getContext('2d');
  const [w, h, r] = fit(cv), c = pvCtx;
  c.setTransform(r, 0, 0, r, 0, 0);
  c.clearRect(0, 0, w, h);
  const lw = Math.min(54 * cfg.laneWidth, w / 4.2), x0 = (w - lw * 4) / 2, ry = h - 30, rr = lw * .3 * cfg.noteScale, maxHalfW = lw * .44;
  const holdBaseW = cfg.noteStyle === 'bars' ? Math.min(lw * .76, rr * 1.9) : rr * 1.2;
  const beat = (now / 500) % 1, pul = Math.pow(1 - beat, 3);
  if (cfg.laneAlpha > .002) {
    c.globalAlpha = cfg.laneAlpha;
    c.fillStyle = '#0c0908';
    c.fillRect(x0, 0, lw * 4, h);
  }
  const lineOp = .07 * (.25 + .75 * Math.min(1, cfg.laneAlpha / .62));
  c.globalAlpha = lineOp;
  c.fillStyle = '#efe4d0';
  for (let i = 0; i <= 4; i++) c.fillRect(x0 + i * lw - .5, 0, 1, h);
  for (let l = 0; l < 4; l++) {
    const cx = x0 + (l + .5) * lw, sc2 = 1 + pul * .05;
    shp(c, l, cx, ry, rr * sc2 * 1.1, cfg.noteStyle, maxHalfW);
    c.globalAlpha = .12; c.fillStyle = C[l]; c.fill();
    c.globalAlpha = .9; c.strokeStyle = C[l]; c.lineWidth = 2.5; c.stroke();
  }
  if (cfg.perfectSplash) {
    const bi = Math.floor(now / 500);
    if (bi !== pvBeat) {
      pvBeat = bi;
      const sl = bi % 4;
      perfectSplash(sl, cfg.splashIntensity, { push: p => { if (PV.length < 600) PV.push(p) }, x: x0 + (sl + .5) * lw, y: ry, lw, dir: -1 });
    }
  } else { PV.length = 0; pvBeat = -1 }
  c.save(); c.globalCompositeOperation = 'lighter';
  const ps = dt / 1000, defDrag = Math.pow(.02, ps), defGrav = 520 * ps;
  for (let i = PV.length; i--;) {
    const p = PV[i]; p.l += ps; const q = p.l / p.m;
    if (q >= 1) { PV[i] = PV[PV.length - 1]; PV.pop(); continue }
    if (q < 0) continue;
    drawFx(c, p, q, ps, true, defDrag, defGrav);
  }
  c.restore(); c.globalAlpha = 1;
  const sprites = getNoteSprites(rr, false, C, lw, r);
  const sample = [
    { l: 0, y: 34, dur: 0 },
    { l: 1, y: 74, dur: 0 },
    { l: 2, y: 66, dur: 44 },
    { l: 3, y: 42, dur: 0 }
  ];
  for (const n of sample) {
    const cx = x0 + (n.l + .5) * lw;
    if (n.dur) drawHoldBody(c, cx, n.y, n.y - n.dur, holdBaseW, C[n.l], .75);
    c.globalAlpha = 1;
    c.drawImage(sprites.canvases[n.l], cx - sprites.half, n.y - sprites.half, sprites.size, sprites.size);
  }
  c.globalAlpha = 1;
}
function syncTouchHitboxUI() {
  const el = $('#touchHitbox'), lbl = $('#touchHitboxV');
  if (el) el.value = cfg.touchHitbox;
  if (lbl) lbl.textContent = cfg.touchHitbox <= 0 ? 'strumline only (0%)' : cfg.touchHitbox >= 1 ? 'full screen (100%)' : `${Math.round(cfg.touchHitbox * 100)}%`;
}
$('#openSet').onclick = () => { $('#scrollDir').textContent = cfg.down ? 'downscroll' : 'upscroll'; $('#mpLayout').textContent = cfg.mpFocus ? 'middle-scroll priority' : 'side-by-side'; $('#otherVar').textContent = otherVarLabel(cfg.otherVar); $('#hitSfx').textContent = cfg.hitSfx ? 'on' : 'off'; $('#haptics').textContent = cfg.haptics ? 'on' : 'off'; syncTouchHitboxUI(); $('#vol').value = cfg.vol; $('#dim').value = cfg.dim; syncOffsetUI(); $('#speed').value = cfg.speed; $('#speedv').textContent = `${cfg.speed.toFixed(2)}×`; $('#fpsCap').value = cfg.fpsCap; syncNoteCustomUI(); syncFullscreenUI(); updateMidiStatus(); drawKeys(); $('#settings').classList.add('on') };
const closeSet = () => { $('#settings').classList.remove('on'); save() }; $('#closeSet').onclick = closeSet;
$('#scrollDir').onclick = () => { cfg.down = !cfg.down; $('#scrollDir').textContent = cfg.down ? 'downscroll' : 'upscroll'; save() };
$('#mpLayout').onclick = () => { cfg.mpFocus = !cfg.mpFocus; $('#mpLayout').textContent = cfg.mpFocus ? 'middle-scroll priority' : 'side-by-side'; save() };
$('#otherVar').onclick = () => { cfg.otherVar = OTHER_VAR_MODES[(OTHER_VAR_MODES.indexOf(cfg.otherVar) + 1) % OTHER_VAR_MODES.length]; $('#otherVar').textContent = otherVarLabel(cfg.otherVar); save() };
$('#hitSfx').onclick = () => { cfg.hitSfx = !cfg.hitSfx; $('#hitSfx').textContent = cfg.hitSfx ? 'on' : 'off'; save() };
$('#haptics').onclick = () => { cfg.haptics = !cfg.haptics; $('#haptics').textContent = cfg.haptics ? 'on' : 'off'; save() };
$('#touchHitbox').oninput = e => { cfg.touchHitbox = Math.max(0, Math.min(1, +e.target.value || 0)); syncTouchHitboxUI(); save() };
$('#autoFs').onclick = () => { cfg.autoFs = !cfg.autoFs; if (cfg.autoFs) { autoFsManualExit = false; enterFullscreen() } syncFullscreenUI(); save() };
$('#perfectSplash').onclick = () => { cfg.perfectSplash = !cfg.perfectSplash; syncNoteCustomUI(); save() };
$('#splashIntensity').oninput = e => { cfg.splashIntensity = +e.target.value; syncNoteCustomUI(); save() };
$('#vol').oninput = e => { cfg.vol = +e.target.value; vid.muted = false; vid.volume = cfg.vol * .55 };
$('#dim').oninput = e => { cfg.dim = +e.target.value; applyCfg() };
const setLaneAlpha = v => { cfg.laneAlpha = Math.max(0, Math.min(1, +v)); syncNoteCustomUI(); save() };
$('#laneAlpha').oninput = e => setLaneAlpha(e.target.value);
$('#ncLaneAlpha').oninput = e => setLaneAlpha(e.target.value);
$('#openNoteCustom').onclick = openNoteCustom;
$('#laneWidth').oninput = e => { cfg.laneWidth = +e.target.value; syncNoteCustomUI(); save() };
$('#closeNoteCustom').onclick = closeNoteCustom;
$('#noteScale').oninput = e => { cfg.noteScale = +e.target.value; clearCanvasCache(noteSpriteCache); syncNoteCustomUI(); save() };
$('#noteGlow').oninput = e => { cfg.noteGlow = +e.target.value; clearCanvasCache(noteSpriteCache); syncNoteCustomUI(); save() };
$('#holdStyleBtn').onclick = () => { cfg.holdStyle = HOLD_STYLES[(HOLD_STYLES.indexOf(cfg.holdStyle) + 1) % HOLD_STYLES.length]; syncNoteCustomUI(); save() };
$('#resetNoteCustom').onclick = () => { cfg.noteStyle = 'geo'; cfg.laneWidth = 1; cfg.noteScale = 1; cfg.noteGlow = 1; cfg.holdStyle = 'solid'; cfg.laneAlpha = .62; cfg.perfectSplash = true; cfg.splashIntensity = .6; clearCanvasCache(noteSpriteCache); syncNoteCustomUI(); save() };
$('#off').oninput = e => { cfg.off = +e.target.value; syncOffsetUI() };
$('#speed').oninput = e => { cfg.speed = +e.target.value; $('#speedv').textContent = `${cfg.speed.toFixed(2)}×` };
$('#fpsCap').onchange = e => { cfg.fpsCap = +e.target.value; save() };
function audioOutputDelay(ctx) { return ctx ? Math.min(300, ((ctx.baseLatency || 0) + (ctx.outputLatency || 0)) * 1000) : 0 }
function audioEventContextTime(ctx, performanceTime) {
  if (typeof ctx.getOutputTimestamp === 'function') {
    const timestamp = ctx.getOutputTimestamp();
    if (timestamp && Number.isFinite(timestamp.contextTime) && Number.isFinite(timestamp.performanceTime) && timestamp.performanceTime > 0) {
      return timestamp.contextTime + (performanceTime - timestamp.performanceTime) / 1000;
    }
  }
  return ctx.currentTime + (performanceTime - performance.now() - audioOutputDelay(ctx)) / 1000;
}
function medianOf(values) {
  const sorted = values.slice().sort((a, b) => a - b), middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}
async function measureDisplayFramePeriod() {
  const frames = [];
  for (let i = 0; i < 8; i++) frames.push(await new Promise(resolve => requestAnimationFrame(resolve)));
  const periods = [];
  for (let i = 1; i < frames.length; i++) {
    const period = frames[i] - frames[i - 1];
    if (period >= 1.5 && period <= 50) periods.push(period);
  }
  return periods.length >= 4 ? { period: medianOf(periods), anchor: frames[frames.length - 1] } : null;
}
function animateCalibrationBeats(run) {
  let index = 0;
  const frame = now => {
    if (calibrationRun !== run || run.finished) return;
    while (index < run.beatTimes.length && now >= run.beatTimes[index]) {
      const i = index++, pulse = $('#calibrationPulse');
      pulse.classList.remove('beat'); void pulse.offsetWidth; pulse.classList.add('beat');
      if (i === run.countIn - 1) {
        $('#calibrationTap').hidden = false;
        $('#calibrationMessage').textContent = `Follow the pulse and sound. Tap once on each of the next ${run.measure} beats.`;
      }
      if (i >= run.countIn) {
        const done = run.errors.filter(x => x !== null).length;
        const last = run.lastError === undefined ? '' : ` · last ${Math.abs(Math.round(run.lastError))} ms ${run.lastError < 0 ? 'early' : 'late'}`;
        $('#calibrationMessage').textContent = `Tap with the beat · ${done}/${run.measure}${last}`;
      }
    }
    if (index < run.beatTimes.length) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
function returnFromCalibration() {
  if (calibrationRun) stopCalibrationAudio(calibrationRun);
  calibrationRun = null; G = null;
  syncOffsetUI();
  if (calibrationReturn === 'welcome') {
    mode = 'welcome'; B.className = 'welcome'; show('welcome'); renderWelcome();
  } else if (calibrationReturn === 'title') {
    mode = 'title'; B.className = 'title'; show('title'); startTitleAudio();
  } else {
    mode = 'home'; B.className = 'home'; show('home', 'settings'); preview();
  }
}
function calibrationClick(at, accent) {
  const oscillator = sfxCtx.createOscillator(), gain = sfxCtx.createGain();
  oscillator.type = 'sine'; oscillator.frequency.setValueAtTime(accent ? 1040 : 760, at);
  gain.gain.setValueAtTime(.0001, at); gain.gain.exponentialRampToValueAtTime(accent ? .22 : .14, at + .002);
  gain.gain.exponentialRampToValueAtTime(.0001, at + .065);
  oscillator.connect(gain); gain.connect(sfxCtx.destination); oscillator.start(at); oscillator.stop(at + .07); oscillator.calibrationEnd = at + .07; return oscillator;
}
function stopCalibrationAudio(run) {
  run.nodes.forEach(node => { if (node.calibrationEnd > sfxCtx.currentTime) try { node.stop() } catch (e) {} });
}
function finishCalibration(run) {
  if (calibrationRun !== run || run.finished) return;
  run.finished = true; calibrationRun = null;
  const errors = run.errors.filter(x => x !== null);
  $('#calibrationTap').hidden = true; $('#calibrationStart').hidden = false; $('#calibrationStart').textContent = 'calibrate again';
  $('#welcomeCalibrationContinue').hidden = calibrationReturn !== 'welcome';
  calibrationLockUntil = performance.now() + 1600; $('#calibrationStart').disabled = true; setTimeout(() => { $('#calibrationStart').disabled = false }, 1600);
  if (errors.length < Math.max(3, Math.ceil(run.measure * .6))) {
    $('#calibrationMessage').textContent = `Only ${errors.length} clean taps. Try again and tap once on each beat.`;
    return;
  }
  const median = medianOf(errors), spread = medianOf(errors.map(error => Math.abs(error - median)));
  if (spread > 25) {
    $('#calibrationTitle').textContent = 'try again';
    $('#calibrationMessage').textContent = `No offset change made: typical tap deviation was ${Math.round(spread)} ms. Try again and tap more steadily.`;
    return;
  }
  cfg.off = Math.max(-150, Math.min(150, Math.round((median - BASE_AUDIO_OFFSET) / 5) * 5)); save();
  syncOffsetUI();
  $('#calibrationTitle').textContent = 'offset saved';
  const timing = median === 0 ? 'on beat' : `${Math.round(Math.abs(median))} ms ${median < 0 ? 'early' : 'late'}`;
  $('#calibrationMessage').textContent = `Effective offset set to ${signedMs(audioOffsetMs())} ms (adjustment ${signedMs(cfg.off)} ms from the +${BASE_AUDIO_OFFSET} ms default), based on ${errors.length} consistent taps. Median timing: ${timing}.`;
}
async function startCalibration(short = false) {
  const fromTitle = mode === 'title' || calibrationReturn === 'title';
  const fromWelcome = mode === 'welcome' || calibrationReturn === 'welcome';
  calibrationReturn = fromWelcome ? 'welcome' : fromTitle ? 'title' : 'settings';
  calibrationShort = fromTitle || short;
  $('#welcomeCalibrationContinue').hidden = true;
  if (fromTitle) titleAudio.pause();
  if (!sfxCtx && window.AudioContext) try { sfxCtx = new AudioContext({ latencyHint: 'interactive' }) } catch (error) { console.error('Could not initialize calibration audio:', error) }
  if (!sfxCtx) {
    showWelcomeCalibrationUnavailable('This browser does not support audio calibration. You can continue without changing your timing.');
    if (fromTitle) { $('#titleSoundStatus').textContent = 'audio calibration unavailable'; startTitleAudio() }
    return;
  }
  try { await sfxCtx.resume() } catch (error) { console.error('Could not start calibration audio:', error) }
  if (sfxCtx.state !== 'running') {
    showWelcomeCalibrationUnavailable('Audio is paused by the browser. Try calibration again, or continue without changing your timing.');
    if (fromTitle) { $('#titleSoundStatus').textContent = 'audio calibration could not start'; startTitleAudio() }
    return;
  }
  const displayTiming = await measureDisplayFramePeriod();
  if (!displayTiming) {
    showWelcomeCalibrationUnavailable('Could not measure screen refresh timing. Keep the tab visible and try again, or continue without calibration.');
    if (fromTitle) startTitleAudio();
    return;
  }
  const bpm = 100, interval = 60000 / bpm, countIn = calibrationShort ? 2 : 4, measure = calibrationShort ? 4 : 8, lead = 800;
  const framePeriod = displayTiming.period, frameAnchor = displayTiming.anchor;
  const firstBeat = frameAnchor + Math.ceil((performance.now() + lead - frameAnchor) / framePeriod) * framePeriod;
  const run = calibrationRun = { bpm, interval, countIn, measure, beatTimes: [], errors: Array(measure).fill(null), nodes: [], finished: false };
  G = { s: { bpm }, notes: [], holds: [null, null, null, null], end: Infinity, t: 0, frameNow: 0, ni: 0, state: 'play', score: 0, ds: 0, combo: 0, max: 0, p: 0, o: 0, m: 0, errs: [], pr: [0, 0, 0, 0], fl: [0, 0, 0, 0], hd: [0, 0, 0, 0], intro: 1, red: 0, vok: false, lastSc: '0', lastScAt: 0, lastAc: '100.0%', lastProg: -1, selfLabel: '', otherLabel: '' };
  updateViewportMetrics();
  mode = 'calibration'; B.className = 'game'; vid.pause();
  $('#calibrationBack').textContent = calibrationReturn === 'welcome' ? 'back to setup' : calibrationReturn === 'title' ? 'back to title' : 'back to settings';
  $('#calibrationTitle').textContent = 'audio calibration'; $('#calibrationStart').hidden = true; $('#calibrationTap').hidden = true;
  $('#calibrationMessage').textContent = `Follow ${countIn} count-in beats, then tap once on each of the next ${measure}.`;
  show('game', 'calibration');
  for (let i = 0; i < countIn + measure; i++) {
    const pulseAt = firstBeat + Math.round(i * interval / framePeriod) * framePeriod;
    const ctxAt = audioEventContextTime(sfxCtx, pulseAt);
    run.beatTimes.push(pulseAt);
    run.nodes.push(calibrationClick(ctxAt, i === 0 || i === countIn));
  }
  animateCalibrationBeats(run);
  setTimeout(() => { if (calibrationRun === run) finishCalibration(run) }, Math.max(0, run.beatTimes[countIn + measure - 1] + interval * .52 - performance.now()));
}
function calibrationTap(event) {
  const run = calibrationRun; if (!run || run.finished) return;
  const now = performance.now(), timestamp = typeof event === 'number' ? event : event && event.timeStamp;
  const eventTime = Number.isFinite(timestamp) && timestamp > 0 && timestamp <= now && now - timestamp < 1000 ? timestamp : now;
  const first = run.beatTimes[run.countIn];
  const index = Math.round((eventTime - first) / run.interval);
  if (index < 0 || index >= run.measure || run.errors[index] !== null) return;
  const error = eventTime - run.beatTimes[run.countIn + index];
  if (Math.abs(error) > run.interval * .48) return;
  run.errors[index] = error;
  run.lastError = error;
  const done = run.errors.filter(x => x !== null).length;
  $('#calibrationMessage').textContent = `Tap with the beat · ${done}/${run.measure} · last ${Math.abs(Math.round(error))} ms ${error < 0 ? 'early' : 'late'}`;
  if (done === run.measure) finishCalibration(run);
}
$('#calibrateOffset').onclick = () => startCalibration(false);
let calibrationLockUntil = 0;
$('#calibrationStart').onclick = () => { if (performance.now() < calibrationLockUntil) return; startCalibration(calibrationShort) };
$('#calibrationTap').addEventListener('pointerdown', e => { e.preventDefault(); calibrationTap(e) });
$('#calibrationBack').onclick = returnFromCalibration;
function showWelcomeCalibrationUnavailable(message) {
  $('#calibrationMessage').textContent = message;
  if (calibrationReturn !== 'welcome') return;
  $('#calibrationTitle').textContent = 'calibration unavailable';
  $('#welcomeCalibrationContinue').hidden = false;
  mode = 'calibration'; B.className = 'game'; show('game', 'calibration');
}
$('#mobilePause').addEventListener('pointerdown', e => e.stopPropagation());
$('#skipIntro').addEventListener('pointerdown', e => e.stopPropagation());
$('#skipIntro').onclick = e => { e.stopPropagation(); skipIntro() };
$('#mobilePause').onclick = e => { e.stopPropagation(); togglePause(true) };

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
  if (mode === 'editor' && ed.open) { edKeydown(e); return }
  if (welcomeRebind >= 0 && mode === 'welcome') {
    e.preventDefault();
    const k = e.key.toLowerCase();
    if (k === 'escape') {
      welcomeRebind = -1;
      $('#welcomeKeybindStatus').textContent = 'Click a lane to change it.';
    } else if (!/^(arrow|enter|tab)/.test(k)) {
      cfg.keys[welcomeRebind] = k;
      rebuildInputCache();
      save();
      $('#welcomeKeybindStatus').textContent = `Lane ${welcomeRebind + 1} uses ${k.toUpperCase()}.`;
      welcomeRebind = -1;
      uiSound('confirm');
    }
    renderWelcome();
    return;
  }
  if (!$('#welcomeLesson').hidden) {
    if (e.key === 'Enter' || e.code === 'Space') { e.preventDefault(); continueWelcomeLesson() }
    return;
  }
  if (mode === 'game' && G && G.state === 'play' && rebind < 0) {
    const k = e.key.toLowerCase();
    const lane = keyToLane.get(k);
    if (lane !== undefined) {
      if (e.repeat) return;
      e.preventDefault(); lastInputMode = 'key';
      keyboardLanesDown.add(lane); syncLaneHeld(lane, e.timeStamp); press(lane, e.timeStamp);
      return;
    }
    if (k === 'escape') return togglePause();
    if (e.code === 'Space' && !e.repeat && canSkipIntro()) { e.preventDefault(); skipIntro(); return }
  }
  const k = e.key.toLowerCase();
  if (rebind >= 0) { e.preventDefault(); uiSound(k === 'escape' ? 'back' : 'confirm'); if (k !== 'escape' && !/^(arrow|enter|tab)/.test(k)) { cfg.keys[rebind] = k; lastInputMode = 'key'; rebuildInputCache(); } rebind = -1; drawKeys(); save(); return }
  if (k.startsWith('arrow') && (mode !== 'game' || (G && G.state !== 'play' && G.state !== 'count'))) {
    const direction = k.slice(5), active = document.activeElement;
    if (!(active.matches('input:not([type=range]), textarea') && (direction === 'left' || direction === 'right')) &&
        !(active.matches('input[type=range]') && (direction === 'left' || direction === 'right'))) {
      e.preventDefault(); moveFocus(direction);
    }
  }
  if ($bgCustomModal.classList.contains('on')) { if (k === 'escape') { uiSound('back'); closeBgCustom() } return }
  if ($noteCustomModal.classList.contains('on')) { if (k === 'escape') { uiSound('back'); closeNoteCustom() } return }
  if ($settings.classList.contains('on')) { if (k === 'escape') { uiSound('back'); closeSet() } return }
  if ($mpModal.classList.contains('on')) { if (k === 'escape') { uiSound('back'); closeMpModal() } return }
  if ($mpReady.classList.contains('on')) { if (k === 'escape') { uiSound('back'); $('#cancelMpReady').click() } return }
  if ($('#createChoice').classList.contains('on')) { if (k === 'escape') { uiSound('back'); closeCreateChoice() } return }
  if ($('#libraryModal').classList.contains('on')) { if (k === 'escape') { uiSound('back'); closeLibrary() } return }
  if (mode === 'title' && (k === 'enter' || e.code === 'Space') && !e.target.closest('button')) {
    e.preventDefault(); enterMainMenu();
  } else if (mode === 'home') {
    if (k === 'enter' && document.activeElement.matches('#list li[data-i]')) { e.preventDefault(); document.activeElement.click() }
    else if (k === 'enter' && document.activeElement === document.body) { e.preventDefault(); $('#list li[data-i]')?.focus() }
    else if (k === 'v' && !e.target.matches('input, textarea')) { cycleVar() }
    else if (k === 'f' && !e.target.matches('input, textarea')) { e.preventDefault(); toggleFullscreen() }
    else if (k === '/' && e.target.id !== 'q') { e.preventDefault(); $('#q').focus() } else if (k === 'escape') { uiSound('back'); $('#q').blur() }
  } else if (mode === 'recordSetup' && k === 'escape') {
    uiSound('back'); closeRecorder();
  } else if (mode === 'record' && recording) {
    if (k === 'escape') { closeRecorder(); return }
    if (e.repeat) return;
    const lane = keyToLane.get(k);
    if (lane !== undefined) { e.preventDefault(); recordPresses.set(`key:${lane}`, { lane, at: performance.now(), beat: +(mediaClockMs() * recording.bpm / 60000).toFixed(3) }); showRecordHold(lane, true) }
  } else if (mode === 'calibration') {
    if (k === 'escape') { returnFromCalibration(); return }
    if (e.code === 'Space' && !e.repeat && !$('#calibrationTap').hidden) { e.preventDefault(); calibrationTap(e) }
  } else if (mode === 'game' && G) {
    if (k === 'escape') return togglePause(); if (e.repeat) return;
    const i = keyToLane.get(k);
    if (e.code === 'Space' && i === undefined && canSkipIntro()) { e.preventDefault(); skipIntro(); return }
    if (i !== undefined) { e.preventDefault(); lastInputMode = 'key'; keyboardLanesDown.add(i); syncLaneHeld(i, e.timeStamp); press(i, e.timeStamp) }
  }
});
addEventListener('keyup', e => {
  if (mode === 'editor' && ed.open) { edKeyup(e); return }
  const i = keyToLane.get(e.key.toLowerCase()); if (i === undefined) return;
  if (mode === 'record' && recording) {
    const press = recordPresses.get(`key:${i}`); recordPresses.delete(`key:${i}`);
    if (press) {
      const held = (performance.now() - press.at) / 1000, endBeat = +(mediaClockMs() * recording.bpm / 60000).toFixed(3), durationBeats = Math.max(0, endBeat - press.beat);
      recordNote(i, held >= HOLD_RECORD_MIN ? durationBeats : 0, press.beat); showRecordHold(i, false);
      $('#recordStatus').textContent = held >= HOLD_RECORD_MIN
        ? `Recorded hold · ${durationBeats.toFixed(2)} beats on ${cfg.keys[i].toUpperCase()}.`
        : `Recorded tap on ${cfg.keys[i].toUpperCase()}.`;
    }
  }
  keyboardLanesDown.delete(i); syncLaneHeld(i, e.timeStamp);
});

/* ---------- main loop ---------- */
let last = performance.now(), lastRender = 0, nextRenderAt = 0;
function releaseAllStuckInputs() {
  const had = [];
  if (G && G.hd) for (let l = 0; l < 4; l++) if (G.hd[l]) had.push(l);
  clearHeldInputs(G);
  if (G && G.other && G.other.remote) for (const l of had) mpSend({ type: 'mp_key', l, down: false });
  edRecPress.clear();
}
addEventListener('blur', releaseAllStuckInputs);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    releaseAllStuckInputs();
  } else {
    last = performance.now();
    lastRender = 0;
    nextRenderAt = 0;
    if (G && G.state === 'play') G.frameNow = last;
  }
});
function loop(now) {
  last = now;
  const interval = cfg.fpsCap ? 1000 / cfg.fpsCap : 0;
  if (!interval || !nextRenderAt || now >= nextRenderAt - .1) {
    dt = lastRender ? Math.min(now - lastRender, 50) : 16;
    lastRender = now;
    if (interval) {
      nextRenderAt = nextRenderAt ? nextRenderAt + interval : now + interval;
      if (nextRenderAt < now) nextRenderAt = now + interval;
    } else nextRenderAt = 0;
    fpsTick(now);
    if (mode === 'title') drawTitle(now);
    else if (mode === 'home') drawDisc(now);
    else if (mode === 'editor') edDraw(now);
    else if ((mode === 'game' || mode === 'calibration') && G) drawGame(now);
    if ($noteCustomModal.classList.contains('on')) drawNotePreview(now);
  }
  requestAnimationFrame(loop);
}
syncFullscreenUI(); initMidi(); applyCfg(); renderList();
initializeStartup().catch(startupError);
requestAnimationFrame(loop);
})();