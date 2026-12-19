const SAVE_KEY = "last-z-causeway-v1";
const ROUTE_LENGTH = 900;
const RUN_SPEED = 44;
const MAX_ROSTER = 10;
const $ = (id) => document.getElementById(id);
const screens = { shelter: $("shelter-screen"), mission: $("mission-screen"), results: $("results-screen") };
const canvas = $("field-canvas");
const ctx = canvas.getContext("2d", { alpha: false });
const defaults = { parts: 40, rations: 28, meds: 6, team: 3, wallLevel: 1, armoryLevel: 1, completedRuns: 0 };
const laneValues = [-0.66, 0, 0.66];
const routePlan = [
  { at: 58, lane: 0, type: "gate", amount: 2 },
  { at: 126, lane: 2, type: "zombie", hp: 3 },
  { at: 178, lane: 1, type: "barricade" },
  { at: 225, lane: 2, type: "gate", multiply: true, amount: 2 },
  { at: 296, lane: 0, type: "zombie", hp: 4 },
  { at: 346, lane: 1, type: "supply" },
  { at: 395, lane: 2, type: "zombie", hp: 4 },
  { at: 452, lane: 0, type: "gate", amount: 3 },
  { at: 512, lane: 1, type: "barricade" },
  { at: 558, lane: 2, type: "zombie", hp: 5 },
  { at: 612, lane: 0, type: "supply" },
  { at: 658, lane: 1, type: "gate", multiply: true, amount: 2 },
  { at: 719, lane: 2, type: "zombie", hp: 6 },
  { at: 770, lane: 0, type: "barricade" },
  { at: 812, lane: 1, type: "zombie", hp: 12, boss: true },
  { at: 852, lane: 2, type: "supply" },
];

function loadProfile() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
    if (!saved || typeof saved !== "object") return { ...defaults };
    const result = { ...defaults };
    for (const key of Object.keys(defaults)) {
      const value = Number(saved[key]);
      if (Number.isFinite(value)) result[key] = Math.max(0, Math.floor(value));
    }
    result.team = Math.max(3, Math.min(MAX_ROSTER, result.team));
    result.wallLevel = Math.max(1, Math.min(5, result.wallLevel));
    result.armoryLevel = Math.max(1, Math.min(5, result.armoryLevel));
    return result;
  } catch { return { ...defaults }; }
}

let profile = loadProfile();
let activeScreen = "shelter";
let run = null;
let toastTimer = 0;
let calloutTimer = 0;
let lastFrame = 0;
let hudClock = 0;
let canvasWidth = 800;
let canvasHeight = 420;
let pixelRatio = 1;
let pointerDown = false;
let pageVisible = !document.hidden;

function saveProfile() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(profile)); } catch { /* Local storage can be disabled. */ }
}
function roman(value) { return ["", "I", "II", "III", "IV", "V"][value] || String(value); }
function wallPartsCost() { return 24 + (profile.wallLevel - 1) * 18; }
function wallFoodCost() { return 12 + (profile.wallLevel - 1) * 10; }
function armoryPartsCost() { return 20 + (profile.armoryLevel - 1) * 20; }

function renderShelter() {
  $("parts-value").textContent = profile.parts;
  $("rations-value").textContent = profile.rations;
  $("meds-value").textContent = profile.meds;
  $("team-value").textContent = profile.team;
  $("armory-value").textContent = "Rifle kit " + roman(profile.armoryLevel);
  $("wall-level").textContent = profile.wallLevel >= 5 ? "MAX" : "LV " + profile.wallLevel;
  $("armory-level").textContent = profile.armoryLevel >= 5 ? "MAX" : "LV " + profile.armoryLevel;
  $("defense-value").textContent = roman(profile.wallLevel);
  $("wall-cost").textContent = profile.wallLevel >= 5 ? "—" : wallPartsCost();
  $("wall-food-cost").textContent = profile.wallLevel >= 5 ? "—" : wallFoodCost();
  $("armory-cost").textContent = profile.armoryLevel >= 5 ? "—" : armoryPartsCost();
  $("wall-upgrade").disabled = profile.wallLevel >= 5 || profile.parts < wallPartsCost() || profile.rations < wallFoodCost();
  $("armory-upgrade").disabled = profile.armoryLevel >= 5 || profile.parts < armoryPartsCost();
  $("day-value").textContent = String(3 + Math.floor(profile.completedRuns / 2)).padStart(2, "0");
}

