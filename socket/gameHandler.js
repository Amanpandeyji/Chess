/**
 * GAME HANDLER - Socket.IO Events for Chess Game Logic
 * 
 * This module handles all chess game-related events:
 * - Matchmaking
 * - Player connections
 * - Move validation and broadcasting
 * - Timer management
 * - Game state synchronization
 * - Spectator mode
 */

const { Chess } = require('chess.js');
const User = require('../models/User');
const Game = require('../models/Game');
const aiHelper = require('./aiHelper');

/**
 * TIME CONTROL CONFIGURATIONS (in seconds)
 */
const TIME_CONTROLS = {
  bullet: 60,      // 1 minute
  blitz: 180,      // 3 minutes
  rapid: 600       // 10 minutes
};

/**
 * Main game handler function
 * Attaches all game-related event listeners to a socket
 * 
 * @param {Object} io - Socket.IO server instance
 * @param {Object} socket - Individual socket connection
 */
module.exports = (io, socket) => {
  
  /**
   * EVENT: joinMatchmaking
   * 
   * Player wants to find a game
   * Matches with waiting player or adds to queue
   */
  socket.on('joinMatchmaking', async (data) => {
    try {
      const { username, timeControl } = data;
      
      // Validate time control
      if (!TIME_CONTROLS[timeControl]) {
        socket.emit('error', { message: 'Invalid time control' });
        return;
      }
      
      // Get or create user
      let user = await User.findOne({ username });
      if (!user) {
        user = new User({ username });
        await user.save();
      }
      
      console.log(`🎮 ${username} (${user.rating}) looking for ${timeControl} game`);
      
      // Check if there's a waiting player with same time control
      const waitingPlayerIndex = global.waitingPlayers.findIndex(
        p => p.timeControl === timeControl
      );
      
      if (waitingPlayerIndex !== -1) {
        // Match found! Create game
        const opponent = global.waitingPlayers[waitingPlayerIndex];
        global.waitingPlayers.splice(waitingPlayerIndex, 1);
        
        await createGame(io, socket, opponent, user, timeControl);
        
      } else {
        // No match found, add to waiting queue
        global.waitingPlayers.push({
          socketId: socket.id,
          username,
          userId: user._id,
          rating: user.rating,
          timeControl
        });
        
        socket.emit('searchingForGame', {
          message: 'Searching for opponent...',
          timeControl
        });
      }
      
    } catch (error) {
      console.error('Matchmaking error:', error);
      socket.emit('error', { message: 'Matchmaking failed' });
    }
  });
  
  /**
   * EVENT: makeMove
   * 
   * Player makes a move
   * Validates and broadcasts to all in the room
   */
  socket.on('makeMove', async (data) => {
    try {
      const { gameId, from, to, promotion } = data;
      
      // Get game data
      const game = global.activeGames.get(gameId);
      if (!game) {
        socket.emit('error', { message: 'Game not found' });
        return;
      }
      
      // Verify it's this player's turn
      const playerData = global.playerSockets.get(socket.id);
      if (!playerData) {
        socket.emit('error', { message: 'Player not found' });
        return;
      }
      
      // Convert player color to chess.js format for comparison
      const playerColor = playerData.color === 'white' ? 'w' : 'b';
      if (playerColor !== game.chess.turn()) {
        socket.emit('error', { message: 'Not your turn' });
        return;
      }
      
      // Stop the timer for current player
      clearInterval(game.timerInterval);
      
      // Try to make the move
      const moveResult = game.chess.move({
        from,
        to,
        promotion: promotion || 'q' // Default to queen promotion
      });
      
      if (!moveResult) {
        socket.emit('error', { message: 'Invalid move' });
        // Restart timer for same player
        startTimer(io, game, gameId);
        return;
      }
      
      console.log(`♟️  Move in ${gameId}: ${moveResult.san}`);
      
      // Update move history
      game.moveHistory.push({
        from: moveResult.from,
        to: moveResult.to,
        piece: moveResult.piece,
        color: moveResult.color,
        san: moveResult.san
      });
      
      // Broadcast move to all players and spectators in room
      io.to(gameId).emit('moveMade', {
        move: moveResult,
        fen: game.chess.fen(),
        moveHistory: game.moveHistory
      });
      
      // Check game state
      let gameEnded = false;
      let result = null;
      let reason = null;
      
      if (game.chess.isCheckmate()) {
        gameEnded = true;
        result = game.chess.turn() === 'w' ? 'black-win' : 'white-win';
        reason = 'checkmate';
      } else if (game.chess.isStalemate()) {
        gameEnded = true;
        result = 'draw';
        reason = 'stalemate';
      } else if (game.chess.isThreefoldRepetition()) {
        gameEnded = true;
        result = 'draw';
        reason = 'threefold-repetition';
      } else if (game.chess.isInsufficientMaterial()) {
        gameEnded = true;
        result = 'draw';
        reason = 'insufficient-material';
      } else if (game.chess.isDraw()) {
        gameEnded = true;
        result = 'draw';
        reason = 'fifty-move-rule';
      }
      
      if (gameEnded) {
        await endGame(io, gameId, result, reason);
      } else {
        // Start timer for next player
        startTimer(io, game, gameId);
      }
      
    } catch (error) {
      console.error('Move error:', error);
      socket.emit('error', { message: 'Move failed' });
    }
  });
  
  /**
   * EVENT: requestAISuggestion
   * 
   * Player requests AI to suggest best move
   */
  socket.on('requestAISuggestion', async (data) => {
    try {
      const { gameId } = data;
      
      const game = global.activeGames.get(gameId);
      if (!game) {
        socket.emit('error', { message: 'Game not found' });
        return;
      }
      
      // Get player's color
      const playerData = global.playerSockets.get(socket.id);
      if (!playerData) {
        socket.emit('error', { message: 'Player not found' });
        return;
      }
      
      // Get AI suggestion
      const suggestion = aiHelper.getBestMove(game.chess, playerData.color);
      
      if (suggestion) {
        socket.emit('aiSuggestion', {
          from: suggestion.from,
          to: suggestion.to,
          san: suggestion.san
        });
      } else {
        socket.emit('error', { message: 'No suggestion available' });
      }
      
    } catch (error) {
      console.error('AI suggestion error:', error);
      socket.emit('error', { message: 'AI suggestion failed' });
    }
  });
  
  /**
   * EVENT: joinAsSpectator
   * 
   * User wants to watch an ongoing game
   */
  socket.on('joinAsSpectator', (data) => {
    try {
      const { gameId } = data;
      
      const game = global.activeGames.get(gameId);
      if (!game) {
        socket.emit('error', { message: 'Game not found' });
        return;
      }
      
      // Join the game room as spectator
      socket.join(gameId);
      game.spectators.add(socket.id);
      
      // Send current game state
      socket.emit('gameState', {
        fen: game.chess.fen(),
        moveHistory: game.moveHistory,
        whitePlayer: game.whitePlayer,
        blackPlayer: game.blackPlayer,
        whiteTime: game.whiteTime,
        blackTime: game.blackTime,
        currentTurn: game.chess.turn(),
        spectatorCount: game.spectators.size,
        isSpectator: true
      });
      
      // Notify room about new spectator
      io.to(gameId).emit('spectatorUpdate', {
        count: game.spectators.size
      });
      
      console.log(`👁️  Spectator joined game ${gameId}`);
      
    } catch (error) {
      console.error('Spectator join error:', error);
      socket.emit('error', { message: 'Failed to join as spectator' });
    }
  });
  
  /**
   * EVENT: resign
   * 
   * Player resigns the game
   */
  socket.on('resign', async (data) => {
    try {
      const { gameId } = data;
      
      const playerData = global.playerSockets.get(socket.id);
      if (!playerData) return;
      
      const result = playerData.color === 'white' ? 'black-win' : 'white-win';
      await endGame(io, gameId, result, 'resignation');
      
    } catch (error) {
      console.error('Resign error:', error);
    }
  });
};

