(() => {
  "use strict";

  const SAVE_KEY = "bongo-cat-desk-buddy-v1";
  const DROP_COST = 25;
  const DROP_POOL = [
    { id: "peach-bow", name: "Peachy Bow", rarity: "Common", icon: "🎀", note: "A soft little bow for cozy days." },
    { id: "mint-beanie", name: "Mint Beanie", rarity: "Common", icon: "🧢", note: "Warm ears, cool afternoon." },
    { id: "berry-beret", name: "Berry Beret", rarity: "Common", icon: "🍓", note: "A tiny berry-colored classic." },
    { id: "paper-crown", name: "Paper Crown", rarity: "Common", icon: "👑", note: "A desk-sized royal moment." },
    { id: "cloud-cap", name: "Cloud Cap", rarity: "Common", icon: "☁️", note: "Light as a little daydream." },
    { id: "sunny-clips", name: "Sunny Clips", rarity: "Common", icon: "🌼", note: "A bright detail for the workday." },
    { id: "frog-hood", name: "Puddle Hood", rarity: "Uncommon", icon: "🐸", note: "For the cat who likes a rainy day." },
    { id: "star-headphones", name: "Star Headphones", rarity: "Uncommon", icon: "🎧", note: "A quiet beat for every keystroke." },
    { id: "little-cowboy", name: "Little Cowboy", rarity: "Uncommon", icon: "🤠", note: "Ready for a very small adventure." },
    { id: "moon-wizard", name: "Moon Wizard", rarity: "Rare", icon: "🪄", note: "A touch of desk magic." },
    { id: "orbit-halo", name: "Orbit Halo", rarity: "Epic", icon: "💫", note: "A bright ring for a bright little friend." },
    { id: "golden-comet", name: "Golden Comet", rarity: "Legendary", icon: "🌟", note: "A once-in-a-blue-moon sparkle." }
  ];

  const FURS = [
    { id: "cream", name: "Oat Milk", color: "#f4eee3", note: "soft cream" },
    { id: "peach", name: "Peach Tea", color: "#f2c9b4", note: "warm peach" },
    { id: "smoke", name: "Soft Smoke", color: "#b9bdc4", note: "quiet gray" },
    { id: "mint", name: "Mint Cloud", color: "#b7d2bd", note: "garden mint" },
    { id: "lilac", name: "Lilac Hour", color: "#c9bfdd", note: "dreamy lilac" },
    { id: "cocoa", name: "Cocoa Bean", color: "#bc9279", note: "toasty cocoa" }
  ];

  const rarityClass = {
    Common: "rarity-common",
    Uncommon: "rarity-uncommon",
    Rare: "rarity-rare",
    Epic: "rarity-epic",
    Legendary: "rarity-legendary"
  };

  const defaults = {
    points: 0,
    inputs: 0,
    clicks: 0,
    keypresses: 0,
    dropsOpened: 0,
    ownedHats: {},
    equippedHat: "none",
    fur: "cream"
  };

  const el = {
    screens: Array.from(document.querySelectorAll(".screen")),
    navButtons: Array.from(document.querySelectorAll(".nav-button")),
    points: document.getElementById("points-value"),
    inputCount: document.getElementById("input-count"),
    hatCount: document.getElementById("hat-count"),
    collectionCount: document.getElementById("collection-count"),
    navCount: document.getElementById("nav-count"),
    progressValue: document.getElementById("progress-value"),
    progressFill: document.getElementById("progress-fill"),
    progressTrack: document.querySelector(".progress-track"),
    dropButton: document.getElementById("drop-button"),
    catPose: document.getElementById("cat-pose"),
    wornHat: document.getElementById("worn-hat"),
    mood: document.getElementById("cat-mood"),
    pointFloat: document.getElementById("point-float"),
    inventoryGrid: document.getElementById("inventory-grid"),
    inventoryTotal: document.getElementById("inventory-total"),
    customizeGrid: document.getElementById("customize-grid"),
    furOptions: document.getElementById("fur-options"),
    dialog: document.getElementById("drop-dialog"),
    dropRarity: document.getElementById("drop-rarity"),
    dropArt: document.getElementById("drop-art"),
    dropTitle: document.getElementById("drop-title"),
    dropDescription: document.getElementById("drop-description"),
    announcer: document.getElementById("live-announcer")
  };

  function clampCount(value) {
    const number = Number(value);
    return Number.isSafeInteger(number) && number > 0 ? number : 0;
  }

  function loadState() {
    try {
      const stored = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
      if (!stored || typeof stored !== "object") return { ...defaults, ownedHats: {} };
      const ownedHats = {};
      if (stored.ownedHats && typeof stored.ownedHats === "object") {
        for (const hat of DROP_POOL) {
          const count = Number(stored.ownedHats[hat.id]);
          if (Number.isInteger(count) && count > 0) ownedHats[hat.id] = Math.min(count, 9999);
        }
      }
      const validHatIds = new Set(DROP_POOL.map((hat) => hat.id));
      const validFurs = new Set(FURS.map((fur) => fur.id));
      return {
        ...defaults,
        points: clampCount(stored.points),
        inputs: clampCount(stored.inputs),
        clicks: clampCount(stored.clicks),
        keypresses: clampCount(stored.keypresses),
        dropsOpened: clampCount(stored.dropsOpened),
        ownedHats,
        equippedHat: validHatIds.has(stored.equippedHat) && ownedHats[stored.equippedHat] ? stored.equippedHat : "none",
        fur: validFurs.has(stored.fur) ? stored.fur : "cream"
      };
    } catch {
      return { ...defaults, ownedHats: {} };
    }
  }

  let state = loadState();
  let pendingHat = null;
  let bopTimeout;
  let floatTimeout;
  let currentScreen = "desk";

  function saveState() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch {
      // The prototype remains playable when browser storage is unavailable.
    }
  }

  function uniqueHatCount() {
    return Object.values(state.ownedHats).filter((count) => count > 0).length;
  }

  function totalHatCount() {
    return Object.values(state.ownedHats).reduce((total, count) => total + count, 0);
  }

  function updateHud() {
    const progress = Math.min(state.points, DROP_COST - 1);
    const unique = uniqueHatCount();
    el.points.textContent = state.points.toLocaleString();
    el.inputCount.textContent = state.inputs.toLocaleString();
    el.hatCount.textContent = totalHatCount().toLocaleString();
    el.collectionCount.textContent = unique.toLocaleString();
    el.navCount.textContent = unique.toLocaleString();
    el.progressValue.textContent = progress.toString();
    el.progressFill.style.width = ((progress / DROP_COST) * 100) + "%";
    el.progressTrack.setAttribute("aria-valuenow", String(progress));
    el.dropButton.disabled = state.points < DROP_COST;
    el.dropButton.querySelector(".button-cost").innerHTML = state.points >= DROP_COST ? "READY <b>↗</b>" : DROP_COST + " pts <b>↗</b>";
    el.inventoryTotal.textContent = totalHatCount().toLocaleString();
    const fur = FURS.find((option) => option.id === state.fur) || FURS[0];
    el.catPose.style.setProperty("--fur-color", fur.color);
    const worn = DROP_POOL.find((hat) => hat.id === state.equippedHat);
    el.wornHat.textContent = worn ? worn.icon : "";
    el.wornHat.setAttribute("aria-label", worn ? worn.name + " equipped" : "No hat equipped");
  }

  function showScreen(screenName) {
    const validScreens = new Set(["desk", "inventory", "customize"]);
    currentScreen = validScreens.has(screenName) ? screenName : "desk";
    for (const screen of el.screens) {
      const active = screen.id === currentScreen + "-screen";
      screen.classList.toggle("is-visible", active);
      screen.hidden = !active;
    }
    for (const button of el.navButtons) {
      const active = button.dataset.screen === currentScreen;
      button.classList.toggle("is-active", active);
      if (active) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    }
    if (currentScreen === "inventory") renderInventory();
    if (currentScreen === "customize") renderCustomize();
    if (currentScreen === "desk") document.getElementById("desk-scene").focus({ preventScroll: true });
  }

  function hatCard(hat, count) {
    const equipped = state.equippedHat === hat.id;
    const countLabel = count > 1 ? "×" + count : count === 1 ? "OWNED" : "LOCKED";
    const buttonText = "Select " + hat.name;
    return '<button type="button" class="hat-card ' + (equipped ? "is-equipped" : "") + " " + (count ? "" : "is-locked") + '" data-action="equip" data-hat="' + hat.id + '" aria-pressed="' + equipped + '" aria-label="' + buttonText + '">' +
      '<span class="hat-art" aria-hidden="true">' + (count ? hat.icon : "🔒") + '</span>' +
      '<span class="hat-name">' + hat.name + '</span>' +
      '<span class="hat-meta"><span class="rarity-pill ' + (rarityClass[hat.rarity] || "") + '">' + hat.rarity + '</span><span>' + countLabel + '</span></span>' +
      (equipped ? '<span class="equip-mark">WORN</span>' : "") +
      '</button>';
  }

  function renderInventory() {
    const owned = DROP_POOL.filter((hat) => state.ownedHats[hat.id] > 0);
    if (owned.length) {
      el.inventoryGrid.innerHTML = owned.map((hat) => hatCard(hat, state.ownedHats[hat.id])).join("");
      return;
    }
    el.inventoryGrid.innerHTML = '<div class="empty-state"><span class="empty-cat" aria-hidden="true">🐈</span><strong>A fresh little closet.</strong><p>Tap the desk or press a key to earn points, then find a first hat for Bongo.</p><button class="primary-button" type="button" data-action="navigate" data-screen="desk">Back to the desk</button></div>';
  }

  function renderCustomize() {
    el.furOptions.innerHTML = FURS.map((fur) => '<button type="button" class="fur-swatch ' + (state.fur === fur.id ? "is-selected" : "") + '" data-action="fur" data-fur="' + fur.id + '" aria-pressed="' + (state.fur === fur.id) + '"><span class="swatch-dot" style="background:' + fur.color + '"></span><span>' + fur.name + '<small>' + fur.note + '</small></span></button>').join("");
    const noHat = { id: "none", name: "No hat", rarity: "Base look", icon: "·" };
    const owned = DROP_POOL.filter((hat) => state.ownedHats[hat.id] > 0);
    el.customizeGrid.innerHTML = [hatCard(noHat, 1)].concat(owned.map((hat) => hatCard(hat, state.ownedHats[hat.id]))).join("");
  }

  function animateBongo(source) {
    el.catPose.classList.remove("is-bopping");
    void el.catPose.offsetWidth;
    el.catPose.classList.add("is-bopping");
    clearTimeout(bopTimeout);
    bopTimeout = setTimeout(() => el.catPose.classList.remove("is-bopping"), 360);
    el.mood.textContent = source === "key" ? "Bongo got a key beat!" : "Bongo liked that tap!";
    clearTimeout(floatTimeout);
    el.pointFloat.textContent = "+1 point";
    el.pointFloat.classList.remove("is-shown");
    void el.pointFloat.offsetWidth;
    el.pointFloat.classList.add("is-shown");
    floatTimeout = setTimeout(() => {
      el.mood.textContent = "Bongo is hanging out";
      el.pointFloat.classList.remove("is-shown");
    }, 720);
  }

  function recordInput(source) {
    state.points += 1;
    state.inputs += 1;
    if (source === "key") state.keypresses += 1;
    else state.clicks += 1;
    saveState();
    updateHud();
    animateBongo(source);
  }

  function pickDrop() {
    // The disclosed percentages total 100%; legendary is separately listed as 1 in 500,000.
    // Test that rare outcome first, then use the disclosed 90 / 9.5 / 0.49 / 0.01 pool.
    if (Math.random() < 1 / 500000) return DROP_POOL.find((hat) => hat.rarity === "Legendary");
    const roll = Math.random() * 100;
    let rarity = "Common";
    if (roll >= 99.99) rarity = "Epic";
    else if (roll >= 99.5) rarity = "Rare";
    else if (roll >= 90) rarity = "Uncommon";
    const candidates = DROP_POOL.filter((hat) => hat.rarity === rarity);
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  function revealHat() {
    if (state.points < DROP_COST) return;
    state.points -= DROP_COST;
    state.dropsOpened += 1;
    const hat = pickDrop();
    if (!hat) return;
    pendingHat = hat.id;
    state.ownedHats[hat.id] = (state.ownedHats[hat.id] || 0) + 1;
    saveState();
    updateHud();
    if (currentScreen === "inventory") renderInventory();
    if (currentScreen === "customize") renderCustomize();
    el.dropRarity.textContent = hat.rarity.toUpperCase() + " FIND";
    el.dropArt.textContent = hat.icon;
    el.dropTitle.textContent = "You found the " + hat.name + "!";
    el.dropDescription.textContent = hat.note;
    el.announcer.textContent = "Found a " + hat.rarity + " hat: " + hat.name + ".";
    if (typeof el.dialog.showModal === "function") el.dialog.showModal();
    else el.dialog.setAttribute("open", "");
  }

  function equipHat(id) {
    if (id === "none") state.equippedHat = "none";
    else if (state.ownedHats[id] > 0) state.equippedHat = id;
    else return;
    saveState();
    updateHud();
    if (currentScreen === "inventory") renderInventory();
    if (currentScreen === "customize") renderCustomize();
  }

  function closeDialog() {
    if (typeof el.dialog.close === "function" && el.dialog.open) el.dialog.close();
    else el.dialog.removeAttribute("open");
  }

  function handleAction(action, target) {
    if (action === "navigate") {
      showScreen(target.dataset.screen);
      if (target.tagName === "A") history.replaceState(null, "", "#" + currentScreen);
    } else if (action === "drop") {
      revealHat();
    } else if (action === "equip") {
      equipHat(target.dataset.hat);
    } else if (action === "fur") {
      const fur = FURS.find((option) => option.id === target.dataset.fur);
      if (fur) {
        state.fur = fur.id;
        saveState();
        updateHud();
        renderCustomize();
      }
    } else if (action === "equip-drop") {
      if (pendingHat) equipHat(pendingHat);
      closeDialog();
    } else if (action === "close-drop") {
      closeDialog();
    }
  }

  document.addEventListener("pointerdown", (event) => {
    if (event.isPrimary && (event.button === 0 || event.pointerType === "touch")) recordInput("click");
  });

  document.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target.closest("[data-action]") : null;
    if (target) {
      event.preventDefault();
      handleAction(target.dataset.action, target);
    }
  });

  window.addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || ["Shift", "Control", "Alt", "Meta", "CapsLock"].includes(event.key)) return;
    if (document.visibilityState === "hidden") return;
    recordInput("key");
  });

  el.dialog.addEventListener("click", (event) => {
    if (event.target === el.dialog) closeDialog();
  });

  updateHud();
  renderInventory();
  renderCustomize();
  if (location.hash === "#inventory") showScreen("inventory");
  else if (location.hash === "#customize") showScreen("customize");
})();
