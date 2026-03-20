/**
 * AttendanceIQ - Attendance Page
 */

'use strict';

window.AIQ = window.AIQ || {};
window.AIQ.pages = window.AIQ.pages || {};

window.AIQ.pages.attendance = function(panel) {
  const { db, auth, utils, notify } = window.AIQ;
  const user = auth.getCurrentUser();
  const role = user.role;

  if (role === 'student') {
    renderStudentAttendance(panel, user, db, utils);
  } else {
    renderMarkAttendance(panel, user, role, db, utils, notify);
  }
};

function renderMarkAttendance(panel, user, role, db, utils, notify) {
  const courses = role === 'lecturer' ? db.getCoursesByLecturer(user.id) : db.getAllCourses();
  const today   = utils.today();

  panel.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">📋 Mark Attendance</h1>
        <p class="page-subtitle">Record student attendance for your sessions</p>
      </div>
    </div>

    <!-- Session Selector -->
    <div class="card" style="margin-bottom:20px">
      <div class="card-header"><div class="card-title">Session Details</div></div>
      <div style="display:grid;grid-template-columns:1fr 1fr auto;gap:16px;align-items:end">
        <div class="form-group" style="margin-bottom:0">
          <label>Course</label>
          <select id="attCourseSelect">
            <option value="">— Select Course —</option>
            ${courses.map(c => `<option value="${c.id}">${c.code} — ${c.name}</option>`).join('')}
          </select>
        </div>
        <div class="form-group" style="margin-bottom:0">
          <label>Date</label>
          <input type="date" id="attDateInput" value="${today}" max="${today}"/>
        </div>
        <button class="btn btn-primary" id="loadSessionBtn">Load Session</button>
      </div>
    </div>

    <!-- Student Attendance Table -->
    <div id="attSessionArea"></div>
  `;

  document.getElementById('loadSessionBtn').addEventListener('click', () => {
    const courseId = document.getElementById('attCourseSelect').value;
    const date     = document.getElementById('attDateInput').value;
    if (!courseId) { notify.warn('Please select a course'); return; }
    if (!date)     { notify.warn('Please select a date'); return; }
    renderSession(courseId, date, user, role, db, utils, notify);
  });
}

function renderSession(courseId, date, user, role, db, utils, notify) {
  const course    = db.getCourseById(courseId);
  const students  = course.studentIds.map(id => db.getUserById(id)).filter(Boolean);
  const existing  = db.getRecordsByCourseAndDate(courseId, date);
  const existMap  = {};
  existing.forEach(r => { existMap[r.studentId] = r; });

  const area = document.getElementById('attSessionArea');
  if (students.length === 0) {
    area.innerHTML = `<div class="card"><div class="empty-state"><div class="empty-state-icon">👥</div><h3>No Students Enrolled</h3><p>No students are enrolled in this course.</p></div></div>`;
    return;
  }

  const statuses = ['present','absent','late','excused'];
  const statusLabel = { present:'✅ Present', absent:'❌ Absent', late:'⏰ Late', excused:'💜 Excused' };

  area.innerHTML = `
    <div class="card">
      <div class="card-header">
        <div class="card-title">
          <span>${course.code} — ${course.name}</span>
          <span style="font-size:0.78rem;color:var(--text-muted);font-weight:400">${utils.formatDate(date)} · ${students.length} students</span>
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn btn-ghost btn-sm" id="markAllPresent">✅ All Present</button>
          <button class="btn btn-primary btn-sm" id="saveSessionBtn">💾 Save Session</button>
        </div>
      </div>

      <!-- Summary pills -->
      <div class="filter-chips" id="attSummaryChips" style="margin-bottom:16px"></div>

      <div class="table-wrap">
        <table id="attTable">
          <thead>
            <tr>
              <th>#</th>
              <th>Student</th>
              <th>Status</th>
              <th>Note</th>
            </tr>
          </thead>
          <tbody>
            ${students.map((s, i) => {
              const existing = existMap[s.id];
              const status   = existing ? existing.status : 'present';
              const note     = existing ? existing.note   : '';
              return `
                <tr id="att-row-${s.id}" class="attendance-row-${status}">
                  <td style="color:var(--text-muted);width:40px">${i+1}</td>
                  <td>
                    <div style="display:flex;align-items:center;gap:10px">
                      <div class="user-avatar" style="width:32px;height:32px;font-size:0.75rem">${s.getInitials()}</div>
                      <div>
                        <div style="font-weight:600;font-size:0.875rem">${utils.esc(s.name)}</div>
                        <div style="font-size:0.72rem;color:var(--text-muted)">${utils.esc(s.email)}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div style="display:flex;gap:4px;flex-wrap:wrap">
                      ${statuses.map(st => `
                        <button class="status-btn btn btn-sm ${st === status ? 'btn-primary' : 'btn-ghost'}"
                          data-student="${s.id}" data-status="${st}"
                          style="font-size:0.75rem;padding:5px 10px;${st===status?'':'background:transparent'}">
                          ${statusLabel[st].split(' ')[0]}
                        </button>`).join('')}
                    </div>
                  </td>
                  <td>
                    <input type="text" class="att-note" data-student="${s.id}"
                      placeholder="Optional note..." value="${utils.esc(note)}"
                      style="background:var(--bg-raised);border:1px solid var(--border);border-radius:6px;padding:6px 10px;color:var(--text-primary);font-family:var(--font-main);font-size:0.8rem;width:160px;outline:none"/>
                  </td>
                </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  // Track current statuses
  const currentStatuses = {};
  students.forEach(s => { currentStatuses[s.id] = existMap[s.id]?.status || 'present'; });

  function updateSummary() {
    const counts = { present:0, absent:0, late:0, excused:0 };
    Object.values(currentStatuses).forEach(st => { if (counts[st] !== undefined) counts[st]++; });
    const colors = { present:'badge-present', absent:'badge-absent', late:'badge-late', excused:'badge-excused' };
    document.getElementById('attSummaryChips').innerHTML = Object.entries(counts).map(([st, n]) =>
      `<span class="badge ${colors[st]}">${st}: ${n}</span>`
    ).join('');
  }

  updateSummary();

  // Status button clicks
  area.querySelectorAll('.status-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const studentId = btn.dataset.student;
      const newStatus = btn.dataset.status;
      currentStatuses[studentId] = newStatus;

      // Update row class
      const row = document.getElementById(`att-row-${studentId}`);
      row.className = `attendance-row-${newStatus}`;

      // Update button states in this row
      row.querySelectorAll('.status-btn').forEach(b => {
        const isActive = b.dataset.status === newStatus;
        b.className = `status-btn btn btn-sm ${isActive ? 'btn-primary' : 'btn-ghost'}`;
        if (!isActive) b.style.background = 'transparent';
      });

      updateSummary();
    });
  });

  // Mark all present
  document.getElementById('markAllPresent').addEventListener('click', () => {
    students.forEach(s => { currentStatuses[s.id] = 'present'; });
    area.querySelectorAll('tr[id^="att-row-"]').forEach(row => { row.className = 'attendance-row-present'; });
    area.querySelectorAll('.status-btn').forEach(btn => {
      const isPresent = btn.dataset.status === 'present';
      btn.className = `status-btn btn btn-sm ${isPresent ? 'btn-primary' : 'btn-ghost'}`;
      if (!isPresent) btn.style.background = 'transparent';
    });
    updateSummary();
    notify.info('All students marked as present');
  });

  // Save session
  document.getElementById('saveSessionBtn').addEventListener('click', () => {
    const records = students.map(s => {
      const noteEl = area.querySelector(`.att-note[data-student="${s.id}"]`);
      return new window.AIQ.AttendanceRecord({
        id:        db.nextRecordId(),
        courseId,
        studentId: s.id,
        date,
        status:    currentStatuses[s.id],
        markedBy:  user.id,
        note:      noteEl ? noteEl.value.trim() : '',
        markedAt:  new Date().toISOString(),
      });
    });

    db.saveRecordsBulk(records);
    notify.success(`✅ Attendance saved for ${students.length} students`);

    // Flash save button
    const saveBtn = document.getElementById('saveSessionBtn');
    saveBtn.textContent = '✅ Saved!';
    saveBtn.disabled = true;
    setTimeout(() => { saveBtn.textContent = '💾 Save Session'; saveBtn.disabled = false; }, 2000);
  });
}

function renderStudentAttendance(panel, user, db, utils) {
  const courses = db.getCoursesByStudent(user.id);
  const now     = new Date();
  let selectedCourse = courses[0]?.id || null;
  let viewMonth  = now.getMonth();
  let viewYear   = now.getFullYear();

  function render() {
    const records = selectedCourse ? db.getRecordsByStudent(user.id).filter(r => r.courseId === selectedCourse) : db.getRecordsByStudent(user.id);
    const monthRecords = records.filter(r => {
      const d = new Date(r.date + 'T00:00:00');
      return d.getMonth() === viewMonth && d.getFullYear() === viewYear;
    });

    const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    const stats = db.getStudentStats(user.id, selectedCourse || undefined);

    panel.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">📋 My Attendance</h1>
          <p class="page-subtitle">Track your attendance across all modules</p>
        </div>
      </div>

      <div class="stats-grid" style="margin-bottom:20px">
        <div class="stat-card"><div class="stat-icon stat-icon-green">✅</div><div class="stat-info"><div class="stat-value">${stats.present}</div><div class="stat-label">Present</div></div></div>
        <div class="stat-card"><div class="stat-icon stat-icon-red">❌</div><div class="stat-info"><div class="stat-value">${stats.absent}</div><div class="stat-label">Absent</div></div></div>
        <div class="stat-card"><div class="stat-icon stat-icon-orange">⏰</div><div class="stat-info"><div class="stat-value">${stats.late}</div><div class="stat-label">Late</div></div></div>
        <div class="stat-card"><div class="stat-icon stat-icon-purple">📊</div><div class="stat-info"><div class="stat-value">${stats.attendanceRate}%</div><div class="stat-label">Rate</div><div class="progress-bar-wrap"><div class="progress-bar-fill ${stats.attendanceRate>=75?'fill-green':'fill-red'}" style="width:${stats.attendanceRate}%"></div></div></div></div>
      </div>

      <div class="content-grid content-grid-2">
        <!-- Calendar -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">📅 ${monthNames[viewMonth]} ${viewYear}</div>
            <div style="display:flex;gap:6px">
              <button class="btn btn-ghost btn-sm" id="prevMonth">‹</button>
              <button class="btn btn-ghost btn-sm" id="nextMonth">›</button>
            </div>
          </div>
          <div class="form-group" style="margin-bottom:14px">
            <label>Module</label>
            <select id="calCourseFilter">
              <option value="">All Modules</option>
              ${courses.map(c => `<option value="${c.id}" ${c.id === selectedCourse ? 'selected':''}>${c.code} — ${c.name}</option>`).join('')}
            </select>
          </div>
          ${utils.attendanceCalendar(monthRecords, viewYear, viewMonth)}
          <div style="display:flex;gap:12px;margin-top:12px;flex-wrap:wrap">
            <span class="badge badge-present">● Present</span>
            <span class="badge badge-absent">● Absent</span>
            <span class="badge badge-late">● Late</span>
            <span class="badge badge-excused">● Excused</span>
          </div>
        </div>

        <!-- Recent records -->
        <div class="card">
          <div class="card-header"><div class="card-title">📜 Attendance History</div></div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Date</th><th>Course</th><th>Status</th><th>Note</th></tr></thead>
              <tbody>
                ${records.sort((a,b)=>b.date.localeCompare(a.date)).slice(0,15).map(r => {
                  const c = db.getCourseById(r.courseId);
                  return `<tr class="attendance-row-${r.status}">
                    <td style="font-family:var(--font-mono);font-size:0.8rem">${utils.formatDateShort(r.date)}</td>
                    <td><span style="font-size:0.8rem;font-weight:600">${c?utils.esc(c.code):'—'}</span></td>
                    <td>${utils.badge(r.status)}</td>
                    <td style="font-size:0.78rem;color:var(--text-muted)">${utils.esc(r.note||'—')}</td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    // Bind navigation
    document.getElementById('prevMonth').addEventListener('click', () => {
      viewMonth--; if (viewMonth < 0) { viewMonth = 11; viewYear--; } render();
    });
    document.getElementById('nextMonth').addEventListener('click', () => {
      viewMonth++; if (viewMonth > 11) { viewMonth = 0; viewYear++; } render();
    });
    document.getElementById('calCourseFilter').addEventListener('change', e => {
      selectedCourse = e.target.value || null; render();
    });
  }

  render();
}
