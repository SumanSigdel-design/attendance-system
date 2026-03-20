/**
 * AttendanceIQ - Profile Page
 */

'use strict';

window.AIQ = window.AIQ || {};
window.AIQ.pages = window.AIQ.pages || {};

window.AIQ.pages.profile = function(panel) {
  const { db, auth, utils, notify } = window.AIQ;
  const user = auth.getCurrentUser();

  function render() {
    const u = db.getUserById(user.id) || user;

    panel.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">👤 My Profile</h1>
          <p class="page-subtitle">Manage your account information</p>
        </div>
      </div>

      <div class="content-grid content-grid-2">
        <!-- Profile card -->
        <div class="card">
          <div style="text-align:center;padding:20px 0 10px">
            <div class="user-avatar" style="width:80px;height:80px;font-size:1.6rem;margin:0 auto 14px">${u.getInitials ? u.getInitials() : u.avatar}</div>
            <div style="font-size:1.2rem;font-weight:700">${utils.esc(u.name)}</div>
            <div style="font-size:0.85rem;color:var(--text-muted);margin:4px 0 10px">${utils.esc(u.email)}</div>
            <span class="badge badge-${u.role}">${u.getRoleLabel ? u.getRoleLabel() : u.role}</span>
          </div>
          <div style="margin-top:16px">
            ${[
              ['Username', u.username],
              ['Department', u.department || '—'],
              ['Phone', u.phone || '—'],
              ['Member Since', utils.formatDate(u.createdAt)],
            ].map(([k,v]) => `
              <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--border);font-size:0.875rem">
                <span style="color:var(--text-muted)">${k}</span>
                <span style="font-weight:500">${utils.esc(String(v))}</span>
              </div>`).join('')}
          </div>
        </div>

        <!-- Edit profile form -->
        <div class="card">
          <div class="card-header"><div class="card-title">✏️ Edit Profile</div></div>
          <div class="form-group"><label>Full Name</label><input type="text" id="p_name" value="${utils.esc(u.name)}"/></div>
          <div class="form-group"><label>Email Address</label><input type="email" id="p_email" value="${utils.esc(u.email)}"/></div>
          <div class="form-group"><label>Phone Number</label><input type="tel" id="p_phone" value="${utils.esc(u.phone||'')}"/></div>
          <div class="form-group"><label>Department</label><input type="text" id="p_dept" value="${utils.esc(u.department||'')}"/></div>
          <button class="btn btn-primary" id="saveProfileBtn" style="width:100%;margin-top:4px">Save Changes</button>

          <hr style="border:none;border-top:1px solid var(--border);margin:20px 0"/>

          <div class="card-header" style="margin-bottom:12px"><div class="card-title">🔒 Change Password</div></div>
          <div class="form-group"><label>Current Password</label><input type="password" id="p_curr_pass" placeholder="Enter current password"/></div>
          <div class="form-group"><label>New Password</label><input type="password" id="p_new_pass" placeholder="Enter new password (min 6 chars)"/></div>
          <div class="form-group"><label>Confirm Password</label><input type="password" id="p_conf_pass" placeholder="Confirm new password"/></div>
          <button class="btn btn-secondary" id="changePassBtn" style="width:100%">Update Password</button>
        </div>
      </div>
    `;

    // Save profile
    document.getElementById('saveProfileBtn').addEventListener('click', () => {
      const updated = db.getUserById(u.id);
      if (!updated) return;
      updated.name       = document.getElementById('p_name').value.trim() || updated.name;
      updated.email      = document.getElementById('p_email').value.trim() || updated.email;
      updated.phone      = document.getElementById('p_phone').value.trim();
      updated.department = document.getElementById('p_dept').value.trim();
      updated.avatar     = updated.name.split(' ').map(n=>n[0]).join('').toUpperCase().slice(0,2);
      db.saveUser(updated);

      // Update topbar avatar
      document.getElementById('sidebarAvatar').textContent = updated.avatar;
      document.getElementById('sidebarName').textContent   = updated.name;

      notify.success('Profile updated successfully');
      render();
    });

    // Change password
    document.getElementById('changePassBtn').addEventListener('click', () => {
      const curr = document.getElementById('p_curr_pass').value;
      const nw   = document.getElementById('p_new_pass').value;
      const conf = document.getElementById('p_conf_pass').value;
      const upd  = db.getUserById(u.id);

      if (!upd || upd.password !== curr) { notify.error('Current password is incorrect'); return; }
      if (nw.length < 6) { notify.warn('New password must be at least 6 characters'); return; }
      if (nw !== conf)   { notify.error('Passwords do not match'); return; }

      upd.password = nw;
      db.saveUser(upd);
      notify.success('Password changed successfully');
      document.getElementById('p_curr_pass').value = '';
      document.getElementById('p_new_pass').value  = '';
      document.getElementById('p_conf_pass').value = '';
    });
  }

  render();
};
