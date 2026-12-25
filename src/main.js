import '@fontsource-variable/inter';
import './styles/dashboard.css';
import { destroyAllCharts, registerChart } from './dashboard/charts.js';
import { createTenderDashboard } from './dashboard/tenders.js';
import { appData, logActivity, resetState, saveState, ui } from './state/workspace.js';
import { bindAvatarFallbacks, makeAvatarSvg } from './ui/avatars.js';
import { renderIcons } from './ui/icons.js';
import { escHtml, fmtCurrencyM, fmtMoney, hideTooltip, renderPagination, showToast } from './ui/presentation.js';

// ==================== SIDEBAR & TOPBAR SYNC ====================
function renderChrome() {
  const wsNameEl = document.getElementById('sidebarWorkspaceName');
  const wsMetaEl = document.getElementById('sidebarWorkspaceMeta');
  const liveTotal = appData.tenders.filter((t) => t.status === 'Live' || t.status === 'New').length;
  const displayLive = appData.tenders.length === 12 ? 12 : liveTotal;
  if (wsNameEl) wsNameEl.textContent = appData.settings.workspaceName;
  if (wsMetaEl) wsMetaEl.textContent = `Workspace · ${displayLive} live tenders`;

  // Pending tasks badge
  const pendingTasks = appData.tasks.filter((t) => t.status !== 'Approved').length;
  const tasksBadge = document.getElementById('sidebarTasksBadge');
  if (tasksBadge) {
    tasksBadge.textContent = pendingTasks;
    tasksBadge.className = ui.currentView === 'tasks'
      ? 'px-1.5 py-0.5 text-[11px] font-semibold rounded-md bg-white/20 text-white tabular-nums'
      : 'px-1.5 py-0.5 text-[11px] font-semibold rounded-md bg-slate-100 text-slate-600 tabular-nums';
  }

  // Active Nav Pill Styling (1:1 clone of screenshot's solid active pill)
  document.querySelectorAll('#sidebarNav .nav-item').forEach((btn) => {
    const isActive = btn.dataset.nav === ui.currentView;
    if (isActive) {
      btn.className = 'nav-item w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13px] font-semibold bg-brand-600 text-white shadow-sm shadow-brand-600/20 transition-all';
    } else {
      btn.className = 'nav-item w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13px] font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-all';
    }
  });

  // Recent Tenders in Sidebar (Top 4 active)
  const recentContainer = document.getElementById('sidebarRecentTenders');
  if (recentContainer) {
    const recentList = [
      appData.tenders.find((t) => t.id === 'TND-102'),
      appData.tenders.find((t) => t.id === 'TND-101'),
      appData.tenders.find((t) => t.id === 'TND-103'),
      appData.tenders.find((t) => t.id === 'TND-105'),
    ].filter(Boolean);
    const extras = appData.tenders.filter((t) => !recentList.some((r) => r.id === t.id) && (t.status === 'Live' || t.status === 'New'));
    const finalRecent = [...recentList, ...extras].slice(0, 4);

    recentContainer.innerHTML = finalRecent.map((t) => {
      let dotClass = 'bg-brand-500';
      let rightLabel = `${t.dueDays}d`;
      let rightClass = 'text-slate-400';
      if (t.status === 'New') {
        dotClass = 'bg-slate-400';
        rightLabel = 'New';
      } else if (t.dueDays > 0 && t.dueDays <= 14) {
        dotClass = 'bg-accent-600';
        rightClass = 'text-accent-600 font-semibold';
      }
      return `
        <button type="button" data-open-tender="${escHtml(t.id)}" class="w-full flex items-center justify-between px-2.5 py-2 rounded-xl hover:bg-slate-50 transition-colors text-left group">
          <span class="flex items-center gap-2.5 min-w-0">
            <span class="w-1.5 h-1.5 rounded-full ${dotClass} shrink-0"></span>
            <span class="text-[12.5px] font-medium text-slate-700 group-hover:text-slate-900 truncate">${escHtml(t.name)}</span>
          </span>
          <span class="text-[11px] tabular-nums shrink-0 ml-2 ${rightClass}">${escHtml(rightLabel)}</span>
        </button>
      `;
    }).join('');
  }

  // Notifications Dropdown
  renderNotifications();
  // Team Popover
  renderTeamPopover();
}

function renderNotifications() {
  const unread = appData.notifications.filter((n) => !n.read).length;
  const dot = document.getElementById('notifBadgeDot');
  const countEl = document.getElementById('notifUnreadCount');
  const listEl = document.getElementById('notifList');
  if (dot) dot.classList.toggle('hidden', unread === 0);
  if (countEl) countEl.textContent = unread;
  if (!listEl) return;
  if (appData.notifications.length === 0) {
    listEl.innerHTML = `<div class="p-6 text-center text-xs text-slate-400">You're all caught up.</div>`;
    return;
  }
  listEl.innerHTML = appData.notifications.map((n) => `
    <button type="button" data-notif-id="${escHtml(n.id)}" class="w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors flex items-start gap-3 ${n.read ? 'opacity-65' : 'bg-brand-50/30'}">
      <span class="w-2 h-2 rounded-full mt-1.5 shrink-0 ${n.read ? 'bg-slate-300' : 'bg-brand-600'}"></span>
      <div class="min-w-0 flex-1">
        <div class="text-xs font-semibold text-slate-900 leading-snug">${escHtml(n.title)}</div>
        <div class="text-[11.5px] text-slate-500 mt-0.5 leading-snug">${escHtml(n.desc)}</div>
        <div class="text-[10.5px] text-slate-400 mt-1">${escHtml(n.time)}</div>
      </div>
    </button>
  `).join('');
}

function renderTeamPopover() {
  const el = document.getElementById('teamPopoverList');
  if (!el) return;
  el.innerHTML = appData.team.map((m) => `
    <div class="flex items-center gap-2.5 p-2 rounded-xl hover:bg-slate-50">
      <div class="relative shrink-0">
        <img src="${escHtml(m.avatar)}" alt="${escHtml(m.name)}" data-avatar-fallback="${escHtml(m.fallback || 'f1')}" class="w-8 h-8 rounded-full object-cover" />
        <span class="absolute bottom-0 right-0 w-2 h-2 rounded-full ring-2 ring-white ${m.status === 'Online' ? 'bg-emerald-500' : 'bg-amber-400'}"></span>
      </div>
      <div class="min-w-0 flex-1">
        <div class="text-xs font-semibold text-slate-900 truncate">${escHtml(m.name)}</div>
        <div class="text-[11px] text-slate-500 truncate">${escHtml(m.role)}</div>
      </div>
    </div>
  `).join('');
}

