#!/bin/bash
# FlowMate - Automatic Startup Script
# Usage: ./start-flowmate.sh

set -e  # Exit on error

SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$SCRIPT_DIR"

echo "🚀 FlowMate Startup Script"
echo "=========================="
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check Node.js
echo "🔍 Checking Node.js..."
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js not found. Please install Node.js 18+${NC}"
    exit 1
fi
NODE_VERSION=$(node --version)
echo -e "${GREEN}✓ Node.js $NODE_VERSION${NC}"
echo ""

# Check if ports are available
echo "🔍 Checking ports..."
if lsof -Pi :4000 -sTCP:LISTEN -t >/dev/null 2>&1; then
    echo -e "${YELLOW}⚠️  Port 4000 is already in use${NC}"
    echo "   Killing existing process..."
    lsof -ti:4000 | xargs kill -9 2>/dev/null || true
    sleep 1
fi

if lsof -Pi :5175 -sTCP:LISTEN -t >/dev/null 2>&1; then
    echo -e "${YELLOW}⚠️  Port 5175 is already in use${NC}"
    echo "   Killing existing process..."
    lsof -ti:5175 | xargs kill -9 2>/dev/null || true
    sleep 1
fi
echo -e "${GREEN}✓ Ports 4000 and 5175 are available${NC}"
echo ""

# Check dependencies
echo "🔍 Checking dependencies..."
if [ ! -d "backend/node_modules" ]; then
    echo -e "${YELLOW}⚠️  Backend dependencies missing, installing...${NC}"
    cd backend && npm install && cd ..
fi
if [ ! -d "frontend/node_modules" ]; then
    echo -e "${YELLOW}⚠️  Frontend dependencies missing, installing...${NC}"
    cd frontend && npm install && cd ..
fi
echo -e "${GREEN}✓ All dependencies installed${NC}"
echo ""

# Check .env file
if [ ! -f "backend/.env" ]; then
    echo -e "${YELLOW}⚠️  backend/.env not found, creating minimal configuration...${NC}"
    cat > backend/.env << 'EOF'
PORT=4000
JWT_SECRET=flowmate-dev-secret-change-in-production
CORS_ORIGIN=http://localhost:5173,http://localhost:5175
NODE_ENV=development
# MongoDB (optional, will use JSON fallback if not configured)
# MONGODB_URI=mongodb://localhost:27017/flowmate
# OpenAI/Gemini (optional, fallback mode available)
# OPENAI_API_KEY=sk-your-key-here
# GEMINI_API_KEY=your-key-here
EOF
    echo -e "${GREEN}✓ Created backend/.env with defaults${NC}"
    echo -e "${YELLOW}   Note: AI features will use fallback mode without API keys${NC}"
else
    echo -e "${GREEN}✓ backend/.env exists${NC}"
fi
echo ""

# Create log directory
mkdir -p logs

# Start Backend
echo "🚀 Starting Backend Server..."
cd backend
node server.pro.js > ../logs/backend.log 2>&1 &
BACKEND_PID=$!
cd ..

# Wait for backend to be ready
echo "⏳ Waiting for backend to start..."
for i in {1..30}; do
    if curl -s http://localhost:4000/api/health > /dev/null 2>&1; then
        echo -e "${GREEN}✓ Backend running on http://localhost:4000${NC}"
        break
    fi
    if [ $i -eq 30 ]; then
        echo -e "${RED}❌ Backend failed to start. Check logs/backend.log${NC}"
        tail -20 logs/backend.log
        kill $BACKEND_PID 2>/dev/null || true
        exit 1
    fi
    sleep 1
done
echo ""

# Start Frontend
echo "🚀 Starting Frontend Dev Server..."
cd frontend
npm run dev > ../logs/frontend.log 2>&1 &
FRONTEND_PID=$!
cd ..

# Wait for frontend to be ready
echo "⏳ Waiting for frontend to start..."
for i in {1..30}; do
    if curl -s http://localhost:5175 > /dev/null 2>&1; then
        echo -e "${GREEN}✓ Frontend running on http://localhost:5175${NC}"
        break
    fi
    if [ $i -eq 30 ]; then
        echo -e "${RED}❌ Frontend failed to start. Check logs/frontend.log${NC}"
        tail -20 logs/frontend.log
        kill $BACKEND_PID $FRONTEND_PID 2>/dev/null || true
        exit 1
    fi
    sleep 1
done
echo ""

# Save PIDs for cleanup
echo $BACKEND_PID > logs/backend.pid
echo $FRONTEND_PID > logs/frontend.pid

echo "=========================="
echo -e "${GREEN}🎉 FlowMate is running!${NC}"
echo "=========================="
echo ""
echo "📱 Access the app:"
echo "   • Safari/Chrome: http://localhost:5175"
echo "   • Alternative:   http://127.0.0.1:5175"
echo ""
echo "📊 Logs:"
echo "   • Backend:  tail -f logs/backend.log"
echo "   • Frontend: tail -f logs/frontend.log"
echo ""
echo "🛑 To stop:"
echo "   • Run: ./stop-flowmate.sh"
echo "   • Or:  kill $BACKEND_PID $FRONTEND_PID"
echo ""
echo "Press Ctrl+C to stop monitoring (servers will keep running)"
echo "Monitoring logs..."
echo ""

# Monitor both logs
tail -f logs/backend.log logs/frontend.log
