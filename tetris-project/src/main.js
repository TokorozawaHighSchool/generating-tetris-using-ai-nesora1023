const canvas = document.getElementById('game-board');
const ctx = canvas.getContext('2d');
const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30;

let board = Array.from({ length: ROWS }, () => Array(COLS).fill(0));

let isGameOver = false;   // ← ここに追加
let isAnimating = false;  // ← ここに追加

// テトリミノの定義と色
const TETROMINOS = [
    // I
    {
        shape: [
            [1, 1, 1, 1]
        ],
        color: 'cyan'
    },
    // O
    {
        shape: [
            [1, 1],
            [1, 1]
        ],
        color: 'yellow'
    },
    // S
    {
        shape: [
            [0, 1, 1],
            [1, 1, 0]
        ],
        color: 'lime'
    },
    // Z
    {
        shape: [
            [1, 1, 0],
            [0, 1, 1]
        ],
        color: 'red'
    },
    // L
    {
        shape: [
            [1, 0, 0],
            [1, 1, 1]
        ],
        color: 'orange'
    },
    // J
    {
        shape: [
            [0, 0, 1],
            [1, 1, 1]
        ],
        color: 'blue'
    },
    // T
    {
        shape: [
            [0, 1, 0],
            [1, 1, 1]
        ],
        color: 'purple'
    }
];

// I型テトリミノ
const tetromino = [
    [1, 1, 1, 1]
];

function cloneShape(shape) {
    return shape.map(row => [...row]);
}

function getInitialX(shape) {
    return Math.floor((COLS - shape[0].length) / 2);
}

function spawnTetromino() {
    const tetro = TETROMINOS[Math.floor(Math.random() * TETROMINOS.length)];
    return {
        x: getInitialX(tetro.shape),
        y: 0,
        shape: cloneShape(tetro.shape),
        color: tetro.color
    };
}

const nextCanvas = document.getElementById('next-board');
const nextCtx = nextCanvas.getContext('2d');

let next = spawnTetromino();
let next2 = spawnTetromino();
let next3 = spawnTetromino();
let next4 = spawnTetromino();

// 4手先まで描画
function drawNext() {
    nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);

    const blocks = [next, next2, next3, next4];
    const block = BLOCK_SIZE;
    const totalHeight = nextCanvas.height;
    const sectionHeight = totalHeight / 4;

    for (let i = 0; i < blocks.length; i++) {
        const shape = blocks[i].shape;
        const color = blocks[i].color;
        // セクションごとに中央寄せ
        const offsetX = Math.floor((nextCanvas.width / block - shape[0].length) / 2);
        const offsetY = Math.floor((sectionHeight / block - shape.length) / 2) + Math.floor(i * sectionHeight / block);

        for (let y = 0; y < shape.length; y++) {
            for (let x = 0; x < shape[y].length; x++) {
                if (shape[y][x]) {
                    nextCtx.fillStyle = color;
                    nextCtx.fillRect((offsetX + x) * block, (offsetY + y) * block, block, block);
                    nextCtx.strokeStyle = 'white';
                    nextCtx.strokeRect((offsetX + x) * block, (offsetY + y) * block, block, block);
                }
            }
        }
    }
}

// テトリミノを進める関数
function spawnAndSetNext() {
    const tetro = next;
    next = next2;
    next2 = next3;
    next3 = next4;
    next4 = spawnTetromino();
    return {
        x: getInitialX(tetro.shape),
        y: 0,
        shape: cloneShape(tetro.shape),
        color: tetro.color
    };
}

let current = spawnAndSetNext();

function drawBlock(x, y, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
    ctx.strokeStyle = 'white';
    ctx.strokeRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
}

function getGhostY() {
    let ghostY = current.y;
    while (!collision(current.x, ghostY + 1, current.shape)) {
        ghostY++;
    }
    return ghostY;
}

function drawGhost() {
    const ghostY = getGhostY();
    ctx.globalAlpha = 0.3; // 半透明
    for (let y = 0; y < current.shape.length; y++) {
        for (let x = 0; x < current.shape[y].length; x++) {
            if (current.shape[y][x]) {
                drawBlock(current.x + x, ghostY + y, current.color);
            }
        }
    }
    ctx.globalAlpha = 1.0; // 元に戻す
}