/**
 * HELPER FUNCTION: createGame
 * 
 * Creates a new game between two matched players
 */
async function createGame(io, socket1, player2Data, user1, timeControl) {
  const gameId = `game-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  
  // Get player 2's user data
  const user2 = await User.findById(player2Data.userId);
  
  // Randomly assign colors
  const player1IsWhite = Math.random() < 0.5;
  
  const whitePlayer = player1IsWhite ? {
    socketId: socket1.id,
    userId: user1._id,
    username: user1.username,
    rating: user1.rating
  } : {
    socketId: player2Data.socketId,
    userId: user2._id,
    username: user2.username,
    rating: user2.rating
  };
  
  const blackPlayer = player1IsWhite ? {
    socketId: player2Data.socketId,
    userId: user2._id,
    username: user2.username,
    rating: user2.rating
  } : {
    socketId: socket1.id,
    userId: user1._id,
    username: user1.username,
    rating: user1.rating
  };
  
  // Initialize chess game
  const chess = new Chess();
  const initialTime = TIME_CONTROLS[timeControl];
  
  // Create game object
  const game = {
    gameId,
    chess,
    whitePlayer,
    blackPlayer,
    whiteSocketId: whitePlayer.socketId,
    blackSocketId: blackPlayer.socketId,
    whiteTime: initialTime,
    blackTime: initialTime,
    timeControl,
    moveHistory: [],
    spectators: new Set(),
    timerInterval: null,
    lastMoveTime: Date.now()
  };
  
  // Store game
  global.activeGames.set(gameId, game);
  
  // Add both players to room
  const socket2 = io.sockets.sockets.get(player2Data.socketId);
  socket1.join(gameId);
  socket2.join(gameId);
  
  // Store player data
  global.playerSockets.set(socket1.id, {
    gameId,
    color: player1IsWhite ? 'white' : 'black',
    username: user1.username,
    userId: user1._id
  });
  
  global.playerSockets.set(player2Data.socketId, {
    gameId,
    color: player1IsWhite ? 'black' : 'white',
    username: user2.username,
    userId: user2._id
  });
  
  // Notify both players
  const gameStartData = {
    gameId,
    whitePlayer: { username: whitePlayer.username, rating: whitePlayer.rating },
    blackPlayer: { username: blackPlayer.username, rating: blackPlayer.rating },
    timeControl,
    initialTime,
    fen: chess.fen()
  };
  
  socket1.emit('gameStart', {
    ...gameStartData,
    yourColor: player1IsWhite ? 'white' : 'black'
  });
  
  socket2.emit('gameStart', {
    ...gameStartData,
    yourColor: player1IsWhite ? 'black' : 'white'
  });
  
  console.log(`🎮 Game created: ${gameId}`);
  console.log(`   White: ${whitePlayer.username} (${whitePlayer.rating})`);
  console.log(`   Black: ${blackPlayer.username} (${blackPlayer.rating})`);
  
  // Start the timer
  startTimer(io, game, gameId);
  
  // Save to database
  try {
    const gameDoc = new Game({
      gameId,
      whitePlayer: {
        userId: whitePlayer.userId,
        username: whitePlayer.username,
        rating: whitePlayer.rating
      },
      blackPlayer: {
        userId: blackPlayer.userId,
        username: blackPlayer.username,
        rating: blackPlayer.rating
      },
      timeControl,
      initialTime,
      whiteTimeRemaining: initialTime,
      blackTimeRemaining: initialTime,
      status: 'active'
    });
    await gameDoc.save();
  } catch (error) {
    console.log('Database save skipped:', error.message);
  }
}

/**
 * HELPER FUNCTION: startTimer
 * 
 * Starts/resumes the chess clock for current player
 */
function startTimer(io, game, gameId) {
  game.lastMoveTime = Date.now();
  
  game.timerInterval = setInterval(() => {
    const currentPlayer = game.chess.turn(); // 'w' or 'b'
    const elapsed = (Date.now() - game.lastMoveTime) / 1000;
    
    if (currentPlayer === 'w') {
      game.whiteTime -= elapsed;
      if (game.whiteTime <= 0) {
        game.whiteTime = 0;
        clearInterval(game.timerInterval);
        endGame(io, gameId, 'black-win', 'timeout');
        return;
      }
    } else {
      game.blackTime -= elapsed;
      if (game.blackTime <= 0) {
        game.blackTime = 0;
        clearInterval(game.timerInterval);
        endGame(io, gameId, 'white-win', 'timeout');
        return;
      }
    }
    
    game.lastMoveTime = Date.now();
    
    // Broadcast time update
    io.to(gameId).emit('timeUpdate', {
      whiteTime: Math.max(0, Math.round(game.whiteTime)),
      blackTime: Math.max(0, Math.round(game.blackTime))
    });
  }, 100); // Update every 100ms for smooth display
}

/**
 * HELPER FUNCTION: endGame
 * 
 * Ends the game and updates player ratings
 */
async function endGame(io, gameId, result, reason) {
  const game = global.activeGames.get(gameId);
  if (!game) return;
  
  // Stop timer
  if (game.timerInterval) {
    clearInterval(game.timerInterval);
  }
  
  console.log(`🏁 Game ended: ${gameId} - ${result} by ${reason}`);
  
  // Update player ratings
  try {
    const whiteUser = await User.findById(game.whitePlayer.userId);
    const blackUser = await User.findById(game.blackPlayer.userId);
    
    if (whiteUser && blackUser) {
      let whiteResult, blackResult;
      
      if (result === 'white-win') {
        whiteResult = 'win';
        blackResult = 'loss';
      } else if (result === 'black-win') {
        whiteResult = 'loss';
        blackResult = 'win';
      } else {
        whiteResult = blackResult = 'draw';
      }
      
      const whiteRatingChange = whiteUser.updateRating(blackUser.rating, whiteResult);
      const blackRatingChange = blackUser.updateRating(whiteUser.rating, blackResult);
      
      await whiteUser.save();
      await blackUser.save();
      
      // Notify players of game end
      io.to(gameId).emit('gameEnd', {
        result,
        reason,
        whitePlayer: {
          username: whiteUser.username,
          oldRating: game.whitePlayer.rating,
          newRating: whiteUser.rating,
          ratingChange: whiteRatingChange
        },
        blackPlayer: {
          username: blackUser.username,
          oldRating: game.blackPlayer.rating,
          newRating: blackUser.rating,
          ratingChange: blackRatingChange
        }
      });
    }
    
    // Update game in database
    const gameDoc = await Game.findOne({ gameId });
    if (gameDoc) {
      gameDoc.endGame(result, reason);
      gameDoc.moves = game.moveHistory;
      gameDoc.fen = game.chess.fen();
      await gameDoc.save();
    }
    
  } catch (error) {
    console.log('Rating update skipped:', error.message);
    
    // Still notify players even if database fails
    io.to(gameId).emit('gameEnd', {
      result,
      reason
    });
  }
  
  // Clean up
  global.activeGames.delete(gameId);
}
