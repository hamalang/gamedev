(() => {
  "use strict";

  const KEY = "last-z-field-notes-v1";
  const $ = (id) => document.getElementById(id);
  const canvas = $("arena");
  const ctx = canvas.getContext("2d");
  const defaults = {
    rations: 42, scrap: 68, parts: 24, intel: 5, shelter: 2,
    armory: 1, fence: 1, morale: 78, pact: 2, selectedHero: 0,
    heroLevels: [1, 1, 1], runs: 0, best: 0, lastCache: "", lastCollect: 0
  };
  const heroes = [
    { name: "Mara Vale", job: "Scout", skill: "Pulse dash", ability: "PULSE", bio: "Quick on her feet, steady under pressure.", mark: "M", color: "#d1bd83" },
    { name: "Juno Pike", job: "Medic", skill: "Field patch", ability: "PATCH", bio: "Keeps the crew moving when the block turns rough.", mark: "J", color: "#87b8a5" },
    { name: "Tari Okafor", job: "Ranger", skill: "Arc flare", ability: "FLARE", bio: "Reads the street and makes every round count.", mark: "T", color: "#d69a70" }
  ];
  const infectedNames = ["Shambler", "Runner", "Drifter", "Bitten", "Lurker", "Ravager", "Wanderer", "Stalker"];
  let state = load();
  let run = null;
  let enemies = [];
  let bullets = [];
  let input = new Set();
  let targetId = null;
  let lastShot = 0;
  let abilityReadyAt = 0;
  let reloadUntil = 0;
  let lastFrame = 0;
  let toastTimer = 0;
  let noticeTimer = 0;
  let width = 0;
  let height = 0;
  let player = { x: 0.27, y: 0.57, facing: 1, flashUntil: 0 };

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "null");
      if (saved && typeof saved === "object") {
        const next = { ...defaults, ...saved };
        next.heroLevels = Array.isArray(saved.heroLevels) ? heroes.map((_, i) => Math.max(1, Number(saved.heroLevels[i]) || 1)) : [...defaults.heroLevels];
        next.selectedHero = Math.max(0, Math.min(heroes.length - 1, Number(next.selectedHero) || 0));
        for (const key of ["rations", "scrap", "parts", "intel", "shelter", "armory", "fence", "morale", "pact", "runs", "best"]) next[key] = Math.max(0, Number(next[key]) || 0);
        return next;
      }
    } catch (_) { /* Start a fresh local save if storage is unavailable or malformed. */ }
    return { ...defaults, heroLevels: [...defaults.heroLevels] };
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (_) { /* The game remains playable without browser storage. */ }
  }

  function showToast(message) {
    const toast = $("toast");
    toast.textContent = message;
    toast.classList.add("visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 2200);
  }

  function note(id, message) {
    const el = $(id);
    if (!el) return;
    el.textContent = message;
    window.clearTimeout(noticeTimer);
    noticeTimer = window.setTimeout(() => renderNotices(), 4000);
  }

  function renderNotices() {
    $("run-notice").textContent = run && run.status === "clear"
      ? "Block cleared. Extract to secure supplies for Northline Shelter."
      : run && run.status === "down"
        ? "The crew was forced back. Redeploy when you are ready."
        : "Your shelter crew is ready. Select a survivor or deploy.";
    $("base-notice").textContent = "Shelter upgrades are local demo rules. Protect your crew and save for the armory.";
    $("hero-notice").textContent = "Select a survivor to change your field ability.";
    $("alliance-notice").textContent = "Members and pact rewards are simulated here. No online connection is used.";
  }

  function setTab(panelId) {
    document.querySelectorAll(".view").forEach((panel) => {
      const active = panel.id === panelId;
      panel.hidden = !active;
      panel.classList.toggle("active", active);
    });
    document.querySelectorAll(".tab").forEach((tab) => tab.classList.toggle("active", tab.dataset.tab === panelId));
    if (panelId === "heroes-panel") renderHeroes();
    if (panelId === "base-panel") renderBase();
    if (panelId === "alliance-panel") renderAlliance();
  }

  function renderResources() {
    $("rations").textContent = state.rations;
    $("scrap").textContent = state.scrap;
    $("parts").textContent = state.parts;
    $("intel").textContent = state.intel;
    $("shelter-level").textContent = state.shelter;
  }

  function renderBase() {
    $("armory-meter").style.width = Math.min(100, state.armory * 25) + "%";
    $("fence-meter").style.width = Math.min(100, state.fence * 25) + "%";
    $("armory-level-copy").textContent = "LEVEL " + state.armory + " · " + Math.max(0, state.armory - 1) + " / 3 UPGRADES";
    $("fence-level-copy").textContent = "LEVEL " + state.fence + " · " + Math.max(0, state.fence - 1) + " / 3 UPGRADES";
    $("armory-upgrade").innerHTML = state.armory >= 4 ? "MAX LEVEL" : "UPGRADE<br><small>" + (24 * state.armory) + " scrap</small>";
    $("fence-upgrade").innerHTML = state.fence >= 4 ? "MAX LEVEL" : "UPGRADE<br><small>" + (18 * state.fence) + " parts</small>";
    $("armory-upgrade").disabled = state.armory >= 4;
    $("fence-upgrade").disabled = state.fence >= 4;
    $("morale-value").textContent = state.morale + "%";
    $("share-meal").disabled = state.rations < 8 || state.morale >= 100;
    const day = new Date().toISOString().slice(0, 10);
    $("daily-claim").disabled = state.lastCache === day;
    $("daily-claim").textContent = state.lastCache === day ? "CACHE CLAIMED" : "CLAIM CACHE";
  }

  function renderHeroes() {
    const active = heroes[state.selectedHero];
    $("hero-list").innerHTML = heroes.map((hero, index) =>
      '<button type="button" class="hero-card ' + (state.selectedHero === index ? "selected" : "") + '" data-hero="' + index + '" aria-pressed="' + (state.selectedHero === index) + '">' +
      '<span class="hero-portrait">' + hero.mark + '</span><span class="hero-card-copy"><b>' + hero.name + '</b><small>' + hero.job + ' · ' + hero.skill + ' · Lv ' + state.heroLevels[index] + '</small></span></button>'
    ).join("");
    $("hero-list").querySelectorAll("[data-hero]").forEach((button) => button.addEventListener("click", () => {
      state.selectedHero = Number(button.dataset.hero);
      save(); renderHeroes(); renderCombatHud();
      note("hero-notice", activeHero().name + " is ready for the next run.");
    }));
    $("active-portrait").textContent = active.mark;
    $("active-portrait").style.borderColor = active.color;
    $("active-hero-name").textContent = active.name;
    $("active-hero-detail").textContent = active.job + " · " + active.skill;
    $("active-hero-bio").textContent = active.bio;
    $("selected-hero-name").textContent = active.name.toUpperCase() + " · " + active.job.toUpperCase();
    $("train-hero").innerHTML = "TRAIN SURVIVOR <span>" + (12 * state.heroLevels[state.selectedHero]) + " parts</span>";
    $("train-hero").disabled = state.parts < 12 * state.heroLevels[state.selectedHero] || state.heroLevels[state.selectedHero] >= 5;
  }

  function activeHero() { return heroes[state.selectedHero]; }

  function renderAlliance() {
    $("pact-progress").textContent = Math.min(8, state.pact);
    $("send-aid").disabled = state.scrap < 5 || state.pact >= 8;
  }

  function renderCombatHud() {
    $("ability-name").textContent = activeHero().ability;
    $("best-run").textContent = state.best + " INFECTED";
    $("run-number").textContent = String(Math.max(1, state.runs + (run && run.status === "active" ? 1 : 0))).padStart(2, "0");
    if (!run) {
      $("run-state").textContent = "READY";
      $("health-value").textContent = "100";
      $("ammo-value").textContent = "12";
      $("kill-value").textContent = "0";
      $("wave-number").textContent = "1";
      $("deploy-button").disabled = false;
      $("deploy-button").querySelector("b").textContent = "DEPLOY TO THE BLOCK";
      $("extract-button").hidden = true;
      $("arena-wrap").classList.remove("in-run");
      return;
    }
    $("run-state").textContent = run.status === "active" ? (Date.now() < reloadUntil ? "RELOADING" : "IN FIELD") : run.status === "clear" ? "BLOCK CLEAR" : run.status === "extracted" ? "EXTRACTED" : "CREW DOWN";
    $("health-value").textContent = Math.ceil(run.health);
    $("ammo-value").textContent = Date.now() < reloadUntil ? "··" : run.ammo;
    $("kill-value").textContent = run.kills;
    $("wave-number").textContent = run.kills >= 4 ? "2" : "1";
    $("deploy-button").disabled = run.status === "active" || run.status === "clear";
    $("deploy-button").querySelector("b").textContent = run.status === "active" ? "SORTIE IN PROGRESS" : run.status === "clear" ? "BLOCK CLEARED" : "DEPLOY AGAIN";
    $("extract-button").hidden = run.status !== "clear";
    $("arena-wrap").classList.toggle("in-run", run.status === "active");
    $("ability-button").disabled = run.status !== "active" || Date.now() < abilityReadyAt;
  }

  function renderAll() {
    renderResources(); renderBase(); renderHeroes(); renderAlliance(); renderCombatHud();
  }

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    width = rect.width; height = rect.height;
    draw();
  }

  function spawnEnemy(index) {
    const edge = index % 3;
    const x = edge === 0 ? 0.77 + Math.random() * 0.12 : edge === 1 ? 0.65 + Math.random() * 0.16 : 0.83;
    const y = 0.34 + Math.random() * 0.42;
    return { id: index + "-" + Math.random().toString(36).slice(2, 7), name: infectedNames[index % infectedNames.length], x, y, hp: 1 + (state.armory < 3 && index % 4 === 3 ? 1 : 0), hitAt: 0, attackAt: 0, size: 0.8 + Math.random() * 0.3, wobble: Math.random() * 6 };
  }

  function deploy() {
    if (run && run.status === "active") return;
    run = { status: "active", kills: 0, health: Math.min(115, 100 + (state.fence - 1) * 5), ammo: 12, reserve: 48, score: 0, startedAt: Date.now(), damageUntil: 0 };
    enemies = [spawnEnemy(0), spawnEnemy(1), spawnEnemy(2)];
    bullets = [];
    player = { x: 0.24, y: 0.58, facing: 1, flashUntil: 0 };
    targetId = null; lastShot = 0; abilityReadyAt = 0; reloadUntil = 0; input.clear();
    $("zone-label").textContent = "OLD MARKET · WEST BLOCK";
    $("zone-tag").textContent = "EXTRACTION: EAST GATE";
    $("run-caption").textContent = "Clear the block, collect supplies, and reach extraction.";
    note("run-notice", "Stay mobile. Clear eight infected, then extract your supplies.");
    renderCombatHud(); draw();
  }

  function targetEnemy() {
    const explicit = enemies.find((enemy) => enemy.id === targetId);
    if (explicit) return explicit;
    return enemies.reduce((best, enemy) => !best || Math.abs(enemy.x - player.x) < Math.abs(best.x - player.x) ? enemy : best, null);
  }

  function shoot() {
    if (!run || run.status !== "active") return;
    const now = Date.now();
    if (now < reloadUntil || now - lastShot < 230) return;
    if (run.ammo <= 0) {
      beginReload(); return;
    }
    lastShot = now; run.ammo -= 1;
    const enemy = targetEnemy();
    if (enemy) {
      enemy.hp -= 1 + Math.floor((state.armory - 1) / 2) + Math.floor((state.heroLevels[state.selectedHero] - 1) / 3);
      enemy.hitAt = now;
      player.facing = enemy.x >= player.x ? 1 : -1;
      bullets.push({ x: player.x, y: player.y - 0.07, toX: enemy.x, toY: enemy.y, until: now + 130, color: "#f7d57d" });
      if (enemy.hp <= 0) killEnemy(enemy);
    } else {
      bullets.push({ x: player.x, y: player.y - 0.06, toX: Math.min(0.93, player.x + 0.48), toY: player.y - 0.08, until: now + 90, color: "#d7c58c" });
    }
    if (run.ammo === 0 && run.reserve > 0) beginReload();
    renderCombatHud(); draw();
  }

  function beginReload() {
    if (!run || run.status !== "active" || run.reserve <= 0 || Date.now() < reloadUntil) return;
    reloadUntil = Date.now() + 950;
    const refill = Math.min(12, run.reserve);
    run.reserve -= refill;
    window.setTimeout(() => {
      if (run && run.status === "active") { run.ammo = refill; reloadUntil = 0; renderCombatHud(); }
    }, 960);
    renderCombatHud();
  }

  function killEnemy(enemy) {
    enemies = enemies.filter((item) => item !== enemy);
    if (targetId === enemy.id) targetId = null;
    run.kills += 1; run.score += 100;
    if (run.kills > state.best) { state.best = run.kills; save(); }
    if (run.kills % 2 === 0) { state.parts += 1; state.intel += run.kills % 4 === 0 ? 1 : 0; }
    if (run.kills === 4) {
      $("zone-label").textContent = "EAST GATE · INFECTED PUSH";
      $("zone-tag").textContent = "WAVE 2 · KEEP MOVING";
      note("run-notice", "Second wave moving in. Use your ability to make room.");
    }
    if (run.kills >= 8) {
      run.status = "clear";
      enemies = [];
      $("run-caption").textContent = "The street is clear. Extract before the signal fades.";
      $("zone-tag").textContent = "EXTRACTION OPEN · EAST GATE";
      note("run-notice", "Eight infected cleared. Extract to secure the supplies.");
      $("extract-button").focus({ preventScroll: true });
    } else if (enemies.length < 3) {
      enemies.push(spawnEnemy(run.kills + enemies.length));
    }
    save(); renderResources(); renderCombatHud(); draw();
  }

  function useAbility() {
    if (!run || run.status !== "active") return;
    const now = Date.now();
    if (now < abilityReadyAt) return;
    abilityReadyAt = now + 7000;
    const hero = state.selectedHero;
    if (hero === 0) {
      player.x = Math.min(0.62, player.x + (player.facing >= 0 ? 0.13 : -0.13));
      run.health = Math.min(115, run.health + 7);
      enemies.forEach((enemy) => { enemy.attackAt = now + 1900; });
      note("run-notice", "Pulse dash! Mara breaks contact and recovers a little health.");
    } else if (hero === 1) {
      run.health = Math.min(115, run.health + 24);
      enemies.forEach((enemy) => { enemy.attackAt = now + 1800; });
      note("run-notice", "Juno patched the field team and bought a moment to breathe.");
    } else {
      const targets = [...enemies];
      targets.forEach((enemy) => { enemy.hp -= 1; enemy.hitAt = now; if (enemy.hp <= 0) killEnemy(enemy); });
      note("run-notice", "Tari's arc flare scorched the infected in the street.");
    }
    renderCombatHud(); draw();
  }

  function extract() {
    if (!run || run.status !== "clear") return;
    run.status = "extracted";
    const rationReward = 14 + Math.min(8, Math.floor(run.score / 300));
    const scrapReward = 10 + Math.floor(run.kills / 2);
    state.rations += rationReward;
    state.scrap += scrapReward;
    state.parts += 4;
    state.intel += 1;
    state.runs += 1;
    state.shelter = Math.max(state.shelter, 2 + Math.floor(state.runs / 3));
    save(); renderAll();
    $("run-caption").textContent = "Supplies secured. Northline Shelter is stronger tonight.";
    $("zone-tag").textContent = "SAFE RETURN · NORTHLINE";
    note("run-notice", "Extraction complete: rations, scrap, parts, and intel added to shelter stores.");
    showToast("SUPPLIES SECURED · +" + rationReward + " RATIONS · +" + scrapReward + " SCRAP");
  }

  function update(dt, now) {
    if (!run || run.status !== "active") return;
    let dx = 0, dy = 0;
    if (input.has("a") || input.has("arrowleft") || input.has("left")) dx -= 1;
    if (input.has("d") || input.has("arrowright") || input.has("right")) dx += 1;
    if (input.has("w") || input.has("arrowup") || input.has("up")) dy -= 1;
    if (input.has("s") || input.has("arrowdown") || input.has("down")) dy += 1;
    const length = Math.hypot(dx, dy) || 1;
    const speed = 0.27 * dt / length;
    player.x = Math.max(0.08, Math.min(0.56, player.x + dx * speed));
    player.y = Math.max(0.24, Math.min(0.84, player.y + dy * speed));
    if (dx) player.facing = Math.sign(dx);
    enemies.forEach((enemy) => {
      const xDiff = player.x - enemy.x, yDiff = player.y - enemy.y;
      const dist = Math.hypot(xDiff, yDiff);
      if (dist > 0.09) { enemy.x += (xDiff / dist) * dt * 0.035; enemy.y += (yDiff / dist) * dt * 0.018; }
      if (dist <= 0.095 && now - enemy.attackAt > 1300) {
        enemy.attackAt = now; run.health = Math.max(0, run.health - Math.max(3, 8 - (state.fence - 1) * 2));
        run.damageUntil = now + 240;
        if (run.health <= 0) {
          run.status = "down"; input.clear();
          $("run-caption").textContent = "The crew has fallen back. Restock and redeploy when ready.";
          note("run-notice", "The infected pushed Mara back. Upgrade the fence or keep moving and try again.");
        }
      }
    });
    if (now % 650 < dt * 1000) renderCombatHud();
  }

  function draw() {
    if (!width || !height) return;
    ctx.clearRect(0, 0, width, height);
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#354b45"); sky.addColorStop(0.47, "#596452"); sky.addColorStop(0.48, "#303a30"); sky.addColorStop(1, "#1c2822");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "#d6bd7b"; ctx.globalAlpha = 0.65; ctx.beginPath(); ctx.arc(width * 0.79, height * 0.18, Math.min(16, height * 0.06), 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    for (let i = 0; i < 8; i += 1) {
      const bx = i * width / 7 - width * 0.03, bh = height * (0.19 + (i % 3) * 0.055);
      ctx.fillStyle = i % 2 ? "#263632" : "#293b36"; ctx.fillRect(bx, height * 0.46 - bh, width * 0.115, bh);
      ctx.fillStyle = "#b5a66c"; ctx.globalAlpha = 0.3;
      for (let w = 0; w < 3; w += 1) for (let h = 0; h < 2; h += 1) ctx.fillRect(bx + width * (0.02 + w * 0.03), height * 0.46 - bh + 12 + h * 16, 4, 5);
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = "#2c352b"; ctx.fillRect(0, height * 0.48, width, height * 0.52);
    ctx.strokeStyle = "#8b875c"; ctx.globalAlpha = 0.18; ctx.lineWidth = 1;
    for (let i = 0; i < 7; i += 1) { ctx.beginPath(); ctx.moveTo(width * 0.55, height * 0.48); ctx.lineTo(i * width / 6, height); ctx.stroke(); }
    for (let i = 0; i < 5; i += 1) { const y = height * (0.57 + i * 0.1); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y - 8); ctx.stroke(); }
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#777454"; ctx.fillRect(width * 0.91, height * 0.42, width * 0.045, height * 0.08);
    ctx.fillStyle = "#bea86d"; ctx.font = "700 8px system-ui"; ctx.fillText("EAST GATE", width * 0.85, height * 0.4);
    const now = Date.now();
    bullets = bullets.filter((bullet) => bullet.until > now);
    bullets.forEach((bullet) => { ctx.strokeStyle = bullet.color; ctx.globalAlpha = Math.max(0, (bullet.until - now) / 130); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bullet.x * width, bullet.y * height); ctx.lineTo(bullet.toX * width, bullet.toY * height); ctx.stroke(); });
    ctx.globalAlpha = 1;
    enemies.forEach((enemy) => drawEnemy(enemy, now));
    drawPlayer(now);
    if (run && run.status === "active" && now < reloadUntil) {
      ctx.fillStyle = "#07100dcc"; ctx.fillRect(width * 0.39, height * 0.83, width * 0.22, 20);
      ctx.fillStyle = "#e4d49a"; ctx.textAlign = "center"; ctx.font = "700 9px system-ui"; ctx.fillText("RELOADING…", width * 0.5, height * 0.83 + 13); ctx.textAlign = "left";
    }
    if (run && run.status === "clear") {
      ctx.fillStyle = "#09110ca8"; ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = "#e8e7c8"; ctx.textAlign = "center"; ctx.font = "700 20px system-ui"; ctx.fillText("BLOCK CLEAR", width / 2, height / 2); ctx.textAlign = "left";
    }
  }

  function drawEnemy(enemy, now) {
    const x = enemy.x * width, y = enemy.y * height, scale = enemy.size * (0.75 + enemy.y * 0.5);
    const bob = Math.sin(now / 210 + enemy.wobble) * 2;
    if (targetId === enemy.id) { ctx.strokeStyle = "#e2bb6a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y + 4, 22 * scale, 7 * scale, 0, 0, Math.PI * 2); ctx.stroke(); }
    ctx.strokeStyle = "#252923"; ctx.lineWidth = 5 * scale; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x - 5 * scale, y + 6 * scale + bob); ctx.lineTo(x - 8 * scale, y + 20 * scale); ctx.moveTo(x + 4 * scale, y + 7 * scale + bob); ctx.lineTo(x + 9 * scale, y + 20 * scale); ctx.stroke();
    ctx.strokeStyle = "#566153"; ctx.lineWidth = 5 * scale; ctx.beginPath(); ctx.moveTo(x - 7 * scale, y - 4 * scale + bob); ctx.lineTo(x - 18 * scale, y + 2 * scale); ctx.moveTo(x + 6 * scale, y - 2 * scale + bob); ctx.lineTo(x + 17 * scale, y + 5 * scale); ctx.stroke();
    ctx.fillStyle = now - enemy.hitAt < 100 ? "#d9956c" : "#75836b"; ctx.beginPath(); ctx.ellipse(x, y - 4 * scale + bob, 12 * scale, 16 * scale, -0.15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#9b9c75"; ctx.beginPath(); ctx.arc(x + 1 * scale, y - 19 * scale + bob, 8 * scale, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#d4ad67"; ctx.fillRect(x - 3 * scale, y - 20 * scale + bob, 2 * scale, 2 * scale); ctx.fillRect(x + 3 * scale, y - 20 * scale + bob, 2 * scale, 2 * scale);
    ctx.fillStyle = "#101811"; ctx.fillRect(x - 11 * scale, y - 31 * scale + bob, 22 * scale, 3);
    ctx.fillStyle = "#ca795c"; ctx.fillRect(x - 11 * scale, y - 31 * scale + bob, 22 * scale * Math.max(0, enemy.hp / 2), 3);
  }

  function drawPlayer(now) {
    const x = player.x * width, y = player.y * height;
    ctx.fillStyle = "#10181355"; ctx.beginPath(); ctx.ellipse(x, y + 20, 17, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#27332c"; ctx.lineWidth = 6; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x - 4, y + 8); ctx.lineTo(x - 7, y + 21); ctx.moveTo(x + 4, y + 8); ctx.lineTo(x + 7, y + 21); ctx.stroke();
    ctx.fillStyle = run && now < run.damageUntil ? "#d07d67" : "#b4c17e"; ctx.beginPath(); ctx.roundRect(x - 10, y - 13, 20, 25, 6); ctx.fill();
    ctx.fillStyle = "#d2bd93"; ctx.beginPath(); ctx.arc(x, y - 19, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#303a31"; ctx.fillRect(x - 9, y - 26, 18, 4);
    ctx.strokeStyle = "#d6ccab"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + player.facing * 5, y - 3); ctx.lineTo(x + player.facing * 18, y - 8); ctx.stroke();
  }

  function frame(time) {
    const dt = Math.min(0.05, Math.max(0, (time - lastFrame) / 1000));
    lastFrame = time;
    update(dt, Date.now()); draw();
    window.requestAnimationFrame(frame);
  }

  document.querySelectorAll(".tab").forEach((tab) => tab.addEventListener("click", () => setTab(tab.dataset.tab)));
  $("deploy-button").addEventListener("click", deploy);
  $("extract-button").addEventListener("click", extract);
  $("fire-button").addEventListener("click", shoot);
  $("ability-button").addEventListener("click", useAbility);
  $("collect-supplies").addEventListener("click", () => { state.rations += 5; state.scrap += 8; state.parts += 2; save(); renderResources(); renderBase(); showToast("SHELTER STORES COLLECTED · +5 RATIONS"); });
  $("daily-claim").addEventListener("click", () => {
    const day = new Date().toISOString().slice(0, 10);
    if (state.lastCache === day) return;
    state.lastCache = day; state.rations += 12; state.scrap += 8; state.intel += 1; save(); renderAll(); showToast("CACHE CLAIMED · +12 RATIONS · +8 SCRAP");
  });
  $("armory-upgrade").addEventListener("click", () => {
    const cost = state.armory * 24;
    if (state.armory >= 4) return;
    if (state.scrap < cost) { note("base-notice", "Collect supplies or complete a field run to find more scrap."); return; }
    state.scrap -= cost; state.armory += 1; state.shelter += state.armory % 2; save(); renderAll(); showToast("FIELD ARMORY UPGRADED · WEAPONS HIT HARDER");
  });
  $("fence-upgrade").addEventListener("click", () => {
    const cost = state.fence * 18;
    if (state.fence >= 4) return;
    if (state.parts < cost) { note("base-notice", "Complete a field run to recover parts for the perimeter."); return; }
    state.parts -= cost; state.fence += 1; state.shelter += state.fence % 2; save(); renderAll(); showToast("PERIMETER REINFORCED · CREW PROTECTION IMPROVED");
  });
  $("share-meal").addEventListener("click", () => {
    if (state.rations < 8 || state.morale >= 100) return;
    state.rations -= 8; state.morale = Math.min(100, state.morale + 6); save(); renderAll(); showToast("MEAL SHARED · CREW MORALE +6");
  });
  $("train-hero").addEventListener("click", () => {
    const cost = 12 * state.heroLevels[state.selectedHero];
    if (state.parts < cost || state.heroLevels[state.selectedHero] >= 5) return;
    state.parts -= cost; state.heroLevels[state.selectedHero] += 1; save(); renderAll(); showToast(activeHero().name + " trained · FIELD POWER INCREASED");
  });
  $("send-aid").addEventListener("click", () => {
    if (state.scrap < 5 || state.pact >= 8) return;
    state.scrap -= 5; state.pact += 1; save(); renderAll(); note("alliance-notice", "Shelter aid delivered. The Northline Pact is closer to its supply-road goal."); showToast("SHELTER AID SENT · PACT PROGRESS +1");
  });
  $("request-aid").addEventListener("click", () => {
    state.rations += 6; state.intel += 1; save(); renderAll(); note("alliance-notice", "Juno's neighbors sent six rations and one field report."); showToast("AID RECEIVED · +6 RATIONS · +1 INTEL");
  });
  canvas.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || !run || run.status !== "active") return;
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width, y = (event.clientY - rect.top) / rect.height;
    const picked = enemies.reduce((best, enemy) => {
      const distance = Math.hypot(enemy.x - x, enemy.y - y);
      return distance < 0.12 && (!best || distance < best.distance) ? { enemy, distance } : best;
    }, null);
    targetId = picked ? picked.enemy.id : null;
    shoot();
  });
  document.querySelectorAll("[data-move]").forEach((button) => {
    const direction = button.dataset.move;
    button.addEventListener("pointerdown", (event) => { event.preventDefault(); input.add(direction); button.setPointerCapture(event.pointerId); });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach((eventName) => button.addEventListener(eventName, () => input.delete(direction)));
  });
  window.addEventListener("pointerup", () => { input.delete("up"); input.delete("down"); input.delete("left"); input.delete("right"); });
  window.addEventListener("keydown", (event) => {
    if ([" ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) event.preventDefault();
    const key = event.key.toLowerCase();
    if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d"].includes(key)) input.add(key);
    if (event.repeat) return;
    if (key === " " || key === "spacebar") shoot();
    if (key === "e") useAbility();
    if (key === "enter" && (!run || run.status !== "active")) deploy();
  });
  window.addEventListener("keyup", (event) => input.delete(event.key.toLowerCase()));
  window.addEventListener("blur", () => input.clear());
  window.addEventListener("resize", resizeCanvas);

  renderAll(); resizeCanvas(); requestAnimationFrame(frame);
})();
