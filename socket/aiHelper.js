/**
 * AI HELPER - Chess Move Suggestion Engine
 * 
 * This module provides AI-powered move suggestions using the Minimax algorithm.
 * It evaluates positions and suggests the best move for the player.
 * 
 * Algorithm: Minimax with Alpha-Beta Pruning
 * Depth: 3 (configurable)
 * 
 * Note: This is a lightweight AI suitable for beginners.
 * For stronger play, consider integrating Stockfish.js
 */

/**
 * PIECE VALUES
 * 
 * Standard chess piece values for position evaluation
 */
const PIECE_VALUES = {
  p: 100,   // Pawn
  n: 320,   // Knight
  b: 330,   // Bishop
  r: 500,   // Rook
  q: 900,   // Queen
  k: 20000  // King
};

/**
 * POSITION BONUS TABLES
 * 
 * These tables give bonuses for pieces in favorable positions
 * Encourages good piece placement (e.g., knights in center)
 */
const POSITION_BONUS = {
  p: [ // Pawns - encourage advancement
    [0,  0,  0,  0,  0,  0,  0,  0],
    [50, 50, 50, 50, 50, 50, 50, 50],
    [10, 10, 20, 30, 30, 20, 10, 10],
    [5,  5, 10, 25, 25, 10,  5,  5],
    [0,  0,  0, 20, 20,  0,  0,  0],
    [5, -5,-10,  0,  0,-10, -5,  5],
    [5, 10, 10,-20,-20, 10, 10,  5],
    [0,  0,  0,  0,  0,  0,  0,  0]
  ],
  n: [ // Knights - prefer center
    [-50,-40,-30,-30,-30,-30,-40,-50],
    [-40,-20,  0,  0,  0,  0,-20,-40],
    [-30,  0, 10, 15, 15, 10,  0,-30],
    [-30,  5, 15, 20, 20, 15,  5,-30],
    [-30,  0, 15, 20, 20, 15,  0,-30],
    [-30,  5, 10, 15, 15, 10,  5,-30],
    [-40,-20,  0,  5,  5,  0,-20,-40],
    [-50,-40,-30,-30,-30,-30,-40,-50]
  ],
  b: [ // Bishops
    [-20,-10,-10,-10,-10,-10,-10,-20],
    [-10,  0,  0,  0,  0,  0,  0,-10],
    [-10,  0,  5, 10, 10,  5,  0,-10],
    [-10,  5,  5, 10, 10,  5,  5,-10],
    [-10,  0, 10, 10, 10, 10,  0,-10],
    [-10, 10, 10, 10, 10, 10, 10,-10],
    [-10,  5,  0,  0,  0,  0,  5,-10],
    [-20,-10,-10,-10,-10,-10,-10,-20]
  ],
  r: [ // Rooks
    [0,  0,  0,  0,  0,  0,  0,  0],
    [5, 10, 10, 10, 10, 10, 10,  5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [0,  0,  0,  5,  5,  0,  0,  0]
  ],
  q: [ // Queen
    [-20,-10,-10, -5, -5,-10,-10,-20],
    [-10,  0,  0,  0,  0,  0,  0,-10],
    [-10,  0,  5,  5,  5,  5,  0,-10],
    [-5,  0,  5,  5,  5,  5,  0, -5],
    [0,  0,  5,  5,  5,  5,  0, -5],
    [-10,  5,  5,  5,  5,  5,  0,-10],
    [-10,  0,  5,  0,  0,  0,  0,-10],
    [-20,-10,-10, -5, -5,-10,-10,-20]
  ],
  k: [ // King - stay safe in middlegame
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-20,-30,-30,-40,-40,-30,-30,-20],
    [-10,-20,-20,-20,-20,-20,-20,-10],
    [20, 20,  0,  0,  0,  0, 20, 20],
    [20, 30, 10,  0,  0, 10, 30, 20]
  ]
};

/**
 * MAIN EXPORT: getBestMove
 * 
 * Analyzes the position and returns the best move
 * 
 * @param {Chess} chess - chess.js instance
 * @param {String} color - 'white' or 'black'
 * @returns {Object} - Best move {from, to, san} or null
 */
