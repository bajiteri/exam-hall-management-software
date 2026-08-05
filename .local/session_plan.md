# Objective
Add a Paper Issue & Tracking system for exam paper checking/rechecking workflow, hide admin-only actions from regular users, and add the new feature to the permission system.

The paper tracking workflow:
1. After each exam day (from datesheet), papers for each class are collected
2. Papers issued to checker teacher → checkbox + auto date
3. Checker returns papers → checkbox + auto date
4. Papers reissued to rechecker teacher → checkbox + auto date
5. Rechecker returns papers → checkbox + auto date

Also: hide destructive buttons (Generate, Clear, Delete) from non-admin users in SeatingPlan, Duties, Students, Rooms, and Teachers pages.

# Tasks

### T001: Schema & Storage Updates
- **Blocked By**: []
- **Details**:
  - Add `paper-tracking` to FEATURES array in `shared/schema.ts`
  - Add `paperCheckers` table: id, examPeriodId (FK), subject (text), classLevel (integer), checkerName (text), recheckerName (text)
  - Add `paperTracking` table: id, examDayId (FK), classLevel (integer), totalPapers (integer), checkerName (text), recheckerName (text), issuedToChecker (boolean), issuedDate (text), returnedFromChecker (boolean), returnedDate (text), issuedToRechecker (boolean), reissuedDate (text), returnedFromRechecker (boolean), returnedAfterRecheckDate (text)
  - Add insert schemas and types for both tables
  - Update `server/storage.ts` IStorage interface with:
    - getPaperCheckers(examPeriodId: number): Promise<PaperChecker[]>
    - createPaperChecker(checker: InsertPaperChecker): Promise<PaperChecker>
    - createPaperCheckersBulk(checkers: InsertPaperChecker[]): Promise<PaperChecker[]>
    - deletePaperChecker(id: number): Promise<void>
    - deleteAllPaperCheckers(examPeriodId: number): Promise<void>
    - getPaperTracking(examPeriodId?: number): Promise<PaperTrackingWithDetails[]> (join with examDays)
    - upsertPaperTracking(tracking: InsertPaperTracking): Promise<PaperTracking>
    - updatePaperTracking(id: number, updates: Partial<PaperTracking>): Promise<PaperTracking>
  - Add DatabaseStorage implementations for all methods
  - Run `npm run db:push` to push schema
  - Files: `shared/schema.ts`, `server/storage.ts`
  - Acceptance: Schema pushed successfully, no TypeScript errors

### T002: Backend API Routes for Paper Tracking
- **Blocked By**: [T001]
- **Details**:
  - Add routes to `server/routes.ts`:
    - GET `/api/paper-checkers/:examPeriodId` - list checkers for a period (requireAuth)
    - POST `/api/paper-checkers` - create checker (requireFeature("paper-tracking"))
    - POST `/api/paper-checkers/bulk` - bulk import checkers (requireFeature("paper-tracking"))
    - DELETE `/api/paper-checkers/:id` - delete checker (requireFeature("paper-tracking"))
    - DELETE `/api/paper-checkers/all/:examPeriodId` - delete all checkers for period (requireFeature("paper-tracking"))
    - GET `/api/paper-tracking/:examPeriodId` - get tracking records for period (requireFeature("paper-tracking"))
    - POST `/api/paper-tracking` - create/update tracking record (requireFeature("paper-tracking"))
    - PATCH `/api/paper-tracking/:id` - update tracking status (checkbox toggle) (requireFeature("paper-tracking"))
  - Files: `server/routes.ts`
  - Acceptance: All routes respond correctly with proper auth

### T003: Paper Tracking Frontend Page
- **Blocked By**: [T001, T002]
- **Details**:
  - Create `client/src/pages/PaperTracking.tsx` with 3 tabs:
    1. **Checker Setup** tab:
       - Select exam period dropdown
       - Form to add checker: subject, classLevel, checkerName, recheckerName
       - Table showing existing checkers with delete buttons
       - Excel bulk import button (parse columns: Subject, Class, Checker, Rechecker)
    2. **Paper Tracking** tab:
       - Select exam period
       - Shows only past/today exam days (conducted exams, not future ones)
       - For each exam day, shows each class with:
         - Checker name with "Issued" checkbox → auto-fills issuedDate
         - "Returned" checkbox → auto-fills returnedDate
         - Rechecker name with "Re-issued" checkbox → auto-fills reissuedDate
         - "Returned" checkbox → auto-fills returnedAfterRecheckDate
       - Total papers count from allocations data per class
    3. **Reports** tab:
       - Subject-wise report: per subject, how many sets checked/rechecked/pending
       - Teacher-wise report: per teacher, how many sets they have for checking/rechecking
       - Date-wise report: per exam date, how many sets pending
       - Class-wise report: per class, status of checking/rechecking
       - Only show data for conducted exams (past dates)
       - Printable report matching the attached performa style (school logo header, table format)
  - Register route `/paper-tracking` in `client/src/App.tsx`
  - Add "Paper Tracking" to sidebar in `client/src/components/Sidebar.tsx`
  - Files: `client/src/pages/PaperTracking.tsx`, `client/src/App.tsx`, `client/src/components/Sidebar.tsx`
  - Acceptance: Page loads, tabs work, checkboxes toggle with auto-dates, reports display correctly

### T004: Hide Admin-Only Actions from Regular Users
- **Blocked By**: []
- **Details**:
  - Import and use `useAuth` hook in these pages:
  - `client/src/pages/SeatingPlan.tsx`:
    - Hide "Clear" and "Generate" buttons for non-admin users (keep Print)
    - Hide seat move/swap functionality for non-admin users
  - `client/src/pages/Duties.tsx`:
    - Hide "Clear Duties" button for non-admin users (keep Print)
    - Hide "Generate Duties" button for non-admin users
    - Hide exam period create/delete for non-admin users
    - Hide exam day add/delete for non-admin users
  - `client/src/pages/Students.tsx`:
    - Hide import/add/delete student actions for non-admin users
  - `client/src/pages/Rooms.tsx`:
    - Hide add/delete room actions for non-admin users
  - `client/src/pages/Teachers.tsx` (if exists):
    - Hide add/delete teacher actions for non-admin users
  - Files: `client/src/pages/SeatingPlan.tsx`, `client/src/pages/Duties.tsx`, `client/src/pages/Students.tsx`, `client/src/pages/Rooms.tsx`, `client/src/pages/Teachers.tsx`
  - Acceptance: Non-admin users see read-only views without destructive actions

### T005: Admin Panel Update
- **Blocked By**: [T001]
- **Details**:
  - The FEATURE_LABELS map in `client/src/pages/AdminPanel.tsx` needs to include "paper-tracking": "Paper Tracking"
  - Verify the admin panel shows the new checkbox for paper-tracking feature
  - Files: `client/src/pages/AdminPanel.tsx`
  - Acceptance: Admin panel shows paper-tracking checkbox, toggling it controls user access
