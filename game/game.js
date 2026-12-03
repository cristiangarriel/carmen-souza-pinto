/* OS PARÇAS 16-BIT — beat 'em up em HTML5 canvas, sem dependências. */
'use strict';
(() => {
const W = 384, H = 216, HORIZON = 136, ZMIN = 150, ZMAX = 206;
const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
ctx.imageSmoothingEnabled = false;
const IS_TOUCH = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
if (IS_TOUCH) document.body.classList.add('touch');

function resize() {
  const vw = window.innerWidth, vh = window.innerHeight;
  const portrait = IS_TOUCH && vh > vw;
  document.body.classList.toggle('portrait', portrait);
  const availH = portrait ? vh * 0.5 : vh;
  let s = Math.min(vw / W, availH / H);
  if (s >= 2 && !IS_TOUCH) s = Math.floor(s);
  cv.style.width = Math.floor(W * s) + 'px';
  cv.style.height = Math.floor(H * s) + 'px';
}
window.addEventListener('resize', resize);
resize();

/* ---------- utilidades ---------- */
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const R = Math.round;
function mk(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, w); c.height = Math.max(1, h);
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  return { c, x };
}
function hex2rgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function rgb2hex(r, g, b) { return '#' + ((1 << 24) | (R(r) << 16) | (R(g) << 8) | R(b)).toString(16).slice(1); }
function shade(h, f) { const [r, g, b] = hex2rgb(h); return rgb2hex(clamp(r * f, 0, 255), clamp(g * f, 0, 255), clamp(b * f, 0, 255)); }
function mix(a, b, t) { const A = hex2rgb(a), B = hex2rgb(b); return rgb2hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); }
function outline(c, rgb = [10, 10, 22]) {
  const x = c.getContext('2d'), w = c.width, h = c.height;
  const d = x.getImageData(0, 0, w, h), a = d.data;
  const m = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) m[i] = a[i * 4 + 3] > 0 ? 1 : 0;
  for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) {
    const i = y * w + X;
    if (m[i]) continue;
    if ((X > 0 && m[i - 1]) || (X < w - 1 && m[i + 1]) || (y > 0 && m[i - w]) || (y < h - 1 && m[i + w])) {
      a[i * 4] = rgb[0]; a[i * 4 + 1] = rgb[1]; a[i * 4 + 2] = rgb[2]; a[i * 4 + 3] = 255;
    }
  }
  x.putImageData(d, 0, 0);
  return c;
}
function silhouette(src, col) {
  const o = mk(src.width, src.height);
  o.x.drawImage(src, 0, 0);
  o.x.globalCompositeOperation = 'source-in';
  o.x.fillStyle = col; o.x.fillRect(0, 0, src.width, src.height);
  return o.c;
}

/* ---------- fonte bitmap 5x7 ---------- */
const GLYPHS = {
  A:'01110100011000111111100011000110001',B:'11110100011000111110100011000111110',C:'01110100011000010000100001000101110',
  D:'11110100011000110001100011000111110',E:'11111100001000011110100001000011111',F:'11111100001000011110100001000010000',
  G:'01110100011000010111100011000101111',H:'10001100011000111111100011000110001',I:'01110001000010000100001000010001110',
  J:'00111000100001000010000101001001100',K:'10001100101010011000101001001010001',L:'10000100001000010000100001000011111',
  M:'10001110111010110101100011000110001',N:'10001100011100110101100111000110001',O:'01110100011000110001100011000101110',
  P:'11110100011000111110100001000010000',Q:'01110100011000110001101011001001101',R:'11110100011000111110101001001010001',
  S:'01111100001000001110000010000111110',T:'11111001000010000100001000010000100',U:'10001100011000110001100011000101110',
  V:'10001100011000110001100010101000100',W:'10001100011000110101101011010101010',X:'10001100010101000100010101000110001',
  Y:'10001100011000101010001000010000100',Z:'11111000010001000100010001000011111',
  0:'01110100011001110101110011000101110',1:'00100011000010000100001000010001110',2:'01110100010000100010001000100011111',
  3:'11111000100010000010000011000101110',4:'00010001100101010010111110001000010',5:'11111100001111000001000011000101110',
  6:'00110010001000011110100011000101110',7:'11111000010001000100010000100001000',8:'01110100011000101110100011000101110',
  9:'01110100011000101111000010001001100',
  '!':'00100001000010000100001000000000100','?':'01110100010000100010001000000000100','.':'00000000000000000000000000110001100',
  ',':'00000000000000000000011000010001000',':':'00000011000110000000011000110000000','-':'00000000000000011111000000000000000',
  '+':'00000001000010011111001000010000000','/':'00000000010001000100010001000000000',"'":'00100001000100000000000000000000000',
  '(':'00010001000100001000010000010000010',')':'01000001000001000010000100010001000','>':'01000001000001000001000100010001000',
  '<':'00010001000100010000010000010000010','*':'00000101010111011111011101010100000','=':'00000000001111100000111110000000000',
  '"':'01010010100000000000000000000000000',
  ' ':'00000000000000000000000000000000000',
};
const ACC = { 'Á':['A','00010 00100'],'À':['A','01000 00100'],'Â':['A','00100 01010'],'Ã':['A','01101 10110'],'É':['E','00010 00100'],
  'Ê':['E','00100 01010'],'Í':['I','00010 00100'],'Ó':['O','00010 00100'],'Ô':['O','00100 01010'],'Õ':['O','01101 10110'],
  'Ú':['U','00010 00100'],'Ç':['C',null] };
const textCache = new Map();
function textCanvas(str, col, s, sh) {
  str = String(str).toUpperCase();
  const key = str + '|' + col + '|' + s + '|' + sh;
  let c = textCache.get(key);
  if (c) return c;
  const o = mk(str.length * 6 * s + s, 11 * s);
  const draw = (color, off) => {
    o.x.fillStyle = color;
    let cx = 0;
    for (const ch of str) {
      let g = GLYPHS[ch], acc = null, ced = false;
      if (!g && ACC[ch]) { g = GLYPHS[ACC[ch][0]]; acc = ACC[ch][1]; ced = ch === 'Ç'; }
      if (!g) g = GLYPHS['?'];
      for (let i = 0; i < 35; i++) if (g[i] === '1') o.x.fillRect(cx + (i % 5) * s + off, (2 + ((i / 5) | 0)) * s + off, s, s);
      if (acc) { const a = acc.replace(' ', ''); for (let i = 0; i < 10; i++) if (a[i] === '1') o.x.fillRect(cx + (i % 5) * s + off, ((i / 5) | 0) * s + off, s, s); }
      if (ced) { o.x.fillRect(cx + 2 * s + off, 9 * s + off, s, s); o.x.fillRect(cx + 1 * s + off, 10 * s + off, 2 * s, s); }
      cx += 6 * s;
    }
  };
  if (sh) draw(sh, s);
  draw(col, 0);
  textCache.set(key, o.c);
  return o.c;
}
function text(str, x, y, col = '#fff', s = 1, align = 'left', sh = '#000') {
  const c = textCanvas(str, col, s, sh);
  const w = String(str).length * 6 * s - s;
  const dx = align === 'center' ? x - (w >> 1) : align === 'right' ? x - w : x;
  ctx.drawImage(c, R(dx), R(y));
}
function bigTitle(str, s, colors) {
  const t = textCanvas(str, '#fff', s, null);
  const o = mk(t.width + 4, t.height + 4);
  o.x.drawImage(t, 2, 2);
  o.x.globalCompositeOperation = 'source-in';
  const g = o.x.createLinearGradient(0, 2 * s, 0, 9 * s);
  colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
  o.x.fillStyle = g; o.x.fillRect(0, 0, o.c.width, o.c.height);
  o.x.globalCompositeOperation = 'source-over';
  outline(o.c, [8, 8, 30]);
  const p = mk(o.c.width + 2, o.c.height + 2);
  p.x.drawImage(o.c, 1, 1);
  outline(p.c, [255, 255, 255]);
  const q = mk(p.c.width + 3, p.c.height + 3);
  q.x.drawImage(silhouette(p.c, '#000033'), 3, 3);
  q.x.drawImage(p.c, 0, 0);
  return q.c;
}

/* ---------- entrada ---------- */
const keys = {}, touch = {}, latch = new Set();
let prevState = {};
const BIND = {
  left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'],
  punch: ['KeyJ', 'KeyZ'], jump: ['KeyK', 'KeyX', 'Space'], special: ['KeyL', 'KeyC'], start: ['Enter'], pause: ['KeyP', 'Escape'],
};
const state = a => BIND[a].some(k => keys[k]) || !!touch[a];
const input = {
  d: a => state(a),
  p: a => (state(a) && !prevState[a]) || latch.has(a),
  end() { for (const a in BIND) prevState[a] = state(a); latch.clear(); },
};
window.addEventListener('keydown', e => {
  initAudio();
  if (e.code === 'KeyM') toggleMute();
  if (Object.values(BIND).some(l => l.includes(e.code))) e.preventDefault();
  if (!e.repeat) for (const a in BIND) if (BIND[a].includes(e.code)) latch.add(a);
  keys[e.code] = true;
});
window.addEventListener('keyup', e => { keys[e.code] = false; });
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; for (const k in touch) touch[k] = false; });

