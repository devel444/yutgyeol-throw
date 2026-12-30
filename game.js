{
// 윷결 v0.8.37 친구용 전투 페이지 화면과 연출. 규칙은 rules.js가 맡는다.
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const cv = $('cv'), g = cv.getContext('2d');
const IMG = {}, WHITE_IMG = {}, SND = {};

// 저장소 (이 페이지만의 새 이름, 저장이 막힌 환경에서도 오류 없이 동작)
const STORE = 'yutgyeol-throw-v1';
const loadStore = (k, def) => { try { const v = localStorage.getItem(STORE + '-' + k); return v ? JSON.parse(v) : def; } catch { return def; } };
const saveStore = (k, v) => { try { localStorage.setItem(STORE + '-' + k, JSON.stringify(v)); } catch {} };

let found = loadStore('found', {});
let coachDone = !!loadStore('coach', false);
let pickedHero = loadStore('hero', 'hong');
if (!R.HEROES[pickedHero]) pickedHero = 'hong';
const HIDE = Object.keys(R.COMBOS).filter(k => R.COMBOS[k].hide);
const foundN = () => HIDE.filter(k => found[k]).length;

// 첫 화면에 필요한 가벼운 그림과 전투용 그림 분리 (첫 화면 < 5MB)
const homeImgs = ['flat', 'round', 'face_hong', 'face_bari', 'face_utu', 'face_jeon'];
const battleBaseImgs = () => {
  const list = ['flat', 'round', 'hero_' + run.hero, ...Object.values(R.MARKS).map(m => m.img), 'flow_do_run', 'flow_gae_run'];
  for (const s of R.SPIRITS) list.push(s.id, s.id + '_evo', s.id + '_run', s.id + '_atk', s.id + '_evo_run', s.id + '_evo_atk');
  return list;
};
const flowAtkImgs = [
  'flow_do_tackle', 'flow_do_upper', 'flow_do_smash', 'flow_do_leap', 'flow_do_tumble',
  'flow_gae_thrust', 'flow_gae_swing', 'flow_gae_slide', 'flow_gae_mix', 'flow_gae_drill',
];
const foeImgs = q => [q.bg, q.id, q.id + '_atk', q.id + '_fall'];
const pendingLoad = {};
function load(k) {
  if (IMG[k]) return Promise.resolve(IMG[k]);
  if (pendingLoad[k]) return pendingLoad[k];
  return pendingLoad[k] = new Promise(ok => {
    const im = new Image();
    im.onload = () => { IMG[k] = im; ok(im); };
    im.onerror = () => ok(null);
    im.src = `img/${k}.webp`;
  });
}

// 백도(흰 돼지) 오프스크린 탈색 캐시 (사파리 ctx.filter 미지원 대비)
function whiten(k) {
  const im = IMG[k]; if (!im) return null;
  if (WHITE_IMG[k]) return WHITE_IMG[k];
  try {
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    const ctx = c.getContext('2d'); ctx.drawImage(im, 0, 0);
    const id = ctx.getImageData(0, 0, c.width, c.height), d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 8) continue;
      const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      d[i]     = Math.min(255, Math.round(lum * 1.28 + 38 + (d[i] - lum) * 0.18));
      d[i + 1] = Math.min(255, Math.round(lum * 1.26 + 36 + (d[i + 1] - lum) * 0.18));
      d[i + 2] = Math.min(255, Math.round(lum * 1.24 + 34 + (d[i + 2] - lum) * 0.18));
    }
    ctx.putImageData(id, 0, 0);
    return WHITE_IMG[k] = c;
  } catch { return im; }
}

// ---------------- 소리 (첫 터치 뒤에 재생, 게임에 이미 든 파일만 사용, 북소리 제외)
const SOUND_FILES = {
  wood_throw_01: 'snd/wood_throw_01.mp3',
  wood_throw_02: 'snd/wood_throw_02.mp3',
  wood_land:     'snd/wood_land.mp3',
  combo:         'snd/combo.mp3',
  fuse:          'snd/fuse.mp3',
  release_normal:'snd/release_normal.mp3',
  release_perfect:'snd/release_perfect.mp3',
  card_select:   'snd/card_select.mp3',
  reward:        'snd/reward.mp3',
  loss:          'snd/loss.mp3',
  nak:           'snd/nak.wav',
  zeal_full:     'snd/zeal_full.wav',
  zeal_go:       'snd/zeal_go.wav',
  boss_rise:     'snd/boss_rise.wav',
  relic_get:     'snd/relic_get.wav',
  secret:        'snd/secret.wav',
  flip:          'snd/flip.wav',
  line_up:       'snd/line_up.wav',
  hit_do:        'snd/hit_do_0.wav',
  hit_gae:       'snd/hit_gae_0.wav',
  hit_geol:      'snd/hit_geol_0.wav',
  hit_yut:       'snd/hit_yut_0.wav',
  hit_mo:        'snd/hit_mo_0.wav',
  hit_nak:       'snd/hit_nak_0.wav',
  hit_block:     'snd/hit_block_0.wav',
};
let ac = null, muted = false;
function wake() {
  if (ac) { ac.resume().catch(() => {}); return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  for (const [k, src] of Object.entries(SOUND_FILES)) {
    fetch(src).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => SND[k] = b).catch(() => {});
  }
}
function play(n, rate = 1, vol = 0.65) {
  if (muted || !ac || !SND[n]) return;
  try {
    const s = ac.createBufferSource(), v = ac.createGain();
    s.buffer = SND[n]; s.playbackRate.value = rate; v.gain.value = vol;
    s.connect(v).connect(ac.destination); s.start();
  } catch {}
}

// ---------------- 상태
let run = null, f = null, busy = false, W = 0, H = 0, now = 0;
let power = 0, holding = false, held = 0;
let skillMode = false, skillTarget = 0;
let coachStep = 0;   // 0 던지기, 1 줄 세우기, 2 족보, 3 돌격
let flowPrefetchStarted = false;
const lastMoveBySpirit = {};

// 정령별 동작 목록 (도: flow 5종, 개: flow 5종 — 옛 flip 대신 mix)
const FLOW_MOVES = {
  do:  ['tackle', 'upper', 'smash', 'leap', 'tumble'],
  gae: ['thrust', 'swing', 'slide', 'mix', 'drill'],
};
const MOVE_STEPS = [0.05, 0.15, 0.35, 0.8];
function pickMove(spId, dmg, maxHp, used) {
  const rank = MOVE_STEPS.filter(k => dmg >= maxHp * k).length;
  const before = lastMoveBySpirit[spId] ?? -1;
  let idx = rank;
  if (!used.length) {
    if (rank === before) idx = rank < 4 ? rank + 1 : rank - 1;
  } else {
    let foundIdx = -1;
    for (let n = Math.max(rank, used[used.length - 1] + 1); n < 5; n++) { if (!used.includes(n)) { foundIdx = n; break; } }
    if (foundIdx < 0) for (let n = 4; n >= 0; n--) { if (!used.includes(n)) { foundIdx = n; break; } }
    if (foundIdx >= 0) idx = foundIdx;
  }
  used.push(idx);
  lastMoveBySpirit[spId] = idx;
  return FLOW_MOVES[spId][idx];
}

// ---------------- 전장 무대
const world = {
  foe: { mode: 'foe', t0: 0, x: 0, bend: 0, knock: 0, hitT: 0, flash: 0 },
  runners: [], sticks: [], fx: null, words: [],
  shake: 0, flash: 0, mat: 0, heroX: 0, freeze: false,
};
const ease = t => 1 - (1 - t) ** 3;
const beatSnap = u => u < 0.7 ? (u / 0.7) * 0.5 : 0.5 + 0.5 * Math.pow((u - 0.7) / 0.3, 1.3);
const later = fn => document.hidden ? setTimeout(fn, 30) : requestAnimationFrame(fn);
const tween = (ms, fn) => new Promise(ok => {
  const t0 = performance.now(), d = calm || autoRun ? ms * 0.55 : ms;   // 자동 던지기는 빠르게
  const step = () => {
    const t = Math.min(1, (performance.now() - t0) / d);
    fn(t);
    t < 1 ? later(step) : ok();
  };
  step();
});
const rest = ms => tween(ms, () => {});

function size() {
  const r = cv.getBoundingClientRect(), d = Math.min(2.5, devicePixelRatio || 1);
  W = r.width; H = r.height;
  cv.width = Math.max(1, Math.round(W * d));
  cv.height = Math.max(1, Math.round(H * d));
  g.setTransform(d, 0, 0, d, 0, 0);
}
new ResizeObserver(size).observe(cv);

const ground = () => H * 0.87;
const cell = () => Math.min(H * 0.62, W * 0.48);
const side = () => Math.max(0, (W - H * 1.72) / 2);
const foeX = () => W - side() - cell() * 0.48;

// 6칸 도트 스프라이트 그리기 (세로 눌림/튕김·흰 돼지 지원, 도트 선명 유지)
function sprite(name, k, x, y, h, a = 1, tall = 1, wide = 1, bend = 0, isWhite = false) {
  const im = isWhite ? whiten(name) : IMG[name]; if (!im) return;
  const cw = im.width / 6, w = h * cw / im.height;
  g.save();
  g.imageSmoothingEnabled = false;
  g.globalAlpha = a;
  if (bend) {
    g.translate(x, y);
    g.rotate(bend * 0.12);
    g.drawImage(im, cw * k, 0, cw, im.height, -w * wide / 2, -h * 0.945 * tall, w * wide, h * tall);
  } else {
    g.drawImage(im, cw * k, 0, cw, im.height, Math.round(x - w * wide / 2), Math.round(y - h * 0.945 * tall), Math.round(w * wide), Math.round(h * tall));
  }
  g.restore();
}

