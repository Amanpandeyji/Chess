/**
 * MULTIPLAYER CHESS PLATFORM - CLIENT-SIDE JAVASCRIPT
 * 
 * This script handles all frontend logic including:
 * - Socket.IO connection and events
 * - Chess board rendering and interaction
 * - Move validation and display
 * - Timer updates
 * - Chat functionality
 * - UI state management
 */

// ==================== GLOBAL STATE ====================

let socket;
let chess; // chess.js instance
let gameId = null;
let myColor = null;
let username = null;
let selectedSquare = null;
let isMyTurn = false;
let isSpectator = false;
let aiHintEnabled = false;

// DOM Elements
const elements = {
  // Screens
  loginScreen: document.getElementById('loginScreen'),
  gameInfo: document.getElementById('gameInfo'),
  moveHistory: document.getElementById('moveHistory'),
  
  // Forms
  loginForm: document.getElementById('loginForm'),
  usernameInput: document.getElementById('usernameInput'),
  timeControlSelect: document.getElementById('timeControlSelect'),
  searchingMessage: document.getElementById('searchingMessage'),
  
  // Game Info
  whitePlayerName: document.getElementById('whitePlayerName'),
  whitePlayerRating: document.getElementById('whitePlayerRating'),
  blackPlayerName: document.getElementById('blackPlayerName'),
  blackPlayerRating: document.getElementById('blackPlayerRating'),
  whiteTimer: document.getElementById('whiteTimer'),
  blackTimer: document.getElementById('blackTimer'),
  currentTurn: document.getElementById('currentTurn'),
  yourColorText: document.getElementById('yourColorText'),
  spectatorCount: document.getElementById('spectatorCount'),
  spectatorNum: document.getElementById('spectatorNum'),
  
  // Board
  chessBoard: document.getElementById('chessBoard'),
  
  // Buttons
  resignBtn: document.getElementById('resignBtn'),
  aiHintBtn: document.getElementById('aiHintBtn'),
  newGameBtn: document.getElementById('newGameBtn'),
  
  // Chat
  chatMessages: document.getElementById('chatMessages'),
  chatInput: document.getElementById('chatInput'),
  chatSendBtn: document.getElementById('chatSendBtn'),
  typingIndicator: document.getElementById('typingIndicator'),
  
  // Modal
  gameEndModal: document.getElementById('gameEndModal'),
  gameResultTitle: document.getElementById('gameResultTitle'),
  gameResultDetails: document.getElementById('gameResultDetails'),
  ratingChanges: document.getElementById('ratingChanges'),
  
  // Status
  connectionStatus: document.getElementById('connectionStatus'),
  moveList: document.getElementById('moveList')
};

// Unicode chess pieces
const PIECE_UNICODE = {
  'wp': '♙', 'wn': '♘', 'wb': '♗', 'wr': '♖', 'wq': '♕', 'wk': '♔',
  'bp': '♟', 'bn': '♞', 'bb': '♝', 'br': '♜', 'bq': '♛', 'bk': '♚'
};

// ==================== INITIALIZATION ====================

/**
 * Initialize the application when page loads
 */
document.addEventListener('DOMContentLoaded', () => {
  initializeSocket();
  attachEventListeners();
  renderBoard();
});

/**
 * Initialize Socket.IO connection
 */
function initializeSocket() {
  socket = io();
  
  // Connection events
  socket.on('connect', () => {
    console.log('✅ Connected to server');
    elements.connectionStatus.textContent = '● Online';
    elements.connectionStatus.className = 'status-online';
    showNotification('Connected to server', 'success');
  });
  
  socket.on('disconnect', () => {
    console.log('❌ Disconnected from server');
    elements.connectionStatus.textContent = '● Offline';
    elements.connectionStatus.className = 'status-offline';
    showNotification('Disconnected from server', 'error');
  });
  
  // Game events
  socket.on('searchingForGame', (data) => {
    elements.searchingMessage.style.display = 'block';
    elements.loginForm.style.display = 'none';
  });
  
  socket.on('gameStart', handleGameStart);
  socket.on('moveMade', handleMoveMade);
  socket.on('timeUpdate', handleTimeUpdate);
  socket.on('gameEnd', handleGameEnd);
  socket.on('aiSuggestion', handleAISuggestion);
  socket.on('spectatorUpdate', handleSpectatorUpdate);
  socket.on('opponentDisconnected', handleOpponentDisconnect);
  
  // Chat events
  socket.on('newMessage', handleNewMessage);
  socket.on('userTyping', handleUserTyping);
  
  // Error handling
  socket.on('error', (data) => {
    showNotification(data.message, 'error');
  });
}

