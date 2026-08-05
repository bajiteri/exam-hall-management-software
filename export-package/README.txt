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
