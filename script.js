/* Wordle Solver Bot - Solver logic & UI glue */

const NUM_ROWS = 6;
const NUM_COLS = 5;

const guessInput = document.getElementById('guess-input');
const setBtn = document.getElementById('set-btn');
const grid = document.getElementById('grid');
const suggestBtn = document.getElementById('suggest-btn');
const resetBtn = document.getElementById('reset-btn');
const bigWord = document.getElementById('big-word');
const suggestionMeta = document.getElementById('suggestion-meta');
const candidatesSection = document.getElementById('candidates');
const candidatesList = document.getElementById('candidates-list');

// Game state
let currentRow = 0;
let gameOver = false;

// Modal popup
const modal = document.createElement('div');
modal.className = 'modal';
modal.innerHTML = `
  <div class="modal-content">
    <div class="modal-title" id="modal-title">—</div>
    <div class="modal-message" id="modal-message"></div>
    <button id="modal-ok" class="btn btn-set" type="button">OK</button>
  </div>
`;
document.body.appendChild(modal);

const modalTitle = document.getElementById('modal-title');
const modalMessage = document.getElementById('modal-message');
const modalOk = document.getElementById('modal-ok');

function showModal(title, message, onClose) {
  modalTitle.textContent = title;
  modalMessage.textContent = message;
  modal.style.display = 'flex';
  const handler = () => {
    modal.style.display = 'none';
    modalOk.removeEventListener('click', handler);
    modal.removeEventListener('click', modal._outsideHandler);
    if (onClose) onClose();
  };
  modalOk.addEventListener('click', handler);
  const outsideHandler = (e) => {
    if (e.target === modal) handler();
  };
  modal._outsideHandler = outsideHandler;
  modal.addEventListener('click', outsideHandler);
}

const winMessages = [
  "Wow, you actually solved it. I'm shocked. The bot didn't even need to show up for this one.",
  "Congratulations! You guessed the word. I guess even a broken clock is right twice a day.",
  "You did it! Now don't let it go to your head — the bot was just letting you win.",
  "Impressive. You managed to press the right buttons. I'm sure your mother is proud.",
  "You solved it! Clearly you're a Wordle prodigy... or you just got lucky. Probably luck.",
  "Victory! Don't worry, the bot isn't jealous. Much.",
];

const lossMessages = [
  "You lost. Six tries and you couldn't figure it out. Pathetic.",
  "Game over. You failed. The bot could have solved this in its sleep.",
  "You ran out of guesses. Honestly, I expected better. Even from a human.",
  "Loss. Six words, zero correct. Impressive in the worst way possible.",
  "You lost. Don't feel bad — most humans can't outsmart a script.",
  "Game over. You suck at this. The bot is disappointed. And bored.",
];

function getRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function checkRowWin(rowIdx) {
  for (let c = 0; c < NUM_COLS; c++) {
    const tile = getTile(rowIdx, c);
    if (!tile.classList.contains('green')) return false;
  }
  return true;
}

function checkGameOver() {
  if (gameOver) return;
  // Check current row win
  if (currentRow > 0 && checkRowWin(currentRow - 1)) {
    gameOver = true;
    showModal('🎉 You Win!', getRandom(winMessages));
    return;
  }
  // Check loss: all rows filled and no row was all green
  if (currentRow >= NUM_ROWS) {
    let anyWin = false;
    for (let r = 0; r < NUM_ROWS; r++) {
      if (checkRowWin(r)) { anyWin = true; break; }
    }
    if (!anyWin) {
      gameOver = true;
      showModal('💀 Game Over', getRandom(lossMessages));
    }
  }
}

// Build the 6x5 grid of tiles
function buildGrid() {
  grid.innerHTML = '';
  for (let r = 0; r < NUM_ROWS; r++) {
    for (let c = 0; c < NUM_COLS; c++) {
      const tile = document.createElement('div');
      tile.className = 'tile';
      tile.dataset.row = r;
      tile.dataset.col = c;
      tile.textContent = '';
      // Click to cycle: empty -> green -> yellow -> grey -> empty
      tile.addEventListener('click', () => cycleTile(tile));
      grid.appendChild(tile);
    }
  }
}

function getTile(r, c) {
  return grid.children[r * NUM_COLS + c];
}