// controles de toque
(function setupTouch() {
  const stick = document.getElementById('stick'), knob = document.getElementById('knob');
  let sid = null;
  const upd = e => {
    const r = stick.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const max = r.width / 2, len = Math.hypot(dx, dy);
    if (len > max) { dx *= max / len; dy *= max / len; }
    knob.style.transform = `translate(${dx}px,${dy}px)`;
    const t = max * 0.3;
    touch.left = dx < -t; touch.right = dx > t; touch.up = dy < -t; touch.down = dy > t;
  };
  const rel = () => { sid = null; knob.style.transform = ''; touch.left = touch.right = touch.up = touch.down = false; };
  stick.addEventListener('pointerdown', e => { initAudio(); sid = e.pointerId; stick.setPointerCapture(sid); upd(e); e.preventDefault(); });
  stick.addEventListener('pointermove', e => { if (e.pointerId === sid) upd(e); });
  stick.addEventListener('pointerup', rel); stick.addEventListener('pointercancel', rel);
  document.querySelectorAll('[data-k]').forEach(b => {
    const k = b.dataset.k;
    const on = e => { initAudio(); touch[k] = true; latch.add(k); b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (_) {} e.preventDefault(); };
    const off = () => { touch[k] = false; b.classList.remove('on'); };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off);
  });
  document.getElementById('bMute').addEventListener('pointerdown', e => { initAudio(); toggleMute(); e.preventDefault(); });
  document.getElementById('bFull').addEventListener('pointerdown', e => {
    e.preventDefault();
    const el = document.documentElement;
    if (!document.fullscreenElement && el.requestFullscreen) {
      el.requestFullscreen().then(() => { try { screen.orientation.lock('landscape'); } catch (_) {} }).catch(() => {});
    } else if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
  });
})();
let tap = null;
cv.addEventListener('pointerdown', e => {
  initAudio();
  const r = cv.getBoundingClientRect();
  tap = { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
});

/* ---------- áudio (chiptune via WebAudio) ---------- */
let actx = null, master, musGain, sfxGain, noiseBuf, muted = false;
try { muted = localStorage.getItem('parcas_mute') === '1'; } catch (_) {}
// WAV silencioso em loop: no iPhone faz o áudio tocar mesmo com a chave de silencioso ligada
function silentWavURL() {
  const sr = 8000, n = sr / 2, b = new ArrayBuffer(44 + n), v = new DataView(b);
  const w = (o, str) => { for (let i = 0; i < str.length; i++) v.setUint8(o + i, str.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
  v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
  w(36, 'data'); v.setUint32(40, n, true); for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
  return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
}
let silentEl = null;
function unlockIOS() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (_) {}
  try {
    if (!silentEl) { silentEl = new Audio(silentWavURL()); silentEl.loop = true; silentEl.setAttribute('playsinline', ''); silentEl.volume = 0.01; }
    if (silentEl.paused) { const pr = silentEl.play(); if (pr) pr.catch(() => {}); }
  } catch (_) {}
  if (actx) {
    // toca um buffer vazio dentro do gesto para destravar o WebAudio
    const src = actx.createBufferSource(); src.buffer = actx.createBuffer(1, 1, 22050); src.connect(actx.destination); src.start(0);
    if (actx.state !== 'running') actx.resume().catch(() => {});
  }
}
function initAudio() {
  if (!actx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    actx = new AC();
    master = actx.createGain(); master.gain.value = muted ? 0 : VOL; master.connect(actx.destination);
    musGain = actx.createGain(); musGain.gain.value = 0.34; musGain.connect(master);
    sfxGain = actx.createGain(); sfxGain.gain.value = 0.75; sfxGain.connect(master);
    noiseBuf = actx.createBuffer(1, actx.sampleRate, actx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    if (!Music.pending && G.scene === 'title') Music.pending = 'title';
    if (Music.pending) playMusic(Music.pending);
  }
  unlockIOS();
}
const VOL = 0.7;
['touchstart', 'touchend', 'click', 'pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, initAudio, { capture: true, passive: true }));
document.addEventListener('visibilitychange', () => {
  if (!actx) return;
  if (document.hidden) actx.suspend().catch(() => {}); else actx.resume().catch(() => {});
});
function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : VOL;
  if (silentEl) { if (muted) silentEl.pause(); else silentEl.play().catch(() => {}); }
  const b = document.getElementById('bMute'); if (b) b.textContent = muted ? 'SOM OFF' : 'SOM ON';
  try { localStorage.setItem('parcas_mute', muted ? '1' : '0'); } catch (_) {}
}
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function tone(f, dur, type = 'square', vol = 0.2, slideTo = 0, t = 0, dest = sfxGain) {
  if (!actx) return;
  t = t || actx.currentTime;
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol = 0.2, freq = 1200, type = 'highpass', t = 0, dest = sfxGain) {
  if (!actx) return;
  t = t || actx.currentTime;
  const s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
  s.buffer = noiseBuf; f.type = type; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}
function sfx(n) {
  if (!actx) return;
  switch (n) {
    case 'swing': noise(0.07, 0.12, 2500); break;
    case 'hit': noise(0.09, 0.35, 700, 'lowpass'); tone(220, 0.1, 'square', 0.18, 70); break;
    case 'heavy': noise(0.18, 0.45, 500, 'lowpass'); tone(160, 0.2, 'sawtooth', 0.2, 40); break;
    case 'thud': noise(0.15, 0.3, 300, 'lowpass'); tone(90, 0.15, 'sine', 0.3, 40); break;
    case 'jump': tone(260, 0.12, 'square', 0.1, 620); break;
    case 'pickup': [72, 76, 79, 84].forEach((m, i) => tone(mtof(m), 0.09, 'square', 0.12, 0, actx.currentTime + i * 0.06)); break;
    case 'special': [60, 64, 67, 72, 76, 79].forEach((m, i) => tone(mtof(m), 0.08, 'square', 0.12, 0, actx.currentTime + i * 0.035)); noise(0.4, 0.2, 900); break;
    case 'boom': noise(0.5, 0.5, 400, 'lowpass'); tone(110, 0.5, 'sawtooth', 0.25, 30); break;
    case 'select': tone(880, 0.06, 'square', 0.12); break;
    case 'confirm': [67, 72, 76, 79].forEach((m, i) => tone(mtof(m), 0.12, 'square', 0.13, 0, actx.currentTime + i * 0.07)); break;
    case 'ko': [72, 67, 63, 60, 55].forEach((m, i) => tone(mtof(m), 0.14, 'square', 0.14, 0, actx.currentTime + i * 0.09)); break;
    case 'hurt': tone(300, 0.15, 'sawtooth', 0.15, 120); break;
    case 'ready': [79, 84, 91].forEach((m, i) => tone(mtof(m), 0.1, 'square', 0.1, 0, actx.currentTime + i * 0.05)); break;
    case 'win': [60, 64, 67, 72, 67, 72, 76, 79, 84].forEach((m, i) => tone(mtof(m), 0.16, 'square', 0.14, 0, actx.currentTime + i * 0.11)); break;
  }
}
const TRACKS = {
  title: { bpm: 112, chords: [57, 53, 48, 55], minor: [1, 0, 0, 0], drums: 1, lead: [[12, 0, 15, 0, 19, 0, 17, 15], [12, 0, 16, 0, 19, 0, 21, 19], [12, 0, 16, 0, 19, 0, 24, 0], [11, 0, 14, 0, 19, 0, 17, 14]] },
  stage: { bpm: 142, chords: [57, 57, 53, 55, 57, 57, 53, 52], minor: [1, 1, 0, 0, 1, 1, 0, 0], drums: 2,
    lead: [[12, 12, 15, 12, 19, 17, 15, 12], [12, 0, 15, 17, 15, 0, 12, 10], [12, 12, 16, 12, 19, 21, 19, 16], [14, 0, 11, 14, 19, 0, 17, 14],
      [24, 0, 22, 0, 19, 0, 17, 19], [15, 0, 17, 19, 22, 0, 19, 0], [16, 19, 21, 19, 16, 12, 16, 19], [16, 0, 0, 0, 20, 0, 23, 0]] },
  boss: { bpm: 158, chords: [50, 50, 46, 45], minor: [1, 1, 0, 0], drums: 3,
    lead: [[12, 13, 12, 13, 15, 13, 12, 10], [12, 0, 12, 15, 17, 15, 13, 12], [12, 16, 19, 16, 12, 16, 19, 22], [13, 0, 16, 0, 19, 0, 13, 0]] },
  win: { bpm: 120, chords: [48, 53, 55, 48], minor: [0, 0, 0, 0], drums: 1, lead: [[12, 16, 19, 24, 19, 16, 19, 0], [12, 17, 21, 24, 21, 17, 21, 0], [14, 19, 23, 26, 23, 19, 23, 0], [24, 0, 19, 0, 24, 0, 0, 0]] },
};
const Music = { track: null, step: 0, next: 0, timer: null, pending: null, name: null };
function playMusic(name) {
  Music.pending = name;
  if (!actx) return;
  if (Music.name === name && Music.track) return;
  Music.name = name; Music.track = TRACKS[name]; Music.step = 0; Music.next = actx.currentTime + 0.08;
  if (!Music.timer) Music.timer = setInterval(scheduleMusic, 25);
}
function stopMusic() { Music.track = null; Music.name = null; Music.pending = null; }
function scheduleMusic() {
  const tr = Music.track;
  if (!tr || !actx) return;
  const spb = 60 / tr.bpm / 4;
  while (Music.next < actx.currentTime + 0.15) {
    const s = Music.step, bar = (s / 16 | 0) % tr.chords.length, st = s % 16, t = Music.next;
    const root = tr.chords[bar], tones = [0, tr.minor[bar] ? 3 : 4, 7, 12];
    if (st % 2 === 0) tone(mtof(root - 12 + (st % 4 === 2 ? 12 : 0)), spb * 1.7, 'triangle', 0.42, 0, t, musGain);
    tone(mtof(root + 12 + tones[st % 4]), spb * 0.8, 'square', 0.045, 0, t, musGain);
    if (st % 2 === 0) { const ln = tr.lead[bar % tr.lead.length][st / 2]; if (ln) tone(mtof(root + ln + 12), spb * 1.8, 'square', 0.07, 0, t, musGain); }
    if (tr.drums) {
      if (st === 0 || st === 8 || (tr.drums > 1 && st === 10)) tone(140, 0.13, 'sine', 0.55, 40, t, musGain);
      if (st === 4 || st === 12) noise(0.12, 0.22, 1500, 'highpass', t, musGain);
      if (tr.drums > 1 && st % 2 === 1) noise(0.03, 0.07, 7000, 'highpass', t, musGain);
      if (tr.drums > 2 && st % 4 === 3) noise(0.02, 0.06, 9000, 'highpass', t, musGain);
    }
    Music.next += spb; Music.step++;
  }
}

/* ---------- personagens ---------- */
const HEROES = [
  { id: 'cruzado', name: 'MURILO', head: 'head1', full: 'full1', win: 'win1',
    skin: ['#e3a46e', '#b26c3c'], shirt: ['#f4f4f6', '#b9bdcc'], sleeve: 'short', logo: true,
    pants: ['#3f72d4', '#244698'], shoe: ['#f6f6f6', '#9ba1b6', '#28306e'],
    torsoW: 20, hipW: 15, armW: 7, legW: 7, hp: 130, speed: 1.1, power: 1.3,
    special: 'TERREMOTO', stats: [5, 2, 5], quote: 'BRAÇOS CRUZADOS, NERVOS DE AÇO.' },
  { id: 'punho', name: 'CRISTIAN', head: 'head2', full: 'full2', win: 'win2',
    skin: ['#e8a974', '#b5704a'], shirt: ['#282e6a', '#151940'], sleeve: 'short', collar: true, chestX: true,
    pants: ['#ecdcbc', '#b7a17a'], shoe: ['#f6f6f6', '#9ba1b6', '#28306e'],
    torsoW: 18, hipW: 14, armW: 7, legW: 7, hp: 105, speed: 1.35, power: 1.12,
    special: 'PUNHO TORNADO', stats: [4, 4, 3], quote: 'UM SOCO, UM SORRISO.' },
  { id: 'joinha', name: 'GARRIEL', head: 'head3', full: 'full3', win: 'win3',
    skin: ['#d99a66', '#a5663c'], shirt: ['#2f4099', '#1a2463'], sleeve: 'long', jacket: true, inner: '#f2a6a0',
    pants: ['#d6ad74', '#a07a46'], shoe: ['#f6f6f6', '#9ba1b6', '#28306e'],
    torsoW: 19, hipW: 14, armW: 7, legW: 6, hp: 95, speed: 1.6, power: 0.95,
    special: 'JOINHA BLAST', stats: [3, 5, 3], quote: 'TUDO JOIA? AGORA NÃO.' },
];
const BOTS = {
  bot: { name: 'GLITCH-BOT', robot: true, skin: ['#b8c1d3', '#6f788d'], shirt: ['#8f98ab', '#555d72'], pants: ['#4b5367', '#2f3546'],
    shoe: ['#3b4052', '#20232e', '#ff3b5c'], visor: '#ff3b5c', sleeve: 'none', torsoW: 16, hipW: 13, armW: 5, legW: 6,
    hp: 42, speed: 0.75, dmg: 7, score: 100, atkCd: [50, 110] },
  speed: { name: 'TURBO-BOT', robot: true, skin: ['#9df0c4', '#3c9f6d'], shirt: ['#3fbf7f', '#25804f'], pants: ['#2f5a48', '#1c3a2d'],
    shoe: ['#2a3a33', '#152019', '#ffe14d'], visor: '#ffe14d', sleeve: 'none', torsoW: 14, hipW: 12, armW: 5, legW: 5,
    hp: 30, speed: 1.45, dmg: 5, score: 150, atkCd: [30, 70] },
  tank: { name: 'TANQUE-BOT', robot: true, skin: ['#f3b36b', '#b0682a'], shirt: ['#e0822c', '#9d5414'], pants: ['#5c4030', '#3a281c'],
    shoe: ['#3b2c22', '#1f1610', '#55e6ff'], visor: '#55e6ff', sleeve: 'none', torsoW: 21, hipW: 16, armW: 7, legW: 8, scale: 1.18,
    hp: 120, speed: 0.5, dmg: 13, score: 300, armor: true, heavy: true, atkCd: [70, 130] },
  boss: { name: 'MEGA-BUG', robot: true, boss: true, skin: ['#d4a8ff', '#7d48b8'], shirt: ['#8a3fd1', '#55208c'], pants: ['#3a2556', '#22143a'],
    shoe: ['#2c1d40', '#140b22', '#ff2fd6'], visor: '#ff2fd6', sleeve: 'none', torsoW: 21, hipW: 16, armW: 7, legW: 8, scale: 1.45,
    hp: 480, speed: 0.85, dmg: 15, score: 5000, armor: true, heavy: true, horns: true, atkCd: [40, 80] },
};

const POSES = {
  idle0: { lean: 2, lb: [-14, -6], lf: [16, 6], ab: [25, 100], af: [40, 115] },
  idle1: { y: 1, lean: 2, lb: [-14, -6], lf: [16, 6], ab: [22, 104], af: [38, 120] },
  walk0: { lean: 3, lb: [-24, -36], lf: [22, 10], ab: [30, 105], af: [30, 110] },
  walk1: { y: -1, lean: 3, lb: [-6, -26], lf: [6, 0], ab: [25, 100], af: [40, 115] },
  walk2: { lean: 3, lb: [22, 10], lf: [-24, -36], ab: [20, 95], af: [45, 120] },
  walk3: { y: -1, lean: 3, lb: [6, 0], lf: [-6, -26], ab: [25, 100], af: [40, 115] },
  wind: { lean: -1, lb: [-16, -6], lf: [18, 6], ab: [25, 100], af: [5, 150] },
  jab: { lean: 5, lb: [-20, -8], lf: [20, 8], ab: [25, 110], af: [86, 90] },
  cross: { lean: 7, hx: 2, lb: [-26, -10], lf: [18, 6], ab: [84, 88], af: [30, 125] },
  upper: { y: -2, lean: 5, lb: [-20, -12], lf: [14, 4], ab: [10, 70], af: [125, 172] },
  jump: { lean: 2, lb: [25, -35], lf: [55, -5], ab: [120, 160], af: [100, 150] },
  jkick: { lean: -3, lb: [-10, -50], lf: [86, 92], ab: [-50, -20], af: [60, 120] },
  hurt: { lean: -6, hx: -2, lb: [-8, -4], lf: [12, 4], ab: [-35, -10], af: [-15, 10] },
  lie: { lean: 0, lb: [-2, -2], lf: [3, 3], ab: [175, 178], af: [-8, -4] },
  crouch: { y: 6, lean: 3, lb: [-32, 12], lf: [48, -2], ab: [30, 90], af: [45, 100] },
  slamUp: { y: -2, lean: 0, lb: [-12, -4], lf: [12, 4], ab: [165, 178], af: [160, 176] },
  slam: { y: 7, lean: 6, lb: [-40, 6], lf: [52, -4], ab: [70, 8], af: [82, 4] },
  tornado: { y: -3, lean: 4, lb: [10, -32], lf: [42, -18], ab: [-20, 30], af: [155, 178] },
  charge: { lean: -3, lb: [-18, -8], lf: [18, 6], ab: [25, 100], af: [-55, -85] },
  blast: { lean: 7, lb: [-26, -10], lf: [22, 8], ab: [-20, 30], af: [88, 90], thumb: true },
  win1: { lb: [-10, -4], lf: [10, 4], ab: [42, 98], af: [48, 104] },
  win2: { lean: 1, lb: [-14, -4], lf: [14, 4], ab: [15, 10], af: [25, 165] },
  win3: { lb: [-8, -4], lf: [10, 4], ab: [5, 5], af: [35, 162], thumb: true },
  run: { lean: 9, lb: [-34, -50], lf: [34, 10], ab: [60, 100], af: [-40, 20] },
};

const IMG = {};
function limbPt(p, len, ang) { const r = ang * Math.PI / 180; return { x: p.x + Math.sin(r) * len, y: p.y + Math.cos(r) * len }; }
function seg(x, a, b, w, col) {
  const dx = b.x - a.x, dy = b.y - a.y, n = Math.max(1, Math.ceil(Math.hypot(dx, dy) * 2));
  x.fillStyle = col;
  for (let i = 0; i <= n; i++) { const t = i / n; x.fillRect(R(a.x + dx * t - w / 2), R(a.y + dy * t - w / 2), w, w); }
}
function bone(x, a, b, w, c0, c1) {
  seg(x, a, b, w, c1);
  if (w > 2) seg(x, { x: a.x - 0.6, y: a.y - 0.6 }, { x: b.x - 0.6, y: b.y - 0.6 }, w - 2, c0);
}
function renderFighter(def, p) {
  const s = def.scale || 1;
  const CW = R(84 * s), CH = R(104 * s);
  const ox = CW >> 1, oy = CH - 6;
  const by = (p.y || 0) * s, lean = (p.lean || 0) * s, hx = (p.hx || 0) * s;
  const hip = { x: ox + hx, y: oy - 26 * s + by };
  const sh = { x: ox + lean + hx, y: oy - 47 * s + by };
  const Lt = 13 * s, Ls = 13 * s, Lu = 10 * s, Lf = 10 * s;
  const lw = R(def.legW * s), aw = R(def.armW * s), tw = def.torsoW * s, hw = def.hipW * s;
  const base = mk(CW, CH);
  const layer = fn => { const l = mk(CW, CH); fn(l.x); outline(l.c); base.x.drawImage(l.c, 0, 0); };
  const leg = (x, off, ang, dk) => {
    const C = c => (dk ? shade(c, 0.8) : c);
    const h0 = { x: hip.x + off, y: hip.y }, k = limbPt(h0, Lt, ang[0]), a = limbPt(k, Ls, ang[1]);
    bone(x, h0, k, lw, C(def.pants[0]), C(def.pants[1]));
    bone(x, k, a, lw - 1, C(def.pants[0]), C(def.pants[1]));
    const sw = R(9 * s), shh = R(4 * s), sx = R(a.x - 3 * s), sy = R(a.y - 1 * s);
    x.fillStyle = C(def.shoe[1]); x.fillRect(sx, sy, sw, shh);
    x.fillStyle = C(def.shoe[0]); x.fillRect(sx, sy - 1, sw, shh - 1);
    x.fillStyle = C(def.shoe[2]); x.fillRect(sx + R(3 * s), sy, R(4 * s), 1);
  };
  const arm = (x, off, ang, dk, thumb) => {
    const C = c => (dk ? shade(c, 0.8) : c);
    const s0 = { x: sh.x + off, y: sh.y + 2 * s }, e = limbPt(s0, Lu, ang[0]), w = limbPt(e, Lf, ang[1]);
    const sk0 = C(def.skin[0]), sk1 = C(def.skin[1]), sl0 = C(def.shirt[0]), sl1 = C(def.shirt[1]);
    if (def.sleeve === 'long') { bone(x, s0, e, aw, sl0, sl1); bone(x, e, w, aw - 1, sl0, sl1); }
    else {
      bone(x, s0, e, aw - 1, sk0, sk1); bone(x, e, w, aw - 2, sk0, sk1);
      if (def.sleeve === 'short') bone(x, s0, { x: (s0.x + e.x) / 2, y: (s0.y + e.y) / 2 }, aw + 1, sl0, sl1);
      if (def.robot) { x.fillStyle = shade(sk1, 0.7); x.fillRect(R(e.x - 1), R(e.y - 1), 3, 3); }
    }
    const fs = R(5 * s);
    x.fillStyle = sk1; x.fillRect(R(w.x - fs / 2), R(w.y - fs / 2), fs, fs);
    x.fillStyle = sk0; x.fillRect(R(w.x - fs / 2), R(w.y - fs / 2), fs - 1, fs - 1);
    if (thumb) { x.fillStyle = sk1; x.fillRect(R(w.x - 1), R(w.y - fs / 2 - 4 * s), 3, R(4 * s) + 1); x.fillStyle = sk0; x.fillRect(R(w.x - 1), R(w.y - fs / 2 - 4 * s), 2, R(4 * s)); }
  };
  layer(x => arm(x, -3 * s, p.ab, true, false));
  layer(x => leg(x, -3 * s, p.lb, true));
  layer(x => leg(x, 3 * s, p.lf, false));
  layer(x => { // tronco
    const rows = R(hip.y - sh.y) + 2;
    for (let i = 0; i < rows; i++) {
      const t = i / (rows - 1), cy = R(sh.y + i), cx = sh.x + (hip.x - sh.x) * t;
      const w = R(tw + (hw - tw) * t), l = R(cx - w / 2);
      const quilt = def.jacket && i % 5 === 4;
      x.fillStyle = def.shirt[1]; x.fillRect(l, cy, w, 1);
      if (!quilt) { x.fillStyle = def.shirt[0]; x.fillRect(l + 2, cy, w - 3, 1); }
      if (def.jacket) { x.fillStyle = def.inner; x.fillRect(R(cx + w * 0.1), cy, Math.max(2, R(w * 0.24)), 1); }
      if (def.robot && i > 3 && i < rows - 6 && i % 4 === 0) { x.fillStyle = def.shirt[1]; x.fillRect(l + 3, cy, w - 6, 1); }
    }
    x.fillStyle = def.pants[1]; x.fillRect(R(hip.x - hw / 2), R(hip.y - 2), R(hw), R(5 * s));
    x.fillStyle = def.pants[0]; x.fillRect(R(hip.x - hw / 2) + 1, R(hip.y - 2), R(hw) - 2, R(4 * s));
    if (def.logo) ['#e84a4a', '#f2a52a', '#f0e04a', '#4cc46a', '#4a86f0'].forEach((c, i) => { x.fillStyle = c; x.fillRect(R(sh.x - 4 + i * 2), R(sh.y + 7 - (i % 2)), 1, 3); });
    if (def.collar) { x.fillStyle = '#f2f2f2'; x.fillRect(R(sh.x - 4), R(sh.y), 9, 2); x.fillRect(R(sh.x - 2), R(sh.y + 2), 2, 2); x.fillRect(R(sh.x + 1), R(sh.y + 2), 2, 2); x.fillStyle = def.skin[1]; x.fillRect(R(sh.x - 1), R(sh.y), 2, 3); }
    if (def.chestX) { x.fillStyle = '#ffffff'; [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]].forEach(([a, b]) => x.fillRect(R(sh.x - 6 + a), R(sh.y + 6 + b), 1, 1)); }
    if (def.robot) { x.fillStyle = def.visor; x.fillRect(R(sh.x + 1), R(sh.y + 6 * s), R(3 * s), R(3 * s)); x.fillStyle = '#ffffff'; x.fillRect(R(sh.x + 1), R(sh.y + 6 * s), 1, 1); }
  });
  // cabeça
  if (def.robot) {
    layer(x => {
      const hwid = R(14 * s), hh = R(12 * s), hx0 = R(sh.x - hwid / 2 + 1 + (p.hdx || 0)), hy0 = R(sh.y - hh - 1 * s);
      x.fillStyle = shade(def.skin[1], 0.6); x.fillRect(R(sh.x - 2 * s), R(sh.y - 2 * s), R(5 * s), R(3 * s));
      x.fillStyle = def.skin[1]; x.fillRect(hx0, hy0, hwid, hh);
      x.fillStyle = def.skin[0]; x.fillRect(hx0 + 1, hy0 + 1, hwid - 3, hh - 3);
      x.fillStyle = '#0d0d16'; x.fillRect(R(hx0 + hwid * 0.32), R(hy0 + hh * 0.28), R(hwid * 0.68), R(hh * 0.36));
      x.fillStyle = def.visor; x.fillRect(R(hx0 + hwid * 0.45), R(hy0 + hh * 0.36), R(hwid * 0.48), Math.max(2, R(hh * 0.18)));
      x.fillStyle = '#ffffff'; x.fillRect(R(hx0 + hwid * 0.8), R(hy0 + hh * 0.36), 1, 1);
      x.fillStyle = shade(def.skin[1], 0.7); for (let i = 0; i < 3; i++) x.fillRect(R(hx0 + hwid * 0.5 + i * 2 * s), R(hy0 + hh * 0.75), 1, R(2 * s));
      x.fillStyle = def.skin[1]; x.fillRect(R(hx0 + 3 * s), R(hy0 - 4 * s), 1, R(4 * s));
      x.fillStyle = def.visor; x.fillRect(R(hx0 + 3 * s - 1), R(hy0 - 5 * s), 3, 2);
      if (def.horns) { x.fillStyle = '#f0e6ff'; for (let i = 0; i < 5; i++) { x.fillRect(hx0 + 2 + i, hy0 - 1 - i * 2, 2, 2); x.fillRect(hx0 + hwid - 4 - i, hy0 - 1 - i * 2, 2, 2); } }
    });
  } else {
    const hi = IMG[def.head];
    base.x.drawImage(hi, R(sh.x - hi.width / 2 + 1 + (p.hdx || 0)), R(sh.y - hi.height + 4 + (p.hdy || 0)));
  }
  layer(x => arm(x, 3 * s, p.af, false, p.thumb));
  return { c: base.c, ox, oy };
}
function rotateLie(f) {
  const src = f.c, r = mk(src.height, src.width);
  r.x.translate(0, src.width); r.x.rotate(-Math.PI / 2); r.x.drawImage(src, 0, 0);
  const d = r.x.getImageData(0, 0, r.c.width, r.c.height).data;
  let minX = 1e9, maxX = -1, maxY = -1;
  for (let y = 0; y < r.c.height; y++) for (let x = 0; x < r.c.width; x++) if (d[(y * r.c.width + x) * 4 + 3]) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y > maxY) maxY = y; }
  return { c: r.c, ox: (minX + maxX) >> 1, oy: maxY };
}
function frame(def, pose) {
  def.frames = def.frames || {};
  let f = def.frames[pose];
  if (!f) {
    f = pose === 'lie' ? rotateLie(renderFighter(def, POSES.lie)) : renderFighter(def, POSES[pose]);
    def.frames[pose] = f;
  }
  return f;
}
function drawFrame(f, sx, sy, face, flash) {
  let img = f.c;
  if (flash) { f.white = f.white || silhouette(f.c, '#ffffff'); img = f.white; }
  if (face > 0) ctx.drawImage(img, R(sx - f.ox), R(sy - f.oy));
  else { ctx.save(); ctx.translate(R(sx), 0); ctx.scale(-1, 1); ctx.drawImage(img, -f.ox, R(sy - f.oy)); ctx.restore(); }
}

