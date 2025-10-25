// DOM Elements
const videoElement = document.getElementById('webcam');
const canvasElement = document.getElementById('canvas');
const canvasCtx = canvasElement.getContext('2d');
const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');
const mirrorBtn = document.getElementById('mirrorBtn');
const resetBtn = document.getElementById('resetBtn');
const changeModeBtn = document.getElementById('changeModeBtn');
const gameBoard = document.getElementById('gameBoard');
const cells = document.querySelectorAll('.cell');
const currentPlayerSpan = document.getElementById('currentPlayer');
const gameStatus = document.getElementById('gameStatus');
const scoreX = document.getElementById('scoreX');
const scoreO = document.getElementById('scoreO');
const scoreDraw = document.getElementById('scoreDraw');
const mirrorIndicator = document.getElementById('mirrorIndicator');
const mirrorStatus = document.getElementById('mirrorStatus');
const modeSelection = document.getElementById('modeSelection');
const gameContent = document.getElementById('gameContent');
const singlePlayerBtn = document.getElementById('singlePlayerBtn');
const multiPlayerBtn = document.getElementById('multiPlayerBtn');
const gameModeIndicator = document.getElementById('gameModeIndicator');
const gameModeText = document.getElementById('gameModeText');

// Game State
let camera = null;
let hands = null;
let currentPlayer = 'X';
let board = ['', '', '', '', '', '', '', '', ''];
let gameActive = true;
let scores = { X: 0, O: 0, draw: 0 };

// Game Mode
let gameMode = 'multiplayer'; // 'singleplayer' or 'multiplayer'
let isComputerThinking = false;

// Cursor State
let cursorPosition = null;
let lastGesture = '';

// Mirror State
let isMirrored = false;

// Gesture Detection
const GESTURE_THRESHOLD = 0.05;

// Initialize MediaPipe Hands
function initializeHands() {
    hands = new Hands({
        locateFile: (file) => {
            return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
        }
    });

    hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 1,
        minDetectionConfidence: 0.7,
        minTrackingConfidence: 0.7
    });

    hands.onResults(onResults);
}

// Calculate distance between two points
function calculateDistance(point1, point2) {
    return Math.sqrt(
        Math.pow(point1.x - point2.x, 2) + 
        Math.pow(point1.y - point2.y, 2)
    );
}

// Detect gesture based on hand landmarks
function detectGesture(landmarks) {
    const indexTip = landmarks[8];
    const indexMCP = landmarks[5];
    const thumbTip = landmarks[4];
    const middleTip = landmarks[12];
    const ringTip = landmarks[16];
    const pinkyTip = landmarks[20];
    const wrist = landmarks[0];

    // Check if index finger is extended (pointing)
    const indexExtended = indexTip.y < indexMCP.y;
    
    // Check if other fingers are closed
    const middleClosed = middleTip.y > landmarks[10].y;
    const ringClosed = ringTip.y > landmarks[14].y;
    const pinkyClosed = pinkyTip.y > landmarks[18].y;

    // Pinch gesture (thumb and index together)
    const pinchDistance = calculateDistance(thumbTip, indexTip);
    const isPinching = pinchDistance < GESTURE_THRESHOLD;

    // Victory/Peace gesture (index and middle extended)
    const middleExtended = middleTip.y < landmarks[10].y;
    const isVictory = indexExtended && middleExtended && ringClosed && pinkyClosed;

    // Point gesture (only index extended)
    const isPointing = indexExtended && middleClosed && ringClosed && pinkyClosed;

    if (isPinching) {
        return 'PINCH';
    } else if (isVictory) {
        return 'VICTORY';
    } else if (isPointing) {
        return 'POINT';
    }
    
    return 'NONE';
}

// FIXED: Always return the current player's symbol regardless of what's drawn
function analyzeDrawnShape(points) {
    // Always return the current player's symbol
    // This ensures X player always gets X and O player always gets O
    return currentPlayer;
}

// Get cell index from cursor position
function getCellFromPosition(x, y) {
    // Apply mirror transform if enabled
    if (isMirrored) {
        x = 1 - x; // Flip horizontally
    }

    // Determine which third of the space (3x3 grid)
    const col = Math.floor(x * 3);
    const row = Math.floor(y * 3);
    const cellIndex = row * 3 + col;

    if (cellIndex >= 0 && cellIndex < 9) {
        return cellIndex;
    }
    return -1;
}

