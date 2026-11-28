// Turkey Escape — art: every hand-drawn Canvas 2D sprite and screen.
// One job: draw the turkey, the farmer, the kitchen, the HUD and the menus.
"use strict";
/* ============================================================
   DRAWING
   ============================================================ */
function rr(x, y, w, h, r){
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function ellipse(x, y, rx, ry, rot){
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2);
  ctx.fill();
}

/* ---------- stage palette by distance ---------- */
function stage(){
  if (G.dist < 400) return 0;      // farmyard
  if (G.dist < 800) return 1;      // meadow
  if (G.dist < 1000) return 2;     // kitchen — ovens and carving knives
  return 3;                        // forest sprint to safety
}
const STAGE_NAMES = ['THE FARMYARD', 'THE MEADOW', 'THE KITCHEN', 'THE FOREST EDGE'];
const SKIES = [
  { top:'#ffd98e', mid:'#ffb35c', low:'#ff9e57', sun:'#fff3c4' },
  { top:'#ffe9a8', mid:'#ffc46b', low:'#ffab5e', sun:'#fff6cf' },
  { top:'#f7b95c', mid:'#e88a3a', low:'#c96a24', sun:'#ffe9a8' },
  { top:'#cfe8d8', mid:'#a8d8b0', low:'#8ec48f', sun:'#fffbe8' }
];

function drawBackground(dt){
  const st = SKIES[stage()];
  const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  g.addColorStop(0, st.top); g.addColorStop(0.6, st.mid); g.addColorStop(1, st.low);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, GROUND_Y + 2);

  // sun
  ctx.fillStyle = st.sun;
  ellipse(1090, 108, 46, 46);
  ctx.fillStyle = 'rgba(255,243,196,0.35)';
  ellipse(1090, 108, 66, 66);

  // clouds (slow parallax)
  ctx.fillStyle = 'rgba(255,250,235,0.9)';
  for (const c of G.clouds){
    c.x -= c.v * dt * (G.state === 'playing' ? 1 : 0.3);
    if (c.x < -120) { c.x = W + 80; c.y = rand(40, 190); }
    ellipse(c.x, c.y, 52 * c.s, 20 * c.s);
    ellipse(c.x - 34 * c.s, c.y + 8 * c.s, 34 * c.s, 15 * c.s);
    ellipse(c.x + 36 * c.s, c.y + 9 * c.s, 36 * c.s, 15 * c.s);
  }

  // far hills
  ctx.fillStyle = stage() === 3 ? '#7fae7e' : '#d98a3d';
  ctx.beginPath(); ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, GROUND_Y - 46 - Math.sin((x * 0.004) + 1.2) * 26);
  ctx.lineTo(W, GROUND_Y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = stage() === 3 ? '#6b9e6e' : '#c97a33';
  ctx.beginPath(); ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, GROUND_Y - 22 - Math.sin((x * 0.006) + 4.0) * 18);
  ctx.lineTo(W, GROUND_Y); ctx.closePath(); ctx.fill();

  // kitchen backdrop: the farmhouse oven and table loom behind the run
  if (stage() === 2){
    ctx.fillStyle = '#7a3f1c';
    ctx.fillRect(880, GROUND_Y - 210, 220, 210);
    ctx.fillStyle = '#3a2412';
    ctx.fillRect(880, GROUND_Y - 210, 220, 14);
    ctx.fillStyle = '#ff9e2e';
    rr(930, GROUND_Y - 150, 120, 90, 10); ctx.fill();
    ctx.fillStyle = '#5a2410';
    ctx.fillRect(950, GROUND_Y - 130, 80, 50);
    ctx.fillStyle = '#ffd76a';
    for (let i = 0; i < 3; i++) ellipse(965 + i * 25, GROUND_Y - 105, 6, 6);
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(120, GROUND_Y - 90, 260, 16);
    ctx.fillRect(140, GROUND_Y - 74, 14, 74);
    ctx.fillRect(340, GROUND_Y - 74, 14, 74);
  }

  // far trees (parallax 0.25x)
  const vFar = G.speed * 0.25 * dt * (G.state === 'playing' ? 1 : 0);
  for (const tr of G.treesFar){
    tr.x -= vFar;
    if (tr.x < -60) { tr.x = W + 40; tr.h = rand(90, 170); }
    drawTree(tr.x, GROUND_Y, tr.h, tr.c, 0.75);
  }
  // near trees (parallax 0.5x)
  const vNear = G.speed * 0.5 * dt * (G.state === 'playing' ? 1 : 0);
  for (const tr of G.treesNear){
    tr.x -= vNear;
    if (tr.x < -90) { tr.x = W + 60; tr.h = rand(130, 210); }
    drawTree(tr.x, GROUND_Y, tr.h, tr.c, 1);
  }

  // ground
  ctx.fillStyle = '#8a5a2b'; ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  ctx.fillStyle = '#7a4c22'; ctx.fillRect(0, GROUND_Y, W, 6);
  ctx.fillStyle = '#a06a35';
  for (let x = 0; x < W; x += 46){
    const off = (G.state === 'playing') ? (G.dist * 8 % 46) : 0;
    ellipse(x - off + 10, GROUND_Y + 34, 12, 4);
    ellipse(x - off + 30, GROUND_Y + 62, 10, 3.5);
  }
  // grass tufts on the ground line
  ctx.strokeStyle = '#6f9a3a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let x = 8; x < W; x += 74){
    const off = (G.state === 'playing') ? (G.dist * 8 % 74) : 0;
    const gx = x - off;
    ctx.beginPath();
    ctx.moveTo(gx, GROUND_Y + 2); ctx.lineTo(gx - 5, GROUND_Y - 12);
    ctx.moveTo(gx + 4, GROUND_Y + 2); ctx.lineTo(gx + 6, GROUND_Y - 14);
    ctx.moveTo(gx + 9, GROUND_Y + 2); ctx.lineTo(gx + 13, GROUND_Y - 10);
    ctx.stroke();
  }
  // falling leaves
  for (const lf of G.leaves){
    lf.y += lf.vy * dt; lf.x += lf.vx * dt + Math.sin(G.t * 2 + lf.rot) * 12 * dt; lf.rot += lf.vr * dt;
    if (lf.y > H) { lf.y = -10; lf.x = rand(0, W); }
    if (lf.x < -10) lf.x = W + 5;
    ctx.save(); ctx.translate(lf.x, lf.y); ctx.rotate(lf.rot);
    ctx.fillStyle = lf.c; ellipse(0, 0, lf.s, lf.s * 0.55);
    ctx.restore();
  }
}

