import Chart from 'chart.js/auto';
import { appData, getPeriodFactor, getScopeTenders, ui } from '../state/workspace.js';
import { escHtml, hideTooltip, showTooltip } from '../ui/presentation.js';

const chartInstances = {};
export function destroyAllCharts() {
  Object.keys(chartInstances).forEach((key) => {
    try {
      if (chartInstances[key]) chartInstances[key].destroy();
    } catch (e) {}
    delete chartInstances[key];
  });
}
export function registerChart(key, canvasEl, config) {
  if (!canvasEl) return null;
  if (chartInstances[key]) {
    try { chartInstances[key].destroy(); } catch (e) {}
  }
  chartInstances[key] = new Chart(canvasEl, config);
  return chartInstances[key];
}

// ---- KPI SPARKLINES (Real Chart.js) ----
export function initKpiSparklines() {
  const commonOpts = (color) => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        enabled: true,
        backgroundColor: '#18181B',
        titleFont: { size: 10 },
        bodyFont: { size: 11, weight: '600' },
        padding: 6,
        displayColors: false,
        callbacks: { title: () => '' }
      }
    },
    scales: { x: { display: false }, y: { display: false } },
    elements: {
      line: { tension: 0.4, borderWidth: 2, borderColor: color },
      point: { radius: (ctx) => (ctx.dataIndex === ctx.dataset.data.length - 1 ? 3 : 0), hoverRadius: 4, backgroundColor: color, borderColor: '#fff', borderWidth: 1.5 }
    }
  });

  const makeSpark = (id, key, data, color, fillRgba) => {
    const canvas = document.getElementById(id);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 36);
    grad.addColorStop(0, fillRgba);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    registerChart(key, canvas, {
      type: 'line',
      data: { labels: ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7'], datasets: [{ data, fill: true, backgroundColor: grad }] },
      options: commonOpts(color)
    });
  };

  makeSpark('sparkLive', 'sparkLive', [7, 9, 8, 11, 10, 13, 12], '#4F46E5', 'rgba(79,70,229,0.16)');
  makeSpark('sparkPipeline', 'sparkPipeline', [124, 132, 140, 148, 161, 174, 186.4], '#6366F1', 'rgba(99,102,241,0.16)');
  makeSpark('sparkWinRate', 'sparkWinRate', [24, 26, 25, 29, 28, 31, 32], '#4F46E5', 'rgba(79,70,229,0.16)');
  makeSpark('sparkMargin', 'sparkMargin', [7.6, 7.5, 7.3, 7.4, 7.1, 7.0, 6.8], '#D97706', 'rgba(217,119,6,0.16)');
}

// ---- TENDER PIPELINE FUNNEL CHART (Chart.js + Diagonal Hatch & Connector Plugin) ----
function createDiagonalHatchPattern(strokeColor, bgColor) {
  const pCanvas = document.createElement('canvas');
  pCanvas.width = 8;
  pCanvas.height = 8;
  const pCtx = pCanvas.getContext('2d');
  pCtx.fillStyle = bgColor;
  pCtx.fillRect(0, 0, 8, 8);
  pCtx.strokeStyle = strokeColor;
  pCtx.lineWidth = 1.25;
  pCtx.beginPath();
  pCtx.moveTo(-2, 8);
  pCtx.lineTo(8, -2);
  pCtx.moveTo(6, 10);
  pCtx.lineTo(10, 6);
  pCtx.stroke();
  return pCtx.createPattern(pCanvas, 'repeat');
}