function cycleTile(tile) {
  const classes = tile.classList;
  if (classes.contains('green')) {
    classes.remove('green');
    classes.add('yellow');
  } else if (classes.contains('yellow')) {
    classes.remove('yellow');
    classes.add('grey');
  } else if (classes.contains('grey')) {
    classes.remove('grey');
  } else {
    classes.add('green');
  }
}

// Read current grid state: array of {letter, color} per row
function readGrid() {
  const rows = [];
  for (let r = 0; r < NUM_ROWS; r++) {
    const row = [];
    for (let c = 0; c < NUM_COLS; c++) {
      const tile = getTile(r, c);
      const letter = tile.textContent.toLowerCase();
      let color = 'grey';
      if (tile.classList.contains('green')) color = 'green';
      else if (tile.classList.contains('yellow')) color = 'yellow';
      row.push({ letter, color });
    }
    rows.push(row);
  }
  return rows;
}

// Fill a row with letters from the input
function onSet() {
  const val = guessInput.value.trim().toLowerCase();
  if (!/^[a-z]{5}$/.test(val)) {
    alert('Please enter a valid 5-letter word.');
    return;
  }
  if (gameOver) {
    alert('Game over. Reset to start a new game.');
    return;
  }
  if (currentRow >= NUM_ROWS) {
    alert('All 6 rows are used. Reset to start over.');
    return;
  }

  // Fill letters in current row
  for (let c = 0; c < NUM_COLS; c++) {
    const tile = getTile(currentRow, c);
    tile.textContent = val[c].toUpperCase();
    tile.className = 'tile'; // reset colour
  }
  guessInput.value = '';
  currentRow++;
  checkGameOver();
}

function onSuggest() {
  const constraints = getConstraints();
  if (constraints.length === 0) {
    // No feedback yet -> suggest opening word
    const word = openingWord();
    bigWord.textContent = word.toUpperCase();
    suggestionMeta.textContent = `Recommended opening word. Enter it, then add your feedback.`;
    candidatesSection.style.display = 'none';
    return;
  }

  const { word, candidates } = suggestNext(constraints);
  updateSuggestion(word, candidates);

  // Auto-fill the next empty row with the suggestion if available
  let nextRow = null;
  for (let r = 0; r < NUM_ROWS; r++) {
    const row = readGrid()[r];
    if (row.every(t => t.letter === '')) { nextRow = r; break; }
  }
  if (nextRow !== null && word) {
    for (let c = 0; c < NUM_COLS; c++) {
      const tile = getTile(nextRow, c);
      tile.textContent = word[c].toUpperCase();
    }
  }
}

function onReset() {
  buildGrid();
  currentRow = 0;
  gameOver = false;
  guessInput.value = '';
  bigWord.textContent = '—';
  suggestionMeta.textContent = 'Enter your first guess above to get started.';
  candidatesSection.style.display = 'none';
  modal.style.display = 'none';
}

// ---- Solver engine ----

// Parse all completed rows into constraints
function getConstraints() {
  const rows = readGrid();
  const constraints = [];
  for (const row of rows) {
    const guess = row.map(t => t.letter).join('');
    const colors = row.map(t => t.color);
    // Skip rows with no letters entered at all
    if (row.every(t => t.letter === '')) continue;
    constraints.push({ guess, colors });
  }
  return constraints;
}

function isConsistent(candidate, guess, colors) {
  const fixed = {};     // position -> letter (green)
  const forbidden = {}; // letter -> Set of positions (yellow)
  const requiredCount = {}; // letter -> min count (green + yellow)

  for (let i = 0; i < NUM_COLS; i++) {
    const letter = guess[i];
    const color = colors[i];
    if (color === 'green') {
      fixed[i] = letter;
      requiredCount[letter] = (requiredCount[letter] || 0) + 1;
    } else if (color === 'yellow') {
      if (!forbidden[letter]) forbidden[letter] = new Set();
      forbidden[letter].add(i);
      requiredCount[letter] = (requiredCount[letter] || 0) + 1;
    }
  }

  // Green positions must match exactly
  for (const [pos, letter] of Object.entries(fixed)) {
    if (candidate[parseInt(pos, 10)] !== letter) return false;
  }

  // Yellow letters cannot be at their guessed position
  for (const [letter, positions] of Object.entries(forbidden)) {
    for (const pos of positions) {
      if (candidate[pos] === letter) return false;
    }
  }

  // Count letters in candidate
  const candCount = {};
  for (const letter of candidate) {
    candCount[letter] = (candCount[letter] || 0) + 1;
  }

  // Required letters (green + yellow) must appear at least this many times
  for (const [letter, count] of Object.entries(requiredCount)) {
    if ((candCount[letter] || 0) < count) return false;
  }

  // Grey letters
  for (let i = 0; i < NUM_COLS; i++) {
    if (colors[i] === 'grey') {
      const letter = guess[i];
      const required = requiredCount[letter] || 0;
      if (required === 0) {
        // Letter never appears as green/yellow -> must be absent entirely
        if ((candCount[letter] || 0) > 0) return false;
      } else {
        // Letter appears elsewhere -> candidate can have at most `required` copies
        if ((candCount[letter] || 0) > required) return false;
      }
    }
  }

  return true;
}

