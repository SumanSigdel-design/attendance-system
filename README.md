# AttendanceIQ — Online Attendance Management System
## Week 9: OOP Architecture and Implementation

---

## 📁 Project Folder Structure

```
attendance-system/
│
├── index.html                        ← Login page (entry point)
│
├── pages/
│   └── dashboard.html                ← Main app shell (post-login)
│
├── css/
│   ├── global.css                    ← Design system: tokens, components, utilities
│   ├── login.css                     ← Login page styles
│   └── dashboard.css                 ← Dashboard layout, sidebar, topbar, panels
│
└── js/
    ├── data.js                       ← OOP: User, Course, AttendanceRecord, DatabaseService, NotificationService
    ├── auth.js                       ← OOP: AuthService (login, logout, session)
    ├── utils.js                      ← Pure utility functions (formatting, SVG charts, calendar)
    ├── ui.js                         ← OOP: UIController (routing, modals, sidebar, navigation)
    ├── app.js                        ← Main bootstrap controller
    │
    └── pages/
        ├── dashboard-home.js         ← Home dashboard (stats, charts, at-risk alerts)
        ├── attendance.js             ← Mark/view attendance sessions
        ├── students.js               ← Student management (CRUD)
        ├── courses.js                ← Course management (CRUD)
        ├── reports.js                ← Analytics, charts, CSV export
        └── profile.js                ← User profile & password management
```

---

## 🏛 OOP Class Architecture

### `User` (data.js)
- **Attributes:** id, username, password, name, role, email, phone, avatar, department, createdAt
- **Methods:** `getInitials()`, `getRoleLabel()`, `toJSON()`

### `Course` (data.js)
- **Attributes:** id, code, name, lecturerId, studentIds[], schedule, room, credits, department, semester
- **Methods:** `hasStudent(id)`, `enroll(id)`, `unenroll(id)`, `toJSON()`

### `AttendanceRecord` (data.js)
- **Attributes:** id, courseId, studentId, date, status, markedBy, note, markedAt
- **Methods:** `isPresent()`, `isAbsent()`, `isLate()`, `isExcused()`, `toJSON()`

### `DatabaseService` (data.js) — Singleton
- Manages Users, Courses, AttendanceRecords in localStorage
- **Key methods:** `getAllUsers()`, `saveUser()`, `deleteUser()`, `getCourseStats()`, `getStudentStats()`, `getAtRiskStudents()`, `getWeeklyTrend()`

### `AuthService` (auth.js)
- **Methods:** `login()`, `logout()`, `getCurrentUser()`, `isAuthenticated()`, `hasRole()`

### `UIController` (ui.js)
- **Methods:** `registerPage()`, `navigateTo()`, `toggleSidebar()`, `buildNav()`, `showModal()`, `confirm()`

### `NotificationService` (data.js)
- **Methods:** `show()`, `success()`, `error()`, `warn()`, `info()`

---

## 🚀 How to Run

### Option A — Open directly in browser
1. Open `index.html` in any modern browser (Chrome recommended)
2. No server needed — runs entirely client-side with localStorage

### Option B — VS Code Live Server
1. Install **Live Server** extension in VS Code
2. Right-click `index.html` → **Open with Live Server**

---

## 🔑 Demo Credentials

| Role     | Username   | Password  |
|----------|------------|-----------|
| Admin    | `admin`    | `admin123` |
| Lecturer | `lecturer` | `lec123`   |
| Student  | `student`  | `stu123`   |

---

## ✨ Features

- **Role-based access control** — Admin, Lecturer, Student views
- **Mark Attendance** — Per course, per date, bulk status assignment
- **Student Management** — Add, edit, delete students; enrol in courses
- **Course Management** — Full CRUD with enrollment management
- **Reports & Analytics** — Donut charts, bar charts, weekly trend, at-risk alerts
- **CSV Export** — Download attendance data
- **Attendance Calendar** — Visual month view per student
- **At-Risk Detection** — Auto-flag students below 75% threshold
- **Persistent Storage** — localStorage (survives page refresh)
- **Responsive Design** — Works on desktop and tablet

---

## 🧪 Test Scenarios

1. **Login as Admin** → View all students, courses, full analytics
2. **Login as Lecturer** → Mark attendance for CIS095, save session
3. **Login as Student** → View personal attendance calendar and rate
4. **Add a new student** (Admin) → Enrol in course → Mark attendance
5. **Check Reports** → Export CSV → View at-risk list
