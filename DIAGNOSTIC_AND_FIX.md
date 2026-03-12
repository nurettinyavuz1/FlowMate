# 🔧 FlowMate - Diagnostic Report & Fix Guide

**Generated:** 2026-02-28 15:48:10

---

## 📊 Current Status Analysis

### ✅ What's Working
1. **Backend Structure** - `server.pro.js` exists and contains full API logic
2. **Frontend Structure** - React app with proper routing (React Router 7)
3. **Configuration Files** - package.json, vite.config.js are properly configured
4. **API Integration** - `/config/api.js` has Safari-compatible relative URL logic

### ❌ What's Broken
1. **No Running Servers** - Neither backend (port 4000) nor frontend (port 5175) is running
2. **Missing Environment Variables** - Backend `.env` exists but content is restricted/unknown
3. **Potential Missing Dependencies** - Need to verify `node_modules` are installed

---

## 🎯 Root Cause Analysis

### Issue 1: Servers Not Running
```bash
# Current status:
No processes found on ports 4000 or 5175
```

**Impact:** Cannot access website via Safari or any browser

### Issue 2: Frontend-Backend Connection
Your setup uses:
- **Backend**: Express server on port **4000**
- **Frontend**: Vite dev server on port **5175** with proxy to backend
- **API Strategy**: Relative URLs (empty string) to use Vite proxy in dev mode

**Key Configuration:**
```javascript
// vite.config.js - Proxy setup (CORRECT)
server: {
  port: 5175,
  proxy: {
    '/auth': { target: 'http://127.0.0.1:4000', changeOrigin: true },
    '/api': { target: 'http://127.0.0.1:4000', changeOrigin: true },
    // ... all API routes
  }
}

// api.js - Returns empty string in dev mode (CORRECT)
export function getApiBase() {
  if (import.meta.env.DEV) return ''; // Uses proxy
}
```

---

## 🔧 Fix Steps (EXECUTE IN ORDER)

### Step 1: Verify Dependencies

```bash
# Backend dependencies
cd /Users/nurettin/Desktop/flowmate/backend
npm install

# Frontend dependencies
cd /Users/nurettin/Desktop/flowmate/frontend
npm install
```

### Step 2: Check/Fix Backend .env File

The backend needs these environment variables:

```bash
# Navigate to backend
cd /Users/nurettin/Desktop/flowmate/backend

# Check if .env exists and has required variables
cat .env
```

**Required .env content:**
```env
PORT=4000
MONGODB_URI=mongodb://localhost:27017/flowmate
JWT_SECRET=your-secret-key-change-this-in-production
OPENAI_API_KEY=sk-your-openai-api-key-here
GEMINI_API_KEY=your-gemini-api-key-here
CORS_ORIGIN=http://localhost:5173,http://localhost:5175
NODE_ENV=development
```

**Notes:**
- If MongoDB is not installed/running, backend will use JSON fallback
- OpenAI/Gemini API keys are optional (fallback mode exists)
- `CORS_ORIGIN` must include frontend port 5175

### Step 3: Start Backend Server

```bash
cd /Users/nurettin/Desktop/flowmate/backend
node server.pro.js
```

**Expected Output:**
```
✅ FlowMate Backend 4000 portunda çalışıyor
📊 Veritabanı durumu: JSON Fallback (or MongoDB)
🤖 Aktif AI Sağlayıcı: GEMINI (or OPENAI/NONE)
🌐 Frontend static serving aktif (Safari uyumlu)
📱 Safari/Tüm Tarayıcılar: http://localhost:4000/
```

**Keep this terminal open!**

### Step 4: Start Frontend Dev Server (New Terminal)

```bash
cd /Users/nurettin/Desktop/flowmate/frontend
npm run dev
```

**Expected Output:**
```
VITE v7.x.x  ready in XXX ms

➜  Local:   http://localhost:5175/
➜  Network: use --host to expose
➜  press h + enter to show help
```

**Keep this terminal open!**

### Step 5: Access Website

Open Safari (or any browser) and navigate to:

**Primary URL (recommended):**
```
http://127.0.0.1:5175
```

**Alternative URLs:**
```
http://localhost:5175
http://localhost:4000  (Direct backend - serves frontend build if exists)
```

---

## 🚨 Troubleshooting

### Problem: Backend won't start
```
Error: Cannot find module 'XXX'
```
**Solution:**
```bash
cd backend
rm -rf node_modules package-lock.json
npm install
```

### Problem: Frontend won't start
```
Error: Cannot find module 'XXX'
```
**Solution:**
```bash
cd frontend
rm -rf node_modules package-lock.json
npm install
```

