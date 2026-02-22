# ♟️ Multiplayer Chess Platform

A **full-featured real-time multiplayer chess platform** similar to Chess.com, built with Node.js, Express, Socket.IO, and chess.js. This project is beginner-friendly yet structured like a production application.

![Chess Platform](https://img.shields.io/badge/Chess-Multiplayer-blue)
![Node.js](https://img.shields.io/badge/Node.js-v18+-green)
![Socket.IO](https://img.shields.io/badge/Socket.IO-Real--time-orange)
![License](https://img.shields.io/badge/License-MIT-yellow)
![Deploy](https://img.shields.io/badge/Deploy-Ready-brightgreen)

---

## 🚀 Features

### ✨ Core Multiplayer System
- **Real-time multiplayer** using Socket.IO
- **Auto matchmaking** - Find opponents automatically
- **Player assignment** - Randomly assigns White/Black
- **Spectator mode** - Unlimited spectators can watch live games
- **Server-side validation** - All moves validated on server
- **Reconnection handling** - Graceful disconnect/reconnect

### ⏱️ Time Controls
Three chess time modes:
- **Bullet** ⚡ - 1 minute per player
- **Blitz** ⚡ - 3 minutes per player  
- **Rapid** 🕐 - 10 minutes per player

Features:
- Server-managed timers with real-time sync
- Visual warnings when time is low
- Automatic timeout detection → opponent wins

### 🏆 Elo Rating System
- **Default rating**: 1200 for new players
- **Dynamic updates**: Rating changes after each game
- **Standard Elo formula**: K-factor of 32
- **Persistent storage**: MongoDB or JSON fallback
- **Statistics tracking**: Wins, losses, draws, win rate

### 🧠 AI Move Helper
- **Minimax algorithm** with alpha-beta pruning (depth 3)
- **Best move suggestions** with visual highlighting
- **Optional toggle** - Enable/disable anytime
- **Non-intrusive** - AI suggests but doesn't auto-play

### 💬 Live Chat System
- **Room-based chat** - Chat with opponent and spectators
- **Real-time messaging** via Socket.IO
- **Typing indicators** - See when someone is typing
- **Profanity filter** - Basic word filtering
- **Auto-scroll** - Latest messages always visible

### 👀 Spectator Mode
- **Unlimited spectators** per game
- **Live board sync** - See moves in real-time
- **Timer visibility** - Watch both players' clocks
- **Chat participation** - Spectators can chat
- **No interference** - Cannot make moves

### 🎨 Beautiful UI
- **Responsive design** - Works on desktop, tablet, mobile
- **Modern dark theme** - Easy on the eyes
- **Smooth animations** - Polished user experience
- **Move highlighting** - Last move, possible moves, AI hints
- **Move history panel** - Full game notation
- **Timer display** - Color-coded time warnings

---

## 📂 Project Structure

```
Chess/
├── server.js                 # Main server file
├── package.json              # Dependencies
├── models/
│   ├── User.js              # User schema (Elo, stats)
│   └── Game.js              # Game schema (moves, result)
├── socket/
│   ├── gameHandler.js       # Game logic & matchmaking
│   ├── chatHandler.js       # Chat system
│   └── aiHelper.js          # AI move suggestion engine
└── public/
    ├── index.html           # Frontend HTML
    ├── style.css            # Responsive CSS
    └── script.js            # Client-side JavaScript
```

---

## 🔧 Installation & Setup

### Prerequisites
- **Node.js** v18 or higher
- **MongoDB** (optional - falls back to in-memory storage)

### Step 1: Clone or Download
```bash
cd Chess
```

### Step 2: Install Dependencies
```bash
npm install
```

This installs:
- `express` - Web server
- `socket.io` - Real-time communication
- `chess.js` - Chess rules & validation
- `mongoose` - MongoDB ORM (optional)

### Step 3: Configure MongoDB (Optional)
If you have MongoDB installed:
```bash
# Default connection: mongodb://localhost:27017/chess-platform
```

If MongoDB is not available, the app runs in **file-based mode** (no persistent data).

### Step 4: Start the Server
```bash
npm start
```

Or for development with auto-restart:
```bash
npm run dev
```

### Step 5: Open in Browser
```
http://localhost:3000
```

---

## 🎮 How to Play

### 1. **Login**
- Enter a username (3-20 characters)
- Select time control (Bullet, Blitz, or Rapid)
- Click "Find Game"

### 2. **Matchmaking**
- Wait for an opponent
- Server automatically matches players with same time control
- Colors assigned randomly

### 3. **Play Chess**
- Click a piece to select it
- Click destination square to move
- Legal moves are highlighted
- Timer runs during your turn

### 4. **Special Features**

#### AI Hint Button 💡
- Click "AI Hint" during your turn
- AI suggests best move with blue highlight
- You decide whether to follow it

#### Chat 💬
- Type messages in the chat panel
- Press Enter or click Send
- Chat with opponent and spectators

#### Resign 🏳️
- Click "Resign" to forfeit
- Opponent wins immediately

### 5. **Game End**
Game ends by:
- **Checkmate** ♔
- **Timeout** ⏱️
- **Resignation** 🏳️
- **Stalemate** 🤝
- **Insufficient material**
- **Threefold repetition**

Rating changes displayed in modal.

---

## 🧠 How It Works

### Backend Architecture

#### 1. **Server (server.js)**
- Express web server
- Socket.IO initialization
- MongoDB connection
- Static file serving
- Global state management

#### 2. **Game Handler (socket/gameHandler.js)**
**Events:**
- `joinMatchmaking` - Add player to queue
- `makeMove` - Validate & broadcast move
- `requestAISuggestion` - Get AI hint
- `joinAsSpectator` - Watch game
- `resign` - End game

**Key Functions:**
- `createGame()` - Match two players
- `startTimer()` - Manage chess clock
- `endGame()` - Update ratings, save to DB

#### 3. **Chat Handler (socket/chatHandler.js)**
**Events:**
- `sendMessage` - Send chat message
- `typing` - Broadcast typing status

**Features:**
- Message validation (length, empty check)
- Profanity filtering
- Spectator identification

#### 4. **AI Helper (socket/aiHelper.js)**
**Algorithm:** Minimax with alpha-beta pruning

**How it works:**
1. Generate all legal moves
2. Recursively evaluate positions (depth 3)
3. Score based on:
   - Material value (pawns=100, queen=900, etc.)
   - Position bonuses (center control, piece placement)
4. Return best move

**Configuration:**
- Default depth: 3 (adjustable)
- Can integrate Stockfish.js for stronger play

### Frontend Architecture

#### 1. **index.html**
- Semantic HTML structure
- Game board container
- Player info panels
- Chat interface
- Modals for game end

#### 2. **style.css**
- CSS Grid layout (3-column)
- Flexbox for components
- CSS Variables for theming
- Responsive breakpoints
- Smooth animations

#### 3. **script.js**
**Key Components:**
- `initializeSocket()` - Connect to server
- `renderBoard()` - Draw chess board
- `handleSquareClick()` - Move input
- `handleMoveMade()` - Update after opponent moves
- `handleTimeUpdate()` - Sync timers
- `sendChatMessage()` - Chat functionality

**State Management:**
```javascript
let chess;           // chess.js instance
let gameId;          // Current game ID
let myColor;         // 'white' or 'black'
let selectedSquare;  // Currently selected piece
let isMyTurn;        // Turn validation
```

---

## 🎨 Customization

### Change Time Controls
Edit `socket/gameHandler.js`:
```javascript
const TIME_CONTROLS = {
  bullet: 60,    // 1 minute
  blitz: 180,    // 3 minutes
  rapid: 600,    // 10 minutes
  custom: 1800   // Add new modes
};
```

### Adjust AI Strength
Edit `socket/aiHelper.js`:
```javascript
const depth = 3; // Increase for stronger AI (slower)
```

### Customize Colors
Edit `public/style.css`:
```css
:root {
  --light-square: #f0d9b5;
  --dark-square: #b58863;
  --primary-color: #2563eb;
  /* ... */
}
```

### Add Profanity Filter Words
Edit `socket/chatHandler.js`:
```javascript
const PROFANITY_LIST = [
  'badword1',
  'badword2',
  // Add more
];
```

---

## 📊 Database Schema

### User Model
```javascript
{
  username: String,      // Unique username
  rating: Number,        // Elo rating (default 1200)
  wins: Number,          // Total wins
  losses: Number,        // Total losses
  draws: Number,         // Total draws
  gamesPlayed: Number,   // Total games
  createdAt: Date        // Account creation
}
```

### Game Model
```javascript
{
  gameId: String,           // Unique game ID
  whitePlayer: {            // White player info
    userId: ObjectId,
    username: String,
    rating: Number
  },
  blackPlayer: { ... },     // Black player info
  timeControl: String,      // 'bullet', 'blitz', 'rapid'
  moves: [Move],            // Move history
  result: String,           // Game result
  endReason: String,        // How game ended
  startedAt: Date,
  completedAt: Date
}
```

---

## 🔒 Security Features

1. **Server-side validation** - All moves validated by chess.js on server
2. **Input sanitization** - Chat messages escaped to prevent XSS
3. **Rate limiting** - Can add express-rate-limit for API protection
4. **Turn validation** - Players can only move on their turn
5. **CORS configuration** - Socket.IO configured for security

---

## 🚀 Production Deployment

### Environment Variables
Create `.env` file:
```
PORT=3000
MONGODB_URI=mongodb://localhost:27017/chess-platform
NODE_ENV=production
```

### Using PM2 (Process Manager)
```bash
npm install -g pm2
pm2 start server.js --name chess-platform
pm2 save
pm2 startup
```

### Using Docker
Create `Dockerfile`:
```dockerfile
FROM node:14
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .
EXPOSE 3000
CMD ["node", "server.js"]
```

Build & run:
```bash
docker build -t chess-platform .
docker run -p 3000:3000 chess-platform
```

---

## 🐛 Troubleshooting

### MongoDB Connection Issues
**Problem:** "MongoDB Connection Error"
**Solution:** App runs in file-based mode (no persistent data). To fix:
```bash
# Install & start MongoDB
brew install mongodb-community  # macOS
sudo apt install mongodb        # Linux
# Or use MongoDB Atlas (cloud)
```

### Port Already in Use
**Problem:** "Port 3000 already in use"
**Solution:** Change port in server.js or kill process:
```bash
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# macOS/Linux
lsof -ti:3000 | xargs kill
```

### Socket.IO Not Connecting
**Problem:** Client shows "Offline"
**Solution:**
1. Check server is running
2. Check firewall settings
3. Verify Socket.IO client version matches server

---

## 📚 Learning Resources

### For Beginners
- [Node.js Basics](https://nodejs.org/en/docs/guides/)
- [Express Tutorial](https://expressjs.com/en/starter/hello-world.html)
- [Socket.IO Get Started](https://socket.io/get-started/chat)
- [Chess.js Documentation](https://github.com/jhlywa/chess.js)

### Advanced Topics
- [Minimax Algorithm](https://en.wikipedia.org/wiki/Minimax)
- [Elo Rating System](https://en.wikipedia.org/wiki/Elo_rating_system)
- [WebSocket vs Socket.IO](https://socket.io/docs/v4/)

---

## 🤝 Contributing

Contributions welcome! Here are some ideas:
- 🎯 Add draw offers
- 🕐 Implement increment time controls (e.g., 3+2)
- 🎨 Add chess board themes
- 🏆 Create leaderboard
- 📱 Improve mobile UI
- 🤖 Integrate Stockfish.js for stronger AI
- 👥 Add friend system
- 📊 Game analysis tools

---

## 📝 License

MIT License - Feel free to use this project for learning or commercial purposes.

---

## 🎓 Code Explanation

### How Matchmaking Works
```javascript
// Player joins queue
global.waitingPlayers.push(playerData);

// When second player joins:
const opponent = waitingPlayers.find(/* same time control */);

// Create game with both players
createGame(player1, player2);

// Remove from queue
waitingPlayers.splice(index, 1);
```

### How Timers Work
```javascript
// Timer runs on server (not client)
setInterval(() => {
  // Deduct time from current player
  if (chess.turn() === 'w') {
    whiteTime -= elapsed;
  } else {
    blackTime -= elapsed;
  }
  
  // Check timeout
  if (whiteTime <= 0) {
    endGame('black-win', 'timeout');
  }
  
  // Broadcast to clients
  io.to(gameId).emit('timeUpdate', { whiteTime, blackTime });
}, 100);
```

### How Elo Rating Updates
```javascript
// Expected score formula
const expectedScore = 1 / (1 + 10^((opponentRating - myRating) / 400));

// Rating change
const ratingChange = K * (actualScore - expectedScore);

// actualScore: 1 (win), 0.5 (draw), 0 (loss)
// K-factor: 32 (standard for online chess)
```

---

## ✨ Credits

Built with ❤️ using:
- [Node.js](https://nodejs.org/)
- [Express](https://expressjs.com/)
- [Socket.IO](https://socket.io/)
- [chess.js](https://github.com/jhlywa/chess.js)
- [Mongoose](https://mongoosejs.com/)

---

## 📞 Support

If you encounter issues:
1. Check the Troubleshooting section
2. Review server console logs
3. Check browser DevTools console
4. Ensure all dependencies are installed

---

## 🚀 Deployment

### Quick Deploy

| Platform | Command / Steps |
|----------|-----------------|
| **Local** | `npm run dev` |
| **Render** | Connect GitHub repo → auto-deploy |
| **Railway** | Connect GitHub repo → auto-deploy |
| **Vercel** | `vercel --prod` (REST API only, no WebSocket) |

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `3000` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017/chess-platform` |
| `NODE_ENV` | Environment | `development` |

> See [DEPLOY.md](DEPLOY.md) for full deployment instructions including MongoDB Atlas setup, CORS configuration, and platform-specific guides.

---

**Happy Chess Playing! ♟️**