// Toggle mirror mode
function toggleMirror() {
    isMirrored = !isMirrored;
    updateMirrorUI();
    updateStatus(`Mirror mode ${isMirrored ? 'ON' : 'OFF'}`, 'success');
}

// Update mirror UI
function updateMirrorUI() {
    if (isMirrored) {
        mirrorIndicator.classList.add('active');
        mirrorStatus.textContent = 'Mirror: ON 🔄';
    } else {
        mirrorIndicator.classList.remove('active');
        mirrorStatus.textContent = 'Mirror: OFF';
    }
}

// Process MediaPipe results
function onResults(results) {
    canvasElement.width = videoElement.videoWidth;
    canvasElement.height = videoElement.videoHeight;

    canvasCtx.save();
    canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
    canvasCtx.drawImage(results.image, 0, 0, canvasElement.width, canvasElement.height);

    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        const landmarks = results.multiHandLandmarks[0];
        
        // Draw hand landmarks
        drawConnectors(canvasCtx, landmarks, HAND_CONNECTIONS, {
            color: '#00FF00',
            lineWidth: 3
        });
        drawLandmarks(canvasCtx, landmarks, {
            color: '#FF0000',
            lineWidth: 1,
            radius: 3
        });

        // Detect gesture
        const gesture = detectGesture(landmarks);
        const indexTip = landmarks[8];

        // Handle gestures
        if (gesture === 'POINT') {
            // Update cursor position
            cursorPosition = {
                x: indexTip.x,
                y: indexTip.y
            };
            
            // Don't allow cursor in single player when it's computer's turn
            if (gameMode === 'singleplayer' && currentPlayer === 'O') {
                updateStatus('Wait for computer to move!', 'error');
            } else {
                const cellIndex = getCellFromPosition(indexTip.x, indexTip.y);
                if (cellIndex !== -1 && board[cellIndex] === '') {
                    updateStatus(`Point at cell - Show ✌️ to place ${currentPlayer}`, 'drawing');
                } else if (cellIndex !== -1) {
                    updateStatus(`Cell taken - Point elsewhere`, 'error');
                } else {
                    updateStatus(`Point at a cell to place ${currentPlayer}`, '');
                }
            }
        } else if (gesture === 'VICTORY' && lastGesture !== 'VICTORY') {
            // Place mark at cursor position
            if (cursorPosition) {
                placeMark();
            }
        } else if (gesture === 'NONE') {
            cursorPosition = null;
        }

        lastGesture = gesture;

        // Draw cursor if active
        if (cursorPosition) {
            drawCursor(cursorPosition.x, cursorPosition.y);
        }

        // Draw 3x3 grid overlay
        drawGrid();
    } else {
        isDrawing = false;
        drawGrid();
    }

    canvasCtx.restore();
}

// Draw 3x3 grid overlay
function drawGrid() {
    canvasCtx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    canvasCtx.lineWidth = 2;
    
    // Vertical lines
    for (let i = 1; i < 3; i++) {
        const x = (canvasElement.width / 3) * i;
        canvasCtx.beginPath();
        canvasCtx.moveTo(x, 0);
        canvasCtx.lineTo(x, canvasElement.height);
        canvasCtx.stroke();
    }
    
    // Horizontal lines
    for (let i = 1; i < 3; i++) {
        const y = (canvasElement.height / 3) * i;
        canvasCtx.beginPath();
        canvasCtx.moveTo(0, y);
        canvasCtx.lineTo(canvasElement.width, y);
        canvasCtx.stroke();
    }
}

// Draw cursor (X or O) at position
function drawCursor(x, y) {
    const canvasX = x * canvasElement.width;
    const canvasY = y * canvasElement.height;
    const size = 60;
    
    canvasCtx.font = `bold ${size}px Arial`;
    canvasCtx.textAlign = 'center';
    canvasCtx.textBaseline = 'middle';
    
    // Draw shadow for visibility
    canvasCtx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    canvasCtx.fillText(currentPlayer, canvasX + 2, canvasY + 2);
    
    // Draw the symbol
    canvasCtx.fillStyle = currentPlayer === 'X' ? '#e74c3c' : '#3498db';
    canvasCtx.fillText(currentPlayer, canvasX, canvasY);
    
    // Draw circle around cursor for visibility
    canvasCtx.strokeStyle = currentPlayer === 'X' ? '#e74c3c' : '#3498db';
    canvasCtx.lineWidth = 3;
    canvasCtx.beginPath();
    canvasCtx.arc(canvasX, canvasY, size, 0, 2 * Math.PI);
    canvasCtx.stroke();
}