/* ---------- cenário ---------- */
const BG = {};
function buildBG() {
  // céu com linhas de varredura
  const sky = mk(W, HORIZON);
  for (let y = 0; y < HORIZON; y++) {
    const t = y / HORIZON;
    let c = mix('#01020e', '#0b2391', Math.pow(t, 1.3));
    if (y > HORIZON - 14) c = mix(c, '#1f5cff', (y - (HORIZON - 14)) / 14 * 0.6);
    if (y % 4 === 3) c = shade(c, 0.72);
    sky.x.fillStyle = c; sky.x.fillRect(0, y, W, 1);
  }
  for (let i = 0; i < 70; i++) { sky.x.fillStyle = Math.random() < 0.3 ? '#9fd8ff' : '#5a6fb8'; sky.x.fillRect(R(rnd(0, W)), R(rnd(0, 70)), 1, 1); }
  BG.sky = sky.c;
  // horizonte distante
  const far = mk(512, 64);
  for (let x = 0; x < 512;) {
    const w = R(rnd(14, 34)), h = R(rnd(14, 58));
    far.x.fillStyle = '#0a1656'; far.x.fillRect(x, 64 - h, w, h);
    far.x.fillStyle = '#16267a'; far.x.fillRect(x, 64 - h, w, 1);
    for (let yy = 64 - h + 3; yy < 62; yy += 3) for (let xx = x + 2; xx < x + w - 1; xx += 3)
      if (Math.random() < 0.28) { far.x.fillStyle = ['#3fb6ff', '#ff5fcf', '#ffd86a'][R(rnd(0, 2))] + '99'; far.x.fillRect(xx, yy, 1, 1); }
    x += w + R(rnd(0, 4));
  }
  BG.far = far.c;
  // prédios próximos com letreiros neon
  const mid = mk(768, 96);
  const signs = ['ARCADE', 'BOTECO', 'PIXEL', 'LANCHES', '16-BIT', 'NEON', 'PASTEL', 'FLIPERAMA'];
  let si = 0;
  for (let x = 0; x < 768;) {
    const w = R(rnd(44, 86)), h = R(rnd(46, 92));
    mid.x.fillStyle = '#070c3a'; mid.x.fillRect(x, 96 - h, w, h);
    mid.x.fillStyle = '#121c5c'; mid.x.fillRect(x, 96 - h, w, 2); mid.x.fillRect(x, 96 - h, 1, h);
    for (let yy = 96 - h + 6; yy < 90; yy += 7) for (let xx = x + 4; xx < x + w - 5; xx += 7) {
      const lit = Math.random() < 0.35;
      mid.x.fillStyle = lit ? (Math.random() < 0.5 ? '#ffe9a0' : '#8fe3ff') : '#0f1850';
      mid.x.fillRect(xx, yy, 3, 4);
    }
    if (Math.random() < 0.75 && w > 50) {
      const sTxt = signs[si++ % signs.length], col = ['#ff4fd8', '#3ff0ff', '#ffe14d', '#7dff6a'][si % 4];
      const tc = textCanvas(sTxt, col, 1, null), tw = sTxt.length * 6 + 6;
      const sx = x + ((w - tw) >> 1), sy = 96 - h + 10;
      mid.x.fillStyle = '#05061c'; mid.x.fillRect(sx - 1, sy - 1, tw + 2, 12);
      mid.x.fillStyle = shade(col, 0.45); mid.x.fillRect(sx, sy, tw, 10);
      mid.x.fillStyle = '#05061c'; mid.x.fillRect(sx + 1, sy + 1, tw - 2, 8);
      mid.x.drawImage(tc, sx + 3, sy - 1);
    }
    x += w + R(rnd(2, 10));
  }
  BG.mid = mid.c;
  // chão
  const fh = H - HORIZON, floor = mk(W, fh);
  for (let y = 0; y < fh; y++) { floor.x.fillStyle = mix('#1438c8', '#0a1c80', y / fh); floor.x.fillRect(0, y, W, 1); }
  [2, 5, 9, 14, 21, 30, 42, 58, 76].forEach(o => { floor.x.fillStyle = mix('#3c74ff', '#2a5cf0', o / fh); floor.x.fillRect(0, o, W, 1); });
  floor.x.fillStyle = '#b8f6ff'; floor.x.fillRect(0, 0, W, 1);
  floor.x.fillStyle = '#4cd2ff'; floor.x.fillRect(0, 1, W, 1);
  BG.floor = floor.c;
}
function drawBG(cam) {
  ctx.drawImage(BG.sky, 0, 0);
  const par = (img, f, y) => { const w = img.width; let o = -((cam * f) % w); if (o > 0) o -= w; for (let x = o; x < W; x += w) ctx.drawImage(img, R(x), y); };
  par(BG.far, 0.15, HORIZON - BG.far.height);
  par(BG.mid, 0.45, HORIZON - BG.mid.height + 2);
  ctx.drawImage(BG.floor, 0, HORIZON);
  // linhas verticais da grade em perspectiva
  ctx.fillStyle = '#3a6cff';
  const sp = 48, vp = W / 2, depth = H - HORIZON + 8;
  const start = Math.floor((cam - 1600) / sp) * sp;
  for (let wx = start; wx < cam + W + 1600; wx += sp) {
    const bx = wx - cam - vp;
    let px = null;
    for (let y = HORIZON + 2; y < H; y++) {
      const k = (y - HORIZON + 8) / depth, x = R(vp + bx * k);
      if (px === null) px = x;
      const a = Math.min(px, x), b = Math.max(px, x);
      if (b >= 0 && a < W) ctx.fillRect(a, y, b - a + 1, 1);
      px = x;
    }
  }
}