/**
 * Attach event listeners to UI elements
 */
function attachEventListeners() {
  // Login form
  elements.loginForm.addEventListener('submit', handleLogin);
  
  // Game actions
  elements.resignBtn.addEventListener('click', handleResign);
  elements.aiHintBtn.addEventListener('click', handleAIHint);
  elements.newGameBtn.addEventListener('click', handleNewGame);
  
  // Chat
  elements.chatInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      sendChatMessage();
    }
  });
  elements.chatSendBtn.addEventListener('click', sendChatMessage);
  
  // Typing indicator
  let typingTimeout;
  elements.chatInput.addEventListener('input', () => {
    if (gameId) {
      socket.emit('typing', { gameId, isTyping: true });
      
      clearTimeout(typingTimeout);
      typingTimeout = setTimeout(() => {
        socket.emit('typing', { gameId, isTyping: false });
      }, 1000);
    }
  });
}

// ==================== GAME LOGIC ====================

/**
 * Handle login form submission
 */
function handleLogin(e) {
  e.preventDefault();
  
  username = elements.usernameInput.value.trim();
  const timeControl = elements.timeControlSelect.value;
  
  if (username.length < 3 || username.length > 20) {
    showNotification('Username must be 3-20 characters', 'error');
    return;
  }
  
  // Join matchmaking
  socket.emit('joinMatchmaking', { username, timeControl });
}

/**
 * Handle game start event
 */
function handleGameStart(data) {
  console.log('🎮 Game started!', data);
  
  gameId = data.gameId;
  myColor = data.yourColor;
  isSpectator = false;
  
  // Initialize chess.js
  chess = new Chess();
  
  // Initialize turn state - white always moves first
  isMyTurn = myColor === 'white';
  
  // Update UI
  elements.loginScreen.style.display = 'none';
  elements.searchingMessage.style.display = 'none';
  elements.gameInfo.style.display = 'block';
  elements.moveHistory.style.display = 'block';
  
  // Set player info
  elements.whitePlayerName.textContent = data.whitePlayer.username;
  elements.whitePlayerRating.textContent = `Rating: ${data.whitePlayer.rating}`;
  elements.blackPlayerName.textContent = data.blackPlayer.username;
  elements.blackPlayerRating.textContent = `Rating: ${data.blackPlayer.rating}`;
  
  elements.yourColorText.textContent = myColor.charAt(0).toUpperCase() + myColor.slice(1);
  elements.yourColorText.style.color = myColor === 'white' ? '#e5e7eb' : '#1f2937';
  
  // Enable chat
  elements.chatInput.disabled = false;
  elements.chatSendBtn.disabled = false;
  
  // Render board
  renderBoard();
  updateTurnIndicator();
  
  showNotification(`Game started! You are ${myColor}`, 'success');
}

/**
 * Handle move made event
 */
function handleMoveMade(data) {
  console.log('♟️ Move:', data.move.san);
  
  // Update chess.js instance
  chess.load(data.fen);
  
  // Re-render board
  renderBoard();
  
  // Update move history
  updateMoveHistory(data.move);
  
  // Update turn indicator
  updateTurnIndicator();
  
  // Clear selection
  selectedSquare = null;
}

/**
 * Handle timer update event
 */
function handleTimeUpdate(data) {
  elements.whiteTimer.textContent = formatTime(data.whiteTime);
  elements.blackTimer.textContent = formatTime(data.blackTime);
  
  // Add warning/danger classes
  updateTimerClasses(elements.whiteTimer, data.whiteTime);
  updateTimerClasses(elements.blackTimer, data.blackTime);
}

/**
 * Update timer styling based on remaining time
 */
function updateTimerClasses(timerElement, seconds) {
  timerElement.classList.remove('warning', 'danger');
  
  if (seconds <= 10) {
    timerElement.classList.add('danger');
  } else if (seconds <= 30) {
    timerElement.classList.add('warning');
  }
}

/**
 * Handle game end event
 */
