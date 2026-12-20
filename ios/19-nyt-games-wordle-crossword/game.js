(() => {
  'use strict';

  const SAVE_KEY = 'daily-letter-club-local-v1';
  const ANSWER = 'PLANT';
  const WORD_BANK = new Set(['PLANT', 'CRANE', 'SLATE', 'TRACE', 'SHARE', 'GRAIN', 'CLOUD', 'BREAD', 'LIGHT', 'STONE', 'CHARM', 'SMILE', 'SOUND', 'CROWN', 'HEART', 'TRAIL', 'BRAVE', 'ROUND', 'MOUSE', 'WATER', 'QUIET', 'DREAM', 'GRACE', 'HOUSE', 'PAINT', 'SUGAR', 'NORTH', 'APPLE', 'TABLE', 'FIELD', 'PRIDE', 'SHEEP', 'WOVEN', 'LEARN', 'MIGHT', 'SPORE']);
  const CW = {
    width: 4,
    cells: ['B','A','L','L','A','R','E','A','L','E','A','D','L','A','D','Y'],
    blocks: [],
    entries: [
      { number: 1, direction: 'across', start: 0, length: 4, clue: 'Round toy kicked across a field' },
      { number: 4, direction: 'across', start: 4, length: 4, clue: 'A region on a map' },
      { number: 5, direction: 'across', start: 8, length: 4, clue: 'Went in front; guided' },
      { number: 6, direction: 'across', start: 12, length: 4, clue: 'A woman of noble rank' },
      { number: 1, direction: 'down', start: 0, length: 4, clue: 'Round object used in many games' },
      { number: 2, direction: 'down', start: 1, length: 4, clue: 'A stretch of land or space' },
      { number: 3, direction: 'down', start: 2, length: 4, clue: 'Go first; guide the way' },
      { number: 4, direction: 'down', start: 3, length: 4, clue: 'A woman in an old song' }
    ]
  };
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const todayKey = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
  const previousKey = (date) => { const d = new Date(date + 'T12:00:00'); d.setDate(d.getDate() - 1); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
  const safeCount = (value) => Number.isFinite(Number(value)) ? Math.max(0, Math.min(999999, Math.floor(Number(value)))) : 0;
  const blankCrossword = () => Array(16).fill('');
  function freshState() { return { date: todayKey(), wordle: { guesses: [], status: 'playing', won: false }, crossword: { letters: blankCrossword(), status: 'playing' }, stats: { streak: 0, lastCompleted: '', wordlePlayed: 0, wordleWins: 0, crosswordWins: 0 }, history: null }; }
  function loadState() {
    const base = freshState();
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (!saved || typeof saved !== 'object') return base;
      base.stats = {
        streak: safeCount(saved.stats?.streak), lastCompleted: typeof saved.stats?.lastCompleted === 'string' ? saved.stats.lastCompleted : '',
        wordlePlayed: safeCount(saved.stats?.wordlePlayed), wordleWins: safeCount(saved.stats?.wordleWins), crosswordWins: safeCount(saved.stats?.crosswordWins)
      };
      if (saved.history && typeof saved.history === 'object') base.history = saved.history;
      if (saved.date === base.date) {
        const guesses = Array.isArray(saved.wordle?.guesses) ? saved.wordle.guesses.filter(x => typeof x === 'string' && /^[A-Z]{5}$/.test(x)).slice(0, 6) : [];
        base.wordle = { guesses, status: ['playing','won','lost'].includes(saved.wordle?.status) ? saved.wordle.status : 'playing', won: !!saved.wordle?.won };
        if (base.wordle.status === 'playing' && guesses.length >= 6) base.wordle.status = 'lost';
        const letters = Array.isArray(saved.crossword?.letters) ? saved.crossword.letters.slice(0, 16).map(value => typeof value === 'string' && /^[A-Z]$/.test(value) ? value : '') : blankCrossword();
        while (letters.length < 16) letters.push('');
        base.crossword = { letters, status: saved.crossword?.status === 'won' ? 'won' : 'playing' };
        if (base.crossword.status === 'won') base.crossword.letters = CW.cells.slice();
      } else if (previousKey(base.date) !== base.stats.lastCompleted) {
        base.stats.streak = 0;
      }
    } catch { return base; }
    return base;
  }
  let state = loadState();
  let currentScreen = 'games';
  let currentGuess = '';
  let cwDirection = 'across';
  let cwSelected = 0;
  let helpReturn = null;
  const wordleBoard = $('#wordle-board');
  const wordleKeyboard = $('#wordle-keyboard');
  const crosswordBoard = $('#crossword-board');
  const clueList = $('#clue-list');

  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch { /* Storage may be unavailable. */ } }
  function letterScores(guess) {
    const result = Array(5).fill('absent');
    const counts = Object.create(null);
    for (let i = 0; i < 5; i++) if (guess[i] === ANSWER[i]) result[i] = 'correct'; else counts[ANSWER[i]] = (counts[ANSWER[i]] || 0) + 1;
    for (let i = 0; i < 5; i++) if (result[i] !== 'correct' && counts[guess[i]] > 0) { result[i] = 'present'; counts[guess[i]]--; }
    return result;
  }
  function keyboardState() {
    const best = Object.create(null);
    state.wordle.guesses.forEach(guess => letterScores(guess).forEach((score, i) => {
      const letter = guess[i];
      const rank = { absent: 1, present: 2, correct: 3 };
      if (!best[letter] || rank[score] > rank[best[letter]]) best[letter] = score;
    }));
    return best;
  }
  function renderWordle() {
    wordleBoard.replaceChildren();
    for (let row = 0; row < 6; row++) {
      const guess = state.wordle.guesses[row] || (row === state.wordle.guesses.length && state.wordle.status === 'playing' ? currentGuess : '');
      const scored = row < state.wordle.guesses.length ? letterScores(guess) : [];
      for (let col = 0; col < 5; col++) {
        const cell = document.createElement('div');
        cell.className = 'wordle-cell' + (guess[col] ? ' filled' : '') + (scored[col] ? ' ' + scored[col] : '');
        cell.setAttribute('role', 'gridcell');
        cell.setAttribute('aria-label', 'Row ' + (row + 1) + ', column ' + (col + 1) + (guess[col] ? ', ' + guess[col] + (scored[col] ? ', ' + scored[col] : '') : ', empty'));
        cell.textContent = guess[col] || '';
        wordleBoard.append(cell);
      }
    }
    const best = keyboardState();
    wordleKeyboard.replaceChildren();
    ['QWERTYUIOP', 'ASDFGHJKL', 'ENTERZXCVBNM⌫'].forEach((line, row) => {
      const wrapper = document.createElement('div'); wrapper.className = 'keyboard-row';
      if (row === 2) {
        const enter = makeKey('ENTER', 'ENTER', 'wide'); wrapper.append(enter);
        for (const letter of 'ZXCVBNM') wrapper.append(makeKey(letter, letter, best[letter] || ''));
        wrapper.append(makeKey('⌫', 'BACKSPACE', 'wide'));
      } else for (const letter of line) wrapper.append(makeKey(letter, letter, best[letter] || ''));
      wordleKeyboard.append(wrapper);
    });
    const message = $('#wordle-message');
    message.className = 'game-message';
    if (state.wordle.status === 'won') message.textContent = 'Lovely solve · the word was PLANT.';
    else if (state.wordle.status === 'lost') message.textContent = 'That was the last row. The answer was PLANT.';
    else message.textContent = 'Type a word, then press Enter.';
    $('#wordle-card-status').textContent = state.wordle.status === 'playing' ? 'READY WHEN YOU ARE' : state.wordle.status === 'won' ? 'SOLVED IN ' + state.wordle.guesses.length : 'SAMPLE COMPLETE';
    const cells = $$('.wordle-cell', wordleBoard);
    wordleBoard.setAttribute('aria-label', 'Wordle board, ' + state.wordle.guesses.length + ' of 6 guesses used' + (state.wordle.status !== 'playing' ? ', ' + state.wordle.status : ''));
    if (cells.length !== 30) throw new Error('Wordle board should contain 30 squares.');
  }
  function makeKey(label, value, extra = '') {
    const button = document.createElement('button'); button.type = 'button'; button.className = 'key' + (extra ? ' ' + extra : ''); button.dataset.key = value; button.setAttribute('aria-label', value === 'BACKSPACE' ? 'Delete letter' : value === 'ENTER' ? 'Submit guess' : label); button.textContent = label; return button;
  }
  function finishWordle(won) {
    state.wordle.status = won ? 'won' : 'lost'; state.wordle.won = won; state.stats.wordlePlayed += 1; if (won) state.stats.wordleWins += 1;
    if (state.stats.lastCompleted !== state.date) { state.stats.streak = previousKey(state.date) === state.stats.lastCompleted ? state.stats.streak + 1 : 1; state.stats.lastCompleted = state.date; }
    state.history = { date: state.date, guesses: state.wordle.guesses.slice(), won };
  }
  function submitGuess() {
    if (state.wordle.status !== 'playing') return;
    if (currentGuess.length !== 5) { $('#wordle-message').textContent = 'Five letters make a full guess.'; return; }
    if (!WORD_BANK.has(currentGuess)) { $('#wordle-message').textContent = 'Try a familiar five-letter word in this sample.'; return; }
    state.wordle.guesses.push(currentGuess);
    const won = currentGuess === ANSWER; currentGuess = '';
    if (won || state.wordle.guesses.length >= 6) finishWordle(won);
    save(); renderWordle(); renderHome(); renderStats();
  }
  function typeGuess(key) {
    if (state.wordle.status !== 'playing') return;
    if (key === 'ENTER') return submitGuess();
    if (key === 'BACKSPACE') currentGuess = currentGuess.slice(0, -1);
    else if (/^[A-Z]$/.test(key) && currentGuess.length < 5) currentGuess += key;
    renderWordle();
  }
  function entryCells(entry) { return Array.from({ length: entry.length }, (_, i) => entry.direction === 'across' ? entry.start + i : entry.start + i * CW.width); }
  function entriesForCell(index) { return CW.entries.filter(entry => entryCells(entry).includes(index)); }
  function activeEntry() { return CW.entries.find(entry => entry.direction === cwDirection && entryCells(entry).includes(cwSelected)) || CW.entries.find(entry => entryCells(entry).includes(cwSelected)) || CW.entries[0]; }
  function chooseCell(index, toggle = false) {
    if (!Number.isInteger(index) || index < 0 || index >= 16) return;
    const entries = entriesForCell(index);
    if (toggle && entries.length > 1) cwDirection = cwDirection === 'across' ? 'down' : 'across';
    cwSelected = index;
    if (!entries.some(entry => entry.direction === cwDirection)) cwDirection = entries[0]?.direction || 'across';
    renderCrossword();
  }
  function moveInEntry(step) {
    const entry = activeEntry(); const cells = entryCells(entry); const i = cells.indexOf(cwSelected);
    const next = Math.max(0, Math.min(cells.length - 1, i + step)); chooseCell(cells[next]);
  }
  function setCrosswordLetter(letter) {
    if (state.crossword.status === 'won') return;
    if (letter === 'BACKSPACE') {
      if (state.crossword.letters[cwSelected]) state.crossword.letters[cwSelected] = ''; else moveInEntry(-1);
      renderCrossword(); save(); return;
    }
    if (!/^[A-Z]$/.test(letter)) return;
    state.crossword.letters[cwSelected] = letter;
    const entry = activeEntry(); const cells = entryCells(entry); const i = cells.indexOf(cwSelected);
    if (i < cells.length - 1) cwSelected = cells[i + 1];
    renderCrossword(); save();
  }
  function renderCrossword() {
    crosswordBoard.replaceChildren();
    const numbering = new Map(); CW.entries.filter(e => e.direction === 'across').forEach(e => numbering.set(e.start, e.number));
    CW.cells.forEach((answer, index) => {
      const button = document.createElement('button'); button.type = 'button'; button.className = 'crossword-cell'; button.dataset.cell = String(index); button.setAttribute('role', 'gridcell'); button.setAttribute('aria-label', 'Square ' + (index + 1) + (numbering.has(index) ? ', clue ' + numbering.get(index) : '') + ', ' + (state.crossword.letters[index] || 'empty'));
      const selectedEntry = entryCells(activeEntry());
      if (selectedEntry.includes(index)) button.classList.add('in-entry');
      if (index === cwSelected) button.classList.add('selected');
      const number = numbering.get(index); if (number) { const badge = document.createElement('span'); badge.className = 'cell-number'; badge.textContent = String(number); button.append(badge); }
      button.append(document.createTextNode(state.crossword.letters[index])); crosswordBoard.append(button);
    });
    $$('[data-direction]').forEach(button => { const isActive = button.dataset.direction === cwDirection; button.classList.toggle('active', isActive); button.setAttribute('aria-pressed', String(isActive)); });
    clueList.replaceChildren();
    CW.entries.filter(entry => entry.direction === cwDirection).forEach(entry => {
      const item = document.createElement('li'); const button = document.createElement('button');
      const isActive = entryCells(entry).includes(cwSelected); button.className = isActive ? 'active' : ''; button.type = 'button'; button.dataset.clue = String(entry.number); button.setAttribute('aria-current', isActive ? 'true' : 'false');
      const number = document.createElement('span'); number.className = 'clue-number'; number.textContent = String(entry.number) + '.';
      const clue = document.createElement('span'); clue.textContent = entry.clue;
      const check = document.createElement('span'); check.className = 'clue-check'; check.textContent = state.crossword.status === 'won' ? '✓' : '';
      button.append(number, clue, check); item.append(button); clueList.append(item);
    });
    const filled = state.crossword.letters.filter(Boolean).length; $('#crossword-filled').textContent = String(filled);
    $('#crossword-message').textContent = state.crossword.status === 'won' ? 'Nicely done · all the crossings fit.' : 'Choose a clue to begin.';
    $('#crossword-card-status').textContent = state.crossword.status === 'won' ? 'SOLVED · 4 ACROSS · 4 DOWN' : '4 ACROSS · 4 DOWN';
  }
  function checkCrossword() {
    if (state.crossword.status === 'won') return;
    if (state.crossword.letters.some(letter => !letter)) { $('#crossword-message').textContent = 'A few squares are still waiting.'; return; }
    const correct = state.crossword.letters.every((letter, i) => letter === CW.cells[i]);
    if (correct) {
      state.crossword.status = 'won'; state.crossword.letters = CW.cells.slice(); state.stats.crosswordWins += 1;
      if (state.stats.lastCompleted !== state.date) { state.stats.streak = previousKey(state.date) === state.stats.lastCompleted ? state.stats.streak + 1 : 1; state.stats.lastCompleted = state.date; }
      save(); renderCrossword(); renderHome(); renderStats();
    } else {
      $$('.crossword-cell', crosswordBoard).forEach((cell, index) => cell.classList.add(state.crossword.letters[index] === CW.cells[index] ? 'checked-right' : 'checked-wrong'));
      $('#crossword-message').textContent = 'Some letters don’t cross yet. Check the clues and try again.';
    }
  }
  function renderHome() {
    const done = (state.wordle.status !== 'playing' ? 1 : 0) + (state.crossword.status === 'won' ? 1 : 0);
    $('#puzzles-done').textContent = String(done); $('#home-streak').textContent = String(state.stats.streak);
  }
  function renderStats() {
    const stats = state.stats; $('#stat-streak').textContent = String(stats.streak); $('#stat-wordle-played').textContent = String(stats.wordlePlayed);
    $('#stat-wordle-wins').textContent = String(stats.wordleWins); $('#stat-crossword-wins').textContent = String(stats.crosswordWins);
    $('#stat-win-rate').textContent = stats.wordlePlayed ? Math.round(stats.wordleWins / stats.wordlePlayed * 100) + '% solve rate' : '0% solve rate';
    const history = state.history; const pattern = $('#last-result-pattern'); pattern.replaceChildren();
    if (!history) { $('#last-result-title').textContent = 'Your first puzzle is waiting.'; $('#last-result-copy').textContent = 'Finish a local sample to start your history.'; return; }
    $('#last-result-title').textContent = history.won ? 'Solved in ' + history.guesses.length + ' ' + (history.guesses.length === 1 ? 'guess' : 'guesses') + '.' : 'A puzzle completed.';
    $('#last-result-copy').textContent = 'Local sample · ' + history.date;
    history.guesses.forEach(guess => letterScores(guess).forEach(score => { const square = document.createElement('i'); square.className = 'history-square ' + score; square.setAttribute('aria-hidden', 'true'); pattern.append(square); }));
  }
  function showScreen(name) {
    if (!['games','wordle','crossword','stats'].includes(name)) return; currentScreen = name;
    $$('.screen').forEach(screen => { const active = screen.id === name + '-screen'; screen.hidden = !active; });
    $$('.nav-button').forEach(button => { const active = button.dataset.screen === name; button.classList.toggle('active', active); if (active) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current'); });
    if (name === 'wordle') { renderWordle(); $('#wordle-screen').focus({ preventScroll: true }); }
    if (name === 'crossword') { renderCrossword(); }
    if (name === 'stats') renderStats();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function resetWordle() { state.wordle = { guesses: [], status: 'playing', won: false }; currentGuess = ''; save(); renderWordle(); renderHome(); }
  function resetCrossword() { state.crossword = { letters: blankCrossword(), status: 'playing' }; cwDirection = 'across'; cwSelected = 0; save(); renderCrossword(); renderHome(); }
  function openHelp() { helpReturn = document.activeElement; $('#help-dialog').hidden = false; $('[data-close-help]').focus(); }
  function closeHelp() { $('#help-dialog').hidden = true; if (helpReturn?.focus) helpReturn.focus(); }
  function setEntry(direction, number) { const entry = CW.entries.find(item => item.direction === direction && item.number === number); if (!entry) return; cwDirection = direction; cwSelected = entry.start; renderCrossword(); }

  document.addEventListener('click', event => {
    const screenButton = event.target.closest('[data-screen]'); if (screenButton) { showScreen(screenButton.dataset.screen); return; }
    const openButton = event.target.closest('[data-open]'); if (openButton) { showScreen(openButton.dataset.open); return; }
    const keyButton = event.target.closest('[data-key]'); if (keyButton) { typeGuess(keyButton.dataset.key); return; }
    const directionButton = event.target.closest('[data-direction]'); if (directionButton) { cwDirection = directionButton.dataset.direction; renderCrossword(); return; }
    const clueButton = event.target.closest('[data-clue]'); if (clueButton) { setEntry(cwDirection, Number(clueButton.dataset.clue)); return; }
    const cellButton = event.target.closest('[data-cell]'); if (cellButton) { chooseCell(Number(cellButton.dataset.cell), Number(cellButton.dataset.cell) === cwSelected); return; }
    const resetButton = event.target.closest('[data-reset]'); if (resetButton) { if (resetButton.dataset.reset === 'wordle') resetWordle(); else resetCrossword(); return; }
    if (event.target.closest('[data-help]')) { openHelp(); return; }
    if (event.target.closest('[data-close-help]') || event.target === $('#help-dialog')) { closeHelp(); return; }
    if (event.target.closest('#check-crossword')) checkCrossword();
  });
  document.addEventListener('keydown', event => {
    if (!$('#help-dialog').hidden) { if (event.key === 'Escape') closeHelp(); return; }
    if (currentScreen === 'wordle') {
      if (event.key === 'Enter') { event.preventDefault(); typeGuess('ENTER'); }
      else if (event.key === 'Backspace') { event.preventDefault(); typeGuess('BACKSPACE'); }
      else if (/^[a-z]$/i.test(event.key)) typeGuess(event.key.toUpperCase());
      return;
    }
    if (currentScreen !== 'crossword') return;
    if (event.key === 'Tab') { event.preventDefault(); cwDirection = cwDirection === 'across' ? 'down' : 'across'; renderCrossword(); return; }
    if (event.key === 'ArrowRight') { event.preventDefault(); cwDirection = 'across'; moveInEntry(1); return; }
    if (event.key === 'ArrowLeft') { event.preventDefault(); cwDirection = 'across'; moveInEntry(-1); return; }
    if (event.key === 'ArrowDown') { event.preventDefault(); cwDirection = 'down'; moveInEntry(1); return; }
    if (event.key === 'ArrowUp') { event.preventDefault(); cwDirection = 'down'; moveInEntry(-1); return; }
    if (event.key === 'Backspace') { event.preventDefault(); setCrosswordLetter('BACKSPACE'); return; }
    if (/^[a-z]$/i.test(event.key)) { event.preventDefault(); setCrosswordLetter(event.key.toUpperCase()); }
  });
  renderWordle(); renderCrossword(); renderHome(); renderStats();
})();