export function initFunnelChart(onStageSelected) {
  const factor = getPeriodFactor();
  const scoped = getScopeTenders();
  const scale = ui.sector === 'All' && ui.region === 'Yorkshire' ? 1 : Math.max(0.25, scoped.length / 12);

  // Compute stage data synced with live CRUD additions
  const extraTenders = Math.max(0, appData.tenders.length - 12);
  const stages = [
    { name: 'Invited', count: Math.max(1, Math.round((46 + extraTenders) * factor * scale)), value: Math.round((512 + extraTenders * 14) * factor * scale), conv: '63%', weak: false },
    { name: 'Go decision', count: Math.max(1, Math.round((29 + extraTenders) * factor * scale)), value: Math.round((341 + extraTenders * 10) * factor * scale), conv: '76%', weak: false },
    { name: 'Submitted', count: Math.max(1, Math.round(22 * factor * scale)), value: Math.round(268 * factor * scale), conv: '55%', weak: true },
    { name: 'Shortlisted', count: Math.max(1, Math.round((12 + scoped.filter((t) => t.stage === 'Shortlisted').length - 4) * factor * scale)), value: Math.round(151 * factor * scale), conv: '58%', weak: false },
    { name: 'Won', count: Math.max(1, Math.round((7 + Math.max(0, scoped.filter((t) => t.stage === 'Won').length - 2)) * factor * scale)), value: Math.round(84 * factor * scale), conv: '', weak: false },
  ];

  // Render aligned stage headers above the chart
  const hdrEl = document.getElementById('funnelHeaders');
  if (hdrEl) {
    hdrEl.innerHTML = stages.map((st) => `
      <button type="button" data-funnel-stage="${escHtml(st.name)}" class="group text-center py-1 rounded-xl hover:bg-slate-50 transition-colors">
        <div class="text-[11px] font-medium text-slate-500 group-hover:text-brand-600 truncate">${escHtml(st.name)}</div>
        <div class="text-[18px] font-bold text-slate-900 leading-tight mt-0.5 tabular-nums">${ui.funnelMode === 'count' ? st.count : appData.settings.currencySymbol + st.value + 'm'}</div>
        <div class="text-[10.5px] text-slate-400 tabular-nums">${ui.funnelMode === 'count' ? appData.settings.currencySymbol + st.value + 'm' : st.count + ' tenders'}</div>
      </button>
    `).join('');
  }

  const canvas = document.getElementById('chartFunnel');
  if (!canvas) return;

  const hatchDefault = createDiagonalHatchPattern('#CBD5E1', '#F8FAFC');
  const hatchActive = createDiagonalHatchPattern('#A5B4FC', '#EEF2FF');

  const funnelDecorPlugin = {
    id: 'funnelDecor',
    beforeDatasetsDraw(chart) {
      const { ctx, chartArea } = chart;
      const meta = chart.getDatasetMeta(0);
      if (!meta || !meta.data || meta.data.length < 2) return;
      ctx.save();
      // Draw soft shaded connector polygons between bars (exact 1:1 visual match)
      for (let i = 0; i < meta.data.length - 1; i++) {
        const b1 = meta.data[i];
        const b2 = meta.data[i + 1];
        const x1 = b1.x + b1.width / 2;
        const x2 = b2.x - b2.width / 2;
        const y1 = b1.y;
        const y2 = b2.y;
        const grad = ctx.createLinearGradient(0, Math.min(y1, y2), 0, chartArea.bottom);
        grad.addColorStop(0, 'rgba(99, 102, 241, 0.14)');
        grad.addColorStop(1, 'rgba(99, 102, 241, 0.03)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x2, chartArea.bottom);
        ctx.lineTo(x1, chartArea.bottom);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    },
    afterDatasetsDraw(chart) {
      const { ctx, chartArea } = chart;
      const meta = chart.getDatasetMeta(0);
      if (!meta || !meta.data) return;
      ctx.save();
      meta.data.forEach((bar, i) => {
        const left = bar.x - bar.width / 2;
        const right = bar.x + bar.width / 2;
        // Bold top accent cap on stages 0..3, solid fill on Won stage
        if (i < 4) {
          ctx.fillStyle = i === 3 ? '#4F46E5' : '#6366F1';
          ctx.beginPath();
          ctx.roundRect(left, bar.y, bar.width, 3.5, 2);
          ctx.fill();
        }
        // Conversion % pill in valley between bars
        if (i < stages.length - 1 && stages[i].conv) {
          const nextBar = meta.data[i + 1];
          const midX = (right + (nextBar.x - nextBar.width / 2)) / 2;
          const pillY = chartArea.bottom - 14;
          ctx.font = '600 10.5px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = stages[i].weak ? '#D97706' : '#4F46E5';
          ctx.fillText(stages[i].conv, midX, pillY);
        }
      });
      ctx.restore();
    }
  };

  const values = stages.map((s) => (ui.funnelMode === 'count' ? s.count : s.value));
  registerChart('funnel', canvas, {
    type: 'bar',
    data: {
      labels: stages.map((s) => s.name),
      datasets: [{
        data: values,
        backgroundColor: (ctx) => {
          if (ctx.dataIndex === 4) return '#4F46E5';
          if (ctx.dataIndex === 3) return hatchActive;
          return hatchDefault;
        },
        hoverBackgroundColor: (ctx) => (ctx.dataIndex === 4 ? '#4338CA' : hatchActive),
        borderColor: (ctx) => (ctx.dataIndex === 3 ? '#6366F1' : 'transparent'),
        borderWidth: (ctx) => (ctx.dataIndex === 3 ? 1.5 : 0),
        borderRadius: { topLeft: 4, topRight: 4, bottomLeft: 2, bottomRight: 2 },
        barPercentage: 0.62,
        categoryPercentage: 0.88,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 480, easing: 'easeOutQuart' },
      onHover: (event, elements) => {
        canvas.style.cursor = elements.length ? 'pointer' : 'default';
        if (!elements.length) { hideTooltip(); return; }
        const idx = elements[0].index;
        const st = stages[idx];
        const prevConv = idx > 0 ? stages[idx - 1].conv : '100%';
        const html = `
          <div class="font-semibold text-[12.5px] text-white mb-2">${escHtml(st.name)}</div>
          <div class="flex items-center justify-between gap-5 py-0.5">
            <span class="flex items-center gap-1.5 text-slate-300"><span class="w-2 h-2 rounded-full bg-brand-400"></span>${st.count} tenders</span>
            <span class="font-semibold text-white tabular-nums">${escHtml(appData.settings.currencySymbol)}${st.value}m</span>
          </div>
          <div class="flex items-center justify-between gap-5 py-0.5">
            <span class="flex items-center gap-1.5 text-slate-300"><span class="w-2 h-2 rounded-full bg-accent-500"></span>Conversion</span>
            <span class="font-semibold text-white tabular-nums">${escHtml(prevConv)}</span>
          </div>
          <div class="mt-2 pt-1.5 border-t border-white/10 text-[11px] text-slate-400 flex items-center justify-between">
            <span>Click to filter directory</span><span>›</span>
          </div>
        `;
        const nativeEvt = event.native;
        if (nativeEvt) showTooltip(html, nativeEvt.clientX, nativeEvt.clientY);
      },
      onClick: (event, elements) => {
        if (!elements.length) return;
        const st = stages[elements[0].index];
        onStageSelected(st.name);
      },
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      scales: {
        x: { display: false },
        y: { display: false, beginAtZero: true, max: Math.max(...values) * 1.08 }
      }
    },
    plugins: [funnelDecorPlugin]
  });

  canvas.onmouseleave = () => hideTooltip();
}

// ---- PIPELINE VALUE BY SECTOR (Chart.js Stacked/Grouped Bar) ----
export function initSectorBarChart(onSectorSelected) {
  const months = ['N', 'D', 'J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O'];
  const fullMonths = ['November 2025', 'December 2025', 'January 2026', 'February 2026', 'March 2026', 'April 2026', 'May 2026', 'June 2026', 'July 2026', 'August 2026', 'September 2026', 'October 2026'];
  const factor = getPeriodFactor();
  const extraRes = appData.tenders.filter((t) => t.sector === 'Residential').reduce((a, t) => a + t.value, 0) - 74.2;
  const extraEdu = appData.tenders.filter((t) => t.sector === 'Education').reduce((a, t) => a + t.value, 0) - 45.5;
  const extraHlth = appData.tenders.filter((t) => t.sector === 'Health').reduce((a, t) => a + t.value, 0) - 35.2;
  const extraCom = appData.tenders.filter((t) => t.sector === 'Commercial').reduce((a, t) => a + t.value, 0) - 70.5;

  const sectorDefs = [
    { key: 'Residential', color: '#4F46E5', data: [58, 60, 62, 61, 64, 68, 70, 74, 76, 80, 82, 85].map((v, i) => Math.max(0, Math.round((v + (i === 11 ? extraRes : 0)) * factor))) },
    { key: 'Education', color: '#6366F1', data: [20, 21, 22, 20, 19, 25, 29, 32, 35, 38, 41, 44].map((v, i) => Math.max(0, Math.round((v + (i === 11 ? extraEdu : 0)) * factor))) },
    { key: 'Health', color: '#A5B4FC', data: [18, 19, 18, 20, 22, 23, 25, 26, 28, 29, 30, 31].map((v, i) => Math.max(0, Math.round((v + (i === 11 ? extraHlth : 0)) * factor))) },
    { key: 'Commercial', color: '#CBD5E1', data: [34, 34, 32, 30, 28, 27, 26, 25, 26, 25, 24, 24].map((v, i) => Math.max(0, Math.round((v + (i === 11 ? extraCom : 0)) * factor))) },
  ];

  // Render clickable interactive legend
  const legendEl = document.getElementById('sectorLegendRow');
  if (legendEl) {
    legendEl.innerHTML = sectorDefs.map((s) => {
      const isHidden = ui.hiddenSectors.has(s.key) || (ui.sector !== 'All' && ui.sector !== s.key);
      return `
        <button type="button" data-toggle-sector="${s.key}" class="flex items-center gap-1.5 transition-opacity ${isHidden ? 'opacity-35 line-through' : 'opacity-100 hover:opacity-80'}">
          <span class="w-2.5 h-2.5 rounded-[3px]" style="background:${s.color}"></span>
          <span class="text-slate-600">${s.key}</span>
        </button>
      `;
    }).join('');
  }

  const canvas = document.getElementById('chartSectorBar');
  if (!canvas) return;
  const isStacked = ui.sectorBarMode === 'stacked';

  const datasets = sectorDefs.map((s, idx) => ({
    label: s.key,
    data: s.data,
    backgroundColor: s.color,
    hoverBackgroundColor: s.color,
    hidden: ui.hiddenSectors.has(s.key) || (ui.sector !== 'All' && ui.sector !== s.key),
    borderRadius: idx === sectorDefs.length - 1 || !isStacked ? { topLeft: 4, topRight: 4 } : 0,
    barPercentage: isStacked ? 0.56 : 0.78,
    categoryPercentage: 0.78,
  }));

  registerChart('sectorBar', canvas, {
    type: 'bar',
    data: { labels: months, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      animation: { duration: 450 },
      onHover: (event, elements) => {
        canvas.style.cursor = elements.length ? 'pointer' : 'default';
        if (!elements.length) { hideTooltip(); return; }
        const idx = elements[0].index;
        let total = 0;
        const rows = sectorDefs.map((s) => {
          const hidden = ui.hiddenSectors.has(s.key) || (ui.sector !== 'All' && ui.sector !== s.key);
          if (hidden) return '';
          const val = s.data[idx];
          total += val;
          return `
            <div class="flex items-center justify-between gap-5 py-0.5">
              <span class="flex items-center gap-1.5 text-slate-300"><span class="w-2 h-2 rounded-full" style="background:${s.color}"></span>${s.key}</span>
              <span class="font-semibold text-white tabular-nums">${escHtml(appData.settings.currencySymbol)}${val}m</span>
            </div>
          `;
        }).join('');
        const html = `
          <div class="font-semibold text-[12.5px] text-white mb-2">${fullMonths[idx]}</div>
          ${rows}
          <div class="mt-2 pt-1.5 border-t border-white/10 text-[11px] text-slate-300 flex items-center justify-between">
            <span>Total ${escHtml(appData.settings.currencySymbol)}${total}m</span><span>›</span>
          </div>
        `;
        if (event.native) showTooltip(html, event.native.clientX, event.native.clientY);
      },
      onClick: (event, elements) => {
        if (!elements.length) return;
        const dsIdx = elements[0].datasetIndex;
        const chosenSector = sectorDefs[dsIdx]?.key;
        if (chosenSector) onSectorSelected(chosenSector);
      },
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      scales: {
        x: {
          stacked: isStacked,
          grid: { display: false },
          border: { display: false },
          ticks: { color: '#94A3B8', font: { size: 11, weight: '500' } }
        },
        y: {
          stacked: isStacked,
          beginAtZero: true,
          border: { display: false },
          grid: { color: '#F1F5F9', tickBorderDash: [4, 4] },
          ticks: {
            color: '#94A3B8',
            font: { size: 10.5 },
            maxTicksLimit: 5,
            callback: (v) => (v === 0 ? '0' : `${appData.settings.currencySymbol}${v}m`)
          }
        }
      }
    }
  });

  canvas.onmouseleave = () => hideTooltip();
}

// ---- SUBMISSION CALENDAR (INTERACTIVE GANTT TIMELINE) ----
export function renderSubmissionGantt(openTenderDrawer) {
  const container = document.getElementById('submissionGanttContainer');
  if (!container) return;
  const weeks = ['19 Oct', '26 Oct', '2 Nov', '9 Nov', '16 Nov', '23 Nov', '30 Nov', '7 Dec'];
  const activeTenders = getScopeTenders().filter((t) => (t.status === 'Live' || t.status === 'New') && t.ganttTakeoff > 0).slice(0, 6);

  if (!activeTenders.length) {
    container.innerHTML = `<div class="py-12 text-center text-xs text-slate-400">No upcoming tender submissions in this filter scope.</div>`;
    return;
  }

  const todayPct = 19.5; // Positioned cleanly between 19 Oct and 26 Oct just like screenshot
  const phaseOpacity = (phase) => (!ui.activeGanttPhase || ui.activeGanttPhase === phase ? 'opacity-100' : 'opacity-25');

  container.innerHTML = `
    <div class="relative">
      <!-- Week Header Row -->
      <div class="grid grid-cols-[164px_1fr] items-center pb-2.5 border-b border-slate-100">
        <div></div>
        <div class="grid grid-cols-8 text-[10.5px] font-medium text-slate-400 text-center">
          ${weeks.map((w) => `<span>${w}</span>`).join('')}
        </div>
      </div>

      <!-- Rows + Vertical Grid & Today Line -->
      <div class="relative">
        <!-- Background 8-column shading -->
        <div class="grid grid-cols-[164px_1fr] absolute inset-0 pointer-events-none">
          <div></div>
          <div class="grid grid-cols-8 h-full">
            ${weeks.map((_, idx) => `<div class="border-l border-slate-100/80 ${idx % 2 === 1 ? 'bg-slate-50/55' : ''}"></div>`).join('')}
          </div>
        </div>

        <!-- Dashed Amber "Today" Vertical Line -->
        <div class="grid grid-cols-[164px_1fr] absolute inset-0 pointer-events-none z-10">
          <div></div>
          <div class="relative h-full">
            <div style="left:${todayPct}%" class="absolute top-0 bottom-0 border-l-[1.5px] border-dashed border-accent-600/80"></div>
          </div>
        </div>

        <!-- Tender Rows -->
        <div class="relative z-10 divide-y divide-slate-100/60">
          ${activeTenders.map((t) => `
            <div data-gantt-id="${escHtml(t.id)}" class="gantt-row grid grid-cols-[164px_1fr] items-center py-2.5 hover:bg-brand-50/35 rounded-lg transition-colors cursor-pointer group">
              <div class="pr-3 pl-1 min-w-0">
                <div class="text-[12px] font-semibold text-slate-800 group-hover:text-brand-700 truncate leading-tight">${escHtml(t.name)}</div>
                <div class="text-[10.5px] text-slate-400 truncate mt-0.5 leading-tight">${escHtml(t.client)}</div>
              </div>
              <div class="relative h-5 flex items-center">
                <div style="left:${t.ganttStart}%; width:${Math.min(100 - t.ganttStart, t.ganttTakeoff + t.ganttPricing + t.ganttReview)}%;" class="absolute flex items-center h-[11px]">
                  <div style="width:${(t.ganttTakeoff / (t.ganttTakeoff + t.ganttPricing + t.ganttReview)) * 100}%" class="h-full bg-brand-300 rounded-l-full transition-opacity ${phaseOpacity('takeoff')}"></div>
                  <div style="width:${(t.ganttPricing / (t.ganttTakeoff + t.ganttPricing + t.ganttReview)) * 100}%" class="h-full bg-brand-600 transition-opacity ${phaseOpacity('pricing')}"></div>
                  <div style="width:${(t.ganttReview / (t.ganttTakeoff + t.ganttPricing + t.ganttReview)) * 100}%" class="h-full bg-brand-900 rounded-r-full transition-opacity ${phaseOpacity('review')}"></div>
                  <div class="gantt-diamond -ml-1 ring-2 ring-white"></div>
                </div>
              </div>
            </div>
          `).join('')}
        </div>

        <!-- Today Pill at bottom -->
        <div class="grid grid-cols-[164px_1fr] pt-2">
          <div></div>
          <div class="relative h-5">
            <span style="left:${todayPct}%" class="absolute -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-accent-600 text-white text-[10px] font-semibold shadow-xs">Today</span>
          </div>
        </div>
      </div>
    </div>
  `;

  // Hover tooltip + click to open drawer
  container.querySelectorAll('.gantt-row').forEach((row) => {
    const id = row.dataset.ganttId;
    const tender = appData.tenders.find((t) => t.id === id);
    if (!tender) return;
    row.addEventListener('mousemove', (e) => {
      const html = `
        <div class="font-semibold text-[12.5px] text-white mb-2">${escHtml(tender.name)}</div>
        <div class="flex items-center justify-between gap-5 py-0.5">
          <span class="flex items-center gap-1.5 text-slate-300"><span class="w-2 h-2 rounded-full bg-accent-500"></span>Return date</span>
          <span class="font-semibold text-white">${escHtml(tender.returnLabel)}</span>
        </div>
        <div class="flex items-center justify-between gap-5 py-0.5">
          <span class="flex items-center gap-1.5 text-slate-300"><span class="w-2 h-2 rounded-full bg-brand-400"></span>Pricing complete</span>
          <span class="font-semibold text-white tabular-nums">${tender.pricingPct}%</span>
        </div>
        <div class="mt-2 pt-1.5 border-t border-white/10 text-[11px] text-slate-400 flex items-center justify-between">
          <span>Click to open tender</span><span>›</span>
        </div>
      `;
      showTooltip(html, e.clientX, e.clientY);
    });
    row.addEventListener('mouseleave', hideTooltip);
    row.addEventListener('click', () => {
      hideTooltip();
      openTenderDrawer(tender.id);
    });
  });
}

// ---- PRICE POSITION VS OUTCOME (Chart.js Scatter + Win Zone Plugin) ----
export function initScatterChart(openTenderDrawer) {
  const canvas = document.getElementById('chartScatter');
  if (!canvas) return;

  const scoped = getScopeTenders();
  const wonPoints = [
    { x: 0.3, y: 82, name: 'Wharf Street Offices', id: 'TND-106', res: 'Won' },
    { x: 0.6, y: 88, name: 'Riverside Quarter', id: 'TND-102', res: 'Won' },
    { x: 0.9, y: 80, name: 'Meadowbank Primary', id: 'TND-107', res: 'Won' },
    { x: 1.2, y: 78, name: 'Harbour View Apartments', id: 'TND-108', res: 'Won' },
    { x: 1.4, y: 85, name: "St Anne's Health Centre", id: 'TND-104', res: 'Won' },
    { x: 1.7, y: 76, name: 'Oakwood Care Village', id: 'TND-110', res: 'Won' },
    { x: 1.9, y: 81, name: 'Northgate Academy', id: 'TND-101', res: 'Won' },
  ];
  const lostPoints = [
    { x: 1.4, y: 64, name: 'Aire Logistics Park', id: 'TND-105', res: 'Lost' },
    { x: 2.4, y: 69, name: 'Doncaster Civic Library', id: 'TND-111', res: 'Lost' },
    { x: 2.6, y: 72, name: 'Bridgewater Hub', id: 'TND-103', res: 'Lost' },
    { x: 3.1, y: 66, name: 'Sovereign Wharf', id: 'TND-112', res: 'Lost' },
    { x: 3.4, y: 79, name: 'Leeds Innovation Centre', id: 'TND-109', res: 'Lost' },
    { x: 3.8, y: 75, name: 'Parkway Medical', id: 'TND-104', res: 'Lost' },
    { x: 4.2, y: 71, name: 'Calder Retail Park', id: 'TND-109', res: 'Lost' },
    { x: 5.3, y: 62, name: 'Eastgate Retail', id: 'TND-112', res: 'Lost' },
    { x: 6.4, y: 68, name: 'Humber Logistics Hub', id: 'TND-112', res: 'Lost' },
    { x: 7.4, y: 74, name: 'Trent Distribution', id: 'TND-112', res: 'Lost' },
    { x: 9.2, y: 76, name: 'Central Plaza Phase 1', id: 'TND-109', res: 'Lost' },
  ];

  // Include any newly added custom tenders in scatter dynamically
  scoped.forEach((t) => {
    if (!wonPoints.some((p) => p.name === t.name) && !lostPoints.some((p) => p.name === t.name)) {
      const pt = { x: Number(t.priceDiff) || 1.5, y: Number(t.quality) || 80, name: t.name, id: t.id, res: t.stage === 'Lost' ? 'Lost' : 'Won' };
      if (pt.res === 'Lost') lostPoints.push(pt); else wonPoints.push(pt);
    }
  });

  const winZonePlugin = {
    id: 'winZoneBox',
    beforeDatasetsDraw(chart) {
      const { ctx, scales: { x, y } } = chart;
      if (!x || !y) return;
      const xLeft = x.getPixelForValue(0);
      const xRight = x.getPixelForValue(2.35);
      const yTop = y.getPixelForValue(90);
      const yBottom = y.getPixelForValue(75);
      ctx.save();
      ctx.fillStyle = 'rgba(79, 70, 229, 0.06)';
      ctx.strokeStyle = 'rgba(79, 70, 229, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.roundRect(xLeft, yTop, xRight - xLeft, yBottom - yTop, 6);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#4F46E5';
      ctx.font = '600 10.5px Inter, sans-serif';
      ctx.fillText('Win zone', xRight + 6, yTop + 12);
      ctx.restore();
    }
  };

  registerChart('scatter', canvas, {
    type: 'scatter',
    data: {
      datasets: [
        {
          label: 'Won',
          data: wonPoints,
          hidden: ui.hiddenScatterSeries.has('Won'),
          backgroundColor: '#4F46E5',
          borderColor: '#FFFFFF',
          borderWidth: 1.5,
          pointRadius: 5,
          pointHoverRadius: 7,
        },
        {
          label: 'Lost',
          data: lostPoints,
          hidden: ui.hiddenScatterSeries.has('Lost'),
          backgroundColor: '#FFFFFF',
          borderColor: '#94A3B8',
          borderWidth: 1.8,
          pointRadius: 4.5,
          pointHoverRadius: 6.5,
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 420 },
      onHover: (event, elements) => {
        canvas.style.cursor = elements.length ? 'pointer' : 'default';
        if (!elements.length) { hideTooltip(); return; }
        const el = elements[0];
        const pt = el.datasetIndex === 0 ? wonPoints[el.index] : lostPoints[el.index];
        if (!pt) return;
        const html = `
          <div class="font-semibold text-[12.5px] text-white mb-2">${escHtml(pt.name)}</div>
          <div class="flex items-center justify-between gap-5 py-0.5">
            <span class="flex items-center gap-1.5 text-slate-300"><span class="w-2 h-2 rounded-full ${pt.res === 'Won' ? 'bg-brand-400' : 'bg-slate-400'}"></span>Result</span>
            <span class="font-semibold text-white">${pt.res}</span>
          </div>
          <div class="flex items-center justify-between gap-5 py-0.5">
            <span class="flex items-center gap-1.5 text-slate-300"><span class="w-2 h-2 rounded-full bg-accent-500"></span>Price vs lowest</span>
            <span class="font-semibold text-white tabular-nums">+${pt.x.toFixed(1)}%</span>
          </div>
          <div class="flex items-center justify-between gap-5 py-0.5">
            <span class="flex items-center gap-1.5 text-slate-300"><span class="w-2 h-2 rounded-full bg-brand-300"></span>Quality</span>
            <span class="font-semibold text-white tabular-nums">${pt.y} of 100</span>
          </div>
        `;
        if (event.native) showTooltip(html, event.native.clientX, event.native.clientY);
      },
      onClick: (event, elements) => {
        if (!elements.length) return;
        const el = elements[0];
        const pt = el.datasetIndex === 0 ? wonPoints[el.index] : lostPoints[el.index];
        if (pt && pt.id) {
          hideTooltip();
          openTenderDrawer(pt.id);
        }
      },
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      scales: {
        x: {
          min: 0,
          max: 10.5,
          border: { display: false },
          grid: { color: '#F1F5F9' },
          title: { display: true, text: 'Our price vs lowest bid', color: '#94A3B8', font: { size: 10.5, weight: '500' } },
          ticks: { stepSize: 2, color: '#94A3B8', font: { size: 10.5 }, callback: (v) => (v === 0 ? '0%' : `+${v}%`) }
        },
        y: {
          min: 60,
          max: 91,
          border: { display: false },
          grid: { color: '#F1F5F9' },
          title: { display: true, text: 'Quality score', color: '#94A3B8', font: { size: 10.5, weight: '500' } },
          ticks: { stepSize: 10, color: '#94A3B8', font: { size: 10.5 } }
        }
      }
    },
    plugins: [winZonePlugin]
  });

  canvas.onmouseleave = () => hideTooltip();
}
