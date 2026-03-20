/**
 * AttendanceIQ - Students Page
 */

'use strict';

window.AIQ = window.AIQ || {};
window.AIQ.pages = window.AIQ.pages || {};

window.AIQ.pages.students = function(panel) {
  const { db, auth, ui, utils, notify } = window.AIQ;
  const user  = auth.getCurrentUser();
  const role  = user.role;
  let searchQ = '';
  let filter  = 'all'; // all | at-risk | present | absent

  function getStudents() {
    let students = role === 'lecturer'
      ? db.getCoursesByLecturer(user.id).flatMap(c => c.studentIds).filter((v,i,a)=>a.indexOf(v)===i).map(id => db.getUserById(id)).filter(Boolean)
      : db.getUsersByRole('student');

    if (searchQ) {
      const q = searchQ.toLowerCase();
      students = students.filter(s => s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q) || s.username.toLowerCase().includes(q));
    }

    students = students.map(s => ({ ...s, stats: db.getStudentStats(s.id) }));

    if (filter === 'at-risk') students = students.filter(s => s.stats.attendanceRate < 75);

    return students;
  }

  function render() {
    const students = getStudents();
    panel.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">👥 Students</h1>
          <p class="page-subtitle">${students.length} student${students.length !== 1 ? 's' : ''} shown</p>
        </div>
        <div class="page-actions">
          <div class="search-wrap">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
            <input type="text" class="search-input" id="studentSearch" placeholder="Search students..." value="${utils.esc(searchQ)}"/>
          </div>
          ${role === 'admin' ? `<button class="btn btn-primary" id="addStudentBtn">+ Add Student</button>` : ''}
        </div>
      </div>

      <div class="filter-chips">
        <span class="chip ${filter==='all'?'active':''}" data-filter="all">All Students</span>
        <span class="chip ${filter==='at-risk'?'active':''}" data-filter="at-risk">⚠️ At-Risk (&lt;75%)</span>
      </div>

      <div class="card">
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Student</th>
                <th>Department</th>
                <th>Attendance</th>
                <th>Present</th>
                <th>Absent</th>
                <th>Late</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${students.length === 0 ? `<tr><td colspan="8"><div class="empty-state"><div class="empty-state-icon">👥</div><h3>No Students Found</h3><p>Try adjusting your search or filters.</p></div></td></tr>` :
                students.map(s => {
                  const rate = s.stats.attendanceRate;
                  const rateColor = rate >= 75 ? 'var(--accent)' : rate >= 50 ? 'var(--accent-warn)' : 'var(--accent-danger)';
                  return `
                  <tr>
                    <td>
                      <div style="display:flex;align-items:center;gap:10px">
                        <div class="user-avatar" style="width:34px;height:34px;font-size:0.78rem">${s.avatar || s.name.slice(0,2).toUpperCase()}</div>
                        <div>
                          <div style="font-weight:600">${utils.esc(s.name)}</div>
                          <div style="font-size:0.75rem;color:var(--text-muted)">${utils.esc(s.email)}</div>
                        </div>
                      </div>
                    </td>
                    <td style="color:var(--text-secondary);font-size:0.85rem">${utils.esc(s.department||'—')}</td>
                    <td>
                      <div style="display:flex;align-items:center;gap:8px">
                        <div class="progress-bar-wrap" style="width:80px"><div class="progress-bar-fill" style="width:${rate}%;background:${rateColor}"></div></div>
                        <span style="font-family:var(--font-mono);font-size:0.8rem;font-weight:700;color:${rateColor}">${rate}%</span>
                      </div>
                    </td>
                    <td style="font-family:var(--font-mono);color:var(--accent)">${s.stats.present}</td>
                    <td style="font-family:var(--font-mono);color:var(--accent-danger)">${s.stats.absent}</td>
                    <td style="font-family:var(--font-mono);color:var(--accent-warn)">${s.stats.late}</td>
                    <td>${rate < 75 ? '<span class="badge badge-absent">At Risk</span>' : '<span class="badge badge-present">Good</span>'}</td>
                    <td>
                      <div style="display:flex;gap:6px">
                        <button class="btn btn-ghost btn-sm btn-icon view-student" data-id="${s.id}" title="View Profile">👁</button>
                        ${role === 'admin' ? `<button class="btn btn-ghost btn-sm btn-icon edit-student" data-id="${s.id}" title="Edit">✏️</button>` : ''}
                        ${role === 'admin' ? `<button class="btn btn-danger btn-sm btn-icon del-student" data-id="${s.id}" title="Delete">🗑</button>` : ''}
                      </div>
                    </td>
                  </tr>`;
                }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    // Search
    document.getElementById('studentSearch').addEventListener('input', utils.debounce(e => {
      searchQ = e.target.value; render();
    }));

    // Filter chips
    panel.querySelectorAll('.chip[data-filter]').forEach(chip => {
      chip.addEventListener('click', () => { filter = chip.dataset.filter; render(); });
    });

    // View student
    panel.querySelectorAll('.view-student').forEach(btn => {
      btn.addEventListener('click', () => showStudentProfile(btn.dataset.id, db, ui, utils));
    });

    // Edit
    panel.querySelectorAll('.edit-student').forEach(btn => {
      btn.addEventListener('click', () => showEditStudent(btn.dataset.id, db, ui, notify, render));
    });

    // Delete
    panel.querySelectorAll('.del-student').forEach(btn => {
      btn.addEventListener('click', () => {
        const s = db.getUserById(btn.dataset.id);
        ui.confirm({
          title: 'Delete Student',
          message: `Are you sure you want to delete <strong>${utils.esc(s?.name)}</strong>? This will also remove all their attendance records.`,
          confirmLabel: 'Delete',
          danger: true,
          onConfirm: () => { db.deleteUser(btn.dataset.id); notify.success('Student deleted'); render(); }
        });
      });
    });

    // Add student
    const addBtn = document.getElementById('addStudentBtn');
    if (addBtn) addBtn.addEventListener('click', () => showAddStudent(db, ui, notify, render));
  }

  render();
};

function showStudentProfile(studentId, db, ui, utils) {
  const student = db.getUserById(studentId);
  if (!student) return;
  const stats   = db.getStudentStats(studentId);
  const courses = db.getCoursesByStudent(studentId);

  const rate = stats.attendanceRate;
  ui.showModal({
    title: `👤 ${student.name}`,
    maxWidth: '580px',
    body: `
      <div style="display:flex;align-items:center;gap:16px;margin-bottom:20px">
        <div class="user-avatar" style="width:60px;height:60px;font-size:1.2rem">${student.getInitials()}</div>
        <div>
          <div style="font-size:1.1rem;font-weight:700">${utils.esc(student.name)}</div>
          <div style="font-size:0.85rem;color:var(--text-muted)">${utils.esc(student.email)}</div>
          <div style="margin-top:4px"><span class="badge badge-student">Student</span></div>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:20px">
        <div style="padding:12px;background:var(--bg-raised);border-radius:var(--radius-md)">
          <div style="font-size:0.72rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.06em">Attendance Rate</div>
          <div style="font-size:1.4rem;font-weight:700;color:${rate>=75?'var(--accent)':'var(--accent-danger)'};font-family:var(--font-mono)">${rate}%</div>
          <div class="progress-bar-wrap"><div class="progress-bar-fill" style="width:${rate}%;background:${rate>=75?'#0ff4c6':'#ff4d6d'}"></div></div>
        </div>
        <div style="padding:12px;background:var(--bg-raised);border-radius:var(--radius-md)">
          <div style="font-size:0.72rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.06em">Total Sessions</div>
          <div style="font-size:1.4rem;font-weight:700;font-family:var(--font-mono)">${stats.total}</div>
          <div style="font-size:0.78rem;color:var(--text-muted)">P:${stats.present} A:${stats.absent} L:${stats.late} E:${stats.excused}</div>
        </div>
      </div>
      <div style="font-weight:600;margin-bottom:10px;font-size:0.85rem">Enrolled Courses</div>
      ${courses.map(c => {
        const cs = db.getStudentStats(studentId, c.id);
        return `
          <div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--border)">
            <div style="flex:1;font-size:0.85rem"><strong>${utils.esc(c.code)}</strong> — ${utils.esc(c.name)}</div>
            <span style="font-family:var(--font-mono);font-size:0.8rem;color:${cs.attendanceRate>=75?'var(--accent)':'var(--accent-danger)'}">${cs.attendanceRate}%</span>
          </div>`;
      }).join('') || '<p style="color:var(--text-muted);font-size:0.85rem">Not enrolled in any course.</p>'}
    `
  });
}

