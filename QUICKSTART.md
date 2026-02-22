# 🚀 Quick Start Guide

Get your chess platform running in 3 minutes!

## Step 1: Install Dependencies

Open terminal in the Chess folder and run:

```bash
npm install
```

Wait for all packages to download (express, socket.io, chess.js, mongoose).

## Step 2: Start the Server

```bash
npm start
```

You should see:
```
♟️  CHESS PLATFORM SERVER RUNNING
🌐 Port: 3000
📡 Socket.IO: Ready
🗄️  Database: File-based mode
```

**Note:** "File-based mode" means MongoDB is not connected (that's OK for testing!).

## Step 3: Open in Browser

1. Open your browser
2. Go to: `http://localhost:3000`
3. You should see the chess platform!

## Step 4: Test Multiplayer

To test multiplayer on one computer:

1. Open TWO browser tabs/windows
2. Both go to `http://localhost:3000`
3. In Tab 1:
   - Username: `Player1`
   - Select time control: Blitz
   - Click "Find Game"
4. In Tab 2:
   - Username: `Player2`  
   - Select time control: Blitz
   - Click "Find Game"

**Both players will be matched and the game starts!**

## Troubleshooting

### "Port 3000 already in use"
Close any apps using port 3000, or change the port in server.js

### "Cannot find module..."
Run `npm install` again

### Still not working?
Check the main README.md for detailed troubleshooting

---

## What to Try

✅ Make moves by clicking pieces  
✅ Use the chat to send messages  
✅ Click "AI Hint" for move suggestions  
✅ Check the timer counting down  
✅ Try checkmating your opponent  
✅ See rating changes after game ends  

---

## Next Steps

- Read the full README.md for all features
- Customize colors in public/style.css  
- Add MongoDB for persistent data
- Deploy to the web!

**Enjoy! ♟️**
