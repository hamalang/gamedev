(() => {
  'use strict';

  const STORAGE_KEY = 'deadlock-local-playtest-v1';
  const PROBES = [
    { id: 'readability', x: 28, y: 27 },
    { id: 'response', x: 73, y: 27 },
    { id: 'interaction', x: 51, y: 72 },
  ];
  const labels = {
    readability: 'Readability',
    response: 'Movement response',
    interaction: 'Interaction feedback',
  };

  const accessView = document.querySelector('#access-view');
  const labView = document.querySelector('#lab-view');
  const reportView = document.querySelector('#report-view');
  const inviteInput = document.querySelector('#invite-code');
  const inviteResult = document.querySelector('#invite-result');
  const arena = document.querySelector('#arena');
  const marker = document.querySelector('#player-marker');
  const recordButton = document.querySelector('#record-nearby');
  const probeCount = document.querySelector('#probe-count');
  const elapsedLabel = document.querySelector('#elapsed');

  const saved = loadSaved();
  let startedAt = 0;
  let tickHandle = 0;
  let animationHandle = 0;
  let target = null;
  const held = new Set();
  const visited = new Set();
  const position = { x: 50, y: 51 };

  function loadSaved() {
    try {
      const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return {
        tokens: Array.isArray(value.tokens) ? value.tokens : [],
        lastNote: typeof value.lastNote === 'string' ? value.lastNote : '',
        lastReport: value.lastReport && typeof value.lastReport === 'object' ? value.lastReport : null,
      };
    } catch (_) {
      return { tokens: [], lastNote: '', lastReport: null };
    }
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch (_) {
      // The preview stays playable when browser storage is unavailable.
    }
  }

  function showView(view) {
    [accessView, labView, reportView].forEach((candidate) => {
      const active = candidate === view;
      candidate.hidden = !active;
      candidate.classList.toggle('active', active);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function setInviteMessage(message, good = false) {
    inviteResult.textContent = message;
    inviteResult.hidden = false;
    inviteResult.classList.toggle('invite-good', good);
  }

  function makeLocalInvite() {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let suffix = '';
    for (let i = 0; i < 6; i += 1) suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
    const token = 'LOCAL-' + suffix;
    if (!saved.tokens.includes(token)) saved.tokens.push(token);
    persist();
    inviteInput.value = token;
    setInviteMessage('Local demo invite created: ' + token + '. Enter this token in this browser to simulate an invite.', true);
    inviteInput.focus();
  }

  function beginFromInvite() {
    const token = inviteInput.value.trim().toUpperCase();
    if (!token || !saved.tokens.includes(token)) {
      setInviteMessage('That local token is not in this browser. Create one here or open the preview directly.');
      return;
    }
    openLab();
  }

  function openLab() {
    resetLabState();
    startedAt = Date.now();
    elapsedLabel.textContent = '00:00';
    window.clearInterval(tickHandle);
    tickHandle = window.setInterval(updateElapsed, 1000);
    showView(labView);
    arena.focus({ preventScroll: true });
    window.cancelAnimationFrame(animationHandle);
    animationHandle = window.requestAnimationFrame(frame);
  }

  function resetLabState() {
    target = null;
    held.clear();
    visited.clear();
    position.x = 50;
    position.y = 51;
    marker.style.left = position.x + '%';
    marker.style.top = position.y + '%';
    document.querySelectorAll('.probe').forEach((item) => item.classList.remove('done'));
    document.querySelectorAll('.probe-row').forEach((item) => {
      item.classList.remove('done');
      item.querySelector('.row-state').textContent = 'GO';
    });
    probeCount.textContent = '0';
    recordButton.disabled = true;
    recordButton.innerHTML = 'Record nearby probe <span aria-hidden="true">↗</span>';
    recordButton.setAttribute('aria-label', 'Move near a probe before recording it');
  }

  function updateElapsed() {
    if (!startedAt) return;
    const seconds = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
    const minutes = Math.floor(seconds / 60).toString().padStart(2, '0');
    const remainder = (seconds % 60).toString().padStart(2, '0');
    elapsedLabel.textContent = minutes + ':' + remainder;
  }

  function stopSession() {
    window.clearInterval(tickHandle);
    window.cancelAnimationFrame(animationHandle);
    startedAt = 0;
    held.clear();
    target = null;
  }

  function currentDuration() {
    return elapsedLabel.textContent || '00:00';
  }

  function moveTowardPoint(x, y) {
    target = {
      x: Math.min(95, Math.max(5, x)),
      y: Math.min(90, Math.max(10, y)),
    };
  }

  function moveTowardProbe(id) {
    const probe = PROBES.find((item) => item.id === id);
    if (!probe || visited.has(id)) return;
    moveTowardPoint(probe.x, probe.y);
    arena.focus({ preventScroll: true });
  }

  function frame() {
    if (labView.hidden) return;
    const keySpeed = 0.62;
    if (held.has('w') || held.has('arrowup')) position.y -= keySpeed;
    if (held.has('s') || held.has('arrowdown')) position.y += keySpeed;
    if (held.has('a') || held.has('arrowleft')) position.x -= keySpeed;
    if (held.has('d') || held.has('arrowright')) position.x += keySpeed;
    position.x = Math.min(96, Math.max(4, position.x));
    position.y = Math.min(92, Math.max(8, position.y));

    if (target) {
      const dx = target.x - position.x;
      const dy = target.y - position.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 0.6) {
        position.x = target.x;
        position.y = target.y;
        target = null;
      } else {
        const stride = Math.min(0.82, distance);
        position.x += (dx / distance) * stride;
        position.y += (dy / distance) * stride;
      }
    }

    marker.style.left = position.x + '%';
    marker.style.top = position.y + '%';
    updateNearbyProbe();
    animationHandle = window.requestAnimationFrame(frame);
  }

  function nearestUnvisitedProbe() {
    let nearest = null;
    let minDistance = Infinity;
    PROBES.forEach((probe) => {
      if (visited.has(probe.id)) return;
      const distance = Math.hypot(probe.x - position.x, probe.y - position.y);
      if (distance < minDistance) {
        nearest = probe;
        minDistance = distance;
      }
    });
    return nearest && minDistance <= 13 ? nearest : null;
  }

  function updateNearbyProbe() {
    const near = nearestUnvisitedProbe();
    const allDone = visited.size === PROBES.length;
    if (allDone) {
      recordButton.disabled = false;
      recordButton.innerHTML = 'Finish and write a note <span aria-hidden="true">↗</span>';
      recordButton.setAttribute('aria-label', 'Finish the local session and write a feedback note');
      return;
    }
    recordButton.disabled = !near;
    if (near) {
      recordButton.innerHTML = 'Record ' + labels[near.id] + ' <span aria-hidden="true">↗</span>';
      recordButton.setAttribute('aria-label', 'Record the ' + labels[near.id] + ' probe');
    } else {
      recordButton.innerHTML = 'Record nearby probe <span aria-hidden="true">↗</span>';
      recordButton.setAttribute('aria-label', 'Move near a probe before recording it');
    }
  }

  function recordNearestProbe() {
    if (visited.size === PROBES.length) {
      finishSession();
      return;
    }
    const probe = nearestUnvisitedProbe();
    if (!probe) return;
    visited.add(probe.id);
    const markerButton = document.querySelector('[data-probe="' + probe.id + '"]');
    const rowButton = document.querySelector('[data-goto="' + probe.id + '"]');
    markerButton.classList.add('done');
    markerButton.setAttribute('aria-label', 'Probe recorded: ' + labels[probe.id]);
    rowButton.classList.add('done');
    rowButton.querySelector('.row-state').textContent = 'DONE';
    probeCount.textContent = String(visited.size);
    updateNearbyProbe();
  }

  function finishSession() {
    updateElapsed();
    saved.lastReport = {
      probes: visited.size,
      duration: currentDuration(),
      endedAt: new Date().toISOString(),
    };
    saved.lastNote = '';
    persist();
    document.querySelector('#report-probes').textContent = visited.size + ' / ' + PROBES.length;
    document.querySelector('#report-time').textContent = currentDuration();
    document.querySelector('#feedback-note').value = '';
    document.querySelector('#saved-note').textContent = '';
    stopSession();
    showView(reportView);
    document.querySelector('#feedback-note').focus({ preventScroll: true });
  }

  document.querySelector('#local-preview').addEventListener('click', openLab);
  document.querySelector('#make-invite').addEventListener('click', makeLocalInvite);
  document.querySelector('#accept-invite').addEventListener('click', beginFromInvite);
  inviteInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') beginFromInvite();
  });

  document.querySelector('#about-button').addEventListener('click', () => {
    const dialog = document.querySelector('#about-dialog');
    if (typeof dialog.showModal === 'function') dialog.showModal();
  });

  document.querySelectorAll('.probe, .probe-row').forEach((button) => {
    button.addEventListener('click', () => moveTowardProbe(button.dataset.probe || button.dataset.goto));
  });

  arena.addEventListener('click', (event) => {
    if (event.target.closest('.probe')) return;
    const rect = arena.getBoundingClientRect();
    moveTowardPoint(((event.clientX - rect.left) / rect.width) * 100, ((event.clientY - rect.top) / rect.height) * 100);
  });

  window.addEventListener('keydown', (event) => {
    if (labView.hidden) return;
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
    const key = event.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
      event.preventDefault();
      target = null;
      held.add(key);
    }
    if (key === 'e' || key === 'enter') {
      event.preventDefault();
      if (visited.size === PROBES.length) finishSession();
      else recordNearestProbe();
    }
  });

  window.addEventListener('keyup', (event) => held.delete(event.key.toLowerCase()));
  window.addEventListener('blur', () => held.clear());

  document.querySelectorAll('[data-step]').forEach((button) => {
    button.addEventListener('click', () => {
      const delta = { up: [0, -9], down: [0, 9], left: [-9, 0], right: [9, 0] }[button.dataset.step];
      if (!delta) return;
      target = null;
      position.x = Math.min(96, Math.max(4, position.x + delta[0]));
      position.y = Math.min(92, Math.max(8, position.y + delta[1]));
      marker.style.left = position.x + '%';
      marker.style.top = position.y + '%';
      updateNearbyProbe();
      arena.focus({ preventScroll: true });
    });
  });

  recordButton.addEventListener('click', recordNearestProbe);
  document.querySelector('#leave-lab').addEventListener('click', () => {
    stopSession();
    showView(accessView);
  });
  document.querySelector('#reset-lab').addEventListener('click', () => {
    resetLabState();
    startedAt = Date.now();
    elapsedLabel.textContent = '00:00';
    updateNearbyProbe();
  });
  document.querySelector('#save-note').addEventListener('click', () => {
    saved.lastNote = document.querySelector('#feedback-note').value.trim();
    persist();
    document.querySelector('#saved-note').textContent = saved.lastNote ? 'Note saved on this device.' : 'Session saved on this device.';
  });
  document.querySelector('#new-session').addEventListener('click', openLab);

  persist();
})();