// 도·개 부드러운 정령 그리기 (flow.js 프레임 표 기준, 448 좌표계 1:1 크기 맞춤)
function drawFlow(spId, actName, frameIdx, x, y, h, a = 1, isWhite = false) {
  const act = FLOW[spId]?.[actName]; if (!act) return false;
  const im = isWhite ? whiten(act.img) : IMG[act.img]; if (!im) return false;
  const idx = Math.max(0, Math.min(act.frames.length - 1, frameIdx));
  const [sx, sy, sw, sh, ox, oy] = act.frames[idx];
  const sc = (h / 448) * (act.scale || 1);
  g.save();
  g.imageSmoothingEnabled = false;
  g.globalAlpha = a;
  g.drawImage(im, sx, sy, sw, sh, Math.round(x + ox * sc), Math.round(y + oy * sc), Math.round(sw * sc), Math.round(sh * sc));
  g.restore();
  return true;
}

function shadow(x, y, r) {
  g.fillStyle = '#2a143055';
  g.beginPath(); g.ellipse(x, y, r, r * 0.2, 0, 0, Math.PI * 2); g.fill();
}
function word(text, x, y, s, color, ms = 900) {
  s = Math.min(s, W * 0.9 / Math.max(3, text.length + 0.5));
  const half = Math.min(W * 0.44, s * text.length * 0.34);
  const cx = Math.max(half + 10, Math.min(W - half - 10, x));
  const cy = Math.max(s * 0.6 + 6, Math.min(H - s * 0.6 - 6, y));
  world.words.push({ text, x: cx, y: cy, s, color, t0: performance.now(), ms });
}
// 한 타격에 효과는 하나만! (깔끔한 방사형 타격 섬광 1종)
function setHitFx(x, y, color, big = 0.5) {
  world.fx = { x, y, color, big, t0: performance.now(), ms: 260 };
}

function drawHitFx(t) {
  const fx = world.fx; if (!fx) return;
  const p = (t - fx.t0) / fx.ms;
  if (p >= 1) { world.fx = null; return; }
  const r = cell() * (0.28 + fx.big * 0.36) * (0.45 + ease(p) * 0.85);
  const a = 1 - p;
  g.save();
  g.translate(fx.x, fx.y);
  // 바깥 빛 고리 1개
  g.strokeStyle = fx.color;
  g.globalAlpha = a * 0.85;
  g.lineWidth = Math.max(2, (1 - p) * (4 + fx.big * 5));
  g.beginPath(); g.arc(0, 0, r * 0.72, 0, Math.PI * 2); g.stroke();
  // 깔끔한 방사형 빛살 8개
  const rays = 6 + Math.round(fx.big * 4);
  for (let i = 0; i < rays; i++) {
    const ang = (i / rays) * Math.PI * 2 + 0.3;
    const len = r * (i % 2 === 0 ? 1.05 : 0.7);
    g.strokeStyle = i % 2 === 0 ? '#fffbe6' : fx.color;
    g.globalAlpha = a;
    g.lineWidth = Math.max(2, (1 - p) * (3 + fx.big * 3));
    g.beginPath();
    g.moveTo(Math.cos(ang) * r * 0.18, Math.sin(ang) * r * 0.18);
    g.lineTo(Math.cos(ang) * len, Math.sin(ang) * len);
    g.stroke();
  }
  g.restore();
}

