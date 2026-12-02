const board = document.getElementById("game-board");
const cells = [];
const field_size = 4;
const score = document.getElementById("score");
const gameOverOverlay = document.getElementById("game-over");
const finalScore = document.getElementById("final-score");
const restartButton = document.getElementById("restart");
let pointCounter = 0;

restartButton.addEventListener("click", () => window.location.reload());

// Accent colors from current-theme.conf (color1-6, color9-13).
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

function spawnTile() {
    const emptyCellIds = getEmptyCells();
    if (emptyCellIds.length === 0) return;
    const [new_r, new_c] = emptyCellIds[Math.floor(Math.random() * emptyCellIds.length)];
    const new_cell_value = (Math.random() > 0.5) ? 2 : 4;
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

window.addEventListener('keydown', (event) => {
    if (!arrowKeys.includes(event.key)) return;
    event.preventDefault();

    if (waiting) {
        const resolve = waiting;
        waiting = null;
        resolve(event.key);
    } else {
        inputQueue.push(event.key);
    }
});

function nextInput() {
    if (inputQueue.length > 0) {
        return Promise.resolve(inputQueue.shift());
    }
    return new Promise((resolve) => { waiting = resolve; });
}

async function gameLoop() {
    spawnTile();
    updateBoard();

    while (isTurnPossible()) {
        const direction = await nextInput();
        turn(direction);
        spawnTile();
        updateBoard();
    }
    finalScore.textContent = pointCounter;
    gameOverOverlay.hidden = false;
    restartButton.focus();
    console.log("Game over");
}

gameLoop();
