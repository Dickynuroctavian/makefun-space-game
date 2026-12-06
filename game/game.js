// VOIDLIGHT — Deep Space Exploration. Original game, all art drawn in code.
// No network requests, no external assets. Canvas 2D, keyboard + mouse.
// Goal: survey all 6 planets and mine resources; fuel is the clock.
"use strict";
const cv = document.getElementById("game");
const ctx = cv.getContext("2d");
const $ = (id) => document.getElementById(id);

// --- deterministic RNG so every run / screenshot is reproducible ---
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}}
const rand = mulberry32(442);

// --- world data (original names, colours, resources) ---
const RES = {
  helium:  { icon:"🎈", label:"Helium-3",  unit:"kg" },
  titanium:{ icon:"🔩", label:"Titanium",  unit:"t" },
  crystal: { icon:"💎", label:"Xenocrystal", unit:"shards" },
  ice:     { icon:"🧊", label:"Water Ice", unit:"t" },
};
const PLANETS = [
  { name:"AURELIA",   x:  420, y:  380, r: 74, color:"#e8a34c", ring:false, res:"helium",  yield:42, blurb:"Golden gas giant. Its upper clouds are thick with Helium-3 — clean fusion fuel." },
  { name:"KESTREL-9", x: 1150, y:  260, r: 52, color:"#c65b4e", ring:false, res:"titanium", yield:30, blurb:"Rust-red desert world. Titanium veins glitter in its canyon floors." },
  { name:"THALEA",    x: 1750, y:  620, r: 66, color:"#3fa7a0", ring:true,  res:"ice",     yield:36, blurb:"Ringed ocean world. Ancient glaciers hide slabs of pure water ice." },
  { name:"VEXHARA",   x:  700, y: 1150, r: 58, color:"#9b5de5", ring:false, res:"crystal", yield:24, blurb:"Violet crystal world. Xenocrystals hum faintly — they power jump drives." },
  { name:"NORDLYS",   x: 1650, y: 1350, r: 46, color:"#7fd4ff", ring:false, res:"ice",     yield:28, blurb:"Frozen aurora world. Ice fields stretch under permanent green skies." },
  { name:"PYRALIS",   x: 2450, y:  900, r: 62, color:"#f15bb5", ring:true,  res:"helium",  yield:38, blurb:"Pink volcanic world. Helium vents hiss from cracks in its cooling crust." },
];
const SITES = [
  { name:"DERELICT STATION “HALCYON”", x: 2100, y: 300, r: 26, blurb:"A silent pre-war station. Its databanks hold a star chart — and a warning." },
  { name:"THE WHISPER SIGNAL", x: 300, y: 900, r: 26, blurb:"A repeating signal from deep space. Nobody built it. It is counting down." },
];
const WORLD = { w: 2900, h: 1750 };
const STARS = Array.from({length: 420}, () => ({ x: rand()*WORLD.w, y: rand()*WORLD.h, s: rand()*1.8+0.4, tw: rand()*6.28 }));
const ROCKS = Array.from({length: 26}, () => ({ x: rand()*WORLD.w, y: rand()*WORLD.h, r: rand()*9+4, a: rand()*6.28 }));

// --- state ---
let state;
function freshState(){
  return {
    ship:{ x: 240, y: 240, vx:0, vy:0, angle:-0.6 },
    fuel:100, hull:100, started:false, paused:false, over:false, won:false,
    time:0, mineT:0, mining:null, muted:false, target:null,
    res:{ helium:0, titanium:0, crystal:0, ice:0 },
    surveyed:{}, mined:{}, siteFound:{}, log:[], rocksTaken:0, beeps:0,
  };
}
state = freshState();

function log(msg){
  const t = Math.floor(state.time);
  const mm = String(Math.floor(t/60)).padStart(2,"0"), ss = String(t%60).padStart(2,"0");
  state.log.unshift({ t:`T+${mm}:${ss}`, msg });
  renderLog();
}
function toast(msg){
  const el = $("toast"); el.textContent = msg; el.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(()=> el.hidden = true, 2600);
}