// Place mark at current cursor position
function placeMark() {
    if (!cursorPosition || !gameActive || isComputerThinking) {
        if (!gameActive) {
            updateStatus('Game is over! Reset to play again.', 'error');
        } else if (isComputerThinking) {
            updateStatus('Wait for computer to move!', 'error');
        }
        return;
    }
    
    // In single player mode, only allow human (X) to place marks
    if (gameMode === 'singleplayer' && currentPlayer === 'O') {
        updateStatus('Wait for computer to move!', 'error');
        return;
    }

    const cellIndex = getCellFromPosition(cursorPosition.x, cursorPosition.y);
    
    if (cellIndex === -1) {
        updateStatus('Point at a valid cell!', 'error');
        return;
    }

    if (board[cellIndex] !== '') {
        updateStatus('Cell already taken! Choose another.', 'error');
        return;
    }

    // Place the move
    makeMove(cellIndex, currentPlayer);
    cursorPosition = null;
}

// Clear current drawing (no longer needed but keeping for compatibility)
function clearDrawing() {
    cursorPosition = null;
}

// Make a move on the board
function makeMove(index, symbol) {
    if (board[index] === '' && gameActive) {
        board[index] = symbol;
        cells[index].textContent = symbol;
        cells[index].classList.add(symbol.toLowerCase());
        
        if (checkWinner()) {
            updateStatus(`Player ${symbol} wins! 🎉`, 'success');
            scores[symbol]++;
            updateScores();
            gameActive = false;
            highlightWinner();
        } else if (board.every(cell => cell !== '')) {
            updateStatus("It's a draw! 🤝", 'success');
            scores.draw++;
            updateScores();
            gameActive = false;
        } else {
            // Switch player
            currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
            currentPlayerSpan.textContent = currentPlayer;
            
            // If single player mode and now computer's turn
            if (gameMode === 'singleplayer' && currentPlayer === 'O') {
                updateStatus('Computer is thinking...', 'active');
                isComputerThinking = true;
                // Delay computer move for realism
                setTimeout(() => {
                    computerMove();
                    isComputerThinking = false;
                }, 800);
            } else {
                updateStatus(`Player ${currentPlayer}'s turn - Point to place ${currentPlayer}!`, '');
            }
        }
    }
}

// Check for winner
function checkWinner() {
    const winPatterns = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
        [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
        [0, 4, 8], [2, 4, 6]             // Diagonals
    ];

    for (let pattern of winPatterns) {
        const [a, b, c] = pattern;
        if (board[a] && board[a] === board[b] && board[a] === board[c]) {
            return pattern;
        }
    }
    return null;
}

// Computer AI Move (Minimax Algorithm)
function computerMove() {
    if (!gameActive) return;
    
    // Use minimax algorithm for smart moves
    const bestMove = findBestMove();
    
    if (bestMove !== -1) {
        makeMove(bestMove, 'O');
    }
}

// Minimax algorithm to find best move
function findBestMove() {
    let bestScore = -Infinity;
    let bestMove = -1;
    
    for (let i = 0; i < 9; i++) {
        if (board[i] === '') {
            board[i] = 'O';
            let score = minimax(board, 0, false);
            board[i] = '';
            
            if (score > bestScore) {
                bestScore = score;
                bestMove = i;
            }
        }
    }
    
    return bestMove;
}

// Minimax algorithm implementation
function minimax(currentBoard, depth, isMaximizing) {
    // Check for terminal states
    const winner = checkWinnerForBoard(currentBoard);
    
    // Terminal states
    if (winner !== null) {
        return winner === 'O' ? 10 - depth : depth - 10;
    }
    
    if (currentBoard.every(cell => cell !== '')) {
        return 0; // Draw
    }
    
    if (isMaximizing) {
        let bestScore = -Infinity;
        for (let i = 0; i < 9; i++) {
            if (currentBoard[i] === '') {
                currentBoard[i] = 'O';
                let score = minimax(currentBoard, depth + 1, false);
                currentBoard[i] = '';
                bestScore = Math.max(score, bestScore);
            }
        }
        return bestScore;
    } else {
        let bestScore = Infinity;
        for (let i = 0; i < 9; i++) {
            if (currentBoard[i] === '') {
                currentBoard[i] = 'X';
                let score = minimax(currentBoard, depth + 1, true);
                currentBoard[i] = '';
                bestScore = Math.min(score, bestScore);
            }
        }
        return bestScore;
    }
}

