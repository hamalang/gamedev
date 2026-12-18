const SAVE_KEY = 'monopoly-go-study-prototype-v1';
const BOARD = [
  { name: 'GO', icon: '↗', type: 'go', color: '#53b877', detail: 'Collect $200' },
  { name: 'Pier Walk', icon: '⌂', type: 'property', land: 0, color: '#41bfa0' },
  { name: 'Lucky Card', icon: '✧', type: 'event', color: '#8566d0', detail: 'Draw' },
  { name: 'Market Row', icon: '▦', type: 'property', land: 1, color: '#f2bb56' },
  { name: 'Express', icon: '➜', type: 'train', color: '#517fb4', detail: 'Bonus' },
  { name: 'Bank Heist', icon: '$', type: 'heist', color: '#e98a62', detail: 'Friend' },
  { name: 'Skyline', icon: '▥', type: 'property', land: 2, color: '#9780dc' },
  { name: 'Star Event', icon: '⭐', type: 'event', color: '#e4ad39', detail: 'Stars' },
  { name: 'Luna Arcade', icon: '◈', type: 'property', land: 3, color: '#e785a3' },
  { name: 'Rent Day', icon: '$', type: 'rent', color: '#49af75', detail: 'Payout' },
  { name: 'Harbor View', icon: '⌂', type: 'property', land: 0, color: '#41bfa0' },
  { name: 'Shutdown', icon: '×', type: 'shutdown', color: '#df6d82', detail: 'Rival' },
  { name: 'Aurora Park', icon: '✿', type: 'property', land: 3, color: '#e785a3' },
  { name: 'Rest Stop', icon: '+', type: 'rest', color: '#ae94d8', detail: '+ dice' },
  { name: 'Central Rail', icon: '➜', type: 'train', color: '#517fb4', detail: 'Bonus' },
  { name: 'Old Town', icon: '⌂', type: 'property', land: 1, color: '#f2bb56' }
];
const COORDS = [[1,1],[1,2],[1,3],[1,4],[1,5],[2,5],[3,5],[4,5],[5,5],[5,4],[5,3],[5,2],[5,1],[4,1],[3,1],[2,1]];
const LANDMARKS = [
  { name: 'Moonlight Pier', icon: '⌁', base: 180 },
  { name: 'Golden Market', icon: '▦', base: 220 },
  { name: 'Cloudline Tower', icon: '▥', base: 270 },
  { name: 'Luna Gardens', icon: '✿', base: 320 }
];
const CITIES = ['Grand Harbor', 'Neon District', 'Skyline Bay', 'Starlight Quarter', 'Aurora Island'];
const DIE_FACES = ['1','2','3','4','5','6'];
const START = { cash: 1250, dice: 40, bank: 540, position: 0, laps: 0, multiplier: 1, board: 1, eventPoints: 0, stickers: 0, dailyClaim: '', landmarks: [0,0,0,0], history: [] };
let state = loadState();
let busy = false;
let toastTimer;

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!saved || typeof saved !== 'object') return structuredClone(START);
    return { ...structuredClone(START), ...saved, landmarks: Array.isArray(saved.landmarks) ? saved.landmarks.slice(0,4) : [0,0,0,0], history: Array.isArray(saved.history) ? saved.history.slice(0,8) : [] };
  } catch { return structuredClone(START); }
}
function saveState() { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); }
function money(amount) { return '$' + Math.floor(amount).toLocaleString('en-US'); }
function escapeHtml(text) { return String(text).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch])); }
function cityName() { return CITIES[(state.board - 1) % CITIES.length]; }
function totalNetWorth() { return state.cash + state.bank + state.landmarks.reduce((sum, level, i) => sum + level * LANDMARKS[i].base, 0); }
function notify(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 2300);
}
function addHistory(message, accent = '') {
  state.history.unshift({ message, accent, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) });
  state.history = state.history.slice(0, 8);
}
function addEventPoints(amount) {
  state.eventPoints += amount;
  let rewards = 0;
  while (state.eventPoints >= 5) {
    state.eventPoints -= 5;
    state.stickers = Math.min(8, state.stickers + 1);
    state.dice = Math.min(80, state.dice + 4);
    rewards++;
  }
  if (rewards) notify('Event complete: sticker collected + 4 dice!');
}

