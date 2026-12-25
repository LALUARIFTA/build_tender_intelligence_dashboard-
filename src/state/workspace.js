import { createDefaultData } from '../data/demo.js';

const STORAGE_KEY = 'vestra_meridian_state_v1';

// Defensive LocalStorage Load & Save
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultData();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.tenders) || !Array.isArray(parsed.tasks) || !Array.isArray(parsed.rates)) {
      return createDefaultData();
    }
    return parsed;
  } catch (err) {
    return createDefaultData();
  }
}

export function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
  } catch (err) {
    // Ignore storage quota / sandbox restrictions silently
  }
}

export let appData = loadState();

// Ephemeral UI State
export const ui = {
  currentView: 'all-tenders',
  period: '12 months',
  sector: 'All',
  region: 'Yorkshire',
  funnelMode: 'count', // 'count' | 'value'
  sectorBarMode: 'stacked', // 'stacked' | 'grouped'
  hiddenSectors: new Set(),
  hiddenScatterSeries: new Set(),
  activeGanttPhase: null, // null | 'takeoff' | 'pricing' | 'review'
  // Table states per view
  tendersTable: { search: '', stage: 'All', minVal: '', sortKey: 'dueDays', sortDir: 'asc', page: 1, pageSize: 6, selected: new Set() },
  tasksTable: { search: '', status: 'All', priority: 'All', sortKey: 'dueDate', sortDir: 'asc', page: 1, pageSize: 6, selected: new Set() },
  ratesTable: { search: '', category: 'All', sortKey: 'code', sortDir: 'asc', page: 1, pageSize: 6, selected: new Set() },
  activityTable: { search: '', category: 'All', sortKey: 'timestamp', sortDir: 'desc', page: 1, pageSize: 6 },
};

export function resetState() {
  appData = createDefaultData();
}

export function logActivity(action, target, category, detail) {
  const now = new Date();
  const ts = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  appData.activities.unshift({
    id: 'ACT-' + Date.now().toString().slice(-5),
    actor: 'Elena Vance',
    action,
    target,
    category,
    timestamp: ts,
    detail: detail || '',
  });
}

// Period Multiplier for Realistic Interactive Filtering
export function getPeriodFactor() {
  if (ui.period === '6 months') return 0.62;
  if (ui.period === 'Quarter') return 0.34;
  if (ui.period === '30 days') return 0.16;
  return 1;
}

// Filtered Tenders based on top header filters (Sector + Region)
export function getScopeTenders() {
  return appData.tenders.filter((t) => {
    if (ui.sector !== 'All' && t.sector !== ui.sector) return false;
    if (ui.region !== 'All Regions' && t.region !== ui.region) return false;
    return true;
  });
}