let animatingLines = [];
let animationFrame = 0;
const ANIMATION_FRAMES = 10; // アニメーションのフレーム数

function clearLinesWithAnimation(callback) {
    animatingLines = [];
    for (let y = ROWS - 1; y >= 0; y--) {
        if (board[y].every(cell => cell)) {
            animatingLines.push(y);
        }
    }
    if (animatingLines.length > 0) {
        animationFrame = 0;
        animateLineClear(callback);
    } else {
        if (callback) callback();
    }
}

function animateLineClear(callback) {
    animationFrame++;
    draw(true); // アニメーション中フラグを渡す
    if (animationFrame < ANIMATION_FRAMES) {
        setTimeout(() => animateLineClear(callback), 30);
    } else {
        // 実際にラインを消す
        for (let i = 0; i < animatingLines.length; i++) {
            board.splice(animatingLines[i], 1);
            board.unshift(Array(COLS).fill(0));
        }
        animatingLines = [];
        if (callback) callback();
    }
}

function draw(isAnimating = false) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 盤面を描画
    for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
            // アニメーション中のラインは点滅
            if (isAnimating && animatingLines.includes(y)) {
                if (animationFrame % 2 === 0) {
                    ctx.fillStyle = 'white';
                    ctx.globalAlpha = 0.7;
                    drawBlock(x, y, 'white');
                    ctx.globalAlpha = 1.0;
                }
            } else if (board[y][x]) {
                drawBlock(x, y, board[y][x]);
            }
        }
    }

    // ゴースト（落下位置予測）を描画
    if (!isAnimating) drawGhost();

    // 現在のテトリミノを描画
    if (!isAnimating) {
        for (let y = 0; y < current.shape.length; y++) {
            for (let x = 0; x < current.shape[y].length; x++) {
                if (current.shape[y][x]) {
                    drawBlock(current.x + x, current.y + y, current.color);
                }
            }
        }
    }
    drawNext();
    drawHold();
}

// テトリミノを下に移動させる関数
function moveDown() {
    if (isAnimating) return;
    if (!collision(current.x, current.y + 1, current.shape)) {
        current.y++;
        draw();
    } else {
        // 盤面に固定
        for (let y = 0; y < current.shape.length; y++) {
            for (let x = 0; x < current.shape[y].length; x++) {
                if (current.shape[y][x]) {
                    board[current.y + y][current.x + x] = current.color;
                }
            }
        }
        isAnimating = true;
        clearLinesWithAnimation(() => {
            current = spawnAndSetNext();
            canHold = true; // ← ここでリセット
            isAnimating = false;
            if (collision(current.x, current.y, current.shape)) {
                clearInterval(dropInterval);
                isGameOver = true;
                draw();
                showGameOver();
                return;
            }
            draw();
        });
    }
}

function collision(nx, ny, shape) {
    for (let y = 0; y < shape.length; y++) {
        for (let x = 0; x < shape[y].length; x++) {
            if (
                shape[y][x] &&
                (ny + y >= ROWS || nx + x < 0 || nx + x >= COLS || board[ny + y][nx + x])
            ) {
                return true;
            }
        }
    }
    return false;
}

function rotate(shape) {
    // 行列の転置＋反転で回転
    return shape[0].map((_, i) => shape.map(row => row[i])).reverse();
}

function hardDrop() {
    while (!collision(current.x, current.y + 1, current.shape)) {
        current.y++;
    }
    moveDown();
}

let dropInterval;
let normalInterval = 500;   // 通常落下速度
let softDropInterval = 50;  // ソフトドロップ速度
let isSoftDropping = false;

function startDrop(interval) {
    if (dropInterval) clearInterval(dropInterval);
    dropInterval = setInterval(moveDown, interval);
}

let hold = null;
let canHold = true;

function drawHold() {
    const holdCanvas = document.getElementById('hold-board');
    if (!holdCanvas) return;
    const holdCtx = holdCanvas.getContext('2d');
    holdCtx.clearRect(0, 0, holdCanvas.width, holdCanvas.height);
    if (!hold) return;
    const shape = hold.shape;
    const color = hold.color;
    const block = BLOCK_SIZE;
    const offsetX = Math.floor((holdCanvas.width / block - shape[0].length) / 2);
    const offsetY = Math.floor((holdCanvas.height / block - shape.length) / 2);
    for (let y = 0; y < shape.length; y++) {
        for (let x = 0; x < shape[y].length; x++) {
            if (shape[y][x]) {
                holdCtx.fillStyle = color;
                holdCtx.fillRect((offsetX + x) * block, (offsetY + y) * block, block, block);
                holdCtx.strokeStyle = 'white';
                holdCtx.strokeRect((offsetX + x) * block, (offsetY + y) * block, block, block);
            }
        }
    }
}

