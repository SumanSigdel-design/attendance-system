/**
 * AttendanceIQ - Reports Page
 */

'use strict';

window.AIQ = window.AIQ || {};
window.AIQ.pages = window.AIQ.pages || {};

window.AIQ.pages.reports = function(panel) {
  const { db, auth, utils, notify } = window.AIQ;
  const user    = auth.getCurrentUser();
  const role    = user.role;
  const courses = role === 'student' ? db.getCoursesByStudent(user.id)
                : role === 'lecturer' ? db.getCoursesByLecturer(user.id)
                : db.getAllCourses();

  let selectedCourse = courses[0]?.id || '';

  function render() {
    const course     = selectedCourse ? db.getCourseById(selectedCourse) : null;
    const stats      = selectedCourse ? db.getCourseStats(selectedCourse) : db.getSystemStats();
    const atRisk     = selectedCourse ? [] : db.getAtRiskStudents(75);
    const trend      = db.getWeeklyTrend();

    const courseStats = selectedCourse ? stats : null;
    const sysStats    = selectedCourse ? null  : stats;

    // Per-student breakdown for selected course
    let studentRows = [];
    if (course) {
      studentRows = course.studentIds.map(id => {
        const s  = db.getUserById(id);
        const ss = db.getStudentStats(id, selectedCourse);
        return { student: s, stats: ss };
      }).filter(r => r.student).sort((a,b) => b.stats.attendanceRate - a.stats.attendanceRate);
    }

    // Donut data
    const dPresent  = course ? courseStats.present  : db.getAllRecords().filter(r=>r.status==='present').length;
    const dAbsent   = course ? courseStats.absent   : db.getAllRecords().filter(r=>r.status==='absent').length;
    const dLate     = course ? courseStats.late     : db.getAllRecords().filter(r=>r.status==='late').length;
    const dExcused  = course ? courseStats.excused  : db.getAllRecords().filter(r=>r.status==='excused').length;

    const donutSVG = utils.donutSVG([dPresent,dAbsent,dLate,dExcused], ['#0ff4c6','#ff4d6d','#ffb627','#7b61ff'], 140);

    panel.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">📈 Reports & Analytics</h1>
          <p class="page-subtitle">Detailed attendance analysis and insights</p>
        </div>
        <div class="page-actions">
          <button class="btn btn-secondary" id="exportCSVBtn">⬇ Export CSV</button>
          <button class="btn btn-primary" id="printReportBtn">🖨 Print Report</button>
        </div>
      </div>

      <!-- Course selector -->
      <div class="card" style="margin-bottom:20px">
        <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap">
          <div class="form-group" style="margin-bottom:0;flex:1;min-width:200px">
            <label>Filter by Course</label>
            <select id="reportCourseFilter">
              <option value="">All Courses</option>
              ${courses.map(c => `<option value="${c.id}" ${c.id===selectedCourse?'selected':''}>${c.code} — ${c.name}</option>`).join('')}
            </select>
          </div>
          <div style="padding:12px 20px;background:var(--accent-dim);border-radius:var(--radius-md);border:1px solid var(--border-accent);min-width:160px">
            <div style="font-size:0.72rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.06em">Overall Rate</div>
            <div style="font-size:1.8rem;font-weight:700;color:var(--accent);font-family:var(--font-mono);line-height:1">${course ? courseStats.attendanceRate : sysStats.overallRate}%</div>
          </div>
        </div>
      </div>

      <div class="content-grid content-grid-2" style="margin-bottom:20px">
        <!-- Donut chart -->
        <div class="card">
          <div class="card-header"><div class="card-title">🍩 Status Distribution</div></div>
          <div class="donut-chart-wrap">
            ${donutSVG}
            <div class="donut-legend">
              ${[['Present',dPresent,'#0ff4c6'],['Absent',dAbsent,'#ff4d6d'],['Late',dLate,'#ffb627'],['Excused',dExcused,'#7b61ff']].map(([l,v,c]) => `
                <div class="legend-item">
                  <div class="legend-dot" style="background:${c}"></div>
                  <span class="legend-name">${l}</span>
                  <span class="legend-val">${v}</span>
                  <span class="legend-pct">${(dPresent+dAbsent+dLate+dExcused)>0 ? Math.round(v/(dPresent+dAbsent+dLate+dExcused)*100) : 0}%</span>
                </div>`).join('')}
            </div>
          </div>
        </div>

        <!-- Weekly trend bars -->
        <div class="card">
          <div class="card-header"><div class="card-title">📊 Daily Trend (7 days)</div></div>
          <div class="bar-chart">
            ${trend.map(t => {
              const pct = t.rate !== null ? t.rate : 0;
              const col = pct >= 80 ? '#0ff4c6' : pct >= 60 ? '#ffb627' : '#ff4d6d';
              return `
                <div class="bar-row">
                  <span class="bar-label">${t.day} <span style="font-size:0.68rem;color:var(--text-muted)">${utils.formatDateShort(t.date)}</span></span>
                  <div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${col}"></div></div>
                  <span class="bar-val" style="color:${col}">${t.rate !== null ? t.rate+'%' : '—'}</span>
                </div>`;
            }).join('')}
          </div>
        </div>
      </div>

      <!-- Student breakdown (for specific course) -->
      ${course ? `
      <div class="card" style="margin-bottom:20px">
        <div class="card-header">
          <div class="card-title">👥 Student Breakdown — ${utils.esc(course.code)}</div>
          <span style="font-size:0.78rem;color:var(--text-muted)">${studentRows.length} students</span>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Student</th><th>Present</th><th>Absent</th><th>Late</th><th>Excused</th><th>Rate</th><th>Status</th></tr></thead>
            <tbody>
              ${studentRows.map(({student:s, stats:ss}) => {
                const color = ss.attendanceRate >= 75 ? 'var(--accent)' : ss.attendanceRate >= 50 ? 'var(--accent-warn)' : 'var(--accent-danger)';
                return `<tr>
                  <td><div style="display:flex;align-items:center;gap:8px"><div class="user-avatar" style="width:28px;height:28px;font-size:0.7rem">${s.getInitials()}</div><span style="font-size:0.85rem;font-weight:500">${utils.esc(s.name)}</span></div></td>
                  <td style="font-family:var(--font-mono);color:var(--accent)">${ss.present}</td>
                  <td style="font-family:var(--font-mono);color:var(--accent-danger)">${ss.absent}</td>
                  <td style="font-family:var(--font-mono);color:var(--accent-warn)">${ss.late}</td>
                  <td style="font-family:var(--font-mono);color:var(--accent-2)">${ss.excused}</td>
                  <td>
                    <div style="display:flex;align-items:center;gap:8px">
                      <div class="progress-bar-wrap" style="width:70px"><div class="progress-bar-fill" style="width:${ss.attendanceRate}%;background:${color}"></div></div>
                      <span style="font-family:var(--font-mono);font-size:0.8rem;font-weight:700;color:${color}">${ss.attendanceRate}%</span>
                    </div>
                  </td>
                  <td>${ss.attendanceRate < 75 ? '<span class="badge badge-absent">At Risk</span>' : '<span class="badge badge-present">Good</span>'}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>` : ''}

      <!-- At-risk students (all courses view) -->
      ${!course && atRisk.length > 0 ? `
      <div class="card">
        <div class="card-header">
          <div class="card-title">🚨 At-Risk Students (below 75%)</div>
          <span class="badge badge-absent">${atRisk.length}</span>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Student</th><th>Department</th><th>Sessions</th><th>Rate</th><th>Status</th></tr></thead>
            <tbody>
              ${atRisk.map(s => {
                const color = s.stats.attendanceRate < 50 ? 'var(--accent-danger)' : 'var(--accent-warn)';
                return `<tr>
                  <td><div style="display:flex;align-items:center;gap:8px"><div class="user-avatar" style="width:28px;height:28px;font-size:0.7rem">${s.avatar}</div><span style="font-size:0.85rem;font-weight:500">${utils.esc(s.name)}</span></div></td>
                  <td style="font-size:0.85rem;color:var(--text-secondary)">${utils.esc(s.department||'—')}</td>
                  <td style="font-family:var(--font-mono);font-size:0.85rem">${s.stats.total}</td>
                  <td>
                    <div style="display:flex;align-items:center;gap:8px">
                      <div class="progress-bar-wrap" style="width:70px"><div class="progress-bar-fill" style="width:${s.stats.attendanceRate}%;background:${color}"></div></div>
                      <span style="font-family:var(--font-mono);font-size:0.8rem;font-weight:700;color:${color}">${s.stats.attendanceRate}%</span>
                    </div>
                  </td>
                  <td>${s.stats.attendanceRate < 50 ? '<span class="badge badge-absent">Critical</span>' : '<span class="badge badge-late">Warning</span>'}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>` : ''}
    `;

    // Bind events
    document.getElementById('reportCourseFilter').addEventListener('change', e => {
      selectedCourse = e.target.value; render();
    });

    document.getElementById('exportCSVBtn').addEventListener('click', () => exportCSV(selectedCourse, db, utils, notify));
    document.getElementById('printReportBtn').addEventListener('click', () => window.print());
  }

  render();
};

function exportCSV(courseId, db, utils, notify) {
  const records  = courseId ? db.getRecordsByCourse(courseId) : db.getAllRecords();
  const rows     = [['Date','Student Name','Student ID','Course','Status','Note','Marked At']];

  records.forEach(r => {
    const s = db.getUserById(r.studentId);
    const c = db.getCourseById(r.courseId);
    rows.push([
      r.date,
      s?.name || '—',
      r.studentId,
      c?.code || '—',
      r.status,
      r.note || '',
      r.markedAt ? new Date(r.markedAt).toLocaleString() : '',
    ]);
  });

  const csv  = rows.map(row => row.map(v => `"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url;
  a.download = `attendance-report-${utils.today()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  notify.success('CSV exported successfully');
}
