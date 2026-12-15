const cells = document.querySelectorAll('.cell');
const turnBox = document.getElementById('turnBox');
const replayBtn = document.getElementById('replayBtn');
const leaveBtn = document.getElementById('leaveBtn');
const myScoreEl = document.getElementById('myScore');
const aiScoreEl = document.getElementById('aiScore');

let board = ['', '', '', '', '', '', '', '', ''];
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
    if (!board.includes('')) {
        return { winner: 'draw', pattern: [] };
    }
    return null;
}

function aiMove() {
    if (gameOver) return;

    // Empty cells list
    let emptyCells = [];
    for (let i = 0; i < board.length; i++) {
        if (board[i] === '') {
            emptyCells.push(i);
        }
    }

    if (emptyCells.length === 0) return;

    // Pick a random empty cell
    let randomIndex = emptyCells[Math.floor(Math.random() * emptyCells.length)];
    board[randomIndex] = 'O';
    cells[randomIndex].textContent = 'O';
    cells[randomIndex].classList.add('o-mark');

    let result = checkWinner();
    if (result) {
        finishGame(result);
        aiThinking = false;
        return;
    }

    aiThinking = false;
    turnBox.textContent = 'My Turn (X)';
}

function finishGame(result) {
    gameOver = true;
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
    } else {
        turnBox.textContent = 'Draw Game!';
    }
}

cells.forEach(cell => {
    cell.addEventListener('click', function () {
        const index = Number(cell.getAttribute('data-index'));
        if (board[index] !== '' || gameOver || aiThinking) return;

        board[index] = 'X';
        cell.textContent = 'X';

        let result = checkWinner();
        if (result) {
            finishGame(result);
            return;
        }

        aiThinking = true;
        turnBox.textContent = 'AI Turn (O)...';
        setTimeout(aiMove, 400);
    });
});

function resetBoard() {
    board = ['', '', '', '', '', '', '', '', ''];
    gameOver = false;
    aiThinking = false;
    turnBox.textContent = 'My Turn (X)';
    cells.forEach(cell => {
        cell.textContent = '';
        cell.classList.remove('o-mark', 'win');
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