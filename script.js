const board = document.getElementById("game-board");
const cells = [];
const field_size = 4;
const score = document.getElementById("score");
const gameOverOverlay = document.getElementById("game-over");
const finalScore = document.getElementById("final-score");
const restartButton = document.getElementById("restart");
const newGameButton = document.getElementById("new-game");
const undoButton = document.getElementById("undo");
const playerNameInput = document.getElementById("player-name");
const saveScoreForm = document.getElementById("save-score-form");
const saveScoreButton = document.getElementById("save-score");
const saveScoreStatus = document.getElementById("save-score-status");
const openLeaderboardButton = document.getElementById("open-leaderboard");
const viewLeaderboardButton = document.getElementById("view-leaderboard");
const leaderboardOverlay = document.getElementById("leaderboard");
const leaderboardList = document.getElementById("leaderboard-list");
const leaderboardEmpty = document.getElementById("leaderboard-empty");
const closeLeaderboardButton = document.getElementById("close-leaderboard");
let pointCounter = 0;

const LEADERBOARD_KEY = "game2048.leaderboard";
const PLAYER_NAME_KEY = "game2048.playerName";
const GAME_STATE_KEY = "game2048.gameState";
const GAME_STATE_VERSION = 1;
const MAX_LEADERBOARD_ENTRIES = 10;

let scoreSaved = false;
let lastSavedEntryId = null;
let gameOver = false;
let previousState = null;

function readStorage(key) {
    try {
        return localStorage.getItem(key);
    } catch {
        return null;
    }
}

function writeStorage(key, value) {
    try {
        localStorage.setItem(key, value);
    } catch {
        // Storage can be unavailable (e.g. private mode); the score just won't persist.
    }
}

function removeStorage(key) {
    try {
        localStorage.removeItem(key);
    } catch {
        // Nothing to do if storage is unavailable.
    }
}

function startNewGame() {
    removeStorage(GAME_STATE_KEY);
    window.location.reload();
}

restartButton.addEventListener("click", startNewGame);
newGameButton.addEventListener("click", startNewGame);

function canUndo() {
    return previousState !== null && !gameOver;
}

function updateUndoButton() {
    undoButton.disabled = !canUndo();
}

function undoMove() {
    if (!canUndo()) return;

    for (let r = 0; r < field_size; r++) {
        for (let c = 0; c < field_size; c++) {
            state[r][c] = previousState.board[r][c];
        }
    }
    pointCounter = previousState.score;
    previousState = null;

    updateBoard();
    updateUndoButton();
    saveGameState();
}

undoButton.addEventListener("click", undoMove);

function isValidBoard(board) {
    return Array.isArray(board) &&
        board.length === field_size &&
        board.every(row =>
            Array.isArray(row) &&
            row.length === field_size &&
            row.every(value =>
                Number.isInteger(value) && value >= 0 &&
                (value === 0 || Number.isInteger(Math.log2(value)))
            )
        );
}

function saveGameState() {
    const snapshot = {
        version: GAME_STATE_VERSION,
        board: state,
        score: pointCounter,
        over: gameOver,
        saved: scoreSaved,
        savedEntryId: lastSavedEntryId,
        previous: previousState
            ? { board: previousState.board, score: previousState.score }
            : null,
    };
    writeStorage(GAME_STATE_KEY, JSON.stringify(snapshot));
}

function loadGameState() {
    const raw = readStorage(GAME_STATE_KEY);
    if (!raw) return null;
    try {
        const snapshot = JSON.parse(raw);
        if (!snapshot || snapshot.version !== GAME_STATE_VERSION) return null;
        if (!isValidBoard(snapshot.board)) return null;
        if (!Number.isFinite(snapshot.score) || snapshot.score < 0) return null;
        return snapshot;
    } catch {
        return null;
    }
}

function loadLeaderboard() {
    const raw = readStorage(LEADERBOARD_KEY);
    if (!raw) return [];
    try {
        const entries = JSON.parse(raw);
        if (!Array.isArray(entries)) return [];
        return entries.filter(entry =>
            entry &&
            typeof entry.name === "string" &&
            typeof entry.score === "number" &&
            Number.isFinite(entry.score)
        );
    } catch {
        return [];
    }
}

function sortLeaderboard(entries) {
    return [...entries].sort((a, b) =>
        b.score - a.score || (a.time ?? 0) - (b.time ?? 0)
    );
}

