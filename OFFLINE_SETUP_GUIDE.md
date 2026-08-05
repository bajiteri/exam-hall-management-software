# ExamSeat - Offline Local Server Setup Guide

## Complete Step-by-Step Installation for Windows

This guide will walk you through setting up ExamSeat on your local Windows computer so it runs completely offline without needing internet after the initial setup.

---

## Table of Contents

1. [What You Need to Install](#1-what-you-need-to-install)
2. [Step 1: Install Node.js](#step-1-install-nodejs)
3. [Step 2: Install PostgreSQL Database](#step-2-install-postgresql-database)
4. [Step 3: Create the Database](#step-3-create-the-database)
5. [Step 4: Download the Project Files](#step-4-download-the-project-files)
6. [Step 5: Install Project Dependencies](#step-5-install-project-dependencies)
7. [Step 6: Configure the Database Connection](#step-6-configure-the-database-connection)
8. [Step 7: Set Up the Database Tables](#step-7-set-up-the-database-tables)
9. [Step 8: Build the Application](#step-8-build-the-application)
10. [Step 9: Run the Application](#step-9-run-the-application)
11. [Accessing from Other Computers on Your Network](#accessing-from-other-computers-on-your-network)
12. [Auto-Start on Boot (Optional)](#auto-start-on-boot-optional)
13. [Troubleshooting](#troubleshooting)

---

## 1. What You Need to Install

| Software | Version | Why You Need It | Download Size |
|----------|---------|-----------------|---------------|
| **Node.js** | v20.x (LTS) | Runs the application server | ~30 MB |
| **PostgreSQL** | v14 or v15 | Stores all your student, room, and seating data | ~250 MB |
| **Git** (optional) | Latest | To download project files (you can also use ZIP) | ~50 MB |

### Important Notes About Windows Versions

- **Windows 10**: All software above works perfectly. Use the latest versions.
- **Windows Server 2008**: This is an older system. You must use:
  - **Node.js v18.x** (v20 may not work on Server 2008)
  - **PostgreSQL v13** (v14+ may not support Server 2008)
  - Consider upgrading to Windows Server 2012 or newer if possible for better compatibility.

---

## Step 1: Install Node.js

### For Windows 10:

1. Go to: **https://nodejs.org/en/download**
2. Click the **"Windows Installer (.msi)"** button under **LTS** (Long Term Support) — choose **v20.x**
3. Run the downloaded `.msi` file
4. Click **Next** through the installer, accepting all defaults
5. **IMPORTANT**: On the "Tools for Native Modules" screen, check the box that says **"Automatically install the necessary tools"**
6. Click **Install** and wait for it to finish
7. Restart your computer

### For Windows Server 2008:

1. Go to: **https://nodejs.org/en/download/previous-releases**
2. Download **Node.js v18.x** (the `.msi` installer for Windows x64)
3. Follow the same installation steps as above

### Verify Installation:

Open **Command Prompt** (press `Win + R`, type `cmd`, press Enter) and type:

```
node --version
npm --version
```

You should see version numbers like `v20.x.x` and `10.x.x`. If you see errors, restart your computer and try again.

---

## Step 2: Install PostgreSQL Database

### For Windows 10:

1. Go to: **https://www.enterprisedb.com/downloads/postgres-postgresql-downloads**
2. Download **PostgreSQL 15** for **Windows x86-64**
3. Run the installer
4. During installation:
   - **Installation Directory**: Keep the default (`C:\Program Files\PostgreSQL\15`)
   - **Select Components**: Keep all checked (PostgreSQL Server, pgAdmin 4, Stack Builder, Command Line Tools)
   - **Data Directory**: Keep the default
   - **Password**: Set a password you will remember — for example: `exampass123`
     - **Write this password down! You will need it later.**
   - **Port**: Keep the default `5432`
   - **Locale**: Keep the default
5. Click **Next** and **Finish** to complete installation

### For Windows Server 2008:

1. Go to: **https://www.enterprisedb.com/downloads/postgres-postgresql-downloads**
2. Download **PostgreSQL 13** (the last version supporting Server 2008)
3. Follow the same installation steps as above

### Verify Installation:

Open Command Prompt and type:

```
psql --version
```

If it says `command not found`, you need to add PostgreSQL to your PATH:
1. Right-click **My Computer** → **Properties** → **Advanced System Settings**
2. Click **Environment Variables**
3. Under **System Variables**, find **Path**, click **Edit**
4. Add this to the end: `;C:\Program Files\PostgreSQL\15\bin` (or `\13\bin` for Server 2008)
5. Click OK on all windows
6. Open a new Command Prompt and try again

---

## Step 3: Create the Database

Open **Command Prompt** and run these commands one by one:

```
psql -U postgres
```

It will ask for the password you set during PostgreSQL installation. Type it and press Enter.

Now you are inside the PostgreSQL prompt (you'll see `postgres=#`). Type these commands:

```sql
CREATE DATABASE examseat;
CREATE USER examseat_user WITH PASSWORD 'your_secure_password_here';
GRANT ALL PRIVILEGES ON DATABASE examseat TO examseat_user;
ALTER DATABASE examseat OWNER TO examseat_user;
\q
```

Replace `your_secure_password_here` with a password of your choice. **Remember this password!**

---

## Step 4: Download the Project Files

### Option A: Download as ZIP from Replit

1. In your Replit project, click the three dots menu (⋯) at the top left
2. Click **"Download as ZIP"**
3. Save the ZIP file to your computer
4. Extract (unzip) it to a folder, for example: `C:\ExamSeat`

### Option B: Using Git (if installed)

```
cd C:\
git clone <your-repository-url> ExamSeat
```

After downloading, you should have a folder structure like:

```
C:\ExamSeat\
├── client\
├── server\
├── shared\
├── migrations\
├── package.json
├── drizzle.config.ts
├── tsconfig.json
└── vite.config.ts
```

---

## Step 5: Install Project Dependencies

Open **Command Prompt** and navigate to your project folder:

```
cd C:\ExamSeat
```

Now install all the required packages (this needs internet connection — only this one time):

```
npm install
```

This will take 2-5 minutes. Wait until it finishes and shows no errors.

**After this step, the application can run completely offline.**

---

## Step 6: Configure the Database Connection

You need to create a file that tells the application how to connect to your database.

### Create the `.env` file:

1. Open **Notepad**
2. Type the following (replace the password with what you set in Step 3):

```
DATABASE_URL=postgresql://examseat_user:your_secure_password_here@localhost:5432/examseat
SESSION_SECRET=any-random-text-here-make-it-long-like-this-abc123xyz
```

3. Click **File** → **Save As**
4. Navigate to `C:\ExamSeat`
5. In the **"File name"** field, type: `.env`
   - **IMPORTANT**: In the **"Save as type"** dropdown, select **"All Files (*.*)"** — NOT "Text Documents"
6. Click **Save**

### Verify the file was created correctly:

Open Command Prompt and type:

```
cd C:\ExamSeat
type .env
```

You should see your DATABASE_URL and SESSION_SECRET lines.

---

## Step 7: Set Up the Database Tables

This step creates all the necessary tables in your database.

In Command Prompt (still in `C:\ExamSeat`):

```
npx drizzle-kit push
```

It may ask you to confirm. Type `yes` and press Enter.

You should see messages about tables being created (students, rooms, allocations, etc.).

---

## Step 8: Build the Application

Build the application for production use:

```
npm run build
```

This compiles everything into optimized files. Wait until it says "Build complete" or finishes without errors.

---

## Step 9: Run the Application

Start the server:

```
npm run start
```

You should see a message like:

```
serving on port 5000
```

### Open the Application:

Open your web browser (Chrome, Edge, or Firefox) and go to:

```
http://localhost:5000
```

You should see the ExamSeat application running!

### To keep it running:

- **Do NOT close** the Command Prompt window — closing it stops the server
- See the "Auto-Start on Boot" section below for how to make it start automatically

---

## Accessing from Other Computers on Your Network

If you want other computers on your school network (like in the staff room) to access ExamSeat:

### 1. Find Your Server's IP Address

On the computer running ExamSeat, open Command Prompt and type:

```
ipconfig
```

Look for **IPv4 Address** — it will look something like `192.168.1.100`

### 2. Allow Through Windows Firewall

1. Open **Control Panel** → **Windows Firewall** → **Advanced Settings**
2. Click **Inbound Rules** → **New Rule**
3. Select **Port** → Click **Next**
4. Select **TCP** and type `5000` in "Specific local ports" → Click **Next**
5. Select **Allow the connection** → Click **Next**
6. Check all boxes (Domain, Private, Public) → Click **Next**
7. Name it `ExamSeat` → Click **Finish**

### 3. Access from Other Computers

On any other computer on the same network, open a browser and go to:

```
http://192.168.1.100:5000
```

(Replace `192.168.1.100` with your server's actual IP address)

---

## Auto-Start on Boot (Optional)

To make ExamSeat start automatically when the computer turns on:

### Method 1: Using Task Scheduler (Recommended)

1. Press `Win + R`, type `taskschd.msc`, press Enter
2. Click **Create Basic Task**
3. Name: `ExamSeat Server` → Click **Next**
4. Trigger: Select **"When the computer starts"** → Click **Next**
5. Action: Select **"Start a program"** → Click **Next**
6. Program/script: `C:\Program Files\nodejs\node.exe`
7. Add arguments: `dist/index.cjs`
8. Start in: `C:\ExamSeat`
9. Click **Finish**
10. Find the task in the list, right-click → **Properties**
11. Check **"Run whether user is logged on or not"**
12. Under **Settings**, uncheck **"Stop the task if it runs longer than"**
13. Click **OK**, enter your Windows password when prompted

### Method 2: Using a Batch File

1. Open Notepad and type:

```batch
@echo off
cd /d C:\ExamSeat
node dist/index.cjs
pause
```

2. Save as `start-examseat.bat` on your Desktop
3. Double-click this file anytime you want to start the server

To add it to Windows startup:
1. Press `Win + R`, type `shell:startup`, press Enter
2. Copy your `start-examseat.bat` file into this folder

---

## Troubleshooting

### "node is not recognized as an internal or external command"

- Node.js was not installed correctly or not added to PATH
- Reinstall Node.js and make sure to check "Add to PATH" during installation
- Restart your computer after installation

### "psql is not recognized"

- PostgreSQL bin folder is not in your PATH
- Add `C:\Program Files\PostgreSQL\15\bin` to your system PATH (see Step 2)

### "connection refused" or database errors

- Make sure PostgreSQL service is running:
  1. Press `Win + R`, type `services.msc`, press Enter
  2. Find **"postgresql-x64-15"** in the list
  3. Make sure it says **"Running"** in the Status column
  4. If not, right-click → **Start**

### "EADDRINUSE: port 5000 already in use"

- Another program is using port 5000
- Close any other application using that port, or
- Change the port by adding `PORT=3000` to your `.env` file and access the app at `http://localhost:3000`

### Application shows blank page or errors

- Make sure you ran `npm run build` (Step 8) before `npm run start`
- Check the Command Prompt window for error messages
- Make sure your `.env` file has the correct database URL

### Cannot connect from other computers

- Make sure the Windows Firewall rule was created (see network access section)
- Make sure both computers are on the same network
- Try temporarily disabling Windows Firewall to test if that's the issue

### Windows Server 2008 specific issues

- Use Node.js v18.x (not v20)
- Use PostgreSQL v13 (not v14 or v15)
- If you get TLS/SSL errors, add `?sslmode=disable` to the end of your DATABASE_URL
- Consider upgrading to a newer Windows version for better compatibility

---

## Quick Reference Commands

| What You Want to Do | Command |
|---------------------|---------|
| Start the application | `cd C:\ExamSeat && npm run start` |
| Rebuild after changes | `cd C:\ExamSeat && npm run build` |
| Push database changes | `cd C:\ExamSeat && npx drizzle-kit push` |
| Check Node.js version | `node --version` |
| Check PostgreSQL version | `psql --version` |
| Find your IP address | `ipconfig` |
| Check if port 5000 is in use | `netstat -ano | findstr :5000` |

---

## Summary of All Dependencies

| # | Software | Version | Download Link |
|---|----------|---------|---------------|
| 1 | Node.js | v20.x LTS (Win 10) or v18.x (Server 2008) | https://nodejs.org/en/download |
| 2 | PostgreSQL | v15 (Win 10) or v13 (Server 2008) | https://www.enterprisedb.com/downloads/postgres-postgresql-downloads |
| 3 | npm | Included with Node.js | Installed automatically |
| 4 | Web Browser | Chrome, Edge, or Firefox | Already on your computer |

**Total disk space needed**: ~500 MB (including all npm packages)

**Internet required**: Only during initial setup (Steps 1, 2, and 5). After that, everything runs completely offline.