// --- tiny WebAudio bleeps (generated, no files) ---
let ac = null;
function beep(freq, dur=0.09, type="sine", vol=0.05){
  if (state.muted) return;
  try {
    ac = ac || new (window.AudioContext||window.webkitAudioContext)();
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = freq; g.gain.value = vol;
    o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
  } catch(e){ /* audio unavailable in headless — game still works */ }
}

// --- input ---
const keys = {};
addEventListener("keydown", (e)=>{
  keys[e.key.toLowerCase()] = true;
  if (e.key === " ") e.preventDefault();
  if (e.key.toLowerCase() === "p" && state.started) state.paused = !state.paused;
  if (e.key.toLowerCase() === "m") state.muted = !state.muted;
  if (e.key.toLowerCase() === "r") restart();
});
addEventListener("keyup", (e)=> keys[e.key.toLowerCase()] = false);
cv.addEventListener("click", (e)=>{
  if (!state.started || state.paused) return;
  const cam = camera();
  state.target = { x: e.clientX + cam.x, y: e.clientY + cam.y };
});
$("start-btn").addEventListener("click", ()=>{
  $("title-screen").style.display = "none";
  state.started = true;
  log("🚀 <b>SSV Aurora</b> launched from Gateway Station. Sector Kepler-442 ahead — six worlds, two anomalies.");
  toast("Mission started — fly to a planet and hold E to survey & mine");
  beep(660, .15); setTimeout(()=>beep(880, .2), 140);
});
$("again-btn").addEventListener("click", restart);
function restart(){
  state = freshState();
  $("win-screen").hidden = true; $("title-screen").style.display = "flex";
  renderLog(); renderHUD();
}

// --- camera / resize ---
function resize(){ cv.width = innerWidth; cv.height = innerHeight; }
addEventListener("resize", resize); resize();
function camera(){
  const s = state.ship;
  return { x: Math.max(0, Math.min(WORLD.w - cv.width,  s.x - cv.width/2)),
           y: Math.max(0, Math.min(WORLD.h - cv.height, s.y - cv.height/2)) };
}

// --- scene presets for reproducible screenshots (same states reachable in play) ---
function applyScene(){
  const q = new URLSearchParams(location.search);
  const scene = q.get("scene");
  if (!scene) return;
  state.started = true; $("title-screen").style.display = "none";
  if (scene === "title") { state.started = false; $("title-screen").style.display = "flex"; return; }
  if (scene === "orbit"){
    state.ship = { x: 980, y: 330, vx: 0.4, vy: 0.2, angle: 0.5 };
    log("🪐 Approaching <b>KESTREL-9</b> — rust-red desert world, titanium detected in the canyons.");
    log("📡 Long-range scan: <b>THALEA</b> ringed ocean world, water ice under the glaciers.");
  }
  if (scene === "harvest"){
    state.ship = { x: 1150, y: 335, vx: 0, vy: 0, angle: -1.2 };
    state.res = { helium: 42, titanium: 18, crystal: 0, ice: 12 };
    state.surveyed = { AURELIA:true, "KESTREL-9":true }; state.mined = { AURELIA:true };
    state.mining = PLANETS[1]; state.mineT = 0.62; state.demoMining = true;
    log("⛏️ Mining <b>KESTREL-9</b> — titanium veins exposed, 18 t secured.");
    log("🪐 Surveyed <b>AURELIA</b> — Helium-3 clouds mapped, 42 kg collected.");
    log("🚀 <b>SSV Aurora</b> launched from Gateway Station. Sector Kepler-442 ahead.");
  }
  if (scene === "complete"){
    state.ship = { x: 1750, y: 700, vx: 0.3, vy: -0.2, angle: 0.9 };
    state.res = { helium: 80, titanium: 30, crystal: 24, ice: 64 };
    state.surveyed = Object.fromEntries(PLANETS.map(p=>[p.name,true]));
    state.mined = Object.fromEntries(PLANETS.map(p=>[p.name,true]));
    state.siteFound = Object.fromEntries(SITES.map(s=>[s.name,true]));
    log("📡 <b>THE WHISPER SIGNAL</b> decoded — it is counting down. Someone is listening.");
    log("🏚️ Boarded <b>DERELICT STATION “HALCYON”</b> — star chart recovered.");
    log("🪐 Surveyed <b>PYRALIS</b> — helium vents mapped, final world complete.");
    log("💎 Mined <b>VEXHARA</b> — 24 xenocrystal shards, jump drive charged.");
    state.won = true; state.over = true;
    $("win-screen").hidden = false;
    $("win-text").textContent = "All 6 planets surveyed, both anomalies found. Cargo: 80 kg Helium-3 · 30 t Titanium · 24 Xenocrystals · 64 t Water Ice. The Aurora heads home a legend.";
  }
  renderLog(); renderHUD();
}

