#!/bin/bash
echo "============================================="
echo "  Exam Management Software - ExamMS"
echo "  Sialkot Public School & College"
echo "============================================="
echo ""
echo "Make sure PostgreSQL is running and .env file is configured."
echo "Starting server on http://localhost:5000"
echo "Press Ctrl+C to stop the server."
echo ""
export NODE_ENV=production
node dist/index.js