function createEntryId() {
    if (window.crypto?.randomUUID) return crypto.randomUUID();
    return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function renderLeaderboard(highlightId) {
    const entries = sortLeaderboard(loadLeaderboard()).slice(0, MAX_LEADERBOARD_ENTRIES);

    leaderboardList.textContent = "";
    leaderboardEmpty.hidden = entries.length > 0;

    entries.forEach((entry, index) => {
        const item = document.createElement("li");
        item.className = "leaderboard-entry";
        if (entry.id && entry.id === highlightId) {
            item.classList.add("is-current");
        }

        const rank = document.createElement("span");
        rank.className = "leaderboard-rank";
        rank.textContent = String(index + 1);

        const name = document.createElement("span");
        name.className = "leaderboard-name";
        name.textContent = entry.name;

        const entryScore = document.createElement("span");
        entryScore.className = "leaderboard-score";
        entryScore.textContent = entry.score.toLocaleString();

        item.append(rank, name, entryScore);
        leaderboardList.append(item);
    });
}

function openLeaderboard() {
    renderLeaderboard(lastSavedEntryId);
    leaderboardOverlay.hidden = false;
    closeLeaderboardButton.focus();
}

function closeLeaderboard() {
    if (leaderboardOverlay.hidden) return;
    leaderboardOverlay.hidden = true;
    if (!gameOverOverlay.hidden) {
        (scoreSaved ? restartButton : playerNameInput).focus();
    } else {
        openLeaderboardButton.focus();
    }
}

openLeaderboardButton.addEventListener("click", openLeaderboard);
viewLeaderboardButton.addEventListener("click", openLeaderboard);
closeLeaderboardButton.addEventListener("click", closeLeaderboard);
leaderboardOverlay.addEventListener("click", (event) => {
    if (event.target === leaderboardOverlay) closeLeaderboard();
});

saveScoreForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (scoreSaved) return;

    const name = playerNameInput.value.trim().replace(/\s+/g, " ").slice(0, 16);
    if (!name) {
        playerNameInput.focus();
        return;
    }

    const entry = {
        id: createEntryId(),
        name,
        score: pointCounter,
        time: Date.now(),
    };

    const entries = sortLeaderboard([...loadLeaderboard(), entry])
        .slice(0, MAX_LEADERBOARD_ENTRIES);
    writeStorage(LEADERBOARD_KEY, JSON.stringify(entries));
    writeStorage(PLAYER_NAME_KEY, name);

    scoreSaved = true;
    lastSavedEntryId = entry.id;
    playerNameInput.value = name;
    playerNameInput.disabled = true;
    saveScoreButton.disabled = true;
    saveScoreStatus.textContent = "Saved to the leaderboard!";
    saveGameState();

    openLeaderboard();
});

const storedPlayerName = readStorage(PLAYER_NAME_KEY);
if (storedPlayerName) {
    playerNameInput.value = storedPlayerName;
}

// Every power of two gets the next entry; after 2048 the palette cycles.
const tilePalette = [
    { background: "#cc241d", foreground: "#fbf1c7" }, // color1
    { background: "#98971a", foreground: "#282828" }, // color2
    { background: "#d79921", foreground: "#282828" }, // color3
    { background: "#458588", foreground: "#fbf1c7" }, // color4
    { background: "#b16286", foreground: "#fbf1c7" }, // color5
    { background: "#689d6a", foreground: "#282828" }, // color6
    { background: "#fb4934", foreground: "#282828" }, // color9
    { background: "#b8bb26", foreground: "#282828" }, // color10
    { background: "#fabd2f", foreground: "#282828" }, // color11
    { background: "#83a598", foreground: "#282828" }, // color12
    { background: "#d3869b", foreground: "#282828" }, // color13
];

for (let r = 0; r < field_size; r++) {
    cells[r] = [];
    const row = document.createElement('p');
    board.appendChild(row);
    for (let c = 0; c < field_size; c++) {
        const el = document.createElement('span');
        el.className = 'cell';
        row.appendChild(el);
        cells[r][c] = el;
  }
}

const state = cells.map(row => row.map(() => 0));

const savedGame = loadGameState();
const resumedGame = savedGame !== null;