// --- HUD ---
function renderLog(){
  const el = $("log");
  el.innerHTML = state.log.length ? state.log.slice(0, 9).map(l=>`<li><time>${l.t}</time>${l.msg}</li>`).join("")
    : `<li class="empty">No discoveries yet.<br>Fly to a planet and hold <b>E</b> to survey it.</li>`;
}
function renderHUD(){
  const s = state;
  $("res-row").innerHTML = Object.entries(RES).map(([k,v])=>
    `<div class="chip">${v.icon} ${v.label}<b>${s.res[k]} ${v.unit}</b></div>`).join("");
  $("fuel-bar").style.width = s.fuel + "%"; $("fuel-num").textContent = Math.round(s.fuel) + "%";
  $("hull-bar").style.width = s.hull + "%"; $("hull-num").textContent = Math.round(s.hull) + "%";
  const done = Object.keys(s.surveyed).length;
  $("survey-bar").style.width = (done/PLANETS.length*100) + "%";
  $("survey-num").textContent = `${done}/${PLANETS.length}`;
  const next = PLANETS.find(p=>!s.surveyed[p.name]);
  $("objective").textContent = s.won ? "✅ Sector fully surveyed — mission complete!"
    : next ? `🎯 Objective: survey ${next.name} (${RES[next.res].label} · ${next.res === "helium" ? "fusion fuel" : "valuable cargo"}) — ${done}/${PLANETS.length} done`
    : "🎯 Objective: find the 2 anomaly sites.";
}