function drawTree(x, baseY, h, color, s){
  const w = 26 * s;
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(x - w * 0.16, baseY - h * 0.45, w * 0.32, h * 0.45);
  ctx.fillStyle = color;
  ellipse(x, baseY - h * 0.62, w * 1.15, h * 0.42, 0);
  ellipse(x - w * 0.7, baseY - h * 0.42, w * 0.7, h * 0.26, -0.3);
  ellipse(x + w * 0.7, baseY - h * 0.42, w * 0.7, h * 0.26, 0.3);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ellipse(x - w * 0.3, baseY - h * 0.72, w * 0.5, h * 0.16, -0.2);
}

/* ---------- the turkey ---------- */
function drawTurkey(){
  const t = G.turkey;
  if (!t) return;
  const bob = t.onGround ? Math.sin(t.runPhase) * 3 : 0;
  const sliding = t.slide > 0;
  ctx.save();
  ctx.translate(turkeyDrawX(), t.y + bob);
  if (G.inv > 0 && Math.floor(G.t * 14) % 2 === 0) ctx.globalAlpha = 0.35;
  const sq = 1 + t.squash;
  ctx.scale(1 / Math.sqrt(sq), sq);

  if (G.hide){
    // crouched behind the spot: low body, tail tucked, head peeking out
    ctx.rotate(-0.06);
    ctx.fillStyle = '#8b5a2b'; ellipse(0, -14, 32, 13);
    ctx.fillStyle = '#a06a35'; ellipse(-2, -18, 22, 9);
    drawTailFan(-28, -16, 0.75, -0.3);
    drawHead(28, -24, 0.9);
    // feet tucked under
    ctx.strokeStyle = '#e8862e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-8, -4); ctx.lineTo(4, 2); ctx.moveTo(4, -4); ctx.lineTo(16, 2); ctx.stroke();
  } else if (sliding){
    // low slide pose: body stretched low, tail up
    ctx.rotate(-0.12);
    ctx.fillStyle = '#8b5a2b'; ellipse(0, -16, 34, 15);
    ctx.fillStyle = '#a06a35'; ellipse(-4, -20, 24, 10);
    drawTailFan(-30, -18, 0.9, -0.5);
    drawHead(30, -26, 1);
    // legs tucked
    ctx.strokeStyle = '#e8862e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(6, 2); ctx.moveTo(6, -4); ctx.lineTo(18, 2); ctx.stroke();
  } else {
    const flap = Math.sin(t.runPhase * 2) * 0.5;
    // tail fan
    drawTailFan(-26, -30, 1, flap * 0.3);
    // legs (running)
    const lp = Math.sin(t.runPhase * 2);
    ctx.strokeStyle = '#e8862e'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, -14); ctx.lineTo(-8 + lp * 12, 0);
    ctx.moveTo(8, -14); ctx.lineTo(8 - lp * 12, 0);
    ctx.stroke();
    // body
    ctx.fillStyle = '#8b5a2b'; ellipse(0, -30, 34, 26);
    ctx.fillStyle = '#a06a35'; ellipse(2, -26, 26, 18);
    ctx.fillStyle = '#c98d4e'; ellipse(6, -18, 18, 10);
    // wing (flaps)
    ctx.save(); ctx.translate(-4, -32); ctx.rotate(-0.5 + flap * 0.45);
    ctx.fillStyle = '#6b4423'; ellipse(-6, 0, 22, 11, -0.4);
    ctx.fillStyle = '#8b5a2b'; ellipse(-8, 2, 16, 8, -0.4);
    ctx.restore();
    // head
    drawHead(26, -56, 1);
  }
  ctx.restore();
}

