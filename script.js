const GEMINI_API_KEY = typeof window !== 'undefined' && window.GEMINI_API_KEY ? window.GEMINI_API_KEY : '';
const GEMINI_MODEL = 'gemini-3.5-flash-lite';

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

function formatBoardGrid() {
    const cellLabel = idx => (board[idx] === '' ? String(idx) : board[idx]);
    return [
        `${cellLabel(0)} | ${cellLabel(1)} | ${cellLabel(2)}`,
        `${cellLabel(3)} | ${cellLabel(4)} | ${cellLabel(5)}`,
        `${cellLabel(6)} | ${cellLabel(7)} | ${cellLabel(8)}`
    ].join('\n');
}

async function getGeminiMove(apiKey) {
    const emptyCells = [];
    for (let i = 0; i < board.length; i++) {
        if (board[i] === '') emptyCells.push(i);
    }

    if (emptyCells.length === 0) return null;

    const xVanishingNext = xMoves.length === 3 ? xMoves[0] : 'none';
    const oVanishingNext = oMoves.length === 3 ? oMoves[0] : 'none';

    const prompt = [
        'You are playing Infinite 3-Mark Tic-Tac-Toe as AI (O) against Human (X). Your goal is to WIN and STOP X from winning.',
        'Winning lines (indices): [0,1,2], [3,4,5], [6,7,8], [0,3,6], [1,4,7], [2,5,8], [0,4,8], [2,4,6].',
        'Current 3x3 board (numbers are empty cells):',
        formatBoardGrid(),
        `X cells (oldest to newest, max 3): ${JSON.stringify(xMoves)}`,
        `O cells (oldest to newest, max 3): ${JSON.stringify(oMoves)}`,
        `If X plays next, X oldest cell removed first: ${xVanishingNext}`,
        `If O plays right now, O oldest cell removed first: ${oVanishingNext}`,
        `Legal empty cells for O: ${JSON.stringify(emptyCells)}`,
        'Step 1 (oWinNow): List any empty cell in legal empty cells where placing O (after removing O oldest cell if oMoves has 3) immediately makes 3 O in a winning line.',
        'Step 2 (xThreatsNextTurn): For each empty cell k in legal empty cells, imagine X plays k next (removing X oldest cell if xMoves has 3, then placing X at k). List every k that would give X 3 X in a winning line.',
        'Step 3 (move): If oWinNow is non-empty, pick that winning move. Else if xThreatsNextTurn is non-empty, pick one of those cells to block X immediately. Else pick the legal empty cell that builds a surviving O line and prevents X from getting 3 in a row.'
    ].join('\n');

    const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: {
                    responseMimeType: 'application/json',
                    responseSchema: {
                        type: 'OBJECT',
                        properties: {
                            oWinNow: {
                                type: 'ARRAY',
                                items: { type: 'INTEGER' }
                            },
                            xThreatsNextTurn: {
                                type: 'ARRAY',
                                items: { type: 'INTEGER' }
                            },
                            move: {
                                type: 'INTEGER'
                            }
                        },
                        required: ['oWinNow', 'xThreatsNextTurn', 'move']
                    }
                }
            })
        }
    );

    if (!response.ok) {
        throw new Error(`API ${response.status}`);
    }

    const data = await response.json();
    const parts = data?.candidates?.[0]?.content?.parts ?? [];
    const outputPart = parts.find(p => !p.thought && p.text) || parts[parts.length - 1];
    const rawText = outputPart?.text ?? '';

    let chosenIndex = NaN;
    try {
        const parsed = JSON.parse(rawText);
        chosenIndex = Number(parsed.move);
    } catch (e) {
        const matches = rawText.match(/\b[0-8]\b/g);
        if (matches && matches.length > 0) {
            chosenIndex = Number(matches[matches.length - 1]);
        }
    }

    if (!Number.isInteger(chosenIndex) || !emptyCells.includes(chosenIndex)) {
        throw new Error(`Invalid move (${rawText.trim()})`);
    }

    return chosenIndex;
}

async function aiMove() {
    if (gameOver) return;

    const apiKey = String(GEMINI_API_KEY).trim();
    if (!apiKey) {
        aiThinking = false;
        turnBox.textContent = 'Set GEMINI_API_KEY in Vercel Env';
        return;
    }

    try {
        const chosenIndex = await getGeminiMove(apiKey);
        if (gameOver || chosenIndex === null) {
            aiThinking = false;
            return;
        }

        placeMark(chosenIndex, 'O');

        const result = checkWinner();
        if (result) {
            finishGame(result);
            aiThinking = false;
            return;
        }

        updateFadingVisuals();
        aiThinking = false;
        turnBox.textContent = 'My Turn (X)';
    } catch (err) {
        aiThinking = false;
        turnBox.textContent = `Gemini Error (${err.message})`;
    }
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

        const result = checkWinner();
        if (result) {
            finishGame(result);
            return;
        }

        updateFadingVisuals();
        aiThinking = true;
        turnBox.textContent = 'AI Turn (O)...';
        aiMove();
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
