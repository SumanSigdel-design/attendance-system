/**
 * AttendanceIQ - Data Layer (OOP Architecture)
 * =============================================
 * Simulates a database using localStorage for persistence.
 * All data operations go through this module.
 */

'use strict';

// ─────────────────────────────────────────────
// CLASS: User
// ─────────────────────────────────────────────
class User {
  constructor({ id, username, password, name, role, email, phone, avatar, department, createdAt }) {
    this.id         = id;
    this.username   = username;
    this.password   = password;
    this.name       = name;
    this.role       = role;       // 'admin' | 'lecturer' | 'student'
    this.email      = email;
    this.phone      = phone;
    this.avatar     = avatar || name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0,2);
    this.department = department;
    this.createdAt  = createdAt || new Date().toISOString();
  }

  /** Returns initials for avatar */
  getInitials() {
    return this.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  }

  /** Returns display-friendly role */
  getRoleLabel() {
    return { admin: 'Administrator', lecturer: 'Lecturer', student: 'Student' }[this.role] || this.role;
  }

  toJSON() {
    return { ...this };
  }
}

// ─────────────────────────────────────────────
// CLASS: Course
// ─────────────────────────────────────────────
class Course {
  constructor({ id, code, name, lecturerId, studentIds, schedule, room, credits, department, semester }) {
    this.id          = id;
    this.code        = code;
    this.name        = name;
    this.lecturerId  = lecturerId;
    this.studentIds  = studentIds || [];
    this.schedule    = schedule;   // e.g. "Mon/Wed 09:00-10:30"
    this.room        = room;
    this.credits     = credits;
    this.department  = department;
    this.semester    = semester;
  }

  /** Check if a student is enrolled */
  hasStudent(studentId) {
    return this.studentIds.includes(studentId);
  }

  /** Add a student to the course */
  enroll(studentId) {
    if (!this.hasStudent(studentId)) {
      this.studentIds.push(studentId);
    }
  }

  /** Remove a student from the course */
  unenroll(studentId) {
    this.studentIds = this.studentIds.filter(id => id !== studentId);
  }

  toJSON() {
    return { ...this };
  }
}

// ─────────────────────────────────────────────
// CLASS: AttendanceRecord
// ─────────────────────────────────────────────
class AttendanceRecord {
  constructor({ id, courseId, studentId, date, status, markedBy, note, markedAt }) {
    this.id        = id;
    this.courseId  = courseId;
    this.studentId = studentId;
    this.date      = date;      // 'YYYY-MM-DD'
    this.status    = status;    // 'present' | 'absent' | 'late' | 'excused'
    this.markedBy  = markedBy;  // userId who marked it
    this.note      = note || '';
    this.markedAt  = markedAt || new Date().toISOString();
  }

  isPresent()  { return this.status === 'present'; }
  isAbsent()   { return this.status === 'absent'; }
  isLate()     { return this.status === 'late'; }
  isExcused()  { return this.status === 'excused'; }

  toJSON() { return { ...this }; }
}

// ─────────────────────────────────────────────
// CLASS: DatabaseService (Singleton)
// ─────────────────────────────────────────────
class DatabaseService {
  constructor() {
    if (DatabaseService._instance) return DatabaseService._instance;
    DatabaseService._instance = this;
    this._prefix = 'aiq_';
    this._init();
  }

  _key(name) { return this._prefix + name; }

  _get(name) {
    try {
      return JSON.parse(localStorage.getItem(this._key(name))) || null;
    } catch { return null; }
  }

  _set(name, data) {
    localStorage.setItem(this._key(name), JSON.stringify(data));
  }