/* ---------- jogo ---------- */
const G = { scene: 'loading', t: 0, sel: 0, cam: 0, ents: [], fx: [], items: [], projs: [], wave: -1, waveActive: false,
  spawnQ: [], spawnT: 0, score: 0, lives: 3, shake: 0, hitstop: 0, msg: null, msgT: 0, hero: null, lastEnemy: null, lastEnemyT: 0,
  sceneT: 0, roleT: 0, cont: 0, hiscore: +(localStorage.getItem('parcas_hi') || 0) };
const WAVES = [
  { cam: 0, list: ['bot', 'bot', 'bot'] },
  { cam: 440, list: ['bot', 'speed', 'bot', 'speed'] },
  { cam: 900, list: ['tank', 'bot', 'bot', 'speed'] },
  { cam: 1380, list: ['speed', 'speed', 'tank', 'bot', 'bot'] },
  { cam: 1880, list: ['boss', 'bot', 'speed', 'bot'], boss: true },
];
const STAGE_END = 1880 + W;
const ATK = {
  jab: { dur: 13, act: [3, 6], reach: 32, dmg: 6, kb: 1.4, pose: t => (t < 3 ? 'wind' : t < 10 ? 'jab' : 'idle0') },
  cross: { dur: 15, act: [3, 6], reach: 34, dmg: 8, kb: 1.8, pose: t => (t < 3 ? 'wind' : t < 11 ? 'cross' : 'idle0') },
  upper: { dur: 24, act: [5, 9], reach: 33, dmg: 13, kb: 3.4, kd: true, heavy: true, pose: t => (t < 5 ? 'crouch' : t < 18 ? 'upper' : 'idle0') },
  jkick: { reach: 36, dmg: 13, kb: 3, kd: true, dz: 12, heavy: true },
  epunch: { dur: 36, act: [16, 21], reach: 30, kb: 1.8, pose: t => (t < 16 ? 'wind' : t < 26 ? 'jab' : 'idle0') },
  eheavy: { dur: 44, act: [20, 25], reach: 32, kb: 3.4, kd: true, heavy: true, pose: t => (t < 20 ? 'slamUp' : t < 32 ? 'cross' : 'idle0') },
};
const COMBO = ['jab', 'cross', 'upper'];

