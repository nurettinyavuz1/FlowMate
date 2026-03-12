#!/bin/bash
# FlowMate - Stop Script
# Usage: ./stop-flowmate.sh

set -e

SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$SCRIPT_DIR"

echo "🛑 Stopping FlowMate..."
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
NC='\033[0m' # No Color

# Stop using PIDs
if [ -f logs/backend.pid ]; then
    BACKEND_PID=$(cat logs/backend.pid)
    if kill -0 $BACKEND_PID 2>/dev/null; then
        kill $BACKEND_PID
        echo -e "${GREEN}✓ Backend stopped (PID: $BACKEND_PID)${NC}"
    fi
    rm logs/backend.pid
fi

if [ -f logs/frontend.pid ]; then
    FRONTEND_PID=$(cat logs/frontend.pid)
    if kill -0 $FRONTEND_PID 2>/dev/null; then
        kill $FRONTEND_PID
        echo -e "${GREEN}✓ Frontend stopped (PID: $FRONTEND_PID)${NC}"
    fi
    rm logs/frontend.pid
fi

# Fallback: kill by port
if lsof -Pi :4000 -sTCP:LISTEN -t >/dev/null 2>&1; then
    lsof -ti:4000 | xargs kill -9 2>/dev/null
    echo -e "${GREEN}✓ Killed process on port 4000${NC}"
fi

if lsof -Pi :5175 -sTCP:LISTEN -t >/dev/null 2>&1; then
    lsof -ti:5175 | xargs kill -9 2>/dev/null
    echo -e "${GREEN}✓ Killed process on port 5175${NC}"
fi

echo ""
echo "✅ FlowMate stopped successfully"
