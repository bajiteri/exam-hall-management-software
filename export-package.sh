#!/bin/bash
echo "=============================================="
echo "  Exam Management Software - Export Builder"
echo "  Sialkot Public School & College"
echo "=============================================="
echo ""

EXPORT_DIR="/home/runner/workspace/export-package"
rm -rf "$EXPORT_DIR"
mkdir -p "$EXPORT_DIR"

echo "[1/4] Building production bundle..."
npm run build 2>&1 | tail -5

echo ""
echo "[2/4] Copying application files..."

cp -r dist "$EXPORT_DIR/"
cp package.json "$EXPORT_DIR/"
cp package-lock.json "$EXPORT_DIR/" 2>/dev/null || true
cp drizzle.config.ts "$EXPORT_DIR/"
cp tsconfig.json "$EXPORT_DIR/"
cp -r shared "$EXPORT_DIR/"
cp -r server "$EXPORT_DIR/"
cp -r client "$EXPORT_DIR/" 2>/dev/null || true
cp -r migrations "$EXPORT_DIR/" 2>/dev/null || true
cp SETUP_GUIDE.md "$EXPORT_DIR/"
cp vite.config.ts "$EXPORT_DIR/" 2>/dev/null || true
cp theme.json "$EXPORT_DIR/" 2>/dev/null || true
cp tailwind.config.ts "$EXPORT_DIR/" 2>/dev/null || true
cp postcss.config.js "$EXPORT_DIR/" 2>/dev/null || true

rm -rf "$EXPORT_DIR/client/node_modules" 2>/dev/null
rm -rf "$EXPORT_DIR/server/node_modules" 2>/dev/null

cat > "$EXPORT_DIR/.env.example" << 'EOF'
# Exam Management Software - Environment Configuration
# Copy this file to .env and update the values below

# Database connection string
# Replace YOUR_PASSWORD with your PostgreSQL password
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/examms

# Session secret key (change this to any random text, at least 32 characters)
SESSION_SECRET=change-this-to-a-random-string-at-least-32-characters

# Set to production for deployment
NODE_ENV=production
EOF

cat > "$EXPORT_DIR/start.bat" << 'EOF'
@echo off
title Exam Management Software
echo =============================================
echo   Exam Management Software - ExamMS
echo   Sialkot Public School ^& College
echo =============================================
echo.
echo Make sure PostgreSQL is running and .env file is configured.
echo.
echo Starting server on http://localhost:5000
echo Press Ctrl+C to stop the server.
echo.
set NODE_ENV=production
node dist/index.js
pause
EOF

cat > "$EXPORT_DIR/start.sh" << 'EOF'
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
EOF
chmod +x "$EXPORT_DIR/start.sh"

cat > "$EXPORT_DIR/install.bat" << 'EOF'
@echo off
title ExamMS - Installation
echo =============================================
echo   Exam Management Software - Installation
echo =============================================
echo.
echo Installing dependencies (this may take a few minutes)...
echo.
npm install --production
echo.
echo =============================================
echo   Installation Complete!
echo =============================================
echo.
echo Next steps:
echo   1. Copy .env.example to .env
echo   2. Edit .env with your PostgreSQL password
echo   3. Run db-setup.bat to create database tables
echo   4. Run start.bat to start the application
echo.
pause
EOF

cat > "$EXPORT_DIR/install.sh" << 'EOF'
#!/bin/bash
echo "============================================="
echo "  Exam Management Software - Installation"
echo "============================================="
echo ""
echo "Installing dependencies (this may take a few minutes)..."
echo ""
npm install --production
echo ""
echo "============================================="
echo "  Installation Complete!"
echo "============================================="
echo ""
echo "Next steps:"
echo "  1. Copy .env.example to .env"
echo "  2. Edit .env with your PostgreSQL password"
echo "  3. Run ./db-setup.sh to create database tables"
echo "  4. Run ./start.sh to start the application"
EOF
chmod +x "$EXPORT_DIR/install.sh"

cat > "$EXPORT_DIR/db-setup.bat" << 'EOF'
@echo off
title ExamMS - Database Setup
echo =============================================
echo   Database Table Setup
echo =============================================
echo.
echo Creating database tables...
echo.
npx drizzle-kit push
echo.
echo Database setup complete!
echo You can now run start.bat to start the application.
echo.
pause
EOF

cat > "$EXPORT_DIR/db-setup.sh" << 'EOF'
#!/bin/bash
echo "============================================="
echo "  Database Table Setup"
echo "============================================="
echo ""
echo "Creating database tables..."
echo ""
npx drizzle-kit push
echo ""
echo "Database setup complete!"
echo "You can now run ./start.sh to start the application."
EOF
chmod +x "$EXPORT_DIR/db-setup.sh"

cat > "$EXPORT_DIR/README.txt" << 'EOF'
==============================================
  EXAM MANAGEMENT SOFTWARE (ExamMS)
  Sialkot Public School & College
==============================================

QUICK START (Windows):
  1. Install Node.js v20 from https://nodejs.org
  2. Install PostgreSQL v15 from https://www.enterprisedb.com/downloads/postgres-postgresql-downloads
  3. Create a database named "examms" in PostgreSQL
  4. Copy .env.example to .env and set your PostgreSQL password
  5. Double-click install.bat
  6. Double-click db-setup.bat
  7. Double-click start.bat
  8. Open browser: http://localhost:5000
  9. Login: admin / admin123

For detailed instructions, read SETUP_GUIDE.md

FILES IN THIS PACKAGE:
  - SETUP_GUIDE.md     Full installation guide (local + web server)
  - .env.example       Environment configuration template
  - install.bat/.sh    Install dependencies
  - db-setup.bat/.sh   Create database tables
  - start.bat/.sh      Start the application
  - dist/              Pre-built application
  - shared/            Shared schemas (needed for database setup)
  - server/            Server source code
  - client/            Frontend source code
  - package.json       Node.js dependencies
EOF

echo ""
echo "[3/4] Creating archive..."
cd /home/runner/workspace
rm -f exam-management-software.tar.gz
tar -czf exam-management-software.tar.gz -C export-package .

echo ""
echo "[4/4] Done!"
echo ""
echo "=============================================="
echo "  Export Package Created Successfully!"
echo "=============================================="
echo ""
echo "Archive: exam-management-software.tar.gz"
echo "Size:    $(du -h exam-management-software.tar.gz | cut -f1)"
echo ""
echo "Package contents:"
echo "----------------------------------------------"
ls -1 "$EXPORT_DIR/"
echo "----------------------------------------------"
