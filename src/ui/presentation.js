import { appData } from '../state/workspace.js';
import { renderIcons } from './icons.js';

export function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function fmtCurrencyM(val) {
  const sym = appData.settings?.currencySymbol || '£';
  const n = Number(val) || 0;
  return `${sym}${n.toFixed(1)}m`;
}

export function fmtMoney(val) {
  const sym = appData.settings?.currencySymbol || '£';
  return sym + Number(val || 0).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// Toast Notifications
export function showToast(message, type = 'success') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const styles = {
    success: 'bg-slate-900 text-white border-slate-800',
    warning: 'bg-amber-600 text-white border-amber-700',
    error: 'bg-rose-600 text-white border-rose-700',
    info: 'bg-brand-600 text-white border-brand-700',
  };
  const icons = { success: 'check-circle-2', warning: 'alert-circle', error: 'x-circle', info: 'info' };
  const el = document.createElement('div');
  el.className = `pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-lg text-xs font-medium transition-all duration-300 translate-y-2 opacity-0 ${styles[type] || styles.success}`;
  el.innerHTML = `<i data-lucide="${icons[type] || 'check-circle-2'}" class="w-4 h-4 shrink-0"></i><span>${escHtml(message)}</span>`;
  container.appendChild(el);
  renderIcons();
  requestAnimationFrame(() => {
    el.classList.remove('translate-y-2', 'opacity-0');
  });
  setTimeout(() => {
    el.classList.add('opacity-0', 'translate-y-2');
    setTimeout(() => el.remove(), 300);
  }, 3200);
}

// Floating Dark Tooltip Helpers
const tooltipEl = document.getElementById('vestraTooltip');
export function showTooltip(html, clientX, clientY) {
  if (!tooltipEl) return;
  tooltipEl.innerHTML = html;
  tooltipEl.classList.add('visible');
  const pad = 14;
  const rect = tooltipEl.getBoundingClientRect();
  let left = clientX + 16;
  let top = clientY - rect.height / 2;
  if (left + rect.width + pad > window.innerWidth) left = clientX - rect.width - 16;
  if (top < pad) top = pad;
  if (top + rect.height + pad > window.innerHeight) top = window.innerHeight - rect.height - pad;
  tooltipEl.style.left = `${left}px`;
  tooltipEl.style.top = `${top}px`;
}
export function hideTooltip() {
  if (tooltipEl) tooltipEl.classList.remove('visible');
}

// Count-up Animation for KPI Values
export function animateCountUp(el, target, prefix = '', suffix = '', decimals = 0) {
  if (!el) return;
  const duration = 520;
  const startTime = performance.now();
  const startVal = 0;
  function frame(now) {
    const progress = Math.min((now - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = startVal + (target - startVal) * eased;
    el.textContent = `${prefix}${decimals > 0 ? current.toFixed(decimals) : Math.round(current)}${suffix}`;
    if (progress < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

export function renderPagination(containerId, total, page, pageSize, onPage, onSize) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);

  let pageBtns = '';
  for (let i = 1; i <= totalPages; i++) {
    pageBtns += `<button type="button" data-pg="${i}" class="w-8 h-8 rounded-lg text-xs font-semibold transition-colors ${i === page ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100'}">${i}</button>`;
  }

  el.innerHTML = `
    <div class="flex items-center gap-3">
      <span>Showing <strong class="text-slate-800">${from}–${to}</strong> of <strong class="text-slate-800">${total}</strong> records</span>
      <select class="pg-size h-8 px-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none">
        ${[5, 6, 10, 20].map((s) => `<option value="${s}" ${s === pageSize ? 'selected' : ''}>${s} / page</option>`).join('')}
      </select>
    </div>
    <div class="flex items-center gap-1">
      <button type="button" data-pg="${Math.max(1, page - 1)}" ${page <= 1 ? 'disabled' : ''} class="px-2.5 h-8 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40">Prev</button>
      ${pageBtns}
      <button type="button" data-pg="${Math.min(totalPages, page + 1)}" ${page >= totalPages ? 'disabled' : ''} class="px-2.5 h-8 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40">Next</button>
    </div>
  `;

  el.querySelectorAll('[data-pg]').forEach((btn) => {
    btn.onclick = () => onPage(Number(btn.dataset.pg));
  });
  const sizeSel = el.querySelector('.pg-size');
  if (sizeSel) sizeSel.onchange = (e) => onSize(Number(e.target.value));
}