  /** Seed data if first launch */
  _init() {
    if (this._get('initialized')) return;

    const today = new Date();
    const fmt   = d => d.toISOString().split('T')[0];
    const daysAgo = n => { const d = new Date(today); d.setDate(d.getDate() - n); return fmt(d); };

    // ── Seed Users ──
    const users = [
      new User({ id:'u1', username:'admin',    password:'admin123',  name:'Dr. Sarah Mitchell',   role:'admin',    email:'s.mitchell@university.edu',  phone:'07700000001', department:'Administration' }),
      new User({ id:'u2', username:'lecturer', password:'lec123',    name:'Prof. James Carter',   role:'lecturer', email:'j.carter@university.edu',    phone:'07700000002', department:'Computer Science' }),
      new User({ id:'u3', username:'lec2',     password:'lec123',    name:'Dr. Aisha Patel',      role:'lecturer', email:'a.patel@university.edu',     phone:'07700000003', department:'Mathematics' }),
      new User({ id:'u4', username:'student',  password:'stu123',    name:'Alex Johnson',         role:'student',  email:'a.johnson@student.edu',      phone:'07700000010', department:'Computer Science' }),
      new User({ id:'u5', username:'stu2',     password:'stu123',    name:'Priya Singh',          role:'student',  email:'p.singh@student.edu',        phone:'07700000011', department:'Computer Science' }),
      new User({ id:'u6', username:'stu3',     password:'stu123',    name:'Mohammed Ali',         role:'student',  email:'m.ali@student.edu',          phone:'07700000012', department:'Computer Science' }),
      new User({ id:'u7', username:'stu4',     password:'stu123',    name:'Emma Williams',        role:'student',  email:'e.williams@student.edu',     phone:'07700000013', department:'Mathematics' }),
      new User({ id:'u8', username:'stu5',     password:'stu123',    name:'Liam Brown',           role:'student',  email:'l.brown@student.edu',        phone:'07700000014', department:'Computer Science' }),
      new User({ id:'u9', username:'stu6',     password:'stu123',    name:'Sofia Martinez',       role:'student',  email:'s.martinez@student.edu',     phone:'07700000015', department:'Mathematics' }),
    ];

    // ── Seed Courses ──
    const courses = [
      new Course({ id:'c1', code:'CIS095', name:'Databases & Computer Networks', lecturerId:'u2', studentIds:['u4','u5','u6','u8'], schedule:'Mon/Wed 09:00-10:30', room:'Lab 3A', credits:20, department:'Computer Science', semester:'Spring 2025' }),
      new Course({ id:'c2', code:'CIS096', name:'Object-Oriented Programming',   lecturerId:'u2', studentIds:['u4','u5','u6','u8'], schedule:'Tue/Thu 11:00-12:30', room:'Lab 2B', credits:20, department:'Computer Science', semester:'Spring 2025' }),
      new Course({ id:'c3', code:'MAT101', name:'Calculus & Linear Algebra',     lecturerId:'u3', studentIds:['u7','u9'],           schedule:'Mon/Fri 13:00-14:30', room:'Hall 5', credits:15, department:'Mathematics',     semester:'Spring 2025' }),
      new Course({ id:'c4', code:'CIS097', name:'Web Development Fundamentals',  lecturerId:'u2', studentIds:['u4','u5','u8'],      schedule:'Wed 14:00-17:00',     room:'Lab 4C', credits:15, department:'Computer Science', semester:'Spring 2025' }),
    ];

    // ── Seed Attendance Records (last 20 days) ──
    const statuses = ['present','present','present','late','absent','excused'];
    const records  = [];
    let rid = 1;

    courses.forEach(course => {
      for (let day = 20; day >= 0; day--) {
        const date = daysAgo(day);
        const dow  = new Date(date).getDay();
        if (dow === 0 || dow === 6) continue; // skip weekends

        course.studentIds.forEach(studentId => {
          const status = statuses[Math.floor(Math.random() * statuses.length)];
          records.push(new AttendanceRecord({
            id: `r${rid++}`,
            courseId: course.id,
            studentId,
            date,
            status,
            markedBy: course.lecturerId,
          }));
        });
      }
    });

    this._set('users',        users.map(u => u.toJSON()));
    this._set('courses',      courses.map(c => c.toJSON()));
    this._set('records',      records.map(r => r.toJSON()));
    this._set('nextUserId',   10);
    this._set('nextCourseId', 5);
    this._set('nextRecordId', rid);
    this._set('initialized',  true);
  }