function drawTailFan(x, y, s, sway){
  ctx.save(); ctx.translate(x, y); ctx.rotate(sway);
  const cols = ['#b85c28', '#d97a35', '#8b5a2b', '#e8912d', '#a8542a'];
  for (let i = -2; i <= 2; i++){
    const ang = i * 0.42;
    ctx.save(); ctx.rotate(ang - 1.5708 + 1.5708 * 0 + 0); // fan upward
    ctx.rotate(0);
    ctx.fillStyle = cols[i + 2];
    ctx.save(); ctx.rotate(ang); ctx.translate(0, -26 * s);
    ellipse(0, 0, 9 * s, 26 * s);
    ctx.fillStyle = '#e8b96a'; ellipse(0, -15 * s, 3.5 * s, 7 * s);
    ctx.restore(); ctx.restore();
  }
  ctx.restore();
}

function drawHead(x, y, s){
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // neck
  ctx.fillStyle = '#a06a35';
  ctx.fillRect(-7, 0, 14, 14);
  // head
  ctx.fillStyle = '#d98a5f'; ellipse(0, -4, 13, 12);
  // beak
  ctx.fillStyle = '#f2a541';
  ctx.beginPath(); ctx.moveTo(8, -8); ctx.lineTo(24, -2); ctx.lineTo(8, 2); ctx.closePath(); ctx.fill();
  // wattle
  ctx.fillStyle = '#d43d2a';
  ellipse(6, 6, 5, 8, 0.3);
  // eye
  ctx.fillStyle = '#fff'; ellipse(3, -8, 4.5, 4.5);
  ctx.fillStyle = '#222'; ellipse(4, -8, 2.4, 2.4);
  // little feather tuft
  ctx.strokeStyle = '#8b5a2b'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(-4, -14); ctx.lineTo(-8, -22); ctx.moveTo(0, -15); ctx.lineTo(0, -24); ctx.moveTo(4, -14); ctx.lineTo(8, -22); ctx.stroke();
  ctx.restore();
}

