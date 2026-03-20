/**
 * AttendanceIQ - Utility Functions
 */

'use strict';

window.AIQ = window.AIQ || {};

window.AIQ.utils = {
  /** Format date as 'Mon, 20 Mar 2025' */
  formatDate(dateStr) {
    if (!dateStr) return '—';
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-GB', { weekday:'short', day:'numeric', month:'short', year:'numeric' });
  },

  /** Format date short: '20 Mar' */
  formatDateShort(dateStr) {
    if (!dateStr) return '—';
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-GB', { day:'numeric', month:'short' });
  },

  /** Today's date string 'YYYY-MM-DD' */
  today() {
    return new Date().toISOString().split('T')[0];
  },

  /** Format time ago */
  timeAgo(isoStr) {
    const diff = Date.now() - new Date(isoStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1)  return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24)  return `${hrs}h ago`;
    return `${Math.floor(hrs/24)}d ago`;
  },

  /** Status color map */
  statusColor(status) {
    return { present:'#0ff4c6', absent:'#ff4d6d', late:'#ffb627', excused:'#7b61ff' }[status] || '#8ba0bb';
  },

  /** Render a badge */
  badge(status) {
    const labels = { present:'Present', absent:'Absent', late:'Late', excused:'Excused' };
    return `<span class="badge badge-${status}">${labels[status] || status}</span>`;
  },

  /** Sanitise HTML */
  esc(str) {
    const d = document.createElement('div');
    d.textContent = str;
    return d.innerHTML;
  },

  /** Generate unique temp ID */
  uid() {
    return Math.random().toString(36).slice(2, 10);
  },

  /** Debounce */
  debounce(fn, delay = 300) {
    let t;
    return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), delay); };
  },

  /** Draw a simple donut SVG */
  donutSVG(values, colors, size = 120) {
    const total = values.reduce((a, b) => a + b, 0);
    if (total === 0) return `<svg width="${size}" height="${size}"><circle cx="${size/2}" cy="${size/2}" r="${size/2 - 8}" fill="none" stroke="#1c2f4a" stroke-width="16"/></svg>`;
    const r  = size / 2 - 10;
    const cx = size / 2;
    const cy = size / 2;
    const circ = 2 * Math.PI * r;
    let offset = 0;
    let paths  = '';
    values.forEach((val, i) => {
      if (val === 0) return;
      const pct  = val / total;
      const dash = pct * circ;
      paths += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${colors[i]}" stroke-width="16" stroke-dasharray="${dash} ${circ - dash}" stroke-dashoffset="${-offset}" stroke-linecap="round" style="transition: stroke-dasharray 0.8s ease"/>`;
      offset += dash;
    });
    return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="transform:rotate(-90deg)">${paths}</svg>`;
  },

  /** Draw a bar chart HTML */
  barChart(rows, colorFn) {
    const max = Math.max(...rows.map(r => r.value), 1);
    return `<div class="bar-chart">
      ${rows.map(r => `
        <div class="bar-row">
          <span class="bar-label">${AIQ.utils.esc(r.label)}</span>
          <div class="bar-track">
            <div class="bar-fill" style="width:${Math.round((r.value/max)*100)}%; background:${colorFn ? colorFn(r) : '#0ff4c6'}"></div>
          </div>
          <span class="bar-val">${r.value}%</span>
        </div>`).join('')}
    </div>`;
  },

  /** Render attendance calendar for a student+course */
  attendanceCalendar(records, year, month) {
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = new Date().toISOString().split('T')[0];

    const recordMap = {};
    records.forEach(r => { recordMap[r.date] = r.status; });

    const dayHeaders = ['Su','Mo','Tu','We','Th','Fr','Sa'];
    let html = `<div class="att-calendar-grid">`;
    dayHeaders.forEach(d => { html += `<div class="cal-day-header">${d}</div>`; });

    // Empty cells before first day
    for (let i = 0; i < firstDay; i++) {
      html += `<div class="cal-day empty"></div>`;
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      const status  = recordMap[dateStr];
      const isToday = dateStr === today;
      const cls     = [status || '', isToday ? 'today' : ''].filter(Boolean).join(' ');
      const title   = status ? status.charAt(0).toUpperCase() + status.slice(1) : '';
      html += `<div class="cal-day ${cls}" title="${title}">${d}</div>`;
    }
    html += `</div>`;
    return html;
  },
};