// Check winner for a specific board state (used by minimax)
function checkWinnerForBoard(currentBoard) {
    const winPatterns = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
        [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
        [0, 4, 8], [2, 4, 6]             // Diagonals
    ];

    for (let pattern of winPatterns) {
        const [a, b, c] = pattern;
        if (currentBoard[a] && currentBoard[a] === currentBoard[b] && currentBoard[a] === currentBoard[c]) {
            return currentBoard[a]; // Return 'X' or 'O'
        }
    }
    return null; // No winner
}

// Highlight winning cells
function highlightWinner() {
    const pattern = checkWinner();
    if (pattern) {
        pattern.forEach(index => {
            cells[index].classList.add('winner');
        });
    }
}

// Update status message
function updateStatus(message, type) {
    gameStatus.textContent = message;
    gameStatus.className = 'status ' + type;
}

// Update score display
function updateScores() {
    scoreX.textContent = scores.X;
    scoreO.textContent = scores.O;
    scoreDraw.textContent = scores.draw;
}

// Reset game
function resetGame() {
    board = ['', '', '', '', '', '', '', '', ''];
    gameActive = true;
    currentPlayer = 'X';
    isComputerThinking = false;
    currentPlayerSpan.textContent = currentPlayer;
    cells.forEach(cell => {
        cell.textContent = '';
        cell.className = 'cell';
    });
    cursorPosition = null;
    
    const modeText = gameMode === 'singleplayer' ? 'vs Computer' : '2 Players';
    updateStatus(`Game reset! ${modeText} - Point to place X.`, '');
}

// Select game mode
function selectMode(mode) {
    gameMode = mode;
    modeSelection.style.display = 'none';
    gameContent.style.display = 'grid';
    gameModeIndicator.style.display = 'block';
    
    if (mode === 'singleplayer') {
        gameModeText.textContent = '🤖 Single Player (vs Computer)';
        gameModeIndicator.classList.add('single-player');
        updateStatus('Single Player mode - You are X, Computer is O', 'success');
    } else {
        gameModeText.textContent = '👥 Multiplayer (2 Players)';
        gameModeIndicator.classList.remove('single-player');
        updateStatus('Multiplayer mode - Take turns!', 'success');
    }
    
    resetGame();
}

// Change game mode
function changeMode() {
    // Stop camera if running
    if (camera) {
        stopCamera();
    }
    
    // Reset game state
    resetGame();
    scores = { X: 0, O: 0, draw: 0 };
    updateScores();
    
    // Show mode selection
    gameContent.style.display = 'none';
    modeSelection.style.display = 'block';
    gameModeIndicator.style.display = 'none';
}

// Start camera
async function startCamera() {
    try {
        updateStatus('Initializing camera...', '');
        
        if (!hands) {
            initializeHands();
        }

        camera = new Camera(videoElement, {
            onFrame: async () => {
                await hands.send({ image: videoElement });
            },
            width: 1280,
            height: 720
        });

        await camera.start();

        startBtn.disabled = true;
        stopBtn.disabled = false;
        mirrorBtn.disabled = false;
        mirrorIndicator.style.display = 'block';
        updateMirrorUI();
        updateStatus('Camera started! Point to move cursor, ✌️ to place.', 'success');
    } catch (error) {
        console.error('Error starting camera:', error);
        updateStatus('Error: Could not access camera.', 'error');
    }
}

// Stop camera
function stopCamera() {
    if (camera) {
        camera.stop();
        camera = null;
    }

    canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
    startBtn.disabled = false;
    stopBtn.disabled = true;
    mirrorBtn.disabled = true;
    mirrorIndicator.style.display = 'none';
    updateStatus('Camera stopped', '');
}

// Event listeners
startBtn.addEventListener('click', startCamera);
stopBtn.addEventListener('click', stopCamera);
mirrorBtn.addEventListener('click', toggleMirror);
resetBtn.addEventListener('click', resetGame);
changeModeBtn.addEventListener('click', changeMode);
singlePlayerBtn.addEventListener('click', () => selectMode('singleplayer'));
multiPlayerBtn.addEventListener('click', () => selectMode('multiplayer'));

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    console.log('MediaPipe Tic-Tac-Toe loaded');
    updateStatus('Select a game mode to begin!', '');
});