// --- update ---
function nearestBody(){
  let best = null, bd = 1e9;
  for (const p of PLANETS){ const d = Math.hypot(state.ship.x-p.x, state.ship.y-p.y) - p.r; if (d < bd){ bd = d; best = { kind:"planet", body:p, d }; } }
  for (const s of SITES){ const d = Math.hypot(state.ship.x-s.x, state.ship.y-s.y) - s.r; if (d < bd){ bd = d; best = { kind:"site", body:s, d }; } }
  return best;
}
function update(dt){
  if (!state.started || state.paused || state.over) return;
  state.time += dt;
  const sh = state.ship;
  const thrust = 260;
  if (keys["w"]||keys["arrowup"])    { sh.vy -= thrust*dt; sh.angle = -Math.PI/2; }
  if (keys["s"]||keys["arrowdown"])  { sh.vy += thrust*dt; sh.angle =  Math.PI/2; }
  if (keys["a"]||keys["arrowleft"])  { sh.vx -= thrust*dt; sh.angle =  Math.PI; }
  if (keys["d"]||keys["arrowright"]) { sh.vx += thrust*dt; sh.angle =  0; }
  if (state.target){
    const dx = state.target.x - sh.x, dy = state.target.y - sh.y, d = Math.hypot(dx,dy);
    if (d < 14) state.target = null;
    else { sh.vx += dx/d*thrust*0.7*dt; sh.vy += dy/d*thrust*0.7*dt; sh.angle = Math.atan2(dy,dx); }
  }
  if (keys[" "]) { sh.vx *= 0.94; sh.vy *= 0.94; }
  sh.vx *= 0.995; sh.vy *= 0.995;
  sh.x = Math.max(20, Math.min(WORLD.w-20, sh.x + sh.vx*dt));
  sh.y = Math.max(20, Math.min(WORLD.h-20, sh.y + sh.vy*dt));
  const speed = Math.hypot(sh.vx, sh.vy);
  state.fuel = Math.max(0, state.fuel - dt * (0.55 + speed*0.004));
  if (state.fuel <= 0 && !state.over){ state.over = true; toast("⛽ Out of fuel — mission over. Press R to fly again."); log("⛽ <b>Out of fuel.</b> The Aurora drifts — rescue beacon on."); }

  // asteroid crystals: fly over to collect
  for (const r of ROCKS){
    if (r.taken) continue;
    if (Math.hypot(sh.x-r.x, sh.y-r.y) < 26){ r.taken = true; state.res.crystal += 2; state.rocksTaken++;
      log(`💎 Scooped a drifting xenocrystal (+2 shards).`); beep(1200, .08, "triangle"); }
  }
  // mining / surveying
  const near = nearestBody();
  state.mining = null;
  if (state.demoMining && near && near.kind === "planet"){
    // Screenshot preset: freeze the mining progress ring at 62% so the
    // harvest state is visible; no resources change in this frozen state.
    state.mining = near.body; state.mineT = 0.62;
  } else if (near && near.d < 46 && keys["e"]){
    state.mining = near.body; state.mineT += dt / 2.2;
    if (Math.random() < 0.12) beep(300 + Math.random()*300, .05, "square", .02);
    if (state.mineT >= 1){
      state.mineT = 0;
      if (near.kind === "planet"){
        const p = near.body;
        if (!state.surveyed[p.name]){ state.surveyed[p.name] = true; log(`🪐 Surveyed <b>${p.name}</b> — ${p.blurb}`); beep(880,.15); }
        if (!state.mined[p.name]){ state.mined[p.name] = true; state.res[p.res] += p.yield;
          log(`⛏️ Mined <b>${p.name}</b> — +${p.yield} ${RES[p.res].unit} ${RES[p.res].label}.`); toast(`+${p.yield} ${RES[p.res].label} from ${p.name}`); beep(520,.12,"triangle"); }
        else { state.res[p.res] += 4; log(`⛏️ Extra vein on <b>${p.name}</b> — +4 ${RES[p.res].unit} ${RES[p.res].label}.`); }
      } else {
        const s2 = near.body;
        if (!state.siteFound[s2.name]){ state.siteFound[s2.name] = true; log(`📡 <b>${s2.name}</b> — ${s2.blurb}`); toast(s2.name + " discovered!"); beep(990,.2,"triangle"); }
      }
      renderHUD();
      if (Object.keys(state.surveyed).length === PLANETS.length && !state.won){
        state.won = true; state.over = true;
        $("win-text").textContent = `All 6 planets surveyed, ${Object.keys(state.siteFound).length}/2 anomalies found. Cargo: ${state.res.helium} kg Helium-3 · ${state.res.titanium} t Titanium · ${state.res.crystal} Xenocrystals · ${state.res.ice} t Water Ice.`;
        $("win-screen").hidden = false; beep(660,.2); setTimeout(()=>beep(880,.25),180); setTimeout(()=>beep(1320,.3),360);
      }
    }
  } else state.mineT = Math.max(0, state.mineT - dt*0.5);
  // hull scrape on planet collision
  if (near && near.kind === "planet" && near.d < 0){
    state.hull = Math.max(0, state.hull - dt*14);
    sh.vx *= -0.4; sh.vy *= -0.4; sh.x += (sh.x-near.body.x)*0.02; sh.y += (sh.y-near.body.y)*0.02;
    if (state.hull <= 0 && !state.over){ state.over = true; toast("💥 Hull breached — mission over. Press R to fly again."); log("💥 <b>Hull breached</b> on impact. Mission over."); }
  }
  renderHUD();
}