function draw(t) {
  const dt = Math.min(0.05, (t - now) / 1000 || 0); now = t;
  if (!run || !W) return;
  const bg = IMG[run.foe.bg]; if (!bg) return;

  g.save();
  if (world.shake > 0) {
    world.shake = Math.max(0, world.shake - dt * 3.0);
    if (!calm) {
      const k = world.shake ** 2 * H * 0.04;
      g.translate(Math.sin(t * 0.09) * k, Math.cos(t * 0.11) * k);
    }
  }
  // 배경
  const s = Math.max(W / bg.width, H / bg.height) * 1.04;
  g.drawImage(bg, (W - bg.width * s) / 2, H - bg.height * s + H * 0.02, bg.width * s, bg.height * s);

  const y = ground(), c = cell();
  const breath = Math.round((0.5 - 0.5 * Math.cos(t / 420)) * 5);

  // 영웅
  shadow(side() + c * 0.34, y, c * 0.2);
  sprite('hero_' + run.hero, breath, side() + c * 0.34 + world.heroX, y, c * 0.86);

  // 적 (보스 2페이즈 붉은 달아오름 + 맞았을 때 눌렸다 튕김)
  const e = world.foe, ft = t - e.t0;
  if (!world.freeze) {
    e.bend *= Math.pow(0.0008, dt);
    e.knock *= Math.pow(0.015, dt);
    e.flash = Math.max(0, e.flash - dt * 6);
  }
  const shiver = world.freeze && !calm ? (Math.floor(t / 28) % 2 === 0 ? 5 : -5) : 0;
  const foeScale = f?.risen ? 1.07 : 1.0;
  const foeTall = e.bend > 0.02 && !calm ? 1 - 0.10 * e.bend * Math.cos((t - e.hitT) * 0.032) : 1;
  const foeWide = e.bend > 0.02 && !calm ? 1 + 0.08 * e.bend * Math.cos((t - e.hitT) * 0.032) : 1;
  const fk = e.mode === 'foe'
    ? Math.round((0.5 - 0.5 * Math.cos(t / 520)) * 5)
    : e.mode === 'foe_atk' ? Math.min(5, Math.floor(ft / 95))
    : e.hurt ? (ft < 100 ? 1 : 0)
    : Math.min(5, Math.floor(ft / 130));
  const ex = foeX() + e.x + e.knock + shiver;
  shadow(ex, y, c * 0.3 * foeScale);
  if (f?.risen && e.mode !== 'foe_fall') {
    const q = g.createRadialGradient(ex, y - c * 0.45, 0, ex, y - c * 0.45, c * 0.72);
    q.addColorStop(0, 'rgba(255,70,40,0.42)');
    q.addColorStop(1, 'rgba(255,70,40,0)');
    g.fillStyle = q;
    g.fillRect(ex - c * 0.8, y - c * 1.2, c * 1.6, c * 1.3);
  }
  sprite(e.mode.replace('foe', run.foe.id), fk, ex, y, c * foeScale, 1, foeTall, foeWide, e.bend);

  // 멍석과 윷가락
  if (world.mat > 0) mat(world.mat);
  for (const k of world.sticks) stick(k);

  // 정령 (도·개는 부드러운 flow, 걸·윷·모·진화는 6칸 스프라이트 — 몸 겹치는 잔상 없음)
  for (const r of world.runners) {
    const rh = c * (r.big || 0.82);
    shadow(r.x, y, c * (r.big > 0.95 ? 0.22 : 0.16));
    if (r.glow) {
      const q = g.createRadialGradient(r.x, y - rh * 0.4, 0, r.x, y - rh * 0.4, rh * 0.62);
      q.addColorStop(0, r.glow + '88');
      q.addColorStop(1, r.glow + '00');
      g.fillStyle = q;
      g.fillRect(r.x - rh, y - rh * 1.1, rh * 2, rh * 1.3);
    }
    const rx = r.x + (world.freeze && r.hitting && !calm ? -shiver * 0.6 : 0);
    if (r.flow && drawFlow(r.flow.sp, r.flow.act, r.flow.idx, rx, y - (r.up || 0), rh, r.a ?? 1, !!r.wild)) {
      // flow 렌더링 완료
    } else {
      const k = r.k ?? Math.floor(t / 62) % 6;
      sprite(r.name, k, rx, y - (r.up || 0), rh, r.a ?? 1, r.tall || 1, r.wide || 1, 0, !!r.wild);
    }
  }

  // 한 타격에 효과는 하나만
  drawHitFx(t);

  if (world.flash > 0) {
    g.fillStyle = `rgba(255,248,225,${Math.min(calm ? 0.15 : 0.45, world.flash)})`;
    g.fillRect(-20, -20, W + 40, H + 40);
    if (!world.freeze) world.flash -= dt * 4.5;
  }

  // 글씨
  world.words = world.words.filter(w => {
    const p = (t - w.t0) / w.ms; if (p >= 1) return false;
    const z = p < 0.15 ? 1.45 - p / 0.15 * 0.45 : 1;
    g.save();
    g.globalAlpha = p > 0.75 ? (1 - p) * 4 : 1;
    g.translate(w.x, w.y - p * H * 0.05);
    g.scale(z, z);
    g.font = `800 ${Math.round(w.s)}px 'Batang','Malgun Gothic',serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = Math.max(3, w.s * 0.16); g.strokeStyle = '#1b0d0d';
    g.strokeText(w.text, 0, 0);
    g.fillStyle = w.color; g.fillText(w.text, 0, 0);
    g.restore();
    return true;
  });
  g.restore();
}

function mat(a) {
  const x = W * 0.5, y = H * 0.8, w = Math.min(W * 0.27, H * 0.62), h = H * 0.13;
  g.save(); g.globalAlpha = a;
  g.beginPath(); g.moveTo(x - w * 0.82, y - h); g.lineTo(x + w * 0.82, y - h); g.lineTo(x + w, y + h); g.lineTo(x - w, y + h); g.closePath();
  g.fillStyle = '#c99f57'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#7a4f22'; g.stroke(); g.clip();
  g.strokeStyle = '#8a5f2c66'; g.lineWidth = 2;
  for (let i = -9; i < 10; i++) { g.beginPath(); g.moveTo(x + i * w * 0.1, y - h); g.lineTo(x + i * w * 0.122, y + h); g.stroke(); }
  for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(x - w, y - h + i * h / 3); g.lineTo(x + w, y - h + i * h / 3); g.stroke(); }
  g.restore();
}
function stick(k) {
  const len = Math.min(W * 0.26, H * 0.34) * (k.z || 1);
  const im = IMG[Math.cos(k.roll) > 0 ? 'flat' : 'round']; if (!im) return;
  const th = len * 0.25 * Math.max(0.3, Math.abs(Math.cos(k.roll)));
  g.save(); g.globalAlpha = k.a ?? 1; g.translate(k.x, k.y); g.rotate(k.rot);
  g.drawImage(im, -len / 2, -th / 2, len, th);
  if (k.backdo && Math.cos(k.roll) > 0) {
    g.fillStyle = '#c33c2e'; g.beginPath(); g.arc(0, 0, th * 0.26, 0, Math.PI * 2); g.fill();
  }
  g.restore();
}

// ---------------- 연출: 윷 던지기
async function throwShow(got, wild, zoneIdx) {
  const out = got === R.CHICK;
  const flats = out ? 2 : R.SPIRITS[got].flats;
  const face = wild ? [true, false, false, false] : [0, 1, 2, 3].map(i => i < flats).sort(() => Math.random() - 0.5);
  const cx = W * 0.5, cy = H * 0.8, gap = H * 0.06, pwr = Math.min(0.92, 0.42 + zoneIdx * 0.14);
  play(Math.random() < 0.5 ? 'wood_throw_01' : 'wood_throw_02', 0.95 + zoneIdx * 0.05);
  world.sticks = face.map((up, i) => ({ up, i, backdo: wild && i === 0, lost: out && i === 3, x: 0, y: 0, rot: 0, roll: 0, turns: 3 + Math.floor(Math.random() * 3), tilt: (Math.random() - 0.5) * 0.28 }));
  await tween(480 + zoneIdx * 55, t => {
    world.mat = Math.min(1, t * 5);
    for (const k of world.sticks) {
      const tx = k.lost ? cx + W * 0.42 : cx + k.tilt * H * 0.12;
      const ty = cy + (k.i - 1.5) * gap;
      k.x = W * 0.2 + (tx - W * 0.2) * t;
      k.y = H * 0.7 + (ty - H * 0.7) * t - Math.sin(Math.PI * t) * H * pwr;
      k.z = 1 + Math.sin(Math.PI * t) * 0.32;
      k.rot = k.tilt + (1 - t) * (6 + k.i);
      k.roll = (k.up ? 0 : Math.PI) + (1 - t) * k.turns * Math.PI * 2;
    }
  });
  play('wood_land', out ? 0.82 : 1);
  world.shake = 0.25 + zoneIdx * 0.08;
  if (out) {
    word('낙! 병아리', cx, H * 0.40, H * 0.16, '#ff8d7a', 950);
    play('nak', 1, 0.7);   // 낙 전용 소리
    await tween(240, t => { const k = world.sticks[3]; k.x = cx + W * 0.42 + t * W * 0.24; k.rot += 0.2; });
  } else if (wild) {
    word('백도! 흰 돼지', cx, H * 0.40, H * 0.16, '#fff8e0', 950);
    play('combo', 1.15);
  } else {
    const s = R.SPIRITS[got];
    word(s.name === s.who ? s.name + '!' : `${s.name}! ${s.who}`, cx, H * 0.40, H * 0.16, '#fff3d0', 800);
    play('combo', 0.84 + s.power * 0.05);
  }
  await rest(360);
}
const clearMat = () => tween(160, t => { world.mat = 1 - t; for (const k of world.sticks) k.a = 1 - t; }).then(() => world.sticks = []);

// ---------------- 연출: 족보와 신명 선언
async function comboShow(r) {
  if (r.fever) {
    word('신명 총돌격!', W * 0.5, H * 0.36, H * 0.17, '#ffd57a', 900);
    world.flash = 0.45; world.shake = 0.45;
    play('zeal_go', 1, 0.75);
    $('say').textContent = '신명 총돌격!';
    await rest(480);
  }
  if (r.cut < 1) {
    word(`${r.trait} ×${r.cut}`, W * 0.5, H * 0.44, H * 0.13, '#ff9c8a', 600);
    play('hit_block', 1.0, 0.55);
    await rest(300);
  }
  let m = r.wind;
  if (r.wind > 1) {
    word(`바람 ×${r.wind}`, W * 0.5, H * 0.42, H * 0.15, R.MARKS.wind.ink, 580);
    play('combo', 0.85);
    $('say').textContent = `바람 ×${r.wind}`;
    await rest(300);
  }
  for (const c of r.combos) {
    const q = R.COMBOS[c.id], first = q.hide && !found[c.id];
    m *= c.x;
    if (first) {
      found[c.id] = 1; saveStore('found', found);
      world.flash = 0.45; world.shake = 0.45;
      play('secret', 1, 0.75);
      word('숨은 족보 발견!', W * 0.5, H * 0.24, H * 0.11, '#d9b8ff', 1100);
    }
    word(`${q.name} ×${num(c.x)}`, W * 0.5, H * 0.44, H * 0.16, first ? '#d9b8ff' : '#ffe08a', first ? 1100 : 580);
    play('combo', 0.85 + Math.min(m, 40) * 0.02);
    $('say').textContent = `${q.name} ×${num(c.x)}`;
    await rest(first ? 820 : 340);
  }
}

// ---------------- 연출: 돌격과 타격 (부드러운 도·개 + battlefield.gd 박자)
async function runFlowAttack(runner, spId, actName, hitX, c, onHit) {
  const act = FLOW[spId][actName];
  const runAct = FLOW[spId].run;
  await Promise.all([load(runAct.img), load(act.img)]);
  const rh = c * 0.82;
  const sc = (rh / 448) * (act.scale || 1);
  // 무기 끝(reach)이 적 앞면에 닿는 발 자리
  const stopX = foeX() - c * 0.22 - (act.reach || 170) * sc;
  const totalPush = act.push ? act.push.reduce((a, b) => a + b, 0) * sc : c * 0.24;
  const startActX = Math.max(side() + c * 0.15, stopX - totalPush);

  // 1. 달리기 (부드러운 24장 / 28장 순환)
  const x0 = runner.x;
  runner.flow = { sp: spId, act: 'run', idx: 0 };
  const runMs = Math.max(160, Math.min(280, Math.abs(startActX - x0) / Math.max(1, W) * 420));
  await tween(runMs, t => {
    runner.x = x0 + (startActX - x0) * (1 - Math.pow(1 - t, 1.25));
    runner.flow.idx = Math.floor(t * runAct.frames.length * 1.1) % runAct.frames.length;
  });

  // 2. 힘 모으기 (천천히) -> 3. 빠르게 휘두르기 (hit 직전까지)
  const hitIdx = act.hit;
  const windCount = Math.max(1, act.wind || Math.floor(hitIdx * 0.65));
  const preMs = act.air ? 430 : 320;
  runner.flow = { sp: spId, act: actName, idx: 0 };

  await tween(preMs, t => {
    const u = beatSnap(t);   // 앞 70% 천천히, 뒤 30% 빠르게
    let fIdx;
    if (t < 0.7) {
      fIdx = Math.min(windCount - 1, Math.floor((t / 0.7) * windCount));
    } else {
      const sw = (t - 0.7) / 0.3;
      fIdx = windCount + Math.min(hitIdx - windCount - 1, Math.floor(Math.pow(sw, 1.2) * Math.max(1, hitIdx - windCount)));
    }
    fIdx = Math.max(0, Math.min(hitIdx - 1, fIdx));
    runner.flow.idx = fIdx;
    if (act.push) {
      let acc = 0;
      for (let i = 0; i <= fIdx && i < act.push.length; i++) acc += act.push[i] * sc;
      runner.x = startActX + acc;
    } else {
      runner.x = startActX + (stopX - startActX) * u;
    }
  });

  // 4. 닿는 순간 (정확히 hit 프레임 + 짧은 히트스톱!)
  runner.x = stopX;
  runner.flow.idx = hitIdx;
  runner.hitting = true;
  const stopMs = onHit(stopX + (act.reach || 170) * sc * 0.8);
  world.freeze = true;
  await rest(stopMs);
  world.freeze = false;
  runner.hitting = false;

  // 5. 맞은 뒤 거두기 (hit+1 .. 끝) -> STAY(270ms) 후 부드럽게 사라짐
  const postFrames = act.frames.length - 1 - hitIdx;
  const postMs = Math.max(270, Math.min(440, postFrames * 20));
  const xHit = runner.x;
  await tween(postMs, t => {
    runner.flow.idx = hitIdx + 1 + Math.min(postFrames - 1, Math.floor(t * postFrames));
    runner.x = xHit + c * 0.05 * (1 - Math.exp(-t * 5));
    if (t > 0.72) runner.a = Math.max(0, 1 - (t - 0.72) / 0.28);
  });
}

async function runClassicAttack(runner, id, isEvo, hitX, c, onHit) {
  const x0 = runner.x;
  const nearX = hitX - c * 0.24;
  // 1. 달리기
  await tween(isEvo ? 190 : 220, t => {
    runner.x = x0 + (nearX - x0) * (1 - Math.pow(1 - t, 1.25));
  });
  // 2. 힘 모으기 (천천히 k=0,1) -> 3. 빠르게 휘두르기 (k=2)
  runner.name = id + '_atk';
  const preMs = isEvo ? 290 : 230;
  await tween(preMs, t => {
    const u = beatSnap(t);
    runner.k = t < 0.7 ? (t < 0.35 ? 0 : 1) : 2;
    runner.x = t < 0.7 ? nearX - c * 0.04 * (t / 0.7) : nearX - c * 0.04 + (hitX - (nearX - c * 0.04)) * ((t - 0.7) / 0.3);
    // 치기 직전 앞으로 늘어나기 (battlefield.gd _stretch)
    if (t > 0.78 && !calm) {
      const p = (t - 0.78) / 0.22;
      runner.wide = 1 + 0.13 * p; runner.tall = 1 - 0.06 * p;
    } else { runner.wide = 1; runner.tall = 1; }
  });
  // 4. 닿는 순간 (k=3 + 히트스톱!)
  runner.x = hitX; runner.k = 3; runner.wide = 0.92; runner.tall = 1.05; runner.hitting = true;
  const stopMs = onHit(hitX + c * 0.32);
  world.freeze = true;
  await rest(stopMs);
  world.freeze = false;
  runner.hitting = false;
  // 5. 거두기 (STAY = 270ms 유지 후 사라짐)
  const xHit = runner.x;
  await tween(270, t => {
    runner.wide = 1; runner.tall = 1;
    runner.k = t < 0.3 ? 3 : (t < 0.72 ? 4 : 5);
    runner.x = xHit + c * 0.05 * (1 - Math.exp(-t * 5));
    if (t > 0.65) runner.a = Math.max(0, 1 - (t - 0.65) / 0.35);
  });
}

async function attackShow(r, before) {
  const c = cell(), hitX = foeX() - c * 0.54, groups = [], e = r.evo;
  await comboShow(r);

  // 줄 선 차례대로. 진화한 무리는 하나로 합쳐 나간다
  r.line.forEach((h, i) => {
    if (e && i > e.from && i < e.from + e.n) return;
    const evo = !!e && i === e.from;
    const resolvedS = r.resolved[i];
    const own = f.B.mark[resolvedS]?.k;
    const wet = i && f.B.mark[r.resolved[i - 1]]?.k === 'water';
    const sliceEach = r.each.slice(i, i + (evo ? e.n : 1)).reduce((a, b) => a + b, 0);
    groups.push({
      s: resolvedS,
      wild: !evo && !!h.wild,
      evo,
      n: evo ? e.n : 1,
      marks: [...new Set([own, wet && 'water'].filter(Boolean))],
      dmg: sliceEach * (r.damage ? r.mult : 0),
    });
  });
  // 반올림 합계를 전체 피해와 정확히 일치시킴
  let acc = 0, cut = 0;
  for (const q of groups) { acc += q.dmg; q.dmg = Math.round(acc) - cut; cut += q.dmg; }
  if (groups.length) groups[groups.length - 1].dmg = Math.max(0, r.damage - groups.slice(0, -1).reduce((a, b) => a + b.dmg, 0));

  const usedMoves = { do: [], gae: [] };
  let shown = before;
  for (const [idx, q] of groups.entries()) {
    const s = R.SPIRITS[q.s];
    const isFlow = !q.evo && !q.wild && (s.id === 'do' || s.id === 'gae');
    const id = s.id + (q.evo ? '_evo' : '');
    const ink = q.marks.length ? R.MARKS[q.marks[0]].ink : s.ink;
    const runner = {
      name: id + '_run',
      x: side() - c * 0.08,
      big: q.evo ? 1.08 : 0.82,
      wild: q.wild,
      glow: r.fever ? '#ffd57a' : (q.marks.length ? ink : null),
      a: 1,
    };

    if (q.evo) {
      // 진화: 모여 빛기둥과 함께 진화 정령 등장
      const cnt = Math.min(3, q.n);
      const m = Array.from({ length: cnt }, (_, j) => ({ name: s.id + '_run', x: 0, big: 0.8, j }));
      world.runners = m;
      play('fuse');
      await tween(380, t => m.forEach(k => {
        k.x = W * 0.4 + (k.j - (cnt - 1) / 2) * c * 0.55 * (1 - t * t * t);
        k.a = t > 0.45 ? Math.max(0, 1 - (t - 0.45) / 0.35) : 1;
        k.glow = t > 0.3 ? s.ink : null;
      }));
      world.flash = 0.5;
      word(`${s.evoName}!`, W * 0.42, H * 0.30, H * 0.16, '#ffe08a', 780);
      play('release_perfect');
      runner.x = W * 0.4; runner.glow = s.ink;
      world.runners = [runner];
      await rest(220);
    } else {
      world.runners = [runner];
    }

    const onHit = fxX => {
      shown = Math.max(0, shown - q.dmg);
      hpBar(shown);
      const big = Math.min(1, q.dmg / Math.max(1, f.max * 0.5));
      world.foe.mode = 'foe_fall';
      world.foe.hurt = true;
      world.foe.t0 = performance.now();
      world.foe.hitT = performance.now();
      world.foe.bend = q.dmg > 0 ? 1 : 0.2;
      world.foe.knock = q.dmg > 0 ? c * (0.04 + big * 0.07) : 0;
      world.shake = q.dmg > 0 ? 0.38 + big * 0.45 : 0.12;
      if (q.evo || r.fever || q.dmg >= f.max * 0.3) world.flash = 0.4;
      setHitFx(fxX, ground() - c * 0.42, q.dmg > 0 ? ink : '#b9c2cc', big);
      word(q.dmg ? '-' + q.dmg : '막힘', foeX() - c * 0.1, H * 0.46, H * (0.12 + big * 0.06), !q.dmg ? '#b9c2cc' : (q.evo || r.fever) ? '#ffe08a' : '#fff', 820);
      if (q.dmg <= 0) play('hit_block', 1, 0.65);
      else play('hit_' + s.id, q.evo ? 0.85 : 1, q.evo ? 0.8 : 0.7);
      return q.dmg <= 0 ? 55 : Math.round(70 + big * 45 + (q.evo ? 25 : 0));
    };

    if (isFlow) {
      const actName = pickMove(s.id, q.dmg, f.max, usedMoves[s.id]);
      await runFlowAttack(runner, s.id, actName, hitX, c, onHit);
    } else if (q.wild && !q.evo && FLOW.do) {
      // 백도(흰 돼지)도 부드러운 도 동작으로 흰빛 달리기/공격!
      const actName = pickMove('do', q.dmg, f.max, usedMoves.do);
      await runFlowAttack(runner, 'do', actName, hitX, c, onHit);
    } else {
      await runClassicAttack(runner, id, q.evo, hitX, c, onHit);
    }

    world.runners = [];
    world.foe.x = 0;
    if (shown <= 0) break;
  }
  world.foe.mode = 'foe';
  world.foe.hurt = false;
}

async function bossRiseShow() {
  world.foe.mode = 'foe_fall'; world.foe.hurt = false; world.foe.t0 = performance.now();
  await rest(520);
  play('boss_rise', 1, 0.75);
  world.flash = 0.55; world.shake = 0.6;
  setHitFx(foeX(), ground() - cell() * 0.42, '#ff4c32', 0.9);
  word(`${run.foe.name} 다시 일어선다!`, W * 0.5, H * 0.36, H * 0.13, '#ffb09f', 1100);
  $('say').textContent = `${run.foe.name}이(가) 붉게 달아올라 다시 일어섰다! 공격 기회 가득!`;
  world.foe.mode = 'foe'; world.foe.t0 = performance.now();
  hpBar(f.hp); chances();
  await rest(720);
}

async function foeShow() {
  const c = cell();
  world.foe.mode = 'foe_atk'; world.foe.t0 = performance.now(); world.foe.x = 0;
  await tween(270, t => world.foe.x = -Math.max(0, foeX() - side() - c * 0.92) * t * t);
  world.shake = 0.6;
  setHitFx(side() + c * 0.4, ground() - c * 0.35, '#d9574a', 0.45);
  play('release_normal', 0.72, 0.6);
  word('기회 -1', side() + c * 0.5, H * 0.36, H * 0.13, '#ff9c8a', 850);
  await tween(110, t => world.heroX = -c * 0.08 * t);
  await tween(240, t => { world.heroX = -c * 0.08 * (1 - t); world.foe.x *= 1 - t; });
  world.foe.mode = 'foe'; world.foe.x = 0;
}

// ---------------- 화면 표시
const jong = w => (w.charCodeAt(w.length - 1) - 44032) % 28 > 0;
const came = (s, wild) => wild ? '백도! 흰 돼지가' : (s.name === s.who ? '' : s.name + '! ') + s.who + (jong(s.who) ? '이' : '가');
const pw = s => cent(powerOf(s, f.B, f.relics) + (f.B.mark[s]?.k === 'fire' ? R.MARKS.fire.v * f.B.mark[s].lv : 0));
const badge = s => { const m = f.B.mark[s]; return m ? `<img class="mk" src="img/${R.MARKS[m.k].img}.webp" alt="${R.MARKS[m.k].name}"><u class="lv">${m.lv}</u>` : ''; };
const label = (s, wild) => wild ? '백도' : (s.name === s.who || s.who.length > 2 ? s.who : s.name + ' ' + s.who);

function hpBar(v, cut = 0) {
  $('hp').textContent = `${v} / ${f.max}`;
  const left = Math.max(0, v - cut);
  $('hpb').style.width = (left / Math.max(1, f.max) * 100) + '%';
  const p = $('hpp');
  p.style.left = (left / Math.max(1, f.max) * 100) + '%';
  p.style.width = ((v - left) / Math.max(1, f.max) * 100) + '%';
}

function traitText() {
  const T = f.now;
  const aim = T.aim === 'spirit' ? `지금은 ${R.SPIRITS[f.aim].name}`
    : T.aim === 'combo' ? `지금은 ${R.COMBOS[f.aim].name}`
    : T.aim === 'place' ? `지금은 ${f.aim.map(i => (i + 1) + '번').join(', ')}` : '';
  return `<b>${T.trait}${T.plate ? ` ${f.plate}${T.unit || '겹'}` : ''}${f.T.turns ? ` (${T.name}의 힘)` : ''}</b> ${T.plate && !f.plate ? '모두 없앴다' : aim ? `${T.how.split('.')[0]}. <em>${aim}</em>` : T.how}`;
}

function chances() {
  $('title').textContent = `월드 ${run.foe.world} (${run.n % 3 + 1}/3)`;
  $('fname').innerHTML = run.foe.name + (f.risen ? '<span class="rtag">2차</span>' : '');
  $('trait').innerHTML = traitText();
  $('chance').innerHTML = '기회 ' + Array.from({ length: f.chances }, (_, i) => `<i class="${i < f.turn ? 'off' : ''}"></i>`).join('');
}

function updateZeal() {
  const pct = f.fever ? 100 : Math.min(100, f.zeal / R.ZEAL * 100);
  $('zfill').style.height = pct + '%';
  $('ztxt').textContent = f.fever ? '총돌격!' : `${f.zeal}/${R.ZEAL}`;
  const btn = $('zeal-btn');
  const can = f.canZeal() && !busy;
  btn.classList.toggle('ready', can && !f.fever);
  btn.classList.toggle('on', f.fever);
  btn.disabled = !can;
}

function relicNowText(id) {
  if (R.TOU[id]) return `배수 +${num(f.stacks[id] || 0)}`;
  if (id === 'scale') return `배수 +${num(f.scale || 0)}`;
  if (id === 'top') return f.topStack > 0 ? `배수 +${num(f.topStack)}` : '';
  if (id === 'dial' && f.sun >= 0) return `${R.SPIRITS[f.sun].name} 차례`;
  if (id === 'mask') return f.maskReady ? '준비됨' : '씀';
  if (id === 'pearl') return f.pearlUsed ? '씀' : '준비됨';
  if (id === 'ribbon' && f.last.length) return `다음 ${R.SPIRITS[f.last[f.last.length - 1]].name}`;
  return '';
}

function renderRelics(activeFx = {}) {
  const box = $('relics');
  box.innerHTML = '';
  for (const id of f.relics) {
    const info = R.RELICS[id], b = document.createElement('button');
    const fxVal = activeFx[id] || '';
    b.className = 'rchip' + (info.grade >= 4 ? ' boss' : '') + (fxVal ? ' lit' : '');
    b.title = `${info.name}: ${info.desc}`;
    b.innerHTML = `<img src="img/r_${id}.webp" alt="${info.name}">${fxVal ? `<b>${fxVal}</b>` : ''}`;
    b.onclick = () => {
      $('ri-name').textContent = `${info.name} (${['', '일반', '고급', '희귀', '영웅', '전설'][info.grade]})`;
      $('ri-desc').textContent = info.desc;
      const rn = relicNowText(id);
      $('ri-now').textContent = rn ? `지금 상태: ${rn}` : '';
      $('rinfo').showModal();
    };
    box.append(b);
  }
}

// 첫 전투 짧은 안내 말풍선 4개 (던지기, 줄 세우기, 족보, 돌격)
function updateCoach() {
  const box = $('coach');
  if (coachDone || !run || run.n !== 0 || f.turn > 0 || busy || f.phase === 'won' || f.phase === 'lost') {
    box.hidden = true; return;
  }
  let msg = '';
  if (f.phase === 'throw' && coachStep <= 0) {
    msg = '<b>1/4 던지기</b> 원하는 칸에 멈춰 윷을 세 번 던져요. 넘침 칸은 낙(병아리)!';
  } else if (f.phase === 'choose') {
    const sent = f.sent();
    if (sent.length === 0) {
      coachStep = Math.max(coachStep, 1);
      msg = '<b>2/4 줄 세우기</b> 정령을 누르는 차례대로 출격 숫자가 붙어요. 둘까지는 남아요.';
    } else if (f.problem()) {
      coachStep = Math.max(coachStep, 2);
      msg = '<b>3/4 족보</b> 같은 정령이나 차례로 세우면 족보! 배수가 곱해져 피해가 커져요.';
    } else {
      coachStep = Math.max(coachStep, 3);
      msg = `<b>4/4 돌격</b> 준비 끝! 아래 돌격 단추를 눌러 보세요. 신명이 ${R.ZEAL} 차면 총돌격!`;
    }
  }
  if (!msg) { box.hidden = true; return; }
  $('coach-txt').innerHTML = msg;
  box.hidden = false;
}

// 영웅 재주와 신명 총돌격 보조 바
function renderTools() {
  const box = $('tools');
  const hero = R.HEROES[run.hero];
  const canSk = f.canSkill() && !busy;
  const canZl = f.canZeal() && !busy;
  let html = `<button class="tbtn${skillMode === true ? ' on' : ''}" id="skbtn" ${canSk ? '' : 'disabled'}>${hero.name} · ${hero.skill}${f.skillReady ? '' : ' (씀)'}</button>`;
  if (canZl) {
    html += `<button class="tbtn zeal${f.fever ? ' on' : ''}" id="ztool">${f.fever ? '신명 총돌격 켜짐 (취소)' : '신명 총돌격 (F)'}</button>`;
  }
  if (f.phase === 'choose') html += `<button class="tbtn${skillMode === 'back' ? ' on' : ''}" id="backbtn" ${f.canBack() && !busy ? '' : 'disabled'}>물리기${f.backReady ? '' : ' (씀)'}</button>`;
  box.innerHTML = html;
  if ($('backbtn')) $('backbtn').onclick = () => {
    if (!f.canBack() || busy) return;
    wake();
    skillMode = skillMode === 'back' ? false : 'back'; skillTarget = 0;
    $('skpop').hidden = true;
    play('card_select', skillMode ? 1.15 : 0.8);
    show();
  };
  $('skbtn').onclick = () => {
    if (!f.canSkill() || busy) return;
    wake();
    skillMode = skillMode !== true; skillTarget = 0;
    $('skpop').hidden = true;
    play('card_select', skillMode ? 1.15 : 0.8);
    show();
  };
  if ($('ztool')) $('ztool').onclick = toggleZeal;
}

function openSkillPop(h) {
  const pop = $('skpop');
  pop.innerHTML = '';
  if (run.hero === 'hong') {
    const down = f.flipTo(h.key, -1), up = f.flipTo(h.key, 1);
    pop.innerHTML = `<span>${label(R.SPIRITS[h.s], h.wild)} 뒤집기:</span>`
      + (down >= 0 ? `<button data-w="-1">앞면 -1 → ${R.SPIRITS[down].name}</button>` : '')
      + (up >= 0 ? `<button data-w="1">앞면 +1 → ${R.SPIRITS[up].name}</button>` : '')
      + '<button class="cancel">취소</button>';
    pop.querySelectorAll('button[data-w]').forEach(b => b.onclick = () => {
      if (f.skillFlip(h.key, +b.dataset.w)) {
        play('flip'); skillMode = false; skillTarget = 0; pop.hidden = true;
        $('say').textContent = `뒤집기! ${R.SPIRITS[h.s].name}(으)로 바꿨다`;
        show(); snap();
      }
    });
  } else if (run.hero === 'jeon') {
    pop.innerHTML = `<span>${label(R.SPIRITS[h.s], h.wild)} 둔갑:</span>`
      + [0, 1, 2, 3, 4].filter(s => s !== h.s).map(s => `<button data-s="${s}">${R.SPIRITS[s].name}</button>`).join('')
      + '<button class="cancel">취소</button>';
    pop.querySelectorAll('button[data-s]').forEach(b => b.onclick = () => {
      const to = +b.dataset.s;
      if (f.skillTransform(h.key, to)) {
        play('flip', 1.1); skillMode = false; skillTarget = 0; pop.hidden = true;
        $('say').textContent = `둔갑! ${R.SPIRITS[to].name}(으)로 바꿨다`;
        show(); snap();
      }
    });
  }
  pop.querySelector('.cancel').onclick = () => { skillTarget = 0; pop.hidden = true; show(); };
  pop.hidden = false;
}

function handleSkillPick(h) {
  wake();
  if (skillMode === 'back') {
    skillMode = false;
    if (f.takeBack(h.key)) { play('flip', 0.85); show(); snap(); }
  } else if (run.hero === 'hong') {
    if (h.s === R.CHICK) { $('say').textContent = '병아리는 뒤집을 수 없습니다'; return; }
    skillTarget = h.key; openSkillPop(h);
  } else if (run.hero === 'bari') {
    if (f.skillCall(h.key)) {
      play('fuse', 1.1); skillMode = false;
      $('say').textContent = `넋 부르기! ${label(R.SPIRITS[h.s], h.wild)} 하나를 더 불렀다`;
      show(f.next - 1); snap();
    }
  } else if (run.hero === 'utu') {
    if (f.skillMight(h.key)) {
      play('release_perfect', 1.0); skillMode = false;
      $('say').textContent = `괴력! ${label(R.SPIRITS[h.s], h.wild)}의 힘이 두 배`;
      show(); snap();
    }
  } else if (run.hero === 'jeon') {
    skillTarget = h.key; openSkillPop(h);
  }
}

// 정령 카드 줄 (v0.8.35: 카드는 제자리에 두고 출격 숫자가 붙는다)
function cards(fresh) {
  const box = $('hand');
  const choose = f.phase === 'choose' && !busy;
  const line = f.sent();
  const scoreNow = choose && line.length ? f.score(found) : null;
  const litKeys = new Set(), posMap = {};
  line.forEach((h, i) => posMap[h.key] = i);
  if (scoreNow) {
    for (const c of scoreNow.known) {
      for (let i = c.from; i < c.from + c.n; i++) if (line[i]) litKeys.add(line[i].key);
    }
  }
  box.innerHTML = '';
  box.classList.toggle('some', choose && line.length > 0 && !skillMode);
  box.classList.toggle('wide', f.hand.length > 6);

  f.hand.forEach(h => {
    const s = R.SPIRITS[h.s];
    const clickable = (choose || skillMode) && !busy;
    const b = document.createElement(clickable ? 'button' : 'div');
    b.style.setProperty('--c', s.ink);
    b.dataset.k = h.key;
    const idxInLine = posMap[h.key];
    const inLine = idxInLine !== undefined;
    const baseP = pw(h.s);
    const curP = scoreNow && inLine ? scoreNow.each[idxInLine] : (h.key === f.mightKey ? cent(baseP * R.MIGHT) : baseP);
    const resolvedS = scoreNow && inLine ? scoreNow.resolved[idxInLine] : h.s;
    const wildTag = h.wild ? `<i class="tag w">${inLine && resolvedS !== 0 ? '→' + R.SPIRITS[resolvedS].name : '백도'}</i>` : '';
    const mightTag = h.key === f.mightKey ? '<i class="tag m">×2</i>' : '';

    if (clickable) {
      if (skillMode) {
        b.className = 'skpick';
        b.onclick = () => handleSkillPick(h);
      } else {
        b.className = h.at ? 'send' + (litKeys.has(h.key) ? ' lit' : '') : 'keep';
        b.setAttribute('aria-pressed', !!h.at);
        b.onclick = () => {
          wake();
          if (!f.pick(h.key)) { $('say').textContent = `한 줄에는 ${f.send}마리까지 섭니다`; return; }
          play('line_up', h.at ? 0.9 + h.at * 0.08 : 0.78, 0.6);
          show();
        };
      }
    }
    const foot = skillMode ? '<em>고르기</em>' : choose ? `<em>${h.at ? h.at + '번' : '남김'}</em>` : (h.old ? '<em>남김</em>' : '');
    b.innerHTML = `<img class="${h.wild ? 'wild-img' : ''}" src="img/${s.id}.webp" alt="" draggable="false">${wildTag}${mightTag}${badge(h.s)}<span>${label(s, h.wild)}</span><span class="${curP < baseP ? 'down' : curP > baseP ? 'up' : ''}">힘 ${num(curP)}</span>${foot}`;
    box.append(b);
    if (fresh === h.key) b.classList.add('new');
  });
  const slots = f.hand.length > 6 ? 8 : 6;
  for (let i = f.hand.length; i < slots; i++) box.insertAdjacentHTML('beforeend', '<div class="empty"></div>');
  return scoreNow;
}

// 던지는 손동작: 꾹 누르기 / 톡 멈추기(막대가 저절로 움직임) / 자동(칸 하나를 골라 이어 던짐)
const HANDS = {
  hold: { name: '꾹 누르기', go: '꾹 눌러 던지기', tip: '꾹 눌렀다 원하는 칸에서 떼기' },
  stop: { name: '톡 멈추기', go: '톡 눌러 멈추기', tip: '원하는 칸에서 톡 누르기' },
  auto: { name: '자동',      go: '',              tip: '칸을 누르면 그 힘으로 이어 던지기' },
};
let hand = loadStore('hand', 'hold'), autoZone = 1, autoRun = false;
if (!HANDS[hand]) hand = 'hold';
const tip = () => (f.swap ? '물리기! 한 번만 다시 던집니다 · ' : '') + HANDS[hand].tip;
const goText = () => autoRun ? '멈추기'
  : `${hand === 'auto' ? forceZones(f.relics, f)[autoZone].name + ' 칸으로 이어 던지기' : HANDS[hand].go} (${f.left}번 남음)`;

function buildGaugeHtml() {
  const zones = forceZones(f.relics, f), last = f.hand[f.hand.length - 1];
  const cols = zones.map((z, i) => ((z.to - (i ? zones[i - 1].to : 0)) * 100).toFixed(1) + 'fr').join(' ');
  const divs = zones.map((z, i) => {
    const ch = chanceOf(i, f.relics, f);
    const big = z.same && last && last.s < 5 ? '또 ' + R.SPIRITS[last.s].name : z.big;
    const title = `${z.name} (${big}): ` + R.SPIRITS.map((sp, k) => ch[k] > 0 ? `${sp.name} ${Math.round(ch[k] * 100)}%` : '').filter(Boolean).join(', ');
    return `<div class="${z.want ? '' : 'own'}" style="--z:${z.ink}" title="${title}">${big}${z.name && z.nak < 1 ? `<small>${z.name}</small>` : ''}</div>`;
  }).join('');
  const picks = Object.entries(HANDS).map(([k, h]) => `<button data-hand="${k}" aria-pressed="${k === hand}">${h.name}</button>`).join('');
  return `<div id="hands">${picks}</div><div id="gauge" class="${hand}" style="grid-template-columns:${cols}">${divs}<i id="fill"></i><i id="pin"></i></div><button class="big" id="go"></button>`;
}

function show(isNew) {
  chances();
  const scoreNow = cards(isNew);
  updateZeal();
  renderRelics(scoreNow?.fx || {});
  renderTools();
  hpBar(f.hp);
  $('help').textContent = `족보 ${foundN()}/${HIDE.length}`;
  if (!skillMode) $('skpop').hidden = true;
  const act = $('act');

  if (f.phase === 'throw') {
    const zonesKey = [hand, f.hero, f.relics.length, ...f.hand.map(h => h.s)].join();
    if (!$('gauge') || $('gauge').dataset.mode !== zonesKey) {
      act.innerHTML = buildGaugeHtml();
      $('gauge').dataset.mode = zonesKey;
      for (const k of ['gauge', 'go']) {
        const e = $(k);
        e.onpointerdown = ev => { if (ev.button) return; ev.preventDefault(); try { e.setPointerCapture(ev.pointerId); } catch {} hold(k === 'gauge' ? ev.clientX : null); };
        e.onpointerup = release;
        e.onpointercancel = drop;
        e.oncontextmenu = ev => ev.preventDefault();
      }
      for (const b of $('hands').children) b.onclick = () => {
        if (busy || holding) return;
        wake(); hand = b.dataset.hand; saveStore('hand', hand); show();
      };
    }
    $('go').textContent = goText();
    $('go').disabled = busy;
    held = performance.now(); gauge(0);
    if (!busy && !skillMode) $('say').textContent = tip();
    if (skillMode) $('say').textContent = `${R.HEROES[run.hero].skill}: 바꿀 정령 카드를 누르세요`;
  } else if (f.phase === 'wish') {
    // 모의 덤: 원하는 정령 부르기
    if (!$('wish-row')) {
      act.innerHTML = '<div id="wish-row">' + [0, 1, 2, 3, 4].map(s => {
        const sp = R.SPIRITS[s];
        return `<button class="wbtn" style="--c:${sp.ink}" data-s="${s}"><img src="img/${sp.id}.webp" alt=""><span>${sp.name}</span></button>`;
      }).join('') + '</div>';
      act.querySelectorAll('.wbtn').forEach(b => b.onclick = () => {
        if (busy) return; wake();
        const s = +b.dataset.s;
        if (f.callWish(s)) {
          play('reward', 1.15);
          $('say').textContent = `${R.SPIRITS[s].name} 정령을 불렀다!`;
          show(f.next - 1); snap();
        }
      });
    }
    $('say').textContent = '모의 덤! 원하는 정령 하나를 골라 부르세요';
  } else if (f.phase === 'choose') {
    const line = f.sent(), r = scoreNow || f.score(found), bad = f.problem();
    if (!$('hit')) {
      act.innerHTML = '<div id="calc"></div><div id="hint"><div id="combo"></div><button id="redo">다시 줄 세우기</button></div><button class="big" id="hit"></button>';
      $('hit').onclick = doAttack;
      $('redo').onclick = () => { if (busy) return; f.clear(); play('card_select', 0.75); show(); };
    }
    const mult = r.knownMult, sumStr = r.each.map(num).join('+');
    $('calc').innerHTML = line.length
      ? `<span>${line.length > 1 ? `(${sumStr})` : sumStr}${mult !== 1 ? ' × ' + num(mult) : ''}</span><strong>${r.shown}${r.secret ? ' + ?' : ''}</strong>`
      : '<span>앞에 설 정령부터 차례로 누르세요</span>';
    const fxBadges = Object.entries(r.fx).map(([id, v]) => `<b class="r">${R.RELICS[id].name} ${v}</b>`).join('');
    $('combo').innerHTML =
      (f.fever ? '<b class="z">신명 총돌격</b>' : '')
      + (line.length && r.knownCut < 1 ? `<b class="bad">${f.now.trait} ×${r.knownCut}</b>` : '')
      + (line.length && f.now.least && !r.shown ? `<b class="bad">${f.now.trait}: ${r.leastNeed} 이상이어야 통함</b>` : '')
      + (r.shown === r.most && r.most < Infinity ? `<b class="bad">${f.now.trait}: ${r.most}까지만</b>` : '')
      + (r.wind > 1 ? `<b class="w">바람 ×${num(r.wind)}</b>` : '')
      + r.known.map(c => `<b>${R.COMBOS[c.id].name} ×${num(c.x)}</b>`).join('')
      + fxBadges
      + (r.secret ? '<b class="q">숨은 족보 ???</b>' : '');
    $('redo').hidden = !line.length;
    if (skillMode === 'back') $('say').textContent = '물리기: 돌려보내고 다시 던질 정령을 누르세요 (싸움마다 한 번)';
    else if (skillMode) $('say').textContent = `${R.HEROES[run.hero].skill}: 정령 카드를 누르세요`;
    else $('say').textContent = f.turn === f.chances - 1 ? '마지막 공격! 순서대로 줄 세우기' : `순서대로 줄 세우기 (${f.keepMax}마리까지 남김)`;
    $('hit').disabled = !!bad || busy;
    $('hit').className = 'big' + (f.fever ? ' zeal-go' : '');
    $('hit').textContent = bad || (r.shown >= f.hp ? (f.T.boss && !f.risen ? `돌격! 첫 몸 격파 (${r.shown})` : '돌격! 쓰러뜨릴 수 있다') : `돌격! ${r.shown}${r.secret ? ' + ?' : ''} 피해`);
    if (!busy) hpBar(f.hp, r.shown);
  } else {
    act.innerHTML = '<button class="big">이어 하기</button>';
    act.firstChild.onclick = () => { wake(); finish(); };
  }
  updateCoach();
}

// ---------------- 신명 총돌격 토글
function toggleZeal() {
  if (busy || !f || !f.canZeal()) return;
  wake();
  if (f.useZeal()) {
    play(f.fever ? 'zeal_go' : 'card_select', f.fever ? 1 : 0.8, 0.7);
    $('say').textContent = f.fever ? '신명 총돌격! 던질 때마다 한 마리 더 나오고 여섯까지 선다' : '신명 총돌격을 취소했다';
    show(); snap();
  }
}
$('zeal-btn').onclick = toggleZeal;

// ---------------- 게이지와 던지기
function gauge(p) {
  power = p;
  if ($('pin')) {
    $('pin').style.left = $('fill').style.width = (p * 100) + '%';
    const z = zoneOf(p, f.relics);
    [...$('gauge').querySelectorAll('div')].forEach((e, i) => e.classList.toggle('hit', (holding || hand === 'stop') && i === z));
  }
}
// 고른 칸 하나로 남은 윷을 이어서 빠르게 던진다. 다시 누르면 멈춘다
async function runAuto(z) {
  autoZone = z; autoRun = true;
  while (autoRun && f.phase === 'throw') await doThrow(z);
  autoRun = false;
  if (f.phase === 'throw') show();
}
function hold(x = null) {
  if (autoRun) { autoRun = false; $('go').textContent = '여기까지 던지고 멈춥니다'; return; }
  if (busy || holding || home() || f.phase !== 'throw' || document.querySelector('dialog[open]')) return;
  wake(); skillMode = false; $('skpop').hidden = true;
  if (hand === 'stop') { gauge(filled()); doThrow(zoneOf(power, f.relics)); return; }
  if (hand === 'auto') {
    const box = $('gauge').getBoundingClientRect(), z = x === null ? autoZone : zoneOf((x - box.left) / box.width, f.relics);
    if (forceZones(f.relics)[z].nak < 1) runAuto(z);
    return;
  }
  holding = true; held = performance.now(); gauge(0);
  $('say').textContent = '힘을 모으는 중… 원하는 칸에서 떼세요';
}
function drop() {
  if (!holding) return;
  holding = false; world.heroX = 0; gauge(0); $('say').textContent = tip();
}
// 바늘은 갈수록 빨라진다. 톡 멈추기는 끝까지 가면 처음부터 다시 간다
const filled = () => {
  const p = (performance.now() - held) / 1000 / (calm ? R.FILL * 1.5 : R.FILL);
  return (hand === 'stop' ? p % 1 : Math.min(1, p)) ** 2;
};
function release() {
  if (!holding) return;
  gauge(filled());
  if (power < 0.02) return drop();
  holding = false; world.heroX = 0;
  doThrow(zoneOf(power, f.relics));
}
async function doThrow(z) {
  if (busy || f.phase !== 'throw') return;
  busy = true;
  const zones = forceZones(f.relics, f);
  const el = $('gauge')?.children[z]; if (el) el.classList.add('hit');
  if ($('go')) { $('go').disabled = !autoRun; $('go').textContent = goText(); }
  const prevZeal = f.zeal;
  const r = f.throwYut(z), s = R.SPIRITS[r.got];
  $('say').textContent = `${zones[z].name}!`;
  await throwShow(r.got, r.wild, z);
  if (r.gift >= 0) {
    word(`신명! ${R.SPIRITS[r.gift].name} 하나 더`, W * 0.5, H * 0.56, H * 0.13, '#ffd57a', 700);
    play('combo', 1.1);
    await rest(260);
  }
  if (prevZeal < R.ZEAL && f.zeal >= R.ZEAL) {
    play('zeal_full', 1, 0.7);
    toast('<b>신명 가득!</b> 다음 공격 때 던지기 전에 총돌격을 켤 수 있습니다');
  }
  $('say').textContent = r.again ? `${s.name}! 한 번 더 던진다`
    : r.wished ? '모! 다 던진 뒤 원하는 정령을 부른다'
    : r.got === R.CHICK ? '낙! 병아리가 따라왔다'
    : `${came(s, r.wild)} 왔다`;
  if (r.missed && !f.fever) word(`신명 +${R.ZEAL_MISS}`, W * 0.2, H * 0.36, H * 0.12, '#ffd57a', 900);
  const key = f.next - 1;
  if (f.phase === 'throw') { cards(key); if ($('go')) $('go').textContent = goText(); }
  updateZeal();
  await clearMat();
  if (r.again) await rest(180);
  if (el) el.classList.remove('hit');
  busy = false;
  show(f.phase !== 'throw' ? key : 0);
  snap();
}

// ---------------- 돌격
async function doAttack() {
  if (busy || f.phase !== 'choose' || f.problem()) return;
  wake(); busy = true; skillMode = false; $('skpop').hidden = true;
  if (!coachDone && run.n === 0) { coachDone = true; saveStore('coach', true); $('coach').hidden = true; }
  const before = f.hp;
  const r = run.attack();
  if ($('hit')) $('hit').disabled = true;
  if ($('redo')) $('redo').hidden = true;
  $('say').textContent = r.fever ? '신명 총돌격!' : '돌격!';
  { const h = f.hand; if (r.after.stolen) f.hand = [...h, r.after.stolen]; cards(); f.hand = h; }

  await attackShow(r, before);

  if (r.rose) {
    await bossRiseShow();
  } else if (f.phase === 'won') {
    hpBar(0);
    world.foe.mode = 'foe_fall'; world.foe.hurt = false; world.foe.t0 = performance.now();
    play('reward'); world.shake = 0.7;
    await rest(950);
  } else {
    hpBar(f.hp - (r.after.heal || 0)); chances();
    await foeShow(); chances();
    if (r.after.heal) {
      hpBar(f.hp); word('+' + r.after.heal, foeX(), H * 0.34, H * 0.16, '#8fe07a', 850);
      $('say').textContent = `${r.trait}! 체력을 ${r.after.heal} 되찾았다`;
      play('reward', 0.8, 0.5); await rest(520);
    }
    if (r.after.stolen) {
      cards(); word('슬쩍!', foeX(), H * 0.34, H * 0.16, '#ffd57a', 850);
      const who = R.SPIRITS[r.after.stolen.s].who;
      $('say').textContent = `${who}${jong(who) ? '을' : '를'} 훔쳐 갔다`;
      play('loss', 1.25, 0.5); await rest(600);
    }
    if (f.phase === 'lost') { play('loss'); await rest(450); }
  }
  busy = false; show(); snap();
  if (f.phase === 'won' || f.phase === 'lost') finish();
}

// ---------------- 보상 (유물 고르기 + 카드 고르기) 및 결과
let toastT = 0;
function toast(html) {
  $('toast').innerHTML = html;
  $('toast').classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => $('toast').classList.remove('on'), 2800);
}

const FACE = { pair: ['gae', 'gae'], echo: ['gae', 'geol', 'gae'], evo: ['geol_evo'], step: ['do', 'gae', 'geol'], modo: ['mo', 'do', 'mo'] };
const GRADE_NAME = ['일반', '고급', '희귀', '영웅', '전설'];

function cardText(c) {
  const B = run.B;
  if (c.t === 'all') return [R.KING_NAME, `도·개·걸·윷·모의 힘 모두 +${c.n}`, '다섯 정령 모두 성장'];
  const s = R.SPIRITS[c.s];
  if (c.t === 'power') return [R.POWER_NAME[c.s], `${label(s)}의 힘 +${c.n}`, `${num(pw(c.s))} → ${num(pw(c.s) + c.n)}`];
  if (c.t === 'combo') {
    const q = R.COMBOS[c.id], x = (q.n ? q.n[0] : q.x) + (B.combo[c.id] || 0);
    return [`${q.name} 단련`, `${q.name}의 배수 +${num(c.n)}`, `×${num(x)} → ×${num(x + c.n)}`];
  }
  if (c.t === 'sprout') return ['병아리의 꿈', '병아리가 돌격할 때마다 힘 +1 (계속 쌓임)', ''];
  const m = R.MARKS[c.id];
  return [c.n > 1 ? `${s.name} · ${m.name} 속성 ${c.n}레벨` : `${s.name}에게 ${m.name} 속성`, m.how(c.n), c.n > 1 ? `레벨 ${c.n - 1} → ${c.n}` : ''];
}

function finish() {
  if (document.querySelector('dialog[open]')) return;
  if (f.phase === 'won' && !run.done) {
    // 1) 보스 처치 후 유물 고르기
    if (run.rewardStep === 'relic') {
      const list = run.relicOffers();
      $('ph').textContent = `${run.foe.name} 격파! 유물 고르기`;
      $('pp').textContent = '전투 유물 셋 가운데 하나를 고르세요. 고른 뒤 정령 속성도 받습니다.';
      $('roll').hidden = true;
      $('cards').innerHTML = '';
      list.forEach((id, i) => {
        const info = R.RELICS[id], isBoss = info.grade >= 4;
        const e = document.createElement('button');
        e.className = 'card g' + (info.grade - 1) + (isBoss ? ' prism' : '');
        e.innerHTML = `<i><img class="ricon" src="img/r_${id}.webp" alt=""></i><span><b><span class="gbadge">${GRADE_NAME[info.grade - 1]}</span>${info.name}</b>${info.desc}</span>`;
        e.onclick = () => takeRelic(i);
        $('cards').append(e);
      });
      snap(); $('pick').showModal(); $('ph').focus(); return;
    }
    // 2) 일반 카드 또는 보스 속성 카드 고르기
    $('ph').textContent = run.rewardStep === 'boss_attr'
      ? `다음은 ${R.WORLDS[run.foe.world + 1]}`
      : `${run.foe.name}${jong(run.foe.name) ? '을' : '를'} 쓰러뜨렸다`;
    $('pp').textContent = run.rewardStep === 'boss_attr'
      ? '정령 하나에게 속성을 부여하거나 레벨을 올리세요.'
      : '카드 하나를 고르세요.';
    $('roll').hidden = !run.canReroll();
    $('roll').textContent = `전우치 둔갑 · 카드 다시 뽑기 (${run.conjures}번 남음)`;
    $('cards').innerHTML = '';
    run.offers().forEach((c, i) => {
      const [a, b, d] = cardText(c), e = document.createElement('button');
      e.className = 'card g' + c.g;
      const imgs = c.t === 'all' ? ['do', 'gae', 'geol'] : c.t === 'combo' ? FACE[c.id] : [R.SPIRITS[c.s].id];
      e.innerHTML = `<i>${imgs.map(k => `<img src="img/${k}.webp" alt="">`).join('')}${c.t === 'mark' ? `<img class="mk" src="img/${R.MARKS[c.id].img}.webp" alt="">` : ''}</i><span><b><span class="gbadge">${GRADE_NAME[c.g]}</span>${a}</b>${b}${d ? `<small>${d}</small>` : ''}</span>`;
      e.onclick = () => take(i);
      $('cards').append(e);
    });
    snap(); $('pick').showModal(); $('ph').focus(); return;
  }

  // 원정 승리 또는 패배
  const win = f.phase === 'won';
  const hname = R.HEROES[run.hero].name;
  $('eh').textContent = win ? '뒤집힌 윷판을 바로 세웠다!' : '공격 기회를 다 썼다';
  $('ep').textContent = win
    ? `${hname}${jong(hname) ? '과' : '와'} 함께 다섯 월드를 모두 되찾았습니다!`
    : `월드 ${run.foe.world} ${R.WORLDS[run.foe.world]}, ${run.foe.name}의 체력이 ${f.hp} 남았습니다.`;
  $('log').innerHTML = f.log.map((l, i) =>
    `<div><span>${i + 1}번째${l.fever ? ' (총돌격)' : ''}: ${l.line.map(s => R.SPIRITS[s].name).join('·')}${l.combos.length ? `<small>${l.combos.map(c => R.COMBOS[c].name).join(', ')}</small>` : ''}</span><b>${l.damage}</b></div>`
  ).join('');
  $('retry').hidden = win;
  $('retry').textContent = '이 싸움 다시 하기 (적이 조금 지쳤다)';
  $('again').className = win ? 'big' : 'plain';
  $('end').showModal();
}

function takeRelic(i) {
  if (busy) return; wake();
  play('relic_get', 1, 0.75);
  run.takeRelic(i);
  $('pick').close();
  finish();
}
function take(i) {
  if (busy) return; wake();
  play('reward', 1.1);
  run.take(i);
  $('pick').close();
  enter();
}

async function enter() {
  f = run.fight; holding = false; busy = true; skillMode = false; skillTarget = 0;
  world.runners = []; world.sticks = []; world.mat = 0; world.fx = null;
  world.foe = { mode: 'foe', t0: 0, x: W, bend: 0, knock: 0, hitT: 0, flash: 0 };
  $('act').innerHTML = ''; book();
  await Promise.all([...battleBaseImgs(), ...foeImgs(run.foe)].map(load));
  world.flash = 0.55;
  busy = false; show();
  busy = true; if ($('go')) $('go').disabled = true;
  word(run.foe.name, W * 0.5, H * 0.36, H * 0.12, '#fff3d0', 1000);
  word(run.foe.trait, W * 0.5, H * 0.50, H * 0.095, '#ff9c8a', 1000);
  await tween(340, t => world.foe.x = W * 0.55 * (1 - ease(t)));
  busy = false; show(); snap();
  // 다음 적과 도·개 부드러운 공격 시트는 뒤에서 미리 불러 둔다
  const next = run.look(run.n + 1);
  if (next) foeImgs(next).forEach(load);
  if (!flowPrefetchStarted) {
    flowPrefetchStarted = true;
    (async () => { for (const k of flowAtkImgs) { await load(k); } })();
  }
}

function fresh(heroId = pickedHero) {
  pickedHero = heroId; saveStore('hero', pickedHero);
  run = new Run({ hero: pickedHero });
  return enter();
}

// ---------------- 첫 화면과 영웅 고르기
const home = () => !$('home').hidden;
const going = () => run && !run.done && (run.n || f.turn || f.hand.length || f.log.length);
function goHome() {
  drop(); skillMode = false;
  for (const d of document.querySelectorAll('dialog[open]')) d.close('home');
  $('toast').classList.remove('on');
  $('home').hidden = false;
  menu();
}
function menu() {
  const on = going();
  $('hc').hidden = !on;
  $('hc').textContent = on ? `이어 하기 (${R.HEROES[run.hero].name} · 월드 ${run.foe.world}, ${run.n % 3 + 1}/3)` : '';
  const hnm = R.HEROES[pickedHero].name;
  $('hn').className = on ? 'plain' : 'big';
  $('hn').textContent = on ? `새 원정 (${hnm})` : `${hnm}${jong(hnm) ? '으로' : '로'} 원정 시작`;
  const list = $('hlist');
  list.innerHTML = '';
  for (const h of Object.values(R.HEROES)) {
    const b = document.createElement('button');
    b.className = 'hcard' + (h.id === pickedHero ? ' on' : '');
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', h.id === pickedHero);
    b.innerHTML = `<img src="img/face_${h.id}.webp" alt=""><span><b>${h.name}</b><small>${h.short}</small></span>`;
    b.onclick = () => {
      wake(); pickedHero = h.id; saveStore('hero', pickedHero);
      play('card_select', 1.05); menu();
    };
    list.append(b);
  }
}

$('hc').onclick = async () => {
  wake(); $('home').hidden = true;
  await Promise.all([...battleBaseImgs(), ...foeImgs(run.foe)].map(load));
  size(); show();
  if (f.phase === 'won' || f.phase === 'lost') finish();
};
$('hn').onclick = async () => {
  wake(); $('home').hidden = true;
  await fresh(pickedHero);
};
$('roll').onclick = () => {
  if (run.reroll()) { play('flip'); $('pick').close('reroll'); finish(); }
};
$('coach-skip').onclick = () => {
  coachDone = true; saveStore('coach', true); $('coach').hidden = true;
};
for (const b of document.querySelectorAll('.close')) b.onclick = () => b.closest('dialog').close();
for (const b of document.querySelectorAll('.home')) b.onclick = () => { if (!busy) goHome(); };

// ---------------- 족보 도감
function book() {
  if (!f) return;
  const row = k => {
    const c = R.COMBOS[k];
    const xs = (c.n || [c.x]).map(x => num(x + (f.B.combo[k] || 0) + (k === 'pair' && f.relics.includes('twin') ? R.RV.twin : 0)));
    return `<tr><td>${c.name}</td><td>${c.how}</td><td>×${xs.join('/')}</td></tr>`;
  };
  const zones = forceZones(f.relics, f).filter(z => z.nak < 1);
  $('to').innerHTML = `<table><tr><th></th>${R.SPIRITS.map(s => `<th>${s.name}</th>`).join('')}</tr>`
    + `<tr><td>힘</td>${f.B.power.map((_, i) => `<td>${num(pw(i))}</td>`).join('')}</tr>`
    + (f.B.mark.some(Boolean) ? `<tr><td>속성</td>${f.B.mark.map(m => `<td>${m ? `${R.MARKS[m.k].name}${m.lv}` : '-'}</td>`).join('')}</tr>` : '')
    + zones.map((z, i) => {
      const ch = chanceOf(i, f.relics, f);
      return `<tr><td>${z.name}</td>${ch.map(o => `<td>${o > 0.001 ? Math.round(o * 100) + '%' : '-'}</td>`).join('')}</tr>`;
    }).join('') + '</table>';
  $('mh').hidden = $('tk').hidden = run.foe.world < 2 && !f.B.mark.some(Boolean);
  $('tk').innerHTML = `<table class="how">${Object.values(R.MARKS).map(m => `<tr><td>${m.name}</td><td>${m.how(1)}</td><td></td></tr>`).join('')}</table>`;
  $('tm').innerHTML = `<table class="how">${Object.keys(R.COMBOS).filter(k => !R.COMBOS[k].hide).map(row).join('')}</table>`;
  $('hh').textContent = `숨은 족보 (${HIDE.length}개 가운데 ${foundN()}개 찾음)`;
  $('th').innerHTML = `<table class="how">${HIDE.filter(k => found[k]).map(row).join('')}</table>`
    + (foundN() < HIDE.length ? '<p>줄을 세우다 ???가 뜨면 숨은 족보입니다. 돌격하면 이름이 밝혀집니다.</p>' : '');
}

$('help').onclick = $('look').onclick = () => {
  book(); drop();
  if (!run) return;
  if ($('end').open) $('end').close('look');
  $('rule').showModal();
};
const back = () => { if (f && (f.phase === 'won' || f.phase === 'lost') && !busy && !home()) finish(); };
$('start').onclick = () => { wake(); $('rule').close(); };
$('rule').onclose = back;
$('again').onclick = () => { wake(); $('end').close(); fresh(run.hero); };
$('retry').onclick = () => { wake(); $('end').close(); run.retry(); enter(); };
$('end').oncancel = $('pick').oncancel = e => e.preventDefault();
$('mute').onclick = e => {
  muted = !muted;
  e.target.textContent = muted ? '소리 켜기' : '소리 끄기';
  e.target.setAttribute('aria-pressed', muted);
};

// 단축키: Space(던지기/돌격), F(신명 총돌격)
addEventListener('keydown', e => {
  if (home() || document.querySelector('dialog[open]')) return;
  if ((e.key === 'f' || e.key === 'F') && !e.repeat) { toggleZeal(); return; }
  if (e.code === 'Space' && !e.repeat && e.target.tagName !== 'BUTTON') {
    e.preventDefault(); f.phase === 'throw' ? hold() : doAttack();
  }
});
addEventListener('keydown', e => {
  if ((e.code === 'Space' || e.code === 'Enter') && e.target.id === 'go') { e.preventDefault(); if (!e.repeat) hold(); }
});
addEventListener('keyup', e => {
  if (e.code === 'Space' || e.code === 'Enter') { if (holding) e.preventDefault(); release(); }
});
addEventListener('blur', drop);

const snap = () => { if (run) saveStore('run', run.save()); };

function loop(t) {
  if (holding) {
    const p = filled(); gauge(p);
    if (!calm) world.heroX = Math.sin(t * 0.05) * p * 3;
    if (p >= 1) release();
  } else if (hand === 'stop' && f?.phase === 'throw' && !busy && !home() && !document.querySelector('dialog[open]')) gauge(filled());
  draw(t);
  requestAnimationFrame(loop);
}

async function boot() {
  const saved = loadStore('run', null);
  try { run = saved?.v === 9 ? new Run(saved) : new Run({ hero: pickedHero }); }
  catch { run = new Run({ hero: pickedHero }); }
  f = run.fight;
  // 첫 화면에 꼭 필요한 그림만 먼저 불러온다 (< 1MB)
  let n = 0;
  await Promise.all(homeImgs.map(k => load(k).then(() => { if ($('pct')) $('pct').textContent = Math.round(++n / homeImgs.length * 100) + '%'; })));
  if ($('wait')) $('wait').remove();
  $('menu').hidden = false;
  menu(); size();
  requestAnimationFrame(loop);
}
boot();

// 화면 촬영·검증용 내부 접근자
window.__demo = {
  get f() { return f; },
  get run() { return run; },
  get world() { return world; },
  get busy() { return busy; },
  enter, finish, show, fresh, load, setHitFx, word,
  goHome, toggleZeal, doThrow, doAttack,
  poseHit: async (spId, actName) => {
    const act = FLOW[spId][actName];
    await load(act.img);
    world.words = [];
    const c = cell(), rh = c * 0.82, sc = (rh / 448) * (act.scale || 1);
    const stopX = foeX() - c * 0.22 - (act.reach || 170) * sc;
    world.runners = [{ name: spId + '_atk', x: stopX, big: 0.82, a: 1, hitting: true, flow: { sp: spId, act: actName, idx: act.hit } }];
    world.foe.mode = 'foe_fall'; world.foe.hurt = true; world.foe.t0 = performance.now();
    world.foe.hitT = performance.now(); world.foe.bend = 1; world.foe.knock = c * 0.08;
    world.freeze = true;
    const ink = R.SPIRITS[spId === 'do' ? 0 : 1].ink;
    setHitFx(stopX + (act.reach || 170) * sc * 0.8, ground() - c * 0.42, ink, 0.75);
    word(spId === 'do' ? '-96' : '-128', foeX() - c * 0.1, H * 0.46, H * 0.16, '#ffe08a', 9999);
    draw(performance.now());
  },
};
}