function makeFighter(def, x, z, hero) {
  return { def, x, z, h: 0, vx: 0, vh: 0, face: 1, st: 'idle', t: 0, hp: def.hp, maxhp: def.hp, inv: 0, combo: 0, comboT: 0,
    atk: null, hitList: new Set(), cd: rnd(40, 90), hero, flash: 0, dead: false, anim: 0, energy: hero ? 50 : 0,
    role: 'wait', idx: 0, wz: rnd(ZMIN, ZMAX), wzT: 0, buf: false, jk: false, sp: null, entered: false };
}
function startGame() {
  const def = HEROES[G.sel];
  G.hero = makeFighter(def, 60, 180, true);
  G.ents = [G.hero]; G.fx = []; G.items = []; G.projs = [];
  G.cam = 0; G.wave = -1; G.waveActive = false; G.score = 0; G.lives = 3; G.shake = 0; G.hitstop = 0; G.lastEnemy = null;
  G.scene = 'play'; G.sceneT = 0;
  banner('FASE 1: AVENIDA NEON', 120);
  startWave(0);
  playMusic('stage');
}
function banner(m, t = 90) { G.msg = m; G.msgT = t; }
function startWave(i) {
  G.wave = i; G.waveActive = true; G.spawnQ = WAVES[i].list.slice(); G.spawnT = i === 0 ? 70 : 10;
  G.cam = WAVES[i].cam;
}
function spawnEnemy(type) {
  const def = BOTS[type];
  const side = Math.random() < 0.5 ? -1 : 1;
  const x = side < 0 ? G.cam - 30 : G.cam + W + 30;
  const e = makeFighter(def, x, rnd(ZMIN + 4, ZMAX - 4), false);
  e.type = type; e.face = -side; e.st = 'walk';
  if (def.boss) { e.x = G.cam + W + 40; banner('CUIDADO! ' + def.name, 120); playMusic('boss'); G.boss = e; }
  G.ents.push(e);
}
const enemies = () => G.ents.filter(e => !e.hero && !e.dead);
const living = () => enemies().filter(e => e.hp > 0);

function spark(x, y, big) { G.fx.push({ k: 'spark', x, y, t: 0, big }); }
function floatText(str, x, y, col) { G.fx.push({ k: 'txt', str, x, y, t: 0, col }); }

function damage(t, dmg, kb, kd, src) {
  if (t.hp <= 0) return;
  dmg = R(dmg);
  t.hp = Math.max(0, t.hp - dmg);
  t.flash = 5;
  const sc = t.def.scale || 1;
  spark(t.x - Math.sign(kb || 1) * 6, t.z - t.h - 34 * sc + rnd(-4, 4), kd);
  G.hitstop = kd ? 6 : 3;
  sfx(kd ? 'heavy' : 'hit');
  if (src && src.hero) { G.score += 10; const was = src.energy; src.energy = Math.min(100, src.energy + 5); if (was < 50 && src.energy >= 50) sfx('ready'); }
  if (t.hero) sfx('hurt');
  if (!t.hero) { G.lastEnemy = t; G.lastEnemyT = 150; }
  if (t.hp <= 0) kd = true;
  if (kd) {
    t.st = 'fall'; t.t = 0; t.vh = 3.4; t.vx = (kb || 2) * 1.2; t.h = Math.max(t.h, 1);
    if (kb) t.face = kb > 0 ? -1 : 1;
    G.shake = Math.max(G.shake, 5);
  } else if (!(t.def.armor && t.st === 'attack')) {
    t.st = 'hurt'; t.t = 0; t.vx = kb;
  }
  t.atk = t.st === 'attack' ? t.atk : null;
}
function tryHit(att, targets, a, mul = 1) {
  const sc = att.def.scale || 1, reach = a.reach * sc;
  let hit = false;
  for (const t of targets) {
    if (t === att || t.inv > 0 || t.dead || t.hp <= 0 || t.st === 'down' || t.st === 'fall' || t.st === 'rise') continue;
    if (att.hitList.has(t)) continue;
    const dx = (t.x - att.x) * att.face;
    if (dx < -8 || dx > reach) continue;
    if (Math.abs(t.z - att.z) > (a.dz || 10) * Math.max(sc, (t.def.scale || 1))) continue;
    if (Math.abs(t.h - att.h) > 34) continue;
    att.hitList.add(t);
    const dmg = (a.dmg || att.def.dmg) * mul;
    damage(t, dmg, att.face * a.kb, a.kd, att);
    hit = true;
  }
  return hit;
}
function startAtk(e, name) {
  e.st = 'attack'; e.t = 0; e.atk = ATK[name]; e.atkName = name; e.hitList = new Set(); e.buf = false;
  sfx('swing');
}
function updCommon(e) {
  switch (e.st) {
    case 'fall':
      e.h += e.vh; e.vh -= 0.3; e.x += e.vx;
      if (e.h <= 0 && e.vh < 0) { e.h = 0; e.st = 'down'; e.t = 0; e.vx = 0; sfx('thud'); G.shake = Math.max(G.shake, 3); dust(e.x, e.z); }
      return true;
    case 'down':
      e.t++;
      if (e.hp <= 0) {
        if (e.hero) { if (e.t > 70) heroDied(e); }
        else if (e.t > 55) killEnemy(e);
      } else if (e.t > 38) { e.st = 'rise'; e.t = 0; }
      return true;
    case 'rise':
      if (++e.t > 12) { e.st = 'idle'; e.inv = e.hero ? 60 : 30; }
      return true;
    case 'hurt':
      e.t++; e.x += e.vx; e.vx *= 0.8;
      if (e.t > 16) e.st = 'idle';
      return true;
  }
  return false;
}
function dust(x, z) { for (let i = 0; i < 6; i++) G.fx.push({ k: 'dust', x: x + rnd(-14, 14), y: z, vx: rnd(-0.8, 0.8), t: R(rnd(0, 4)) }); }
function killEnemy(e) {
  e.dead = true;
  G.score += e.def.score;
  floatText('+' + e.def.score, e.x, e.z - 60, '#ffe14d');
  if (e.def.boss) { stageClear(); return; }
  const r = Math.random();
  if (r < 0.22) G.items.push({ k: 'coxinha', x: e.x, z: e.z, t: 0 });
  else if (r < 0.36) G.items.push({ k: 'guarana', x: e.x, z: e.z, t: 0 });
}
function heroDied(p) {
  G.lives--;
  if (G.lives <= 0) { G.scene = 'gameover'; G.sceneT = 0; G.cont = 10 * 60; stopMusic(); sfx('ko'); saveHi(); return; }
  p.hp = p.maxhp; p.st = 'rise'; p.t = 0; p.inv = 150; p.energy = 100;
  for (const e of living()) if (Math.abs(e.x - p.x) < 90) damage(e, 0, Math.sign(e.x - p.x) * 3, true, null);
  banner('VAMOS DE NOVO!', 60);
}
function saveHi() { if (G.score > G.hiscore) { G.hiscore = G.score; try { localStorage.setItem('parcas_hi', G.score); } catch (_) {} } }
function stageClear() {
  G.scene = 'clear'; G.sceneT = 0;
  for (const e of living()) damage(e, 999, Math.sign(e.x - G.hero.x) * 3, true, null);
  G.hero.st = 'win'; G.hero.h = 0; G.hero.inv = 999;
  banner('VITÓRIA!', 999);
  G.score += G.lives * 1000;
  saveHi(); stopMusic(); sfx('win');
}