if (resumedGame) {
    for (let r = 0; r < field_size; r++) {
        for (let c = 0; c < field_size; c++) {
            state[r][c] = savedGame.board[r][c];
        }
    }
    pointCounter = savedGame.score;
    gameOver = savedGame.over === true;
    scoreSaved = savedGame.saved === true;
    lastSavedEntryId = typeof savedGame.savedEntryId === "string"
        ? savedGame.savedEntryId
        : null;

    const savedPrevious = savedGame.previous;
    const hasValidPrevious = !gameOver &&
        savedPrevious &&
        isValidBoard(savedPrevious.board) &&
        Number.isFinite(savedPrevious.score) &&
        savedPrevious.score >= 0;

    if (hasValidPrevious) {
        previousState = {
            board: savedPrevious.board.map(row => [...row]),
            score: savedPrevious.score,
        };
    }

    if (scoreSaved) {
        playerNameInput.disabled = true;
        saveScoreButton.disabled = true;
        saveScoreStatus.textContent = "Saved to the leaderboard!";
    }
}

updateUndoButton();

function updateBoard() {
    for (let r = 0; r < field_size; r++) {
        for (let c = 0; c < field_size; c++) {
            const value = state[r][c];
            const cell = cells[r][c];
            cell.textContent = value || "";
            cell.dataset.value = value;
            cell.style.setProperty("--tile-digits", value ? String(value).length : 1);
            if (value) {
                const paletteEntry = tilePalette[(Math.log2(value) - 1) % tilePalette.length];
                cell.style.setProperty("--tile-bg", paletteEntry.background);
                cell.style.setProperty("--tile-ink", paletteEntry.foreground);
            }
            else {
                cell.style.removeProperty("--tile-bg");
                cell.style.removeProperty("--tile-ink");
            }
        }
    }
    score.textContent = pointCounter;
}

function getEmptyCells() {
    const emptyCellIds = [];
    for (let r = 0; r < field_size; r++) {
        for (let c = 0; c < field_size; c++) {
            if (state[r][c] == 0) {
                emptyCellIds.push([r, c]);
            }
        }
    }
    return emptyCellIds;
}

function isTurnPossible() {
    if (getEmptyCells().length > 0) return true;
    // Board is full, so a move is only possible if two neighbours can merge.
    for (let r = 0; r < field_size; r++) {
        for (let c = 0; c < field_size; c++) {
            const cellValue = state[r][c];
            if (state[r][c + 1] === cellValue) return true;
            if (state[r + 1]?.[c] === cellValue) return true;
        }
    }
    return false;
}

// The spawn has to be a pure function of the position before the move.
// Otherwise undo + replaying the move rerolls the random tile. The direction
// is deliberately excluded, so trying a different move from the same undo
// point cannot be used to reroll the tile either.
function hashPosition(board, score) {
    let hash = 2166136261; // FNV-1a offset basis
    const mix = (value) => {
        hash ^= value;
        hash = Math.imul(hash, 16777619);
    };

    for (const row of board) {
        for (const value of row) {
            mix(value);
        }
    }
    mix(score);
    return hash >>> 0;
}

