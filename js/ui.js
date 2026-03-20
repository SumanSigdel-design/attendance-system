/**
 * AttendanceIQ - UI Controller (OOP)
 * ====================================
 * Handles sidebar navigation, page routing, modal management.
 */

'use strict';

class UIController {
  constructor() {
    this._currentPage = null;
    this._pages       = {};
    this._sidebar     = document.getElementById('sidebar');
    this._contentArea = document.getElementById('contentArea');
    this._modalContainer = document.getElementById('modalContainer');
  }

  /** Register a page panel */
  registerPage(id, renderer) {
    this._pages[id] = renderer;
  }

  /** Navigate to a page */
  navigateTo(pageId) {
    // Remove active class from all panels
    this._contentArea.querySelectorAll('.page-panel').forEach(p => p.classList.remove('active'));

    // Update nav
    document.querySelectorAll('.nav-item').forEach(item => {
      item.classList.toggle('active', item.dataset.page === pageId);
    });

    // Update breadcrumb
    const activeNav = document.querySelector(`.nav-item[data-page="${pageId}"]`);
    const pageName  = activeNav ? activeNav.querySelector('.nav-label')?.textContent : pageId;
    document.getElementById('topbarPageName').textContent = pageName || pageId;

    // Render page
    let panel = document.getElementById(`page-${pageId}`);
    if (!panel) {
      panel = document.createElement('div');
      panel.id        = `page-${pageId}`;
      panel.className = 'page-panel fade-in';
      this._contentArea.appendChild(panel);
    }

    if (this._pages[pageId]) {
      this._pages[pageId](panel);
    }

    panel.classList.add('active');
    this._currentPage = pageId;

    // Scroll to top
    this._contentArea.scrollTop = 0;
  }

  /** Toggle sidebar collapse */
  toggleSidebar() {
    this._sidebar.classList.toggle('collapsed');
    localStorage.setItem('aiq_sidebar_collapsed', this._sidebar.classList.contains('collapsed'));
  }

  /** Restore sidebar state */
  restoreSidebar() {
    if (localStorage.getItem('aiq_sidebar_collapsed') === 'true') {
      this._sidebar.classList.add('collapsed');
    }
  }

  /** Build navigation based on role */
  buildNav(role) {
    const navConfig = {
      admin: [
        { section: 'Overview', items: [
          { id:'home',      label:'Dashboard',   icon:'📊' },
          { id:'reports',   label:'Reports',     icon:'📈' },
        ]},
        { section: 'Management', items: [
          { id:'attendance', label:'Attendance',  icon:'📋' },
          { id:'students',   label:'Students',    icon:'👥' },
          { id:'courses',    label:'Courses',     icon:'📚' },
        ]},
        { section: 'Account', items: [
          { id:'profile', label:'My Profile', icon:'👤' },
        ]},
      ],
      lecturer: [
        { section: 'Overview', items: [
          { id:'home',      label:'Dashboard',   icon:'📊' },
        ]},
        { section: 'Teaching', items: [
          { id:'attendance', label:'Mark Attendance', icon:'📋' },
          { id:'students',   label:'My Students',     icon:'👥' },
          { id:'courses',    label:'My Courses',      icon:'📚' },
          { id:'reports',    label:'Reports',         icon:'📈' },
        ]},
        { section: 'Account', items: [
          { id:'profile', label:'My Profile', icon:'👤' },
        ]},
      ],
      student: [
        { section: 'My Portal', items: [
          { id:'home',       label:'Dashboard',      icon:'📊' },
          { id:'attendance', label:'My Attendance',  icon:'📋' },
          { id:'courses',    label:'My Courses',     icon:'📚' },
          { id:'reports',    label:'My Report',      icon:'📈' },
          { id:'profile',    label:'My Profile',     icon:'👤' },
        ]},
      ],
    };

    const nav     = document.getElementById('sidebarNav');
    const configs = navConfig[role] || navConfig.student;
    nav.innerHTML = configs.map(section => `
      <div class="nav-section">
        <div class="nav-section-label">${section.section}</div>
        ${section.items.map(item => `
          <div class="nav-item" data-page="${item.id}" data-tooltip="${item.label}" role="button" tabindex="0">
            <span class="nav-icon">${item.icon}</span>
            <span class="nav-label">${item.label}</span>
            ${item.badge ? `<span class="nav-badge">${item.badge}</span>` : ''}
          </div>
        `).join('')}
      </div>
    `).join('');

    // Bind click events
    nav.querySelectorAll('.nav-item').forEach(item => {
      item.addEventListener('click', () => this.navigateTo(item.dataset.page));
      item.addEventListener('keydown', e => { if (e.key === 'Enter') this.navigateTo(item.dataset.page); });
    });
  }

  /** Show a modal */
  showModal({ title, body, footer, onClose, maxWidth = '540px' }) {
    this._modalContainer.innerHTML = `
      <div class="modal-overlay" id="activeModal">
        <div class="modal" style="max-width:${maxWidth}">
          <div class="modal-header">
            <h3 class="modal-title">${title}</h3>
            <button class="modal-close" id="modalCloseBtn">✕</button>
          </div>
          <div class="modal-body">${body}</div>
          ${footer ? `<div class="modal-footer">${footer}</div>` : ''}
        </div>
      </div>
    `;
    document.getElementById('modalCloseBtn').addEventListener('click', () => this.closeModal(onClose));
    document.getElementById('activeModal').addEventListener('click', (e) => {
      if (e.target.id === 'activeModal') this.closeModal(onClose);
    });
  }

  /** Close the active modal */
  closeModal(callback) {
    const overlay = document.getElementById('activeModal');
    if (overlay) {
      overlay.style.opacity = '0';
      overlay.style.transition = '0.2s ease';
      setTimeout(() => { overlay.remove(); if (callback) callback(); }, 200);
    }
  }

  /** Confirm dialog */
  confirm({ title, message, confirmLabel = 'Confirm', danger = false, onConfirm }) {
    this.showModal({
      title,
      body: `<p style="color:var(--text-secondary);line-height:1.7">${message}</p>`,
      footer: `
        <button class="btn btn-ghost" id="confirmCancel">Cancel</button>
        <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" id="confirmOk">${confirmLabel}</button>
      `,
    });
    document.getElementById('confirmCancel').addEventListener('click', () => this.closeModal());
    document.getElementById('confirmOk').addEventListener('click', () => {
      this.closeModal();
      if (onConfirm) onConfirm();
    });
  }
}

window.AIQ = window.AIQ || {};
window.AIQ.ui = new UIController();