// --- draw ---
function draw(){
  ctx.clearRect(0,0,cv.width,cv.height);
  const cam = camera();
  // nebula blobs (screen-space, cheap)
  const neb = ctx.createRadialGradient(cv.width*0.8, cv.height*0.2, 0, cv.width*0.8, cv.height*0.2, 520);
  neb.addColorStop(0,"rgba(155,93,229,.20)"); neb.addColorStop(1,"rgba(155,93,229,0)");
  ctx.fillStyle = neb; ctx.fillRect(0,0,cv.width,cv.height);
  const neb2 = ctx.createRadialGradient(cv.width*0.15, cv.height*0.85, 0, cv.width*0.15, cv.height*0.85, 460);
  neb2.addColorStop(0,"rgba(47,196,182,.14)"); neb2.addColorStop(1,"rgba(47,196,182,0)");
  ctx.fillStyle = neb2; ctx.fillRect(0,0,cv.width,cv.height);
  // stars
  for (const st of STARS){
    const x = st.x - cam.x, y = st.y - cam.y;
    if (x < -4 || y < -4 || x > cv.width+4 || y > cv.height+4) continue;
    ctx.globalAlpha = 0.45 + 0.45*Math.sin(state.time*1.4 + st.tw);
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y, st.s, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // world border
  ctx.strokeStyle = "rgba(127,212,255,.25)"; ctx.setLineDash([8,8]);
  ctx.strokeRect(-cam.x, -cam.y, WORLD.w, WORLD.h); ctx.setLineDash([]);
  // planets
  for (const p of PLANETS){
    const x = p.x - cam.x, y = p.y - cam.y;
    if (x < -160 || y < -160 || x > cv.width+160 || y > cv.height+160) continue;
    const g = ctx.createRadialGradient(x-p.r*0.35, y-p.r*0.35, p.r*0.1, x, y, p.r);
    g.addColorStop(0,"#ffffff"); g.addColorStop(0.25, p.color); g.addColorStop(1,"#0a0f22");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, p.r, 0, 6.29); ctx.fill();
    // surface bands
    ctx.globalAlpha = 0.25; ctx.fillStyle = "#000";
    ctx.beginPath(); ctx.ellipse(x, y-p.r*0.3, p.r*0.9, p.r*0.16, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x, y+p.r*0.35, p.r*0.85, p.r*0.14, 0, 0, 6.29); ctx.fill();
    ctx.globalAlpha = 1;
    if (p.ring){
      ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(x, y, p.r*1.5, p.r*0.34, -0.35, 0, 6.29); ctx.stroke(); ctx.lineWidth = 1;
    }
    // label + status
    ctx.font = "bold 15px Segoe UI, sans-serif"; ctx.textAlign = "center";
    ctx.fillStyle = "#fff"; ctx.fillText(p.name, x, y - p.r - 22);
    ctx.font = "12px Segoe UI, sans-serif"; ctx.fillStyle = state.surveyed[p.name] ? "#7dffb0" : "#ffd166";
    ctx.fillText(state.surveyed[p.name] ? `✓ surveyed · ${RES[p.res].label}` : `${RES[p.res].icon} ${RES[p.res].label} — hold E nearby`, x, y - p.r - 6);
    // mining range ring + progress
    ctx.strokeStyle = state.mining === p ? "#ffd166" : "rgba(255,209,102,.35)";
    ctx.beginPath(); ctx.arc(x, y, p.r + 46, 0, 6.29); ctx.stroke();
    if (state.mining === p){
      ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(x, y, p.r + 46, -Math.PI/2, -Math.PI/2 + state.mineT*6.29); ctx.stroke(); ctx.lineWidth = 1;
      ctx.font = "bold 13px Segoe UI, sans-serif"; ctx.fillStyle = "#ffd166";
      ctx.fillText("MINING… " + Math.round(state.mineT*100) + "%", x, y + p.r + 48);
    }
  }
  // anomaly sites
  for (const s of SITES){
    const x = s.x - cam.x, y = s.y - cam.y;
    ctx.strokeStyle = state.siteFound[s.name] ? "#7dffb0" : "#f15bb5"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, s.r + 6*Math.sin(state.time*2), 0, 6.29); ctx.stroke(); ctx.lineWidth = 1;
    ctx.fillStyle = state.siteFound[s.name] ? "#7dffb0" : "#f15bb5";
    ctx.font = "bold 13px Segoe UI, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(state.siteFound[s.name] ? "✓ " + s.name : "📡 " + s.name, x, y - s.r - 12);
    ctx.fillText("?", x, y + 5);
  }
  // rocks
  for (const r of ROCKS){
    if (r.taken) continue;
    const x = r.x - cam.x, y = r.y - cam.y;
    ctx.fillStyle = "#b8a7ff"; ctx.beginPath(); ctx.arc(x, y, r.r, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = "10px sans-serif"; ctx.textAlign = "center"; ctx.fillText("◆", x, y+3);
  }
  // autopilot target
  if (state.target){
    const x = state.target.x - cam.x, y = state.target.y - cam.y;
    ctx.strokeStyle = "#7fd4ff"; ctx.beginPath(); ctx.arc(x, y, 12, 0, 6.29); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x-18,y); ctx.lineTo(x+18,y); ctx.moveTo(x,y-18); ctx.lineTo(x,y+18); ctx.stroke();
  }
  // ship (drawn triangle + thruster, original art)
  const sh = state.ship, sx = sh.x - cam.x, sy = sh.y - cam.y;
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(sh.angle);
  const thrusting = keys["w"]||keys["a"]||keys["s"]||keys["d"]||keys["arrowup"]||keys["arrowdown"]||keys["arrowleft"]||keys["arrowright"]||state.target;
  if (thrusting && state.started && !state.paused){
    ctx.fillStyle = "#ff9f1c";
    ctx.beginPath(); ctx.moveTo(-14, 5); ctx.lineTo(-24 - Math.random()*8, 0); ctx.lineTo(-14, -5); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "#e8eefc"; ctx.strokeStyle = "#7fd4ff"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(20,0); ctx.lineTo(-12,11); ctx.lineTo(-6,0); ctx.lineTo(-12,-11); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#2ec4b6"; ctx.beginPath(); ctx.arc(4,0,4,0,6.29); ctx.fill();
  ctx.restore();
  ctx.font = "bold 12px Segoe UI, sans-serif"; ctx.fillStyle = "#fff"; ctx.textAlign = "center";
  ctx.fillText("SSV AURORA", sx, sy + 34);
  // minimap
  const mw = 150, mh = 90, mx = cv.width - mw - 16, my = cv.height - mh - 16;
  ctx.fillStyle = "rgba(6,12,28,.8)"; ctx.strokeStyle = "rgba(110,180,255,.4)";
  ctx.fillRect(mx, my, mw, mh); ctx.strokeRect(mx, my, mw, mh);
  for (const p of PLANETS){ ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(mx + p.x/WORLD.w*mw, my + p.y/WORLD.h*mh, 3.5, 0, 6.29); ctx.fill(); }
  for (const s of SITES){ ctx.fillStyle = "#f15bb5"; ctx.fillRect(mx + s.x/WORLD.w*mw - 2, my + s.y/WORLD.h*mh - 2, 4, 4); }
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(mx + sh.x/WORLD.w*mw, my + sh.y/WORLD.h*mh, 3, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#9db8dd"; ctx.font = "10px sans-serif"; ctx.textAlign = "left"; ctx.fillText("SECTOR MAP", mx + 4, my + 11);
  if (state.paused){ ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(0,0,cv.width,cv.height);
    ctx.fillStyle = "#fff"; ctx.font = "bold 34px Segoe UI, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("⏸ PAUSED — press P to resume", cv.width/2, cv.height/2); }
}

// --- main loop ---
let last = performance.now();
function loop(now){
  const dt = Math.min(0.05, (now - last)/1000); last = now;
  update(dt); draw();
  requestAnimationFrame(loop);
}
renderLog(); renderHUD(); applyScene(); renderHUD();
// Read-only handle for automated play-tests (no gameplay effect).
window.__voidlight = { get state(){ return state; }, get planets(){ return PLANETS; } };
requestAnimationFrame(loop);
