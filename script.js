const board = document.getElementById("game-board");
const cells = [];

for (let r = 0; r < 4; r++) {
    cells[r] = [];
    row = document.createElement('p');
    board.appendChild(row);
    for (let c = 0; c < 4; c++) {
        const el = document.createElement('span');
        el.className = 'cell';
        row.appendChild(el);
        cells[r][c] = el;
  }
}
const state = cells.map(row => row.map(() => null));

function updateBoard() {
    for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
            cells[r][c].textContent = state[r][c];
        }
    }
}

function isTurnPossible() { // Visits each cell, only checks two neighbors per cell
    for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
            const cellValue = cells[r][c]
            if (cellValue == 0) {
                return true;
            }
            if ((cells[r][c + 1] ?? "OUT OF BOUNDS") === cellValue) {
                return true;
            }
            if ((cells[r + 1]?.[c] ?? "OUT OF BOUNDS") === cellValue) {
                return true;
            }
        }
    }
    return false;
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
        inputQueue.push(event.key);   // buffer it
    }
});

function nextInput() {
    if (inputQueue.length > 0) {
        return Promise.resolve(inputQueue.shift());
    }
    return new Promise((resolve) => { waiting = resolve; });
}

async function gameLoop() {
    while (true) {
        const direction = await nextInput();
        turn(direction);
        updateBoard();
    }
}

updateBoard();
gameLoop();