function showScreen(screenName) {
  activeScreen = screenName;
  for (const [name, element] of Object.entries(screens)) element.classList.toggle("is-hidden", name !== screenName);
  if (screenName === "mission") resizeCanvas();
  if (screenName === "shelter") renderShelter();
  window.scrollTo(0, 0);
  const focusTarget = screenName === "shelter" ? $("deploy-button") : screenName === "mission" ? $("evacuate-button") : $("return-button");
  focusTarget.focus({ preventScroll: true });
}

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 2100);
}
function callout(message) {
  $("stage-callout").textContent = message;
  $("stage-callout").classList.add("visible");
  window.clearTimeout(calloutTimer);
  calloutTimer = window.setTimeout(() => $("stage-callout").classList.remove("visible"), 1100);
}

function upgradeWall() {
  if (profile.wallLevel >= 5) return;
  if (profile.parts < wallPartsCost() || profile.rations < wallFoodCost()) return showToast("Not enough parts or rations for the wall.");
  profile.parts -= wallPartsCost();
  profile.rations -= wallFoodCost();
  profile.wallLevel += 1;
  saveProfile(); renderShelter();
  showToast("Gate reinforced. +10 squad health next run.");
}
function upgradeArmory() {
  if (profile.armoryLevel >= 5) return;
  if (profile.parts < armoryPartsCost()) return showToast("Not enough parts for the rifle kit.");
  profile.parts -= armoryPartsCost();
  profile.armoryLevel += 1;
  saveProfile(); renderShelter();
  showToast("Rifle kit improved to level " + roman(profile.armoryLevel) + ".");
}

function startRun() {
  run = {
    distance: 0, playerLane: 1, team: profile.team,
    health: 100 + (profile.wallLevel - 1) * 10,
    maxHealth: 100 + (profile.wallLevel - 1) * 10,
    kills: 0, dodged: 0, recruited: 0, lootParts: 0, lootRations: 0,
    fireCooldown: .15, hitFlash: 0, finished: false,
    events: routePlan.map((item, id) => ({ ...item, id, hpMax: item.hp || 0, resolved: false })), bullets: [],
  };
  $("distance-value").textContent = "0";
  $("distance-fill").style.width = "0%";
  $("run-team-value").textContent = run.team;
  $("health-value").textContent = run.health;
  $("health-fill").style.width = "100%";
  $("health-value").nextElementSibling.textContent = " / " + run.maxHealth;
  document.querySelectorAll("[data-lane]").forEach((button) => button.classList.toggle("active", button.dataset.lane === "1"));
  showScreen("mission"); callout("WATCH THE ROAD"); lastFrame = 0; hudClock = 0;
}

function steerTo(lane) {
  if (!run || activeScreen !== "mission" || run.finished) return;
  run.playerLane = Math.max(0, Math.min(2, lane));
  document.querySelectorAll("[data-lane]").forEach((button) => button.classList.toggle("active", Number(button.dataset.lane) === run.playerLane));
}

function hitEvent(event) {
  event.hp -= 1 + (profile.armoryLevel - 1) * .45 + Math.max(0, run.team - 3) * .08;
  run.bullets.push({ lane: event.lane, targetId: event.id, lifetime: .10 });
  if (event.hp <= 0 && !event.resolved) {
    event.resolved = true; run.kills += 1;
    run.lootParts += event.boss ? 7 : 2;
    run.lootRations += event.boss ? 3 : 1;
    callout(event.boss ? "BRIDGE CLEAR" : "INFECTED DOWN");
  }
}

