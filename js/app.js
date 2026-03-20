/**
 * AttendanceIQ - Main Application Controller (OOP)
 * ==================================================
 * Entry point. Bootstraps auth, navigation, and pages.
 */

'use strict';

(function () {
  const { db, auth, ui, notify, utils } = window.AIQ;

  // ── 1. Auth guard ──
  if (!auth.isAuthenticated()) {
    window.location.href = '../index.html';
    return;
  }

  const user = auth.getCurrentUser();
  if (!user) { auth.logout(); return; }

  // ── 2. Populate sidebar user card ──
  document.getElementById('sidebarAvatar').textContent = user.getInitials();
  document.getElementById('sidebarName').textContent   = user.name;
  document.getElementById('sidebarRole').textContent   = user.getRoleLabel();

  // ── 3. Build navigation ──
  ui.buildNav(user.role);

  // ── 4. Register page renderers (read from window.AIQ.pages after all scripts loaded) ──
  const pages = window.AIQ.pages;
  ui.registerPage('home',       panel => pages.dashboardHome(panel));
  ui.registerPage('attendance', panel => pages.attendance(panel));
  ui.registerPage('students',   panel => pages.students(panel));
  ui.registerPage('courses',    panel => pages.courses(panel));
  ui.registerPage('reports',    panel => pages.reports(panel));
  ui.registerPage('profile',    panel => pages.profile(panel));

  // ── 5. Sidebar toggle ──
  document.getElementById('sidebarToggle').addEventListener('click', () => ui.toggleSidebar());
  ui.restoreSidebar();

  // ── 6. Topbar date ──
  const dateEl = document.getElementById('topbarDate');
  function updateClock() {
    const now = new Date();
    dateEl.textContent = now.toLocaleDateString('en-GB', { weekday:'short', day:'numeric', month:'short' })
      + ' · ' + now.toLocaleTimeString('en-GB', { hour:'2-digit', minute:'2-digit' });
  }
  updateClock();
  setInterval(updateClock, 30000);

  // ── 7. Logout ──
  document.getElementById('logoutBtn').addEventListener('click', () => {
    ui.confirm({
      title: 'Sign Out',
      message: 'Are you sure you want to sign out of AttendanceIQ?',
      confirmLabel: 'Sign Out',
      onConfirm: () => auth.logout(),
    });
  });

  // ── 8. Notification button (demo) ──
  document.getElementById('notifBtn').addEventListener('click', () => {
    const atRisk = db.getAtRiskStudents(75);
    ui.showModal({
      title: '🔔 Notifications',
      body: `
        <div style="margin-bottom:8px;font-size:0.8rem;color:var(--text-muted)">Recent alerts from the system</div>
        ${atRisk.length > 0 ? `
          <div class="notification-item">
            <div class="notif-icon-wrap" style="background:rgba(255,77,109,0.15)">⚠️</div>
            <div class="notif-content">
              <div class="notif-title">${atRisk.length} Students At Risk</div>
              <div class="notif-desc">${atRisk.length} student${atRisk.length > 1 ? 's have' : ' has'} attendance below 75%</div>
              <div class="notif-time">Updated just now</div>
            </div>
          </div>` : ''}
        <div class="notification-item">
          <div class="notif-icon-wrap" style="background:rgba(15,244,198,0.15)">✅</div>
          <div class="notif-content">
            <div class="notif-title">System Status: Healthy</div>
            <div class="notif-desc">All modules operating normally. ${db.getAllRecords().length} records in database.</div>
            <div class="notif-time">System check · just now</div>
          </div>
        </div>
        <div class="notification-item">
          <div class="notif-icon-wrap" style="background:rgba(123,97,255,0.15)">📊</div>
          <div class="notif-content">
            <div class="notif-title">Weekly Report Ready</div>
            <div class="notif-desc">Overall attendance rate this week: ${db.getSystemStats().overallRate}%</div>
            <div class="notif-time">Weekly summary · today</div>
          </div>
        </div>
      `
    });
    // Hide dot after viewing
    const dot = document.getElementById('notifDot');
    if (dot) dot.style.display = 'none';
  });

  // ── 9. Navigate to home ──
  ui.navigateTo('home');

  console.log(`%c AttendanceIQ v2.0 `, 'background:#0ff4c6;color:#070b14;font-weight:bold;padding:4px 10px;border-radius:4px;');
  console.log(`%c Logged in as: ${user.name} (${user.role}) `, 'color:#0ff4c6');
})();
