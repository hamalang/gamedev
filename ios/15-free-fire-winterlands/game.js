(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const canvas = $("arena");
  const ctx = canvas.getContext("2d");
  const WORLD = { w: 1200, h: 810 };
  const MOVE_SPEED = 210;
  const BOT_COUNT = 10;
  const zonePhases = [
    { at: 7, duration: 6, x: 650, y: 435, r: 465 },
    { at: 20, duration: 6, x: 760, y: 390, r: 360 },
    { at: 33, duration: 6, x: 690, y: 510, r: 270 },
    { at: 46, duration: 6, x: 745, y: 460, r: 185 },
    { at: 58, duration: 6, x: 690, y: 430, r: 112 }
  ];
  const spawnPoints = [
    [205, 188], [438, 170], [825, 170], [1030, 290], [1050, 565],
    [830, 708], [570, 704], [320, 700], [162, 474], [900, 433]
  ];
  const lootSeeds = [
    { id: "rifle", kind: "rifle", x: 415, y: 450, label: "RIFLE CRATE" },
    { id: "ammo-a", kind: "ammo", x: 515, y: 570, label: "AMMO" },
    { id: "supply-a", kind: "supply", x: 565, y: 392, label: "SUPPLY DROP" },
    { id: "medkit-a", kind: "medkit", x: 772, y: 544, label: "MEDKIT" },
    { id: "supply-b", kind: "supply", x: 920, y: 610, label: "SUPPLY DROP" },
    { id: "armor-a", kind: "armor", x: 330, y: 285, label: "ARMOR" },
    { id: "ammo-b", kind: "ammo", x: 732, y: 655, label: "AMMO" },
    { id: "medkit-b", kind: "medkit", x: 275, y: 555, label: "MEDKIT" }
  ];
  const cabins = [
    { x: 280, y: 290, w: 72, h: 48, name: "NORTH CAMP" },
    { x: 438, y: 330, w: 84, h: 55, name: "FROST CASTLE" },
    { x: 864, y: 286, w: 69, h: 50, name: "EAST WATCH" },
    { x: 870, y: 665, w: 85, h: 54, name: "OWL LANDING" },
    { x: 254, y: 625, w: 67, h: 46, name: "RIDGE HUT" }
  ];
  const trees = makeTrees();
  const flakes = makeFlakes();
  let landing = "castle";
  let phase = "ready";
  let player = null;
  let bots = [];
  let loot = [];
  let yeti = { x: 632, y: 350, captured: false };
  let owl = { x: 1090, y: 202 };
  let elapsed = 0;
  let kills = 0;
  let supplyCount = 0;
  let matchStart = 0;
  let lastFrame = 0;
  let lastHud = 0;
  let fireHeld = false;
  let fireAt = 0;
  let aimAngle = 0;
  let pointerAiming = false;
  let toastTimeout = 0;
  let outsideZone = false;
  let rafId = 0;
  const pressed = new Set();
  let canvasRect = null;

  function makeTrees() {
    let seed = 92841;
    const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const result = [];
    for (let i = 0; i < 78; i += 1) {
      const x = 38 + rand() * 1124;
      const y = 45 + rand() * 720;
      const nearCabin = cabins.some((c) => Math.abs(x - c.x) < c.w * 0.8 && Math.abs(y - c.y) < c.h * 1.5);
      const nearYeti = Math.hypot(x - 632, y - 350) < 75;
      const nearOwl = Math.hypot(x - 1090, y - 202) < 95;
      const nearSpawn = Math.hypot(x - 490, y - 470) < 75;
      if (!nearCabin && !nearYeti && !nearOwl && !nearSpawn) result.push({ x, y, s: 0.7 + rand() * 0.65, tint: Math.floor(rand() * 3) });
    }
    return result;
  }

  function makeFlakes() {
    let seed = 52071;
    const rand = () => { seed = (seed * 48271) % 2147483647; return (seed - 1) / 2147483646; };
    return Array.from({ length: 260 }, () => ({ x: rand() * WORLD.w, y: rand() * WORLD.h, r: 0.5 + rand() * 1.1, a: 0.12 + rand() * 0.23 }));
  }

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    canvasRect = rect;
    const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(canvas.width / WORLD.w, 0, 0, canvas.height / WORLD.h, 0, 0);
    draw();
  }

  function getZone(time = elapsed) {
    let previous = { x: 610, y: 420, r: 570 };
    let stage = 0;
    for (let i = 0; i < zonePhases.length; i += 1) {
      const p = zonePhases[i];
      if (time < p.at) return { ...previous, stage, nextAt: p.at, collapsing: false };
      const t = Math.max(0, Math.min(1, (time - p.at) / p.duration));
      const current = { x: previous.x + (p.x - previous.x) * t, y: previous.y + (p.y - previous.y) * t, r: previous.r + (p.r - previous.r) * t };
      if (t < 1) return { ...current, stage: i + 1, nextAt: p.at + p.duration, collapsing: true };
      previous = { x: p.x, y: p.y, r: p.r };
      stage = i + 1;
    }
    return { ...previous, stage, nextAt: Infinity, collapsing: false };
  }

  function startMatch() {
    phase = "active";
    elapsed = 0;
    kills = 0;
    supplyCount = 0;
    matchStart = performance.now();
    lastFrame = matchStart;
    outsideZone = false;
    fireHeld = false;
    fireAt = 0;
    pressed.clear();
    yeti = { x: 632, y: 350, captured: false };
    owl = { x: 1090, y: 202 };
    const start = landing === "castle" ? { x: 490, y: 475 } : { x: 176, y: 648 };
    player = {
      x: start.x, y: start.y, hp: 100, armor: 0, angle: 0, ammo: 12, reserve: 36,
      medkits: 1, weapon: "M9 SIDEARM", weaponShort: "M9", damage: 29, interval: 0.34, range: 470,
      supplies: 0, eventTokens: 0, capturing: false, captureProgress: 0, looted: 0, alive: true
    };
    const offsets = spawnPoints.map((p, i) => ({
      id: i, x: p[0] + (Math.random() - 0.5) * 34, y: p[1] + (Math.random() - 0.5) * 34,
      hp: 100, alive: true, nextShot: performance.now() + 800 + Math.random() * 2100,
      strafe: Math.random() < 0.5 ? -1 : 1, speed: 51 + Math.random() * 12, hitUntil: 0
    }));
    bots = offsets;
    loot = lootSeeds.map((item) => ({ ...item, collected: false }));
    $("start-overlay").hidden = true;
    $("result-overlay").hidden = true;
    $("match-state").textContent = "ON THE GROUND";
    $("location-label").textContent = landing === "castle" ? "FROST CASTLE · BERMUDA" : "SNOWY RIDGE · BERMUDA";
    $("field-tip").textContent = landing === "castle"
      ? "A rifle is close to your drop. Capture the Yeti sculpture, then collect two blue supply crates."
      : "The ridge gives you room to loot before moving toward the Castle. Watch the ring timer. ";
    updateHud(true);
    toast(landing === "castle" ? "Landed at Frost Castle. Loot nearby, then capture the Yeti." : "Landed at Snowy Ridge. Find a weapon and rotate toward the event.");
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(frame);
  }

  function resetMatch() {
    phase = "ready";
    player = null;
    bots = [];
    loot = [];
    elapsed = 0;
    kills = 0;
    supplyCount = 0;
    pressed.clear();
    fireHeld = false;
    $("start-overlay").hidden = false;
    $("result-overlay").hidden = true;
    $("zone-warning").hidden = true;
    $("match-state").textContent = "DROP SHIP READY";
    $("location-label").textContent = landing === "castle" ? "BERMUDA · FROST CASTLE" : "BERMUDA · SNOWY RIDGE";
    updateHud(true);
    draw();
  }

  function frame(now) {
    if (phase !== "active") return;
    const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    elapsed = (now - matchStart) / 1000;
    update(dt, now);
    draw();
    if (now - lastHud > 120) { updateHud(); lastHud = now; }
    if (phase === "active") rafId = requestAnimationFrame(frame);
  }

  function update(dt, now) {
    if (player && player.alive) {
      if (!player.capturing) movePlayer(dt);
      else updateCapture(dt);
      if (fireHeld && now / 1000 >= fireAt) fire(now);
      const zone = getZone();
      const out = Math.hypot(player.x - zone.x, player.y - zone.y) > zone.r - 8;
      $("zone-warning").hidden = !out || elapsed < 7;
      if (out && elapsed >= 7) {
        player.hp -= 8.5 * dt;
        if (!outsideZone) toast("Outside the safe zone — move into the circle.");
      }
      outsideZone = out;
      if (player.hp <= 0) { player.hp = 0; endMatch("loss", "ELIMINATED", "The storm or a rival forced you out. Drop back in and try a new route."); return; }
    }

    updateBots(dt, now);
    if (phase !== "active") return;
    if (player && bots.every((bot) => !bot.alive)) {
      endMatch("win", "LAST SURVIVOR", "All local rivals are down. You won the survival drill.");
      return;
    }
    if (player && player.capturing && player.captureProgress >= 2.6) {
      player.capturing = false;
      player.captureProgress = 0;
      yeti.captured = true;
      player.eventTokens = 1;
      toast("Yeti sculpture secured. Carry its token to the Snowy Owl.");
      updateObjectives();
    }
    if (player && player.hp > 0 && elapsed > 74) {
      endMatch("loss", "AREA COLLAPSED", "The event area closed before you could escape.");
    }
  }

  function movePlayer(dt) {
    let dx = (pressed.has("right") ? 1 : 0) - (pressed.has("left") ? 1 : 0);
    let dy = (pressed.has("down") ? 1 : 0) - (pressed.has("up") ? 1 : 0);
    if (!dx && !dy) return;
    const length = Math.hypot(dx, dy);
    dx /= length; dy /= length;
    player.x = clamp(player.x + dx * MOVE_SPEED * dt, 22, WORLD.w - 22);
    player.y = clamp(player.y + dy * MOVE_SPEED * dt, 22, WORLD.h - 22);
    player.angle = Math.atan2(dy, dx);
    if (player.capturing) player.capturing = false;
  }

  function updateCapture(dt) {
    if (pressed.size) {
      player.capturing = false;
      player.captureProgress = 0;
      movePlayer(dt);
      return;
    }
    if (!yeti.captured && Math.hypot(player.x - yeti.x, player.y - yeti.y) <= 53) {
      player.captureProgress += dt;
    } else {
      player.capturing = false;
      player.captureProgress = 0;
    }
  }

  function updateBots(dt, now) {
    const zone = getZone();
    for (const bot of bots) {
      if (!bot.alive) continue;
      const out = Math.hypot(bot.x - zone.x, bot.y - zone.y) > zone.r;
      if (out && elapsed >= 7) bot.hp -= 7.2 * dt;
      if (bot.hp <= 0) { bot.alive = false; continue; }
      const candidates = bots.filter((other) => other !== bot && other.alive).map((other) => ({ target: other, x: other.x, y: other.y, player: false }));
      if (player && player.alive) candidates.push({ target: player, x: player.x, y: player.y, player: true });
      let target = null;
      let nearest = Infinity;
      for (const candidate of candidates) {
        const d = Math.hypot(candidate.x - bot.x, candidate.y - bot.y);
        if (d < nearest) { nearest = d; target = candidate; }
      }
      if (target && nearest < 385) {
        if (nearest > 177) {
          const speed = bot.speed * dt;
          bot.x += (target.x - bot.x) / nearest * speed;
          bot.y += (target.y - bot.y) / nearest * speed;
        } else {
          const strafe = bot.strafe * bot.speed * 0.34 * dt;
          bot.x += (-((target.y - bot.y) / nearest) * strafe);
          bot.y += (((target.x - bot.x) / nearest) * strafe);
        }
        if (nearest < 320 && now >= bot.nextShot) {
          bot.nextShot = now + 900 + Math.random() * 650;
          if (target.player) {
            const raw = 5.5 + Math.random() * 5;
            const blocked = Math.min(player.armor, raw * 0.42);
            player.armor = Math.max(0, player.armor - blocked);
            player.hp -= raw - blocked;
          } else {
            target.target.hp -= 10 + Math.random() * 8;
            target.target.hitUntil = now + 150;
            if (target.target.hp <= 0) target.target.alive = false;
          }
        }
      } else {
        const towardX = zone.x - bot.x;
        const towardY = zone.y - bot.y;
        const d = Math.hypot(towardX, towardY) || 1;
        if (d > 120) { bot.x += towardX / d * bot.speed * 0.35 * dt; bot.y += towardY / d * bot.speed * 0.35 * dt; }
      }
      bot.x = clamp(bot.x, 18, WORLD.w - 18);
      bot.y = clamp(bot.y, 18, WORLD.h - 18);
    }
  }

  function fire(now = performance.now()) {
    if (phase !== "active" || !player || player.ammo <= 0) {
      if (player && player.ammo <= 0) toast("Out of rounds. Find ammo or a fresh weapon.");
      fireHeld = false;
      return;
    }
    fireAt = now / 1000 + player.interval;
    player.ammo -= 1;
    const target = findAimTarget();
    if (target) {
      target.hp -= player.damage;
      target.hitUntil = now + 120;
      aimAngle = Math.atan2(target.y - player.y, target.x - player.x);
      player.angle = aimAngle;
      addTracer(target.x, target.y, now);
      if (target.hp <= 0) {
        target.alive = false;
        kills += 1;
        if (kills === 1) toast("Rival down. Keep moving before the zone shifts.");
      }
    } else {
      addTracer(player.x + Math.cos(aimAngle) * 300, player.y + Math.sin(aimAngle) * 300, now);
    }
    updateHud();
  }

  function findAimTarget() {
    if (!player) return null;
    const living = bots.filter((bot) => bot.alive);
    if (!living.length) return null;
    if (!pointerAiming) {
      return living.reduce((best, bot) => {
        const d = Math.hypot(bot.x - player.x, bot.y - player.y);
        return d < (best ? best.distance : player.range) ? { bot, distance: d } : best;
      }, null)?.bot || null;
    }
    let best = null;
    let bestDistance = Infinity;
    for (const bot of living) {
      const dx = bot.x - player.x, dy = bot.y - player.y;
      const distance = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);
      if (distance <= player.range && Math.abs(angleDiff(angle, aimAngle)) < 0.46 && distance < bestDistance) {
        best = bot; bestDistance = distance;
      }
    }
    return best;
  }

  const tracers = [];
  function addTracer(x, y, now) { tracers.push({ x, y, fromX: player.x, fromY: player.y, until: now + 100 }); }

  function nearestLoot(maxDistance = 62) {
    if (!player) return null;
    let best = null, distance = maxDistance;
    for (const item of loot) {
      if (item.collected) continue;
      const d = Math.hypot(item.x - player.x, item.y - player.y);
      if (d < distance) { best = item; distance = d; }
    }
    return best;
  }

  function interact() {
    if (phase !== "active" || !player) return;
    const item = nearestLoot(66);
    if (item) { collectLoot(item); return; }
    const yetiDistance = Math.hypot(player.x - yeti.x, player.y - yeti.y);
    if (!yeti.captured && yetiDistance <= 62) {
      player.capturing = true;
      player.captureProgress = 0;
      toast("Hold position to secure the Yeti sculpture.");
      updateHud();
      return;
    }
    const owlDistance = Math.hypot(player.x - owl.x, player.y - owl.y);
    if (owlDistance <= 75) {
      if (!yeti.captured || supplyCount < 2) {
        toast(!yeti.captured ? "Capture a Yeti sculpture before escaping." : "Collect two supply crates before escaping.");
      } else {
        player.eventTokens = 1;
        endMatch("win", "OWL EXTRACTION", "You captured the Yeti, secured supplies, and escaped the Frost Castle.");
      }
      return;
    }
    toast("Move closer to a marked crate, Yeti sculpture, or Owl updraft.");
  }

  function collectLoot(item) {
    item.collected = true;
    player.looted += 1;
    if (item.kind === "rifle") {
      player.weapon = "WOODPECKER RIFLE";
      player.weaponShort = "RIFLE";
      player.damage = 38;
      player.interval = 0.43;
      player.range = 570;
      player.ammo += 12;
      player.reserve += 24;
      toast("Woodpecker rifle equipped. More range, slower shots.");
    } else if (item.kind === "ammo") {
      player.reserve = Math.min(96, player.reserve + 18);
      toast("Ammo collected. Reserve rounds added.");
    } else if (item.kind === "supply") {
      supplyCount = Math.min(2, supplyCount + 1);
      player.supplies = supplyCount;
      toast("Supply crate secured · " + supplyCount + " of 2 for the Owl.");
    } else if (item.kind === "medkit") {
      player.medkits = Math.min(3, player.medkits + 1);
      toast("Medkit added to your field kit.");
    } else if (item.kind === "armor") {
      player.armor = Math.min(75, player.armor + 55);
      toast("Armor plates equipped.");
    }
    updateObjectives();
    updateHud();
  }

  function useMedkit() {
    if (phase !== "active" || !player || player.medkits < 1 || player.hp >= 92) return;
    player.medkits -= 1;
    player.hp = Math.min(100, player.hp + 42);
    toast("Medkit used · health restored.");
    updateHud();
  }

  function endMatch(outcome, title, copy) {
    if (phase !== "active") return;
    phase = outcome;
    fireHeld = false;
    player.capturing = false;
    const won = outcome === "win";
    const completeEvent = won && yeti.captured && supplyCount >= 2;
    if (completeEvent) player.eventTokens = 1;
    $("result-kicker").textContent = won ? (completeEvent ? "WINTERLANDS EVENT COMPLETE" : "MATCH VICTORY") : "MATCH OVER";
    $("result-title").textContent = title;
    $("result-copy").textContent = copy;
    $("result-kills").textContent = kills;
    $("result-loot").textContent = supplyCount;
    $("result-time").textContent = formatTime(elapsed);
    $("result-overlay").hidden = false;
    $("zone-warning").hidden = true;
    $("match-state").textContent = won ? "MATCH WON" : "MATCH ENDED";
    $("token-status").textContent = completeEvent ? "1 TOKEN EARNED" : "NOT EARNED";
    $("event-token-count").textContent = completeEvent ? "1" : "0";
    $("event-progress-bar").style.width = completeEvent ? "100%" : (Math.min(100, (yeti.captured ? 34 : 0) + supplyCount * 22)) + "%";
    updateHud(true);
  }

  function updateObjectives() {
    $("objective-yeti").classList.toggle("complete", yeti.captured);
    $("objective-yeti").querySelector("em").textContent = yeti.captured ? "SECURED" : "—";
    $("objective-supplies").classList.toggle("complete", supplyCount >= 2);
    $("supply-count").textContent = supplyCount + " / 2";
    $("objective-owl").classList.toggle("complete", phase === "win" && yeti.captured && supplyCount >= 2);
    $("token-status").textContent = phase === "win" && yeti.captured && supplyCount >= 2 ? "1 TOKEN EARNED" : (yeti.captured && supplyCount >= 2 ? "READY TO SECURE" : "NOT SECURED");
    const progress = (yeti.captured ? 34 : 0) + Math.min(2, supplyCount) * 22;
    $("event-progress-bar").style.width = progress + "%";
  }

  function updateHud(force = false) {
    const active = phase === "active" && player;
    $("alive-value").textContent = active ? String(1 + bots.filter((bot) => bot.alive).length) : "11";
    $("kills-value").textContent = String(kills);
    const zone = getZone();
    $("zone-value").textContent = active ? (zone.stage === 0 ? "SAFE" : "PHASE 0" + Math.min(zone.stage, 5)) : "WAITING";
    const secs = active ? Math.max(0, Number.isFinite(zone.nextAt) ? zone.nextAt - elapsed : 0) : null;
    $("timer-value").textContent = active ? formatTime(secs) : "—:—";
    $("health-value").textContent = active ? String(Math.ceil(player.hp)) : "100";
    $("health-bar").style.width = (active ? Math.max(0, player.hp) : 100) + "%";
    $("armor-value").textContent = active ? String(Math.floor(player.armor)) : "0";
    $("weapon-name").textContent = active ? player.weaponShort : "M9";
    $("ammo-value").textContent = active ? String(player.ammo) : "12";
    $("reserve-value").textContent = active ? String(player.reserve) : "36";
    $("primary-name").textContent = active ? player.weapon : "M9 SIDEARM";
    $("weapon-tier").textContent = active && player.weaponShort === "RIFLE" ? "T2" : "T1";
    $("medkit-count").textContent = active ? String(player.medkits) : "1";
    $("supplies-count").textContent = active ? String(player.supplies) : "0";
    $("event-token-count").textContent = active ? String(player.eventTokens) : (phase === "win" && yeti.captured && supplyCount >= 2 ? "1" : "0");
    $("backpack-count").textContent = active ? String(Math.min(5, player.looted)) : "0";
    $("interact-button").disabled = !active;
    $("fire-button").disabled = !active;
    $("medkit-button").disabled = !active || player.medkits < 1 || player.hp > 92;
    if (active) updateInteractionLabel();
    else {
      $("interact-label").textContent = "INTERACT";
      $("interact-hint").textContent = "MOVE NEAR AN ITEM";
    }
    if (active && !force) {
      const n = nearestLoot(70);
      const yi = Math.hypot(player.x - yeti.x, player.y - yeti.y) < 75;
      const owlNear = Math.hypot(player.x - owl.x, player.y - owl.y) < 85;
      if (n) $("field-tip").textContent = n.kind === "supply" ? "Supply crates count toward the Owl escape. Pick them up with INTERACT." : n.kind === "rifle" ? "A weapon upgrade is in reach. Pick it up with INTERACT." : "Useful loot is within reach. Pick it up with INTERACT.";
      else if (yi && !yeti.captured) $("field-tip").textContent = "Hold position while capturing. Movement or leaving the circle resets the capture.";
      else if (owlNear) $("field-tip").textContent = yeti.captured && supplyCount >= 2 ? "The escape requirements are met. Interact with the Snowy Owl to extract." : "The Owl is ready when you carry a Yeti token and two supply crates.";
    }
  }

  function updateInteractionLabel() {
    const button = $("interact-button");
    const item = nearestLoot(72);
    if (item) {
      $("interact-label").textContent = item.kind === "supply" ? "TAKE SUPPLY" : item.kind === "rifle" ? "TAKE RIFLE" : item.kind === "medkit" ? "TAKE MEDKIT" : item.kind === "armor" ? "TAKE ARMOR" : "TAKE AMMO";
      $("interact-hint").textContent = item.label;
      return;
    }
    const yd = Math.hypot(player.x - yeti.x, player.y - yeti.y);
    if (!yeti.captured && yd <= 75) {
      $("interact-label").textContent = player.capturing ? "CAPTURING" : "CAPTURE YETI";
      $("interact-hint").textContent = player.capturing ? Math.max(0, 2.6 - player.captureProgress).toFixed(1) + " SEC · HOLD STILL" : "HOLD POSITION · 2.6 SEC";
      return;
    }
    if (Math.hypot(player.x - owl.x, player.y - owl.y) <= 90) {
      $("interact-label").textContent = "RIDE THE OWL";
      $("interact-hint").textContent = yeti.captured && supplyCount >= 2 ? "ESCAPE THE COLLAPSE" : "NEED YETI + 2 SUPPLIES";
      return;
    }
    $("interact-label").textContent = "INTERACT";
    $("interact-hint").textContent = "MOVE NEAR AN ITEM";
    button.disabled = false;
  }

  function updateCoords() {
    if (!player) return;
    const north = Math.round(100 - (player.y / WORLD.h) * 100);
    const east = Math.round((player.x / WORLD.w) * 100);
    $("coordinates").textContent = "N " + String(north).padStart(2, "0") + "° · E " + String(east).padStart(2, "0") + "°";
  }

  function toast(message) {
    const element = $("toast");
    element.textContent = message;
    element.classList.add("visible");
    window.clearTimeout(toastTimeout);
    toastTimeout = window.setTimeout(() => element.classList.remove("visible"), 1900);
  }

  function draw() {
    if (!canvas.width || !canvas.height) return;
    ctx.save();
    ctx.setTransform(canvas.width / WORLD.w, 0, 0, canvas.height / WORLD.h, 0, 0);
    drawTerrain();
    drawRoads();
    drawPond();
    drawCabins();
    drawTrees();
    drawLabels();
    drawEventMarkers();
    drawLoot();
    if (phase === "active" || phase === "win" || phase === "loss") {
      drawZone();
      bots.forEach((bot) => { if (bot.alive) drawBot(bot); });
      if (player) drawPlayer();
      drawTracers();
    } else {
      drawDropLine();
      drawSpawnPin();
    }
    ctx.restore();
  }

  function drawTerrain() {
    const grad = ctx.createLinearGradient(0, 0, WORLD.w, WORLD.h);
    grad.addColorStop(0, "#d8e8ea"); grad.addColorStop(0.52, "#c8dce0"); grad.addColorStop(1, "#b8d1d8");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, WORLD.w, WORLD.h);
    ctx.fillStyle = "#ecf4f2";
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(405, 0); ctx.lineTo(315, 158); ctx.lineTo(0, 220); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#abc8d0";
    ctx.beginPath(); ctx.moveTo(936, 0); ctx.lineTo(1200, 0); ctx.lineTo(1200, 204); ctx.lineTo(1080, 268); ctx.lineTo(970, 164); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#e3eeee";
    ctx.beginPath(); ctx.moveTo(0, 604); ctx.lineTo(224, 550); ctx.lineTo(444, 690); ctx.lineTo(418, 810); ctx.lineTo(0, 810); ctx.closePath(); ctx.fill();
    for (const f of flakes) { ctx.globalAlpha = f.a; ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "#a9c4cc4d"; ctx.lineWidth = 1;
    for (let x = 0; x < WORLD.w; x += 84) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 26, WORLD.h); ctx.stroke(); }
  }

  function drawRoads() {
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(-40, 555); ctx.bezierCurveTo(210, 496, 305, 470, 508, 468); ctx.bezierCurveTo(710, 466, 846, 360, 1065, 381); ctx.lineTo(1245, 420);
    ctx.strokeStyle = "#9bb5be"; ctx.lineWidth = 74; ctx.stroke();
    ctx.strokeStyle = "#d8e5e5"; ctx.lineWidth = 61; ctx.stroke();
    ctx.setLineDash([14, 18]); ctx.strokeStyle = "#a5bdc1"; ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(208, 830); ctx.bezierCurveTo(240, 685, 360, 570, 470, 453); ctx.bezierCurveTo(590, 322, 706, 286, 760, -25);
    ctx.strokeStyle = "#a6c0c4"; ctx.lineWidth = 43; ctx.stroke();
    ctx.strokeStyle = "#e3eded"; ctx.lineWidth = 33; ctx.stroke();
  }

  function drawPond() {
    ctx.save(); ctx.translate(1016, 526); ctx.rotate(-0.13);
    ctx.fillStyle = "#94becb"; ctx.beginPath(); ctx.ellipse(0, 0, 123, 72, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#d6edef"; ctx.beginPath(); ctx.ellipse(-4, -4, 108, 59, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#edf8f5"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(-19, 2, 73, 27, 0.1, 0.2, 2.65); ctx.stroke();
    ctx.strokeStyle = "#9ac2ca"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(22, 6, 53, 36, -0.3, 3.5, 5.7); ctx.stroke();
    ctx.restore();
  }

  function drawCabins() {
    for (const c of cabins) {
      ctx.fillStyle = "#809aa0"; ctx.fillRect(c.x - c.w / 2 + 5, c.y - c.h / 2 + 8, c.w, c.h);
      ctx.fillStyle = "#846f60"; ctx.fillRect(c.x - c.w / 2, c.y - c.h / 2, c.w, c.h);
      ctx.fillStyle = "#dae6e2"; ctx.beginPath(); ctx.moveTo(c.x - c.w / 2 - 9, c.y - c.h / 2 + 4); ctx.lineTo(c.x - c.w / 2 + 4, c.y - c.h / 2 - 15); ctx.lineTo(c.x + c.w / 2 + 11, c.y - c.h / 2 - 13); ctx.lineTo(c.x + c.w / 2 + 7, c.y - c.h / 2 + 5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#647c81"; ctx.fillRect(c.x - c.w / 2 + 9, c.y - 1, 13, 15); ctx.fillRect(c.x + c.w / 2 - 24, c.y - c.h / 2 + 12, 11, 10);
      ctx.fillStyle = "#718990"; ctx.font = "700 8px system-ui"; ctx.textAlign = "center"; ctx.fillText(c.name, c.x, c.y + c.h / 2 + 16);
    }
  }

  function drawTrees() {
    for (const tree of trees) {
      const s = tree.s;
      ctx.fillStyle = "#718d8f"; ctx.beginPath(); ctx.ellipse(tree.x + 5 * s, tree.y + 7 * s, 14 * s, 7 * s, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = tree.tint === 0 ? "#24444a" : tree.tint === 1 ? "#31525a" : "#3d6268";
      ctx.beginPath(); ctx.moveTo(tree.x, tree.y - 29 * s); ctx.lineTo(tree.x - 19 * s, tree.y + 5 * s); ctx.lineTo(tree.x + 18 * s, tree.y + 5 * s); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(tree.x, tree.y - 16 * s); ctx.lineTo(tree.x - 23 * s, tree.y + 17 * s); ctx.lineTo(tree.x + 22 * s, tree.y + 17 * s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#e9f5f1"; ctx.beginPath(); ctx.moveTo(tree.x, tree.y - 29 * s); ctx.lineTo(tree.x - 9 * s, tree.y - 11 * s); ctx.lineTo(tree.x + 1 * s, tree.y - 8 * s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ebe9dc"; ctx.beginPath(); ctx.arc(tree.x - 3 * s, tree.y - 12 * s, 2.4 * s, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawLabels() {
    ctx.textAlign = "center"; ctx.font = "800 8px system-ui"; ctx.fillStyle = "#49656a";
    ctx.fillText("FROSTLINE", 690, 236); ctx.fillText("SNOWY RIDGE", 180, 754); ctx.fillText("FROZEN LAKE", 1017, 626);
    ctx.fillStyle = "#e8f2f0"; ctx.globalAlpha = 0.85;
    for (let i = 0; i < 7; i += 1) { const x = 55 + i * 147; const y = 95 + (i % 3) * 34; ctx.fillText("✳", x, y); }
    ctx.globalAlpha = 1;
  }

  function drawEventMarkers() {
    const pulse = 1 + Math.sin(performance.now() / 280) * 0.08;
    if (!yeti.captured) {
      ctx.save(); ctx.translate(yeti.x, yeti.y); ctx.scale(pulse, pulse);
      ctx.fillStyle = "#44b8c46c"; ctx.beginPath(); ctx.arc(0, 0, 49, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#4bb7c7"; ctx.lineWidth = 2; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.arc(0, 0, 45, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      drawYeti(0, -2, 1);
      ctx.fillStyle = "#225969"; ctx.font = "900 8px system-ui"; ctx.textAlign = "center"; ctx.fillText("YETI SCULPTURE", 0, 65);
      ctx.restore();
    } else {
      ctx.save(); ctx.translate(yeti.x, yeti.y); ctx.fillStyle = "#a9dd94"; ctx.strokeStyle = "#f1e7ad"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 27, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#23433a"; ctx.font = "900 10px system-ui"; ctx.textAlign = "center"; ctx.fillText("✓", 0, 4); ctx.restore();
    }
    ctx.save(); ctx.translate(owl.x, owl.y);
    ctx.fillStyle = "#73cad15b"; ctx.beginPath(); ctx.arc(0, 0, 47 * pulse, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#62b9c6"; ctx.lineWidth = 2; ctx.setLineDash([4, 5]); ctx.beginPath(); ctx.arc(0, 0, 39, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = "#3f7380"; ctx.beginPath(); ctx.ellipse(0, 2, 14, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ecf8f1"; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.quadraticCurveTo(-28, -25, -34, -4); ctx.quadraticCurveTo(-18, 3, -6, 8); ctx.fill();
    ctx.beginPath(); ctx.moveTo(8, 0); ctx.quadraticCurveTo(28, -25, 34, -4); ctx.quadraticCurveTo(18, 3, 6, 8); ctx.fill();
    ctx.fillStyle = "#f4d18b"; ctx.beginPath(); ctx.arc(0, -4, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#255260"; ctx.font = "900 8px system-ui"; ctx.textAlign = "center"; ctx.fillText("SNOWY OWL UPDRAFT", 0, 59); ctx.restore();
  }

  function drawYeti(x, y, scale = 1) {
    ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
    ctx.fillStyle = "#47717b"; ctx.beginPath(); ctx.ellipse(2, 20, 18, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#eff6f2"; ctx.beginPath(); ctx.ellipse(0, 9, 12, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -8, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#668b93"; ctx.beginPath(); ctx.arc(-5, -10, 3, 0, Math.PI * 2); ctx.arc(5, -10, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#85dce1"; ctx.beginPath(); ctx.arc(-3, -8, 1, 0, Math.PI * 2); ctx.arc(3, -8, 1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#d3edf0"; ctx.fillRect(-15, 3, 4, 13); ctx.fillRect(11, 3, 4, 13);
    ctx.restore();
  }

  function drawLoot() {
    for (const item of loot) {
      if (item.collected) continue;
      const color = item.kind === "supply" ? "#52c0d4" : item.kind === "rifle" ? "#edc578" : item.kind === "medkit" ? "#e99086" : item.kind === "armor" ? "#a0b5d3" : "#d2e39c";
      ctx.save(); ctx.translate(item.x, item.y);
      ctx.fillStyle = color + "48"; ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#eaf3ed"; ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(-11, -10, 22, 20, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = color; ctx.font = "900 12px system-ui"; ctx.textAlign = "center";
      ctx.fillText(item.kind === "supply" ? "▰" : item.kind === "rifle" ? "⌁" : item.kind === "medkit" ? "+" : item.kind === "armor" ? "⬟" : "•", 0, 4);
      ctx.fillStyle = "#35545a"; ctx.font = "800 6px system-ui"; ctx.fillText(item.label, 0, 20);
      ctx.restore();
    }
  }

  function drawZone() {
    const zone = getZone();
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, WORLD.w, WORLD.h); ctx.arc(zone.x, zone.y, zone.r, 0, Math.PI * 2, true);
    ctx.fillStyle = "#263e5680"; ctx.fill("evenodd");
    ctx.beginPath(); ctx.arc(zone.x, zone.y, zone.r, 0, Math.PI * 2);
    ctx.strokeStyle = zone.collapsing ? "#f4cb83" : "#93e4e3"; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = "#ffffff99"; ctx.lineWidth = 1; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.arc(zone.x, zone.y, zone.r - 6, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.restore();
  }

  function drawBot(bot) {
    const hit = performance.now() < bot.hitUntil;
    ctx.save(); ctx.translate(bot.x, bot.y);
    ctx.fillStyle = "#5f788044"; ctx.beginPath(); ctx.ellipse(3, 8, 14, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = hit ? "#ffe6c8" : "#974e4a"; ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#d7ded6"; ctx.beginPath(); ctx.arc(0, -4, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#594e4b"; ctx.fillRect(-6, 2, 12, 7);
    ctx.fillStyle = "#f0b08a"; ctx.fillRect(-2, -3, 2, 2); ctx.fillRect(2, -3, 2, 2);
    if (bot.hp < 100) { ctx.fillStyle = "#37535a"; ctx.fillRect(-13, -18, 26, 3); ctx.fillStyle = "#e28673"; ctx.fillRect(-13, -18, 26 * Math.max(0, bot.hp / 100), 3); }
    ctx.restore();
  }

  function drawPlayer() {
    ctx.save(); ctx.translate(player.x, player.y); ctx.rotate(player.angle);
    ctx.fillStyle = "#54727b66"; ctx.beginPath(); ctx.ellipse(2, 9, 16, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#315c69"; ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#b7eee7"; ctx.beginPath(); ctx.arc(-2, -3, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#385b63"; ctx.fillRect(2, -3, 17, 5);
    ctx.fillStyle = "#f0cd82"; ctx.fillRect(14, -2, 6, 3);
    ctx.strokeStyle = "#eaffdf"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 15, -1.5, 2.8); ctx.stroke();
    ctx.restore();
    if (player.capturing) {
      ctx.strokeStyle = "#e5d18c"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(player.x, player.y, 22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, player.captureProgress / 2.6)); ctx.stroke();
    }
  }

  function drawTracers() {
    const now = performance.now();
    for (let i = tracers.length - 1; i >= 0; i -= 1) {
      const t = tracers[i];
      if (t.until < now) { tracers.splice(i, 1); continue; }
      ctx.globalAlpha = Math.max(0, (t.until - now) / 100);
      ctx.strokeStyle = "#fff1b2"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(t.fromX, t.fromY); ctx.lineTo(t.x, t.y); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  function drawDropLine() {
    const start = landing === "castle" ? { x: 490, y: 475 } : { x: 176, y: 648 };
    ctx.strokeStyle = "#ffffff99"; ctx.lineWidth = 2; ctx.setLineDash([7, 9]); ctx.beginPath(); ctx.moveTo(start.x - 130, 120); ctx.lineTo(start.x, start.y); ctx.lineTo(start.x + 90, 695); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = "#496e79"; ctx.font = "800 8px system-ui"; ctx.textAlign = "center"; ctx.fillText("DROP ROUTE", start.x, 721);
  }

  function drawSpawnPin() {
    const p = landing === "castle" ? { x: 490, y: 475 } : { x: 176, y: 648 };
    const pulse = 1 + Math.sin(performance.now() / 220) * 0.12;
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(pulse, pulse);
    ctx.fillStyle = "#49b7c459"; ctx.beginPath(); ctx.arc(0, 0, 29, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#147b8f"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#196577"; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(8, 2); ctx.lineTo(2, 2); ctx.lineTo(2, 11); ctx.lineTo(-2, 11); ctx.lineTo(-2, 2); ctx.lineTo(-8, 2); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function eventToWorld(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: ((event.clientX - rect.left) / rect.width) * WORLD.w, y: ((event.clientY - rect.top) / rect.height) * WORLD.h };
  }

  canvas.addEventListener("pointermove", (event) => {
    if (phase !== "active" || !player) return;
    const point = eventToWorld(event);
    aimAngle = Math.atan2(point.y - player.y, point.x - player.x);
    pointerAiming = true;
    player.angle = aimAngle;
  });
  canvas.addEventListener("pointerdown", (event) => {
    if (phase !== "active" || !player) return;
    event.preventDefault();
    const point = eventToWorld(event);
    aimAngle = Math.atan2(point.y - player.y, point.x - player.x);
    pointerAiming = true;
    player.angle = aimAngle;
    fireHeld = true;
    canvas.setPointerCapture?.(event.pointerId);
  });
  canvas.addEventListener("pointerup", () => { fireHeld = false; });
  canvas.addEventListener("pointercancel", () => { fireHeld = false; });
  canvas.addEventListener("pointerleave", (event) => { if (event.pointerType === "mouse" && event.buttons === 0) pointerAiming = false; });

  document.querySelectorAll("[data-drop]").forEach((button) => button.addEventListener("click", () => {
    landing = button.dataset.drop;
    document.querySelectorAll("[data-drop]").forEach((choice) => { const selected = choice === button; choice.classList.toggle("selected", selected); choice.setAttribute("aria-pressed", String(selected)); });
    $("location-label").textContent = "BERMUDA · " + (landing === "castle" ? "FROST CASTLE" : "SNOWY RIDGE");
    draw();
  }));
  $("drop-button").addEventListener("click", startMatch);
  $("again-button").addEventListener("click", resetMatch);
  $("interact-button").addEventListener("click", interact);
  $("medkit-button").addEventListener("click", useMedkit);

  document.querySelectorAll("[data-move]").forEach((button) => {
    const direction = button.dataset.move;
    button.addEventListener("pointerdown", (event) => { event.preventDefault(); button.setPointerCapture?.(event.pointerId); pressed.add(direction); button.classList.add("pressed"); });
    const release = () => { pressed.delete(direction); button.classList.remove("pressed"); };
    button.addEventListener("pointerup", release); button.addEventListener("pointercancel", release); button.addEventListener("lostpointercapture", release);
    button.addEventListener("contextmenu", (event) => event.preventDefault());
  });

  const fireButton = $("fire-button");
  fireButton.addEventListener("pointerdown", (event) => { if (phase !== "active") return; event.preventDefault(); fireButton.setPointerCapture?.(event.pointerId); fireHeld = true; fireButton.classList.add("pressed"); });
  const releaseFire = () => { fireHeld = false; fireButton.classList.remove("pressed"); };
  fireButton.addEventListener("pointerup", releaseFire); fireButton.addEventListener("pointercancel", releaseFire); fireButton.addEventListener("lostpointercapture", releaseFire);

  document.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
    if (key === "w" || key === "arrowup") pressed.add("up");
    if (key === "s" || key === "arrowdown") pressed.add("down");
    if (key === "a" || key === "arrowleft") pressed.add("left");
    if (key === "d" || key === "arrowright") pressed.add("right");
    if ((key === " " || key === "f") && phase === "active") fireHeld = true;
    if (key === "e" && !event.repeat) interact();
    if (key === "h" && !event.repeat) useMedkit();
  });
  document.addEventListener("keyup", (event) => {
    const key = event.key.toLowerCase();
    if (key === "w" || key === "arrowup") pressed.delete("up");
    if (key === "s" || key === "arrowdown") pressed.delete("down");
    if (key === "a" || key === "arrowleft") pressed.delete("left");
    if (key === "d" || key === "arrowright") pressed.delete("right");
    if (key === " " || key === "f") fireHeld = false;
  });
  window.addEventListener("blur", () => { pressed.clear(); fireHeld = false; });
  window.addEventListener("resize", resizeCanvas);
  if ("ResizeObserver" in window) new ResizeObserver(resizeCanvas).observe(canvas);

  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
  function angleDiff(a, b) { return Math.atan2(Math.sin(a - b), Math.cos(a - b)); }
  function formatTime(seconds) {
    if (!Number.isFinite(seconds)) return "0:00";
    const s = Math.max(0, Math.ceil(seconds));
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  }

  updateHud(true);
  requestAnimationFrame(() => { resizeCanvas(); draw(); });
})();