/* ---------- obstacles / fox / items ---------- */
function drawObstacle(o){
  ctx.save();
  if (o.type === 'fence'){
    ctx.fillStyle = '#7a4a22';
    ctx.fillRect(o.x, o.y - o.h, 8, o.h);
    ctx.fillRect(o.x + o.w - 8, o.y - o.h, 8, o.h);
    ctx.fillStyle = '#96622f';
    ctx.fillRect(o.x - 4, o.y - o.h + 8, o.w + 8, 10);
    ctx.fillRect(o.x - 4, o.y - o.h + 30, o.w + 8, 10);
    ctx.fillStyle = '#b98a4e';
    ctx.fillRect(o.x - 4, o.y - o.h + 8, o.w + 8, 3);
  } else if (o.type === 'pumpkin'){
    ctx.fillStyle = '#e87a1e';
    ellipse(o.x + o.w / 2, o.y - o.h / 2, o.w / 2, o.h / 2);
    ctx.strokeStyle = '#c25e10'; ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++){
      ctx.beginPath(); ctx.ellipse(o.x + o.w / 2 + i * 12, o.y - o.h / 2, 10, o.h / 2 - 4, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.strokeStyle = '#4a7a2a'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(o.x + o.w / 2, o.y - o.h + 2); ctx.quadraticCurveTo(o.x + o.w / 2 + 8, o.y - o.h - 10, o.x + o.w / 2 + 14, o.y - o.h - 6); ctx.stroke();
  } else if (o.type === 'hay'){
    ctx.fillStyle = '#e8b93c';
    ctx.beginPath(); ctx.ellipse(o.x + o.w / 2, o.y - o.h / 2, o.w / 2, o.h / 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c79a26'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(o.x + o.w / 2, o.y - o.h / 2, o.w / 2 - 10, o.h / 2 - 8, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(o.x + o.w / 2, o.y - o.h / 2, o.w / 2 - 20, o.h / 2 - 15, 0, 0, Math.PI * 2); ctx.stroke();
  } else if (o.type === 'oven'){
    // the farmhouse oven — JUMP over it
    ctx.fillStyle = '#5a3a1e';
    ctx.fillRect(o.x - 4, o.y - o.h, o.w + 8, 10);
    ctx.fillStyle = '#7a4a22';
    rr(o.x, o.y - o.h, o.w, o.h, 8); ctx.fill();
    ctx.fillStyle = '#2e1a0c';
    rr(o.x + 12, o.y - o.h + 34, o.w - 24, o.h - 46, 6); ctx.fill();
    ctx.fillStyle = '#ff8c1a';
    rr(o.x + 20, o.y - o.h + 42, o.w - 40, o.h - 62, 4); ctx.fill();
    ctx.fillStyle = '#ffd76a';
    for (let i = 0; i < 3; i++) ellipse(o.x + 26 + i * 20, o.y - o.h + 62, 5, 5);
    ctx.fillStyle = '#3a2412';
    for (let i = 0; i < 3; i++) ellipse(o.x + 22 + i * 22, o.y - o.h + 12, 6, 6);
    // heat shimmer: warning glow
    ctx.fillStyle = 'rgba(255,140,26,0.25)';
    ellipse(o.x + o.w / 2, o.y - o.h - 8, o.w / 2, 10);
  } else if (o.type === 'knife'){
    // the carving knife sweeps low — SLIDE under the blade
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(o.x - 6, o.y - o.h, 12, o.h);
    ctx.fillRect(o.x + o.w - 6, o.y - o.h, 12, o.h);
    // blade (the dangerous part, at head height)
    ctx.fillStyle = '#d8dee6';
    ctx.beginPath();
    ctx.moveTo(o.x - 10, o.y - o.h + 26);
    ctx.lineTo(o.x + o.w - 14, o.y - o.h + 26);
    ctx.lineTo(o.x + o.w + 16, o.y - o.h + 17);
    ctx.lineTo(o.x + o.w - 14, o.y - o.h + 8);
    ctx.lineTo(o.x - 2, o.y - o.h + 8);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillRect(o.x, o.y - o.h + 14, o.w, 3);
    // wooden handle
    ctx.fillStyle = '#5a3a1e';
    rr(o.x + o.w - 34, o.y - o.h + 26, 34, 12, 6); ctx.fill();
    // glint warning
    ctx.fillStyle = '#ffe98a';
    ellipse(o.x + o.w * 0.4, o.y - o.h + 17, 10, 3);
  } else if (o.type === 'branch'){
    // low hanging branch — SLIDE under it
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(o.x - 6, o.y - o.h, 12, o.h);
    ctx.fillRect(o.x + o.w - 6, o.y - o.h, 12, o.h);
    ctx.fillStyle = '#5a3a1e';
    rr(o.x - 10, o.y - o.h, o.w + 20, 26, 12); ctx.fill();
    ctx.fillStyle = '#7a9a3a';
    for (let i = 0; i < 7; i++){
      const lx = o.x + 8 + i * (o.w / 6);
      ellipse(lx, o.y - o.h + 12 + (i % 2) * 8, 16, 9, (i % 2 ? 0.4 : -0.4));
    }
    ctx.fillStyle = '#e8912d';
    ellipse(o.x + o.w * 0.3, o.y - o.h + 4, 6, 6);
    ellipse(o.x + o.w * 0.7, o.y - o.h + 8, 6, 6);
  }
  ctx.restore();
}

function drawFox(f){
  ctx.save();
  ctx.translate(f.x, f.y);
  const lp = Math.sin(G.t * 16) * 0.4;
  // tail
  ctx.fillStyle = '#e87a1e';
  ctx.save(); ctx.translate(26, -16); ctx.rotate(-0.5 + lp * 0.3);
  ellipse(14, 0, 22, 9); ctx.fillStyle = '#fff'; ellipse(32, 0, 7, 7); ctx.restore();
  // legs
  ctx.strokeStyle = '#8a4a1e'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-12, -12); ctx.lineTo(-12 + lp * 10, 0);
  ctx.moveTo(10, -12); ctx.lineTo(10 - lp * 10, 0);
  ctx.stroke();
  // body
  ctx.fillStyle = '#e87a1e'; ellipse(0, -22, 30, 14);
  // head
  ctx.fillStyle = '#e87a1e'; ellipse(-28, -34, 13, 11);
  ctx.fillStyle = '#e87a1e';
  ctx.beginPath(); ctx.moveTo(-38, -42); ctx.lineTo(-34, -56); ctx.lineTo(-28, -42); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-24, -42); ctx.lineTo(-20, -56); ctx.lineTo(-16, -42); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff'; ellipse(-30, -30, 6, 5);
  ctx.fillStyle = '#222'; ellipse(-33, -37, 2.2, 2.2);
  ctx.fillStyle = '#222'; ellipse(-40, -31, 3, 2.6);
  ctx.restore();
}