// ストック処理
function holdTetromino() {
    if (!canHold) return;
    if (!hold) {
        hold = {
            shape: cloneShape(current.shape),
            color: current.color
        };
        current = spawnAndSetNext();
    } else {
        // 現在のブロックとholdを入れ替え
        const temp = {
            shape: cloneShape(current.shape),
            color: current.color
        };
        current = {
            x: getInitialX(hold.shape),
            y: 0,
            shape: cloneShape(hold.shape),
            color: hold.color
        };
        hold = temp;
    }
    canHold = false; // 1ターンに1回だけストック可能
    draw();
}

function clearLines() {
    let linesCleared = 0;
    for (let y = ROWS - 1; y >= 0; y--) {
        if (board[y].every(cell => cell)) {
            board.splice(y, 1); // その行を削除
            board.unshift(Array(COLS).fill(0)); // 一番上に空行を追加
            linesCleared++;
            y++; // 行を詰めたので同じyでもう一度判定
        }
    }
    return linesCleared;
}

function showGameOver() {
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(0, canvas.height / 2 - 40, canvas.width, 80);
    ctx.fillStyle = 'white';
    ctx.font = '36px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ゲームオーバー', canvas.width / 2, canvas.height / 2 + 12);
    ctx.font = '20px sans-serif';
    ctx.fillText('rキーでリスタート', canvas.width / 2, canvas.height / 2 + 40);
}

// リスタート処理
function restartGame() {
    isGameOver = false;
    board = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
    next = spawnTetromino();
    next2 = spawnTetromino();
    next3 = spawnTetromino();
    next4 = spawnTetromino();
    hold = null;
    canHold = true;
    current = spawnAndSetNext();
    draw();
    isSoftDropping = false;
    startDrop(normalInterval);
}

document.addEventListener('keydown', (e) => {
    if (isGameOver || isAnimating) {
        if (isGameOver && (e.key === 'r' || e.key === 'R')) {
            restartGame();
        }
        return;
    }
    if (e.key === 'w' || e.key === 'W') {
        holdTetromino();
    } else if (e.key === 'ArrowLeft') {
        if (!collision(current.x - 1, current.y, current.shape)) {
            current.x--;
            draw();
        }
    } else if (e.key === 'ArrowRight') {
        if (!collision(current.x + 1, current.y, current.shape)) {
            current.x++;
            draw();
        }
    } else if (e.key === 'ArrowDown') {
        if (!isSoftDropping) {
            isSoftDropping = true;
            startDrop(softDropInterval);
        }
    } else if (e.key === ' ') {
        e.preventDefault();
        const rotated = rotate(current.shape);
        const kicks = [0, -1, 1, -2, 2];
        let rotatedOK = false;
        for (let dx of kicks) {
            if (!collision(current.x + dx, current.y, rotated)) {
                current.x += dx;
                current.shape = rotated;
                rotatedOK = true;
                break;
            }
        }
        if (rotatedOK) draw();
    } else if (e.key === 'ArrowUp') {
        hardDrop();
    }
});

document.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowDown') {
        if (isSoftDropping) {
            isSoftDropping = false;
            startDrop(normalInterval);
        }
    }
});

document.getElementById('start-button').onclick = function () {
    // スタート画面を非表示、ゲーム画面を表示
    document.getElementById('start-screen').style.display = 'none';
    canvas.style.display = 'block';
    document.getElementById('next-container').style.display = 'block';
    document.getElementById('hold-container').style.display = 'block'; // ← 追加

    if (dropInterval) clearInterval(dropInterval);
    board = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
    next = spawnTetromino();
    next2 = spawnTetromino();
    next3 = spawnTetromino();
    next4 = spawnTetromino();
    current = spawnAndSetNext();
    draw();
    isSoftDropping = false;
    startDrop(normalInterval);
};

draw();