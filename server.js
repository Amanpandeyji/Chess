/**
 * MULTIPLAYER CHESS PLATFORM - MAIN SERVER
 * 
 * This is the entry point of our chess application.
 * It sets up:
 * - Express web server
 * - Socket.IO for real-time communication
 * - MongoDB connection
 * - Routes and middleware
 */

const express = require('express');
const http = require('http');
const socketIO = require('socket.io');
const path = require('path');
const mongoose = require('mongoose');

// Import our custom socket handlers
const gameHandler = require('./socket/gameHandler');
const chatHandler = require('./socket/chatHandler');

// Initialize Express app
const app = express();
const server = http.createServer(app);

// Initialize Socket.IO with CORS settings
const io = socketIO(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Configuration
const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/chess-platform';

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files from 'public' directory
app.use(express.static(path.join(__dirname, 'public')));

// Connect to MongoDB
mongoose.connect(MONGODB_URI)
.then(() => console.log('✅ MongoDB Connected Successfully'))
.catch(err => {
  console.log('⚠️  MongoDB Connection Error:', err.message);
  console.log('📝 Running in file-based mode (no persistent data)');
});

// Global game state storage (in-memory)
// In production, use Redis for scalability
global.activeGames = new Map(); // gameId -> gameData
global.waitingPlayers = []; // Array of players waiting for matchmaking
global.playerSockets = new Map(); // socketId -> playerData

/**
 * SOCKET.IO CONNECTION HANDLER
 * 
 * Every time a client connects, this function runs
 * We attach all our event listeners here
 */
io.on('connection', (socket) => {
  console.log(`🔌 New client connected: ${socket.id}`);
  
  // Initialize game-related events
  gameHandler(io, socket);
  
  // Initialize chat-related events
  chatHandler(io, socket);
  
  /**
   * DISCONNECT HANDLER
   * 
   * When a player disconnects, we need to:
   * - Remove them from waiting queue
   * - Notify their opponent
   * - Keep game state for potential reconnection
   */
  socket.on('disconnect', () => {
    console.log(`❌ Client disconnected: ${socket.id}`);
    
    // Remove from waiting players
    global.waitingPlayers = global.waitingPlayers.filter(
      player => player.socketId !== socket.id
    );
    
    // Find if player was in a game
    const playerData = global.playerSockets.get(socket.id);
    if (playerData && playerData.gameId) {
      const game = global.activeGames.get(playerData.gameId);
      
      if (game) {
        // Notify opponent about disconnection
        const opponentSocketId = playerData.color === 'white' 
          ? game.blackSocketId 
          : game.whiteSocketId;
        
        if (opponentSocketId) {
          io.to(opponentSocketId).emit('opponentDisconnected', {
            message: 'Your opponent has disconnected'
          });
        }
      }
    }
    
    // Clean up player socket data
    global.playerSockets.delete(socket.id);
  });
});

// Root route
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// API endpoint to get active games count
app.get('/api/stats', (req, res) => {
  res.json({
    activeGames: global.activeGames.size,
    waitingPlayers: global.waitingPlayers.length,
    totalPlayers: global.playerSockets.size
  });
});

// Start the server (skip when imported by Vercel serverless)
if (process.env.VERCEL !== '1') {
  server.listen(PORT, () => {
    console.log(`
  ♟️  CHESS PLATFORM SERVER RUNNING
  🌐 Port: ${PORT}
  📡 Socket.IO: Ready
  🗄️  Database: ${mongoose.connection.readyState === 1 ? 'Connected' : 'File-based mode'}
  
  🚀 Open http://localhost:${PORT} in your browser
    `);
  });
}

// Export for Vercel serverless and testing
module.exports = app;
module.exports.server = server;
module.exports.io = io;