function getBestMove(chess, color) {
  const depth = 3; // Search depth
  const isMaximizing = color === 'white' || color === 'w';
  
  const moves = chess.moves({ verbose: true });
  if (moves.length === 0) return null;
  
  let bestMove = null;
  let bestValue = isMaximizing ? -Infinity : Infinity;
  
  // Try each legal move
  for (const move of moves) {
    chess.move(move);
    
    // Evaluate position after this move
    const value = minimax(chess, depth - 1, -Infinity, Infinity, !isMaximizing);
    
    chess.undo();
    
    // Update best move
    if (isMaximizing) {
      if (value > bestValue) {
        bestValue = value;
        bestMove = move;
      }
    } else {
      if (value < bestValue) {
        bestValue = value;
        bestMove = move;
      }
    }
  }
  
  return bestMove ? {
    from: bestMove.from,
    to: bestMove.to,
    san: bestMove.san
  } : null;
}

/**
 * MINIMAX ALGORITHM with Alpha-Beta Pruning
 * 
 * Recursively evaluates positions to find the best move
 * 
 * @param {Chess} chess - Current position
 * @param {Number} depth - How many moves ahead to look
 * @param {Number} alpha - Alpha value for pruning
 * @param {Number} beta - Beta value for pruning
 * @param {Boolean} isMaximizing - True if maximizing, false if minimizing
 * @returns {Number} - Position evaluation score
 */
function minimax(chess, depth, alpha, beta, isMaximizing) {
  // Base case: reached max depth or game over
  if (depth === 0) {
    return evaluatePosition(chess);
  }
  
  const moves = chess.moves({ verbose: true });
  
  // Game over positions
  if (moves.length === 0) {
    if (chess.isCheckmate()) {
      return isMaximizing ? -Infinity : Infinity;
    }
    return 0; // Stalemate or draw
  }
  
  if (isMaximizing) {
    let maxEval = -Infinity;
    
    for (const move of moves) {
      chess.move(move);
      const evaluation = minimax(chess, depth - 1, alpha, beta, false);
      chess.undo();
      
      maxEval = Math.max(maxEval, evaluation);
      alpha = Math.max(alpha, evaluation);
      
      // Alpha-beta pruning
      if (beta <= alpha) {
        break;
      }
    }
    
    return maxEval;
    
  } else {
    let minEval = Infinity;
    
    for (const move of moves) {
      chess.move(move);
      const evaluation = minimax(chess, depth - 1, alpha, beta, true);
      chess.undo();
      
      minEval = Math.min(minEval, evaluation);
      beta = Math.min(beta, evaluation);
      
      // Alpha-beta pruning
      if (beta <= alpha) {
        break;
      }
    }
    
    return minEval;
  }
}

/**
 * POSITION EVALUATION
 * 
 * Calculates a numerical score for the current position
 * Positive = good for white, Negative = good for black
 * 
 * @param {Chess} chess - Position to evaluate
 * @returns {Number} - Evaluation score
 */
function evaluatePosition(chess) {
  const board = chess.board();
  let score = 0;
  
  // Loop through all squares
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col];
      
      if (piece) {
        const pieceValue = PIECE_VALUES[piece.type];
        const positionBonus = POSITION_BONUS[piece.type] ? 
          POSITION_BONUS[piece.type][row][col] : 0;
        
        const totalValue = pieceValue + positionBonus;
        
        // Add for white, subtract for black
        if (piece.color === 'w') {
          score += totalValue;
        } else {
          score -= totalValue;
        }
      }
    }
  }
  
  return score;
}

/**
 * HELPER: Get random move (fallback)
 * 
 * Returns a random legal move
 * Used if AI calculation fails
 */
function getRandomMove(chess) {
  const moves = chess.moves({ verbose: true });
  if (moves.length === 0) return null;
  
  const randomIndex = Math.floor(Math.random() * moves.length);
  return moves[randomIndex];
}

module.exports = {
  getBestMove,
  evaluatePosition,
  getRandomMove
};