function updHero(p) {
  if (p.inv > 0) p.inv--;
  if (p.comboT > 0) p.comboT--; else p.combo = 0;
  if (updCommon(p)) return;
  const sp = p.def.speed;
  switch (p.st) {
    case 'idle': case 'walk': {
      const mx = (input.d('right') ? 1 : 0) - (input.d('left') ? 1 : 0);
      const mz = (input.d('down') ? 1 : 0) - (input.d('up') ? 1 : 0);
      p.x += mx * sp * 1.3; p.z += mz * sp * 0.85;
      if (mx) p.face = mx;
      p.st = mx || mz ? 'walk' : 'idle';
      if (p.st === 'walk') p.anim++;
      if (input.p('special') && p.energy >= 50) startSpecial(p);
      else if (input.p('punch')) { startAtk(p, COMBO[p.combo]); p.combo = (p.combo + 1) % 3; }
      else if (input.p('jump')) { p.st = 'jump'; p.vh = 6.2; p.vx = mx * sp * 1.5; p.jk = false; p.hitList = new Set(); sfx('jump'); }
      break;
    }
    case 'attack': {
      p.t++;
      const a = p.atk;
      if (input.p('punch')) p.buf = true;
      if (p.t >= a.act[0] && p.t <= a.act[1]) tryHit(p, living(), a, p.def.power);
      if (p.t >= a.dur || (p.buf && p.t >= a.act[1] + 3 && p.atkName !== 'upper')) {
        p.comboT = 22;
        if (p.buf && p.atkName !== 'upper') { startAtk(p, COMBO[p.combo]); p.combo = (p.combo + 1) % 3; }
        else { p.st = 'idle'; if (p.atkName === 'upper') p.combo = 0; }
      }
      break;
    }
    case 'jump': {
      p.h += p.vh; p.vh -= 0.32; p.x += p.vx;
      if (input.p('punch') && !p.jk) { p.jk = true; sfx('swing'); }
      if (p.jk) tryHit(p, living(), ATK.jkick, p.def.power);
      if (p.h <= 0) { p.h = 0; p.st = 'idle'; dust(p.x, p.z); }
      break;
    }
    case 'special': updSpecial(p); break;
    case 'win': break;
  }
}
function startSpecial(p) {
  p.st = 'special'; p.t = 0; p.energy -= 50; p.inv = 999; p.hitList = new Set();
  sfx('special');
  G.fx.push({ k: 'flashScr', t: 0 });
  floatText(p.def.special + '!', p.x, p.z - 82, '#ffe14d');
}
function updSpecial(p) {
  p.t++;
  const id = p.def.id;
  if (id === 'cruzado') {
    p.sp = p.t < 16 ? 'slamUp' : 'slam';
    if (p.t === 16) {
      sfx('boom'); G.shake = 14;
      G.fx.push({ k: 'ring', x: p.x, z: p.z, t: 0 });
      for (const e of living()) if (Math.abs(e.x - p.x) < 105 && Math.abs(e.z - p.z) < 34 && e.h < 25) damage(e, 30 * p.def.power, Math.sign(e.x - p.x || 1) * 3.4, true, p);
    }
    if (p.t > 40) endSpecial(p);
  } else if (id === 'punho') {
    if (p.t < 8) p.sp = 'crouch';
    else if (p.t < 34) {
      p.sp = 'tornado';
      p.x += p.face * 3.6;
      p.h = Math.sin((p.t - 8) / 26 * Math.PI) * 30;
      if ((p.t - 8) % 6 === 0) p.hitList = new Set();
      const last = p.t >= 28;
      tryHit(p, living(), { reach: 34, dmg: last ? 14 : 8, kb: last ? 3.5 : 0.6, kd: last, dz: 16 }, p.def.power);
      if (p.t % 4 === 0) G.fx.push({ k: 'swirl', x: p.x, y: p.z - p.h - 30, t: 0 });
    } else { p.h = 0; p.sp = 'idle0'; }
    if (p.t > 42) { p.h = 0; endSpecial(p); }
  } else {
    p.sp = p.t < 14 ? 'charge' : 'blast';
    if (p.t === 14) G.projs.push({ x: p.x + p.face * 22, z: p.z, h: 34, vx: p.face * 5, face: p.face, hitList: new Set(), t: 0, owner: p });
    if (p.t > 34) endSpecial(p);
  }
}
function endSpecial(p) { p.st = 'idle'; p.inv = 20; p.h = 0; }

function updEnemy(e, p) {
  if (e.inv > 0) e.inv--;
  if (updCommon(e)) return;
  const sc = e.def.scale || 1, range = 25 * sc;
  switch (e.st) {
    case 'idle': case 'walk': {
      e.cd--;
      const dx = p.x - e.x, dz = p.z - e.z;
      if (Math.abs(dx) > 4) e.face = dx > 0 ? 1 : -1;
      if (--e.wzT <= 0) { e.wz = clamp(p.z + rnd(-30, 30), ZMIN, ZMAX); e.wzT = R(rnd(60, 140)); }
      const side = dx > 0 ? -1 : 1;
      let tx, tz;
      const pDown = p.st === 'down' || p.st === 'fall' || p.st === 'rise' || p.hp <= 0;
      if (e.role === 'atk' && !pDown) { tx = p.x + side * range; tz = p.z; }
      else { tx = p.x + side * (85 + (e.idx % 3) * 22); tz = e.wz; }
      if (e.def.boss && e.charge) { updBossCharge(e, p); return; }
      let mx = tx - e.x, mz = tz - e.z;
      // mantém inimigos dentro da tela após entrarem
      if (e.x > G.cam + 8 && e.x < G.cam + W - 8) e.entered = true;
      const spd = e.def.speed;
      const moving = Math.abs(mx) > 3 || Math.abs(mz) > 2;
      if (moving) {
        e.x += clamp(mx, -spd, spd);
        e.z += clamp(mz, -spd * 0.7, spd * 0.7);
        e.st = 'walk'; e.anim++;
      } else e.st = 'idle';
      if (e.entered) e.x = clamp(e.x, G.cam + 6, G.cam + W - 6);
      if (e.role === 'atk' && !pDown && e.cd <= 0 && Math.abs(Math.abs(dx) - range) < 9 && Math.abs(dz) < 7) {
        e.face = dx > 0 ? 1 : -1;
        if (e.def.boss) bossAttack(e, p);
        else startAtk(e, e.def.heavy && Math.random() < 0.6 ? 'eheavy' : 'epunch');
      } else if (e.def.boss && e.cd <= -60 && !pDown && Math.abs(dx) > 120) bossAttack(e, p);
      break;
    }
    case 'attack': {
      e.t++;
      const a = e.atk;
      if (e.t >= a.act[0] && e.t <= a.act[1]) tryHit(e, [p], a, 1);
      if (e.t >= a.dur) { e.st = 'idle'; e.cd = R(rnd(...e.def.atkCd)); }
      break;
    }
    case 'stomp': {
      e.t++;
      if (e.t === 26) {
        sfx('boom'); G.shake = 12; G.fx.push({ k: 'ring', x: e.x, z: e.z, t: 0, col: '#ff2fd6' });
        if (Math.abs(p.x - e.x) < 120 && Math.abs(p.z - e.z) < 36 && p.h < 6 && p.inv <= 0 && p.st !== 'down' && p.st !== 'fall') damage(p, 16, Math.sign(p.x - e.x || 1) * 3, true, e);
      }
      if (e.t > 50) { e.st = 'idle'; e.cd = R(rnd(...e.def.atkCd)); }
      break;
    }
  }
}
function bossAttack(e, p) {
  const r = Math.random();
  if (Math.abs(p.x - e.x) > 110 || r < 0.25) { e.charge = { t: 0, dir: p.x > e.x ? 1 : -1 }; e.face = e.charge.dir; e.hitList = new Set(); banner('', 0); }
  else if (r < 0.55) { e.st = 'stomp'; e.t = 0; }
  else startAtk(e, Math.random() < 0.5 ? 'eheavy' : 'epunch');
}
function updBossCharge(e, p) {
  const c = e.charge;
  c.t++;
  if (c.t < 30) { e.st = 'idle'; e.flash = c.t % 6 < 3 ? 2 : 0; return; }
  e.st = 'walk'; e.anim += 2;
  e.x += c.dir * 4.2;
  e.z += clamp(p.z - e.z, -0.6, 0.6);
  if (c.t % 5 === 0) dust(e.x - c.dir * 10, e.z);
  tryHit(e, [p], { reach: 30, kb: 4, kd: true, dmg: 18, dz: 12 }, 1);
  if (c.t > 110 || e.x < G.cam + 20 && c.dir < 0 || e.x > G.cam + W - 20 && c.dir > 0) { e.charge = null; e.st = 'idle'; e.cd = R(rnd(...e.def.atkCd)); }
}
function assignRoles(p) {
  const list = living().filter(e => e.st !== 'down').sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x));
  list.forEach((e, i) => { e.role = i < 2 || e.def.boss ? 'atk' : 'wait'; e.idx = i; });
}

function updItems(p) {
  for (const it of G.items) {
    it.t++;
    if (p.hp > 0 && p.st !== 'down' && Math.abs(it.x - p.x) < 14 && Math.abs(it.z - p.z) < 10 && p.h < 10) {
      it.gone = true; sfx('pickup');
      if (it.k === 'coxinha') { p.hp = Math.min(p.maxhp, p.hp + 40); floatText('+VIDA', p.x, p.z - 70, '#7dff6a'); }
      else { p.energy = Math.min(100, p.energy + 50); floatText('+ENERGIA', p.x, p.z - 70, '#3ff0ff'); }
      G.score += 50;
    }
    if (it.t > 900) it.gone = true;
  }
  G.items = G.items.filter(i => !i.gone);
}
function updProjs() {
  for (const pr of G.projs) {
    pr.t++; pr.x += pr.vx;
    for (const e of living()) {
      if (pr.hitList.has(e) || e.st === 'down' || e.st === 'fall') continue;
      if (Math.abs(e.x - pr.x) < 16 && Math.abs(e.z - pr.z) < 16 * (e.def.scale || 1)) {
        pr.hitList.add(e);
        damage(e, 24 * pr.owner.def.power, pr.face * 3.2, true, pr.owner);
      }
    }
    if (pr.t % 2 === 0) G.fx.push({ k: 'trail', x: pr.x - pr.vx * 2, y: pr.z - pr.h, t: 0 });
    if (pr.x < G.cam - 40 || pr.x > G.cam + W + 40) pr.gone = true;
  }
  G.projs = G.projs.filter(p => !p.gone);
}

function updPlay() {
  const p = G.hero;
  if (input.p('pause') || (input.p('start') && G.scene === 'play')) { G.scene = 'pause'; return; }
  if (G.hitstop > 0) { G.hitstop--; return; }
  updHero(p);
  if (++G.roleT % 20 === 0) assignRoles(p);
  for (const e of G.ents) if (!e.hero && !e.dead) updEnemy(e, p);
  for (const e of G.ents) { e.z = clamp(e.z, ZMIN, ZMAX); if (e.flash > 0) e.flash--; }
  updProjs(); updItems(p);
  G.ents = G.ents.filter(e => !e.dead);
  // ondas
  if (G.waveActive) {
    if (G.spawnQ.length && --G.spawnT <= 0 && living().length < 4) { spawnEnemy(G.spawnQ.shift()); G.spawnT = 55; }
    if (!G.spawnQ.length && !living().length && G.scene === 'play') {
      G.waveActive = false;
      if (G.wave < WAVES.length - 1) { G.goT = 0; sfx('confirm'); }
    }
  } else {
    const next = WAVES[G.wave + 1];
    const target = p.x - W * 0.42;
    const maxCam = next ? next.cam : STAGE_END - W;
    G.cam = clamp(Math.max(G.cam, target), 0, maxCam);
    if (next && G.cam >= next.cam) startWave(G.wave + 1);
    G.goT++;
  }
  p.x = clamp(p.x, G.cam + 12, G.cam + W - 12);
  if (G.lastEnemyT > 0) G.lastEnemyT--;
}