function renderBoard() {
  const board = document.getElementById('board');
  board.querySelectorAll('.tile').forEach(node => node.remove());
  BOARD.forEach((space, index) => {
    const [row, col] = COORDS[index];
    const tile = document.createElement('div');
    tile.className = 'tile ' + (space.type === 'event' ? 'event' : ['go','train','rent','rest'].includes(space.type) ? 'special' : space.type);
    if (index === state.position) tile.classList.add('current');
    tile.style.gridRow = row;
    tile.style.gridColumn = col;
    tile.style.setProperty('--tile-color', space.color);
    tile.setAttribute('aria-label', space.name + (space.land !== undefined ? ', level ' + state.landmarks[space.land] + ' landmark' : ''));
    const propertyLevel = space.land !== undefined ? state.landmarks[space.land] : null;
    let detail = space.detail || (propertyLevel !== null ? (propertyLevel ? 'Lv ' + propertyLevel : 'Rent') : '');
    tile.innerHTML = '<span class="tile-icon" aria-hidden="true">' + space.icon + '</span><span class="tile-name">' + escapeHtml(space.name) + '</span>' + (detail ? '<span class="tile-detail">' + escapeHtml(detail) + '</span>' : '');
    if (index === state.position) tile.insertAdjacentHTML('beforeend', '<span class="player-token" aria-label="Your token">✦</span>');
    board.appendChild(tile);
  });
}
function renderLandmarks() {
  const host = document.getElementById('landmarkList');
  host.innerHTML = LANDMARKS.map((landmark, index) => {
    const level = state.landmarks[index];
    const cost = upgradeCost(index);
    const locked = level >= 5 || (state.cash < cost);
    return '<div class="landmark"><div class="landmark-art" aria-hidden="true">' + landmark.icon + '</div><div class="landmark-info"><strong>' + landmark.name + '</strong><small>Level ' + level + ' · Rent ' + money(rentFor(index)) + '</small></div><button class="upgrade-button" data-build="' + index + '" type="button" ' + (locked ? 'disabled' : '') + '>' + (level >= 5 ? 'MAX LEVEL' : '⬆ ' + money(cost)) + '</button></div>';
  }).join('');
  const totalLevels = state.landmarks.reduce((sum, level) => sum + level, 0);
  const pct = Math.round(totalLevels / 20 * 100);
  document.getElementById('buildCount').textContent = totalLevels + ' / 20';
  document.getElementById('cityProgressText').textContent = pct + '%';
  document.getElementById('cityProgress').style.width = pct + '%';
}
function renderHistory() {
  const host = document.getElementById('activityList');
  if (!state.history.length) { host.innerHTML = '<li class="empty-activity">Your first roll starts the story.</li>'; return; }
  host.innerHTML = state.history.slice(0,4).map(item => '<li><strong>' + escapeHtml(item.time) + '</strong> · ' + escapeHtml(item.message) + '</li>').join('');
}
function render() {
  document.getElementById('cashValue').textContent = money(state.cash);
  document.getElementById('diceValue').textContent = state.dice;
  document.getElementById('bankValue').textContent = money(state.bank);
  document.getElementById('boardNumber').textContent = String(state.board).padStart(2, '0');
  document.getElementById('boardTitle').textContent = cityName();
  document.getElementById('netWorth').textContent = money(totalNetWorth());
  document.getElementById('lapLabel').textContent = 'Lap ' + (state.laps + 1);
  document.getElementById('rollCost').textContent = state.multiplier;
  document.getElementById('rollButton').disabled = busy || state.dice < state.multiplier;
  document.getElementById('eventText').textContent = state.eventPoints + ' / 5 stars';
  document.getElementById('eventProgress').style.width = (state.eventPoints / 5 * 100) + '%';
  document.getElementById('stickerCount').textContent = state.stickers;
  document.getElementById('albumProgress').style.width = (state.stickers / 8 * 100) + '%';
  document.querySelectorAll('.multiplier').forEach(button => button.classList.toggle('active', Number(button.dataset.multiplier) === state.multiplier));
  renderBoard(); renderLandmarks(); renderHistory();
}
function upgradeCost(index) { return Math.round((260 + index * 65) * Math.pow(1.58, state.landmarks[index])); }
function rentFor(index) { return Math.round((35 + LANDMARKS[index].base * .12) * (1 + state.landmarks[index] * .8)); }
function sleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