function resolveRoadEvent(event, remaining) {
  if (event.resolved) return;
  if (event.type === "zombie") {
    if (remaining <= -8) {
      event.resolved = true;
      if (run.playerLane === event.lane) {
        run.health = Math.max(0, run.health - (event.boss ? 30 : 20));
        run.hitFlash = .3;
        callout(event.boss ? "BRUTE HIT — KEEP MOVING" : "ZOMBIE HIT — DODGE NEXT WAVE");
      } else { run.dodged += 1; callout("THREAT DODGED"); }
      return;
    }
    if (run.playerLane === event.lane && remaining < 185 && remaining > -8 && run.fireCooldown <= 0) {
      hitEvent(event);
      run.fireCooldown = Math.max(.19, .53 - Math.min(run.team, 9) * .022 - profile.armoryLevel * .025);
    }
    return;
  }
  if (remaining > 0) return;
  event.resolved = true;
  if (run.playerLane !== event.lane) {
    if (event.type === "barricade") { run.dodged += 1; callout("BARRICADE DODGED"); }
    return;
  }
  if (event.type === "gate") {
    const before = run.team;
    run.team = Math.min(MAX_ROSTER, event.multiply ? run.team * event.amount : run.team + event.amount);
    run.recruited += Math.max(0, run.team - before);
    $("run-team-value").textContent = run.team;
    callout(event.multiply ? "SQUAD DOUBLED · " + run.team + " SURVIVORS" : "RECRUITED +" + (run.team - before));
  } else if (event.type === "barricade") {
    run.health = Math.max(0, run.health - 34); run.hitFlash = .32; callout("BARRICADE HIT — WATCH YOUR HEALTH");
  } else if (event.type === "supply") {
    run.lootParts += 7; run.lootRations += 4; callout("SUPPLY CRATE SECURED");
  }
}

function updateRun(dt) {
  if (!run || run.finished) return;
  run.distance = Math.min(ROUTE_LENGTH, run.distance + RUN_SPEED * dt);
  run.fireCooldown = Math.max(0, run.fireCooldown - dt);
  run.hitFlash = Math.max(0, run.hitFlash - dt);
  run.bullets = run.bullets.filter((bullet) => (bullet.lifetime -= dt) > 0);
  for (const event of run.events) resolveRoadEvent(event, event.at - run.distance);
  hudClock += dt;
  if (hudClock >= .1) {
    hudClock = 0;
    $("distance-value").textContent = Math.floor(run.distance);
    $("distance-fill").style.width = (run.distance / ROUTE_LENGTH * 100) + "%";
    $("health-value").textContent = Math.ceil(run.health);
    $("health-fill").style.width = Math.max(0, run.health / run.maxHealth * 100) + "%";
  }
  if (run.health <= 0) finishRun("defeat");
  else if (run.distance >= ROUTE_LENGTH) finishRun("complete");
}

function finishRun(outcome) {
  if (!run || run.finished) return;
  run.finished = true;
  let parts = 0; let rations = 0; let meds = 0;
  if (outcome === "complete") {
    parts = 22 + run.lootParts; rations = 14 + run.lootRations; meds = 2;
    profile.team = Math.max(profile.team, Math.min(MAX_ROSTER, run.team));
    profile.completedRuns += 1;
  } else {
    const fraction = outcome === "evacuated" ? .55 : .5;
    parts = Math.floor(run.lootParts * fraction);
    rations = Math.floor(run.lootRations * fraction);
    if (outcome === "defeat" && profile.team > 3) profile.team -= 1;
  }
  profile.parts += parts; profile.rations += rations; profile.meds += meds;
  saveProfile(); renderShelter(); showResults(outcome, { parts, rations, meds });
}