/* ---------- desenho ---------- */
function drawShadow(x, z, w) {
  ctx.fillStyle = 'rgba(0,0,30,0.45)';
  const hw = R(w / 2);
  ctx.fillRect(R(x - hw), R(z - 1), hw * 2, 3);
  ctx.fillRect(R(x - hw + 3), R(z - 2), hw * 2 - 6, 5);
}
function poseOf(e) {
  switch (e.st) {
    case 'idle': return (G.t >> 5) % 2 ? 'idle1' : 'idle0';
    case 'walk': return e.charge ? 'run' : 'walk' + ((e.anim >> 3) % 4);
    case 'attack': return e.atk.pose(e.t);
    case 'jump': return e.jk ? 'jkick' : 'jump';
    case 'hurt': return 'hurt';
    case 'fall': return e.vh > 0 ? 'hurt' : 'lie';
    case 'down': return 'lie';
    case 'rise': return 'crouch';
    case 'special': return e.sp || 'idle0';
    case 'stomp': return e.t < 26 ? 'slamUp' : 'slam';
    case 'win': return e.def.win;
  }
  return 'idle0';
}
const ITEM_IMG = {};
function buildItems() {
  const cx = mk(12, 12);
  const rows = ['....##....', '...#oo#...', '...#oo#...', '..#oooo#..', '..#oOoo#..', '.#oOoooo#.', '.#oooooo#.', '#oooooooo#', '#oooooood#', '.#dddddd#.', '..######..'];
  const pal = { '#': '#3a1a08', o: '#e09a3a', O: '#ffd27a', d: '#a8601c' };
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) { cx.x.fillStyle = pal[ch]; cx.x.fillRect(x + 1, y, 1, 1); } }));
  ITEM_IMG.coxinha = cx.c;
  const g = mk(10, 14);
  const rows2 = ['.######.', '#ssssss#', '#gGgggg#', '#gGgggg#', '#rrrrrr#', '#rWWWrr#', '#rrrrrr#', '#gGgggg#', '#gGgggg#', '#gGgggg#', '#ssssss#', '.######.'];
  const pal2 = { '#': '#0a2a12', s: '#c8d0d8', g: '#1f9a3a', G: '#6fe08a', r: '#d42a2a', W: '#ffffff' };
  rows2.forEach((r, y) => [...r].forEach((ch, x) => { if (pal2[ch]) { g.x.fillStyle = pal2[ch]; g.x.fillRect(x + 1, y + 1, 1, 1); } }));
  ITEM_IMG.guarana = g.c;
  const th = mk(18, 18);
  const rows3 = ['......##......', '.....#yy#.....', '.....#yy#.....', '.....#yy#.....', '..####yy####..', '.#yyyyyyyyyy#.', '.#yYYYYYYYyy#.', '.#yyyyyyyyyy#.', '.#yYYYYYYYyy#.', '.#yyyyyyyyyy#.', '.#yYYYYYYYyy#.', '..#yyyyyyyy#..', '...########...'];
  const pal3 = { '#': '#ff7a00', y: '#fff2a0', Y: '#ffd23a' };
  rows3.forEach((r, y) => [...r].forEach((ch, x) => { if (pal3[ch]) { th.x.fillStyle = pal3[ch]; th.x.fillRect(x + 2, y + 2, 1, 1); } }));
  outline(th.c, [255, 255, 255]);
  ITEM_IMG.thumb = th.c;
}
function drawWorld() {
  const cam = G.cam;
  let sx = 0, sy = 0;
  if (G.shake > 0) { sx = R(rnd(-G.shake, G.shake) / 2); sy = R(rnd(-G.shake, G.shake) / 2); G.shake *= 0.85; if (G.shake < 0.5) G.shake = 0; }
  ctx.save(); ctx.translate(sx, sy);
  drawBG(cam);
  for (const e of G.ents) drawShadow(e.x - cam, e.z, 22 * (e.def.scale || 1) * Math.max(0.5, 1 - e.h / 120));
  for (const it of G.items) {
    if (it.t > 750 && (it.t >> 2) % 2) continue;
    const img = ITEM_IMG[it.k], bob = R(Math.sin(it.t / 8) * 1.5);
    drawShadow(it.x - cam, it.z, 10);
    ctx.drawImage(img, R(it.x - cam - img.width / 2), R(it.z - img.height - 2 + bob));
  }
  const drawList = [...G.ents.map(e => ({ z: e.z, e })), ...G.projs.map(p => ({ z: p.z + 0.5, p }))].sort((a, b) => a.z - b.z);
  for (const d of drawList) {
    if (d.e) {
      const e = d.e;
      if (e.inv > 0 && e.inv < 900 && (G.t >> 2) % 2 && e.st !== 'special') continue;
      if (e.st === 'down' && e.hp <= 0 && e.t > 25 && (G.t >> 1) % 2) continue;
      drawFrame(frame(e.def, poseOf(e)), e.x - cam, e.z - e.h, e.face, e.flash > 0);
    } else {
      const p = d.p, img = ITEM_IMG.thumb;
      drawShadow(p.x - cam, p.z, 14);
      ctx.save(); ctx.translate(R(p.x - cam), R(p.z - p.h)); if (p.face < 0) ctx.scale(-1, 1);
      ctx.drawImage(img, -9, -9 + R(Math.sin(p.t / 3))); ctx.restore();
    }
  }
  drawFx(cam);
  ctx.restore();
}
function drawFx(cam) {
  for (const f of G.fx) {
    f.t++;
    switch (f.k) {
      case 'spark': {
        const r = f.big ? 10 : 7, s = f.t < 3 ? r : f.t < 6 ? r * 0.6 : 0;
        if (!s) { f.gone = true; break; }
        const x = R(f.x - cam), y = R(f.y);
        ctx.fillStyle = '#ffe14d';
        ctx.fillRect(x - s, y - 1, s * 2, 3); ctx.fillRect(x - 1, y - s, 3, s * 2);
        for (let i = 1; i < s * 0.7; i++) { ctx.fillRect(x + i, y + i, 2, 2); ctx.fillRect(x - i, y - i, 2, 2); ctx.fillRect(x + i, y - i, 2, 2); ctx.fillRect(x - i, y + i, 2, 2); }
        ctx.fillStyle = '#ffffff'; ctx.fillRect(x - s / 2, y, s, 1); ctx.fillRect(x, y - s / 2, 1, s); ctx.fillRect(x - 2, y - 2, 5, 5);
        break;
      }
      case 'txt': {
        if (f.t > 60) { f.gone = true; break; }
        text(f.str, f.x - cam, f.y - f.t * 0.4, f.col, 1, 'center');
        break;
      }
      case 'dust': {
        if (f.t > 18) { f.gone = true; break; }
        f.x += f.vx;
        ctx.fillStyle = f.t < 9 ? '#c8d4ff' : '#7f90d0';
        const s = f.t < 6 ? 3 : f.t < 12 ? 2 : 1;
        ctx.fillRect(R(f.x - cam), R(f.y - 2 - f.t * 0.4), s, s);
        break;
      }
      case 'ring': {
        if (f.t > 24) { f.gone = true; break; }
        const rx = f.t * 6, rz = f.t * 1.6;
        ctx.fillStyle = f.t % 4 < 2 ? (f.col || '#ffe14d') : '#ffffff';
        for (let a = 0; a < 64; a++) { const an = a / 64 * Math.PI * 2; ctx.fillRect(R(f.x - cam + Math.cos(an) * rx), R(f.z + Math.sin(an) * rz), 3, 2); }
        break;
      }
      case 'swirl': {
        if (f.t > 12) { f.gone = true; break; }
        ctx.fillStyle = f.t % 2 ? '#ffffff' : '#7fd8ff';
        for (let a = 0; a < 10; a++) { const an = a / 10 * Math.PI * 2 + f.t * 0.6; ctx.fillRect(R(f.x - cam + Math.cos(an) * (12 + f.t)), R(f.y + Math.sin(an) * 4 * (1 + f.t / 6)), 2, 2); }
        break;
      }
      case 'trail': {
        if (f.t > 10) { f.gone = true; break; }
        ctx.fillStyle = f.t < 4 ? '#fff2a0' : '#ff9a2a';
        const s = 6 - (f.t >> 1);
        if (s > 0) ctx.fillRect(R(f.x - cam - s / 2), R(f.y - s / 2), s, s);
        break;
      }
      case 'flashScr': {
        if (f.t > 6) { f.gone = true; break; }
        ctx.fillStyle = `rgba(255,255,255,${0.5 - f.t * 0.08})`; ctx.fillRect(-10, -10, W + 20, H + 20);
        break;
      }
    }
  }
  G.fx = G.fx.filter(f => !f.gone);
}
function bar(x, y, w, h, v, max, col, bg = '#3a0a1a') {
  ctx.fillStyle = '#000'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = bg; ctx.fillRect(x, y, w, h);
  const fw = R(w * clamp(v / max, 0, 1));
  ctx.fillStyle = col; ctx.fillRect(x, y, fw, h);
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x, y, fw, 1);
}
function drawHUD() {
  const p = G.hero;
  ctx.fillStyle = 'rgba(2,4,26,0.72)'; ctx.fillRect(0, 0, W, 30);
  ctx.fillStyle = '#2a4cff'; ctx.fillRect(0, 30, W, 1);
  const hi = IMG[p.def.head];
  ctx.fillStyle = '#1a2a80'; ctx.fillRect(3, 2, hi.width + 2, hi.height + 1);
  ctx.drawImage(hi, 4, 2);
  text(p.def.name, 32, 1, '#ffe14d');
  const hpc = p.hp / p.maxhp > 0.5 ? '#5dff6a' : p.hp / p.maxhp > 0.25 ? '#ffd23a' : '#ff4a4a';
  bar(32, 12, 96, 6, p.hp, p.maxhp, hpc);
  bar(32, 22, 64, 4, p.energy, 100, p.energy >= 50 && (G.t >> 3) % 2 ? '#ffffff' : '#3ff0ff', '#0a1a3a');
  ctx.fillStyle = '#000'; ctx.fillRect(63, 21, 2, 6);
  if (p.energy >= 50) text('ESPECIAL OK', 100, 20, '#3ff0ff');
  text('X' + G.lives, 134, 11, '#ffffff');
  text('PONTOS', W - 4, 1, '#7fd8ff', 1, 'right');
  text(String(G.score).padStart(7, '0'), W - 4, 10, '#ffffff', 1, 'right');
  const e = G.lastEnemy;
  if (e && G.lastEnemyT > 0 && !e.dead) {
    text(e.def.name, W - 4, 19, '#ff8ab0', 1, 'right');
    // barra do inimigo abaixo do nome? usa linha da direita
  }
  if (e && G.lastEnemyT > 0 && !e.dead) bar(W - 120, 28 - 1, 116, 2, e.hp, e.maxhp, '#ff4a8a');
  if (G.boss && !G.boss.dead && G.boss.hp > 0) {
    text(G.boss.def.name, W / 2, H - 16, '#ff2fd6', 1, 'center');
    bar(W / 2 - 80, H - 6, 160, 4, G.boss.hp, G.boss.maxhp, '#ff2fd6');
  }
  if (!G.waveActive && G.wave < WAVES.length - 1 && G.scene === 'play' && (G.goT >> 4) % 2 === 0) {
    text('SIGA >>', W - 10, 96, '#ffe14d', 2, 'right');
  }
}
function drawBanner() {
  if (G.msgT > 0 && G.msg) {
    G.msgT--;
    const s = G.msg.length > 14 ? 2 : 3;
    ctx.fillStyle = 'rgba(0,0,20,0.55)'; ctx.fillRect(0, 62, W, 11 * s + 10);
    text(G.msg, W / 2, 67, '#ffe14d', s, 'center', '#a03000');
  }
}

