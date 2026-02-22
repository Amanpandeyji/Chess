/**
 * GAME MODEL
 * 
 * Represents a chess game with all its state data.
 * Stores game history for replay and analysis.
 */

const mongoose = require('mongoose');

/**
 * Game Schema Definition
 * 
 * Stores complete game information including:
 * - Players and their colors
 * - Time control settings
 * - Move history
 * - Game result
 * - Timestamps
 */
const gameSchema = new mongoose.Schema({
  // Game identification
  gameId: {
    type: String,
    required: true,
    unique: true
  },
  
  // Player information
  whitePlayer: {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    username: String,
    rating: Number
  },
  
  blackPlayer: {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    username: String,
    rating: Number
  },
  
  // Time control
  timeControl: {
    type: String,
    enum: ['bullet', 'blitz', 'rapid'],
    required: true
  },
  
  initialTime: {
    type: Number, // In seconds
    required: true
  },
  
  // Time remaining for each player (in seconds)
  whiteTimeRemaining: Number,
  blackTimeRemaining: Number,
  
  // Game state
  moves: [{
    from: String,
    to: String,
    piece: String,
    color: String,
    san: String, // Standard Algebraic Notation
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],
  
  fen: {
    type: String,
    default: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' // Starting position
  },
  
  currentTurn: {
    type: String,
    enum: ['white', 'black'],
    default: 'white'
  },
  
  // Game result
  status: {
    type: String,
    enum: ['waiting', 'active', 'completed', 'abandoned'],
    default: 'waiting'
  },
  
  result: {
    type: String,
    enum: ['white-win', 'black-win', 'draw', 'timeout-white', 'timeout-black', 'abandoned', null],
    default: null
  },
  
  endReason: {
    type: String,
    enum: ['checkmate', 'timeout', 'resignation', 'stalemate', 'insufficient-material', 'threefold-repetition', 'fifty-move-rule', 'agreement', null],
    default: null
  },
  
  // Timestamps
  startedAt: {
    type: Date,
    default: Date.now
  },
  
  completedAt: {
    type: Date,
    default: null
  }
});

/**
 * INSTANCE METHOD: addMove
 * 
 * Adds a move to the game history
 * 
 * @param {Object} moveData - Move information {from, to, piece, color, san}
 */
gameSchema.methods.addMove = function(moveData) {
  this.moves.push({
    from: moveData.from,
    to: moveData.to,
    piece: moveData.piece,
    color: moveData.color,
    san: moveData.san,
    timestamp: new Date()
  });
  
  // Switch turns
  this.currentTurn = this.currentTurn === 'white' ? 'black' : 'white';
};

/**
 * INSTANCE METHOD: endGame
 * 
 * Marks the game as completed with a result
 * 
 * @param {String} result - Game result
 * @param {String} reason - Reason for game end
 */
gameSchema.methods.endGame = function(result, reason) {
  this.status = 'completed';
  this.result = result;
  this.endReason = reason;
  this.completedAt = new Date();
};

/**
 * INSTANCE METHOD: getGameSummary
 * 
 * Returns a summary of the game for display
 */
gameSchema.methods.getGameSummary = function() {
  return {
    gameId: this.gameId,
    white: this.whitePlayer.username,
    whiteRating: this.whitePlayer.rating,
    black: this.blackPlayer.username,
    blackRating: this.blackPlayer.rating,
    timeControl: this.timeControl,
    moves: this.moves.length,
    result: this.result,
    endReason: this.endReason,
    duration: this.completedAt ? 
      Math.round((this.completedAt - this.startedAt) / 1000) : null
  };
};

// Create and export the model
const Game = mongoose.model('Game', gameSchema);

module.exports = Game;
