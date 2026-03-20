/**
 * AttendanceIQ - Login Controller
 */

'use strict';

(function () {
  const { auth, notify } = window.AIQ;

  // If already logged in, redirect
  if (auth.isAuthenticated()) {
    window.location.href = 'dashboard.html';
  }

  // Elements
  const form        = document.getElementById('loginForm');
  const usernameEl  = document.getElementById('username');
  const passwordEl  = document.getElementById('password');
  const togglePass  = document.getElementById('togglePass');
  const loginBtn    = document.getElementById('loginBtn');
  const roleTabs    = document.querySelectorAll('.role-tab');
  let selectedRole  = 'admin';

  // ── Role Tab Selection ──
  roleTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      roleTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      selectedRole = tab.dataset.role;

      // Auto-fill demo credentials
      const creds = { admin: ['admin','admin123'], lecturer: ['lecturer','lec123'], student: ['student','stu123'] };
      if (creds[selectedRole]) {
        usernameEl.value = creds[selectedRole][0];
        passwordEl.value = creds[selectedRole][1];
      }
    });
  });

  // ── Toggle password visibility ──
  togglePass.addEventListener('click', () => {
    const isPass = passwordEl.type === 'password';
    passwordEl.type = isPass ? 'text' : 'password';
    togglePass.querySelector('svg').style.opacity = isPass ? '0.5' : '1';
  });

  // ── Form submit ──
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearErrors();

    const username = usernameEl.value.trim();
    const password = passwordEl.value;

    // Validation
    let valid = true;
    if (!username) { showError('usernameError', 'Username is required'); valid = false; }
    if (!password) { showError('passwordError', 'Password is required'); valid = false; }
    if (!valid) return;

    // Show loader
    setLoading(true);
    await sleep(600); // Simulated network delay

    const user = auth.login(username, password, selectedRole);

    if (!user) {
      setLoading(false);
      form.classList.add('shake');
      setTimeout(() => form.classList.remove('shake'), 400);

      // Better error messaging
      const userExists = window.AIQ.db.getUserByUsername(username);
      if (!userExists) {
        showError('usernameError', 'No account found with this username');
      } else if (userExists.role !== selectedRole) {
        showError('usernameError', `This account is a ${userExists.role}, not ${selectedRole}`);
      } else {
        showError('passwordError', 'Incorrect password');
      }
      return;
    }

    // Success
    notify.success(`Welcome back, ${user.name.split(' ')[0]}!`);
    setTimeout(() => {
      window.location.href = 'pages/dashboard.html';
    }, 600);
  });

  function showError(elId, msg) {
    document.getElementById(elId).textContent = msg;
  }

  function clearErrors() {
    document.querySelectorAll('.field-error').forEach(el => el.textContent = '');
  }

  function setLoading(state) {
    loginBtn.querySelector('.btn-text').hidden = state;
    loginBtn.querySelector('.btn-loader').hidden = !state;
    loginBtn.disabled = state;
  }

  function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
})();