async function roll() {
  if (busy) return;
  const multiplier = state.multiplier;
  if (state.dice < multiplier) { notify('Not enough dice. Claim the daily gift or lower the multiplier.'); return; }
  busy = true;
  state.dice -= multiplier;
  const first = 1 + Math.floor(Math.random() * 6);
  const second = 1 + Math.floor(Math.random() * 6);
  const moves = (first + second) * multiplier;
  const dieOne = document.getElementById('dieOne');
  const dieTwo = document.getElementById('dieTwo');
  dieOne.classList.add('rolling'); dieTwo.classList.add('rolling');
  document.getElementById('statusTitle').textContent = 'Rolling...';
  document.getElementById('statusText').textContent = first + ' + ' + second + ' · ' + moves + ' spaces';
  render();
  await sleep(480);
  dieOne.classList.remove('rolling'); dieTwo.classList.remove('rolling');
  dieOne.textContent = DIE_FACES[first - 1]; dieTwo.textContent = DIE_FACES[second - 1];
  for (let i = 0; i < moves; i++) {
    const next = (state.position + 1) % BOARD.length;
    if (next === 0) {
      state.laps++;
      const bonus = 200 * multiplier;
      state.cash += bonus;
      addHistory('Passed GO and collected ' + money(bonus), 'positive');
    }
    state.position = next;
    if (i % multiplier === 0 || i === moves - 1) renderBoard();
    await sleep(multiplier > 2 ? 22 : 38);
  }
  await resolveLanding(BOARD[state.position], multiplier);
  addEventPoints(1);
  busy = false;
  saveState();
  render();
}

async function resolveLanding(space, multiplier) {
  const amount = value => Math.round(value * multiplier);
  let title = 'Nice roll!';
  let message = 'You landed on ' + space.name + '.';
  let result = '';
  if (space.type === 'go') {
    const reward = amount(200); state.cash += reward; title = 'GO!'; message = 'Start a new lap and collect your bonus.'; result = '+' + money(reward);
  } else if (space.type === 'property') {
    const index = space.land;
    const rent = amount(rentFor(index)); state.cash += rent; title = 'Rent collected'; message = LANDMARKS[index].name + ' paid out.'; result = '+' + money(rent);
    addHistory(LANDMARKS[index].name + ' paid ' + money(rent) + ' rent');
  } else if (space.type === 'rent') {
    const rent = amount(125); state.cash += rent; title = 'Rent day'; message = 'Your properties had a good day.'; result = '+' + money(rent);
  } else if (space.type === 'train') {
    const reward = amount(90); state.cash += reward; state.dice = Math.min(80, state.dice + 1); title = 'Express bonus'; message = 'A quick trip brings cash and one extra die.'; result = '+' + money(reward) + ' · +1 die';
  } else if (space.type === 'heist') {
    const reward = amount(80 + Math.floor(Math.random() * 150));
    const stolen = Math.min(state.bank, reward);
    state.bank -= stolen; state.cash += stolen; title = 'Bank heist!'; message = 'You slipped into Mia’s community vault.'; result = '+' + money(stolen);
  } else if (space.type === 'shutdown') {
    const reward = amount(110); state.cash += reward; title = 'Landmark shutdown'; message = 'Jordan’s landmark was blocked in this local simulation.'; result = '+' + money(reward);
  } else if (space.type === 'rest') {
    const reward = Math.min(3, 80 - state.dice); state.dice += reward; title = 'Rest stop'; message = 'Take a breather and pick up a few dice.'; result = '+' + reward + ' dice';
  } else if (space.type === 'event') {
    const events = [
      { title: 'Community chest', text: 'Neighbors pitched in for the city fund.', cash: 150 },
      { title: 'Market bonus', text: 'A busy market day brings extra rent.', cash: 210 },
      { title: 'Lucky find', text: 'A sticker pack turned up in the mail.', sticker: 1 },
      { title: 'Express ticket', text: 'A friend shared a travel pass.', dice: 3 }
    ];
    const card = events[Math.floor(Math.random() * events.length)];
    title = card.title; message = card.text;
    if (card.cash) { state.cash += amount(card.cash); result = '+' + money(amount(card.cash)); }
    if (card.dice) { state.dice = Math.min(80, state.dice + card.dice); result = '+' + card.dice + ' dice'; }
    if (card.sticker) { state.stickers = Math.min(8, state.stickers + 1); result = '+1 sticker'; }
  }
  document.getElementById('statusTitle').textContent = title;
  document.getElementById('statusText').textContent = message;
  addHistory(title + (result ? ' · ' + result : ''));
  if (result) notify(title + ' — ' + result);
  render();
}