  // ── User Operations ──
  getAllUsers()   { return (this._get('users') || []).map(u => new User(u)); }
  getUserById(id) { return this.getAllUsers().find(u => u.id === id) || null; }
  getUserByUsername(username) { return this.getAllUsers().find(u => u.username === username) || null; }
  getUsersByRole(role) { return this.getAllUsers().filter(u => u.role === role); }

  saveUser(user) {
    const users = this.getAllUsers();
    const idx   = users.findIndex(u => u.id === user.id);
    if (idx >= 0) users[idx] = user;
    else users.push(user);
    this._set('users', users.map(u => u.toJSON()));
  }

  deleteUser(userId) {
    const users = this.getAllUsers().filter(u => u.id !== userId);
    this._set('users', users.map(u => u.toJSON()));
    // Also remove from all courses
    const courses = this.getAllCourses().map(c => { c.unenroll(userId); return c; });
    this._set('courses', courses.map(c => c.toJSON()));
  }

  nextUserId() {
    const id = this._get('nextUserId') || 10;
    this._set('nextUserId', id + 1);
    return `u${id}`;
  }

  // ── Course Operations ──
  getAllCourses()     { return (this._get('courses') || []).map(c => new Course(c)); }
  getCourseById(id)  { return this.getAllCourses().find(c => c.id === id) || null; }
  getCoursesByLecturer(lecturerId) { return this.getAllCourses().filter(c => c.lecturerId === lecturerId); }
  getCoursesByStudent(studentId)   { return this.getAllCourses().filter(c => c.studentIds.includes(studentId)); }

  saveCourse(course) {
    const courses = this.getAllCourses();
    const idx     = courses.findIndex(c => c.id === course.id);
    if (idx >= 0) courses[idx] = course;
    else courses.push(course);
    this._set('courses', courses.map(c => c.toJSON()));
  }

  deleteCourse(courseId) {
    const courses = this.getAllCourses().filter(c => c.id !== courseId);
    this._set('courses', courses.map(c => c.toJSON()));
    // Remove attendance records for this course
    const records = this.getAllRecords().filter(r => r.courseId !== courseId);
    this._set('records', records.map(r => r.toJSON()));
  }

  nextCourseId() {
    const id = this._get('nextCourseId') || 5;
    this._set('nextCourseId', id + 1);
    return `c${id}`;
  }

  // ── Attendance Record Operations ──
  getAllRecords()    { return (this._get('records') || []).map(r => new AttendanceRecord(r)); }

  getRecordsByCourse(courseId)     { return this.getAllRecords().filter(r => r.courseId === courseId); }
  getRecordsByStudent(studentId)   { return this.getAllRecords().filter(r => r.studentId === studentId); }
  getRecordsByDate(date)           { return this.getAllRecords().filter(r => r.date === date); }
  getRecordsByCourseAndDate(courseId, date) {
    return this.getAllRecords().filter(r => r.courseId === courseId && r.date === date);
  }

  /** Upsert a single attendance record */
  saveRecord(record) {
    const records = this.getAllRecords();
    const idx = records.findIndex(r => r.courseId === record.courseId && r.studentId === record.studentId && r.date === record.date);
    if (idx >= 0) records[idx] = record;
    else records.push(record);
    this._set('records', records.map(r => r.toJSON()));
  }

  /** Bulk save for a session */
  saveRecordsBulk(newRecords) {
    const all = this.getAllRecords();
    newRecords.forEach(nr => {
      const idx = all.findIndex(r => r.courseId === nr.courseId && r.studentId === nr.studentId && r.date === nr.date);
      if (idx >= 0) all[idx] = nr;
      else all.push(nr);
    });
    this._set('records', all.map(r => r.toJSON()));
  }

  nextRecordId() {
    const id = this._get('nextRecordId') || 1;
    this._set('nextRecordId', id + 1);
    return `r${id}`;
  }

  // ── Analytics ──

  /** Attendance stats for a course */
  getCourseStats(courseId) {
    const records = this.getRecordsByCourse(courseId);
    const total   = records.length;
    const counts  = { present:0, absent:0, late:0, excused:0 };
    records.forEach(r => { if (counts[r.status] !== undefined) counts[r.status]++; });
    return {
      total,
      ...counts,
      attendanceRate: total > 0 ? Math.round(((counts.present + counts.late) / total) * 100) : 0,
    };
  }