function showAddStudent(db, ui, notify, onSave) {
  const courses = db.getAllCourses();
  ui.showModal({
    title: '+ Add Student',
    body: `
      <div class="form-group"><label>Full Name</label><input type="text" id="ns_name" placeholder="e.g. John Smith"/></div>
      <div class="form-group"><label>Username</label><input type="text" id="ns_user" placeholder="e.g. jsmith"/></div>
      <div class="form-group"><label>Email</label><input type="email" id="ns_email" placeholder="student@university.edu"/></div>
      <div class="form-group"><label>Password</label><input type="password" id="ns_pass" value="stu123" placeholder="Password"/></div>
      <div class="form-group"><label>Department</label><input type="text" id="ns_dept" placeholder="e.g. Computer Science"/></div>
      <div class="form-group"><label>Enrol in Courses</label>
        <div style="display:flex;flex-direction:column;gap:6px;max-height:160px;overflow-y:auto;padding:8px;background:var(--bg-raised);border-radius:var(--radius-md)">
          ${courses.map(c => `
            <label style="display:flex;align-items:center;gap:8px;font-size:0.85rem;color:var(--text-secondary);cursor:pointer">
              <input type="checkbox" value="${c.id}" class="ns_course"/>
              ${utils.esc(c.code)} — ${utils.esc(c.name)}
            </label>`).join('')}
        </div>
      </div>
    `,
    footer: `<button class="btn btn-ghost" id="ns_cancel">Cancel</button><button class="btn btn-primary" id="ns_save">Add Student</button>`,
  });

  document.getElementById('ns_cancel').addEventListener('click', () => ui.closeModal());
  document.getElementById('ns_save').addEventListener('click', () => {
    const name = document.getElementById('ns_name').value.trim();
    const username = document.getElementById('ns_user').value.trim();
    const email    = document.getElementById('ns_email').value.trim();
    const password = document.getElementById('ns_pass').value.trim();
    const dept     = document.getElementById('ns_dept').value.trim();

    if (!name || !username || !email || !password) { notify.warn('Please fill all required fields'); return; }
    if (db.getUserByUsername(username)) { notify.error('Username already exists'); return; }

    const newUser = new window.AIQ.User({
      id: db.nextUserId(), username, password, name, role:'student', email, phone:'', department: dept
    });
    db.saveUser(newUser);

    // Enrol in selected courses
    document.querySelectorAll('.ns_course:checked').forEach(cb => {
      const course = db.getCourseById(cb.value);
      if (course) { course.enroll(newUser.id); db.saveCourse(course); }
    });

    ui.closeModal();
    notify.success(`Student "${name}" added successfully`);
    onSave();
  });
}