/* ---------- cenas ---------- */
let TITLE, SEL_HI = [], SEL_DIM = [];
function prepMenus() {
  TITLE = bigTitle('OS PARÇAS', 4, ['#fff6a0', '#ffd23a', '#ff8a1a', '#ff3a6a']);
  HEROES.forEach((h, i) => {
    const im = IMG[h.full];
    const p = mk(im.width + 4, im.height + 4); p.x.drawImage(im, 2, 2); outline(p.c, [255, 225, 77]);
    const p2 = mk(p.c.width + 2, p.c.height + 2); p2.x.drawImage(p.c, 1, 1); outline(p2.c, [255, 140, 30]);
    SEL_HI[i] = p2.c;
    const d = mk(im.width, im.height); d.x.drawImage(im, 0, 0); d.x.globalCompositeOperation = 'source-atop'; d.x.fillStyle = 'rgba(2,6,40,0.55)'; d.x.fillRect(0, 0, im.width, im.height);
    SEL_DIM[i] = d.c;
  });
}
function drawTitle() {
  drawBG(G.t * 0.6);
  const xs = [100, 192, 284];
  HEROES.forEach((h, i) => { const im = IMG[h.full]; drawShadow(xs[i], 206, 40); ctx.drawImage(im, R(xs[i] - im.width / 2), 206 - im.height + R(Math.sin(G.t / 20 + i) * 0)); });
  const ty = 12 + R(Math.sin(G.t / 30) * 2);
  ctx.fillStyle = 'rgba(2,4,30,0.75)'; ctx.fillRect(0, 60, W, 22);
  ctx.fillStyle = '#3ff0ff'; ctx.fillRect(0, 60, W, 1); ctx.fillRect(0, 81, W, 1);
  ctx.drawImage(TITLE, R(W / 2 - TITLE.width / 2), ty);
  text('EDIÇÃO 16-BIT', W / 2, 61, '#3ff0ff', 2, 'center', '#00105a');
  if ((G.t >> 5) % 2 === 0) { ctx.fillStyle = 'rgba(2,4,30,0.7)'; ctx.fillRect(W / 2 - 110, 184, 220, 22); text(IS_TOUCH ? 'TOQUE PARA JOGAR' : 'APERTE ENTER', W / 2, 186, '#ffffff', 2, 'center', '#000'); }
  if (G.hiscore) text('RECORDE ' + G.hiscore, W / 2, 207, '#ffe14d', 1, 'center');
  if (!IS_TOUCH) text('SETAS MOVER  Z SOCO  X PULO  C ESPECIAL  M SOM', W / 2, 1, '#7fa0ff', 1, 'center');
}
function updTitle() {
  if (input.p('start') || input.p('punch') || tap) { G.scene = 'select'; sfx('confirm'); playMusic('title'); }
}
function drawSelect() {
  drawBG(G.t * 0.3);
  ctx.fillStyle = 'rgba(0,0,20,0.35)'; ctx.fillRect(0, 0, W, H);
  text('ESCOLHA SEU LUTADOR', W / 2, 4, '#ffe14d', 2, 'center', '#a03000');
  const xs = [72, 192, 312];
  HEROES.forEach((h, i) => {
    const sel = i === G.sel, im = sel ? SEL_HI[i] : SEL_DIM[i];
    drawShadow(xs[i], 148, 40);
    const bob = sel ? R(Math.sin(G.t / 8) * 1) : 0;
    ctx.drawImage(im, R(xs[i] - im.width / 2), 149 - im.height + (sel ? 3 : 0) + bob);
    if (sel) text('V', xs[i], 149 - im.height - 9 + R(Math.sin(G.t / 6) * 2), '#ffe14d', 1, 'center');
  });
  const h = HEROES[G.sel];
  ctx.fillStyle = 'rgba(2,4,26,0.85)'; ctx.fillRect(0, 152, W, 64);
  ctx.fillStyle = '#2a4cff'; ctx.fillRect(0, 152, W, 1);
  text(h.name, W / 2, 155, '#ffffff', 2, 'center', '#1a2a80');
  text('ESPECIAL: ' + h.special, W / 2, 176, '#3ff0ff', 1, 'center');
  const labels = ['FORÇA', 'VELOC.', 'VIDA'];
  labels.forEach((l, i) => {
    const x = 22 + i * 124;
    text(l, x, 188, '#ffe14d');
    for (let k = 0; k < 5; k++) { ctx.fillStyle = '#000'; ctx.fillRect(x + 44 + k * 10, 189, 8, 7); ctx.fillStyle = k < h.stats[i] ? '#ff5a3a' : '#2a2a50'; ctx.fillRect(x + 45 + k * 10, 190, 6, 5); }
  });
  text('"' + h.quote + '"', W / 2, 202, '#a8b8ff', 1, 'center');
}
function updSelect() {
  if (input.p('left')) { G.sel = (G.sel + 2) % 3; sfx('select'); }
  if (input.p('right')) { G.sel = (G.sel + 1) % 3; sfx('select'); }
  if (tap) {
    const i = tap.x < 132 ? 0 : tap.x < 252 ? 1 : 2;
    if (tap.y < 152 && i !== G.sel) { G.sel = i; sfx('select'); }
    else confirmSel();
  }
  if (input.p('start') || input.p('punch')) confirmSel();
}
function confirmSel() { sfx('confirm'); G.scene = 'ready'; G.sceneT = 0; }
function drawReady() {
  drawSelect();
  const h = HEROES[G.sel];
  if ((G.sceneT >> 2) % 2) { const im = SEL_HI[G.sel]; ctx.drawImage(silhouette(im, '#ffffff'), R([72, 192, 312][G.sel] - im.width / 2), 152 - im.height); }
  if (G.sceneT > 50) startGame();
}
function drawVictory() {
  drawBG(G.t * 0.4);
  const xs = [96, 192, 288];
  const order = [0, 1, 2];
  order.forEach(i => { const im = i === G.sel ? SEL_HI[i] : IMG[HEROES[i].full]; drawShadow(xs[i], 206, 40); ctx.drawImage(im, R(xs[i] - im.width / 2), 206 - im.height + (i === G.sel ? 2 : 0)); });
  ctx.fillStyle = 'rgba(0,0,20,0.6)'; ctx.fillRect(0, 4, W, 70);
  text('VITÓRIA!', W / 2, 8, '#ffe14d', 3, 'center', '#a03000');
  text('OS PARÇAS SALVARAM A AVENIDA NEON!', W / 2, 40, '#ffffff', 1, 'center');
  text('PONTOS ' + G.score + '   RECORDE ' + G.hiscore, W / 2, 52, '#3ff0ff', 1, 'center');
  if ((G.t >> 5) % 2 === 0) text(IS_TOUCH ? 'TOQUE PARA JOGAR DE NOVO' : 'ENTER PARA JOGAR DE NOVO', W / 2, 63, '#ffffff', 1, 'center');
}
function drawGameOver() {
  drawWorld(); drawHUD();
  ctx.fillStyle = 'rgba(0,0,20,0.7)'; ctx.fillRect(0, 0, W, H);
  text('FIM DE JOGO', W / 2, 60, '#ff4a6a', 3, 'center', '#300010');
  text('CONTINUAR? ' + Math.ceil(G.cont / 60), W / 2, 100, '#ffffff', 2, 'center');
  text(IS_TOUCH ? 'TOQUE PARA CONTINUAR' : 'ENTER PARA CONTINUAR', W / 2, 130, '#ffe14d', 1, 'center');
  text('PONTOS ' + G.score, W / 2, 150, '#3ff0ff', 1, 'center');
}

/* ---------- loop principal ---------- */
function update() {
  G.t++; G.sceneT++;
  switch (G.scene) {
    case 'title': updTitle(); break;
    case 'select': updSelect(); break;
    case 'play': updPlay(); break;
    case 'pause': if (input.p('start') || input.p('pause') || tap) G.scene = 'play'; break;
    case 'clear':
      for (const e of G.ents) if (!e.hero) { updCommon(e); e.z = clamp(e.z, ZMIN, ZMAX); }
      G.ents = G.ents.filter(e => !e.dead);
      if (G.sceneT > 170) { G.scene = 'victory'; G.sceneT = 0; playMusic('win'); }
      break;
    case 'victory': if (G.sceneT > 60 && (input.p('start') || input.p('punch') || tap)) { G.scene = 'select'; playMusic('title'); } break;
    case 'gameover':
      G.cont--;
      if (input.p('start') || input.p('punch') || tap) {
        G.lives = 3; G.score = R(G.score / 2); const p = G.hero; p.hp = p.maxhp; p.st = 'rise'; p.t = 0; p.inv = 150; p.energy = 100;
        G.scene = 'play'; playMusic(G.boss && !G.boss.dead ? 'boss' : 'stage');
      } else if (G.cont <= 0) { G.scene = 'title'; stopMusic(); }
      break;
  }
  tap = null;
  input.end();
}
function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  switch (G.scene) {
    case 'title': drawTitle(); break;
    case 'select': drawSelect(); break;
    case 'ready': drawReady(); break;
    case 'play': case 'clear': drawWorld(); drawHUD(); drawBanner(); break;
    case 'pause': drawWorld(); drawHUD(); ctx.fillStyle = 'rgba(0,0,20,0.6)'; ctx.fillRect(0, 0, W, H); text('PAUSA', W / 2, 90, '#ffffff', 3, 'center'); break;
    case 'victory': drawVictory(); break;
    case 'gameover': drawGameOver(); break;
  }
}
let last = 0, acc = 0;
function loop(ts) {
  requestAnimationFrame(loop);
  if (!last) last = ts;
  acc += Math.min(100, ts - last); last = ts;
  const step = 1000 / 60;
  while (acc >= step) {
    if (G.scene === 'ready') { G.t++; G.sceneT++; tap = null; input.end(); }
    else update();
    acc -= step;
  }
  render();
}
function load(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
Promise.all(['full1', 'full2', 'full3', 'head1', 'head2', 'head3'].map(n => load('assets/' + n + '.png').then(i => { IMG[n] = i; })))
  .then(() => {
    buildBG(); buildItems(); prepMenus();
    // pré-renderiza os quadros
    for (const d of [...HEROES, ...Object.values(BOTS)]) for (const p of Object.keys(POSES)) frame(d, p);
    document.getElementById('load').remove();
    G.scene = 'title';
    playMusic('title');
    const mb = document.getElementById('bMute'); if (mb) mb.textContent = muted ? 'SOM OFF' : 'SOM ON';
    requestAnimationFrame(loop);
  })
  .catch(err => { document.getElementById('load').textContent = 'ERRO AO CARREGAR: ' + err; });
// expõe para testes automatizados
window.__G = G; window.__DBG = { HEROES, BOTS, POSES, frame, audio: () => actx && { state: actx.state, music: Music.name, muted } };
})();
