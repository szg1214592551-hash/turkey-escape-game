// Turkey Escape — game: input, rules, stages, screens and the main loop.
// One job: run the game — jump, slide, spawn, score, win and lose.
"use strict";
/* ---------- input ---------- */
const keys = {};
const CLICKABLES = []; // {x,y,w,h,fn,label} rebuilt every frame for current screen
function isTouch(){ return ('ontouchstart' in window) || navigator.maxTouchPoints > 0; }

window.addEventListener('keydown', (e)=>{
  if (['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys[e.code] = true;
  if (e.code === 'KeyM'){ toggleMute(); return; }
  if (e.code === 'KeyP' || e.code === 'Escape'){
    if (G.state === 'playing'){ leaveHide(); G.state = 'paused'; sfx.click(); }
    else if (G.state === 'paused'){ G.state = 'playing'; sfx.click(); }
    return;
  }
  if (G.state === 'menu'){
    if (e.code === 'Space' || e.code === 'Enter'){ newRun(); sfx.jump(); }
    return;
  }
  if (G.state === 'gameover' || G.state === 'win'){
    if (e.code === 'Space' || e.code === 'Enter'){ newRun(); sfx.jump(); }
    return;
  }
  if (G.state === 'playing'){
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') doJump();
    // hold ↓ near a hay bale / oven to hide instead of sliding
    if (e.code === 'ArrowDown' || e.code === 'KeyS'){
      if (!(G.turkey.onGround && nearHideSpot())) doSlide();
    }
  }
});
window.addEventListener('keyup', (e)=>{ keys[e.code] = false; });

function canvasPos(e){
  const r = canvas.getBoundingClientRect();
  const cx = (e.touches ? e.touches[0].clientX : e.clientX);
  const cy = (e.touches ? e.touches[0].clientY : e.clientY);
  return { x: (cx - r.left) * (W / r.width), y: (cy - r.top) * (H / r.height) };
}
canvas.addEventListener('mousedown', (e)=>{ handleTap(canvasPos(e)); });
canvas.addEventListener('touchstart', (e)=>{ e.preventDefault(); handleTap(canvasPos(e)); }, { passive:false });

function handleTap(p){
  // first: clickable buttons of the current screen
  for (let i = CLICKABLES.length - 1; i >= 0; i--){
    const b = CLICKABLES[i];
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h){ b.fn(); return; }
  }
  if (G.state === 'playing'){
    // touch: tap left near a hay bale / oven to hide (tap again or jump to leave)
    if (p.x < W * 0.35){
      if (G.hide){ leaveHide(); return; }
      if (G.turkey.onGround && nearHideSpot()){ G.touchHide = true; return; }
      doSlide();
    } else doJump();
  } else if (G.state === 'menu'){
    newRun(); sfx.jump();
  } else if (G.state === 'gameover' || G.state === 'win'){
    newRun(); sfx.jump();
  }
}

function toggleMute(){
  G.muted = !G.muted;
  settings.sound = !G.muted;
  store.set('sound', settings.sound);
  if (!G.muted) sfx.click();
}
function leaveHide(){
  G.hide = null;
  G.touchHide = false;
}
// where the turkey is drawn: behind its spot while hiding, on the track otherwise
function turkeyDrawX(){
  const t = G.turkey;
  if (G.hide) return G.hide.spot.x + G.hide.spot.w / 2 - 10;
  return t.x;
}
function doJump(){
  const t = G.turkey;
  if (G.hide) leaveHide();
  if (t.slide > 0) t.slide = 0;
  if (t.onGround || t.jumps < 2){
    t.vy = -880;
    t.onGround = false;
    t.jumps++;
    t.squash = -0.12;
    sfx.jump();
    for (let i = 0; i < 6; i++) G.dust.push({ x: t.x - 10 + rand(-8, 8), y: GROUND_Y + 4, vx: rand(-40, 10), vy: rand(-60, -10), life: 0.4, max: 0.4, r: rand(3, 6) });
  }
}
function doSlide(){
  const t = G.turkey;
  if (!t.onGround) { t.vy = 900; return; } // fast fall
  t.slide = 1; t.slideT = 0.55;
  sfx.click();
}

/* ============================================================
   GAME LOGIC
   ============================================================ */
G.stageToast = 0; G.stageToastTxt = '';
let lastStage = 0;

function spawnObstacle(){
  const d = DIFF[settings.difficulty];
  const r = rnd();
  let type;
  if (stage() === 2){
    // kitchen: ovens to jump, carving knives to slide under
    if (r < 0.32) type = 'oven';
    else if (r < 0.62) type = 'knife';
    else if (r < 0.80) type = 'fence';
    else type = 'pumpkin';
  } else {
    if (r < 0.30) type = 'fence';
    else if (r < 0.55) type = 'pumpkin';
    else if (r < 0.75) type = 'hay';
    else type = 'branch';
  }
  const sizes = { fence:{w:64,h:52}, pumpkin:{w:56,h:48}, hay:{w:72,h:58}, branch:{w:110,h:92}, oven:{w:84,h:96}, knife:{w:110,h:92} };
  const s = sizes[type];
  G.obstacles.push({ type, x: W + 60, y: GROUND_Y, w: s.w, h: s.h, passed:false });
  // foxes appear more as you run further
  if (rnd() < d.foxChance + G.dist / 6000){
    G.foes.push({ x: W + 160, y: GROUND_Y, w: 76, h: 52 });
  }
  G.spawnTimer = rand(d.gapMin, d.gapMax) / G.speed * rand(0.9, 1.25);
}

function spawnItems(){
  const r = rnd();
  if (r < 0.55){
    // line of corn on the ground
    const n = randi(3, 5);
    const x0 = W + 80;
    for (let i = 0; i < n; i++) G.items.push({ kind:'corn', x: x0 + i * 52, y: GROUND_Y - 26 });
  } else if (r < 0.85){
    // arc of corn over a jump
    const x0 = W + 80;
    for (let i = 0; i < 5; i++){
      const a = (i / 4) * Math.PI;
      G.items.push({ kind:'corn', x: x0 + i * 56, y: GROUND_Y - 60 - Math.sin(a) * 110 });
    }
  } else {
    G.items.push({ kind:'acorn', x: W + 80, y: GROUND_Y - 150 });
  }
  G.itemTimer = rand(1.6, 3.2);
}

function turkeyBox(){
  const t = G.turkey;
  const cx = turkeyDrawX();
  if (t.slide > 0) return { x: cx - 30, y: t.y - 32, w: 62, h: 32 };
  return { x: cx - 24, y: t.y - 72, w: 54, h: 72 };
}
function hitTest(a, b){
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/* ---------- hiding: duck behind a hay bale (farm/meadow) or an oven (kitchen) ---------- */
function nearHideSpot(){
  // a spot counts while its left edge is still ahead of the turkey's beak,
  // so on leaving the hide there is always room to jump it
  const t = G.turkey;
  if (!t || !t.onGround) return null;
  for (const o of G.obstacles){
    if (o.type !== 'hay' && o.type !== 'oven') continue;
    if (o.x >= t.x + 30 && o.x <= t.x + 180 && o.x + o.w > t.x) return o;
  }
  return null;
}

function hurt(fromX){
  if (G.inv > 0) return;
  if (G.hide) leaveHide(); // a hit blows your cover
  G.hearts--;
  G.inv = 1.6; G.flash = 1; G.shake = 0.5;
  if (G.farmer) G.farmer.gap = clamp(G.farmer.gap - 90, 40, 340); // the farmer lunges closer
  sfx.hit();
  G.floaters.push({ x: G.turkey.x, y: G.turkey.y - 100, txt:'OUCH!', life:0.9, max:0.9, color:'#ff6b4a' });
  if (G.hearts <= 0) endRun(false);
}

function endRun(won){
  G.hide = null; G.touchHide = false;
  if (won){
    G.state = 'win';
    sfx.win();
  } else {
    G.state = 'gameover';
    if (G.farmer) G.farmer.gap = 46; // he catches the turkey
    sfx.caught();
  }
  if (G.score > settings.best){
    settings.best = G.score;
    store.set('best', settings.best);
    G.newBest = true;
  }
}

function update(dt){
  const t = G.turkey;
  G.runT += dt;

  // --- HIDING: hold ↓ near a hay bale / oven, the run freezes ---
  const hideSpot = nearHideSpot();
  const wantHide = (keys['ArrowDown'] || keys['KeyS'] || G.touchHide) && t.onGround && hideSpot;
  if (wantHide && !G.hide){
    G.hide = { spot: hideSpot, t: 0, lost: false };
    t.slide = 0; t.slideT = 0;
    G.hideUsed = true;
    sfx.hide();
  }
  if (!wantHide && G.hide) leaveHide();
  if (G.hide){
    G.hide.t += dt;
    // the farmer loses the trail: he stops, searches, and the gap grows back
    if (G.farmer){
      G.farmer.searching = true;
      G.farmer.phase += dt * 3;
      G.farmer.gap = clamp(G.farmer.gap + HIDE_GAP_RATE * dt, 40, HIDE_GAP_MAX);
      if (G.farmer.gap >= HIDE_GAP_MAX && !G.hide.lost){
        G.hide.lost = true;
        G.floaters.push({ x: turkeyDrawX(), y: t.y - 120, txt:'HE LOST YOU!', life:1.2, max:1.2, color:'#7ac74f' });
        sfx.acorn();
      }
    }
    // foxes still hunt while you hide — a fox can still find you
    for (const f of G.foes){
      f.x -= 150 * dt;
      if (G.inv <= 0 && hitTest(turkeyBox(), { x: f.x - 34, y: f.y - 48, w: 66, h: 48 })){ hurt(f.x); f.x = -9999; }
    }
    G.foes = G.foes.filter(f => f.x > -120);
    // timers and particles tick on; the world itself stays frozen
    if (G.inv > 0) G.inv -= dt;
    if (G.flash > 0) G.flash -= dt * 2.2;
    if (G.shake > 0) G.shake -= dt;
    if (G.stageToast > 0) G.stageToast -= dt;
    for (const d of G.dust){ d.x += d.vx * dt; d.y += d.vy * dt; d.life -= dt; }
    G.dust = G.dust.filter(d => d.life > 0);
    for (const fl of G.floaters){ fl.y -= 42 * dt; fl.life -= dt; }
    G.floaters = G.floaters.filter(fl => fl.life > 0);
    t.runPhase += dt * 2; // crouched, breathing — not running
    return; // no distance, no score, no spawns, no obstacle movement
  }
  if (G.farmer) G.farmer.searching = false;

  // speed ramps with distance
  const base = DIFF[settings.difficulty].speed;
  G.speed = Math.min(base + G.dist * 0.14, base + 230);
  G.dist += G.speed * dt * 0.05;
  G.score = Math.floor(G.dist) * 2 + G.corn * 10 + G.acorns * 50;

  // stage toasts
  const st = stage();
  if (st !== lastStage){
    lastStage = st;
    G.stageToast = 2.6;
    G.stageToastTxt = st === 1 ? 'THE MEADOW  —  FASTER!'
      : st === 2 ? 'THE KITCHEN  —  DODGE THE OVEN!'
      : 'THE FOREST EDGE  —  ALMOST THERE!';
    if (st === 2) sfx.acorn();
  }
  // farmer: falls behind when you score, lunges when you get hit
  if (G.farmer){
    G.farmer.phase += dt * 11;
    G.farmer.gap = clamp(G.farmer.gap + (200 - G.farmer.gap) * dt * 0.12, 40, 340);
    if (G.farmer.gap < 80 && G.spotted <= 0){ G.spotted = 0.9; sfx.warn(); }
    if (G.spotted > 0) G.spotted -= dt;
  }
  if (G.stageToast > 0) G.stageToast -= dt;
  if (G.flash > 0) G.flash -= dt * 2.2;
  if (G.shake > 0) G.shake -= dt;
  if (G.inv > 0) G.inv -= dt;

  // turkey physics
  t.vy += 2600 * dt;
  t.y += t.vy * dt;
  if (t.y >= GROUND_Y){ t.y = GROUND_Y; t.vy = 0; if (!t.onGround){ t.squash = 0.18; } t.onGround = true; t.jumps = 0; }
  if (t.slideT > 0){ t.slideT -= dt; if (t.slideT <= 0) t.slide = 0; }
  t.runPhase += dt * (G.speed / 42);
  t.squash *= Math.pow(0.001, dt); // spring back
  t.tilt = clamp(t.vy / 2400, -0.25, 0.3);

  // dust while running
  if (t.onGround && rnd() < 0.35){
    G.dust.push({ x: t.x - 26, y: GROUND_Y + 2, vx: rand(-70, -20), vy: rand(-40, -5), life: 0.35, max: 0.35, r: rand(2, 5) });
  }

  // spawns
  G.spawnTimer -= dt;
  if (G.spawnTimer <= 0) spawnObstacle();
  G.itemTimer -= dt;
  if (G.itemTimer <= 0) spawnItems();

  // move world
  const tb = turkeyBox();
  for (const o of G.obstacles){
    o.x -= G.speed * dt;
    if (!o.passed && o.x + o.w < t.x){ o.passed = true; G.score += 5; if (G.farmer) G.farmer.gap = clamp(G.farmer.gap + 26, 40, 340); }
    if (G.inv <= 0){
      let hb;
      if (o.type === 'branch' || o.type === 'knife') hb = { x: o.x - 6, y: o.y - o.h, w: o.w + 12, h: 26 };
      else hb = { x: o.x + 4, y: o.y - o.h + 6, w: o.w - 8, h: o.h - 6 };
      if (hitTest(tb, hb)){ hurt(o.x); o.x = -9999; }
    }
  }
  G.obstacles = G.obstacles.filter(o => o.x + o.w > -80);
  for (const f of G.foes){
    f.x -= (G.speed + 150) * dt;
    if (G.inv <= 0 && hitTest(tb, { x: f.x - 34, y: f.y - 48, w: 66, h: 48 })){ hurt(f.x); f.x = -9999; }
  }
  G.foes = G.foes.filter(f => f.x > -120);
  for (const it of G.items){
    it.x -= G.speed * dt;
    if (!it.taken && Math.abs(it.x - t.x) < 46 && Math.abs((it.y) - (t.y - 40)) < 58){
      it.taken = true;
      if (it.kind === 'corn'){ G.corn++; if (G.farmer) G.farmer.gap = clamp(G.farmer.gap + 8, 40, 340); G.floaters.push({ x: t.x + 10, y: t.y - 96, txt:'+10', life:0.8, max:0.8, color:'#ffd76a' }); sfx.coin(); }
      else { G.acorns++; G.floaters.push({ x: t.x + 10, y: t.y - 96, txt:'+50 GOLDEN!', life:1.0, max:1.0, color:'#ffe98a' }); sfx.acorn(); }
    }
  }
  G.items = G.items.filter(it => !it.taken && it.x > -40);
  for (const d of G.dust){ d.x += d.vx * dt; d.y += d.vy * dt; d.life -= dt; }
  G.dust = G.dust.filter(d => d.life > 0);
  for (const f of G.floaters){ f.y -= 42 * dt; f.life -= dt; }
  G.floaters = G.floaters.filter(f => f.life > 0);

  if (G.dist >= GOAL_M) endRun(true);
}

/* ============================================================
   SCREENS
   ============================================================ */
function drawPlaying(){
  // entities
  for (const it of G.items) drawItem(it);
  if (G.hide) drawTurkey(); // hidden: turkey first, so the spot covers it
  for (const o of G.obstacles) drawObstacle(o);
  if (G.hide) drawObstacle(G.hide.spot); // re-draw the spot over the turkey
  for (const f of G.foes) drawFox(f);
  // dust
  for (const d of G.dust){
    ctx.save(); ctx.globalAlpha = clamp(d.life / d.max, 0, 1) * 0.5;
    ctx.fillStyle = '#d8b48a'; ellipse(d.x, d.y, d.r, d.r * 0.7); ctx.restore();
  }
  drawFarmer();
  if (!G.hide) drawTurkey();
  // hide hint: first time a spot is near, teach the move
  if (!G.hide && !G.hideUsed && G.state === 'playing'){
    const spot = nearHideSpot();
    if (spot){
      ctx.save(); ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(43,26,14,0.75)';
      rr(spot.x + spot.w / 2 - 100, GROUND_Y - spot.h - 46, 200, 34, 17); ctx.fill();
      ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 17px "Trebuchet MS", sans-serif';
      ctx.fillText('HOLD ↓ TO HIDE', spot.x + spot.w / 2, GROUND_Y - spot.h - 28);
      ctx.restore();
    }
  }
  // hidden label over the spot
  if (G.hide){
    ctx.save(); ctx.textAlign = 'center';
    ctx.fillStyle = '#7ac74f'; ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
    ctx.fillText('HIDDEN', G.hide.spot.x + G.hide.spot.w / 2, GROUND_Y - G.hide.spot.h - 28);
    ctx.restore();
  }
  drawHUD();
  // touch controls (only on touch devices)
  if (isTouch() && G.state === 'playing'){
    ctx.save(); ctx.globalAlpha = 0.5;
    ctx.fillStyle = 'rgba(43,26,14,0.6)';
    rr(24, H - 96, 120, 72, 16); ctx.fill();
    rr(W - 144, H - 96, 120, 72, 16); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 20px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('SLIDE', 84, H - 58);
    ctx.fillText('JUMP', W - 84, H - 58);
    ctx.restore();
    CLICKABLES.push({ x: 24, y: H - 96, w: 120, h: 72, fn: doSlide });
    CLICKABLES.push({ x: W - 144, y: H - 96, w: 120, h: 72, fn: doJump });
  }
}

function drawMenu(){
  // demo turkey running in place, centre-left, slightly enlarged
  if (!G.turkey) G.turkey = resetTurkey();
  G.turkey.x = 300; G.turkey.y = GROUND_Y; G.turkey.runPhase += 0.16;
  ctx.save();
  ctx.translate(300, GROUND_Y); ctx.scale(1.25, 1.25); ctx.translate(-300, -GROUND_Y);
  drawTurkey();
  ctx.restore();

  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  // title
  ctx.save();
  ctx.shadowColor = 'rgba(90,40,0,0.45)'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 5;
  ctx.fillStyle = '#fff'; ctx.font = 'bold 92px "Trebuchet MS", sans-serif';
  ctx.fillText('TURKEY ESCAPE', W / 2, 132);
  ctx.restore();
  ctx.fillStyle = '#7a2d12'; ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
  ctx.fillText('—  the great autumn run  —', W / 2, 196);
  ctx.fillStyle = '#5a2d12'; ctx.font = 'bold 21px "Trebuchet MS", sans-serif';
  ctx.fillText('Outrun the farmer. Dodge the oven, the knives and the fox!', W / 2, 236);

  if (settings.best > 0){
    ctx.fillStyle = '#7a2d12'; ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
    ctx.fillText('BEST SCORE  ' + settings.best, W / 2, 276);
  }

  // PLAY button
  drawButton(W / 2 - 130, 320, 260, 72, '▶  PLAY', ()=>{ newRun(); sfx.jump(); }, { primary:true, fontSize:32 });

  // difficulty selector
  ctx.fillStyle = '#5a2d12'; ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
  ctx.fillText('DIFFICULTY', W / 2, 436);
  const diffs = ['easy', 'normal', 'hard'];
  diffs.forEach((d, i)=>{
    const bx = W / 2 - 210 + i * 145;
    const sel = settings.difficulty === d;
    ctx.save();
    ctx.fillStyle = sel ? '#e8452c' : 'rgba(43,26,14,0.7)';
    rr(bx, 456, 130, 46, 12); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    ctx.fillText(DIFF[d].label, bx + 65, 480);
    ctx.restore();
    CLICKABLES.push({ x: bx, y: 456, w: 130, h: 46, fn: ()=>{ settings.difficulty = d; store.set('difficulty', d); sfx.click(); } });
  });

  // sound toggle + how to play
  drawButton(W / 2 - 210, 522, 200, 46, settings.sound ? 'SOUND: ON' : 'SOUND: OFF', ()=>toggleMute(), { fontSize:19 });
  drawButton(W / 2 + 10, 522, 200, 46, G.showHelp ? 'HIDE HELP' : 'HOW TO PLAY', ()=>{ G.showHelp = !G.showHelp; sfx.click(); }, { fontSize:19 });

  if (G.showHelp){
    drawPanel(W / 2 - 330, 572, 660, 128, 0.8);
    ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 19px "Trebuchet MS", sans-serif';
    ctx.fillText('SPACE / ↑ / TAP RIGHT — jump (twice in the air!)', W / 2, 600);
    ctx.fillText('↓ / TAP LEFT — slide under branches  ·  P — pause  ·  M — mute', W / 2, 628);
    ctx.fillText('HOLD ↓ near a hay bale or oven — HIDE! The farmer searches', W / 2, 656);
    ctx.fillText('Corn +10 · Golden acorn +50 · 3 hearts · Oven: jump! Knife: slide!', W / 2, 684);
  } else {
    ctx.fillStyle = 'rgba(90,45,18,0.85)'; ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
    ctx.fillText('SPACE jump  ·  ↓ slide / hold ↓ near hay to hide  ·  P pause  ·  M mute', W / 2, 636);
  }
}

function drawPaused(){
  drawPlaying();
  ctx.fillStyle = 'rgba(43,26,14,0.45)'; ctx.fillRect(0, 0, W, H);
  drawPanel(W / 2 - 240, 170, 480, 380, 0.88);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff'; ctx.font = 'bold 52px "Trebuchet MS", sans-serif';
  ctx.fillText('PAUSED', W / 2, 228);
  ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
  ctx.fillText('Score ' + G.score + '   ·   ' + Math.floor(G.dist) + ' m', W / 2, 282);
  drawButton(W / 2 - 140, 316, 280, 56, '▶  RESUME', ()=>{ G.state = 'playing'; sfx.click(); }, { primary:true, fontSize:24 });
  drawButton(W / 2 - 140, 384, 280, 56, '↻  RESTART', ()=>{ newRun(); sfx.click(); }, { fontSize:22 });
  drawButton(W / 2 - 140, 452, 280, 56, settings.sound ? 'SOUND: ON' : 'SOUND: OFF', ()=>toggleMute(), { fontSize:22 });
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
  ctx.fillText('SPACE jump  ·  ↓ slide  ·  hold ↓ near hay / oven to HIDE  ·  P resume', W / 2, 524);
}

function drawEnd(won){
  // keep the field visible behind the panel
  drawPlaying();
  ctx.fillStyle = 'rgba(43,26,14,0.5)'; ctx.fillRect(0, 0, W, H);
  drawPanel(W / 2 - 280, 120, 560, 470, 0.9);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (won){
    ctx.fillStyle = '#7ac74f'; ctx.font = 'bold 58px "Trebuchet MS", sans-serif';
    ctx.fillText('YOU ESCAPED!', W / 2, 178);
    ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
    ctx.fillText('The turkey made it to the Safe Forest!', W / 2, 224);
  } else {
    ctx.fillStyle = '#ff6b4a'; ctx.font = 'bold 58px "Trebuchet MS", sans-serif';
    ctx.fillText('CAUGHT!', W / 2, 178);
    ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
    ctx.fillText('The farmer got you at ' + Math.floor(G.dist) + ' m…', W / 2, 224);
  }
  ctx.fillStyle = '#fff'; ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
  ctx.fillText('SCORE  ' + G.score, W / 2, 286);
  if (G.newBest){
    ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
    ctx.fillText('★ NEW BEST! ★', W / 2, 326);
  }
  ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 21px "Trebuchet MS", sans-serif';
  ctx.fillText('Distance ' + Math.floor(G.dist) + ' m   ·   Corn ' + G.corn + '   ·   Time ' + G.runT.toFixed(1) + ' s', W / 2, 368);
  ctx.fillText('Best ' + settings.best, W / 2, 402);
  drawButton(W / 2 - 150, 436, 300, 60, '↻  PLAY AGAIN', ()=>{ newRun(); sfx.jump(); }, { primary:true, fontSize:26 });
  drawButton(W / 2 - 150, 508, 300, 52, 'MENU', ()=>{ G.state = 'menu'; sfx.click(); }, { fontSize:22 });
}

/* ============================================================
   MAIN LOOP
   ============================================================ */
let lastT = 0;
function frame(now){
  requestAnimationFrame(frame);
  const dt = Math.min((now - lastT) / 1000 || 0.016, 0.05);
  lastT = now;
  G.t += dt;
  CLICKABLES.length = 0;

  ctx.save();
  if (G.shake > 0) ctx.translate(rand(-1, 1) * G.shake * 10, rand(-1, 1) * G.shake * 8);

  if (G.state === 'playing' && !G.frozen) update(dt);
  drawBackground(dt);
  if (G.state === 'menu') drawMenu();
  else if (G.state === 'paused') drawPaused();
  else if (G.state === 'gameover') drawEnd(false);
  else if (G.state === 'win') drawEnd(true);
  else drawPlaying();
  ctx.restore();
}

/* ============================================================
   SCREENSHOT HOOKS (?shot=menu|play|pause|gameover|win)
   ============================================================ */
function applyShot(){
  const q = new URLSearchParams(location.search);
  const shot = q.get('shot');
  if (!shot) return;
  srand(42);
  if (shot === 'play'){
    newRun();
    G.frozen = true; // hold the scene still for the screenshot
    G.dist = 880; G.corn = 12; G.acorns = 1; G.runT = 31.2;
    G.score = Math.floor(G.dist) * 2 + G.corn * 10 + G.acorns * 50;
    // the turkey hides behind the oven while the farmer searches ('?')
    G.obstacles = [
      { type:'oven', x: 260, y: GROUND_Y, w: 84, h: 96, passed:false },
      { type:'knife', x: 950, y: GROUND_Y, w: 110, h: 92, passed:false }
    ];
    G.foes = [ { x: 1180, y: GROUND_Y, w: 76, h: 52 } ];
    G.items = [
      { kind:'corn', x: 480, y: GROUND_Y - 26 },
      { kind:'corn', x: 532, y: GROUND_Y - 26 },
      { kind:'corn', x: 584, y: GROUND_Y - 26 },
      { kind:'corn', x: 900, y: GROUND_Y - 170 },
      { kind:'acorn', x: 660, y: GROUND_Y - 150 }
    ];
    G.turkey.y = GROUND_Y; G.turkey.vy = 0; G.turkey.onGround = true; G.turkey.jumps = 0;
    G.hide = { spot: G.obstacles[0], t: 1.5, lost: false }; // drawn behind the oven
    G.hideUsed = true; // no hint bubble in the shot
    G.farmer = { gap: 120, phase: 0, warn: 0, searching: true };
    G.stageToast = 2.6; G.stageToastTxt = 'THE KITCHEN  —  DODGE THE OVEN!'; lastStage = 2;
  } else if (shot === 'pause'){
    newRun();
    G.dist = 320; G.corn = 7; G.runT = 15.4;
    G.score = Math.floor(G.dist) * 2 + G.corn * 10;
    G.obstacles = [ { type:'hay', x: 820, y: GROUND_Y, w: 72, h: 58, passed:false } ];
    G.state = 'paused';
  } else if (shot === 'gameover'){
    newRun();
    G.dist = 512; G.corn = 23; G.runT = 26.8;
    G.score = 1280; G.hearts = 0; G.newBest = false;
    settings.best = 1280;
    G.state = 'gameover';
  } else if (shot === 'win'){
    newRun();
    G.dist = GOAL_M; G.corn = 38; G.acorns = 3; G.runT = 58.4;
    G.score = 3120; G.newBest = true;
    settings.best = 3120;
    G.state = 'win';
  }
  // menu is the default
}

/* ---------- boot ---------- */
seedScenery();
G.turkey = resetTurkey();
applyShot();
window.__game = G; // debug / test hook
requestAnimationFrame(frame);
