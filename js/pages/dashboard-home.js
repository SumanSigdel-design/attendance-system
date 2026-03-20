/**
 * AttendanceIQ - Dashboard Home Page
 */

'use strict';

window.AIQ = window.AIQ || {};
window.AIQ.pages = window.AIQ.pages || {};

window.AIQ.pages.dashboardHome = function(panel) {
  const { db, auth, utils } = window.AIQ;
  const user    = auth.getCurrentUser();
  const role    = user.role;
  const stats   = db.getSystemStats();
  const trend   = db.getWeeklyTrend();
  const atRisk  = db.getAtRiskStudents(75);

  // Role-specific greeting
  const greeting = role === 'student'
    ? renderStudentHome(user, db, utils)
    : renderAdminLecturerHome(user, role, stats, trend, atRisk, db, utils);

  panel.innerHTML = greeting;

  // Animate bars after render
  requestAnimationFrame(() => {
    panel.querySelectorAll('.bar-fill[data-width]').forEach(el => {
      el.style.width = el.dataset.width + '%';
    });
    panel.querySelectorAll('.progress-bar-fill[data-width]').forEach(el => {
      el.style.width = el.dataset.width + '%';
    });
  });

  // Bind quick action buttons
  panel.querySelectorAll('[data-navigate]').forEach(btn => {
    btn.addEventListener('click', () => window.AIQ.ui.navigateTo(btn.dataset.navigate));
  });
};

