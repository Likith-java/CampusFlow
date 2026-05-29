# CampusFlow

A full-stack campus resource booking and equipment lending management system built with **React + TypeScript**, **Node.js + Express**, and **MySQL**. Features role-based access (Admin, Faculty, Student Coordinator), QR check-in/check-out, waitlist with auto-promotion, recurring bookings, penalty tracking, email notifications, audit logging with undo/redo, ratings/reviews, and analytics dashboards.

## Features

- **JWT Authentication** – Role-based login (Admin, Faculty, Student Coordinator)
- **Resource Booking** – Book Labs, Seminar Halls, Project Rooms, Conference Rooms with conflict prevention
- **Equipment Lending** – Borrow Laptops, Projectors, Cameras, Microphones, Speakers with availability checks
- **Auto-Approval** – Conflict-free requests are auto-approved; conflicts trigger waitlist
- **QR Check-in/Check-out** – Generate QR codes for bookings/lendings, scan to check in/out
- **Waitlist** – Queue with auto-promotion when a slot opens
- **Recurring Bookings** – Daily, weekdays, or weekly patterns
- **Admin Dashboard** – Approve/reject requests, manage resources/equipment, view audit logs
- **Analytics** – Charts for booking trends, resource usage, equipment stats (Admin only)
- **Penalty Tracking** – Automatic overdue penalties, blocks new equipment requests
- **Email Notifications** – Approval/rejection, due reminders, waitlist promotion, return confirmation
- **Audit Log** – Full state change history with undo/redo support
- **Ratings & Reviews** – Rate resources and equipment (1-5 stars with comments)
- **Suggestion Engine** – Alternative resources/slots when conflicts occur
- **Glassmorphism Dark UI** – Premium dark theme with animated components

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, Framer Motion, Recharts, Radix UI |
| Backend | Node.js, Express 5, MySQL 2, JWT, Bcrypt, Nodemailer, node-cron, QRCode |
| Database | MySQL 8.0+ |

## Prerequisites

- Node.js v18+
- MySQL 8.0+
- npm

## Setup Instructions

### 1. Clone & Install

```bash
git clone https://github.com/Likith-java/CampusFlow.git
cd CampusFlow

# Backend dependencies
cd backend
cp .env.example .env   # Edit with your credentials
npm install

# Frontend dependencies
cd ../frontend
npm install
```

### 2. Database Setup

```bash
mysql -u root -p
CREATE DATABASE campusflow;
exit

mysql -u root -p campusflow < ../database/schema.sql
mysql -u root -p campusflow < ../database/campusflow_seed.sql
```

### 3. Configure Environment

Edit `backend/.env`:

```
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=campusflow
JWT_SECRET=your_jwt_secret_key

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
```

### 4. Run

```bash
# Terminal 1: Backend (http://localhost:5000)
cd backend
npm run dev

# Terminal 2: Frontend (http://localhost:5173)
cd frontend
npm run dev
```

## Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@campus.edu | admin123 |
| Faculty | smith@campus.edu | faculty123 |
| Student Coordinator | john@campus.edu | coord123 |
| Faculty | alice@campus.edu | faculty123 |
| Student Coordinator | bob@campus.edu | coord123 |

## API Endpoints

### Authentication
| Method | Endpoint | Auth | Role |
|--------|---------|------|------|
| POST | `/api/auth/login` | No | All |
| POST | `/api/auth/register` | No | All |
| GET | `/api/auth/me` | Yes | All |

### Resources & Equipment
| Method | Endpoint | Auth | Role |
|--------|---------|------|------|
| GET | `/api/resources` | Yes | All |
| GET | `/api/resources/available` | Yes | All |
| GET | `/api/equipment` | Yes | All |

### Bookings
| Method | Endpoint | Auth | Role |
|--------|---------|------|------|
| POST | `/api/bookings` | Yes | All |
| POST | `/api/bookings/recurring` | Yes | All |
| GET | `/api/bookings/my` | Yes | All |
| PUT | `/api/bookings/:id/cancel` | Yes | All |

### Lending
| Method | Endpoint | Auth | Role |
|--------|---------|------|------|
| POST | `/api/lending` | Yes | All |
| GET | `/api/lending/my` | Yes | All |
| PUT | `/api/lending/:id/return` | Yes | All |
| PUT | `/api/lending/:id/cancel` | Yes | All |

