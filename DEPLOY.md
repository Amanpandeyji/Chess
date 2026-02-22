# 🚀 Deployment Guide

This document covers deploying the Multiplayer Chess Platform to **GitHub** and various hosting platforms.

---

## 📌 Important: WebSocket Requirement

This app uses **Socket.IO (WebSockets)** for real-time multiplayer gameplay. Not all hosting platforms support persistent WebSocket connections:

| Platform | WebSocket Support | Recommended |
|----------|------------------|-------------|
| **Render** | ✅ Full support | ⭐ Best free option |
| **Railway** | ✅ Full support | ⭐ Great DX |
| **Fly.io** | ✅ Full support | ⭐ Low latency |
| **Heroku** | ✅ Full support | Paid only |
| **Vercel** | ⚠️ Limited (serverless) | REST API / static only |
| **Netlify** | ❌ No WebSocket | Frontend only |

> **TL;DR:** For the full multiplayer experience, deploy to **Render** or **Railway**. Use Vercel for the REST API and static demo.

---

## 1️⃣ Push to GitHub

### First-time setup

```bash
# Initialize git repo
git init

# Add all files
git add .

# Commit
git commit -m "Initial commit: Multiplayer Chess Platform"

# Create repo on GitHub (via github.com/new), then:
git remote add origin https://github.com/YOUR_USERNAME/multiplayer-chess-platform.git
git branch -M main
git push -u origin main
```

### Environment Variables

**Never commit `.env` to GitHub.** The `.gitignore` already excludes it.  
Share `.env.example` so collaborators know what variables to set.

---

## 2️⃣ Deploy to Vercel

> ⚠️ **Note:** Vercel runs serverless functions. WebSocket connections (Socket.IO) will **not** persist between requests. The app will serve the UI and REST API, but real-time multiplayer will not work. Use Vercel for a static demo or as a frontend host.

### Steps

1. Install Vercel CLI:
   ```bash
   npm i -g vercel
   ```

2. Deploy:
   ```bash
   vercel
   ```

3. Set environment variables in Vercel dashboard:
   - `MONGODB_URI` → Your MongoDB Atlas connection string
   - `NODE_ENV` → `production`

4. Deploy to production:
   ```bash
   vercel --prod
   ```

### Vercel + Separate WebSocket Backend

For full functionality, deploy the Socket.IO backend to Render/Railway and update the frontend to connect to it:

```javascript
// In public/script.js, change:
socket = io();

// To:
socket = io('https://your-backend.onrender.com');
```

---

## 3️⃣ Deploy to Render (Recommended)

[Render](https://render.com) supports WebSockets and has a free tier.

### Steps

1. Push code to GitHub (see section 1).

2. Go to [render.com](https://render.com) → **New** → **Web Service**.

3. Connect your GitHub repository.

4. Configure:
   | Setting | Value |
   |---------|-------|
   | **Build Command** | `npm install` |
   | **Start Command** | `npm start` |
   | **Environment** | Node |

5. Add environment variables:
   - `MONGODB_URI` → Your MongoDB Atlas URI
   - `NODE_ENV` → `production`

6. Click **Deploy**. Your app will be live at `https://your-app.onrender.com`.

---

## 4️⃣ Deploy to Railway

[Railway](https://railway.app) auto-detects Node.js projects.

### Steps

1. Push code to GitHub.

2. Go to [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub**.

3. Select your repo. Railway auto-detects `package.json` and runs `npm start`.

4. Add environment variables in the Railway dashboard:
   - `MONGODB_URI`
   - `PORT` (Railway sets this automatically)

5. Railway provides a public URL — your app is live.

---

## 5️⃣ MongoDB Atlas (Cloud Database)

For any deployment, you'll need a cloud MongoDB instance:

1. Go to [mongodb.com/atlas](https://www.mongodb.com/atlas) → Create free cluster.

2. Create a database user with a password.

3. Whitelist all IPs: `0.0.0.0/0` (for cloud deployment).

4. Get your connection string:
   ```
   mongodb+srv://username:password@cluster.xxxxx.mongodb.net/chess-platform
   ```

5. Set this as `MONGODB_URI` in your hosting platform's environment variables.

> The app works **without MongoDB** too — it gracefully falls back to in-memory storage.

---

## 🔒 Security Checklist Before Deployment

- [ ] `.env` is in `.gitignore` (already done)
- [ ] No hardcoded secrets in source code
- [ ] MongoDB Atlas IP whitelist configured
- [ ] CORS origin restricted (update `server.js` from `"*"` to your domain)
- [ ] `NODE_ENV=production` set in hosting platform

### Restrict CORS for Production

In `server.js`, change:
```javascript
const io = socketIO(server, {
  cors: {
    origin: "*",  // ← Change this
  }
});
```
To:
```javascript
const io = socketIO(server, {
  cors: {
    origin: process.env.CORS_ORIGIN || "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});
```

---

## 📝 Quick Reference

```bash
# Local development
npm run dev

# Production start
npm start

# Deploy to Vercel
vercel --prod

# Check deployment logs (Render)
# → Dashboard → Your service → Logs tab
```