function mulberry32(seed) { //js doesn't have a built in seed((( had to steal a magic rng thingy
    let state = seed >>> 0;
    return function random() {
        state = (state + 0x6D2B79F5) | 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function spawnTile(random = Math.random) {
    const emptyCellIds = getEmptyCells();
    if (emptyCellIds.length === 0) return;
    const [new_r, new_c] = emptyCellIds[Math.floor(random() * emptyCellIds.length)];
    const new_cell_value = (random() > 0.5) ? 2 : 4;
    state[new_r][new_c] = new_cell_value;
}

function swipeLine(line) {
    const merged = line.filter(cell => cell !== 0);
    let currentPos = 0;
    while (currentPos < merged.length - 1) {
        if (merged[currentPos] == merged[currentPos + 1]) {
            merged[currentPos] *= 2;
            pointCounter += merged[currentPos]
            merged.splice(currentPos + 1, 1);
            currentPos = Math.max(0, currentPos - 1);
        }
        else {
            currentPos += 1;
        }
    }
    while (merged.length < line.length) {
        merged.push(0);
    }
    return merged;
}

const Direction = Object.freeze({ // the inner haskeller forces unnecessary type-safety
    UP: "ArrowUp",
    DOWN: "ArrowDown",
    LEFT: "ArrowLeft",
    RIGHT: "ArrowRight"
})

function transpose_square(matr) {
    for (let r = 0; r < matr.length; r++) {
        for (let c = 0; c < r; c++) {
            const tmp = matr[r][c];
            matr[r][c] = matr[c][r];
            matr[c][r] = tmp;
        }
    }
}

function turn(direction) { // left swipe is easy. Other swipes rotate filed to left and then back
    switch (direction) {
        case Direction.LEFT:
            state.forEach((row, id, arr) => { arr[id] = swipeLine(row) });
            break;

        case Direction.RIGHT: 
            state.forEach(row => row.reverse());
            state.forEach((row, id, arr) => { arr[id] = swipeLine(row) });
            state.forEach(row => row.reverse());
            break;

        case Direction.UP:
            transpose_square(state);
            state.forEach((row, id, arr) => { arr[id] = swipeLine(row) });
            transpose_square(state);
            break;

        case Direction.DOWN:
            transpose_square(state);
            state.forEach(row => row.reverse());
            state.forEach((row, id, arr) => { arr[id] = swipeLine(row) });
            state.forEach(row => row.reverse());
            transpose_square(state);
            break;
    }
}
const arrowKeys = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]

const inputQueue = [];
let waiting = null;

function isTypingTarget(target) {
    return target instanceof HTMLElement &&
        (target instanceof HTMLInputElement ||
            target instanceof HTMLTextAreaElement ||
            target.isContentEditable);
}

function queueDirection(direction) {
    if (waiting) {
        const resolve = waiting;
        waiting = null;
        resolve(direction);
    } else {
        inputQueue.push(direction);
    }
}

function canAcceptMove() {
    return gameOverOverlay.hidden && leaderboardOverlay.hidden && !gameOver;
}

window.addEventListener('keydown', (event) => {
    if (!leaderboardOverlay.hidden && event.key === "Escape") {
        event.preventDefault();
        closeLeaderboard();
        return;
    }

    // The dialogs take over the keyboard: don't queue moves behind them.
    if (!canAcceptMove()) return;
    if (isTypingTarget(event.target)) return;
    if (!arrowKeys.includes(event.key)) return;
    event.preventDefault();

    queueDirection(event.key);
});

const SWIPE_THRESHOLD = 24;
let swipeStart = null;

board.addEventListener("pointerdown", (event) => {
    if (!canAcceptMove()) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (swipeStart !== null) return;

    swipeStart = {
        x: event.clientX,
        y: event.clientY,
        pointerId: event.pointerId,
    };
    event.preventDefault();
});

function finishSwipe(event) {
    if (!swipeStart || event.pointerId !== swipeStart.pointerId) return;

    const start = swipeStart;
    swipeStart = null;

    if (!canAcceptMove()) return;

    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;

    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_THRESHOLD) return;

    const direction = Math.abs(dx) > Math.abs(dy)
        ? (dx > 0 ? Direction.RIGHT : Direction.LEFT)
        : (dy > 0 ? Direction.DOWN : Direction.UP);

    queueDirection(direction);
}

function cancelSwipe(event) {
    if (swipeStart && event.pointerId === swipeStart.pointerId) {
        swipeStart = null;
    }
}

window.addEventListener("pointerup", finishSwipe);
window.addEventListener("pointercancel", cancelSwipe);

function nextInput() {
    if (inputQueue.length > 0) {
        return Promise.resolve(inputQueue.shift());
    }
    return new Promise((resolve) => { waiting = resolve; });
}

function showGameOver() {
    gameOver = true;
    previousState = null;
    updateUndoButton();
    saveGameState();
    finalScore.textContent = pointCounter;
    gameOverOverlay.hidden = false;

    if (scoreSaved) {
        restartButton.focus();
    } else {
        playerNameInput.focus();
        playerNameInput.select();
    }
}

async function gameLoop() {
    if (!resumedGame) {
        spawnTile();
        saveGameState();
    }
    updateBoard();

    if (gameOver) {
        showGameOver();
        return;
    }

    while (isTurnPossible()) {
        const direction = await nextInput();
        previousState = {
            board: state.map(row => [...row]),
            score: pointCounter,
        };
        const spawnRandom = mulberry32(hashPosition(state, pointCounter));
        turn(direction);
        spawnTile(spawnRandom);
        updateBoard();
        updateUndoButton();
        saveGameState();
    }
    showGameOver();
    console.log("Game over");
}

gameLoop();