function upgrade(index) {
  const level = state.landmarks[index];
  if (level >= 5) return;
  const cost = upgradeCost(index);
  if (state.cash < cost) { notify('You need ' + money(cost - state.cash) + ' more cash.'); return; }
  state.cash -= cost;
  state.landmarks[index]++;
  addHistory(LANDMARKS[index].name + ' upgraded to level ' + state.landmarks[index]);
  document.getElementById('statusTitle').textContent = 'City upgraded!';
  document.getElementById('statusText').textContent = LANDMARKS[index].name + ' now earns more rent.';
  addEventPoints(1);
  const completed = state.landmarks.every(level => level >= 5);
  if (completed) {
    state.board++;
    state.landmarks = [0,0,0,0];
    state.cash += 1000;
    state.stickers = Math.min(8, state.stickers + 1);
    addHistory(cityName() + ' completed · city reward +$1,000');
    notify('City complete! New skyline unlocked, +$1,000 and a sticker.');
  } else notify(LANDMARKS[index].name + ' upgraded to level ' + state.landmarks[index] + '.');
  saveState(); render();
}

function claimDaily() {
  const today = new Date().toISOString().slice(0,10);
  if (state.dailyClaim === today) { notify('Daily gift already claimed on this device.'); return; }
  state.dailyClaim = today;
  state.dice = Math.min(80, state.dice + 6);
  state.cash += 100;
  addHistory('Daily gift · +6 dice and $100');
  saveState(); render(); notify('Daily gift: +6 dice and $100!');
}
function quickBonus() {
  const today = new Date().toISOString().slice(0,10);
  const key = 'cash-' + today;
  if (state[key]) { notify('You already collected this small bonus today.'); return; }
  state[key] = true; state.cash += 50; addHistory('City bonus · +$50'); saveState(); render(); notify('City bonus: +$50');
}
function resetGame() {
  if (!window.confirm('Reset all saved progress for this local prototype?')) return;
  localStorage.removeItem(SAVE_KEY); state = structuredClone(START); busy = false;
  document.getElementById('dieOne').textContent = DIE_FACES[0]; document.getElementById('dieTwo').textContent = DIE_FACES[0];
  document.getElementById('statusTitle').textContent = 'Your turn, tycoon!';
  document.getElementById('statusText').textContent = 'Roll the dice, collect rent, and grow your city.';
  render(); notify('Local progress reset.');
}

document.getElementById('rollButton').addEventListener('click', roll);
document.getElementById('landmarkList').addEventListener('click', event => {
  const button = event.target.closest('[data-build]');
  if (button) upgrade(Number(button.dataset.build));
});
document.querySelectorAll('.multiplier').forEach(button => button.addEventListener('click', () => {
  if (busy) return;
  state.multiplier = Number(button.dataset.multiplier);
  saveState(); render();
}));
document.getElementById('dailyButton').addEventListener('click', claimDaily);
document.getElementById('dicePlus').addEventListener('click', claimDaily);
document.getElementById('cashPlus').addEventListener('click', quickBonus);
document.getElementById('resetButton').addEventListener('click', resetGame);
document.addEventListener('keydown', event => {
  if (event.code === 'Space' && !['BUTTON','INPUT'].includes(document.activeElement.tagName)) { event.preventDefault(); roll(); }
});
render();
