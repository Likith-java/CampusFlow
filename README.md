# CampusFlow 🎓

A full-stack campus resource booking and equipment lending management system built with React + Node.js + MySQL.

## 🚀 Features

- **JWT Authentication** – Role-based login (Admin, Faculty, Student Coordinator)
- **Resource Booking** – Book Computer Labs and Seminar Halls with conflict prevention
- **Equipment Lending** – Request to borrow equipment with availability checks
- **Admin Approval Dashboard** – Approve/reject bookings and lending requests
- **My Requests** – Track all personal bookings and lending status with cancel/return
- **Analytics** – Charts for booking trends, resource usage, equipment stats (Admin only)
- **Glassmorphism Dark UI** – Premium dark theme with animated components

## 📋 Prerequisites

- Node.js v18+
- MySQL 8.0+

## 🔧 Setup Instructions

### 1. Database Setup

```bash
# Login to MySQL
mysql -u root -p

# Create DB and run schema
CREATE DATABASE campusflow;
exit

mysql -u root -p campusflow < database/schema.sql
mysql -u root -p campusflow < database/campusflow_seed.sql
```

### 2. Backend Setup

```bash
cd backend
npm install

# Edit .env with your MySQL credentials:
# DB_PASSWORD=your_mysql_password

npm run dev
# Backend starts on http://localhost:5000
```

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
# Frontend starts on http://localhost:5173
```

## 🔐 Demo Credentials

| Role                  | Email                | Password    |
|-----------------------|----------------------|-------------|
| Admin                 | admin@campus.edu     | admin123    |
| Faculty               | smith@campus.edu     | faculty123  |
| Student Coordinator   | john@campus.edu      | coord123    |
| Faculty               | alice@campus.edu     | faculty123  |
| Student Coordinator   | bob@campus.edu       | coord123    |

## 📡 API Endpoints

| Method | Endpoint                          | Auth Required | Role   |
|--------|-----------------------------------|---------------|--------|
| POST   | /api/auth/login                   | No            | All    |
| GET    | /api/auth/me                      | Yes           | All    |
| GET    | /api/resources                    | Yes           | All    |
| GET    | /api/resources/available          | Yes           | All    |
| POST   | /api/bookings                     | Yes           | All    |
| GET    | /api/bookings/my                  | Yes           | All    |
| PUT    | /api/bookings/:id/cancel          | Yes           | All    |
| GET    | /api/equipment                    | Yes           | All    |
| POST   | /api/lending                      | Yes           | All    |
| GET    | /api/lending/my                   | Yes           | All    |
| PUT    | /api/lending/:id/return           | Yes           | All    |
| PUT    | /api/lending/:id/cancel           | Yes           | All    |
| GET    | /api/admin/pending-bookings       | Yes           | Admin  |
| PUT    | /api/admin/bookings/:id/approve   | Yes           | Admin  |
| PUT    | /api/admin/bookings/:id/reject    | Yes           | Admin  |
| GET    | /api/admin/pending-lending        | Yes           | Admin  |
| PUT    | /api/admin/lending/:id/approve    | Yes           | Admin  |
| PUT    | /api/admin/lending/:id/reject     | Yes           | Admin  |
| GET    | /api/admin/analytics/stats        | Yes           | Admin  |

## 🏗️ Project Structure

```
CampusFlow/
├── backend/
│   ├── config/db.js              # MySQL connection pool
│   ├── middleware/
│   │   ├── auth.js               # JWT verification
│   │   └── roleCheck.js          # Role-based access
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── resourceController.js
│   │   ├── bookingController.js
│   │   ├── equipmentController.js
│   │   ├── lendingController.js
│   │   └── adminController.js
│   ├── routes/                   # Express routers
│   └── server.js
├── frontend/
│   └── src/
│       ├── context/AuthContext.jsx
│       ├── services/api.js       # Axios with interceptors
│       ├── components/
│       │   ├── Navbar.jsx
│       │   └── ProtectedRoute.jsx
│       └── pages/
│           ├── Login.jsx
│           ├── Dashboard.jsx
│           ├── BookResource.jsx
│           ├── EquipmentLending.jsx
│           ├── MyRequests.jsx
│           ├── AdminPanel.jsx
│           └── Analytics.jsx
└── database/
    ├── schema.sql
    └── campusflow_seed.sql
```