### Problem: Port already in use
```
Error: listen EADDRINUSE: address already in use :::4000
```
**Solution:**
```bash
# Find and kill process on port 4000
lsof -ti:4000 | xargs kill -9

# Or use different port
export PORT=4001
node server.pro.js
```

### Problem: Safari shows blank page
1. **Check Console** (Cmd+Option+C in Safari)
2. **Common causes:**
   - Backend not running (check terminal)
   - Frontend not running (check terminal)
   - CORS error (check .env CORS_ORIGIN)
   - HMR WebSocket error (this is expected, HMR is disabled)

### Problem: API requests fail (404/500)
**Verify proxy is working:**
```bash
# In browser console:
fetch('/api/health').then(r => r.json()).then(console.log)
```

**Expected response:**
```json
{
  "status": "ok",
  "timestamp": "2026-02-28T...",
  "database": "json-fallback",
  "ml_model": {...}
}
```

---

## 📋 Quick Start Commands (Copy-Paste)

### Terminal 1 - Backend
```bash
cd /Users/nurettin/Desktop/flowmate/backend && \
npm install && \
node server.pro.js
```

### Terminal 2 - Frontend
```bash
cd /Users/nurettin/Desktop/flowmate/frontend && \
npm install && \
npm run dev
```

### Then Open in Safari:
```
http://127.0.0.1:5175
```

---

## 🔍 Verification Checklist

After starting both servers:

- [ ] Backend terminal shows: ✅ FlowMate Backend 4000 portunda çalışıyor
- [ ] Frontend terminal shows: ➜ Local: http://localhost:5175/
- [ ] Browser loads login page (no blank screen)
- [ ] Can register/login successfully
- [ ] Can create a plan (AI/fallback mode)
- [ ] No CORS errors in console
- [ ] Dashboard loads without errors

---

## 🎯 Architecture Summary

```
┌─────────────────────────────────────────────┐
│  Safari/Browser                             │
│  http://localhost:5175                      │
└────────────┬────────────────────────────────┘
             │
             ▼
┌─────────────────────────────────────────────┐
│  Vite Dev Server (Frontend)                 │
│  Port: 5175                                 │
│  - Serves React app                         │
│  - Proxies /api/* → backend:4000            │
│  - HMR disabled for Safari compatibility    │
└────────────┬────────────────────────────────┘
             │ Proxy
             ▼
┌─────────────────────────────────────────────┐
│  Express Server (Backend)                   │
│  Port: 4000                                 │
│  - REST API endpoints                       │
│  - JWT authentication                       │
│  - ML mood classification                   │
│  - OpenAI/Gemini integration (optional)     │
│  - MongoDB or JSON fallback                 │
│  - Also serves frontend/dist in production  │
└─────────────────────────────────────────────┘
```

---

## 💡 Why Safari Had Issues Before

**Old Problem:**
```javascript
// ❌ This caused IPv6 issues on Safari
VITE_API_URL=http://localhost:4000
```

**Current Solution:**
```javascript
// ✅ Empty string = relative URLs = Vite proxy
getApiBase() {
  if (import.meta.env.DEV) return ''; // Uses proxy
}
```

Safari treats `localhost` as `::1` (IPv6), while backend binds to `0.0.0.0` or `127.0.0.1` (IPv4). Using Vite proxy eliminates this mismatch.

---

## 📦 Production Deployment

When ready to deploy:

1. **Build Frontend:**
```bash
cd frontend
npm run build
# Output: dist/
```

2. **Backend serves both API and static files:**
```bash
cd backend
PORT=4000 node server.pro.js
# Access: http://your-domain:4000
```

The backend `server.pro.js` already has this configured:
```javascript
const FRONTEND_DIST = path.join(__dirname, '..', 'frontend', 'dist');
app.use(express.static(FRONTEND_DIST));
app.get('*', (req, res) => {
  res.sendFile(path.join(FRONTEND_DIST, 'index.html'));
});
```

---

## 🆘 Still Not Working?

If you've followed all steps and it's still not working:

1. **Restart everything:**
   ```bash
   # Kill all terminals
   # Clear browser cache
   # Start fresh
   ```

2. **Check system requirements:**
   - Node.js 18+ installed: `node --version`
   - npm working: `npm --version`

3. **Share error messages:**
   - Backend terminal output
   - Frontend terminal output
   - Browser console errors (Cmd+Option+C)

---

**Last Updated:** 2026-02-28 15:48:10
**Status:** Ready to start servers
**Next Action:** Execute Step 1-5 above
