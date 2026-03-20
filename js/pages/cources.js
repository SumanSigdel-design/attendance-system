/**
 * AttendanceIQ - Courses Page
 */

'use strict';

window.AIQ = window.AIQ || {};
window.AIQ.pages = window.AIQ.pages || {};

window.AIQ.pages.courses = function(panel) {
  const { db, auth, ui, utils, notify } = window.AIQ;
  const user = auth.getCurrentUser();
  const role = user.role;

  function getCourses() {
    if (role === 'student')  return db.getCoursesByStudent(user.id);
    if (role === 'lecturer') return db.getCoursesByLecturer(user.id);
    return db.getAllCourses();
  }

  function render() {
    const courses = getCourses();

    panel.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">📚 ${role === 'student' ? 'My Courses' : role === 'lecturer' ? 'My Courses' : 'All Courses'}</h1>
          <p class="page-subtitle">${courses.length} course${courses.length !== 1 ? 's' : ''}</p>
        </div>
        <div class="page-actions">
          ${role === 'admin' ? `<button class="btn btn-primary" id="addCourseBtn">+ Add Course</button>` : ''}
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:20px">
        ${courses.length === 0
          ? `<div class="card"><div class="empty-state"><div class="empty-state-icon">📚</div><h3>No Courses Found</h3><p>No courses available.</p></div></div>`
          : courses.map(c => renderCourseCard(c, db, utils, role, ui, notify, render)).join('')}
      </div>
    `;

    const addBtn = document.getElementById('addCourseBtn');
    if (addBtn) addBtn.addEventListener('click', () => showAddCourse(db, ui, notify, render));

    panel.querySelectorAll('.view-course-btn').forEach(btn => {
      btn.addEventListener('click', () => showCourseDetail(btn.dataset.id, user, role, db, ui, utils, notify, render));
    });

    if (role === 'admin') {
      panel.querySelectorAll('.del-course-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const c = db.getCourseById(btn.dataset.id);
          ui.confirm({
            title: 'Delete Course',
            message: `Delete <strong>${utils.esc(c?.name)}</strong>? All attendance records will be removed.`,
            confirmLabel: 'Delete', danger: true,
            onConfirm: () => { db.deleteCourse(btn.dataset.id); notify.success('Course deleted'); render(); }
          });
        });
      });
    }
  }

  render();
};

function renderCourseCard(course, db, utils, role, ui, notify, onRender) {
  const stats    = db.getCourseStats(course.id);
  const lecturer = db.getUserById(course.lecturerId);
  const color    = stats.attendanceRate >= 75 ? '#0ff4c6' : stats.attendanceRate >= 50 ? '#ffb627' : '#ff4d6d';

  return `
    <div class="card" style="display:flex;flex-direction:column;gap:0">
      <!-- Course header -->
      <div style="display:flex;align-items:flex-start;gap:12px;margin-bottom:14px">
        <div style="width:46px;height:46px;background:var(--accent-dim);border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:0.8rem;font-weight:700;color:var(--accent);font-family:var(--font-mono);flex-shrink:0">${utils.esc(course.code.slice(-4))}</div>
        <div style="flex:1;min-width:0">
          <div style="font-weight:700;font-size:0.95rem;margin-bottom:2px">${utils.esc(course.name)}</div>
          <div style="font-size:0.78rem;color:var(--text-muted)">${utils.esc(course.code)} · ${utils.esc(course.department)}</div>
        </div>
      </div>
      <!-- Info grid -->
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px">
        <div style="padding:8px;background:var(--bg-raised);border-radius:6px">
          <div style="font-size:0.68rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.06em">Lecturer</div>
          <div style="font-size:0.82rem;font-weight:600;margin-top:2px">${lecturer ? utils.esc(lecturer.name.split(' ').slice(-1)[0]) : '—'}</div>
        </div>
        <div style="padding:8px;background:var(--bg-raised);border-radius:6px">
          <div style="font-size:0.68rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.06em">Students</div>
          <div style="font-size:0.82rem;font-weight:600;margin-top:2px">${course.studentIds.length}</div>
        </div>
        <div style="padding:8px;background:var(--bg-raised);border-radius:6px">
          <div style="font-size:0.68rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.06em">Schedule</div>
          <div style="font-size:0.78rem;font-weight:500;margin-top:2px">${utils.esc(course.schedule)}</div>
        </div>
        <div style="padding:8px;background:var(--bg-raised);border-radius:6px">
          <div style="font-size:0.68rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.06em">Room</div>
          <div style="font-size:0.82rem;font-weight:600;margin-top:2px">${utils.esc(course.room)}</div>
        </div>
      </div>
      <!-- Attendance rate -->
      <div style="margin-bottom:14px">
        <div style="display:flex;justify-content:space-between;font-size:0.78rem;margin-bottom:6px">
          <span style="color:var(--text-muted)">Attendance Rate</span>
          <span style="font-weight:700;color:${color};font-family:var(--font-mono)">${stats.attendanceRate}%</span>
        </div>
        <div class="progress-bar-wrap"><div class="progress-bar-fill" style="width:${stats.attendanceRate}%;background:${color}"></div></div>
      </div>
      <!-- Actions -->
      <div style="display:flex;gap:8px;margin-top:auto">
        <button class="btn btn-secondary view-course-btn" style="flex:1" data-id="${course.id}">View Details</button>
        ${role === 'admin' ? `<button class="btn btn-danger btn-icon del-course-btn" data-id="${course.id}" title="Delete">🗑</button>` : ''}
      </div>
    </div>
  `;
}

function showCourseDetail(courseId, user, role, db, ui, utils, notify, onRender) {
  const course   = db.getCourseById(courseId);
  if (!course) return;
  const students  = course.studentIds.map(id => db.getUserById(id)).filter(Boolean);
  const stats     = db.getCourseStats(courseId);
  const lecturer  = db.getUserById(course.lecturerId);

  const donut = utils.donutSVG(
    [stats.present, stats.absent, stats.late, stats.excused],
    ['#0ff4c6', '#ff4d6d', '#ffb627', '#7b61ff'], 140
  );

  ui.showModal({
    title: `📚 ${course.code} — ${course.name}`,
    maxWidth: '640px',
    body: `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:20px">
        <div>
          <div style="font-size:0.78rem;color:var(--text-muted);margin-bottom:8px">Module Details</div>
          ${[
            ['Semester', course.semester],
            ['Credits', course.credits + ' credits'],
            ['Room', course.room],
            ['Schedule', course.schedule],
            ['Lecturer', lecturer?.name || '—'],
            ['Department', course.department],
          ].map(([k,v]) => `
            <div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--border);font-size:0.85rem">
              <span style="color:var(--text-muted)">${k}</span>
              <span style="font-weight:500">${utils.esc(String(v))}</span>
            </div>`).join('')}
        </div>
        <div>
          <div style="font-size:0.78rem;color:var(--text-muted);margin-bottom:8px">Attendance Breakdown</div>
          <div class="donut-chart-wrap" style="gap:16px">
            <div>${donut}</div>
            <div class="donut-legend">
              ${[['Present',stats.present,'#0ff4c6'],['Absent',stats.absent,'#ff4d6d'],['Late',stats.late,'#ffb627'],['Excused',stats.excused,'#7b61ff']].map(([l,v,c]) => `
                <div class="legend-item">
                  <div class="legend-dot" style="background:${c}"></div>
                  <span class="legend-name">${l}</span>
                  <span class="legend-val">${v}</span>
                </div>`).join('')}
            </div>
          </div>
        </div>
      </div>
      <div style="font-weight:600;margin-bottom:10px;font-size:0.85rem">Enrolled Students (${students.length})</div>
      <div style="max-height:200px;overflow-y:auto">
        ${students.map(s => {
          const ss = db.getStudentStats(s.id, courseId);
          return `
            <div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--border)">
              <div class="user-avatar" style="width:30px;height:30px;font-size:0.7rem">${s.getInitials()}</div>
              <div style="flex:1;font-size:0.85rem"><strong>${utils.esc(s.name)}</strong></div>
              <div class="progress-bar-wrap" style="width:60px"><div class="progress-bar-fill" style="width:${ss.attendanceRate}%;background:${ss.attendanceRate>=75?'#0ff4c6':'#ff4d6d'}"></div></div>
              <span style="font-family:var(--font-mono);font-size:0.78rem;width:38px;text-align:right;color:${ss.attendanceRate>=75?'var(--accent)':'var(--accent-danger)'}">${ss.attendanceRate}%</span>
            </div>`;
        }).join('') || '<p style="color:var(--text-muted);font-size:0.85rem">No students enrolled.</p>'}
      </div>
    `
  });
}

function showAddCourse(db, ui, notify, onSave) {
  const lecturers = db.getUsersByRole('lecturer');
  const students  = db.getUsersByRole('student');

  ui.showModal({
    title: '+ Add Course',
    maxWidth: '560px',
    body: `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
        <div class="form-group"><label>Course Code</label><input type="text" id="nc_code" placeholder="e.g. CIS098"/></div>
        <div class="form-group"><label>Credits</label><input type="number" id="nc_credits" value="20" min="5" max="40"/></div>
      </div>
      <div class="form-group"><label>Course Name</label><input type="text" id="nc_name" placeholder="e.g. Advanced Databases"/></div>
      <div class="form-group"><label>Department</label><input type="text" id="nc_dept" placeholder="e.g. Computer Science"/></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
        <div class="form-group"><label>Room</label><input type="text" id="nc_room" placeholder="e.g. Lab 5A"/></div>
        <div class="form-group"><label>Semester</label><input type="text" id="nc_sem" placeholder="e.g. Spring 2025"/></div>
      </div>
      <div class="form-group"><label>Schedule</label><input type="text" id="nc_sched" placeholder="e.g. Mon/Wed 10:00-11:30"/></div>
      <div class="form-group"><label>Lecturer</label>
        <select id="nc_lec">
          ${lecturers.map(l => `<option value="${l.id}">${window.AIQ.utils.esc(l.name)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group"><label>Enrol Students</label>
        <div style="display:flex;flex-direction:column;gap:6px;max-height:150px;overflow-y:auto;padding:8px;background:var(--bg-raised);border-radius:var(--radius-md)">
          ${students.map(s => `
            <label style="display:flex;align-items:center;gap:8px;font-size:0.85rem;color:var(--text-secondary);cursor:pointer">
              <input type="checkbox" value="${s.id}" class="nc_stu"/>
              ${window.AIQ.utils.esc(s.name)}
            </label>`).join('')}
        </div>
      </div>
    `,
    footer: `<button class="btn btn-ghost" id="nc_cancel">Cancel</button><button class="btn btn-primary" id="nc_save">Create Course</button>`,
  });

  document.getElementById('nc_cancel').addEventListener('click', () => ui.closeModal());
  document.getElementById('nc_save').addEventListener('click', () => {
    const code  = document.getElementById('nc_code').value.trim();
    const name  = document.getElementById('nc_name').value.trim();
    const lecId = document.getElementById('nc_lec').value;
    if (!code || !name || !lecId) { notify.warn('Please fill required fields'); return; }

    const stuIds = [...document.querySelectorAll('.nc_stu:checked')].map(cb => cb.value);

    const newCourse = new window.AIQ.Course({
      id:          db.nextCourseId(),
      code, name,
      lecturerId:  lecId,
      studentIds:  stuIds,
      schedule:    document.getElementById('nc_sched').value.trim(),
      room:        document.getElementById('nc_room').value.trim(),
      credits:     parseInt(document.getElementById('nc_credits').value) || 20,
      department:  document.getElementById('nc_dept').value.trim(),
      semester:    document.getElementById('nc_sem').value.trim(),
    });
    db.saveCourse(newCourse);
    ui.closeModal();
    notify.success(`Course "${name}" created`);
    onSave();
  });
}
