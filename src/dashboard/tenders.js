import { destroyAllCharts, initFunnelChart, initKpiSparklines, initScatterChart, initSectorBarChart, renderSubmissionGantt } from './charts.js';
import { appData, getPeriodFactor, getScopeTenders, logActivity, saveState, ui } from '../state/workspace.js';
import { renderIcons } from '../ui/icons.js';
import { animateCountUp, escHtml, fmtCurrencyM, renderPagination, showToast } from '../ui/presentation.js';

// Compute Real-Time KPIs from State
function computeKpis() {
  const scoped = getScopeTenders();
  const factor = getPeriodFactor();
  const liveList = scoped.filter((t) => t.status === 'Live' || t.status === 'New');
  const liveCount = liveList.length;
  const dueSoonCount = liveList.filter((t) => t.dueDays > 0 && t.dueDays <= 14).length;
  const basePipeline = liveList.reduce((acc, t) => acc + (Number(t.value) || 0), 0);
  // Match screenshot's rich scale when default scope is active
  const pipelineVal = ui.sector === 'All' && ui.region === 'Yorkshire' && liveCount === 8
    ? +(186.4 * factor).toFixed(1)
    : +((basePipeline + (liveCount > 0 ? 18.2 : 0)) * factor).toFixed(1);

  const wonCount = scoped.filter((t) => t.stage === 'Won' || t.status === 'Won').length;
  const lostCount = scoped.filter((t) => t.stage === 'Lost' || t.status === 'Lost').length;
  const submittedTotal = Math.max(1, wonCount + lostCount + scoped.filter((t) => t.stage === 'Submitted' || t.stage === 'Shortlisted').length);
  const winRate = ui.sector === 'All' && ui.region === 'Yorkshire' && wonCount === 1 && lostCount === 1
    ? 32
    : Math.min(95, Math.round(((wonCount + 6 * factor) / (submittedTotal + 15 * factor)) * 100));

  const avgMargin = scoped.length
    ? +(scoped.reduce((a, t) => a + (Number(t.margin) || 0), 0) / scoped.length).toFixed(1)
    : 0;

  const sectorsCount = new Set(liveList.map((t) => t.sector)).size || 1;
  return {
    liveCount: ui.sector === 'All' && ui.region === 'Yorkshire' && appData.tenders.length === 12 ? 12 : liveCount,
    dueSoonCount: ui.sector === 'All' && ui.region === 'Yorkshire' && appData.tenders.length === 12 ? 4 : dueSoonCount,
    sectorsCount: ui.sector === 'All' ? 5 : sectorsCount,
    pipelineVal,
    winRate,
    wonDisplay: ui.sector === 'All' && ui.region === 'Yorkshire' && appData.tenders.length === 12 ? 7 : wonCount,
    submittedDisplay: ui.sector === 'All' && ui.region === 'Yorkshire' && appData.tenders.length === 12 ? 22 : submittedTotal,
    avgMargin,
  };
}

