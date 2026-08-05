# Exam Management Software - Setup & Installation Guide
# Sialkot Public School & College

---

## Table of Contents

1. [System Requirements](#system-requirements)
2. [OPTION A: Local Server Installation (Offline/LAN)](#option-a-local-server-installation-offlinelan)
3. [OPTION B: Web Server Installation (Online)](#option-b-web-server-installation-online)
4. [First Login & Initial Setup](#first-login--initial-setup)
5. [LAN Access (Multiple Computers)](#lan-access-multiple-computers)
6. [Running as a Windows Service (Auto-Start)](#running-as-a-windows-service-auto-start)
7. [Backup & Restore](#backup--restore)
8. [Application Features](#application-features)
9. [Troubleshooting](#troubleshooting)

---

## System Requirements

### For Local/Offline Server

| Component        | Windows 10/11              | Windows Server 2008 R2     |
|-----------------|---------------------------|---------------------------|
| Node.js         | v20 LTS                    | v18 LTS                   |
| PostgreSQL      | v15 or v16                 | v13                        |
| RAM             | 2 GB minimum (4 GB recommended) | 2 GB minimum         |
| Disk Space      | 500 MB                     | 500 MB                    |
| Network         | Not required (localhost)   | Not required (localhost)   |

### For Web Server (Online)

| Component        | Requirement                |
|-----------------|---------------------------|
| OS              | Ubuntu 20.04+ / Debian 11+ / CentOS 8+ |
| Node.js         | v18 or v20 LTS            |
| PostgreSQL      | v13 or higher              |
| RAM             | 1 GB minimum               |
| Disk Space      | 500 MB                     |
| Domain          | Optional (can use IP)      |

---

# OPTION A: Local Server Installation (Offline/LAN)

This option sets up ExamMS on a local Windows PC or server. Other computers on the same network can access it through the browser. No internet connection is required after initial setup.

---

### Step 1: Install Node.js

**Windows 10/11:**
1. Download Node.js v20 LTS from: https://nodejs.org/en/download
2. Run the `.msi` installer
3. Accept all defaults, click Next through each screen
4. When finished, open **Command Prompt** (Win + R, type `cmd`, press Enter)
5. Type `node --version` and press Enter — you should see `v20.x.x`
6. Type `npm --version` and press Enter — you should see a version number

**Windows Server 2008 R2:**
1. Download Node.js v18 LTS from: https://nodejs.org/dist/latest-v18.x/
2. Select the file ending in `-x64.msi`
3. Run the installer, accept all defaults
4. Open Command Prompt and verify: `node --version` (should show `v18.x.x`)

> **Offline tip:** If the server has no internet, download the Node.js installer on another computer with internet and copy it via USB drive.

---

### Step 2: Install PostgreSQL

1. Download PostgreSQL from: https://www.enterprisedb.com/downloads/postgres-postgresql-downloads
   - For Windows 10/11: Download **v15** or **v16**
   - For Windows Server 2008: Download **v13**

2. Run the installer:
   - Click Next on the welcome screen
   - Keep the default installation directory
   - **Set a password for the `postgres` superuser** — WRITE THIS DOWN! You will need it later
   - Keep the default port **5432**
   - Click Next through remaining screens and finish installation

3. Create the database:
   - Open **pgAdmin 4** (installed with PostgreSQL, find it in Start Menu)
   - In the left panel, expand "Servers" → right-click "PostgreSQL" → Connect (enter your password)
   - Right-click "Databases" → "Create" → "Database..."
   - Name: `examms`
   - Click "Save"

> **Alternative:** Open Command Prompt and run:
> ```
> "C:\Program Files\PostgreSQL\15\bin\createdb.exe" -U postgres examms
> ```
> Enter your postgres password when prompted.

---

### Step 3: Extract the Application

1. Copy the `exam-management-software.tar.gz` file to your desired location
2. Extract using 7-Zip (free: https://7-zip.org) or any archive tool:
   - Right-click → 7-Zip → Extract Here
   - This creates a folder with the application files

3. Move the extracted folder to a permanent location, for example:
   ```
   C:\ExamMS\
   ```

---

### Step 4: Configure the Environment File

1. Navigate to the application folder (e.g., `C:\ExamMS\`)
2. Find the file named `.env.example`
3. Make a copy of it and rename the copy to `.env` (just `.env`, no other extension)
4. Open `.env` with Notepad and edit it:

```
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/examms
SESSION_SECRET=sialkot-public-school-exam-management-2024-secret-key
NODE_ENV=production
```

Replace `YOUR_PASSWORD` with the PostgreSQL password you set in Step 2.

> **Important:** The `.env` file must be in the root of your application folder (same level as `package.json`).

---

### Step 5: Install Application Dependencies

1. Open Command Prompt
2. Navigate to your application folder:
   ```
   cd C:\ExamMS
   ```
3. Run:
   ```
   npm install
   ```
4. Wait for it to finish (may take 2-5 minutes)

> **Offline tip:** If the server has no internet, run `npm install` on a computer with internet first, then copy the entire folder (including `node_modules`) to the server via USB drive.

**Using the batch file (easier):**
- Double-click `install.bat` in the application folder

---

### Step 6: Set Up the Database Tables

1. In Command Prompt (still in the application folder), run:
   ```
   npx drizzle-kit push
   ```
2. This creates all required database tables automatically

**Using the batch file (easier):**
- Double-click `db-setup.bat` in the application folder

---

### Step 7: Start the Application

1. In Command Prompt, run:
   ```
   node dist/index.js
   ```
2. You should see: `serving on port 5000`

3. Open your web browser and go to:
   ```
   http://localhost:5000
   ```

**Using the batch file (easier):**
- Double-click `start.bat` in the application folder

> **Note:** Keep the Command Prompt window open while using the application. Closing it will stop the server.

---

# OPTION B: Web Server Installation (Online)

This option deploys ExamMS to a Linux web server (VPS) so it can be accessed from anywhere via the internet.

---

### Step 1: Get a VPS Server

Purchase a VPS from any provider:
- **DigitalOcean**: https://digitalocean.com (Recommended, starts at $4/month)
- **Vultr**: https://vultr.com
- **AWS Lightsail**: https://aws.amazon.com/lightsail
- **Linode**: https://linode.com

Choose Ubuntu 22.04 LTS as the operating system. The smallest plan (1 GB RAM) is sufficient.

---

### Step 2: Connect to Your Server

**From Windows:**
1. Download PuTTY: https://putty.org
2. Open PuTTY, enter your server's IP address
3. Click "Open" and log in with your credentials

**From Mac/Linux:**
```bash
ssh root@YOUR_SERVER_IP
```

---

### Step 3: Install Node.js

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
node --version
```

---

### Step 4: Install PostgreSQL

```bash
sudo apt update
sudo apt install -y postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

Create the database:
```bash
sudo -u postgres psql -c "ALTER USER postgres PASSWORD 'YOUR_STRONG_PASSWORD';"
sudo -u postgres createdb examms
```

---

### Step 5: Upload and Extract Application

Upload the `exam-management-software.tar.gz` to your server:

**From your local machine:**
```bash
scp exam-management-software.tar.gz root@YOUR_SERVER_IP:/opt/
```

**On the server:**
```bash
cd /opt
mkdir examms
tar -xzf exam-management-software.tar.gz -C examms
cd examms
```

---

### Step 6: Configure Environment

```bash
cp .env.example .env
nano .env
```

Edit the file:
```
DATABASE_URL=postgresql://postgres:YOUR_STRONG_PASSWORD@localhost:5432/examms
SESSION_SECRET=generate-a-long-random-string-here-at-least-32-characters
NODE_ENV=production
```

Save and exit: Press `Ctrl+X`, then `Y`, then `Enter`.

---

### Step 7: Install Dependencies & Setup Database

```bash
npm install
npx drizzle-kit push
```

---

### Step 8: Install PM2 (Process Manager)

PM2 keeps your application running permanently and restarts it automatically if it crashes:

```bash
npm install -g pm2
pm2 start dist/index.js --name examms
pm2 startup
pm2 save
```

Your app is now running. Test it:
```bash
curl http://localhost:5000
```

---

### Step 9: Set Up Nginx (Web Server/Reverse Proxy)

Nginx handles incoming web traffic and forwards it to your application:

```bash
sudo apt install -y nginx
```

Create the configuration:
```bash
sudo nano /etc/nginx/sites-available/examms
```

Paste this content (replace `your-domain.com` with your domain or server IP):
```nginx
server {
    listen 80;
    server_name your-domain.com;

    client_max_body_size 10M;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Enable the site:
```bash
sudo ln -s /etc/nginx/sites-available/examms /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl restart nginx
```

Your application is now accessible at `http://your-domain.com` or `http://YOUR_SERVER_IP`.

---

### Step 10: Enable HTTPS (SSL Certificate) — Optional but Recommended

If you have a domain name pointed to your server:

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

Follow the prompts. Certbot will automatically configure HTTPS and set up auto-renewal.

---

# First Login & Initial Setup

1. Open your browser and navigate to:
   - Local: `http://localhost:5000`
   - LAN: `http://YOUR_COMPUTER_IP:5000`
   - Web: `http://your-domain.com`

2. Login with the default admin account:
   - **Username:** `admin`
   - **Password:** `admin123`

3. **IMPORTANT:** Change the admin password immediately:
   - Click **Profile Settings** in the sidebar
   - Enter current password (`admin123`)
   - Set a new strong password
   - Click "Change Password"

4. Create additional user accounts:
   - Go to **Admin Panel**
   - Click "Add User"
   - Set username, password, and role
   - Assign feature access permissions (checkboxes)

---

# LAN Access (Multiple Computers)

To let other computers on your local network access the application:

### Find Your Server's IP Address

**Windows:**
1. Open Command Prompt
2. Type `ipconfig` and press Enter
3. Look for "IPv4 Address" under your active network adapter (e.g., `192.168.1.100`)

**Linux:**
```bash
hostname -I
```

### Open Firewall Port

**Windows 10/11:**
1. Open **Windows Defender Firewall** (search in Start Menu)
2. Click "Advanced settings" on the left
3. Click "Inbound Rules" → "New Rule..."
4. Select "Port" → Next
5. Select "TCP", enter `5000` → Next
6. Select "Allow the connection" → Next
7. Check all profiles → Next
8. Name: "ExamMS" → Finish

**Windows Server 2008:**
1. Open Windows Firewall from Control Panel
2. Click "Allow a program or feature"
3. Click "Allow another program" → Browse to `node.exe`
4. Or add an exception for port 5000

**Linux:**
```bash
sudo ufw allow 5000
```

### Access from Other Computers

On any computer connected to the same network, open a browser and go to:
```
http://192.168.1.100:5000
```
(Replace `192.168.1.100` with your server's actual IP address)

---

# Running as a Windows Service (Auto-Start)

By default, you must manually start the application. To make it start automatically when Windows boots:

### Method 1: NSSM (Recommended)

NSSM (Non-Sucking Service Manager) creates a proper Windows service:

1. Download NSSM from: https://nssm.cc/download
2. Extract `nssm.exe` to your application folder (e.g., `C:\ExamMS\nssm.exe`)
3. Open **Command Prompt as Administrator** (right-click → "Run as administrator")
4. Run these commands one by one:

```
C:\ExamMS\nssm.exe install ExamMS "C:\Program Files\nodejs\node.exe" "C:\ExamMS\dist\index.js"
C:\ExamMS\nssm.exe set ExamMS AppDirectory "C:\ExamMS"
C:\ExamMS\nssm.exe set ExamMS AppEnvironmentExtra "DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/examms" "SESSION_SECRET=your-secret-key" "NODE_ENV=production"
C:\ExamMS\nssm.exe set ExamMS DisplayName "Exam Management Software"
C:\ExamMS\nssm.exe set ExamMS Description "ExamMS - Sialkot Public School Exam Management"
C:\ExamMS\nssm.exe set ExamMS Start SERVICE_AUTO_START
C:\ExamMS\nssm.exe start ExamMS
```

To manage the service later:
- **Stop:** `nssm stop ExamMS`
- **Restart:** `nssm restart ExamMS`
- **Remove:** `nssm remove ExamMS confirm`

### Method 2: Windows Task Scheduler

1. Open **Task Scheduler** (search in Start Menu)
2. Click "Create Task..." (not "Create Basic Task")
3. **General tab:**
   - Name: `ExamMS`
   - Check "Run whether user is logged on or not"
   - Check "Run with highest privileges"
4. **Triggers tab:**
   - New → "At startup" → OK
5. **Actions tab:**
   - New → Action: "Start a program"
   - Program: `C:\Program Files\nodejs\node.exe`
   - Arguments: `dist\index.js`
   - Start in: `C:\ExamMS`
6. Click OK and enter your Windows password when prompted

---

# Backup & Restore

### Backup the Database

**Windows:**
```
"C:\Program Files\PostgreSQL\15\bin\pg_dump.exe" -U postgres examms > C:\Backups\examms_backup_2024-01-15.sql
```

**Linux:**
```bash
pg_dump -U postgres examms > /backups/examms_backup_$(date +%Y-%m-%d).sql
```

### Restore from Backup

**Windows:**
```
"C:\Program Files\PostgreSQL\15\bin\psql.exe" -U postgres examms < C:\Backups\examms_backup_2024-01-15.sql
```

**Linux:**
```bash
psql -U postgres examms < /backups/examms_backup_2024-01-15.sql
```

### Automated Daily Backup (Linux)

Create a cron job:
```bash
crontab -e
```
Add this line (backs up daily at 2 AM):
```
0 2 * * * pg_dump -U postgres examms > /backups/examms_$(date +\%Y-\%m-\%d).sql 2>/dev/null
```

---

# Application Features

| Feature          | Description                                              |
|-----------------|----------------------------------------------------------|
| Dashboard       | Overview with statistics and today's duty schedule        |
| Students        | Import/manage student data via Excel upload               |
| Rooms           | Configure exam halls with Boys/Girls wings                |
| Seating Plan    | Auto-generate seating with manual seat swap               |
| Teachers        | Manage teacher records (manual entry or Excel upload)     |
| Duties          | Auto-generate teacher duty schedules for exam periods     |
| Paper Tracking  | Track paper checking/rechecking workflow with dates       |
| Reports         | Attendance sheets, duty schedules, paper tracking reports |
| Admin Panel     | User management with role-based access control            |
| Profile Settings| Change password, display name, and profile picture        |

---

# Troubleshooting

### Application won't start
- **Check PostgreSQL is running:**
  - Windows: Open Services (Win + R → `services.msc`), find "postgresql", ensure it's "Running"
  - Linux: `sudo systemctl status postgresql`
- **Verify `.env` file:** Ensure DATABASE_URL has the correct password and database name
- **Check port 5000:** Make sure no other application is using port 5000

### "Cannot connect to database" error
- Verify PostgreSQL is running (see above)
- Check the password in `.env` matches your PostgreSQL password
- Ensure the database `examms` exists:
  - Open pgAdmin → expand Databases → look for `examms`
  - Or run: `psql -U postgres -l` to list all databases

### Cannot access from other computers on the network
- Verify firewall port 5000 is open (see LAN Access section)
- Ensure both computers are on the same network/WiFi
- Use the server's IP address, not `localhost`
- Try temporarily disabling the firewall to test

### Forgot admin password
1. Open pgAdmin or psql
2. Run this SQL command:
   ```sql
   DELETE FROM users WHERE username = 'admin';
   ```
3. Restart the application — it will recreate the admin account with default credentials:
   - Username: `admin`
   - Password: `admin123`

### Application crashes or stops unexpectedly
- Check the console/terminal for error messages
- Verify PostgreSQL is still running
- If using PM2 (Linux): `pm2 logs examms` to see error logs
- If using NSSM (Windows): Check Windows Event Viewer for service errors

### Web server returns 502 Bad Gateway (Nginx)
- Check if the application is running: `pm2 status`
- Restart the application: `pm2 restart examms`
- Check Nginx logs: `sudo tail -f /var/log/nginx/error.log`

---

# Quick Reference Card

| Action                    | Command                                          |
|--------------------------|--------------------------------------------------|
| Start app (Windows)      | Double-click `start.bat` or `node dist/index.js` |
| Start app (Linux)        | `./start.sh` or `node dist/index.js`             |
| Install dependencies     | `npm install`                                     |
| Setup database tables    | `npx drizzle-kit push`                            |
| Backup database          | `pg_dump -U postgres examms > backup.sql`        |
| Restore database         | `psql -U postgres examms < backup.sql`           |
| Default login            | admin / admin123                                  |
| Application URL          | http://localhost:5000                              |

---

For any technical issues, contact the system administrator.