/* ---------- the farmer — chases the turkey, closes in on hits ---------- */
function drawFarmer(){
  const f = G.farmer;
  if (!f || (G.state !== 'playing' && G.state !== 'paused')) return;
  const t = G.turkey;
  const x = t.x - f.gap;
  if (x < -90) return;
  const y = GROUND_Y;
  const lp = Math.sin(f.phase) * 0.5;
  ctx.save();
  ctx.translate(x, y);
  // legs (running)
  ctx.strokeStyle = '#3a5a8a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -34); ctx.lineTo(-6 + lp * 16, 0);
  ctx.moveTo(8, -34); ctx.lineTo(8 - lp * 16, 0);
  ctx.stroke();
  // overalls + red shirt
  ctx.fillStyle = '#c23b2e'; rr(-18, -78, 38, 46, 8); ctx.fill();
  ctx.fillStyle = '#3a5a8a'; ctx.fillRect(-14, -46, 30, 14);
  // reaching arm toward the turkey
  ctx.strokeStyle = '#c23b2e'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(14, -66); ctx.lineTo(34 + Math.sin(f.phase * 0.5) * 6, -58); ctx.stroke();
  ctx.fillStyle = '#f2c99a'; ellipse(36 + Math.sin(f.phase * 0.5) * 6, -58, 6, 6);
  // head + straw hat
  ctx.fillStyle = '#f2c99a'; ellipse(0, -88, 13, 12);
  ctx.fillStyle = '#e8b93c';
  ctx.beginPath(); ctx.ellipse(0, -96, 24, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-13, -110, 26, 14);
  ctx.fillStyle = '#8a5a2b'; ctx.fillRect(-13, -100, 26, 4);
  // angry eyes + moustache
  ctx.fillStyle = '#222'; ellipse(-4, -90, 2, 2); ellipse(5, -90, 2, 2);
  ctx.fillStyle = '#5a3a1e'; rr(-8, -80, 16, 4, 2); ctx.fill();
  // '?' while he searches for a hidden turkey, '!' when he closes in
  if (f.searching){
    ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 34px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', 0, -132 - Math.sin(G.t * 5) * 4);
  } else if (f.gap < 80){
    ctx.fillStyle = '#ff2e2e'; ctx.font = 'bold 34px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', 0, -132 - Math.sin(G.t * 8) * 4);
  }
  ctx.restore();
}

