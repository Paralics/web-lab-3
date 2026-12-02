const board = document.getElementById("game-board");
const cells = [];
const field_size = 4;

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
            cells[r][c].textContent = value || "";
            cells[r][c].dataset.value = value;
        }
    }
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
    const result = [];
    for (let i = 0; i < merged.length; i++) {
        if (merged[i] === merged[i + 1]) {
            result.push(merged[i] * 2);
            i += 1; // each tile can only merge once per move
        }
        else {
            result.push(merged[i]);
        }
    }
    while (result.length < line.length) {
        result.push(0);
    }
    return result;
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
    console.log("Game over");
}

gameLoop();