### QR Check-in/Check-out
| Method | Endpoint | Auth | Role |
|--------|---------|------|------|
| GET | `/api/qr/bookings/:id/qr` | Yes | All |
| GET | `/api/qr/lending/:id/qr` | Yes | All |
| POST | `/api/qr/checkin` | Yes | All |
| POST | `/api/qr/checkout` | Yes | All |

### Admin
| Method | Endpoint | Auth | Role |
|--------|---------|------|------|
| GET | `/api/admin/pending-bookings` | Yes | Admin |
| PUT | `/api/admin/bookings/:id/approve` | Yes | Admin |
| PUT | `/api/admin/bookings/:id/reject` | Yes | Admin |
| GET | `/api/admin/pending-lending` | Yes | Admin |
| PUT | `/api/admin/lending/:id/approve` | Yes | Admin |
| PUT | `/api/admin/lending/:id/reject` | Yes | Admin |
| POST | `/api/admin/resources` | Yes | Admin |
| POST | `/api/admin/equipment` | Yes | Admin |
| PATCH | `/api/admin/resources/:id/status` | Yes | Admin |
| PATCH | `/api/admin/equipment/:id/status` | Yes | Admin |
| GET | `/api/admin/analytics/stats` | Yes | Admin |
| GET | `/api/admin/audit-logs` | Yes | Admin |
| POST | `/api/admin/undo` | Yes | Admin |
| POST | `/api/admin/redo` | Yes | Admin |
| GET | `/api/admin/global-stats` | Yes | Admin |
| GET | `/api/admin/recent-timeline` | Yes | Admin |
| GET | `/api/admin/low-rated-resources` | Yes | Admin |
| GET | `/api/admin/all-bookings` | Yes | Admin |
| GET | `/api/admin/all-lendings` | Yes | Admin |
| GET | `/api/admin/auto-approved/bookings` | Yes | Admin |
| GET | `/api/admin/auto-approved/lendings` | Yes | Admin |

### Waitlist
| Method | Endpoint | Auth | Role |
|--------|---------|------|------|
| GET | `/api/waitlist/my` | Yes | All |
| DELETE | `/api/waitlist/:id` | Yes | All |

### Ratings
| Method | Endpoint | Auth | Role |
|--------|---------|------|------|
| POST | `/api/ratings` | Yes | All |
| GET | `/api/ratings/user` | Yes | All |
| GET | `/api/ratings/:type/:id` | Yes | All |
| DELETE | `/api/ratings/:id` | Yes | All |

### Suggestions
| Method | Endpoint | Auth | Role |
|--------|---------|------|------|
| GET | `/api/suggestions` | Yes | All |

### Notifications
| Method | Endpoint | Auth | Role |
|--------|---------|------|------|
| GET | `/api/notifications/preferences` | Yes | All |
| PUT | `/api/notifications/preferences` | Yes | All |
| GET | `/api/notifications/logs` | Yes | All |

### Penalties
| Method | Endpoint | Auth | Role |
|--------|---------|------|------|
| GET | `/api/penalties/my` | Yes | All |
| GET | `/api/penalties/check` | Yes | All |
| GET | `/api/penalties/all` | Yes | Admin |
| PUT | `/api/penalties/:id/waive` | Yes | Admin |

## Project Structure