function drawItem(it){
  ctx.save();
  const bobY = Math.sin(G.t * 4 + it.x * 0.01) * 4;
  if (it.kind === 'corn'){
    ctx.translate(it.x, it.y + bobY);
    ctx.rotate(Math.sin(G.t * 3 + it.x) * 0.15);
    ctx.fillStyle = '#f2c230';
    rr(-9, -18, 18, 34, 8); ctx.fill();
    ctx.fillStyle = '#d9a41e';
    for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) ellipse(-4 + c * 8, -11 + r * 8, 3, 3);
    ctx.fillStyle = '#5a8a2a';
    ctx.beginPath(); ctx.moveTo(-9, 12); ctx.lineTo(-16, 24); ctx.lineTo(-4, 16); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(9, 12); ctx.lineTo(16, 24); ctx.lineTo(4, 16); ctx.closePath(); ctx.fill();
  } else { // golden acorn
    ctx.translate(it.x, it.y + bobY);
    ctx.fillStyle = 'rgba(255,215,0,0.35)';
    ellipse(0, 0, 20, 20);
    ctx.fillStyle = '#f2c230';
    ellipse(0, 4, 12, 13);
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath(); ctx.arc(0, -4, 12, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(0, -20); ctx.stroke();
  }
  ctx.restore();
}