function filterCandidates(constraints) {
  return WORD_LIST.filter(word => {
    for (const { guess, colors } of constraints) {
      if (!isConsistent(word, guess, colors)) return false;
    }
    return true;
  });
}

function scoreWord(word, candidates) {
  // Positional letter frequency among remaining candidates
  const posFreq = [];
  for (let i = 0; i < NUM_COLS; i++) posFreq[i] = {};
  for (const w of candidates) {
    for (let i = 0; i < NUM_COLS; i++) {
      const l = w[i];
      posFreq[i][l] = (posFreq[i][l] || 0) + 1;
    }
  }

  let score = 0;
  for (let i = 0; i < NUM_COLS; i++) {
    score += posFreq[i][word[i]] || 0;
  }

  // Prefer words with unique letters (covers more ground)
  const unique = new Set(word).size;
  score += unique * 2;

  // Slight preference for common words
  if (COMMON_WORDS.includes(word)) score += 5;

  return score;
}

function suggestNext(constraints) {
  const candidates = filterCandidates(constraints);

  if (candidates.length === 0) {
    return { word: null, candidates: [] };
  }

  // If only one candidate left, that's the answer
  if (candidates.length === 1) {
    return { word: candidates[0], candidates };
  }

  // Score and pick the best
  const scored = candidates.map(w => ({ word: w, score: scoreWord(w, candidates) }));
  scored.sort((a, b) => b.score - a.score);
  return { word: scored[0].word, candidates };
}

function openingWord() {
  return suggestNext([]).word;
}

function updateSuggestion(word, candidates) {
  if (!word) {
    bigWord.textContent = '—';
    suggestionMeta.textContent = 'No words match the feedback. Check your colours.';
    candidatesSection.style.display = 'none';
    return;
  }

  bigWord.textContent = word.toUpperCase();
  suggestionMeta.textContent = candidates.length === 1
    ? `Only ${candidates.length} word left — this is likely the answer!`
    : `${candidates.length} possible word(s) remaining.`;

  // Show top candidates list
  candidatesSection.style.display = 'block';
  const show = candidates.slice(0, 30);
  candidatesList.innerHTML = show.map(w => `<span class="cand">${w.toUpperCase()}</span>`).join(' ');
}

// ---- Event listeners ----

setBtn.addEventListener('click', onSet);
suggestBtn.addEventListener('click', onSuggest);
resetBtn.addEventListener('click', onReset);

// Enter key in input -> set
guessInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') onSet();
});

// Init
buildGrid();

// Initial opening suggestion
const opening = openingWord();
bigWord.textContent = opening.toUpperCase();
suggestionMeta.textContent = 'Recommended opening word. Type it in, set colours, then get the next suggestion.';

// ---- Theme handling ----
const THEME_KEY = 'wsb-theme';
const themeToggle = document.getElementById('theme-toggle');
const themeIcon = document.getElementById('theme-icon');
const html = document.documentElement;

const THEMES = ['device', 'light', 'dark'];
let themeIndex = 0;

function loadTheme() {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored && THEMES.includes(stored)) {
      themeIndex = THEMES.indexOf(stored);
    }
  } catch (e) {
    // localStorage unavailable; ignore
  }
  applyTheme();
}

function applyTheme() {
  const theme = THEMES[themeIndex];
  html.setAttribute('data-theme', theme);
  // Dark theme -> sun icon; light/device -> moon icon
  themeIcon.textContent = theme === 'dark' ? '☀️' : '🌙';
  themeToggle.setAttribute('aria-pressed', theme !== 'device');
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch (e) {
    // ignore
  }
}

function cycleTheme() {
  themeIndex = (themeIndex + 1) % THEMES.length;
  applyTheme();
}

themeToggle.addEventListener('click', cycleTheme);

loadTheme();
