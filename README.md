# 🎓 Smart ERP Attendance Automation System

A full-stack MERN application for secure, automated attendance tracking with time-based code verification.

---

## 🚀 Quick Start

### Prerequisites
- Node.js v16+
- MongoDB running locally on port 27017
- npm or yarn

---

### 1. Clone & Setup

```bash
# Backend setup
cd backend
npm install

# Seed demo users (run once)
node seed.js

# Start backend server
npm run dev
# ✅ Runs on http://localhost:5000
```

```bash
# Frontend setup (new terminal)
cd frontend
npm install
npm start
# ✅ Runs on http://localhost:3000
```

---

### 2. Demo Credentials

| Role    | Email                  | Password    |
|---------|------------------------|-------------|
| Admin   | admin@college.edu      | admin123    |
| Student | student@college.edu    | student123  |
| Student | priya@college.edu      | student123  |
| Student | arun@college.edu       | student123  |

---

## 🏗️ Architecture

```
attendance-system/
├── backend/
│   ├── server.js              Express server + cron auto-absent
│   ├── seed.js                Demo data seeder
│   ├── .env                   Environment config
│   ├── models/
│   │   ├── User.js            Student & Admin schema
│   │   ├── AttendanceCode.js  5-min expiry code schema
│   │   ├── Attendance.js      Attendance records
│   │   └── Leave.js           Leave requests
│   ├── middleware/
│   │   └── auth.js            JWT + role guards
│   └── routes/
│       ├── auth.js            Login / Register / Me
│       ├── attendance.js      Code gen, mark, history, ranking
│       ├── admin.js           Analytics, student management
│       ├── student.js         Profile management
│       └── leave.js           Leave CRUD + admin review
│
└── frontend/src/
    ├── App.js                 Router + auth guards
    ├── App.css                Premium dark theme
    ├── context/
    │   └── AuthContext.js     Global JWT state
    ├── components/
    │   ├── Sidebar.js         Role-aware navigation
    │   ├── CountdownTimer.js  SVG ring countdown
    │   └── AttendanceBar.js   Progress bar widget
    └── pages/
        ├── Login.js           Auth login
        ├── Register.js        Auth register
        ├── StudentDashboard.js  All student tabs
        └── AdminDashboard.js    All admin tabs
```

---

## ⚙️ Configuration (.env)

```env
MONGO_URI=mongodb://localhost:27017/attendance_automation_college_students
JWT_SECRET=attendance_secret_code
PORT=5000
```

---

## 🔑 API Reference

### Auth
| Method | Endpoint           | Description        |
|--------|--------------------|--------------------|
| POST   | /api/auth/register | Register user      |
| POST   | /api/auth/login    | Login              |
| GET    | /api/auth/me       | Get current user   |

### Attendance
| Method | Endpoint                            | Role    | Description              |
|--------|-------------------------------------|---------|--------------------------|
| POST   | /api/attendance/generate-code       | Admin   | Generate 5-min code      |
| POST   | /api/attendance/mark                | Student | Mark attendance          |
| GET    | /api/attendance/my                  | Student | My attendance history    |
| GET    | /api/attendance/all                 | Admin   | All attendance records   |
| GET    | /api/attendance/codes               | Admin   | Code usage tracker       |
| GET    | /api/attendance/active-code         | Admin   | Currently active codes   |
| GET    | /api/attendance/ranking             | Both    | Attendance leaderboard   |

### Admin
| Method | Endpoint                         | Description              |
|--------|----------------------------------|--------------------------|
| GET    | /api/admin/students              | All students             |
| GET    | /api/admin/analytics             | Overview + alerts        |
| GET    | /api/admin/student/:id/attendance| Student detail           |

### Leave
| Method | Endpoint                  | Role    | Description              |
|--------|---------------------------|---------|--------------------------|
| POST   | /api/leave/request        | Student | Submit leave             |
| GET    | /api/leave/my             | Student | My leave requests        |
| GET    | /api/leave/all            | Admin   | All leave requests       |
| PATCH  | /api/leave/:id/review     | Admin   | Approve / Reject         |

---

## ✨ Features

### Security
- JWT authentication with 7-day expiry
- bcrypt password hashing (12 rounds)
- Role-based route guards (adminOnly, studentOnly)
- One-time code usage per student (anti-proxy)
- Time-locked codes (5-minute window)

### Automation
- `node-cron` runs every minute
- Auto-marks absent for all students who missed an expired code
- Attendance locked after code expiry (cannot be modified)

### Analytics
- Real-time attendance percentage
- Subject-wise bar charts (recharts)
- Overall distribution pie chart
- Low attendance alerts (< 75% threshold)
- Attendance ranking leaderboard

### Leave System
- Students submit leave with date range
- Admin approves/rejects with optional comment
- Auto-updates absent records to 'leave' on approval