/* ---------- HUD ---------- */
function drawHUD(){
  // top bar
  ctx.fillStyle = 'rgba(43,26,14,0.55)';
  rr(16, 14, 330, 56, 14); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 26px "Trebuchet MS", sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('SCORE ' + G.score, 32, 42);
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
  ctx.fillText('BEST ' + Math.max(settings.best, G.score), 32, 60);

  // hearts
  for (let i = 0; i < 3; i++){
    const hx = 380 + i * 44, hy = 42;
    ctx.save(); ctx.translate(hx, hy);
    ctx.fillStyle = i < G.hearts ? '#e8452c' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.bezierCurveTo(-16, -4, -10, -16, 0, -7);
    ctx.bezierCurveTo(10, -16, 16, -4, 0, 10);
    ctx.fill(); ctx.restore();
  }

  // corn counter
  ctx.fillStyle = 'rgba(43,26,14,0.55)';
  rr(516, 14, 150, 56, 14); ctx.fill();
  ctx.fillStyle = '#f2c230';
  ellipse(548, 42, 9, 13);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
  ctx.fillText('× ' + G.corn, 566, 43);

  // progress bar to the Safe Forest
  const bx = 700, bw = 400, by = 30;
  ctx.fillStyle = 'rgba(43,26,14,0.55)';
  rr(bx - 8, by - 12, bw + 16, 30, 15); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  rr(bx, by - 4, bw, 12, 6); ctx.fill();
  const p = clamp(G.dist / GOAL_M, 0, 1);
  const pg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  pg.addColorStop(0, '#ffd76a'); pg.addColorStop(1, '#7ac74f');
  ctx.fillStyle = pg; rr(bx, by - 4, bw * p, 12, 6); ctx.fill();
  // turkey marker
  const mx = bx + bw * p;
  ctx.fillStyle = '#8b5a2b'; ellipse(mx, by + 2, 9, 7);
  ctx.fillStyle = '#d43d2a'; ellipse(mx + 7, by - 2, 3, 3);
  // forest flag at the end
  ctx.fillStyle = '#2f7a3a';
  ctx.beginPath(); ctx.moveTo(bx + bw + 4, by - 16); ctx.lineTo(bx + bw + 4, by + 8); ctx.lineTo(bx + bw + 20, by - 12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 15px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(Math.floor(G.dist) + ' m / ' + GOAL_M + ' m', bx + bw / 2, by + 32);

  // mute + pause buttons (top right) — hand-drawn icons, no emoji fonts
  drawMuteBtn(1216, 14, 50, 50);
  drawIconBtn(1156, 14, 50, 50, 'II', ()=>{ if (G.state === 'playing'){ leaveHide(); G.state = 'paused'; } }, 'pause');

  // stage toast
  if (G.stageToast > 0){
    ctx.save(); ctx.globalAlpha = clamp(G.stageToast, 0, 1);
    ctx.fillStyle = 'rgba(43,26,14,0.7)'; rr(W / 2 - 190, 96, 380, 44, 22); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 22px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(G.stageToastTxt, W / 2, 119);
    ctx.restore();
  }
  // hidden tag while the farmer searches
  if (G.hide){
    ctx.save();
    ctx.fillStyle = 'rgba(43,26,14,0.7)'; rr(W / 2 - 160, 150, 320, 36, 18); ctx.fill();
    ctx.fillStyle = '#7ac74f'; ctx.font = 'bold 19px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('HIDDEN — the farmer is searching…', W / 2, 169);
    ctx.restore();
  }
  // floating score texts
  ctx.textAlign = 'center';
  for (const f of G.floaters){
    ctx.save(); ctx.globalAlpha = clamp(f.life / f.max, 0, 1);
    ctx.fillStyle = f.color; ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
    ctx.fillText(f.txt, f.x, f.y); ctx.restore();
  }
  // screen flash on hit
  if (G.flash > 0){ ctx.fillStyle = 'rgba(220,40,20,' + (G.flash * 0.25) + ')'; ctx.fillRect(0, 0, W, H); }
}

function drawMuteBtn(x, y, w, h){
  ctx.fillStyle = 'rgba(43,26,14,0.55)';
  rr(x, y, w, h, 12); ctx.fill();
  ctx.save(); ctx.translate(x + w / 2, y + h / 2);
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.moveTo(-12, -4); ctx.lineTo(-5, -4); ctx.lineTo(2, -11); ctx.lineTo(2, 11); ctx.lineTo(-5, 4); ctx.lineTo(-12, 4); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  if (G.muted){
    ctx.beginPath(); ctx.moveTo(8, -7); ctx.lineTo(17, 7); ctx.moveTo(17, -7); ctx.lineTo(8, 7); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(6, 0, 8, -0.9, 0.9); ctx.stroke();
    ctx.beginPath(); ctx.arc(6, 0, 13, -0.9, 0.9); ctx.stroke();
  }
  ctx.restore();
  CLICKABLES.push({ x, y, w, h, fn: ()=>toggleMute(), id: 'mute' });
}

function drawIconBtn(x, y, w, h, label, fn, id){
  ctx.fillStyle = 'rgba(43,26,14,0.55)';
  rr(x, y, w, h, 12); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  CLICKABLES.push({ x, y, w, h, fn, id });
}

function drawButton(x, y, w, h, label, fn, opts){
  opts = opts || {};
  ctx.save();
  if (opts.primary){ ctx.fillStyle = '#e8452c'; } else { ctx.fillStyle = 'rgba(43,26,14,0.75)'; }
  ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 4;
  rr(x, y, w, h, 16); ctx.fill();
  ctx.shadowOffsetY = 0;
  ctx.fillStyle = '#fff'; ctx.font = 'bold ' + (opts.fontSize || 26) + 'px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.restore();
  CLICKABLES.push({ x, y, w, h, fn });
}

function drawPanel(x, y, w, h, alpha){
  ctx.fillStyle = 'rgba(43,26,14,' + (alpha || 0.72) + ')';
  rr(x, y, w, h, 24); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,106,0.5)'; ctx.lineWidth = 2;
  rr(x, y, w, h, 24); ctx.stroke();
}