function handleGameEnd(data) {
  console.log('🏁 Game ended:', data);
  
  // Determine result message
  let resultMessage = '';
  let resultEmoji = '';
  
  if (data.result === 'white-win') {
    resultMessage = 'White Wins!';
    resultEmoji = '👑';
  } else if (data.result === 'black-win') {
    resultMessage = 'Black Wins!';
    resultEmoji = '👑';
  } else {
    resultMessage = 'Draw';
    resultEmoji = '🤝';
  }
  
  // Reason
  const reasonMap = {
    'checkmate': 'by checkmate',
    'timeout': 'by timeout',
    'resignation': 'by resignation',
    'stalemate': 'by stalemate',
    'insufficient-material': 'by insufficient material',
    'threefold-repetition': 'by threefold repetition',
    'fifty-move-rule': 'by fifty-move rule',
    'agreement': 'by agreement'
  };
  
  const reasonText = reasonMap[data.reason] || '';
  
  // Update modal
  elements.gameResultTitle.innerHTML = `${resultEmoji} ${resultMessage}`;
  elements.gameResultDetails.textContent = reasonText.charAt(0).toUpperCase() + reasonText.slice(1);
  
  // Show rating changes if available
  if (data.whitePlayer && data.blackPlayer) {
    elements.ratingChanges.innerHTML = `
      <div class="rating-change">
        <div class="rating-change-label">${data.whitePlayer.username}</div>
        <div class="rating-change-value ${data.whitePlayer.ratingChange >= 0 ? 'positive' : 'negative'}">
          ${data.whitePlayer.oldRating} → ${data.whitePlayer.newRating}
          (${data.whitePlayer.ratingChange >= 0 ? '+' : ''}${data.whitePlayer.ratingChange})
        </div>
      </div>
      <div class="rating-change">
        <div class="rating-change-label">${data.blackPlayer.username}</div>
        <div class="rating-change-value ${data.blackPlayer.ratingChange >= 0 ? 'positive' : 'negative'}">
          ${data.blackPlayer.oldRating} → ${data.blackPlayer.newRating}
          (${data.blackPlayer.ratingChange >= 0 ? '+' : ''}${data.blackPlayer.ratingChange})
        </div>
      </div>
    `;
  } else {
    elements.ratingChanges.innerHTML = '';
  }
  
  // Show modal
  elements.gameEndModal.style.display = 'flex';
  
  // Disable board interaction
  isMyTurn = false;
}

/**
 * Handle AI suggestion
 */
function handleAISuggestion(data) {
  console.log('💡 AI Suggestion:', data.san);
  
  // Highlight the suggested move
  const fromSquare = document.querySelector(`[data-square="${data.from}"]`);
  const toSquare = document.querySelector(`[data-square="${data.to}"]`);
  
  if (fromSquare && toSquare) {
    fromSquare.classList.add('ai-hint');
    toSquare.classList.add('ai-hint');
    
    // Remove highlight after 3 seconds
    setTimeout(() => {
      fromSquare.classList.remove('ai-hint');
      toSquare.classList.remove('ai-hint');
    }, 3000);
  }
  
  showNotification(`AI suggests: ${data.san}`, 'info');
}

/**
 * Handle spectator count update
 */
function handleSpectatorUpdate(data) {
  if (data.count > 0) {
    elements.spectatorCount.style.display = 'block';
    elements.spectatorNum.textContent = data.count;
  } else {
    elements.spectatorCount.style.display = 'none';
  }
}

/**
 * Handle opponent disconnect
 */
function handleOpponentDisconnect(data) {
  showNotification(data.message, 'warning');
}

// ==================== BOARD RENDERING ====================

/**
 * Render the chess board
 */
function renderBoard() {
  elements.chessBoard.innerHTML = '';
  
  const board = chess ? chess.board() : Array(8).fill(null).map(() => Array(8).fill(null));
  const isFlipped = myColor === 'black';
  
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const displayRow = isFlipped ? row : 7 - row;
      const displayCol = isFlipped ? 7 - col : col;
      
      const square = document.createElement('div');
      const squareName = String.fromCharCode(97 + displayCol) + (displayRow + 1);
      
      square.classList.add('square');
      square.classList.add((row + col) % 2 === 0 ? 'light' : 'dark');
      square.dataset.square = squareName;
      
      // chess.js board(): board[0]=rank8, board[7]=rank1
      // displayRow is 0-indexed rank (0=rank1, 7=rank8), so convert:
      const piece = board[7 - displayRow][displayCol];
      if (piece) {
        const pieceElement = document.createElement('div');
        pieceElement.classList.add('piece');
        pieceElement.textContent = PIECE_UNICODE[piece.color + piece.type];
        pieceElement.dataset.piece = piece.color + piece.type;
        square.appendChild(pieceElement);
      }
      
      // Add click handler
      square.addEventListener('click', () => handleSquareClick(squareName));
      
      // Disable if not player's turn or spectator
      if (!isMyTurn || isSpectator) {
        square.classList.add('disabled');
      }
      
      elements.chessBoard.appendChild(square);
    }
  }
}