function showResults(outcome, rewards) {
  const complete = outcome === "complete";
  const evacuated = outcome === "evacuated";
  $("result-mark").textContent = complete ? "✓" : evacuated ? "↗" : "!";
  $("result-kicker").textContent = complete ? "OPERATION COMPLETE" : evacuated ? "SQUAD EVACUATED" : "SQUAD WITHDRAWN";
  $("result-title").textContent = complete ? "The road is clear." : evacuated ? "The squad made it out." : "The dead held the bridge.";
  $("result-message").textContent = complete ? "Your team made it back with supplies. The shelter can grow stronger." : evacuated ? "You brought the team home early with part of the haul." : "The gate is still standing. Patch up, regroup, and try the causeway again.";
  $("result-distance").textContent = Math.floor(run.distance);
  $("result-kills").textContent = run.kills;
  $("result-team").textContent = profile.team;
  $("reward-parts").textContent = rewards.parts;
  $("reward-rations").textContent = rewards.rations;
  $("reward-meds").textContent = rewards.meds;
  $("result-salvage-note").textContent = complete ? "Every part will help reinforce the shelter." : "The recovered supplies are safe at the gate.";
  $("loss-note").classList.toggle("is-hidden", complete);
  $("loss-note").textContent = evacuated ? "The shelter keeps its stock. Return to the road whenever you are ready; recruits join the permanent roster after a full crossing." : "The team recovered half its salvage. One roster member steps back to recover, down to a minimum of three; shelter stock stays protected.";
  $("result-mark").classList.toggle("failed", !complete);
  showScreen("results");
}

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  canvasWidth = rect.width; canvasHeight = rect.height;
  canvas.width = Math.round(rect.width * pixelRatio); canvas.height = Math.round(rect.height * pixelRatio);
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
}
function roundedRect(x, y, width, height, radius) {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r); ctx.arcTo(x, y, x + width, y, r); ctx.closePath();
}

