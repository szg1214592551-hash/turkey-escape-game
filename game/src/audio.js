// Turkey Escape — audio: tiny WebAudio synth, no sound files.
// One job: every beep and jingle the game plays.
"use strict";
/* ---------- tiny synth sound engine (WebAudio, no files) ---------- */
let AC = null;
function audio(){ if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch(e){ AC = null; } } return AC; }
function beep(freq, dur, type, vol, slideTo){
  if (G.muted) return;
  const ac = audio(); if (!ac) return;
  try {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.12, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    o.connect(g); g.connect(ac.destination);
    o.start(); o.stop(ac.currentTime + dur);
  } catch(e){}
}
const sfx = {
  jump(){ beep(280, 0.16, 'square', 0.07, 620); },
  coin(){ beep(880, 0.09, 'sine', 0.10); setTimeout(()=>beep(1320, 0.12, 'sine', 0.10), 70); },
  acorn(){ beep(660, 0.1, 'triangle', 0.12); setTimeout(()=>beep(990, 0.1, 'triangle', 0.12), 80); setTimeout(()=>beep(1480, 0.16, 'triangle', 0.12), 160); },
  hit(){ beep(160, 0.25, 'sawtooth', 0.14, 60); },
  win(){ [523,659,784,1047].forEach((f,i)=>setTimeout(()=>beep(f, 0.22, 'triangle', 0.12), i*130)); },
  warn(){ beep(980, 0.12, 'square', 0.09, 1240); },
  hide(){ beep(520, 0.14, 'sine', 0.08, 330); setTimeout(()=>beep(392, 0.12, 'sine', 0.06), 90); },
  caught(){ beep(220, 0.4, 'sawtooth', 0.14, 55); },
  click(){ beep(600, 0.05, 'square', 0.05); }
};