function renderAdminLecturerHome(user, role, stats, trend, atRisk, db, utils) {
  const courses   = role === 'lecturer' ? db.getCoursesByLecturer(user.id) : db.getAllCourses();
  const todayRecords = db.getRecordsByDate(utils.today());
  const todayPresent = todayRecords.filter(r => r.status === 'present' || r.status === 'late').length;
  const todayTotal   = todayRecords.length;
  const todayRate    = todayTotal > 0 ? Math.round((todayPresent / todayTotal) * 100) : 0;

  // Compute weekly chart
  const validTrend = trend.filter(t => t.rate !== null);
  const maxRate    = Math.max(...validTrend.map(t => t.rate), 1);

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Good ${getGreeting()}, ${user.name.split(' ')[0]} 👋</h1>
        <p class="page-subtitle">${utils.formatDate(utils.today())} &nbsp;·&nbsp; ${user.getRoleLabel()}</p>
      </div>
      <div class="page-actions">
        ${role !== 'student' ? `<button class="btn btn-primary" data-navigate="attendance">📋 Mark Attendance</button>` : ''}
      </div>
    </div>

    <!-- Stats Row -->
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon stat-icon-green">👥</div>
        <div class="stat-info">
          <div class="stat-value">${stats.totalStudents}</div>
          <div class="stat-label">Total Students</div>
          <div class="progress-bar-wrap"><div class="progress-bar-fill fill-green" style="width:0" data-width="100"></div></div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon stat-icon-purple">📚</div>
        <div class="stat-info">
          <div class="stat-value">${stats.totalCourses}</div>
          <div class="stat-label">Active Courses</div>
          <div class="progress-bar-wrap"><div class="progress-bar-fill fill-purple" style="width:0" data-width="80"></div></div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon stat-icon-orange">📊</div>
        <div class="stat-info">
          <div class="stat-value">${stats.overallRate}%</div>
          <div class="stat-label">Attendance Rate</div>
          <div class="progress-bar-wrap"><div class="progress-bar-fill fill-orange" style="width:0" data-width="${stats.overallRate}"></div></div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon stat-icon-red">⚠️</div>
        <div class="stat-info">
          <div class="stat-value">${atRisk.length}</div>
          <div class="stat-label">At-Risk Students</div>
          <div class="progress-bar-wrap"><div class="progress-bar-fill fill-red" style="width:0" data-width="${Math.min(atRisk.length * 15, 100)}"></div></div>
        </div>
      </div>
    </div>

    <div class="content-grid content-grid-3">

      <!-- Weekly Trend Chart -->
      <div class="card">
        <div class="card-header">
          <div class="card-title">📈 Weekly Attendance Trend</div>
          <span style="font-size:0.78rem;color:var(--text-muted)">Last 7 days</span>
        </div>
        <div style="display:flex;align-items:flex-end;gap:8px;height:120px;padding-bottom:8px;">
          ${trend.map(t => {
            const h = t.rate !== null ? Math.max((t.rate / 100) * 100, 4) : 8;
            const col = t.rate === null ? '#1c2f4a' : t.rate >= 80 ? '#0ff4c6' : t.rate >= 60 ? '#ffb627' : '#ff4d6d';
            return `
              <div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px">
                <span style="font-size:0.65rem;color:var(--text-muted);font-family:var(--font-mono)">${t.rate !== null ? t.rate + '%' : ''}</span>
                <div style="width:100%;background:${col};border-radius:4px 4px 0 0;height:${h}px;transition:height 0.8s ease;opacity:0.9" title="${t.day}: ${t.rate !== null ? t.rate + '%' : 'No data'}"></div>
                <span style="font-size:0.7rem;color:var(--text-muted)">${t.day}</span>
              </div>`;
          }).join('')}
        </div>
      </div>

      <!-- At-Risk Students -->
      <div class="card">
        <div class="card-header">
          <div class="card-title">🚨 At-Risk Students</div>
          <span class="badge badge-absent">${atRisk.length}</span>
        </div>
        ${atRisk.length === 0
          ? `<div class="empty-state"><div class="empty-state-icon">✅</div><p>No at-risk students</p></div>`
          : atRisk.slice(0,5).map(s => `
            <div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--border)">
              <div class="user-avatar" style="width:32px;height:32px;font-size:0.75rem">${s.avatar}</div>
              <div style="flex:1;min-width:0">
                <div style="font-size:0.85rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${utils.esc(s.name)}</div>
                <div style="font-size:0.75rem;color:var(--text-muted)">${s.stats.attendanceRate}% attendance</div>
              </div>
              <span class="badge badge-absent">${s.stats.attendanceRate}%</span>
            </div>
          `).join('')}
        ${atRisk.length > 5 ? `<div style="text-align:center;margin-top:10px"><a href="#" data-navigate="students" style="font-size:0.8rem">View all →</a></div>` : ''}
      </div>
    </div>

    <!-- Today's Summary + Courses -->
    <div class="content-grid content-grid-2" style="margin-top:20px">
      <!-- Courses summary -->
      <div class="card">
        <div class="card-header">
          <div class="card-title">📚 ${role === 'lecturer' ? 'My Courses' : 'All Courses'}</div>
          <button class="btn btn-ghost btn-sm" data-navigate="courses">View All</button>
        </div>
        ${courses.slice(0,4).map(c => {
          const cs = db.getCourseStats(c.id);
          return `
            <div style="display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid var(--border)">
              <div style="width:40px;height:40px;background:var(--accent-dim);border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:0.75rem;font-weight:700;color:var(--accent);font-family:var(--font-mono);flex-shrink:0">${c.code.slice(-3)}</div>
              <div style="flex:1;min-width:0">
                <div style="font-size:0.85rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${utils.esc(c.name)}</div>
                <div style="font-size:0.75rem;color:var(--text-muted)">${c.studentIds.length} students · ${c.schedule}</div>
                <div class="progress-bar-wrap" style="margin-top:4px"><div class="progress-bar-fill fill-green" style="width:0" data-width="${cs.attendanceRate}"></div></div>
              </div>
              <span style="font-size:0.8rem;font-weight:700;color:var(--accent);font-family:var(--font-mono)">${cs.attendanceRate}%</span>
            </div>`;
        }).join('')}
      </div>

      <!-- Quick Actions -->
      <div class="card">
        <div class="card-header"><div class="card-title">⚡ Quick Actions</div></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
          <button class="btn btn-secondary" data-navigate="attendance" style="flex-direction:column;padding:16px;height:auto;gap:6px">
            <span style="font-size:1.5rem">📋</span>
            <span style="font-size:0.8rem">Mark Attendance</span>
          </button>
          <button class="btn btn-secondary" data-navigate="reports" style="flex-direction:column;padding:16px;height:auto;gap:6px">
            <span style="font-size:1.5rem">📈</span>
            <span style="font-size:0.8rem">View Reports</span>
          </button>
          <button class="btn btn-secondary" data-navigate="students" style="flex-direction:column;padding:16px;height:auto;gap:6px">
            <span style="font-size:1.5rem">👥</span>
            <span style="font-size:0.8rem">Manage Students</span>
          </button>
          <button class="btn btn-secondary" data-navigate="courses" style="flex-direction:column;padding:16px;height:auto;gap:6px">
            <span style="font-size:1.5rem">📚</span>
            <span style="font-size:0.8rem">Manage Courses</span>
          </button>
        </div>
        <div style="margin-top:16px;padding:14px;background:var(--accent-dim);border-radius:var(--radius-md);border:1px solid var(--border-accent)">
          <div style="font-size:0.78rem;color:var(--text-muted);margin-bottom:4px">Today's Attendance</div>
          <div style="font-size:1.4rem;font-weight:700;color:var(--accent);font-family:var(--font-mono)">${todayRate}%</div>
          <div style="font-size:0.78rem;color:var(--text-muted)">${todayPresent} / ${todayTotal} records marked</div>
        </div>
      </div>
    </div>
  `;
}

function renderStudentHome(user, db, utils) {
  const courses   = db.getCoursesByStudent(user.id);
  const stats     = db.getStudentStats(user.id);
  const records   = db.getRecordsByStudent(user.id).sort((a,b) => b.date.localeCompare(a.date));
  const now       = new Date();

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Hello, ${user.name.split(' ')[0]} 👋</h1>
        <p class="page-subtitle">${utils.formatDate(utils.today())} &nbsp;·&nbsp; Student</p>
      </div>
    </div>

    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon stat-icon-green">✅</div>
        <div class="stat-info">
          <div class="stat-value">${stats.present}</div>
          <div class="stat-label">Days Present</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon stat-icon-red">❌</div>
        <div class="stat-info">
          <div class="stat-value">${stats.absent}</div>
          <div class="stat-label">Days Absent</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon stat-icon-orange">⏰</div>
        <div class="stat-info">
          <div class="stat-value">${stats.late}</div>
          <div class="stat-label">Days Late</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon stat-icon-purple">📊</div>
        <div class="stat-info">
          <div class="stat-value">${stats.attendanceRate}%</div>
          <div class="stat-label">Overall Rate</div>
          <div class="progress-bar-wrap"><div class="progress-bar-fill ${stats.attendanceRate >= 75 ? 'fill-green' : 'fill-red'}" style="width:0" data-width="${stats.attendanceRate}"></div></div>
        </div>
      </div>
    </div>

    <div class="content-grid content-grid-2">
      <!-- Courses -->
      <div class="card">
        <div class="card-header"><div class="card-title">📚 Enrolled Courses</div></div>
        ${courses.map(c => {
          const cs = db.getStudentStats(user.id, c.id);
          return `
            <div style="display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid var(--border)">
              <div style="width:40px;height:40px;background:var(--accent-dim);border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:0.7rem;font-weight:700;color:var(--accent);font-family:var(--font-mono);flex-shrink:0">${c.code.slice(-3)}</div>
              <div style="flex:1;min-width:0">
                <div style="font-size:0.85rem;font-weight:600">${utils.esc(c.name)}</div>
                <div style="font-size:0.75rem;color:var(--text-muted)">${c.schedule} · ${c.room}</div>
                <div class="progress-bar-wrap" style="margin-top:4px"><div class="progress-bar-fill ${cs.attendanceRate >= 75 ? 'fill-green':'fill-red'}" style="width:0" data-width="${cs.attendanceRate}"></div></div>
              </div>
              <span style="font-size:0.8rem;font-weight:700;color:${cs.attendanceRate >= 75 ? 'var(--accent)':'var(--accent-danger)'};font-family:var(--font-mono)">${cs.attendanceRate}%</span>
            </div>`;
        }).join('') || '<p style="color:var(--text-muted);font-size:0.85rem">No courses enrolled.</p>'}
      </div>

      <!-- Recent Attendance -->
      <div class="card">
        <div class="card-header">
          <div class="card-title">📋 Recent Attendance</div>
          <button class="btn btn-ghost btn-sm" data-navigate="attendance">View All</button>
        </div>
        ${records.slice(0,8).map(r => {
          const course = db.getCourseById(r.courseId);
          return `
            <div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--border)">
              <div style="flex:1;min-width:0">
                <div style="font-size:0.82rem;font-weight:600">${course ? utils.esc(course.code) : '—'}</div>
                <div style="font-size:0.72rem;color:var(--text-muted)">${utils.formatDateShort(r.date)}</div>
              </div>
              ${utils.badge(r.status)}
            </div>`;
        }).join('') || '<p style="color:var(--text-muted);font-size:0.85rem">No records yet.</p>'}
      </div>
    </div>

    ${stats.attendanceRate < 75 ? `
    <div style="margin-top:20px;padding:16px 20px;background:rgba(255,77,109,0.1);border:1px solid rgba(255,77,109,0.3);border-radius:var(--radius-md);display:flex;align-items:center;gap:14px">
      <span style="font-size:1.5rem">⚠️</span>
      <div>
        <div style="font-weight:600;color:#ff4d6d">Low Attendance Warning</div>
        <div style="font-size:0.85rem;color:var(--text-muted)">Your attendance is ${stats.attendanceRate}%, below the required 75% threshold. Please contact your lecturer.</div>
      </div>
    </div>` : ''}
  `;
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}
