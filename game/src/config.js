// Turkey Escape — config: constants, settings, game state.
// One job: hold the numbers and the state every other file reads.
"use strict";

/* ============================================================
   TURKEY ESCAPE — 火鸡大逃亡
   An original autumn runner. 100% hand-drawn with Canvas 2D.
   No images, no fonts, no network, no external assets.
   Controls: Space / ↑ / W = jump (double jump), ↓ / S = slide,
             P / Esc = pause, M = mute. Touch: tap right = jump,
             tap left = slide. Buttons on menu / end screens.
   HIDE: hold ↓ (or S) near a hay bale or an oven and the turkey ducks
   behind it — the farmer loses the trail and searches while the gap
   grows back. Hiding freezes the run (no distance, no score), and a
   fox can still find you, so it is a trade, not a free ride.
   Goal: run 1200 m from the farmyard, through the kitchen, and reach
   the Safe Forest. Dodge the oven and the carving knife — and the farmer!
   ============================================================ */

const W = 1280, H = 720;
const GROUND_Y = 604;
const GOAL_M = 1200;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

/* ---------- seeded RNG (deterministic for screenshots) ---------- */
let _seed = 1234567;
function srand(s){ _seed = s >>> 0; }
function rnd(){ _seed = (_seed * 1664525 + 1013904223) >>> 0; return _seed / 4294967296; }
function rand(a,b){ return a + rnd() * (b - a); }
function randi(a,b){ return Math.floor(rand(a, b + 1)); }
function pick(arr){ return arr[Math.floor(rnd() * arr.length)]; }
function clamp(v,a,b){ return v < a ? a : (v > b ? b : v); }
function lerp(a,b,t){ return a + (b - a) * t; }

/* ---------- persistent settings / best score ---------- */
const store = {
  get(k, d){ try { const v = localStorage.getItem('turkey-escape:' + k); return v === null ? d : JSON.parse(v); } catch(e){ return d; } },
  set(k, v){ try { localStorage.setItem('turkey-escape:' + k, JSON.stringify(v)); } catch(e){} }
};
const settings = {
  sound: store.get('sound', true),
  difficulty: store.get('difficulty', 'normal'), // easy | normal | hard
  best: store.get('best', 0)
};
const DIFF = {
  easy:   { label:'EASY',   speed:370, gapMin:340, gapMax:620, foxChance:0.10, hearts:3 },
  normal: { label:'NORMAL', speed:430, gapMin:300, gapMax:560, foxChance:0.16, hearts:3 },
  hard:   { label:'HARD',   speed:500, gapMin:260, gapMax:500, foxChance:0.24, hearts:3 }
};

/* ---------- game state ---------- */
const G = {
  state: 'menu',           // menu | playing | paused | gameover | win
  t: 0,                    // global time (s)
  runT: 0,                 // run time (s)
  dist: 0,                 // meters
  score: 0,
  corn: 0,
  acorns: 0,
  hearts: 3,
  speed: 430,
  turkey: null,
  obstacles: [],           // {type,x,y,w,h,passed}
  foes: [],                // foxes {x,y,w,h,speed,vx}
  items: [],               // {kind,x,y,taken}
  leaves: [],
  dust: [],
  clouds: [],
  treesFar: [],
  treesNear: [],
  spawnTimer: 0,
  itemTimer: 0,
  shake: 0,
  flash: 0,
  inv: 0,                  // invincibility timer after hit
  floaters: [],            // floating score texts {x,y,txt,life,color}
  newBest: false,
  muted: !settings.sound,
  showHelp: false,
  frozen: false,              // screenshot mode: render but don't advance
  farmer: null,               // {x, gap, phase, warn, searching} — the farmer chasing behind
  spotted: 0,                 // '!' warning timer when the farmer closes in
  hide: null,                 // {spot, t, lost} while hidden behind a hay bale / oven
  touchHide: false,           // touch: tap SLIDE near a spot to hide, tap again / jump to leave
  hideUsed: false             // first-hide hint shown once per run
};

/* ---------- hiding: how fast the farmer loses you ---------- */
const HIDE_GAP_RATE = 30;     // farmer gap regained per second while he searches
const HIDE_GAP_MAX = 340;     // same cap as the chase: he can never be further than this

function resetTurkey(){
  return { x: 220, y: GROUND_Y, vy: 0, onGround: true, jumps: 0,
           slide: 0, slideT: 0, runPhase: 0, tilt: 0, squash: 0 };
}
function newRun(){
  G.turkey = resetTurkey();
  G.obstacles = []; G.foes = []; G.items = [];
  G.leaves = []; G.dust = []; G.floaters = [];
  G.dist = 0; G.score = 0; G.corn = 0; G.acorns = 0;
  G.runT = 0; G.hearts = DIFF[settings.difficulty].hearts;
  G.speed = DIFF[settings.difficulty].speed;
  G.spawnTimer = 1.1; G.itemTimer = 0.9;
  G.shake = 0; G.flash = 0; G.inv = 0; G.newBest = false;
  G.farmer = { gap: 190, phase: 0, warn: 0, searching: false };
  G.spotted = 0;
  G.hide = null; G.touchHide = false; G.hideUsed = false;
  seedScenery();
  G.state = 'playing';
}

/* ---------- scenery ---------- */
function seedScenery(){
  G.clouds = [];
  for (let i = 0; i < 7; i++) G.clouds.push({ x: rand(0, W), y: rand(40, 190), s: rand(0.6, 1.4), v: rand(6, 16) });
  G.treesFar = [];
  for (let i = 0; i < 14; i++) G.treesFar.push({ x: i * 100 + rand(-30, 30), h: rand(90, 170), c: pick(['#c96a2e','#b85c28','#d97a35','#a8542a']) });
  G.treesNear = [];
  for (let i = 0; i < 9; i++) G.treesNear.push({ x: i * 160 + rand(-40, 40), h: rand(130, 210), c: pick(['#8a4a1e','#7a3f1c','#9c5522']) });
  for (let i = 0; i < 26; i++) G.leaves.push({ x: rand(0, W), y: rand(0, H), s: rand(3, 7), vy: rand(22, 55), vx: rand(-14, 6), rot: rand(0, 6.28), vr: rand(-1.5, 1.5), c: pick(['#e8912d','#d94f2a','#f2b234','#b84a24','#e87a1e']) });
}