function showEditStudent(studentId, db, ui, notify, onSave) {
  const s = db.getUserById(studentId);
  if (!s) return;
  ui.showModal({
    title: `✏️ Edit Student`,
    body: `
      <div class="form-group"><label>Full Name</label><input type="text" id="es_name" value="${window.AIQ.utils.esc(s.name)}"/></div>
      <div class="form-group"><label>Email</label><input type="email" id="es_email" value="${window.AIQ.utils.esc(s.email)}"/></div>
      <div class="form-group"><label>Department</label><input type="text" id="es_dept" value="${window.AIQ.utils.esc(s.department||'')}"/></div>
      <div class="form-group"><label>Phone</label><input type="text" id="es_phone" value="${window.AIQ.utils.esc(s.phone||'')}"/></div>
    `,
    footer: `<button class="btn btn-ghost" id="es_cancel">Cancel</button><button class="btn btn-primary" id="es_save">Save Changes</button>`,
  });
  document.getElementById('es_cancel').addEventListener('click', () => ui.closeModal());
  document.getElementById('es_save').addEventListener('click', () => {
    s.name       = document.getElementById('es_name').value.trim() || s.name;
    s.email      = document.getElementById('es_email').value.trim() || s.email;
    s.department = document.getElementById('es_dept').value.trim();
    s.phone      = document.getElementById('es_phone').value.trim();
    s.avatar     = s.name.split(' ').map(n=>n[0]).join('').toUpperCase().slice(0,2);
    db.saveUser(s);
    ui.closeModal();
    notify.success('Student updated');
    onSave();
  });
}