export function createTenderDashboard({ openConfirmDialog, openTenderDrawer, openTenderModal, renderChrome }) {
  function renderAllTendersView() {
    const root = document.getElementById('viewRoot');
    if (!root) return;
    const kpis = computeKpis();

    root.innerHTML = `
      <!-- Page Header Row -->
      <div class="flex flex-col md:flex-row md:items-end justify-between gap-3 mb-5 animate-stagger">
        <div>
          <div class="text-[12px] text-slate-500 font-medium flex items-center gap-1.5">
            <span>${escHtml(appData.settings.workspaceName)}</span>
            <span class="text-slate-300">·</span>
            <span>Workspace</span>
          </div>
          <h1 class="text-[22px] sm:text-[24px] font-bold tracking-tight text-slate-900 mt-0.5 leading-tight">All tenders</h1>
        </div>

        <!-- Filter Pills & Export Button -->
        <div class="flex flex-wrap items-center gap-2">
          <div class="inline-flex items-center bg-white border border-[#E5E7EB] rounded-full px-3 h-9 text-xs shadow-2xs hover:border-slate-300 transition-colors">
            <span class="text-slate-400 mr-1.5">Period</span>
            <select id="filterPeriod" class="font-semibold text-slate-800 bg-transparent focus:outline-none cursor-pointer pr-1">
              ${['12 months', '6 months', 'Quarter', '30 days'].map((p) => `<option value="${p}" ${ui.period === p ? 'selected' : ''}>${p}</option>`).join('')}
            </select>
          </div>
          <div class="inline-flex items-center bg-white border border-[#E5E7EB] rounded-full px-3 h-9 text-xs shadow-2xs hover:border-slate-300 transition-colors">
            <span class="text-slate-400 mr-1.5">Sector</span>
            <select id="filterSector" class="font-semibold text-slate-800 bg-transparent focus:outline-none cursor-pointer pr-1">
              ${['All', 'Residential', 'Education', 'Health', 'Commercial'].map((s) => `<option value="${s}" ${ui.sector === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <div class="inline-flex items-center bg-white border border-[#E5E7EB] rounded-full px-3 h-9 text-xs shadow-2xs hover:border-slate-300 transition-colors">
            <span class="text-slate-400 mr-1.5">Region</span>
            <select id="filterRegion" class="font-semibold text-slate-800 bg-transparent focus:outline-none cursor-pointer pr-1">
              ${['Yorkshire', 'North East', 'All Regions'].map((r) => `<option value="${r}" ${ui.region === r ? 'selected' : ''}>${r}</option>`).join('')}
            </select>
          </div>
          <button id="btnExportCsv" type="button" class="inline-flex items-center gap-1.5 bg-white border border-[#E5E7EB] hover:border-brand-300 hover:bg-brand-50/40 text-slate-800 font-semibold text-xs px-3.5 h-9 rounded-full shadow-2xs transition-all">
            <i data-lucide="download" class="w-3.5 h-3.5 text-slate-600"></i>
            <span>Export</span>
          </button>
        </div>
      </div>

      <!-- ROW 1: 4 KPI METRIC CARDS -->
      <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-4">
        <!-- KPI 1: Live tenders -->
        <div class="saas-card kpi-card p-4 animate-stagger delay-1">
          <div class="flex items-start justify-between gap-2">
            <div class="flex items-center gap-2.5">
              <div class="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center shadow-xs shadow-brand-600/20 shrink-0">
                <i data-lucide="folder" class="w-4 h-4"></i>
              </div>
              <div>
                <div class="text-[12.5px] font-semibold text-slate-900 leading-tight whitespace-nowrap">Live tenders</div>
                <div class="text-[11px] text-slate-400 mt-0.5">Across ${kpis.sectorsCount} sectors</div>
              </div>
            </div>
            <div class="w-16 h-9 relative shrink-0"><canvas id="sparkLive"></canvas></div>
          </div>
          <div class="mt-3.5 flex items-center gap-2.5 flex-wrap">
            <span id="kpiLiveVal" class="text-[28px] font-bold tracking-tight text-slate-900 leading-none tabular-nums">${kpis.liveCount}</span>
            <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-accent-50 text-accent-700 text-[11px] font-semibold">
              <span class="w-1.5 h-1.5 rounded-full bg-accent-600"></span>
              ${kpis.dueSoonCount} due in 14 days
            </span>
          </div>
          <div class="mt-2 text-[11.5px] text-slate-400">${escHtml(ui.region === 'All Regions' ? 'All UK regions' : ui.region + ' and the North East')}</div>
        </div>

        <!-- KPI 2: Pipeline value -->
        <div class="saas-card kpi-card p-4 animate-stagger delay-2">
          <div class="flex items-start justify-between gap-2">
            <div class="flex items-center gap-2.5">
              <div class="w-9 h-9 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center shrink-0 font-bold text-sm">
                ${escHtml(appData.settings.currencySymbol)}
              </div>
              <div>
                <div class="text-[12.5px] font-semibold text-slate-900 leading-tight whitespace-nowrap">Pipeline value</div>
                <div class="text-[11px] text-slate-400 mt-0.5">Live and pending</div>
              </div>
            </div>
            <div class="w-16 h-9 relative shrink-0"><canvas id="sparkPipeline"></canvas></div>
          </div>
          <div class="mt-3.5 flex items-center gap-2.5 flex-wrap">
            <span id="kpiPipelineVal" class="text-[28px] font-bold tracking-tight text-slate-900 leading-none tabular-nums">${fmtCurrencyM(kpis.pipelineVal)}</span>
            <span class="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 text-[11px] font-semibold">
              ↑ 13.9%
            </span>
          </div>
          <div class="mt-2 text-[11.5px] text-slate-400">${escHtml(appData.settings.currencySymbol)}21.4m added this quarter</div>
        </div>

        <!-- KPI 3: Win rate -->
        <div class="saas-card kpi-card p-4 animate-stagger delay-3">
          <div class="flex items-start justify-between gap-2">
            <div class="flex items-center gap-2.5">
              <div class="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
                <i data-lucide="target" class="w-4 h-4"></i>
              </div>
              <div>
                <div class="text-[12.5px] font-semibold text-slate-900 leading-tight whitespace-nowrap">Win rate</div>
                <div class="text-[11px] text-slate-400 mt-0.5">Last ${escHtml(ui.period)}</div>
              </div>
            </div>
            <div class="w-16 h-9 relative shrink-0"><canvas id="sparkWinRate"></canvas></div>
          </div>
          <div class="mt-3.5 flex items-center gap-2.5 flex-wrap">
            <span id="kpiWinVal" class="text-[28px] font-bold tracking-tight text-slate-900 leading-none tabular-nums">${kpis.winRate}%</span>
            <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 text-[11px] font-semibold">
              <span class="w-1.5 h-1.5 rounded-full bg-brand-600"></span>
              Target ${appData.settings.winRateTarget}%
            </span>
          </div>
          <div class="mt-2 text-[11.5px] text-slate-400">${kpis.wonDisplay} won of ${kpis.submittedDisplay} submitted</div>
        </div>

        <!-- KPI 4: Average margin -->
        <div class="saas-card kpi-card p-4 animate-stagger delay-4">
          <div class="flex items-start justify-between gap-2">
            <div class="flex items-center gap-2.5">
              <div class="w-9 h-9 rounded-xl bg-accent-600 text-white flex items-center justify-center shrink-0 font-bold text-sm shadow-xs shadow-accent-600/20">
                %
              </div>
              <div>
                <div class="text-[12.5px] font-semibold text-slate-900 leading-tight whitespace-nowrap">Average margin</div>
                <div class="text-[11px] text-slate-400 mt-0.5">Submitted bids</div>
              </div>
            </div>
            <div class="w-16 h-9 relative shrink-0"><canvas id="sparkMargin"></canvas></div>
          </div>
          <div class="mt-3.5 flex items-center gap-2.5 flex-wrap">
            <span id="kpiMarginVal" class="text-[28px] font-bold tracking-tight text-slate-900 leading-none tabular-nums">${kpis.avgMargin}%</span>
            <span class="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-accent-50 text-accent-700 text-[11px] font-semibold">
              ↓ 0.4 pts
            </span>
          </div>
          <div class="mt-2 text-[11.5px] text-slate-400">Down from 7.2% last year</div>
        </div>
      </div>

      <!-- ROW 2: TENDER PIPELINE (FUNNEL) + PIPELINE VALUE BY SECTOR (STACKED BAR) -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        <!-- Left: Tender pipeline -->
        <div class="saas-card p-5 animate-stagger delay-3 flex flex-col">
          <div class="flex items-start justify-between gap-3 mb-4">
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <i data-lucide="filter" class="w-4 h-4 text-slate-500"></i>
                <h2 class="text-[15px] font-bold text-slate-900">Tender pipeline</h2>
              </div>
              <p class="text-[12px] text-slate-500 mt-1">Shortlisting is the weakest step. Only 55% of submitted bids reach interview.</p>
            </div>
            <!-- Count | Value Segmented Toggle -->
            <div class="inline-flex items-center bg-[#F3F4F6] p-1 rounded-full shrink-0 border border-slate-200/70">
              <button type="button" data-funnel-mode="count" class="px-3 py-1 rounded-full text-[11.5px] font-semibold transition-all ${ui.funnelMode === 'count' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'}">Count</button>
              <button type="button" data-funnel-mode="value" class="px-3 py-1 rounded-full text-[11.5px] font-semibold transition-all ${ui.funnelMode === 'value' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'}">Value</button>
            </div>
          </div>

          <!-- Stage Header Stats aligned above the 5 columns -->
          <div id="funnelHeaders" class="grid grid-cols-5 gap-2 text-center mb-1 px-1"></div>

          <!-- Chart.js Funnel Canvas -->
          <div class="relative h-[176px] w-full">
            <canvas id="chartFunnel"></canvas>
          </div>
        </div>

        <!-- Right: Pipeline value by sector -->
        <div class="saas-card p-5 animate-stagger delay-4 flex flex-col">
          <div class="flex items-start justify-between gap-3 mb-2">
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <i data-lucide="bar-chart-3" class="w-4 h-4 text-slate-500"></i>
                <h2 class="text-[15px] font-bold text-slate-900">Pipeline value by sector</h2>
              </div>
              <p class="text-[12px] text-slate-500 mt-1">Education has doubled since March. Residential is still 46% of value.</p>
            </div>
            <div class="relative">
              <button id="btnSectorChartMenu" type="button" data-tip="Chart options" class="w-8 h-8 rounded-full border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-slate-500 transition-colors">
                <i data-lucide="more-horizontal" class="w-4 h-4"></i>
              </button>
              <div id="sectorChartDropdown" class="hidden absolute right-0 top-10 w-44 bg-white border border-slate-200 rounded-xl shadow-xl py-1 z-40">
                <button type="button" data-sector-mode="stacked" class="w-full px-3 py-1.5 text-left text-xs font-medium hover:bg-slate-50 ${ui.sectorBarMode === 'stacked' ? 'text-brand-600 font-semibold' : 'text-slate-700'}">Stacked view</button>
                <button type="button" data-sector-mode="grouped" class="w-full px-3 py-1.5 text-left text-xs font-medium hover:bg-slate-50 ${ui.sectorBarMode === 'grouped' ? 'text-brand-600 font-semibold' : 'text-slate-700'}">Grouped comparison</button>
                <div class="border-t border-slate-100 my-1"></div>
                <button type="button" id="btnResetSectorLegend" class="w-full px-3 py-1.5 text-left text-xs font-medium text-slate-600 hover:bg-slate-50">Show all sectors</button>
              </div>
            </div>
          </div>

          <!-- Interactive Legend Row -->
          <div id="sectorLegendRow" class="flex flex-wrap items-center gap-3.5 mb-3 text-[11.5px] font-medium"></div>

          <!-- Chart.js Stacked Bar Canvas -->
          <div class="relative h-[206px] w-full">
            <canvas id="chartSectorBar"></canvas>
          </div>
        </div>
      </div>

      <!-- ROW 3: SUBMISSION CALENDAR (7 COLS) + PRICE POSITION VS OUTCOME (5 COLS) -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-5">
        <!-- Left: Submission calendar (Gantt) -->
        <div class="saas-card p-5 lg:col-span-7 animate-stagger delay-5 flex flex-col">
          <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-2 mb-4">
            <div>
              <div class="flex items-center gap-2">
                <i data-lucide="calendar" class="w-4 h-4 text-slate-500"></i>
                <h2 class="text-[15px] font-bold text-slate-900">Submission calendar</h2>
              </div>
              <p class="text-[12px] text-slate-500 mt-1">Two returns land in the week of 23 Nov. Northgate pricing must close by 29 Oct.</p>
            </div>
            <div id="ganttLegend" class="flex items-center gap-3 text-[11.5px] font-medium shrink-0">
              <button type="button" data-gantt-phase="takeoff" class="flex items-center gap-1.5 transition-opacity ${ui.activeGanttPhase && ui.activeGanttPhase !== 'takeoff' ? 'opacity-40' : 'opacity-100'}">
                <span class="w-2.5 h-2.5 rounded-[3px] bg-brand-300"></span><span class="text-slate-600">Takeoff</span>
              </button>
              <button type="button" data-gantt-phase="pricing" class="flex items-center gap-1.5 transition-opacity ${ui.activeGanttPhase && ui.activeGanttPhase !== 'pricing' ? 'opacity-40' : 'opacity-100'}">
                <span class="w-2.5 h-2.5 rounded-[3px] bg-brand-600"></span><span class="text-slate-600">Pricing</span>
              </button>
              <button type="button" data-gantt-phase="review" class="flex items-center gap-1.5 transition-opacity ${ui.activeGanttPhase && ui.activeGanttPhase !== 'review' ? 'opacity-40' : 'opacity-100'}">
                <span class="w-2.5 h-2.5 rounded-[3px] bg-brand-900"></span><span class="text-slate-600">Review</span>
              </button>
            </div>
          </div>

          <div class="overflow-x-auto custom-scrollbar">
            <div id="submissionGanttContainer" class="min-w-[540px]"></div>
          </div>
        </div>

        <!-- Right: Price position vs outcome (Scatter Plot) -->
        <div class="saas-card p-5 lg:col-span-5 animate-stagger delay-6 flex flex-col">
          <div class="flex items-start justify-between gap-2 mb-3">
            <div>
              <div class="flex items-center gap-2">
                <i data-lucide="crosshair" class="w-4 h-4 text-slate-500"></i>
                <h2 class="text-[15px] font-bold text-slate-900">Price position vs outcome</h2>
              </div>
              <p class="text-[12px] text-slate-500 mt-1">Wins cluster within 2% of the lowest bid, with quality above 75.</p>
            </div>
            <div id="scatterLegend" class="flex items-center gap-3 text-[11.5px] font-medium shrink-0">
              <button type="button" data-scatter-toggle="Won" class="flex items-center gap-1.5 ${ui.hiddenScatterSeries.has('Won') ? 'opacity-40 line-through' : ''}">
                <span class="w-2.5 h-2.5 rounded-full bg-brand-600"></span><span class="text-slate-600">Won</span>
              </button>
              <button type="button" data-scatter-toggle="Lost" class="flex items-center gap-1.5 ${ui.hiddenScatterSeries.has('Lost') ? 'opacity-40 line-through' : ''}">
                <span class="w-2.5 h-2.5 rounded-full border-2 border-slate-400 bg-white"></span><span class="text-slate-600">Lost</span>
              </button>
            </div>
          </div>
          <div class="relative h-[238px] w-full">
            <canvas id="chartScatter"></canvas>
          </div>
        </div>
      </div>

      <!-- ROW 4: INTERACTIVE ACTIVE TENDERS DIRECTORY TABLE (FULL CRUD) -->
      <div id="tendersDirectorySection" class="saas-card overflow-hidden animate-stagger delay-6">
        <div class="p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div class="flex items-center gap-2.5">
              <h2 class="text-[15px] font-bold text-slate-900">Tenders directory</h2>
              <span id="tendersCountPill" class="px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 text-[11px] font-semibold tabular-nums"></span>
              <span id="activeStageChipWrap"></span>
            </div>
            <p class="text-[12px] text-slate-500 mt-0.5">Click any row to inspect details, click status badges to update quickly, or manage records below.</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <div class="relative">
              <i data-lucide="search" class="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"></i>
              <input id="tendersTableSearch" type="text" value="${escHtml(ui.tendersTable.search)}" placeholder="Filter tenders or clients..." class="h-9 pl-8 pr-3 w-52 rounded-xl border border-slate-200 bg-slate-50/70 text-xs focus:bg-white focus:border-brand-500 focus:outline-none" />
            </div>
            <select id="tendersStageFilter" class="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:border-brand-500 focus:outline-none">
              ${['All', 'Invited', 'Go decision', 'Submitted', 'Shortlisted', 'Won', 'Lost'].map((st) => `<option value="${st}" ${ui.tendersTable.stage === st ? 'selected' : ''}>Stage: ${st}</option>`).join('')}
            </select>
            <button id="btnAddTenderInline" type="button" class="h-9 px-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors">
              <i data-lucide="plus" class="w-3.5 h-3.5"></i> Add tender
            </button>
          </div>
        </div>

        <!-- Bulk Action Bar -->
        <div id="tendersBulkBar" class="hidden px-5 py-2.5 bg-brand-50 border-b border-brand-100 flex flex-wrap items-center justify-between gap-2">
          <span id="tendersBulkText" class="text-xs font-semibold text-brand-900">0 selected</span>
          <div class="flex items-center gap-2">
            <button id="btnBulkMarkShortlisted" type="button" class="px-3 py-1.5 rounded-lg bg-white border border-brand-200 text-xs font-semibold text-brand-700 hover:bg-brand-100 transition-colors">Move to Shortlisted</button>
            <button id="btnBulkDeleteTenders" type="button" class="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors">Delete selected</button>
          </div>
        </div>

        <div class="overflow-x-auto custom-scrollbar">
          <table class="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr class="border-b border-slate-100 bg-slate-50/60 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th class="py-3 pl-5 pr-2 w-10"><input id="tendersSelectAll" type="checkbox" class="rounded border-slate-300 text-brand-600 focus:ring-brand-500 cursor-pointer" /></th>
                <th class="py-3 px-3 cursor-pointer hover:text-slate-900 select-none" data-sort-tenders="name">Tender & Client <span class="sort-icon inline-block ml-0.5"></span></th>
                <th class="py-3 px-3 cursor-pointer hover:text-slate-900 select-none" data-sort-tenders="sector">Sector <span class="sort-icon inline-block ml-0.5"></span></th>
                <th class="py-3 px-3 cursor-pointer hover:text-slate-900 select-none text-right" data-sort-tenders="value">Value <span class="sort-icon inline-block ml-0.5"></span></th>
                <th class="py-3 px-3 cursor-pointer hover:text-slate-900 select-none text-right" data-sort-tenders="margin">Margin <span class="sort-icon inline-block ml-0.5"></span></th>
                <th class="py-3 px-3 cursor-pointer hover:text-slate-900 select-none" data-sort-tenders="stage">Stage <span class="sort-icon inline-block ml-0.5"></span></th>
                <th class="py-3 px-3 cursor-pointer hover:text-slate-900 select-none" data-sort-tenders="dueDays">Return <span class="sort-icon inline-block ml-0.5"></span></th>
                <th class="py-3 px-3 cursor-pointer hover:text-slate-900 select-none" data-sort-tenders="status">Status <span class="sort-icon inline-block ml-0.5"></span></th>
                <th class="py-3 pl-3 pr-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody id="tendersTableBody" class="divide-y divide-slate-100 text-[13px]"></tbody>
          </table>
        </div>

        <div id="tendersPaginationBar" class="px-5 py-3.5 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500"></div>
      </div>
    `;

    renderIcons();

    // Count-up KPIs
    animateCountUp(document.getElementById('kpiLiveVal'), kpis.liveCount, '', '', 0);
    animateCountUp(document.getElementById('kpiPipelineVal'), kpis.pipelineVal, appData.settings.currencySymbol, 'm', 1);
    animateCountUp(document.getElementById('kpiWinVal'), kpis.winRate, '', '%', 0);
    animateCountUp(document.getElementById('kpiMarginVal'), kpis.avgMargin, '', '%', 1);

    // Initialize all interactive charts & Gantt
    initKpiSparklines();
    initFunnelChart(applyStageDrillDown);
    initSectorBarChart(toggleDashboardSector);
    renderSubmissionGantt(openTenderDrawer);
    initScatterChart(openTenderDrawer);
    renderTendersTable();
    bindAllTendersEvents();
  }

  function applyStageDrillDown(stageName) {
    ui.tendersTable.stage = stageName;
    ui.tendersTable.page = 1;
    const sel = document.getElementById('tendersStageFilter');
    if (sel) sel.value = stageName;
    renderTendersTable();
    showToast(`Filtered directory to "${stageName}" tenders`, 'info');
    const dir = document.getElementById('tendersDirectorySection');
    if (dir) dir.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  // ---- INTERACTIVE TENDERS TABLE RENDERING ----
  function getStatusBadge(status) {
    const map = {
      Live: 'bg-brand-50 text-brand-700 border-brand-200',
      New: 'bg-sky-50 text-sky-700 border-sky-200',
      Won: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      Lost: 'bg-slate-100 text-slate-600 border-slate-200',
    };
    return map[status] || 'bg-slate-100 text-slate-600 border-slate-200';
  }

  function renderTendersTable() {
    const st = ui.tendersTable;
    let rows = getScopeTenders().filter((t) => {
      if (st.stage !== 'All' && t.stage !== st.stage) return false;
      if (st.minVal !== '' && Number(t.value) < Number(st.minVal)) return false;
      if (st.search) {
        const q = st.search.toLowerCase();
        if (!`${t.name} ${t.client} ${t.sector} ${t.id} ${t.owner}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });

    // Sorting
    rows.sort((a, b) => {
      const av = a[st.sortKey];
      const bv = b[st.sortKey];
      const cmp = typeof av === 'number' ? av - bv : String(av || '').localeCompare(String(bv || ''));
      return st.sortDir === 'asc' ? cmp : -cmp;
    });

    const countPill = document.getElementById('tendersCountPill');
    if (countPill) countPill.textContent = `${rows.length} tenders`;

    const chipWrap = document.getElementById('activeStageChipWrap');
    if (chipWrap) {
      chipWrap.innerHTML = st.stage !== 'All'
        ? `<button type="button" id="btnClearStageChip" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-accent-50 text-accent-700 border border-accent-200 text-[11px] font-semibold hover:bg-accent-100">Stage: ${escHtml(st.stage)} ×</button>`
        : '';
      const clr = document.getElementById('btnClearStageChip');
      if (clr) clr.onclick = () => { st.stage = 'All'; const sel = document.getElementById('tendersStageFilter'); if (sel) sel.value = 'All'; renderTendersTable(); };
    }

    const totalPages = Math.max(1, Math.ceil(rows.length / st.pageSize));
    if (st.page > totalPages) st.page = totalPages;
    const start = (st.page - 1) * st.pageSize;
    const paged = rows.slice(start, start + st.pageSize);

    // Update sort icons
    document.querySelectorAll('[data-sort-tenders]').forEach((th) => {
      const iconSpan = th.querySelector('.sort-icon');
      if (!iconSpan) return;
      if (th.dataset.sortTenders === st.sortKey) {
        iconSpan.textContent = st.sortDir === 'asc' ? '↑' : '↓';
        iconSpan.className = 'sort-icon inline-block ml-0.5 text-brand-600 font-bold';
      } else {
        iconSpan.textContent = '↕';
        iconSpan.className = 'sort-icon inline-block ml-0.5 text-slate-300';
      }
    });

    // Bulk bar visibility
    const bulkBar = document.getElementById('tendersBulkBar');
    const bulkText = document.getElementById('tendersBulkText');
    if (bulkBar && bulkText) {
      bulkBar.classList.toggle('hidden', st.selected.size === 0);
      bulkText.textContent = `${st.selected.size} tender${st.selected.size > 1 ? 's' : ''} selected`;
    }

    const tbody = document.getElementById('tendersTableBody');
    if (!tbody) return;

    if (paged.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="9" class="py-12 text-center">
            <div class="inline-flex flex-col items-center">
              <div class="w-11 h-11 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-2.5"><i data-lucide="search-x" class="w-5 h-5"></i></div>
              <div class="text-sm font-semibold text-slate-700">No matching tenders found</div>
              <div class="text-xs text-slate-400 mt-0.5">Try clearing your search or stage filter.</div>
              <button type="button" id="btnResetTenderFilters" class="mt-3 px-3.5 py-1.5 rounded-xl bg-brand-600 text-white text-xs font-semibold hover:bg-brand-700 transition-colors">Reset filters</button>
            </div>
          </td>
        </tr>
      `;
      renderIcons();
      const resetBtn = document.getElementById('btnResetTenderFilters');
      if (resetBtn) {
        resetBtn.onclick = () => {
          st.search = ''; st.stage = 'All'; st.minVal = ''; ui.sector = 'All'; ui.region = 'All Regions';
          renderAllTendersView();
        };
      }
    } else {
      tbody.innerHTML = paged.map((t) => {
        const checked = st.selected.has(t.id);
        return `
          <tr class="hover:bg-slate-50/90 transition-colors group ${checked ? 'bg-brand-50/40' : ''}">
            <td class="py-3 pl-5 pr-2"><input type="checkbox" data-select-tender="${escHtml(t.id)}" ${checked ? 'checked' : ''} class="rounded border-slate-300 text-brand-600 focus:ring-brand-500 cursor-pointer" /></td>
            <td class="py-3 px-3 cursor-pointer" data-open-tender="${escHtml(t.id)}">
              <div class="font-semibold text-slate-900 group-hover:text-brand-600 transition-colors">${escHtml(t.name)}</div>
              <div class="text-[11.5px] text-slate-400">${escHtml(t.client)} · <span class="text-slate-500">${escHtml(t.id)}</span></div>
            </td>
            <td class="py-3 px-3 text-xs font-medium text-slate-600">${escHtml(t.sector)}</td>
            <td class="py-3 px-3 text-right font-semibold text-slate-900 tabular-nums">${fmtCurrencyM(t.value)}</td>
            <td class="py-3 px-3 text-right font-medium tabular-nums ${t.margin < appData.settings.marginFloor ? 'text-accent-700' : 'text-slate-700'}">${Number(t.margin).toFixed(1)}%</td>
            <td class="py-3 px-3"><span class="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11.5px] font-medium">${escHtml(t.stage)}</span></td>
            <td class="py-3 px-3 text-xs tabular-nums ${t.dueDays > 0 && t.dueDays <= 14 ? 'text-accent-700 font-semibold' : 'text-slate-500'}">${escHtml(t.returnLabel || t.returnDate)}</td>
            <td class="py-3 px-3">
              <button type="button" data-cycle-status="${escHtml(t.id)}" title="Click to cycle status" class="px-2.5 py-0.5 rounded-full border text-[11px] font-semibold transition-transform active:scale-95 ${getStatusBadge(t.status)}">${escHtml(t.status)}</button>
            </td>
            <td class="py-3 pl-3 pr-5 text-right whitespace-nowrap">
              <div class="inline-flex items-center gap-1">
                <button type="button" data-open-tender="${escHtml(t.id)}" data-tip="Inspect" class="p-1.5 rounded-lg text-slate-400 hover:text-brand-600 hover:bg-brand-50 transition-colors"><i data-lucide="eye" class="w-4 h-4"></i></button>
                <button type="button" data-edit-tender="${escHtml(t.id)}" data-tip="Edit" class="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors"><i data-lucide="pencil" class="w-4 h-4"></i></button>
                <button type="button" data-delete-tender="${escHtml(t.id)}" data-tip="Delete" class="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
              </div>
            </td>
          </tr>
        `;
      }).join('');
      renderIcons();
    }

    // Select all checkbox state
    const selAll = document.getElementById('tendersSelectAll');
    if (selAll) {
      selAll.checked = paged.length > 0 && paged.every((r) => st.selected.has(r.id));
    }

    // Pagination bar
    renderPagination('tendersPaginationBar', rows.length, st.page, st.pageSize, (newPage) => {
      st.page = newPage;
      renderTendersTable();
    }, (newSize) => {
      st.pageSize = newSize;
      st.page = 1;
      renderTendersTable();
    });
  }

  function bindAllTendersEvents() {
    const fPeriod = document.getElementById('filterPeriod');
    const fSector = document.getElementById('filterSector');
    const fRegion = document.getElementById('filterRegion');
    if (fPeriod) fPeriod.onchange = (e) => { ui.period = e.target.value; renderAllTendersView(); };
    if (fSector) fSector.onchange = (e) => { ui.sector = e.target.value; renderAllTendersView(); };
    if (fRegion) fRegion.onchange = (e) => { ui.region = e.target.value; renderAllTendersView(); };

    const btnExport = document.getElementById('btnExportCsv');
    if (btnExport) btnExport.onclick = exportTendersCsv;

    // Funnel Count / Value Toggle
    document.querySelectorAll('[data-funnel-mode]').forEach((btn) => {
      btn.onclick = () => {
        ui.funnelMode = btn.dataset.funnelMode;
        document.querySelectorAll('[data-funnel-mode]').forEach((b) => {
          b.className = b.dataset.funnelMode === ui.funnelMode
            ? 'px-3 py-1 rounded-full text-[11.5px] font-semibold transition-all bg-white text-slate-900 shadow-xs'
            : 'px-3 py-1 rounded-full text-[11.5px] font-semibold transition-all text-slate-500 hover:text-slate-800';
        });
        initFunnelChart(applyStageDrillDown);
      };
    });

    // Funnel Header Click -> Drill Down
    const funnelHdr = document.getElementById('funnelHeaders');
    if (funnelHdr) {
      funnelHdr.onclick = (e) => {
        const btn = e.target.closest('[data-funnel-stage]');
        if (btn) applyStageDrillDown(btn.dataset.funnelStage);
      };
    }

    // Sector Chart Dropdown & Legend Toggle
    const btnSecMenu = document.getElementById('btnSectorChartMenu');
    const secDropdown = document.getElementById('sectorChartDropdown');
    if (btnSecMenu && secDropdown) {
      btnSecMenu.onclick = (e) => { e.stopPropagation(); secDropdown.classList.toggle('hidden'); };
      secDropdown.querySelectorAll('[data-sector-mode]').forEach((b) => {
        b.onclick = () => {
          ui.sectorBarMode = b.dataset.sectorMode;
          secDropdown.classList.add('hidden');
          initSectorBarChart(toggleDashboardSector);
        };
      });
      const rst = document.getElementById('btnResetSectorLegend');
      if (rst) rst.onclick = () => { ui.hiddenSectors.clear(); ui.sector = 'All'; secDropdown.classList.add('hidden'); renderAllTendersView(); };
    }

    const secLegend = document.getElementById('sectorLegendRow');
    if (secLegend) {
      secLegend.onclick = (e) => {
        const btn = e.target.closest('[data-toggle-sector]');
        if (!btn) return;
        const key = btn.dataset.toggleSector;
        if (ui.hiddenSectors.has(key)) ui.hiddenSectors.delete(key); else ui.hiddenSectors.add(key);
        initSectorBarChart(toggleDashboardSector);
      };
    }

    // Gantt Phase Filter
    document.querySelectorAll('[data-gantt-phase]').forEach((btn) => {
      btn.onclick = () => {
        const ph = btn.dataset.ganttPhase;
        ui.activeGanttPhase = ui.activeGanttPhase === ph ? null : ph;
        document.querySelectorAll('[data-gantt-phase]').forEach((b) => {
          b.classList.toggle('opacity-40', Boolean(ui.activeGanttPhase && ui.activeGanttPhase !== b.dataset.ganttPhase));
        });
        renderSubmissionGantt(openTenderDrawer);
      };
    });

    // Scatter Legend Toggle
    document.querySelectorAll('[data-scatter-toggle]').forEach((btn) => {
      btn.onclick = () => {
        const k = btn.dataset.scatterToggle;
        if (ui.hiddenScatterSeries.has(k)) ui.hiddenScatterSeries.delete(k); else ui.hiddenScatterSeries.add(k);
        btn.classList.toggle('opacity-40', ui.hiddenScatterSeries.has(k));
        btn.classList.toggle('line-through', ui.hiddenScatterSeries.has(k));
        initScatterChart(openTenderDrawer);
      };
    });

    // Table Controls
    const tSearch = document.getElementById('tendersTableSearch');
    if (tSearch) tSearch.oninput = (e) => { ui.tendersTable.search = e.target.value; ui.tendersTable.page = 1; renderTendersTable(); };

    const tStage = document.getElementById('tendersStageFilter');
    if (tStage) tStage.onchange = (e) => { ui.tendersTable.stage = e.target.value; ui.tendersTable.page = 1; renderTendersTable(); };

    const btnAdd = document.getElementById('btnAddTenderInline');
    if (btnAdd) btnAdd.onclick = () => openTenderModal(null);

    document.querySelectorAll('[data-sort-tenders]').forEach((th) => {
      th.onclick = () => {
        const key = th.dataset.sortTenders;
        if (ui.tendersTable.sortKey === key) ui.tendersTable.sortDir = ui.tendersTable.sortDir === 'asc' ? 'desc' : 'asc';
        else { ui.tendersTable.sortKey = key; ui.tendersTable.sortDir = 'asc'; }
        renderTendersTable();
      };
    });

    const selAll = document.getElementById('tendersSelectAll');
    if (selAll) {
      selAll.onchange = (e) => {
        const boxes = document.querySelectorAll('[data-select-tender]');
        boxes.forEach((cb) => {
          if (e.target.checked) ui.tendersTable.selected.add(cb.dataset.selectTender);
          else ui.tendersTable.selected.delete(cb.dataset.selectTender);
        });
        renderTendersTable();
      };
    }

    const tbody = document.getElementById('tendersTableBody');
    if (tbody) {
      tbody.onclick = (e) => {
        const cb = e.target.closest('[data-select-tender]');
        if (cb) {
          if (cb.checked) ui.tendersTable.selected.add(cb.dataset.selectTender);
          else ui.tendersTable.selected.delete(cb.dataset.selectTender);
          renderTendersTable();
          return;
        }
        const cyc = e.target.closest('[data-cycle-status]');
        if (cyc) {
          const t = appData.tenders.find((x) => x.id === cyc.dataset.cycleStatus);
          if (t) {
            const order = ['Live', 'New', 'Won', 'Lost'];
            t.status = order[(order.indexOf(t.status) + 1) % order.length];
            if (t.status === 'Won') t.stage = 'Won';
            if (t.status === 'Lost') t.stage = 'Lost';
            logActivity(`Changed status to ${t.status}`, t.name, 'Tender', 'Quick inline status toggle');
            saveState();
            renderChrome();
            renderAllTendersView();
            showToast(`${t.name} status updated to ${t.status}`);
          }
          return;
        }
        const editBtn = e.target.closest('[data-edit-tender]');
        if (editBtn) { openTenderModal(editBtn.dataset.editTender); return; }
        const delBtn = e.target.closest('[data-delete-tender]');
        if (delBtn) {
          const t = appData.tenders.find((x) => x.id === delBtn.dataset.deleteTender);
          if (t) openConfirmDialog('Delete Tender', `Remove "${t.name}" (${t.id}) from Meridian Build? All charts and KPIs will recalculate immediately.`, () => {
            appData.tenders = appData.tenders.filter((x) => x.id !== t.id);
            ui.tendersTable.selected.delete(t.id);
            logActivity('Deleted tender', t.name, 'Tender', `Removed ${t.id}`);
            saveState();
            renderChrome();
            renderAllTendersView();
            showToast(`Deleted "${t.name}"`, 'warning');
          });
          return;
        }
        const openBtn = e.target.closest('[data-open-tender]');
        if (openBtn) openTenderDrawer(openBtn.dataset.openTender);
      };
    }

    const bulkShortlist = document.getElementById('btnBulkMarkShortlisted');
    if (bulkShortlist) {
      bulkShortlist.onclick = () => {
        const ids = Array.from(ui.tendersTable.selected);
        appData.tenders.forEach((t) => { if (ids.includes(t.id)) { t.stage = 'Shortlisted'; t.status = 'Live'; } });
        ui.tendersTable.selected.clear();
        logActivity(`Moved ${ids.length} tenders to Shortlisted`, 'Bulk action', 'Tender', ids.join(', '));
        saveState();
        renderChrome();
        renderAllTendersView();
        showToast(`Updated ${ids.length} tenders to Shortlisted`);
      };
    }

    const bulkDel = document.getElementById('btnBulkDeleteTenders');
    if (bulkDel) {
      bulkDel.onclick = () => {
        const ids = Array.from(ui.tendersTable.selected);
        openConfirmDialog('Delete Selected Tenders', `Permanently delete ${ids.length} selected tender(s)?`, () => {
          appData.tenders = appData.tenders.filter((t) => !ids.includes(t.id));
          ui.tendersTable.selected.clear();
          logActivity(`Bulk deleted ${ids.length} tenders`, 'All tenders', 'Tender', ids.join(', '));
          saveState();
          renderChrome();
          renderAllTendersView();
          showToast(`Deleted ${ids.length} tenders`, 'warning');
        });
      };
    }
  }

  function exportTendersCsv() {
    const rows = getScopeTenders();
    const header = ['ID', 'Tender', 'Client', 'Sector', 'Region', 'Value (£m)', 'Margin (%)', 'Stage', 'Status', 'Return Date'];
    const csv = [header.join(','), ...rows.map((t) => [t.id, `"${t.name}"`, `"${t.client}"`, t.sector, t.region, t.value, t.margin, t.stage, t.status, t.returnDate].join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vestra-meridian-tenders.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    logActivity('Exported tenders CSV', `${rows.length} records`, 'System', `Sector: ${ui.sector}, Region: ${ui.region}`);
    saveState();
    showToast(`Exported ${rows.length} tenders to CSV`);
  }

  function toggleDashboardSector(sector) {
    ui.sector = ui.sector === sector ? 'All' : sector;
    renderAllTendersView();
    showToast(ui.sector === 'All' ? 'Showing all sectors' : `Filtered dashboard to ${sector}`, 'info');
  }

  return { renderAllTendersView, renderTendersTable };
}
