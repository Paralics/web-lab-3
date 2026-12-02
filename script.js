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
            cells[r][c].textContent = state[r][c];
        }
    }
}

let availableTurns = [];
function isTurnPossible() { // Visits each cell, only checks two neighbors per cell
    let movesExist = false;
    const emptyCellIds = [];
    for (let r = 0; r < field_size; r++) {
        for (let c = 0; c < field_size; c++) {
            const cellValue = state[r][c]
            if (cellValue == 0) {
                emptyCellIds.push([r, c]);
                movesExist = true;
            }
            if ((state[r][c + 1] ?? "OUT OF BOUNDS") === cellValue) {
                movesExist = true;
            }
            if ((state[r + 1]?.[c] ?? "OUT OF BOUNDS") === cellValue) {
                movesExist = true;
            }
        }
    }
    availableTurns = emptyCellIds;
    return movesExist;
}

function swipeLine(line) {
    const merged = line.filter(cell => cell !== 0);
    let currentPos = 0;
    while (currentPos < merged.length - 1) {
        if (merged[currentPos] == merged[currentPos + 1]) {
            merged[currentPos] *= 2;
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

let isGameOn = true;
async function gameLoop() {
    while (isGameOn) {
        const direction = await nextInput();
        turn(direction);
        if (availableTurns.length !== 0) {
            const [new_r, new_c] = availableTurns[Math.floor(Math.random() * availableTurns.length)];
            const new_cell_value = (Math.random() > 0.5) ? 2 : 4;
            state[new_r][new_c] = new_cell_value;
        }
        updateBoard();
        isGameOn = isTurnPossible();
    }
    console.log("Game over");
}

updateBoard();
gameLoop();
