const cells = document.querySelectorAll('.cell');
const turnBox = document.getElementById('turnBox');
const replayBtn = document.getElementById('replayBtn');
const leaveBtn = document.getElementById('leaveBtn');
const myScoreEl = document.getElementById('myScore');
const aiScoreEl = document.getElementById('aiScore');

let board = ['', '', '', '', '', '', '', '', ''];
let xMoves = [];
let oMoves = [];
let gameOver = false;
let aiThinking = false;
let myScore = 0;
let aiScore = 0;

const winPatterns = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6]
];

function checkWinner() {
    for (let i = 0; i < winPatterns.length; i++) {
        const [a, b, c] = winPatterns[i];
        if (board[a] !== '' && board[a] === board[b] && board[a] === board[c]) {
            return { winner: board[a], pattern: [a, b, c] };
        }
    }
    return null;
}

function updateFadingVisuals() {
    cells.forEach(cell => cell.classList.remove('fading'));
    if (gameOver) return;

    if (xMoves.length === 3) {
        cells[xMoves[0]].classList.add('fading');
    }
    if (oMoves.length === 3) {
        cells[oMoves[0]].classList.add('fading');
    }
}

function placeMark(index, player) {
    const moveQueue = player === 'X' ? xMoves : oMoves;

    if (moveQueue.length === 3) {
        const firstBoxIndex = moveQueue.shift();
        board[firstBoxIndex] = '';
        cells[firstBoxIndex].textContent = '';
        cells[firstBoxIndex].classList.remove('o-mark', 'fading');
    }

    moveQueue.push(index);
    board[index] = player;
    cells[index].textContent = player;
    if (player === 'O') {
        cells[index].classList.add('o-mark');
    }
}

function aiMove() {
    if (gameOver) return;

    let emptyCells = [];
    for (let i = 0; i < board.length; i++) {
        if (board[i] === '') {
            emptyCells.push(i);
        }
    }

    if (emptyCells.length === 0) return;

    let randomIndex = emptyCells[Math.floor(Math.random() * emptyCells.length)];
    placeMark(randomIndex, 'O');

    let result = checkWinner();
    if (result) {
        finishGame(result);
        aiThinking = false;
        return;
    }

    updateFadingVisuals();
    aiThinking = false;
    turnBox.textContent = 'My Turn (X)';
}

function finishGame(result) {
    gameOver = true;
    cells.forEach(cell => cell.classList.remove('fading'));

    if (result.winner === 'X') {
        myScore++;
        myScoreEl.textContent = myScore;
        turnBox.textContent = 'You Win!';
        result.pattern.forEach(idx => cells[idx].classList.add('win'));
    } else if (result.winner === 'O') {
        aiScore++;
        aiScoreEl.textContent = aiScore;
        turnBox.textContent = 'AI Wins!';
        result.pattern.forEach(idx => cells[idx].classList.add('win'));
    }
}

cells.forEach(cell => {
    cell.addEventListener('click', function () {
        const index = Number(cell.getAttribute('data-index'));
        if (board[index] !== '' || gameOver || aiThinking) return;

        placeMark(index, 'X');

        let result = checkWinner();
        if (result) {
            finishGame(result);
            return;
        }

        updateFadingVisuals();
        aiThinking = true;
        turnBox.textContent = 'AI Turn (O)...';
        setTimeout(aiMove, 400);
    });
});

function resetBoard() {
    board = ['', '', '', '', '', '', '', '', ''];
    xMoves = [];
    oMoves = [];
    gameOver = false;
    aiThinking = false;
    turnBox.textContent = 'My Turn (X)';
    cells.forEach(cell => {
        cell.textContent = '';
        cell.classList.remove('o-mark', 'win', 'fading');
    });
}

replayBtn.addEventListener('click', resetBoard);

leaveBtn.addEventListener('click', function () {
    myScore = 0;
    aiScore = 0;
    myScoreEl.textContent = '0';
    aiScoreEl.textContent = '0';
    resetBoard();
    turnBox.textContent = 'Left Match - New Game';
});