function drawBackground(w, h, distance) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#69766f"); sky.addColorStop(.34, "#c1815a"); sky.addColorStop(.48, "#765946"); sky.addColorStop(.51, "#333c35"); sky.addColorStop(1, "#1d2823");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  const cx = w * .5; const horizon = h * .25;
  const glow = ctx.createRadialGradient(w * .72, h * .19, 3, w * .72, h * .19, h * .27);
  glow.addColorStop(0, "rgba(250,196,128,.44)"); glow.addColorStop(1, "rgba(245,176,110,0)");
  ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h * .55);
  ctx.fillStyle = "rgba(43,52,47,.57)"; ctx.beginPath(); ctx.moveTo(0, h * .43);
  for (let i = 0; i <= 14; i += 1) {
    const x = i / 14 * w; const peak = h * (.29 + (Math.sin(i * 9.3 + 2) + 1) * .045);
    ctx.lineTo(x, peak); ctx.lineTo(x + w / 28, h * .44);
  }
  ctx.lineTo(w, h * .5); ctx.lineTo(0, h * .5); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 12; i += 1) {
    const x = ((i * 83 + 32 + distance * .05 % 83) % (w + 70)) - 35;
    const base = horizon + i % 3 * 13; const bw = 17 + i % 4 * 7; const bh = 16 + i % 5 * 12;
    ctx.fillStyle = i % 2 ? "#3c453e" : "#485044"; ctx.fillRect(x, base - bh, bw, bh);
    ctx.fillStyle = "rgba(223,173,117,.3)";
    for (let row = 0; row < Math.floor(bh / 12); row += 1) {
      ctx.fillRect(x + 4, base - bh + 5 + row * 11, 3, 4);
      if (bw > 28) ctx.fillRect(x + bw - 8, base - bh + 5 + row * 11, 3, 4);
    }
  }
  const topHalf = w * .085; const bottomHalf = w * .46;
  ctx.fillStyle = "#4e584d"; ctx.beginPath(); ctx.moveTo(cx - topHalf, horizon); ctx.lineTo(cx + topHalf, horizon); ctx.lineTo(cx + bottomHalf, h + 10); ctx.lineTo(cx - bottomHalf, h + 10); ctx.closePath(); ctx.fill();
  const road = ctx.createLinearGradient(cx, horizon, cx, h);
  road.addColorStop(0, "#655d4e"); road.addColorStop(.38, "#676153"); road.addColorStop(1, "#44483e");
  ctx.fillStyle = road; ctx.beginPath(); ctx.moveTo(cx - topHalf * .82, horizon); ctx.lineTo(cx + topHalf * .82, horizon); ctx.lineTo(cx + bottomHalf * .84, h + 10); ctx.lineTo(cx - bottomHalf * .84, h + 10); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(224,201,153,.39)"; ctx.lineWidth = Math.max(1, w * .002);
  for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + side * topHalf, horizon); ctx.lineTo(cx + side * bottomHalf, h); ctx.stroke(); }
  for (const divider of [-1 / 3, 1 / 3]) {
    ctx.strokeStyle = "rgba(227,212,172,.39)"; ctx.setLineDash([Math.max(3, h * .025), Math.max(5, h * .035)]); ctx.lineDashOffset = -(distance * .12 % 45);
    ctx.beginPath(); ctx.moveTo(cx + topHalf * divider, horizon); ctx.lineTo(cx + bottomHalf * .84 * divider, h); ctx.stroke(); ctx.setLineDash([]);
  }
  for (const side of [-1, 1]) {
    ctx.fillStyle = "#2d3831"; ctx.beginPath(); ctx.moveTo(cx + side * bottomHalf * .92, h); ctx.lineTo(cx + side * topHalf * 1.15, horizon); ctx.lineTo(cx + side * topHalf * .88, horizon); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 7; i += 1) {
      const p = (i / 7 + distance * .002 % 1) % 1; const y = horizon + p * p * (h - horizon); const size = 2 + p * 16;
      const rockX = cx + side * (topHalf + p * bottomHalf * .42);
      ctx.fillStyle = i % 2 ? "#5c5948" : "#3d4940"; ctx.beginPath(); ctx.ellipse(rockX, y, size * 1.3, size * .6, side * .2, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawGate(x, y, scale, event) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.shadowColor = "rgba(190,226,131,.5)"; ctx.shadowBlur = 10; ctx.strokeStyle = "#c3dc88"; ctx.lineWidth = 3;
  ctx.strokeRect(-20, -55, 40, 55); ctx.shadowBlur = 0; ctx.fillStyle = "rgba(63,93,61,.86)"; ctx.fillRect(-18, -53, 36, 51);
  ctx.fillStyle = "#eef6c8"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = "900 17px system-ui";
  ctx.fillText(event.multiply ? "×2" : "+" + event.amount, 0, -32); ctx.restore();
}
function drawZombie(x, y, scale, boss, healthRatio) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale * (boss ? 1.4 : 1), scale * (boss ? 1.4 : 1));
  ctx.fillStyle = "rgba(12,16,13,.28)"; ctx.beginPath(); ctx.ellipse(0, 1, 18, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#394638"; ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(-6, -8); ctx.lineTo(-11, 5); ctx.moveTo(6, -8); ctx.lineTo(10, 5); ctx.stroke();
  ctx.strokeStyle = "#76846a"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-8, -25); ctx.lineTo(-16, -17); ctx.lineTo(-13, -8); ctx.moveTo(8, -25); ctx.lineTo(15, -16); ctx.lineTo(10, -8); ctx.stroke();
  ctx.fillStyle = boss ? "#606f55" : "#708265"; roundedRect(-10, -31, 20, 25, 6); ctx.fill();
  ctx.fillStyle = "#9a584c"; ctx.beginPath(); ctx.arc(0, -38, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#d7cba0"; ctx.beginPath(); ctx.arc(-3, -39, 1.5, 0, Math.PI * 2); ctx.arc(4, -39, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(13,20,16,.78)"; roundedRect(-13, -55, 26, 4, 2); ctx.fill();
  ctx.fillStyle = healthRatio > .5 ? "#c3dc88" : "#e48965"; roundedRect(-12, -54, 24 * Math.max(0, healthRatio), 2, 1); ctx.fill();
  ctx.restore();
}
function drawBarricade(x, y, scale) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.fillStyle = "rgba(12,15,13,.27)"; ctx.beginPath(); ctx.ellipse(0, 1, 25, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#3a2f28"; ctx.fillRect(-22, -19, 44, 18); ctx.fillStyle = "#d68b58";
  ctx.beginPath(); ctx.moveTo(-18, -18); ctx.lineTo(-10, -18); ctx.lineTo(-3, -2); ctx.lineTo(-11, -2); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(1, -18); ctx.lineTo(9, -18); ctx.lineTo(16, -2); ctx.lineTo(8, -2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#8c7254"; ctx.fillRect(-25, -21, 50, 3); ctx.restore();
}
function drawSupply(x, y, scale) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.fillStyle = "rgba(12,15,13,.3)"; ctx.beginPath(); ctx.ellipse(0, 2, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#8c6746"; ctx.fillRect(-13, -20, 26, 20); ctx.fillStyle = "#c1a16c"; ctx.fillRect(-12, -20, 24, 4); ctx.fillRect(-2, -19, 4, 18);
  ctx.strokeStyle = "#dec68c"; ctx.lineWidth = 1; ctx.strokeRect(-13, -20, 26, 20);
  ctx.fillStyle = "#e5d6a3"; ctx.font = "900 8px system-ui"; ctx.textAlign = "center"; ctx.fillText("+", 0, -8); ctx.restore();
}
function drawSquad(x, y, count) {
  ctx.save(); ctx.translate(x, y);
  const size = Math.max(.7, Math.min(1.2, canvasWidth / 680)); ctx.scale(size, size);
  ctx.fillStyle = "rgba(8,12,10,.33)"; ctx.beginPath(); ctx.ellipse(0, 6, 40, 14, 0, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < Math.min(9, count); i += 1) {
    const row = Math.floor(i / 3); const col = i % 3;
    ctx.save(); ctx.translate((col - 1) * 18 + (row % 2 ? 8 : 0), row * 17); ctx.scale(1 - row * .1, 1 - row * .1);
    ctx.strokeStyle = "#283a30"; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(-4, 2); ctx.lineTo(-6, 10); ctx.moveTo(4, 2); ctx.lineTo(6, 10); ctx.stroke();
    ctx.fillStyle = i === 0 ? "#a9b17e" : "#879477"; roundedRect(-7, -7, 14, 14, 4); ctx.fill();
    ctx.fillStyle = "#c6a47d"; ctx.beginPath(); ctx.arc(0, -11, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#424f40"; ctx.fillRect(-6, -16, 12, 4);
    ctx.strokeStyle = "#b4bc8c"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(5, -1); ctx.lineTo(9, -17); ctx.stroke();
    ctx.fillStyle = "#d7d9ad"; ctx.fillRect(8, -19, 2, 5); ctx.restore();
  }
  if (count > 9) { ctx.fillStyle = "#e4e8d4"; ctx.font = "700 9px system-ui"; ctx.textAlign = "center"; ctx.fillText("+" + (count - 9), 0, 53); }
  ctx.restore();
}

function drawEvents(w, h) {
  const cx = w / 2; const horizon = h * .25; const playerY = h * .82;
  const topHalf = w * .085; const bottomHalf = w * .46;
  const positionFor = (event) => {
    const p = Math.max(0, Math.min(1, 1 - (event.at - run.distance) / 235));
    return { x: cx + laneValues[event.lane] * (topHalf + p * (bottomHalf - topHalf)) * .67, y: horizon + p * (playerY - horizon), scale: .28 + p * .9 };
  };
  const visible = run.events.filter((event) => !event.resolved && event.at - run.distance >= -8 && event.at - run.distance <= 235).sort((a, b) => b.at - a.at);
  for (const event of visible) {
    const { x, y, scale } = positionFor(event);
    if (event.type === "gate") drawGate(x, y, scale, event);
    else if (event.type === "zombie") drawZombie(x, y, scale, Boolean(event.boss), event.hp / event.hpMax);
    else if (event.type === "barricade") drawBarricade(x, y, scale);
    else drawSupply(x, y, scale);
  }
  for (const bullet of run.bullets) {
    const target = run.events.find((event) => event.id === bullet.targetId);
    if (!target) continue;
    const { x, y } = positionFor(target);
    ctx.strokeStyle = "rgba(255,224,151,.86)"; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(cx + laneValues[run.playerLane] * bottomHalf * .67, playerY - 16); ctx.lineTo(x, y - 12); ctx.stroke();
  }
}
function renderRun() {
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  drawBackground(canvasWidth, canvasHeight, run.distance);
  drawEvents(canvasWidth, canvasHeight);
  drawSquad(canvasWidth / 2 + laneValues[run.playerLane] * canvasWidth * .46 * .67, canvasHeight * .82, run.team);
  if (run.hitFlash > 0) { ctx.fillStyle = "rgba(170,53,42," + run.hitFlash * .3 + ")"; ctx.fillRect(0, 0, canvasWidth, canvasHeight); }
}
function frame(timestamp) {
  if (!lastFrame) lastFrame = timestamp;
  const dt = Math.min(.045, Math.max(0, (timestamp - lastFrame) / 1000)); lastFrame = timestamp;
  if (activeScreen === "mission" && pageVisible) updateRun(dt);
  if (activeScreen === "mission") renderRun();
  requestAnimationFrame(frame);
}
function laneFromPointer(event) {
  const rect = canvas.getBoundingClientRect(); const x = (event.clientX - rect.left) / rect.width;
  steerTo(x < .34 ? 0 : x > .66 ? 2 : 1);
}

$("deploy-button").addEventListener("click", startRun);
$("brand-home").addEventListener("click", (event) => {
  event.preventDefault();
  if (activeScreen === "mission" && run && !run.finished) finishRun("evacuated");
  else { run = null; showScreen("shelter"); }
});
$("wall-upgrade").addEventListener("click", upgradeWall);
$("armory-upgrade").addEventListener("click", upgradeArmory);
$("evacuate-button").addEventListener("click", () => { if (run && !run.finished) finishRun("evacuated"); });
$("return-button").addEventListener("click", () => { run = null; showScreen("shelter"); });
document.querySelectorAll("[data-lane]").forEach((button) => button.addEventListener("click", () => steerTo(Number(button.dataset.lane))));
canvas.addEventListener("pointerdown", (event) => { pointerDown = true; canvas.setPointerCapture(event.pointerId); laneFromPointer(event); });
canvas.addEventListener("pointermove", (event) => { if (pointerDown) laneFromPointer(event); });
canvas.addEventListener("pointerup", () => { pointerDown = false; });
canvas.addEventListener("pointercancel", () => { pointerDown = false; });
window.addEventListener("keydown", (event) => {
  if (activeScreen !== "mission") return;
  const key = event.key.toLowerCase();
  if (["arrowleft", "arrowright", "a", "d", " "].includes(key)) event.preventDefault();
  if (key === "arrowleft" || key === "a") steerTo(run.playerLane - 1);
  if (key === "arrowright" || key === "d") steerTo(run.playerLane + 1);
  if (key === "escape") finishRun("evacuated");
});
document.addEventListener("visibilitychange", () => { pageVisible = !document.hidden; lastFrame = 0; });
window.addEventListener("resize", resizeCanvas, { passive: true });
if ("ResizeObserver" in window) new ResizeObserver(resizeCanvas).observe(canvas);
renderShelter();
requestAnimationFrame(frame);
