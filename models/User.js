/**
 * USER MODEL
 * 
 * Represents a chess player with their stats and rating.
 * This uses MongoDB via Mongoose for data persistence.
 */

const mongoose = require('mongoose');

/**
 * User Schema Definition
 * 
 * Fields:
 * - username: Player's display name (unique)
 * - rating: Elo rating (default 1200 for new players)
 * - wins: Total number of games won
 * - losses: Total number of games lost
 * - draws: Total number of drawn games
 * - gamesPlayed: Total games count
 * - createdAt: Account creation timestamp
 */
const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 20
  },
  
  rating: {
    type: Number,
    default: 1200, // Standard starting Elo rating
    min: 0,
    max: 3500
  },
  
  wins: {
    type: Number,
    default: 0,
    min: 0
  },
  
  losses: {
    type: Number,
    default: 0,
    min: 0
  },
  
  draws: {
    type: Number,
    default: 0,
    min: 0
  },
  
  gamesPlayed: {
    type: Number,
    default: 0,
    min: 0
  },
  
  createdAt: {
    type: Date,
    default: Date.now
  }
});

/**
 * VIRTUAL PROPERTY: winRate
 * 
 * Calculates the player's win percentage
 * This is not stored in database, calculated on-the-fly
 */
userSchema.virtual('winRate').get(function() {
  if (this.gamesPlayed === 0) return 0;
  return ((this.wins / this.gamesPlayed) * 100).toFixed(1);
});

/**
 * INSTANCE METHOD: updateRating
 * 
 * Updates player rating based on game result using Elo formula
 * 
 * @param {Number} opponentRating - Opponent's current rating
 * @param {String} result - Game result: 'win', 'loss', or 'draw'
 * @param {Number} kFactor - K-factor for Elo calculation (default 32)
 */
userSchema.methods.updateRating = function(opponentRating, result, kFactor = 32) {
  // Expected score formula: E = 1 / (1 + 10^((opponentRating - myRating) / 400))
  const expectedScore = 1 / (1 + Math.pow(10, (opponentRating - this.rating) / 400));
  
  // Actual score: 1 for win, 0.5 for draw, 0 for loss
  let actualScore = 0;
  if (result === 'win') {
    actualScore = 1;
    this.wins += 1;
  } else if (result === 'loss') {
    actualScore = 0;
    this.losses += 1;
  } else if (result === 'draw') {
    actualScore = 0.5;
    this.draws += 1;
  }
  
  // New rating formula: newRating = oldRating + K * (actualScore - expectedScore)
  const ratingChange = Math.round(kFactor * (actualScore - expectedScore));
  this.rating += ratingChange;
  
  // Ensure rating doesn't go below 0
  if (this.rating < 0) this.rating = 0;
  
  this.gamesPlayed += 1;
  
  return ratingChange; // Return the change for display purposes
};

/**
 * INSTANCE METHOD: getStats
 * 
 * Returns a formatted object with all player statistics
 */
userSchema.methods.getStats = function() {
  return {
    username: this.username,
    rating: this.rating,
    wins: this.wins,
    losses: this.losses,
    draws: this.draws,
    gamesPlayed: this.gamesPlayed,
    winRate: this.winRate
  };
};

// Create and export the model
const User = mongoose.model('User', userSchema);

module.exports = User;