/**
 * Handle square click
 */
function handleSquareClick(squareName) {
  if (!chess || isSpectator) return;
  
  // Check if it's my turn
  const currentTurn = chess.turn() === 'w' ? 'white' : 'black';
  isMyTurn = currentTurn === myColor;
  
  if (!isMyTurn) {
    showNotification("It's not your turn!", 'warning');
    return;
  }
  
  const square = document.querySelector(`[data-square="${squareName}"]`);
  const piece = chess.get(squareName);
  
  if (selectedSquare === null) {
    // First click - select piece
    if (piece && piece.color === chess.turn()) {
      selectedSquare = squareName;
      square.classList.add('selected');
      highlightPossibleMoves(squareName);
    }
  } else {
    // Second click - try to move
    const move = {
      from: selectedSquare,
      to: squareName,
      promotion: 'q' // Always promote to queen for simplicity
    };
    
    // Clear highlights
    clearHighlights();
    
    // Try the move locally first
    const result = chess.move(move);
    
    if (result) {
      // Disable further moves until server confirms
      isMyTurn = false;
      renderBoard();
      
      // Move is valid, send to server
      socket.emit('makeMove', {
        gameId,
        from: move.from,
        to: move.to,
        promotion: move.promotion
      });
    } else {
      // Invalid move - check if clicking another piece
      if (piece && piece.color === chess.turn()) {
        selectedSquare = squareName;
        square.classList.add('selected');
        highlightPossibleMoves(squareName);
      } else {
        selectedSquare = null;
      }
    }
  }
}

/**
 * Highlight possible moves for a piece
 */
function highlightPossibleMoves(squareName) {
  const moves = chess.moves({ square: squareName, verbose: true });
  
  moves.forEach(move => {
    const targetSquare = document.querySelector(`[data-square="${move.to}"]`);
    if (targetSquare) {
      targetSquare.classList.add('possible-move');
    }
  });
}

/**
 * Clear all highlights
 */
function clearHighlights() {
  document.querySelectorAll('.square').forEach(square => {
    square.classList.remove('selected', 'possible-move', 'last-move');
  });
  selectedSquare = null;
}

/**
 * Update turn indicator
 */
function updateTurnIndicator() {
  if (!chess) return;
  
  const turn = chess.turn() === 'w' ? 'white' : 'black';
  elements.currentTurn.textContent = turn.charAt(0).toUpperCase() + turn.slice(1);
  elements.currentTurn.style.color = turn === 'white' ? '#e5e7eb' : '#1f2937';
  
  isMyTurn = turn === myColor;
}

/**
 * Update move history display
 */
function updateMoveHistory(move) {
  const moveNumber = Math.floor(chess.history().length / 2) + 1;
  const isWhiteMove = move.color === 'w';
  
  if (isWhiteMove) {
    const moveItem = document.createElement('div');
    moveItem.classList.add('move-item');
    moveItem.innerHTML = `
      <span class="move-number">${moveNumber}.</span>
      <span class="move-white">${move.san}</span>
      <span class="move-black"></span>
    `;
    elements.moveList.appendChild(moveItem);
  } else {
    const lastMoveItem = elements.moveList.lastElementChild;
    if (lastMoveItem) {
      const blackMoveSpan = lastMoveItem.querySelector('.move-black');
      if (blackMoveSpan) {
        blackMoveSpan.textContent = move.san;
      }
    }
  }
  
  // Auto-scroll to bottom
  elements.moveList.scrollTop = elements.moveList.scrollHeight;
}

// ==================== CHAT FUNCTIONS ====================

/**
 * Send chat message
 */
function sendChatMessage() {
  const message = elements.chatInput.value.trim();
  
  if (!message || !gameId) return;
  
  socket.emit('sendMessage', { gameId, message });
  elements.chatInput.value = '';
}

/**
 * Handle new chat message
 */