```
CampusFlow/
├── backend/
│   ├── config/
│   │   ├── db.js                  # MySQL connection pool
│   │   └── email.js               # Nodemailer transporter
│   ├── middleware/
│   │   ├── auth.js                # JWT verification
│   │   └── roleCheck.js           # Role-based access control
│   ├── controllers/
│   │   ├── authController.js      # Login, register, profile
│   │   ├── adminController.js     # Approvals, CRUD, analytics, audit, undo/redo
│   │   ├── bookingController.js   # Create, cancel, recurring bookings
│   │   ├── checkinController.js   # QR code generation & scan
│   │   ├── equipmentController.js # List equipment
│   │   ├── lendingController.js   # Create, return, cancel lendings
│   │   ├── notificationController.js
│   │   ├── penaltyController.js   # Penalty management
│   │   ├── ratingController.js    # Ratings & reviews
│   │   ├── resourceController.js  # List & check availability
│   │   ├── suggestionController.js # Alternative suggestions
│   │   └── waitlistController.js   # Queue management
│   ├── routes/                    # Express routers (12 files)
│   ├── cron/
│   │   └── overdueJob.js          # Daily overdue penalty check
│   ├── jobs/
│   │   └── dueReminders.js        # Daily due reminder emails
│   ├── utils/
│   │   ├── audit.js               # Audit logging
│   │   └── notify.js              # Email notifications
│   ├── .env.example
│   ├── package.json
│   └── server.js                  # Express entry point
├── frontend/
│   ├── src/
│   │   ├── context/
│   │   │   ├── AuthContext.tsx     # Auth state & JWT management
│   │   │   ├── RefreshContext.tsx  # Data refresh triggers
│   │   │   └── ThemeContext.tsx    # Dark/light theme toggle
│   │   ├── services/
│   │   │   └── api.ts             # Axios instance & API modules
│   │   ├── components/
│   │   │   ├── Layout.tsx          # App shell with navbar
│   │   │   ├── Navbar.tsx          # Navigation bar
│   │   │   ├── ProtectedRoute.tsx  # Route guard
│   │   │   ├── ConditionalBackgroundLayout.tsx
│   │   │   └── ui/                # Reusable UI components
│   │   │       ├── button.tsx, input.tsx, label.tsx, checkbox.tsx
│   │   │       ├── QRModal.tsx, RatingModal.tsx, StarRating.tsx
│   │   │       └── animated-*.tsx, background-paths.tsx
│   │   ├── pages/
│   │   │   ├── Login.tsx
│   │   │   ├── Dashboard.tsx
│   │   │   ├── BookResource.tsx
│   │   │   ├── EquipmentLending.tsx
│   │   │   ├── MyRequests.tsx
│   │   │   ├── MyRatings.tsx
│   │   │   ├── AdminPanel.tsx
│   │   │   ├── Analytics.tsx
│   │   │   └── NotificationSettings.tsx
│   │   └── lib/utils.ts           # Classname utility
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── tsconfig.json
├── database/
│   ├── schema.sql                 # Core tables & triggers
│   ├── campusflow_seed.sql        # Sample data
│   ├── seed.sql
│   └── migration_*.sql            # Schema migrations
├── requirements.txt               # Dependency reference
└── package.json                   # Root (nodemailer)
```

## Database Schema

| Table | Description |
|-------|-------------|
| **USERS** | User accounts with bcrypt passwords and roles |
| **RESOURCES** | Bookable spaces (Lab, Seminar Hall, Project Room, Conference Room) |
| **EQUIPMENT** | Borrowable items (Laptop, Projector, Camera, Microphone, Speaker) |
| **BOOKINGS** | Room reservation requests with status workflow |
| **LENDING** | Equipment borrowing requests with return tracking |
| **APPROVALS** | Approval/rejection audit trail (null admin_id = auto-approved) |
| **AUDIT_LOG** | Complete state change history with undo/redo support |
| **WAITLIST** | Queue for busy slots with auto-promotion |
| **NOTIFICATION_LOGS** | Email/push notification history |
| **USER_NOTIFICATION_PREFERENCES** | Per-user notification settings |
| **PENALTIES** | Overdue equipment penalties |
| **RATINGS** | 1-5 star ratings for resources and equipment |

Triggers prevent double-booking via `prevent_booking_conflict` and `prevent_lending_conflict`.

## Key Architecture

- **Auto-approval** – Requests with no time conflicts skip admin review
- **QR Codes** – Each approved booking/lending gets a unique UUID check-in token encoded as a scannable QR code
- **Waitlist** – Auto-promotes next in queue when a slot opens (cancel/reject)
- **Recurring** – Supports daily, weekdays, or specific day-of-week patterns in a single transaction
- **Penalties** – Daily cron job marks overdue equipment and applies penalty points; active penalties block new equipment requests
- **Undo/Redo** – Full audit trail supports reversing or reapplying any state change
- **Suggestions** – When a conflict occurs, suggests same-type alternatives within capacity range, nearby time slots, and next-day fallbacks

## License

ISC
