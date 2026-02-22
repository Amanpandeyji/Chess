/**
 * CHAT HANDLER - Socket.IO Events for Live Chat
 * 
 * This module handles all chat-related events:
 * - Sending messages in game rooms
 * - Profanity filtering
 * - Message validation
 * - Broadcasting to all players and spectators
 */

/**
 * PROFANITY FILTER
 * 
 * Basic word list for filtering inappropriate content
 * In production, use a more comprehensive library like 'bad-words'
 */
const PROFANITY_LIST = [
  'badword1', 'badword2', 'badword3' 
  // Add more words as needed - keeping minimal for example
];

/**
 * Main chat handler function
 * Attaches all chat-related event listeners to a socket
 * 
 * @param {Object} io - Socket.IO server instance
 * @param {Object} socket - Individual socket connection
 */
module.exports = (io, socket) => {
  
  /**
   * EVENT: sendMessage
   * 
   * User sends a chat message in their game room
   * 
   * Message format:
   * {
   *   gameId: string,
   *   message: string
   * }
   */
  socket.on('sendMessage', (data) => {
    try {
      const { gameId, message } = data;
      
      // Validate message
      if (!message || typeof message !== 'string') {
        socket.emit('error', { message: 'Invalid message format' });
        return;
      }
      
      // Trim and check if empty
      const trimmedMessage = message.trim();
      if (trimmedMessage.length === 0) {
        socket.emit('error', { message: 'Cannot send empty message' });
        return;
      }
      
      // Check message length (max 500 characters)
      if (trimmedMessage.length > 500) {
        socket.emit('error', { message: 'Message too long (max 500 characters)' });
        return;
      }
      
      // Get player or spectator data
      const playerData = global.playerSockets.get(socket.id);
      
      // Check if user is in the game
      const game = global.activeGames.get(gameId);
      if (!game) {
        socket.emit('error', { message: 'Game not found' });
        return;
      }
      
      // Determine username
      let username = 'Spectator';
      let isSpectator = true;
      
      if (playerData && playerData.gameId === gameId) {
        username = playerData.username;
        isSpectator = false;
      } else if (game.spectators.has(socket.id)) {
        username = `Spectator-${socket.id.substr(0, 4)}`;
      } else {
        socket.emit('error', { message: 'You are not in this game' });
        return;
      }
      
      // Apply profanity filter
      const filteredMessage = filterProfanity(trimmedMessage);
      
      // Create message object
      const chatMessage = {
        username,
        message: filteredMessage,
        timestamp: new Date().toISOString(),
        isSpectator
      };
      
      // Broadcast to all in room
      io.to(gameId).emit('newMessage', chatMessage);
      
      console.log(`💬 [${gameId}] ${username}: ${filteredMessage}`);
      
    } catch (error) {
      console.error('Chat error:', error);
      socket.emit('error', { message: 'Failed to send message' });
    }
  });
  
  /**
   * EVENT: typing
   * 
   * User is typing a message
   * Broadcasts typing indicator to room
   */
  socket.on('typing', (data) => {
    try {
      const { gameId, isTyping } = data;
      
      const playerData = global.playerSockets.get(socket.id);
      if (!playerData) return;
      
      // Broadcast typing status to room (except sender)
      socket.to(gameId).emit('userTyping', {
        username: playerData.username,
        isTyping
      });
      
    } catch (error) {
      console.error('Typing indicator error:', error);
    }
  });
};

/**
 * HELPER FUNCTION: filterProfanity
 * 
 * Filters inappropriate words from a message
 * Replaces profanity with asterisks
 * 
 * @param {String} message - Original message
 * @returns {String} - Filtered message
 */
function filterProfanity(message) {
  let filtered = message;
  
  // Check each word in profanity list
  PROFANITY_LIST.forEach(word => {
    // Case-insensitive replacement
    const regex = new RegExp(word, 'gi');
    const replacement = '*'.repeat(word.length);
    filtered = filtered.replace(regex, replacement);
  });
  
  return filtered;
}

/**
 * HELPER FUNCTION: sanitizeMessage
 * 
 * Removes HTML tags and special characters to prevent XSS
 * 
 * @param {String} message - Original message
 * @returns {String} - Sanitized message
 */
function sanitizeMessage(message) {
  return message
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
}