// ==================== VIEW 2: TASKS AND APPROVALS ====================
function renderTasksView() {
  const root = document.getElementById('viewRoot');
  if (!root) return;
  const pending = appData.tasks.filter((t) => t.status === 'Pending Approval').length;
  const review = appData.tasks.filter((t) => t.status === 'In Review').length;
  const approved = appData.tasks.filter((t) => t.status === 'Approved').length;
  const highPrio = appData.tasks.filter((t) => t.priority === 'High' && t.status !== 'Approved').length;

  root.innerHTML = `
    <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5 animate-stagger">
      <div>
        <div class="text-[12px] text-slate-500 font-medium">${escHtml(appData.settings.workspaceName)} · Workspace</div>
        <h1 class="text-[22px] sm:text-[24px] font-bold tracking-tight text-slate-900 mt-0.5">Tasks and approvals</h1>
      </div>
      <button id="btnAddTask" type="button" class="h-9 px-4 rounded-full bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold flex items-center gap-1.5 self-start sm:self-auto shadow-xs">
        <i data-lucide="plus" class="w-4 h-4"></i> New approval task
      </button>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-5">
      <div class="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div class="saas-card p-4 animate-stagger delay-1">
          <div class="text-xs font-medium text-slate-500">Pending Approval</div>
          <div class="text-2xl font-bold text-slate-900 mt-2 tabular-nums">${pending}</div>
          <div class="text-[11px] text-accent-700 font-medium mt-1">Action required</div>
        </div>
        <div class="saas-card p-4 animate-stagger delay-2">
          <div class="text-xs font-medium text-slate-500">In Review</div>
          <div class="text-2xl font-bold text-slate-900 mt-2 tabular-nums">${review}</div>
          <div class="text-[11px] text-brand-600 font-medium mt-1">Commercial check</div>
        </div>
        <div class="saas-card p-4 animate-stagger delay-3">
          <div class="text-xs font-medium text-slate-500">Approved</div>
          <div class="text-2xl font-bold text-slate-900 mt-2 tabular-nums">${approved}</div>
          <div class="text-[11px] text-emerald-600 font-medium mt-1">Ready for bid</div>
        </div>
        <div class="saas-card p-4 animate-stagger delay-4">
          <div class="text-xs font-medium text-slate-500">High Priority</div>
          <div class="text-2xl font-bold text-slate-900 mt-2 tabular-nums">${highPrio}</div>
          <div class="text-[11px] text-rose-600 font-medium mt-1">Due this week</div>
        </div>
      </div>
      <div class="lg:col-span-4 saas-card p-4 animate-stagger delay-4">
        <div class="text-xs font-semibold text-slate-800 mb-2">Approval Status Breakdown</div>
        <div class="relative h-24"><canvas id="chartTasksStatus"></canvas></div>
      </div>
    </div>

    <div class="saas-card overflow-hidden animate-stagger delay-5">
      <div class="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
        <div class="flex flex-wrap items-center gap-2">
          <div class="relative">
            <i data-lucide="search" class="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"></i>
            <input id="tasksSearch" type="text" value="${escHtml(ui.tasksTable.search)}" placeholder="Search tasks or tenders..." class="h-9 pl-8 pr-3 w-56 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:border-brand-500 focus:outline-none" />
          </div>
          <select id="tasksStatusFilter" class="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none">
            ${['All', 'Pending Approval', 'In Review', 'Approved'].map((s) => `<option value="${s}" ${ui.tasksTable.status === s ? 'selected' : ''}>Status: ${s}</option>`).join('')}
          </select>
          <select id="tasksPrioFilter" class="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none">
            ${['All', 'High', 'Medium', 'Low'].map((p) => `<option value="${p}" ${ui.tasksTable.priority === p ? 'selected' : ''}>Priority: ${p}</option>`).join('')}
          </select>
        </div>
        <div id="tasksBulkActions" class="hidden items-center gap-2">
          <button id="btnBulkApproveTasks" type="button" class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold">Approve selected</button>
          <button id="btnBulkDeleteTasks" type="button" class="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold">Delete selected</button>
        </div>
      </div>
      <div class="overflow-x-auto custom-scrollbar">
        <table class="w-full text-left border-collapse min-w-[720px]">
          <thead>
            <tr class="border-b border-slate-100 bg-slate-50/60 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th class="py-3 pl-5 pr-2 w-10"><input id="tasksSelectAll" type="checkbox" class="rounded border-slate-300 text-brand-600 cursor-pointer" /></th>
              <th class="py-3 px-3 cursor-pointer" data-sort-tasks="title">Task / Sign-off</th>
              <th class="py-3 px-3 cursor-pointer" data-sort-tasks="tender">Linked Tender</th>
              <th class="py-3 px-3 cursor-pointer" data-sort-tasks="assignee">Assignee</th>
              <th class="py-3 px-3 cursor-pointer" data-sort-tasks="priority">Priority</th>
              <th class="py-3 px-3 cursor-pointer" data-sort-tasks="dueDate">Due Date</th>
              <th class="py-3 px-3 cursor-pointer" data-sort-tasks="status">Status</th>
              <th class="py-3 pl-3 pr-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody id="tasksTableBody" class="divide-y divide-slate-100 text-[13px]"></tbody>
        </table>
      </div>
      <div id="tasksPagination" class="px-5 py-3.5 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500"></div>
    </div>
  `;

  renderIcons();

  // Mini Status Bar Chart
  const canvas = document.getElementById('chartTasksStatus');
  if (canvas) {
    registerChart('tasksStatus', canvas, {
      type: 'bar',
      data: {
        labels: ['Pending', 'In Review', 'Approved'],
        datasets: [{ data: [pending, review, approved], backgroundColor: ['#D97706', '#4F46E5', '#10B981'], borderRadius: 6, barThickness: 18 }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { x: { display: false, beginAtZero: true }, y: { grid: { display: false }, border: { display: false }, ticks: { font: { size: 11 }, color: '#475569' } } }
      }
    });
  }

  renderTasksTable();

  document.getElementById('btnAddTask').onclick = () => openTaskModal(null);
  document.getElementById('tasksSearch').oninput = (e) => { ui.tasksTable.search = e.target.value; ui.tasksTable.page = 1; renderTasksTable(); };
  document.getElementById('tasksStatusFilter').onchange = (e) => { ui.tasksTable.status = e.target.value; ui.tasksTable.page = 1; renderTasksTable(); };
  document.getElementById('tasksPrioFilter').onchange = (e) => { ui.tasksTable.priority = e.target.value; ui.tasksTable.page = 1; renderTasksTable(); };
  document.querySelectorAll('[data-sort-tasks]').forEach((th) => {
    th.onclick = () => {
      const k = th.dataset.sortTasks;
      ui.tasksTable.sortDir = ui.tasksTable.sortKey === k && ui.tasksTable.sortDir === 'asc' ? 'desc' : 'asc';
      ui.tasksTable.sortKey = k;
      renderTasksTable();
    };
  });
  document.getElementById('tasksSelectAll').onchange = (e) => {
    document.querySelectorAll('[data-select-task]').forEach((cb) => {
      if (e.target.checked) ui.tasksTable.selected.add(cb.dataset.selectTask); else ui.tasksTable.selected.delete(cb.dataset.selectTask);
    });
    renderTasksTable();
  };
  document.getElementById('btnBulkApproveTasks').onclick = () => {
    const ids = Array.from(ui.tasksTable.selected);
    appData.tasks.forEach((t) => { if (ids.includes(t.id)) t.status = 'Approved'; });
    ui.tasksTable.selected.clear();
    logActivity(`Bulk approved ${ids.length} tasks`, 'Tasks and approvals', 'Approval', ids.join(', '));
    saveState(); renderChrome(); renderTasksView(); showToast(`Approved ${ids.length} task(s)`);
  };
  document.getElementById('btnBulkDeleteTasks').onclick = () => {
    const ids = Array.from(ui.tasksTable.selected);
    openConfirmDialog('Delete Tasks', `Delete ${ids.length} selected task(s)?`, () => {
      appData.tasks = appData.tasks.filter((t) => !ids.includes(t.id));
      ui.tasksTable.selected.clear();
      saveState(); renderChrome(); renderTasksView(); showToast(`Deleted ${ids.length} task(s)`, 'warning');
    });
  };
}

function renderTasksTable() {
  const st = ui.tasksTable;
  let rows = appData.tasks.filter((t) => {
    if (st.status !== 'All' && t.status !== st.status) return false;
    if (st.priority !== 'All' && t.priority !== st.priority) return false;
    if (st.search && !`${t.title} ${t.tender} ${t.assignee}`.toLowerCase().includes(st.search.toLowerCase())) return false;
    return true;
  });
  rows.sort((a, b) => {
    const cmp = String(a[st.sortKey] || '').localeCompare(String(b[st.sortKey] || ''));
    return st.sortDir === 'asc' ? cmp : -cmp;
  });

  const bulkEl = document.getElementById('tasksBulkActions');
  if (bulkEl) {
    bulkEl.classList.toggle('hidden', st.selected.size === 0);
    bulkEl.classList.toggle('flex', st.selected.size > 0);
  }

  const start = (st.page - 1) * st.pageSize;
  const paged = rows.slice(start, start + st.pageSize);
  const tbody = document.getElementById('tasksTableBody');
  if (!tbody) return;

  if (!paged.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="py-10 text-center text-xs text-slate-400">No tasks match your filters. <button type="button" id="btnResetTasks" class="ml-2 text-brand-600 font-semibold underline">Reset</button></td></tr>`;
    const r = document.getElementById('btnResetTasks');
    if (r) r.onclick = () => { st.search = ''; st.status = 'All'; st.priority = 'All'; renderTasksView(); };
  } else {
    const prioBadge = { High: 'bg-rose-50 text-rose-700', Medium: 'bg-amber-50 text-amber-700', Low: 'bg-slate-100 text-slate-600' };
    const stBadge = { 'Pending Approval': 'bg-accent-50 text-accent-700 border-accent-200', 'In Review': 'bg-brand-50 text-brand-700 border-brand-200', Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    tbody.innerHTML = paged.map((t) => `
      <tr class="hover:bg-slate-50 transition-colors">
        <td class="py-3 pl-5 pr-2"><input type="checkbox" data-select-task="${escHtml(t.id)}" ${st.selected.has(t.id) ? 'checked' : ''} class="rounded border-slate-300 text-brand-600 cursor-pointer" /></td>
        <td class="py-3 px-3 font-semibold text-slate-900">${escHtml(t.title)}<div class="text-[11px] font-normal text-slate-400">${escHtml(t.id)}</div></td>
        <td class="py-3 px-3 text-xs text-slate-600">${escHtml(t.tender)}</td>
        <td class="py-3 px-3 text-xs text-slate-700">${escHtml(t.assignee)}</td>
        <td class="py-3 px-3"><span class="px-2 py-0.5 rounded-md text-[11px] font-semibold ${prioBadge[t.priority] || ''}">${escHtml(t.priority)}</span></td>
        <td class="py-3 px-3 text-xs text-slate-500 tabular-nums">${escHtml(t.dueDate)}</td>
        <td class="py-3 px-3"><button type="button" data-toggle-task="${escHtml(t.id)}" class="px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${stBadge[t.status] || ''}">${escHtml(t.status)}</button></td>
        <td class="py-3 pl-3 pr-5 text-right whitespace-nowrap">
          <button type="button" data-edit-task="${escHtml(t.id)}" class="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100"><i data-lucide="pencil" class="w-4 h-4"></i></button>
          <button type="button" data-del-task="${escHtml(t.id)}" class="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
        </td>
      </tr>
    `).join('');
    renderIcons();

    tbody.onclick = (e) => {
      const cb = e.target.closest('[data-select-task]');
      if (cb) { if (cb.checked) st.selected.add(cb.dataset.selectTask); else st.selected.delete(cb.dataset.selectTask); renderTasksTable(); return; }
      const tog = e.target.closest('[data-toggle-task]');
      if (tog) {
        const item = appData.tasks.find((x) => x.id === tog.dataset.toggleTask);
        if (item) {
          const order = ['Pending Approval', 'In Review', 'Approved'];
          item.status = order[(order.indexOf(item.status) + 1) % order.length];
          logActivity(`Updated task status to ${item.status}`, item.title, 'Approval', item.tender);
          saveState(); renderChrome(); renderTasksView(); showToast(`Task marked "${item.status}"`);
        }
        return;
      }
      const ed = e.target.closest('[data-edit-task]');
      if (ed) { openTaskModal(ed.dataset.editTask); return; }
      const dl = e.target.closest('[data-del-task]');
      if (dl) {
        const item = appData.tasks.find((x) => x.id === dl.dataset.delTask);
        if (item) openConfirmDialog('Delete Task', `Delete "${item.title}"?`, () => {
          appData.tasks = appData.tasks.filter((x) => x.id !== item.id);
          saveState(); renderChrome(); renderTasksView(); showToast('Task deleted', 'warning');
        });
      }
    };
  }

  renderPagination('tasksPagination', rows.length, st.page, st.pageSize, (p) => { st.page = p; renderTasksTable(); }, (s) => { st.pageSize = s; st.page = 1; renderTasksTable(); });
}

// ==================== VIEW 3: RATE LIBRARY ====================
function renderRateLibraryView() {
  const root = document.getElementById('viewRoot');
  if (!root) return;
  const avgRate = appData.rates.length ? appData.rates.reduce((a, r) => a + Number(r.rate), 0) / appData.rates.length : 0;

  root.innerHTML = `
    <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5 animate-stagger">
      <div>
        <div class="text-[12px] text-slate-500 font-medium">${escHtml(appData.settings.workspaceName)} · Workspace</div>
        <h1 class="text-[22px] sm:text-[24px] font-bold tracking-tight text-slate-900 mt-0.5">Rate library</h1>
      </div>
      <button id="btnAddRate" type="button" class="h-9 px-4 rounded-full bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold flex items-center gap-1.5 self-start sm:self-auto">
        <i data-lucide="plus" class="w-4 h-4"></i> Add unit rate
      </button>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-5">
      <div class="lg:col-span-4 grid grid-cols-2 gap-3.5">
        <div class="saas-card p-4 animate-stagger delay-1">
          <div class="text-xs text-slate-500">Active Rates</div>
          <div class="text-2xl font-bold text-slate-900 mt-2 tabular-nums">${appData.rates.length}</div>
          <div class="text-[11px] text-brand-600 mt-1">BCIS Q4 Indexed</div>
        </div>
        <div class="saas-card p-4 animate-stagger delay-2">
          <div class="text-xs text-slate-500">Avg Benchmark</div>
          <div class="text-2xl font-bold text-slate-900 mt-2 tabular-nums">${fmtMoney(avgRate)}</div>
          <div class="text-[11px] text-emerald-600 mt-1">Verified quotes</div>
        </div>
      </div>
      <div class="lg:col-span-8 saas-card p-4 animate-stagger delay-3">
        <div class="flex items-center justify-between mb-2">
          <span class="text-xs font-semibold text-slate-800">Yorkshire Construction Tender Price Index (Last 6 Quarters)</span>
          <span class="text-[11px] font-semibold text-brand-600 bg-brand-50 px-2 py-0.5 rounded-full">+1.9% YoY</span>
        </div>
        <div class="relative h-28"><canvas id="chartRateIndex"></canvas></div>
      </div>
    </div>

    <div class="saas-card overflow-hidden animate-stagger delay-4">
      <div class="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
        <div class="flex flex-wrap items-center gap-2">
          <div class="relative">
            <i data-lucide="search" class="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"></i>
            <input id="ratesSearch" type="text" value="${escHtml(ui.ratesTable.search)}" placeholder="Search code, item, supplier..." class="h-9 pl-8 pr-3 w-60 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:border-brand-500 focus:outline-none" />
          </div>
          <select id="ratesCatFilter" class="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none">
            ${['All', 'Substructure', 'Superstructure', 'Envelope', 'MEP', 'Finishes', 'External Works'].map((c) => `<option value="${c}" ${ui.ratesTable.category === c ? 'selected' : ''}>Trade: ${c}</option>`).join('')}
          </select>
        </div>
        <button id="btnBulkDelRates" type="button" class="hidden px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold">Delete selected</button>
      </div>
      <div class="overflow-x-auto custom-scrollbar">
        <table class="w-full text-left border-collapse min-w-[740px]">
          <thead>
            <tr class="border-b border-slate-100 bg-slate-50/60 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th class="py-3 pl-5 pr-2 w-10"><input id="ratesSelectAll" type="checkbox" class="rounded border-slate-300 text-brand-600 cursor-pointer" /></th>
              <th class="py-3 px-3 cursor-pointer" data-sort-rates="code">Code</th>
              <th class="py-3 px-3 cursor-pointer" data-sort-rates="item">Description</th>
              <th class="py-3 px-3 cursor-pointer" data-sort-rates="category">Trade</th>
              <th class="py-3 px-3">Unit</th>
              <th class="py-3 px-3 text-right cursor-pointer" data-sort-rates="rate">Unit Rate</th>
              <th class="py-3 px-3 cursor-pointer" data-sort-rates="supplier">Supplier</th>
              <th class="py-3 pl-3 pr-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody id="ratesTableBody" class="divide-y divide-slate-100 text-[13px]"></tbody>
        </table>
      </div>
      <div id="ratesPagination" class="px-5 py-3.5 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500"></div>
    </div>
  `;
  renderIcons();

  const canvas = document.getElementById('chartRateIndex');
  if (canvas) {
    registerChart('rateIndex', canvas, {
      type: 'line',
      data: {
        labels: ['Q3 25', 'Q4 25', 'Q1 26', 'Q2 26', 'Q3 26', 'Q4 26'],
        datasets: [{ label: 'Cost Index', data: [108.4, 109.2, 110.1, 110.8, 111.5, 112.1], borderColor: '#4F46E5', backgroundColor: 'rgba(79,70,229,0.1)', fill: true, tension: 0.35, pointRadius: 3.5, pointBackgroundColor: '#4F46E5' }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { x: { grid: { display: false }, border: { display: false }, ticks: { font: { size: 10.5 }, color: '#94A3B8' } }, y: { grid: { color: '#F1F5F9' }, border: { display: false }, ticks: { font: { size: 10.5 }, color: '#94A3B8' } } }
      }
    });
  }

  renderRatesTable();
  document.getElementById('btnAddRate').onclick = () => openRateModal(null);
  document.getElementById('ratesSearch').oninput = (e) => { ui.ratesTable.search = e.target.value; ui.ratesTable.page = 1; renderRatesTable(); };
  document.getElementById('ratesCatFilter').onchange = (e) => { ui.ratesTable.category = e.target.value; ui.ratesTable.page = 1; renderRatesTable(); };
  document.querySelectorAll('[data-sort-rates]').forEach((th) => {
    th.onclick = () => {
      const k = th.dataset.sortRates;
      ui.ratesTable.sortDir = ui.ratesTable.sortKey === k && ui.ratesTable.sortDir === 'asc' ? 'desc' : 'asc';
      ui.ratesTable.sortKey = k;
      renderRatesTable();
    };
  });
  document.getElementById('ratesSelectAll').onchange = (e) => {
    document.querySelectorAll('[data-select-rate]').forEach((cb) => {
      if (e.target.checked) ui.ratesTable.selected.add(cb.dataset.selectRate); else ui.ratesTable.selected.delete(cb.dataset.selectRate);
    });
    renderRatesTable();
  };
  document.getElementById('btnBulkDelRates').onclick = () => {
    const ids = Array.from(ui.ratesTable.selected);
    openConfirmDialog('Delete Unit Rates', `Delete ${ids.length} selected rate(s)?`, () => {
      appData.rates = appData.rates.filter((r) => !ids.includes(r.id));
      ui.ratesTable.selected.clear();
      saveState(); renderRateLibraryView(); showToast(`Deleted ${ids.length} rate(s)`, 'warning');
    });
  };
}

function renderRatesTable() {
  const st = ui.ratesTable;
  let rows = appData.rates.filter((r) => {
    if (st.category !== 'All' && r.category !== st.category) return false;
    if (st.search && !`${r.code} ${r.item} ${r.supplier} ${r.category}`.toLowerCase().includes(st.search.toLowerCase())) return false;
    return true;
  });
  rows.sort((a, b) => {
    const cmp = typeof a[st.sortKey] === 'number' ? a[st.sortKey] - b[st.sortKey] : String(a[st.sortKey] || '').localeCompare(String(b[st.sortKey] || ''));
    return st.sortDir === 'asc' ? cmp : -cmp;
  });

  const bulkBtn = document.getElementById('btnBulkDelRates');
  if (bulkBtn) bulkBtn.classList.toggle('hidden', st.selected.size === 0);

  const start = (st.page - 1) * st.pageSize;
  const paged = rows.slice(start, start + st.pageSize);
  const tbody = document.getElementById('ratesTableBody');
  if (!tbody) return;

  if (!paged.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="py-10 text-center text-xs text-slate-400">No unit rates found.</td></tr>`;
  } else {
    tbody.innerHTML = paged.map((r) => `
      <tr class="hover:bg-slate-50 transition-colors">
        <td class="py-3 pl-5 pr-2"><input type="checkbox" data-select-rate="${escHtml(r.id)}" ${st.selected.has(r.id) ? 'checked' : ''} class="rounded border-slate-300 text-brand-600 cursor-pointer" /></td>
        <td class="py-3 px-3 font-mono text-xs font-semibold text-brand-700">${escHtml(r.code)}</td>
        <td class="py-3 px-3 font-medium text-slate-900">${escHtml(r.item)}</td>
        <td class="py-3 px-3"><span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-medium">${escHtml(r.category)}</span></td>
        <td class="py-3 px-3 text-xs text-slate-500">${escHtml(r.unit)}</td>
        <td class="py-3 px-3 text-right font-semibold text-slate-900 tabular-nums">${fmtMoney(r.rate)}</td>
        <td class="py-3 px-3 text-xs text-slate-600">${escHtml(r.supplier)}</td>
        <td class="py-3 pl-3 pr-5 text-right whitespace-nowrap">
          <button type="button" data-edit-rate="${escHtml(r.id)}" class="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100"><i data-lucide="pencil" class="w-4 h-4"></i></button>
          <button type="button" data-del-rate="${escHtml(r.id)}" class="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
        </td>
      </tr>
    `).join('');
    renderIcons();

    tbody.onclick = (e) => {
      const cb = e.target.closest('[data-select-rate]');
      if (cb) { if (cb.checked) st.selected.add(cb.dataset.selectRate); else st.selected.delete(cb.dataset.selectRate); renderRatesTable(); return; }
      const ed = e.target.closest('[data-edit-rate]');
      if (ed) { openRateModal(ed.dataset.editRate); return; }
      const dl = e.target.closest('[data-del-rate]');
      if (dl) {
        const r = appData.rates.find((x) => x.id === dl.dataset.delRate);
        if (r) openConfirmDialog('Delete Rate', `Delete ${r.code} (${r.item})?`, () => {
          appData.rates = appData.rates.filter((x) => x.id !== r.id);
          saveState(); renderRateLibraryView(); showToast('Unit rate removed', 'warning');
        });
      }
    };
  }
  renderPagination('ratesPagination', rows.length, st.page, st.pageSize, (p) => { st.page = p; renderRatesTable(); }, (s) => { st.pageSize = s; st.page = 1; renderRatesTable(); });
}

// ==================== VIEW 4: ACTIVITY LOG ====================
function renderActivityView() {
  const root = document.getElementById('viewRoot');
  if (!root) return;
  root.innerHTML = `
    <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5 animate-stagger">
      <div>
        <div class="text-[12px] text-slate-500 font-medium">${escHtml(appData.settings.workspaceName)} · Workspace</div>
        <h1 class="text-[22px] sm:text-[24px] font-bold tracking-tight text-slate-900 mt-0.5">Activity log</h1>
      </div>
      <div class="text-xs text-slate-500 bg-white border border-slate-200 px-3.5 py-2 rounded-full font-medium">
        ${appData.activities.length} audited workspace events
      </div>
    </div>

    <div class="saas-card p-5 mb-5 animate-stagger delay-1">
      <div class="text-xs font-semibold text-slate-800 mb-2">Daily Workspace Activity (Last 7 Days)</div>
      <div class="relative h-36"><canvas id="chartActivityVol"></canvas></div>
    </div>

    <div class="saas-card overflow-hidden animate-stagger delay-2">
      <div class="p-4 border-b border-slate-100 flex flex-wrap items-center gap-2.5">
        <div class="relative">
          <i data-lucide="search" class="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"></i>
          <input id="actSearch" type="text" value="${escHtml(ui.activityTable.search)}" placeholder="Search actor, action, target..." class="h-9 pl-8 pr-3 w-64 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:border-brand-500 focus:outline-none" />
        </div>
        <select id="actCatFilter" class="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none">
          ${['All', 'Tender', 'Approval', 'Rate', 'System'].map((c) => `<option value="${c}" ${ui.activityTable.category === c ? 'selected' : ''}>Category: ${c}</option>`).join('')}
        </select>
      </div>
      <div class="overflow-x-auto custom-scrollbar">
        <table class="w-full text-left border-collapse min-w-[680px]">
          <thead>
            <tr class="border-b border-slate-100 bg-slate-50/60 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th class="py-3 pl-5 pr-3">Timestamp</th>
              <th class="py-3 px-3">Actor</th>
              <th class="py-3 px-3">Action</th>
              <th class="py-3 px-3">Target</th>
              <th class="py-3 px-3">Category</th>
              <th class="py-3 pl-3 pr-5">Notes</th>
            </tr>
          </thead>
          <tbody id="actTableBody" class="divide-y divide-slate-100 text-[13px]"></tbody>
        </table>
      </div>
      <div id="actPagination" class="px-5 py-3.5 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500"></div>
    </div>
  `;
  renderIcons();

  const canvas = document.getElementById('chartActivityVol');
  if (canvas) {
    registerChart('actVol', canvas, {
      type: 'bar',
      data: {
        labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Today'],
        datasets: [{ label: 'Events', data: [8, 12, 10, 15, 11, 4, Math.max(6, appData.activities.length)], backgroundColor: '#6366F1', borderRadius: 6, barThickness: 28 }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { x: { grid: { display: false }, border: { display: false } }, y: { beginAtZero: true, grid: { color: '#F1F5F9' }, border: { display: false }, ticks: { stepSize: 5 } } }
      }
    });
  }

  renderActivityTable();
  document.getElementById('actSearch').oninput = (e) => { ui.activityTable.search = e.target.value; ui.activityTable.page = 1; renderActivityTable(); };
  document.getElementById('actCatFilter').onchange = (e) => { ui.activityTable.category = e.target.value; ui.activityTable.page = 1; renderActivityTable(); };
}

function renderActivityTable() {
  const st = ui.activityTable;
  const rows = appData.activities.filter((a) => {
    if (st.category !== 'All' && a.category !== st.category) return false;
    if (st.search && !`${a.actor} ${a.action} ${a.target} ${a.detail}`.toLowerCase().includes(st.search.toLowerCase())) return false;
    return true;
  });
  const start = (st.page - 1) * st.pageSize;
  const paged = rows.slice(start, start + st.pageSize);
  const tbody = document.getElementById('actTableBody');
  if (!tbody) return;
  const catColor = { Tender: 'bg-brand-50 text-brand-700', Approval: 'bg-accent-50 text-accent-700', Rate: 'bg-emerald-50 text-emerald-700', System: 'bg-slate-100 text-slate-600' };
  tbody.innerHTML = paged.length ? paged.map((a) => `
    <tr class="hover:bg-slate-50">
      <td class="py-3 pl-5 pr-3 text-xs text-slate-500 tabular-nums whitespace-nowrap">${escHtml(a.timestamp)}</td>
      <td class="py-3 px-3 font-semibold text-slate-800 whitespace-nowrap">${escHtml(a.actor)}</td>
      <td class="py-3 px-3 text-slate-700">${escHtml(a.action)}</td>
      <td class="py-3 px-3 font-medium text-brand-700">${escHtml(a.target)}</td>
      <td class="py-3 px-3"><span class="px-2 py-0.5 rounded-md text-[11px] font-semibold ${catColor[a.category] || 'bg-slate-100 text-slate-600'}">${escHtml(a.category)}</span></td>
      <td class="py-3 pl-3 pr-5 text-xs text-slate-500">${escHtml(a.detail)}</td>
    </tr>
  `).join('') : `<tr><td colspan="6" class="py-10 text-center text-xs text-slate-400">No matching activity events.</td></tr>`;

  renderPagination('actPagination', rows.length, st.page, st.pageSize, (p) => { st.page = p; renderActivityTable(); }, (s) => { st.pageSize = s; st.page = 1; renderActivityTable(); });
}

// ==================== VIEW 5: SETTINGS ====================
function renderSettingsView() {
  const root = document.getElementById('viewRoot');
  if (!root) return;
  const s = appData.settings;
  root.innerHTML = `
    <div class="mb-5 animate-stagger">
      <div class="text-[12px] text-slate-500 font-medium">${escHtml(s.workspaceName)} · Workspace</div>
      <h1 class="text-[22px] sm:text-[24px] font-bold tracking-tight text-slate-900 mt-0.5">Settings</h1>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <!-- Workspace Preferences Form -->
      <div class="lg:col-span-7 saas-card p-6 animate-stagger delay-1">
        <h2 class="text-[15px] font-bold text-slate-900 mb-1">Workspace Configuration</h2>
        <p class="text-xs text-slate-500 mb-5">Changes apply immediately across KPIs, charts, and sidebar labels.</p>
        <form id="settingsForm" class="space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1.5">Workspace Name</label>
              <input name="workspaceName" type="text" required value="${escHtml(s.workspaceName)}" class="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs focus:border-brand-500 focus:outline-none" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1.5">Currency Symbol</label>
              <select name="currencySymbol" class="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs focus:border-brand-500 focus:outline-none">
                ${['£', '$', '€'].map((c) => `<option value="${c}" ${s.currencySymbol === c ? 'selected' : ''}>${c}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1.5">Win Rate Target (%)</label>
              <input name="winRateTarget" type="number" min="5" max="95" value="${s.winRateTarget}" class="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs focus:border-brand-500 focus:outline-none" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1.5">Minimum Margin Floor (%)</label>
              <input name="marginFloor" type="number" step="0.1" min="1" max="30" value="${s.marginFloor}" class="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs focus:border-brand-500 focus:outline-none" />
            </div>
          </div>
          <div class="pt-2 flex items-center justify-between border-t border-slate-100">
            <button type="button" id="btnResetDefaultSettings" class="px-4 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold transition-colors">
              Reset Data Default
            </button>
            <button type="submit" class="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold transition-colors">
              Save changes
            </button>
          </div>
        </form>
      </div>

      <!-- Team Directory Card -->
      <div class="lg:col-span-5 saas-card p-6 animate-stagger delay-2">
        <div class="flex items-center justify-between mb-4">
          <div>
            <h2 class="text-[15px] font-bold text-slate-900">Estimating Team</h2>
            <p class="text-xs text-slate-500 mt-0.5">${appData.team.length} active seats</p>
          </div>
          <button id="btnAddTeamMember" type="button" class="px-3 py-1.5 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-semibold">+ Invite</button>
        </div>
        <div class="space-y-3">
          ${appData.team.map((m) => `
            <div class="flex items-center justify-between gap-3 p-2.5 rounded-xl border border-slate-100 hover:bg-slate-50">
              <div class="flex items-center gap-3 min-w-0">
                <img src="${escHtml(m.avatar)}" alt="${escHtml(m.name)}" data-avatar-fallback="${escHtml(m.fallback || 'f1')}" class="w-9 h-9 rounded-full object-cover shrink-0" />
                <div class="min-w-0">
                  <div class="text-xs font-semibold text-slate-900 truncate">${escHtml(m.name)}</div>
                  <div class="text-[11px] text-slate-500 truncate">${escHtml(m.role)} · ${escHtml(m.email)}</div>
                </div>
              </div>
              <span class="px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${m.status === 'Online' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}">${escHtml(m.status)}</span>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;
  renderIcons();

  document.getElementById('settingsForm').onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const ws = String(fd.get('workspaceName') || '').trim();
    if (!ws) { showToast('Workspace name cannot be empty', 'error'); return; }
    appData.settings.workspaceName = ws;
    appData.settings.currencySymbol = String(fd.get('currencySymbol') || '£');
    appData.settings.winRateTarget = Number(fd.get('winRateTarget')) || 30;
    appData.settings.marginFloor = Number(fd.get('marginFloor')) || 6.5;
    logActivity('Updated workspace settings', ws, 'System', `Target win rate: ${appData.settings.winRateTarget}%`);
    saveState(); renderChrome(); renderSettingsView(); showToast('Workspace settings saved');
  };

  document.getElementById('btnResetDefaultSettings').onclick = confirmResetDefaultData;
  document.getElementById('btnAddTeamMember').onclick = openTeamMemberModal;
}

// ==================== SLIDE-OVER DETAIL DRAWER ====================
let drawerCloseTimer;
function openTenderDrawer(tenderId) {
  const t = appData.tenders.find((x) => x.id === tenderId);
  if (!t) return;
  clearTimeout(drawerCloseTimer);
  const wrap = document.getElementById('detailDrawerWrap');
  const panel = document.getElementById('detailDrawerPanel');
  document.getElementById('drawerEyebrow').textContent = `${t.id} · ${t.sector}`;
  document.getElementById('drawerTitle').textContent = t.name;

  document.getElementById('drawerBody').innerHTML = `
    <div class="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-100">
      <div>
        <div class="text-[11px] text-slate-500">Estimated Value</div>
        <div class="text-2xl font-bold text-slate-900 tabular-nums mt-0.5">${fmtCurrencyM(t.value)}</div>
      </div>
      <div class="text-right">
        <div class="text-[11px] text-slate-500">Target Margin</div>
        <div class="text-lg font-bold text-brand-600 tabular-nums mt-0.5">${Number(t.margin).toFixed(1)}%</div>
      </div>
    </div>

    <div class="grid grid-cols-2 gap-3 text-xs">
      <div class="p-3 rounded-xl border border-slate-100">
        <div class="text-slate-400">Client</div>
        <div class="font-semibold text-slate-800 mt-0.5">${escHtml(t.client)}</div>
      </div>
      <div class="p-3 rounded-xl border border-slate-100">
        <div class="text-slate-400">Region</div>
        <div class="font-semibold text-slate-800 mt-0.5">${escHtml(t.region)}</div>
      </div>
      <div class="p-3 rounded-xl border border-slate-100">
        <div class="text-slate-400">Pipeline Stage</div>
        <div class="font-semibold text-brand-700 mt-0.5">${escHtml(t.stage)}</div>
      </div>
      <div class="p-3 rounded-xl border border-slate-100">
        <div class="text-slate-400">Return Date</div>
        <div class="font-semibold text-accent-700 mt-0.5">${escHtml(t.returnLabel || t.returnDate)}</div>
      </div>
    </div>

    <div>
      <div class="flex items-center justify-between text-xs mb-1.5">
        <span class="font-semibold text-slate-700">Pricing Completion</span>
        <span class="font-bold text-brand-600 tabular-nums">${t.pricingPct}%</span>
      </div>
      <div class="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
        <div style="width:${t.pricingPct}%" class="h-full bg-brand-600 rounded-full transition-all"></div>
      </div>
    </div>

    <div class="p-4 rounded-2xl bg-brand-50/50 border border-brand-100 text-xs">
      <div class="font-semibold text-brand-900 mb-1">Bid Intelligence & Notes</div>
      <p class="text-slate-600 leading-relaxed">${escHtml(t.notes || 'No commercial notes recorded yet.')}</p>
    </div>

    <div class="text-xs text-slate-500 flex items-center justify-between border-t border-slate-100 pt-3">
      <span>Lead Estimator: <strong class="text-slate-800">${escHtml(t.owner)}</strong></span>
      <span>Quality Score: <strong class="text-slate-800">${t.quality}/100</strong></span>
    </div>
  `;

  document.getElementById('drawerFooter').innerHTML = `
    <button type="button" id="drawerDeleteBtn" class="px-3.5 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold">Delete</button>
    <div class="flex items-center gap-2">
      <button type="button" id="drawerEditBtn" class="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold">Edit tender</button>
    </div>
  `;

  document.getElementById('drawerEditBtn').onclick = () => { closeDrawer(); openTenderModal(t.id); };
  document.getElementById('drawerDeleteBtn').onclick = () => {
    closeDrawer();
    openConfirmDialog('Delete Tender', `Permanently delete "${t.name}"?`, () => {
      appData.tenders = appData.tenders.filter((x) => x.id !== t.id);
      saveState(); renderChrome(); navigateTo(ui.currentView); showToast(`Deleted "${t.name}"`, 'warning');
    });
  };

  wrap.classList.remove('hidden');
  requestAnimationFrame(() => panel.classList.remove('translate-x-full'));
}

function closeDrawer() {
  const wrap = document.getElementById('detailDrawerWrap');
  if (wrap.classList.contains('hidden')) return;
  document.getElementById('detailDrawerPanel').classList.add('translate-x-full');
  clearTimeout(drawerCloseTimer);
  drawerCloseTimer = setTimeout(() => wrap.classList.add('hidden'), 240);
}

// ==================== CRUD MODALS (VALIDATED) ====================
let modalCloseTimer;
function openCrudModal(title, subtitle, formHtml, onSubmit) {
  clearTimeout(modalCloseTimer);
  const wrap = document.getElementById('crudModalWrap');
  const panel = document.getElementById('crudModalPanel');
  const form = document.getElementById('crudModalForm');
  document.getElementById('crudModalTitle').textContent = title;
  document.getElementById('crudModalSubtitle').textContent = subtitle;
  form.innerHTML = formHtml;
  form.querySelector('[data-close-crud]').onclick = closeCrudModal;
  form.onsubmit = (e) => {
    e.preventDefault();
    onSubmit(new FormData(form), form);
  };
  wrap.classList.remove('hidden');
  requestAnimationFrame(() => {
    panel.classList.remove('scale-95', 'opacity-0');
  });
}

function closeCrudModal() {
  const wrap = document.getElementById('crudModalWrap');
  if (wrap.classList.contains('hidden')) return;
  document.getElementById('crudModalPanel').classList.add('scale-95', 'opacity-0');
  clearTimeout(modalCloseTimer);
  modalCloseTimer = setTimeout(() => wrap.classList.add('hidden'), 180);
}

function openTenderModal(editId) {
  const existing = editId ? appData.tenders.find((t) => t.id === editId) : null;
  const html = `
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
      <div class="sm:col-span-2">
        <label class="block text-xs font-semibold text-slate-700 mb-1">Tender Name *</label>
        <input name="name" type="text" required value="${escHtml(existing?.name || '')}" placeholder="e.g. Wakefield Civic Centre" class="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs focus:border-brand-500 focus:outline-none" />
      </div>
      <div class="sm:col-span-2">
        <label class="block text-xs font-semibold text-slate-700 mb-1">Client Organization *</label>
        <input name="client" type="text" required value="${escHtml(existing?.client || '')}" placeholder="e.g. West Yorkshire Estates" class="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs focus:border-brand-500 focus:outline-none" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Sector</label>
        <select name="sector" class="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs bg-white focus:border-brand-500 focus:outline-none">
          ${['Residential', 'Education', 'Health', 'Commercial'].map((s) => `<option value="${s}" ${existing?.sector === s ? 'selected' : ''}>${s}</option>`).join('')}
        </select>
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Region</label>
        <select name="region" class="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs bg-white focus:border-brand-500 focus:outline-none">
          ${['Yorkshire', 'North East'].map((r) => `<option value="${r}" ${existing?.region === r ? 'selected' : ''}>${r}</option>`).join('')}
        </select>
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Value (${escHtml(appData.settings.currencySymbol)}m) *</label>
        <input name="value" type="number" step="0.1" min="0.5" required value="${existing ? existing.value : '18.5'}" class="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs focus:border-brand-500 focus:outline-none" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Margin (%) *</label>
        <input name="margin" type="number" step="0.1" min="1" max="35" required value="${existing ? existing.margin : '7.0'}" class="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs focus:border-brand-500 focus:outline-none" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Pipeline Stage</label>
        <select name="stage" class="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs bg-white focus:border-brand-500 focus:outline-none">
          ${['Invited', 'Go decision', 'Submitted', 'Shortlisted', 'Won', 'Lost'].map((st) => `<option value="${st}" ${existing?.stage === st ? 'selected' : ''}>${st}</option>`).join('')}
        </select>
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Return Date *</label>
        <input name="returnDate" type="date" required value="${escHtml(existing?.returnDate || '2026-11-20')}" class="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs focus:border-brand-500 focus:outline-none" />
      </div>
      <div class="sm:col-span-2">
        <label class="block text-xs font-semibold text-slate-700 mb-1">Commercial Notes</label>
        <textarea name="notes" rows="2" placeholder="Key bid risks, sub-contractor quotes..." class="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:border-brand-500 focus:outline-none">${escHtml(existing?.notes || '')}</textarea>
      </div>
    </div>
    <div id="crudFormError" class="hidden text-xs text-rose-600 font-medium bg-rose-50 px-3 py-2 rounded-xl"></div>
    <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
      <button type="button" data-close-crud class="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50">Cancel</button>
      <button type="submit" class="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold">${existing ? 'Save changes' : 'Create tender'}</button>
    </div>
  `;

  openCrudModal(existing ? `Edit ${existing.name}` : 'Create New Tender', 'All KPIs, charts, and submission calendar update automatically.', html, (fd) => {
    const name = String(fd.get('name') || '').trim();
    const client = String(fd.get('client') || '').trim();
    const value = parseFloat(fd.get('value'));
    const margin = parseFloat(fd.get('margin'));
    const stage = String(fd.get('stage') || 'Invited');
    const returnDate = String(fd.get('returnDate') || '2026-11-20');
    const errEl = document.getElementById('crudFormError');

    if (!name || !client || isNaN(value) || value <= 0 || isNaN(margin)) {
      if (errEl) { errEl.textContent = 'Please complete all required fields with valid numbers.'; errEl.classList.remove('hidden'); }
      return;
    }
    const status = stage === 'Won' ? 'Won' : stage === 'Lost' ? 'Lost' : 'Live';
    const dObj = new Date(returnDate + 'T00:00:00');
    const returnLabel = isNaN(dObj.getTime()) ? returnDate : dObj.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

    if (existing) {
      Object.assign(existing, { name, client, sector: fd.get('sector'), region: fd.get('region'), value, margin, stage, status, returnDate, returnLabel, notes: String(fd.get('notes') || '').trim() });
      logActivity('Updated tender', name, 'Tender', `${fmtCurrencyM(value)} · ${stage}`);
      showToast(`Updated "${name}"`);
    } else {
      const newRec = {
        id: 'TND-' + (113 + appData.tenders.length),
        name, client, sector: String(fd.get('sector')), region: String(fd.get('region')),
        value, margin, stage, status, dueDays: 14, returnDate, returnLabel, pricingPct: 30,
        priceDiff: 1.5, quality: 82, ganttStart: 24, ganttTakeoff: 18, ganttPricing: 14, ganttReview: 8,
        owner: 'Elena Vance', notes: String(fd.get('notes') || '').trim()
      };
      appData.tenders.unshift(newRec);
      logActivity('Created new tender', name, 'Tender', `${fmtCurrencyM(value)} · ${newRec.sector}`);
      showToast(`Added "${name}" to pipeline`);
    }
    saveState(); closeCrudModal(); renderChrome(); navigateTo(ui.currentView);
  });
}

function openTaskModal(editId) {
  const existing = editId ? appData.tasks.find((t) => t.id === editId) : null;
  const html = `
    <div class="space-y-3.5">
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Task Title *</label>
        <input name="title" type="text" required value="${escHtml(existing?.title || '')}" placeholder="e.g. Approve M&E provisional sum" class="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs focus:border-brand-500 focus:outline-none" />
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Linked Tender</label>
          <select name="tender" class="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs bg-white">
            ${appData.tenders.map((t) => `<option value="${escHtml(t.name)}" ${existing?.tender === t.name ? 'selected' : ''}>${escHtml(t.name)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Assignee</label>
          <select name="assignee" class="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs bg-white">
            ${appData.team.map((m) => `<option value="${escHtml(m.name)}" ${existing?.assignee === m.name ? 'selected' : ''}>${escHtml(m.name)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
          <select name="priority" class="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs bg-white">
            ${['High', 'Medium', 'Low'].map((p) => `<option value="${p}" ${existing?.priority === p ? 'selected' : ''}>${p}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Due Date</label>
          <input name="dueDate" type="date" value="${escHtml(existing?.dueDate || '2026-11-05')}" class="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs" />
        </div>
      </div>
      <div id="crudFormError" class="hidden text-xs text-rose-600 font-medium bg-rose-50 px-3 py-2 rounded-xl"></div>
      <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
        <button type="button" data-close-crud class="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600">Cancel</button>
        <button type="submit" class="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold">${existing ? 'Save task' : 'Create task'}</button>
      </div>
    </div>
  `;
  openCrudModal(existing ? 'Edit Task' : 'New Approval Task', 'Assign commercial sign-offs to your estimating team.', html, (fd) => {
    const title = String(fd.get('title') || '').trim();
    if (!title) { const e = document.getElementById('crudFormError'); e.textContent = 'Task title is required.'; e.classList.remove('hidden'); return; }
    if (existing) {
      Object.assign(existing, { title, tender: fd.get('tender'), assignee: fd.get('assignee'), priority: fd.get('priority'), dueDate: fd.get('dueDate') });
      showToast('Task updated');
    } else {
      appData.tasks.unshift({ id: 'TSK-' + (207 + appData.tasks.length), title, tender: String(fd.get('tender')), assignee: String(fd.get('assignee')), priority: String(fd.get('priority')), dueDate: String(fd.get('dueDate')), status: 'Pending Approval', notes: '' });
      logActivity('Created approval task', title, 'Approval', String(fd.get('tender')));
      showToast('New task added');
    }
    saveState(); closeCrudModal(); renderChrome(); renderTasksView();
  });
}

function openRateModal(editId) {
  const existing = editId ? appData.rates.find((r) => r.id === editId) : null;
  const html = `
    <div class="grid grid-cols-2 gap-3.5">
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Item Code *</label>
        <input name="code" type="text" required value="${escHtml(existing?.code || 'STR-400')}" class="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs font-mono" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Trade Category</label>
        <select name="category" class="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs bg-white">
          ${['Substructure', 'Superstructure', 'Envelope', 'MEP', 'Finishes', 'External Works'].map((c) => `<option value="${c}" ${existing?.category === c ? 'selected' : ''}>${c}</option>`).join('')}
        </select>
      </div>
      <div class="col-span-2">
        <label class="block text-xs font-semibold text-slate-700 mb-1">Description *</label>
        <input name="item" type="text" required value="${escHtml(existing?.item || '')}" placeholder="e.g. Composite Metal Decking" class="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Unit *</label>
        <input name="unit" type="text" required value="${escHtml(existing?.unit || 'm²')}" class="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Rate (${escHtml(appData.settings.currencySymbol)}) *</label>
        <input name="rate" type="number" step="0.01" min="0.01" required value="${existing ? existing.rate : '125.00'}" class="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs" />
      </div>
      <div class="col-span-2">
        <label class="block text-xs font-semibold text-slate-700 mb-1">Preferred Supplier *</label>
        <input name="supplier" type="text" required value="${escHtml(existing?.supplier || '')}" placeholder="e.g. Yorkshire Steel Ltd" class="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs" />
      </div>
    </div>
    <div id="crudFormError" class="hidden text-xs text-rose-600 font-medium bg-rose-50 px-3 py-2 rounded-xl"></div>
    <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
      <button type="button" data-close-crud class="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600">Cancel</button>
      <button type="submit" class="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold">${existing ? 'Save rate' : 'Add rate'}</button>
    </div>
  `;
  openCrudModal(existing ? `Edit ${existing.code}` : 'Add Unit Rate', 'Maintain verified subcontractor rates for tender estimating.', html, (fd) => {
    const code = String(fd.get('code') || '').trim();
    const item = String(fd.get('item') || '').trim();
    const rate = parseFloat(fd.get('rate'));
    const supplier = String(fd.get('supplier') || '').trim();
    if (!code || !item || isNaN(rate) || !supplier) { const e = document.getElementById('crudFormError'); e.textContent = 'All required fields must be valid.'; e.classList.remove('hidden'); return; }
    if (existing) {
      Object.assign(existing, { code, item, category: fd.get('category'), unit: fd.get('unit'), rate, supplier });
      showToast(`Updated rate ${code}`);
    } else {
      appData.rates.unshift({ id: 'RT-' + (308 + appData.rates.length), code, item, category: String(fd.get('category')), unit: String(fd.get('unit')), rate, supplier, updated: '2026-10-24', trend: '+0.0%' });
      logActivity(`Added unit rate ${code}`, item, 'Rate', fmtMoney(rate));
      showToast(`Added ${code} to Rate Library`);
    }
    saveState(); closeCrudModal(); renderRateLibraryView();
  });
}

function openTeamMemberModal() {
  const html = `
    <div class="space-y-3.5">
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
        <input name="name" type="text" required placeholder="e.g. Oliver Grant" class="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Role *</label>
        <input name="role" type="text" required placeholder="e.g. Assistant Estimator" class="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Work Email *</label>
        <input name="email" type="email" required placeholder="oliver.grant@meridianbuild.co.uk" class="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs" />
      </div>
      <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
        <button type="button" data-close-crud class="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600">Cancel</button>
        <button type="submit" class="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold">Send Invite</button>
      </div>
    </div>
  `;
  openCrudModal('Invite Team Member', 'Add a collaborator to Meridian Build.', html, (fd) => {
    const name = String(fd.get('name') || '').trim();
    const role = String(fd.get('role') || '').trim();
    const email = String(fd.get('email') || '').trim();
    if (!name || !role || !email) return;
    const initials = name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
    appData.team.push({ id: 'USR-' + Date.now(), name, role, email, status: 'Online', avatar: makeAvatarSvg(initials, '#4F46E5'), fallback: 'f1' });
    logActivity('Invited team member', name, 'System', role);
    saveState(); closeCrudModal(); renderChrome(); renderSettingsView(); showToast(`Invited ${name}`);
  });
}

// ==================== CONFIRM DIALOG ====================
let confirmCallback = null;
function openConfirmDialog(title, message, onProceed) {
  document.getElementById('confirmTitle').textContent = title;
  document.getElementById('confirmMessage').textContent = message;
  confirmCallback = onProceed;
  document.getElementById('confirmModalWrap').classList.remove('hidden');
}
function closeConfirmDialog() {
  document.getElementById('confirmModalWrap').classList.add('hidden');
  confirmCallback = null;
}
function confirmResetDefaultData() {
  openConfirmDialog('Reset Data Default', 'Restore all tenders, tasks, rates, and settings to the original demo dataset?', () => {
    resetState();
    ui.sector = 'All'; ui.region = 'Yorkshire'; ui.period = '12 months';
    ui.tendersTable.stage = 'All'; ui.tendersTable.search = ''; ui.tendersTable.selected.clear();
    ui.hiddenSectors.clear(); ui.hiddenScatterSeries.clear();
    saveState(); renderChrome(); navigateTo(ui.currentView);
    showToast('Workspace restored to default dataset', 'info');
  });
}

// ==================== SPA ROUTER ====================
function navigateTo(view) {
  ui.currentView = view;
  destroyAllCharts();
  hideTooltip();
  renderChrome();
  closeMobileSidebar();
  const main = document.getElementById('mainContent');
  if (main) main.scrollTo({ top: 0, behavior: 'smooth' });

  if (view === 'all-tenders') renderAllTendersView();
  else if (view === 'tasks') renderTasksView();
  else if (view === 'rate-library') renderRateLibraryView();
  else if (view === 'activity-log') renderActivityView();
  else if (view === 'settings') renderSettingsView();
}

// Mobile Sidebar Drawer
function openMobileSidebar() {
  document.getElementById('appSidebar').classList.remove('-translate-x-full');
  document.getElementById('mobileSidebarBackdrop').classList.remove('hidden');
}
function closeMobileSidebar() {
  document.getElementById('appSidebar').classList.add('-translate-x-full');
  document.getElementById('mobileSidebarBackdrop').classList.add('hidden');
}

function closeAllDropdowns() {
  ['notifDropdown', 'teamPopover', 'quickFilterPopover', 'profileMenuDropdown', 'globalSearchResults', 'sectorChartDropdown'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  });
}

// ==================== GLOBAL EVENT WIRING ====================
function initGlobalBindings() {
  // Sidebar Navigation
  document.getElementById('sidebarNav').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-nav]');
    if (btn) navigateTo(btn.dataset.nav);
  });
  document.getElementById('brandHomeLink').addEventListener('click', (e) => {
    e.preventDefault();
    navigateTo('all-tenders');
  });

  // Sidebar Recent Tenders -> Open Detail Drawer
  document.getElementById('sidebarRecentTenders').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-open-tender]');
    if (btn) { closeMobileSidebar(); openTenderDrawer(btn.dataset.openTender); }
  });

  // Mobile Drawer
  document.getElementById('btnMobileMenu').onclick = openMobileSidebar;
  document.getElementById('btnCloseMobileSidebar').onclick = closeMobileSidebar;
  document.getElementById('mobileSidebarBackdrop').onclick = closeMobileSidebar;

  // Topbar CTA
  document.getElementById('btnNewTenderTop').onclick = () => openTenderModal(null);

  // Dropdown Toggles
  const bindToggle = (btnId, menuId) => {
    const btn = document.getElementById(btnId);
    const menu = document.getElementById(menuId);
    if (!btn || !menu) return;
    btn.onclick = (e) => {
      e.stopPropagation();
      const wasHidden = menu.classList.contains('hidden');
      closeAllDropdowns();
      if (wasHidden) menu.classList.remove('hidden');
    };
  };
  bindToggle('btnNotifications', 'notifDropdown');
  bindToggle('btnTeamPopover', 'teamPopover');
  bindToggle('btnGlobalFilter', 'quickFilterPopover');
  bindToggle('btnProfileMenu', 'profileMenuDropdown');

  // Notifications Click
  document.getElementById('btnMarkAllRead').onclick = () => {
    appData.notifications.forEach((n) => { n.read = true; });
    saveState(); renderNotifications(); showToast('All notifications marked read');
  };
  document.getElementById('notifList').onclick = (e) => {
    const btn = e.target.closest('[data-notif-id]');
    if (!btn) return;
    const n = appData.notifications.find((x) => x.id === btn.dataset.notifId);
    if (n) {
      n.read = true;
      saveState(); renderNotifications(); closeAllDropdowns();
      if (n.tenderId) openTenderDrawer(n.tenderId);
      else if (n.nav) navigateTo(n.nav);
    }
  };

  // Quick Filter Popover
  document.getElementById('btnApplyQuickFilters').onclick = () => {
    ui.tendersTable.stage = document.getElementById('qfStage').value;
    ui.tendersTable.minVal = document.getElementById('qfMinVal').value;
    closeAllDropdowns();
    if (ui.currentView !== 'all-tenders') navigateTo('all-tenders');
    else renderTendersTable();
    showToast('Quick filters applied', 'info');
  };
  document.getElementById('btnClearQuickFilters').onclick = () => {
    document.getElementById('qfStage').value = 'All';
    document.getElementById('qfMinVal').value = '';
    ui.tendersTable.stage = 'All'; ui.tendersTable.minVal = '';
    closeAllDropdowns();
    if (ui.currentView === 'all-tenders') renderTendersTable();
    showToast('Filters cleared');
  };

  // Profile Menu Actions
  document.getElementById('btnProfileSettings').onclick = () => { closeAllDropdowns(); navigateTo('settings'); };
  document.getElementById('btnResetDataProfile').onclick = () => { closeAllDropdowns(); confirmResetDefaultData(); };
  document.getElementById('btnSignOutMock').onclick = () => { closeAllDropdowns(); showToast('Signed in as Elena Vance (Meridian Build)', 'info'); };

  // Global Search Input + ⌘K Shortcut
  const gSearch = document.getElementById('globalSearchInput');
  const gResults = document.getElementById('globalSearchResults');
  gSearch.addEventListener('input', (e) => {
    const q = e.target.value.trim().toLowerCase();
    if (!q) { gResults.classList.add('hidden'); return; }
    const matchedTenders = appData.tenders.filter((t) => `${t.name} ${t.client} ${t.sector} ${t.id}`.toLowerCase().includes(q)).slice(0, 4);
    const matchedTasks = appData.tasks.filter((t) => `${t.title} ${t.tender}`.toLowerCase().includes(q)).slice(0, 2);
    const matchedRates = appData.rates.filter((r) => `${r.code} ${r.item}`.toLowerCase().includes(q)).slice(0, 2);
    const total = matchedTenders.length + matchedTasks.length + matchedRates.length;

    if (!total) {
      gResults.innerHTML = `<div class="p-4 text-center text-xs text-slate-400">No items matching "${escHtml(q)}"</div>`;
    } else {
      gResults.innerHTML = `
        ${matchedTenders.length ? `<div class="px-3 pt-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">Tenders</div>` + matchedTenders.map((t) => `
          <button type="button" data-gs-tender="${escHtml(t.id)}" class="w-full px-3.5 py-2 text-left hover:bg-slate-50 flex items-center justify-between text-xs">
            <span class="font-semibold text-slate-800">${escHtml(t.name)} <span class="font-normal text-slate-400">· ${escHtml(t.client)}</span></span>
            <span class="font-semibold text-brand-600 tabular-nums">${fmtCurrencyM(t.value)}</span>
          </button>
        `).join('') : ''}
        ${matchedTasks.length ? `<div class="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 border-t border-slate-100">Tasks</div>` + matchedTasks.map((t) => `
          <button type="button" data-gs-nav="tasks" class="w-full px-3.5 py-2 text-left hover:bg-slate-50 flex items-center justify-between text-xs">
            <span class="font-medium text-slate-800">${escHtml(t.title)}</span>
            <span class="text-[11px] text-slate-400">${escHtml(t.status)}</span>
          </button>
        `).join('') : ''}
        ${matchedRates.length ? `<div class="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 border-t border-slate-100">Rate Library</div>` + matchedRates.map((r) => `
          <button type="button" data-gs-nav="rate-library" class="w-full px-3.5 py-2 text-left hover:bg-slate-50 flex items-center justify-between text-xs">
            <span class="font-medium text-slate-800"><span class="font-mono text-brand-600">${escHtml(r.code)}</span> ${escHtml(r.item)}</span>
            <span class="font-semibold text-slate-700 tabular-nums">${fmtMoney(r.rate)}</span>
          </button>
        `).join('') : ''}
      `;
    }
    gResults.classList.remove('hidden');
  });

  gResults.onclick = (e) => {
    const tBtn = e.target.closest('[data-gs-tender]');
    if (tBtn) { gResults.classList.add('hidden'); gSearch.value = ''; openTenderDrawer(tBtn.dataset.gsTender); return; }
    const nBtn = e.target.closest('[data-gs-nav]');
    if (nBtn) { gResults.classList.add('hidden'); gSearch.value = ''; navigateTo(nBtn.dataset.gsNav); }
  };

  // Drawer & Modal Close Listeners (X, Backdrop, Esc)
  document.getElementById('btnCloseDrawer').onclick = closeDrawer;
  document.getElementById('detailDrawerBackdrop').onclick = closeDrawer;
  document.getElementById('btnCloseCrudModal').onclick = closeCrudModal;
  document.getElementById('crudModalBackdrop').onclick = closeCrudModal;
  document.getElementById('btnConfirmCancel').onclick = closeConfirmDialog;
  document.getElementById('confirmModalBackdrop').onclick = closeConfirmDialog;
  document.getElementById('btnConfirmProceed').onclick = () => {
    const fn = confirmCallback;
    closeConfirmDialog();
    if (typeof fn === 'function') fn();
  };

  // Click outside closes dropdowns
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#notifDropdown') && !e.target.closest('#btnNotifications') &&
        !e.target.closest('#teamPopover') && !e.target.closest('#btnTeamPopover') &&
        !e.target.closest('#quickFilterPopover') && !e.target.closest('#btnGlobalFilter') &&
        !e.target.closest('#profileMenuDropdown') && !e.target.closest('#btnProfileMenu') &&
        !e.target.closest('#globalSearchResults') && !e.target.closest('#globalSearchInput') &&
        !e.target.closest('#sectorChartDropdown') && !e.target.closest('#btnSectorChartMenu')) {
      closeAllDropdowns();
    }
  });

  // Keyboard Shortcuts: Esc closes everything, Cmd/Ctrl+K focuses search
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeAllDropdowns();
      closeDrawer();
      closeCrudModal();
      closeConfirmDialog();
      closeMobileSidebar();
      hideTooltip();
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      gSearch.focus();
      gSearch.select();
    }
  });
}

// Boot Application
const { renderAllTendersView, renderTendersTable } = createTenderDashboard({
  openConfirmDialog, openTenderDrawer, openTenderModal, renderChrome,
});

bindAvatarFallbacks();
initGlobalBindings();
navigateTo('all-tenders');
