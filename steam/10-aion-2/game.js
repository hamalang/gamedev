(() => {
  "use strict";

  const SAVE_KEY = "aion2-skyforge-trial-v1";
  const W = 1000;
  const H = 590;
  const CLASS_DATA = {
    brawler: { name: "Brawler", damage: 1, rage: 1.35, note: "Build Rage with close-range strikes, then break the opening with Rampage.", accent: "#e5a67c" },
    gladiator: { name: "Gladiator", damage: 1.2, rage: 0.9, note: "Trade speed for heavier hits and steady pressure through a skill chain.", accent: "#d19e73" },
    ranger: { name: "Ranger", damage: 0.92, rage: 1.1, note: "Keep your distance and use precise ranged attacks to control the approach.", accent: "#a8d8c9" }
  };
  const WAVES = [
    { name: "Abyss Warden", title: "ELITE · VOIDKIN", hp: 190, color: "#9b7cf0", size: 1 },
    { name: "Rift Stalker", title: "HUNTER · VOIDKIN", hp: 235, color: "#e1818a", size: 1.08 },
    { name: "Sky Tyrant", title: "RIFT CHAMPION", hp: 310, color: "#e3b76e", size: 1.22 }
  ];
  const DEFAULT_PROFILE = { xp: 420, aether: 0, wins: 0, classId: "brawler" };
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const $ = (id) => document.getElementById(id);
  const canvas = $("arena");
  const ctx = canvas && canvas.getContext("2d");

  if (!canvas || !ctx) return;

  const ui = {
    level: $("player-level"),
    playerName: $("player-name"),
    combatPower: $("combat-power"),
    rewardPreview: $("reward-preview"),
    runStatus: $("run-status"),
    waveLabel: $("wave-label"),
    enemyName: $("enemy-name"),
    enemyHealth: $("enemy-health"),
    altitudeFill: $("altitude-fill"),
    altitudeValue: $("altitude-value"),
    toast: $("arena-toast"),
    crosshair: $("crosshair"),
    hpValue: $("hp-value"),
    hpFill: $("hp-fill"),
    rageValue: $("rage-value"),
    rageFill: $("rage-fill"),
    rampageHelp: $("rampage-help"),
    combatLog: $("combat-log"),
    trialProgressLabel: $("trial-progress-label"),
    trialProgress: $("trial-progress"),
    xpCurrent: $("xp-current"),
    xpFill: $("xp-fill"),
    levelSmall: $("level-small"),
    wins: $("wins-value"),
    deploy: $("deploy-button"),
    classButtons: Array.from(document.querySelectorAll(".class-option")),
    skillStrike: $("skill-strike"),
    skillLaunch: $("skill-launch"),
    skillRampage: $("skill-rampage"),
    skillDodge: $("skill-dodge"),
    modalBackdrop: $("modal-backdrop"),
    modalContent: $("modal-content"),
    modalClose: $("modal-close"),
    info: $("info-button"),
    classInfo: $("class-info")
  };

  function loadProfile() {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
      if (!saved || typeof saved !== "object") return { ...DEFAULT_PROFILE };
      const classId = Object.hasOwn(CLASS_DATA, saved.classId) ? saved.classId : DEFAULT_PROFILE.classId;
      const safeInt = (value, fallback) => Number.isSafeInteger(value) && value >= 0 ? value : fallback;
      return {
        xp: Math.min(999999999, safeInt(saved.xp, DEFAULT_PROFILE.xp)),
        aether: Math.min(999999999, safeInt(saved.aether, DEFAULT_PROFILE.aether)),
        wins: Math.min(999999, safeInt(saved.wins, DEFAULT_PROFILE.wins)),
        classId
      };
    } catch {
      return { ...DEFAULT_PROFILE };
    }
  }

  const profile = loadProfile();
  const input = new Set();
  const effects = [];
  const floatingLabels = [];
  const stars = Array.from({ length: 110 }, (_, index) => ({
    x: (index * 157.1 + 31) % W,
    y: (index * 83.7 + 17) % 330,
    r: 0.4 + ((index * 13) % 10) / 10,
    phase: index * 0.71
  }));

  let run = null;
  let toastTimer = 0;
  let lastFrame = 0;
  let visualClock = 0;
  let lastHud = 0;
  let selectedClass = profile.classId;

  function persist() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(profile));
    } catch {
      // A blocked storage API should not prevent a local trial from running.
    }
  }

  function profileLevel() {
    return 12 + Math.floor(profile.xp / 600);
  }

  function profileXpInLevel() {
    return profile.xp % 600;
  }

  function currentEnemy() {
    return run && WAVES[run.wave];
  }

  function enemyScreenY() {
    if (!run) return 365;
    return run.enemy.depth - run.enemy.altitude * 4.1;
  }

  function playerScreenY() {
    if (!run) return 438;
    return run.player.depth - run.player.altitude * 4.1;
  }

  function setToast(message, duration = 1800) {
    if (!ui.toast) return;
    ui.toast.textContent = message;
    ui.toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => ui.toast.classList.remove("is-visible"), duration);
  }

  function setLog(message) {
    if (ui.combatLog) ui.combatLog.textContent = message;
  }

  function updateHUD(now = performance.now()) {
    const level = profileLevel();
    const xp = profileXpInLevel();
    const wave = currentEnemy();
    const isActive = run && run.mode === "active";
    const hp = run ? Math.ceil(run.hp) : 100;
    const rage = run ? Math.floor(run.rage) : 0;
    const cleared = run ? run.wave : 0;

    if (ui.level) ui.level.textContent = String(level);
    if (ui.levelSmall) ui.levelSmall.textContent = String(level);
    if (ui.xpCurrent) ui.xpCurrent.textContent = xp.toLocaleString();
    if (ui.xpFill) ui.xpFill.style.width = `${(xp / 600) * 100}%`;
    if (ui.wins) ui.wins.textContent = profile.wins.toLocaleString();
    if (ui.rewardPreview) ui.rewardPreview.textContent = (120 + Math.min(profile.wins * 5, 500)).toLocaleString();
    if (ui.combatPower) ui.combatPower.textContent = (2480 + (level - 12) * 35).toLocaleString();
    if (ui.playerName) ui.playerName.textContent = `${CLASS_DATA[selectedClass].name} Vanguard`;

    if (ui.runStatus) {
      const label = !run ? "READY TO DEPLOY" : run.mode === "active" ? "IN THE ABYSS" : run.mode === "won" ? "TRIAL CLEARED" : "DAEVA DOWN";
      ui.runStatus.textContent = label;
      ui.runStatus.classList.toggle("is-live", run?.mode === "active");
    }
    if (ui.waveLabel) ui.waveLabel.textContent = run ? `WAVE ${Math.min(run.wave + 1, 3)} · 3` : "WAVE 1 · 3";
    if (ui.enemyName) ui.enemyName.textContent = wave ? wave.name : WAVES[0].name;
    if (ui.enemyHealth) {
      const pct = run ? clamp((run.enemy.hp / run.enemy.maxHp) * 100, 0, 100) : 100;
      ui.enemyHealth.style.width = `${pct}%`;
      ui.enemyHealth.classList.toggle("is-empty", pct <= 0);
    }
    if (ui.altitudeFill) ui.altitudeFill.style.height = `${clamp(((run?.player.altitude ?? 18) / 50) * 100, 0, 100)}%`;
    if (ui.altitudeValue) ui.altitudeValue.textContent = `${Math.round(run?.player.altitude ?? 18)}m`;
    if (ui.hpValue) ui.hpValue.textContent = String(hp);
    if (ui.hpFill) ui.hpFill.style.width = `${clamp(hp, 0, 100)}%`;
    if (ui.rageValue) ui.rageValue.textContent = String(rage);
    if (ui.rageFill) ui.rageFill.style.width = `${clamp(rage, 0, 100)}%`;
    if (ui.rampageHelp) ui.rampageHelp.textContent = rage >= 100 ? "READY · 100" : `${100 - rage} Rage`;
    if (ui.trialProgressLabel) ui.trialProgressLabel.textContent = `${cleared} / 3`;
    if (ui.trialProgress) ui.trialProgress.style.width = `${(cleared / 3) * 100}%`;

    if (ui.deploy) {
      const label = !run ? "DEPLOY" : run.mode === "active" ? "IN TRIAL" : run.mode === "won" ? "RUN AGAIN" : "TRY AGAIN";
      const subtitle = !run ? "Enter solo trial" : run.mode === "active" ? "Clear the rift" : run.mode === "won" ? "Claim a fresh reward" : "Regroup and return";
      ui.deploy.querySelector("b").textContent = label;
      ui.deploy.querySelector("small").textContent = subtitle;
      ui.deploy.disabled = isActive;
    }

    const buttons = [ui.skillStrike, ui.skillLaunch, ui.skillRampage, ui.skillDodge];
    const cooldowns = run ? run.cooldowns : {};
    buttons.forEach((button) => {
      if (!button) return;
      const skill = button.id === "skill-strike" ? "strike" : button.id === "skill-launch" ? "launch" : button.id === "skill-rampage" ? "rampage" : "dodge";
      const cooling = isActive && (cooldowns[skill] || 0) > now;
      const blocked = !isActive || cooling || (skill === "rampage" && rage < 100);
      button.disabled = blocked;
      button.classList.toggle("is-on-cooldown", cooling);
      if (cooling) button.dataset.remaining = ((cooldowns[skill] - now) / 1000).toFixed(1);
      else delete button.dataset.remaining;
    });
    ui.classButtons.forEach((button) => {
      button.disabled = Boolean(isActive);
      button.classList.toggle("selected", button.dataset.class === selectedClass);
      button.setAttribute("aria-pressed", String(button.dataset.class === selectedClass));
    });
    if (ui.crosshair) ui.crosshair.classList.toggle("is-active", Boolean(isActive));
  }

  function makeEnemy(waveIndex) {
    const data = WAVES[waveIndex];
    return {
      hp: data.hp,
      maxHp: data.hp,
      x: 780,
      depth: 455,
      altitude: 15 + waveIndex * 3,
      phase: Math.random() * Math.PI * 2,
      attackAt: 0,
      nextAttack: performance.now() + 2600,
      telegraphEnd: 0,
      hitFlash: 0,
      defeated: false,
      size: data.size
    };
  }

  function startRun() {
    selectedClass = profile.classId;
    run = {
      mode: "active",
      wave: 0,
      defeated: 0,
      hp: 100,
      rage: 0,
      player: { x: 265, depth: 470, altitude: 18, facing: 1, bob: 0, invulnerableUntil: 0, dashUntil: 0 },
      enemy: makeEnemy(0),
      cooldowns: {},
      nextWaveAt: 0,
      lastSkillAt: 0,
      lastSkill: "",
      chain: 0,
      time: performance.now(),
      dodges: 0,
      damageFlash: 0
    };
    effects.length = 0;
    floatingLabels.length = 0;
    setLog("The rift is open. Build a chain and keep moving.");
    setToast("TRIAL START · WAVE 1", 1500);
    updateHUD();
    canvas.focus({ preventScroll: true });
  }

  function finishRun(won) {
    if (!run || run.mode !== "active") return;
    run.mode = won ? "won" : "lost";
    input.clear();
    if (won) {
      const reward = 120 + Math.min(profile.wins * 5, 500);
      profile.aether += reward;
      profile.xp += 180;
      profile.wins += 1;
      persist();
      setLog(`Trial complete · +${reward} Aether · +180 XP`);
      setToast(`RIFT SEALED · +${reward} AETHER`, 2600);
    } else {
      setLog("The Warden holds the rift. Regroup, then try again.");
      setToast("DAEVA DOWN · REGROUP", 2300);
    }
    updateHUD();
  }

  function startNextWave() {
    if (!run || run.mode !== "active") return;
    run.wave += 1;
    if (run.wave >= WAVES.length) {
      finishRun(true);
      return;
    }
    run.enemy = makeEnemy(run.wave);
    run.hp = Math.min(100, run.hp + 12);
    run.rage = Math.min(100, run.rage + 14);
    setLog(`Wave ${run.wave + 1} · the next sentinel enters the breach.`);
    setToast(`WAVE ${run.wave + 1} · RIFT PRESSURE RISES`, 1500);
    updateHUD();
  }

  function addEffect(x, y, color, kind = "burst", count = 12) {
    for (let index = 0; index < count; index += 1) {
      const angle = (Math.PI * 2 * index) / count + Math.random() * 0.28;
      const speed = (kind === "slash" ? 80 : 32) + Math.random() * 130;
      effects.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 0.35 + Math.random() * 0.45, maxLife: 0.8, color, size: 1.5 + Math.random() * 3, kind });
    }
  }

  function addLabel(text, x, y, color = "#fff") {
    floatingLabels.push({ text, x, y, vy: -38, life: 0.95, color });
  }

  function applyDamage(base, skill, now) {
    if (!run || run.mode !== "active" || run.enemy.defeated) return;
    const classData = CLASS_DATA[selectedClass];
    const distance = Math.hypot(run.player.x - run.enemy.x, playerScreenY() - enemyScreenY());
    const isRanged = selectedClass === "ranger";
    if (distance > 330 && !isRanged) {
      const dx = run.enemy.x - run.player.x;
      const dy = run.enemy.depth - run.player.depth;
      const length = Math.max(1, Math.hypot(dx, dy));
      run.player.x = clamp(run.enemy.x - (dx / length) * 145, 120, 875);
      run.player.depth = clamp(run.enemy.depth - (dy / length) * 22, 335, 545);
      addEffect(run.player.x, playerScreenY(), "#bfa7ff", "dash", 8);
    }
    const heightBonus = clamp(1 + (run.player.altitude - run.enemy.altitude) / 120, 0.72, 1.32);
    const chainBonus = 1 + Math.min(Math.max(run.chain - 1, 0), 3) * 0.11;
    const damage = Math.round(base * classData.damage * heightBonus * chainBonus);
    run.enemy.hp = Math.max(0, run.enemy.hp - damage);
    run.enemy.hitFlash = now + 170;
    run.enemy.phase += 1.6;
    if (skill === "launch") {
      run.enemy.altitude = Math.min(48, run.enemy.altitude + 11);
      run.enemy.nextAttack += 750;
      addEffect(run.enemy.x, enemyScreenY(), "#bcb0ff", "burst", 15);
    } else if (skill === "rampage") {
      addEffect(run.enemy.x, enemyScreenY(), "#ffd282", "burst", 24);
    } else {
      addEffect(run.enemy.x, enemyScreenY(), selectedClass === "ranger" ? "#8ce3e2" : "#e9c7a0", "slash", 12);
    }
    addLabel(`-${damage}`, run.enemy.x + (Math.random() * 28 - 14), enemyScreenY() - 35, skill === "rampage" ? "#ffd282" : "#fff");
    if (run.enemy.hp <= 0) {
      run.enemy.defeated = true;
      run.defeated += 1;
      run.nextWaveAt = now + 1200;
      addEffect(run.enemy.x, enemyScreenY(), "#d7c2ff", "burst", 30);
      setLog(`${currentEnemy().name} defeated · move into the next breach.`);
      setToast("SENTINEL DEFEATED", 1200);
    } else {
      const skillNames = { strike: "Aerial Strike", launch: "Skybreaker", rampage: "Rampage" };
      setLog(`${skillNames[skill]} connects · ${run.chain > 1 ? `${run.chain} skill chain` : "keep the pressure"}.`);
    }
    updateHUD(now);
  }

  function useSkill(skill, now = performance.now()) {
    if (!run || run.mode !== "active" || run.enemy.defeated) return;
    const wait = run.cooldowns[skill] || 0;
    if (wait > now) return;
    if (skill === "rampage" && run.rage < 100) {
      setToast("RAMPAGE NEEDS 100 RAGE", 1200);
      return;
    }
    const comboWindow = 4400;
    run.chain = now - run.lastSkillAt <= comboWindow && run.lastSkill !== skill ? Math.min(4, run.chain + 1) : 1;
    run.lastSkill = skill;
    run.lastSkillAt = now;
    run.player.facing = run.enemy.x >= run.player.x ? 1 : -1;
    run.player.dashUntil = now + 250;
    if (skill === "strike") {
      run.cooldowns.strike = now + 540;
      const power = selectedClass === "brawler" ? 26 : selectedClass === "gladiator" ? 31 : 24;
      applyDamage(power, skill, now);
      run.rage = Math.min(100, run.rage + Math.round(25 * CLASS_DATA[selectedClass].rage));
    } else if (skill === "launch") {
      run.cooldowns.launch = now + 1550;
      applyDamage(36, skill, now);
      run.rage = Math.min(100, run.rage + Math.round(14 * CLASS_DATA[selectedClass].rage));
    } else if (skill === "rampage") {
      run.rage = 0;
      run.cooldowns.rampage = now + 1100;
      applyDamage(106, skill, now);
    } else if (skill === "dodge") {
      run.cooldowns.dodge = now + 1900;
      run.player.invulnerableUntil = now + 780;
      run.player.dashUntil = now + 440;
      const evadeDirection = run.player.x < run.enemy.x ? -1 : 1;
      run.player.x = clamp(run.player.x + evadeDirection * 130, 100, 900);
      run.player.altitude = clamp(run.player.altitude + 5, 0, 50);
      run.dodges += 1;
      addEffect(run.player.x, playerScreenY(), "#a9e5ee", "dash", 13);
      setLog("Aerial evade · brief invulnerability active.");
      setToast("EVADE", 700);
    }
    updateHUD(now);
  }

  function selectClass(classId) {
    if (!Object.hasOwn(CLASS_DATA, classId) || (run && run.mode === "active")) return;
    selectedClass = classId;
    profile.classId = classId;
    persist();
    const note = $("class-note");
    if (note) note.textContent = CLASS_DATA[classId].note;
    updateHUD();
    setToast(`${CLASS_DATA[classId].name.toUpperCase()} STYLE SELECTED`, 1100);
  }

  function showModal(kind) {
    if (!ui.modalBackdrop || !ui.modalContent) return;
    const classData = CLASS_DATA[selectedClass];
    if (kind === "class") {
      ui.modalContent.innerHTML = `<p class="eyebrow">COMBAT STYLE · DEMO TUNING</p><h2>Three ways into the breach</h2><p>Each class changes attack reach, damage, and Rage gain in this local prototype. These numbers are invented for the demo; the reference confirms class choice and Brawler's Rage-to-Rampage loop, not the exact live balance.</p><div class="modal-class-list"><article><b>Brawler</b><span>Close assault · fast Rage gain · Rampage focus</span></article><article><b>Gladiator</b><span>Heavy impact · steady pressure · measured Rage</span></article><article><b>Ranger</b><span>Ranged precision · lower impact · safer spacing</span></article></div>`;
    } else {
      ui.modalContent.innerHTML = `<p class="eyebrow">VEIL OF THE ABYSS · LOCAL TRIAL</p><h2>Break the height of the fight</h2><p>Read the sentinel's warning ring and evade before its strike lands. Gain altitude with <kbd>Q</kbd> and <kbd>E</kbd>; a height advantage increases attack impact. Chain different skills within a short window for a small demo damage bonus.</p><div class="modal-class-list"><article><b>1 · Strike</b><span>Reliable hit that builds Rage.</span></article><article><b>2 · Skybreaker</b><span>Launch the target and delay its next attack.</span></article><article><b>3 · Rampage</b><span>Spend a full Rage meter on a heavy finisher.</span></article></div><p class="modal-footnote">Three waves, healing between waves, and all combat values are local prototype assumptions.</p>`;
    }
    const modalTitle = ui.modalContent.querySelector("h2");
    if (modalTitle) modalTitle.id = "modal-title";
    ui.modalBackdrop.hidden = false;
    ui.modalClose?.focus({ preventScroll: true });
  }

  function closeModal() {
    if (!ui.modalBackdrop) return;
    ui.modalBackdrop.hidden = true;
    ui.info?.focus({ preventScroll: true });
  }

  function drawBackground(now) {
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#080d1d");
    sky.addColorStop(0.48, "#1b1a38");
    sky.addColorStop(1, "#141829");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(660, 185, 15, 660, 185, 330);
    glow.addColorStop(0, "rgba(133,103,201,.22)");
    glow.addColorStop(1, "rgba(80,82,150,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(260, 0, 650, 470);

    stars.forEach((star) => {
      const alpha = 0.28 + (Math.sin(now * 0.0012 + star.phase) + 1) * 0.23;
      ctx.fillStyle = `rgba(224,220,255,${alpha})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.save();
    ctx.globalAlpha = 0.18;
    for (let index = 0; index < 4; index += 1) {
      const x = ((index * 340 - now * 0.008) % 1450 + 1450) % 1450 - 180;
      const y = 95 + index * 42;
      drawCloud(x, y, 0.75 + (index % 2) * 0.22);
    }
    ctx.restore();

    drawDistantRuins();
    drawIslands(now);
    drawArenaPlatform();
  }

  function drawCloud(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = "#9090c1";
    ctx.beginPath();
    ctx.ellipse(0, 0, 98, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(-42, -7, 45, 22, 0, 0, Math.PI * 2);
    ctx.ellipse(24, -13, 53, 29, 0, 0, Math.PI * 2);
    ctx.ellipse(67, -4, 41, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawDistantRuins() {
    ctx.save();
    ctx.fillStyle = "#11182c";
    ctx.strokeStyle = "rgba(162,153,211,.16)";
    ctx.lineWidth = 3;
    const ruins = [
      [55, 288, 105, 126], [159, 250, 48, 165], [211, 301, 90, 113], [850, 267, 52, 147], [909, 230, 42, 184], [950, 307, 40, 105]
    ];
    ruins.forEach(([x, y, w, h], index) => {
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      ctx.lineTo(x + 7, y + (index % 2) * 11);
      ctx.lineTo(x + w * 0.56, y + 10);
      ctx.lineTo(x + w, y + h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "rgba(120,112,170,.2)";
      ctx.fillRect(x + w * 0.34, y + h * 0.46, 6, 22);
      ctx.fillStyle = "#11182c";
    });
    ctx.restore();
  }

  function drawIslands(now) {
    const islands = [[82, 382, 68, 19], [330, 345, 52, 15], [895, 397, 83, 22], [726, 303, 35, 12]];
    islands.forEach(([x, y, width, height], index) => {
      const bob = Math.sin(now * 0.0007 + index * 1.3) * 5;
      ctx.fillStyle = "#252b43";
      ctx.beginPath();
      ctx.ellipse(x, y + bob, width, height, 0, Math.PI, Math.PI * 2);
      ctx.lineTo(x - width * 0.54, y + height * 1.7 + bob);
      ctx.lineTo(x, y + height * 1.1 + bob);
      ctx.lineTo(x + width * 0.54, y + height * 1.7 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(165,150,214,.28)";
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.fillStyle = "rgba(137,119,210,.2)";
      ctx.beginPath();
      ctx.ellipse(x, y + bob, width * 0.48, height * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function drawArenaPlatform() {
    const platform = ctx.createLinearGradient(0, 410, 0, 565);
    platform.addColorStop(0, "#33304a");
    platform.addColorStop(1, "#161d2d");
    ctx.fillStyle = platform;
    ctx.beginPath();
    ctx.moveTo(80, 500);
    ctx.lineTo(190, 426);
    ctx.lineTo(812, 426);
    ctx.lineTo(920, 500);
    ctx.lineTo(854, 580);
    ctx.lineTo(145, 580);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(190,166,255,.32)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = "rgba(177,166,221,.11)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 8; i += 1) {
      const y = 450 + i * 16;
      ctx.beginPath();
      ctx.moveTo(145 + i * 3, y);
      ctx.lineTo(855 - i * 3, y);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(192,165,255,.2)";
    ctx.beginPath();
    ctx.moveTo(500, 438);
    ctx.lineTo(500, 555);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(500, 458, 104, 24, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawWing(x, y, side, phase, color, wide = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(side, 1);
    ctx.rotate(Math.sin(phase) * 0.08);
    const wing = ctx.createLinearGradient(0, -4, 70 * wide, 24);
    wing.addColorStop(0, color);
    wing.addColorStop(1, "rgba(213,220,255,.08)");
    ctx.fillStyle = wing;
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.quadraticCurveTo(26, -35 * wide, 76 * wide, -45 * wide);
    ctx.quadraticCurveTo(65 * wide, -15, 92 * wide, 4);
    ctx.quadraticCurveTo(55 * wide, 13, 71 * wide, 31 * wide);
    ctx.quadraticCurveTo(34, 26, 2, 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(244,239,255,.44)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(2, 6);
    ctx.quadraticCurveTo(31 * wide, -4, 75 * wide, -36 * wide);
    ctx.moveTo(6, 8);
    ctx.quadraticCurveTo(40 * wide, 12, 83 * wide, 10);
    ctx.stroke();
    ctx.restore();
  }

  function drawFighter(x, y, facing, altitude, now) {
    const bob = Math.sin(now * 0.005 + (run?.player.bob || 0)) * 4;
    const isDashing = run && run.player.dashUntil > now;
    const classData = CLASS_DATA[selectedClass];
    const invincible = run && run.player.invulnerableUntil > now;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale(facing, 1);
    if (invincible && Math.floor(now / 65) % 2 === 0) ctx.globalAlpha = 0.45;
    const halo = ctx.createRadialGradient(0, 1, 3, 0, 1, 58);
    halo.addColorStop(0, "rgba(197,175,255,.24)");
    halo.addColorStop(1, "rgba(197,175,255,0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, 58, 0, Math.PI * 2);
    ctx.fill();

    drawWing(-8, -2, -1, now * 0.006, "#b7c2e9", 0.9);
    drawWing(8, -2, 1, now * 0.006 + Math.PI, "#e9d9c8", 0.95);
    if (isDashing) {
      ctx.strokeStyle = "rgba(196,181,255,.42)";
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(-4, 10);
      ctx.lineTo(-59, 4);
      ctx.stroke();
    }

    ctx.fillStyle = "#252b40";
    ctx.beginPath();
    ctx.moveTo(-18, 21); ctx.lineTo(-10, 2); ctx.lineTo(12, 3); ctx.lineTo(19, 22); ctx.lineTo(9, 37); ctx.lineTo(-12, 35); ctx.closePath(); ctx.fill();
    ctx.fillStyle = classData.accent;
    ctx.beginPath();
    ctx.moveTo(-16, 7); ctx.lineTo(-8, -5); ctx.lineTo(11, -5); ctx.lineTo(18, 9); ctx.lineTo(6, 17); ctx.lineTo(-12, 16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#dbccb8";
    ctx.beginPath();
    ctx.ellipse(0, -19, 10.5, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#343448";
    ctx.beginPath();
    ctx.arc(0, -23, 11, Math.PI, Math.PI * 2);
    ctx.lineTo(11, -18); ctx.lineTo(3, -21); ctx.lineTo(-9, -16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#211e30";
    ctx.beginPath(); ctx.arc(4, -18, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#e8d7b7";
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(22, 8); ctx.stroke();
    ctx.strokeStyle = "#c8baff";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(22, 8); ctx.lineTo(45, -8); ctx.stroke();
    ctx.fillStyle = "#eee3d4";
    ctx.beginPath(); ctx.arc(45, -8, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(239,233,255,.7)";
    ctx.fillRect(-7, 34, 6, 19); ctx.fillRect(5, 34, 6, 19);
    ctx.strokeStyle = "#b6a6d5"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-10, 51); ctx.lineTo(-17, 54); ctx.moveTo(7, 51); ctx.lineTo(14, 54); ctx.stroke();
    ctx.fillStyle = "rgba(219,201,255,.7)";
    ctx.beginPath(); ctx.arc(0, 0, 2.2 + Math.max(0, altitude - 18) * 0.04, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawEnemy(x, y, now) {
    if (!run) return;
    const data = currentEnemy();
    const enemy = run.enemy;
    const bob = Math.sin(now * 0.0038 + enemy.phase) * 6;
    const size = enemy.size;
    const hurt = enemy.hitFlash > now;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale(size, size);
    if (enemy.defeated) ctx.globalAlpha = clamp((run.nextWaveAt - now) / 1200, 0, 1);
    const aura = ctx.createRadialGradient(0, 0, 7, 0, 0, 69);
    aura.addColorStop(0, `${data.color}55`);
    aura.addColorStop(1, `${data.color}00`);
    ctx.fillStyle = aura;
    ctx.beginPath(); ctx.arc(0, 0, 69, 0, Math.PI * 2); ctx.fill();

    if (enemy.telegraphEnd > now) {
      const progress = 1 - (enemy.telegraphEnd - now) / 880;
      ctx.strokeStyle = `rgba(255,103,127,${0.34 + progress * 0.45})`;
      ctx.lineWidth = 2 + progress * 2;
      ctx.beginPath(); ctx.ellipse(0, 57, 39 + progress * 24, 10 + progress * 6, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#ff8795";
      ctx.font = "700 11px system-ui"; ctx.textAlign = "center";
      ctx.fillText("INCOMING", 0, -69);
    }

    if (hurt) ctx.filter = "brightness(2.2)";
    const body = ctx.createLinearGradient(-25, -35, 25, 39);
    body.addColorStop(0, hurt ? "#fff1df" : "#343047");
    body.addColorStop(0.52, hurt ? "#e8d3ff" : data.color);
    body.addColorStop(1, "#1b2033");
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(-20, -26); ctx.lineTo(0, -39); ctx.lineTo(22, -23); ctx.lineTo(26, 9); ctx.lineTo(14, 34); ctx.lineTo(-14, 34); ctx.lineTo(-28, 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#171b2d";
    ctx.beginPath(); ctx.moveTo(-19, -27); ctx.lineTo(-8, -49); ctx.lineTo(-2, -29); ctx.moveTo(16, -28); ctx.lineTo(25, -49); ctx.lineTo(27, -18); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f3dfb5";
    ctx.beginPath(); ctx.ellipse(7, -8, 9, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#c9a8ff";
    ctx.beginPath(); ctx.ellipse(9, -8, 3.2, 2.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(235,220,255,.52)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-20, -9); ctx.lineTo(-48, 3); ctx.lineTo(-32, 25); ctx.moveTo(18, -9); ctx.lineTo(47, 4); ctx.lineTo(33, 26); ctx.stroke();
    ctx.strokeStyle = hurt ? "#ffffff" : "#cbacf9"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -28); ctx.lineTo(3, -2); ctx.lineTo(-4, 18); ctx.stroke();
    ctx.fillStyle = "#cbb4f8"; ctx.beginPath(); ctx.arc(-3, 18, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawCombatTelegraph(now) {
    if (!run || !run.enemy.telegraphEnd || run.enemy.telegraphEnd <= now) return;
    const y = playerScreenY() + 51;
    ctx.save();
    ctx.strokeStyle = "rgba(255,115,140,.48)";
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 6]);
    ctx.beginPath(); ctx.ellipse(run.player.x, y, 49, 11, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawEffects(dt) {
    for (let index = effects.length - 1; index >= 0; index -= 1) {
      const effect = effects[index];
      effect.life -= dt;
      if (effect.life <= 0) { effects.splice(index, 1); continue; }
      effect.x += effect.vx * dt;
      effect.y += effect.vy * dt;
      effect.vx *= Math.max(0, 1 - dt * 2.6);
      effect.vy *= Math.max(0, 1 - dt * 2.1);
      ctx.globalAlpha = clamp(effect.life / effect.maxLife, 0, 1);
      ctx.fillStyle = effect.color;
      if (effect.kind === "slash") {
        ctx.strokeStyle = effect.color; ctx.lineWidth = effect.size;
        ctx.beginPath(); ctx.moveTo(effect.x, effect.y); ctx.lineTo(effect.x - effect.vx * 0.1, effect.y - effect.vy * 0.1); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.arc(effect.x, effect.y, effect.size * (1 - effect.life / effect.maxLife) + 1, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    for (let index = floatingLabels.length - 1; index >= 0; index -= 1) {
      const label = floatingLabels[index];
      label.life -= dt;
      label.y += label.vy * dt;
      if (label.life <= 0) { floatingLabels.splice(index, 1); continue; }
      ctx.globalAlpha = clamp(label.life, 0, 1);
      ctx.fillStyle = label.color;
      ctx.font = "800 20px system-ui";
      ctx.textAlign = "center";
      ctx.shadowColor = "rgba(0,0,0,.85)"; ctx.shadowBlur = 7;
      ctx.fillText(label.text, label.x, label.y);
      ctx.shadowBlur = 0;
    }
    ctx.globalAlpha = 1;
  }

  function update(dt, now) {
    if (!run || run.mode !== "active") return;
    if (run.enemy.defeated) {
      if (now >= run.nextWaveAt) startNextWave();
      return;
    }
    const player = run.player;
    const speed = 185 * dt;
    let dx = 0; let dy = 0; let dz = 0;
    if (input.has("w") || input.has("arrowup")) dy -= 1;
    if (input.has("s") || input.has("arrowdown")) dy += 1;
    if (input.has("a") || input.has("arrowleft")) dx -= 1;
    if (input.has("d") || input.has("arrowright")) dx += 1;
    if (input.has("q")) dz -= 1;
    if (input.has("e")) dz += 1;
    const normal = Math.max(1, Math.hypot(dx, dy));
    player.x = clamp(player.x + (dx / normal) * speed, 110, 890);
    player.depth = clamp(player.depth + (dy / normal) * speed * 0.74, 340, 550);
    player.altitude = clamp(player.altitude + dz * speed * 0.13, 0, 50);
    if (dx) player.facing = Math.sign(dx);
    if (dx || dy || dz) player.bob += dt * 5;

    const enemy = run.enemy;
    enemy.phase += dt * 0.65;
    enemy.x += Math.sin(enemy.phase * 0.48) * dt * 12;
    if (!enemy.telegraphEnd && now > enemy.nextAttack) {
      enemy.telegraphEnd = now + 880;
      enemy.attackAt = enemy.telegraphEnd;
      setToast("SENTINEL STRIKE · EVADE", 880);
    }
    if (enemy.telegraphEnd && now >= enemy.telegraphEnd) {
      const distance = Math.hypot(player.x - enemy.x, playerScreenY() - enemyScreenY());
      if (player.invulnerableUntil > now) {
        setLog("Clean evade · the sentinel's strike cuts through empty air.");
        addLabel("EVADED", player.x, playerScreenY() - 35, "#9ce6ea");
      } else if (distance < 205) {
        run.hp = Math.max(0, run.hp - (selectedClass === "gladiator" ? 14 : 18));
        run.damageFlash = now + 230;
        setLog("Sentinel hit · evade the next warning ring.");
        addEffect(player.x, playerScreenY(), "#fb778b", "burst", 12);
        if (run.hp <= 0) { finishRun(false); return; }
      } else {
        setLog("The sentinel misses at this distance · close in for your skill chain.");
      }
      enemy.telegraphEnd = 0;
      enemy.nextAttack = now + 1950;
    }
    if (now - lastHud > 90) { updateHUD(now); lastHud = now; }
  }

  function render(now) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width && rect.height) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.round(rect.width * dpr);
      const height = Math.round(rect.height * dpr);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width; canvas.height = height;
      }
      ctx.setTransform(width / W, 0, 0, height / H, 0, 0);
    }
    const dt = Math.min((now - lastFrame) / 1000 || 0, 0.04);
    lastFrame = now;
    visualClock += dt;
    update(dt, now);
    drawBackground(now);
    if (run) {
      const enemyY = enemyScreenY();
      const playerY = playerScreenY();
      if (enemyY + 5 < playerY) {
        drawFighter(run.player.x, playerY, run.player.facing, run.player.altitude, now);
        drawEnemy(run.enemy.x, enemyY, now);
      } else {
        drawEnemy(run.enemy.x, enemyY, now);
        drawFighter(run.player.x, playerY, run.player.facing, run.player.altitude, now);
      }
      drawCombatTelegraph(now);
      if (run.damageFlash > now) {
        ctx.fillStyle = `rgba(255,74,96,${0.11 * (run.damageFlash - now) / 230})`;
        ctx.fillRect(0, 0, W, H);
      }
    } else {
      drawFighter(270, 410 + Math.sin(now * 0.004) * 5, 1, 18, now);
      drawEnemy(750, 351 + Math.sin(now * 0.0035) * 8, now);
      ctx.fillStyle = "rgba(232,228,255,.58)";
      ctx.font = "600 12px system-ui"; ctx.textAlign = "center";
      ctx.fillText("SELECT A STYLE AND DEPLOY WHEN READY", 510, 535);
    }
    drawEffects(dt);
    requestAnimationFrame(render);
  }

  function keyTargetIsFormField(target) {
    return target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
  }

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && ui.modalBackdrop && !ui.modalBackdrop.hidden) { closeModal(); return; }
    if (keyTargetIsFormField(event.target)) return;
    const key = event.key.toLowerCase();
    if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) event.preventDefault();
    input.add(key);
    if (event.repeat) return;
    if (key === "1") useSkill("strike");
    if (key === "2") useSkill("launch");
    if (key === "3") useSkill("rampage");
    if (key === " " || key === "spacebar") useSkill("dodge");
    if (key === "enter" && (!run || run.mode !== "active")) startRun();
  });
  window.addEventListener("keyup", (event) => input.delete(event.key.toLowerCase()));
  window.addEventListener("blur", () => input.clear());

  ui.deploy?.addEventListener("click", startRun);
  ui.skillStrike?.addEventListener("click", () => useSkill("strike"));
  ui.skillLaunch?.addEventListener("click", () => useSkill("launch"));
  ui.skillRampage?.addEventListener("click", () => useSkill("rampage"));
  ui.skillDodge?.addEventListener("click", () => useSkill("dodge"));
  ui.classButtons.forEach((button) => button.addEventListener("click", () => selectClass(button.dataset.class)));
  ui.info?.addEventListener("click", () => showModal("mission"));
  ui.classInfo?.addEventListener("click", () => showModal("class"));
  ui.modalClose?.addEventListener("click", closeModal);
  ui.modalBackdrop?.addEventListener("click", (event) => { if (event.target === ui.modalBackdrop) closeModal(); });
  canvas.addEventListener("pointerdown", (event) => {
    if (event.button === 0 && run?.mode === "active") {
      event.preventDefault();
      useSkill("strike");
    }
  });
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());
  window.addEventListener("storage", (event) => {
    if (event.key === SAVE_KEY) {
      const fresh = loadProfile();
      Object.assign(profile, fresh);
      selectedClass = profile.classId;
      updateHUD();
    }
  });

  const initialNote = $("class-note");
  if (initialNote) initialNote.textContent = CLASS_DATA[selectedClass].note;
  updateHUD();
  requestAnimationFrame(render);
})();
