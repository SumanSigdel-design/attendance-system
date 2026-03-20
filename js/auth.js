/**
 * AttendanceIQ - Authentication Service (OOP)
 * ============================================
 * Handles login, logout, session management.
 */

'use strict';

class AuthService {
  constructor(db) {
    this._db         = db;
    this._sessionKey = 'aiq_session';
  }

  /** Attempt login — returns user object or null */
  login(username, password, role) {
    const user = this._db.getUserByUsername(username.trim());
    if (!user) return null;
    if (user.password !== password) return null;
    if (role && user.role !== role) return null;

    // Store session
    const session = {
      userId:    user.id,
      username:  user.username,
      role:      user.role,
      name:      user.name,
      loginTime: new Date().toISOString(),
    };
    sessionStorage.setItem(this._sessionKey, JSON.stringify(session));
    return user;
  }

  /** Restore session */
  getSession() {
    try {
      return JSON.parse(sessionStorage.getItem(this._sessionKey)) || null;
    } catch { return null; }
  }

  /** Get currently logged-in user object */
  getCurrentUser() {
    const session = this.getSession();
    if (!session) return null;
    return this._db.getUserById(session.userId);
  }

  /** Check if user is logged in */
  isAuthenticated() {
    return !!this.getSession();
  }

  /** Check role */
  hasRole(role) {
    const session = this.getSession();
    return session && session.role === role;
  }

  isAdmin()    { return this.hasRole('admin'); }
  isLecturer() { return this.hasRole('lecturer'); }
  isStudent()  { return this.hasRole('student'); }

  /** Logout — works from any depth */
  logout() {
    sessionStorage.removeItem(this._sessionKey);
    // Resolve path back to root index.html regardless of current page location
    const path = window.location.pathname;
    const depth = (path.match(/\//g) || []).length - 1;
    const prefix = depth > 1 ? '../'.repeat(depth - 1) : '';
    window.location.href = prefix + 'index.html';
  }
}

// Attach to global
window.AIQ = window.AIQ || {};
window.AIQ.auth = new AuthService(window.AIQ.db);