  /** Attendance stats for a student (all courses or one) */
  getStudentStats(studentId, courseId = null) {
    let records = this.getRecordsByStudent(studentId);
    if (courseId) records = records.filter(r => r.courseId === courseId);
    const total  = records.length;
    const counts = { present:0, absent:0, late:0, excused:0 };
    records.forEach(r => { if (counts[r.status] !== undefined) counts[r.status]++; });
    return {
      total,
      ...counts,
      attendanceRate: total > 0 ? Math.round(((counts.present + counts.late) / total) * 100) : 0,
    };
  }

  /** Overall system stats */
  getSystemStats() {
    const users    = this.getAllUsers();
    const courses  = this.getAllCourses();
    const records  = this.getAllRecords();
    const total    = records.length;
    const present  = records.filter(r => r.status === 'present' || r.status === 'late').length;
    return {
      totalStudents:  users.filter(u => u.role === 'student').length,
      totalLecturers: users.filter(u => u.role === 'lecturer').length,
      totalCourses:   courses.length,
      totalRecords:   total,
      overallRate:    total > 0 ? Math.round((present / total) * 100) : 0,
    };
  }

  /** Students below attendance threshold */
  getAtRiskStudents(threshold = 70) {
    const students = this.getUsersByRole('student');
    return students
      .map(s => ({ ...s, stats: this.getStudentStats(s.id) }))
      .filter(s => s.stats.total > 0 && s.stats.attendanceRate < threshold)
      .sort((a, b) => a.stats.attendanceRate - b.stats.attendanceRate);
  }

  /** Weekly attendance trend (last 7 school days) */
  getWeeklyTrend() {
    const today   = new Date();
    const trend   = [];
    const days    = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    for (let i = 6; i >= 0; i--) {
      const d   = new Date(today);
      d.setDate(d.getDate() - i);
      const date = d.toISOString().split('T')[0];
      const dayRecords = this.getRecordsByDate(date);
      const total = dayRecords.length;
      const present = dayRecords.filter(r => r.status === 'present' || r.status === 'late').length;
      trend.push({
        date,
        day: days[d.getDay()],
        rate: total > 0 ? Math.round((present/total)*100) : null,
        total,
      });
    }
    return trend;
  }
}

// ─────────────────────────────────────────────
// CLASS: NotificationService
// ─────────────────────────────────────────────
class NotificationService {
  constructor() {
    this._container = null;
  }

  _getContainer() {
    if (!this._container) {
      this._container = document.getElementById('toastContainer');
      if (!this._container) {
        this._container = document.createElement('div');
        this._container.id = 'toastContainer';
        document.body.appendChild(this._container);
      }
    }
    return this._container;
  }

  show(message, type = 'success', duration = 3500) {
    const icons = { success: '✅', error: '❌', warn: '⚠️', info: 'ℹ️' };
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <span class="toast-icon">${icons[type] || 'ℹ️'}</span>
      <span class="toast-message">${message}</span>
      <button class="toast-close" onclick="this.parentElement.remove()">×</button>
    `;
    this._getContainer().appendChild(toast);
    setTimeout(() => { toast.style.opacity = '0'; toast.style.transform = 'translateX(20px)'; toast.style.transition = '0.3s ease'; setTimeout(() => toast.remove(), 300); }, duration);
  }

  success(msg) { this.show(msg, 'success'); }
  error(msg)   { this.show(msg, 'error'); }
  warn(msg)    { this.show(msg, 'warn'); }
  info(msg)    { this.show(msg, 'info'); }
}

// ─────────────────────────────────────────────
// Exports (global namespace)
// ─────────────────────────────────────────────
window.AIQ = window.AIQ || {};
window.AIQ.User              = User;
window.AIQ.Course            = Course;
window.AIQ.AttendanceRecord  = AttendanceRecord;
window.AIQ.db                = new DatabaseService();
window.AIQ.notify            = new NotificationService();
