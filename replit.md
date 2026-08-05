# Exam Management Software

## Overview

Exam Management Software is a comprehensive web application for managing examination logistics in educational institutions. It handles seating arrangements, teacher duty scheduling, paper checking/rechecking tracking, and comprehensive reporting. Features include automatic seating plan generation, role-based access control with admin panel, user profile management, and a dashboard with real-time duty schedules.

The application follows a full-stack TypeScript architecture with a React frontend and Express backend, using PostgreSQL for data persistence.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack Query for server state management
- **Styling**: Tailwind CSS with shadcn/ui component library
- **Animations**: Framer Motion for page transitions and list animations
- **Charts**: Recharts for dashboard visualizations
- **Build Tool**: Vite with hot module replacement

### Backend Architecture
- **Framework**: Express 5 running on Node.js
- **Language**: TypeScript with ESM modules
- **API Design**: RESTful endpoints defined in `shared/routes.ts` with Zod validation
- **Database ORM**: Drizzle ORM with PostgreSQL dialect

### Authentication & Authorization
- **Session Management**: express-session with connect-pg-simple (PostgreSQL session store)
- **Authentication**: Passport.js with local strategy (username/password)
- **Password Hashing**: Node.js crypto scrypt
- **Role-Based Access**: Admin role (full access) and User role (feature-limited access)
- **Feature Permissions**: Per-user checkbox-based feature access control via admin panel
- **Features**: dashboard, students, rooms, seating-plan, reports, teachers, duties, paper-tracking
- **Default Admin**: username `admin`, password `admin123` (auto-seeded on first run)
- **Auth Files**: `server/auth.ts` (setup), `client/src/hooks/use-auth.ts` (hook), `client/src/pages/Login.tsx`, `client/src/pages/AdminPanel.tsx`

### Data Storage
- **Database**: PostgreSQL (required via DATABASE_URL environment variable)
- **Schema**: Main tables - `users`, `students`, `rooms`, `allocations`, `teachers`, `exam_periods`, `exam_days`, `duty_assignments`, `paper_checkers`, `paper_tracking`
- **Migrations**: Managed via Drizzle Kit (`npm run db:push`)

### Project Structure
```
├── client/           # React frontend
│   └── src/
│       ├── components/   # UI components (shadcn/ui based)
│       ├── hooks/        # Custom React hooks (data fetching, auth)
│       ├── pages/        # Route pages (Dashboard, Students, Rooms, SeatingPlan, Login, AdminPanel, PaperTracking)
│       └── lib/          # Utilities and query client
├── server/           # Express backend
│   ├── index.ts      # Server entry point
│   ├── routes.ts     # API route handlers
│   ├── auth.ts       # Authentication setup (passport, session, middleware)
│   ├── storage.ts    # Database access layer
│   └── db.ts         # Database connection
├── shared/           # Shared code between client/server
│   ├── schema.ts     # Drizzle database schema and types
│   └── routes.ts     # API route definitions with Zod schemas
└── migrations/       # Database migrations
```

### Key Design Patterns
- **Shared Types**: Database schema and API types defined in `shared/` directory, ensuring type safety across the stack
- **Repository Pattern**: `storage.ts` abstracts all database operations behind an interface
- **Query Hooks**: Each data domain (students, rooms, allocations) has dedicated React Query hooks for CRUD operations

## External Dependencies

### Database
- **PostgreSQL**: Primary data store, connection via `DATABASE_URL` environment variable
- **Drizzle ORM**: Type-safe database queries and schema management

### Frontend Libraries
- **shadcn/ui**: Pre-built accessible UI components built on Radix UI primitives
- **TanStack Query**: Server state synchronization and caching
- **xlsx**: Excel file parsing for bulk student import
- **recharts**: Dashboard charts and statistics visualization

### Development Tools
- **Vite**: Frontend build tool with React plugin
- **esbuild**: Server bundling for production builds
- **TypeScript**: Full-stack type safety

### Build Configuration
- Development: `npm run dev` - runs Vite dev server with Express backend
- Production: `npm run build` - bundles both client and server, outputs to `dist/`
- Database: `npm run db:push` - pushes schema changes to PostgreSQL