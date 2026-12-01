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
updateBoard();