function handleNewMessage(data) {
  const messageDiv = document.createElement('div');
  messageDiv.classList.add('chat-message');
  messageDiv.classList.add(data.isSpectator ? 'spectator' : 'user');
  
  const time = new Date(data.timestamp).toLocaleTimeString('en-US', { 
    hour: '2-digit', 
    minute: '2-digit' 
  });
  
  messageDiv.innerHTML = `
    <span class="msg-username ${data.isSpectator ? 'spectator' : ''}">${data.username}</span>
    <span class="msg-time">${time}</span>
    <span class="msg-text">${escapeHtml(data.message)}</span>
  `;
  
  elements.chatMessages.appendChild(messageDiv);
  elements.chatMessages.scrollTop = elements.chatMessages.scrollHeight;
}

/**
 * Handle user typing indicator
 */
function handleUserTyping(data) {
  if (data.isTyping) {
    elements.typingIndicator.querySelector('span').textContent = data.username;
    elements.typingIndicator.style.display = 'block';
  } else {
    elements.typingIndicator.style.display = 'none';
  }
}

// ==================== ACTION HANDLERS ====================

/**
 * Handle resign button
 */
function handleResign() {
  if (confirm('Are you sure you want to resign?')) {
    socket.emit('resign', { gameId });
  }
}

/**
 * Handle AI hint button
 */
function handleAIHint() {
  if (!gameId || !isMyTurn) {
    showNotification('You can only request hints on your turn', 'warning');
    return;
  }
  
  socket.emit('requestAISuggestion', { gameId });
}

/**
 * Handle new game button
 */
function handleNewGame() {
  elements.gameEndModal.style.display = 'none';
  elements.gameInfo.style.display = 'none';
  elements.moveHistory.style.display = 'none';
  elements.loginScreen.style.display = 'block';
  elements.loginForm.style.display = 'block';
  elements.searchingMessage.style.display = 'none';
  
  // Reset state
  gameId = null;
  myColor = null;
  selectedSquare = null;
  isMyTurn = false;
  chess = null;
  
  // Disable chat
  elements.chatInput.disabled = true;
  elements.chatSendBtn.disabled = true;
  elements.chatMessages.innerHTML = '<div class="chat-message system"><span class="msg-text">Welcome! Chat will be available during game.</span></div>';
  
  // Clear move history
  elements.moveList.innerHTML = '';
  
  // Re-render empty board
  renderBoard();
}

// ==================== UTILITY FUNCTIONS ====================

/**
 * Format seconds to MM:SS
 */
function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Show notification
 */
function showNotification(message, type = 'info') {
  const notification = document.createElement('div');
  notification.classList.add('notification', type);
  notification.textContent = message;
  
  const container = document.getElementById('notificationContainer');
  container.appendChild(notification);
  
  // Auto-remove after 4 seconds
  setTimeout(() => {
    notification.style.opacity = '0';
    setTimeout(() => notification.remove(), 300);
  }, 4000);
}

/**
 * Escape HTML to prevent XSS
 */
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
// ==================== 3D VISUAL ENHANCEMENTS ====================

/**
 * Create floating particles for 3D background effect
 */
function createParticles() {
  const particlesContainer = document.getElementById('particles');
  if (!particlesContainer) return;
  
  const particleCount = 50;
  
  for (let i = 0; i < particleCount; i++) {
    const particle = document.createElement('div');
    particle.className = 'particle';
    
    // Random starting position
    particle.style.left = Math.random() * 100 + '%';
    particle.style.animationDelay = Math.random() * 15 + 's';
    particle.style.animationDuration = (15 + Math.random() * 10) + 's';
    
    particlesContainer.appendChild(particle);
  }
}

/**
 * Add 3D tilt effect to panels on mouse move
 */
function add3DTiltEffect() {
  // Only apply tilt to side panels, NOT the chess board wrapper
  const panels = document.querySelectorAll('.left-panel, .right-panel');
  
  panels.forEach(panel => {
    panel.addEventListener('mousemove', (e) => {
      const rect = panel.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      
      const rotateX = (y - centerY) / 20;
      const rotateY = (centerX - x) / 20;
      
      panel.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(10px)`;
    });
    
    panel.addEventListener('mouseleave', () => {
      panel.style.transform = '';
    });
  });
}

/**
 * Initialize 3D enhancements
 */
function init3DEnhancements() {
  createParticles();
  add3DTiltEffect();
  
  // Add smooth transition to body
  document.body.style.transition = 'all 0.3s ease';
}

// Initialize 3D enhancements when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init3DEnhancements);
} else {
  init3DEnhancements();
}