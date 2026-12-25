import f1 from '../assets/elena-vance.jpg';
import m1 from '../assets/marcus-reid.jpg';
import f2 from '../assets/clara-chen.jpg';
import m2 from '../assets/david-brooks.jpg';

// Workspace records shown when a visitor opens or resets the demo.
export function createDefaultData() {
  return {
    settings: {
      workspaceName: 'Meridian Build',
      defaultRegion: 'Yorkshire',
      winRateTarget: 30,
      marginFloor: 6.5,
      currencySymbol: '£',
      emailAlerts: true,
      weeklyDigest: true,
      slackSync: false,
    },
    tenders: [
      { id: 'TND-101', name: 'Northgate Academy', client: 'Westfield Learning Trust', sector: 'Education', region: 'Yorkshire', value: 24.5, margin: 7.2, stage: 'Shortlisted', status: 'Live', dueDays: 10, returnDate: '2026-11-02', returnLabel: 'Mon 2 Nov', pricingPct: 64, priceDiff: 1.1, quality: 84, ganttStart: 12, ganttTakeoff: 14, ganttPricing: 10, ganttReview: 6, owner: 'Elena Vance', notes: 'Pricing must close by 29 Oct. Structural steel package quotes received from 3 tier-1 fabricators.' },
      { id: 'TND-102', name: 'Riverside Quarter', client: 'Halden Living', sector: 'Residential', region: 'Yorkshire', value: 38.2, margin: 6.9, stage: 'Shortlisted', status: 'Live', dueDays: 20, returnDate: '2026-11-12', returnLabel: 'Thu 12 Nov', pricingPct: 52, priceDiff: 0.8, quality: 88, ganttStart: 12, ganttTakeoff: 16, ganttPricing: 15, ganttReview: 11, owner: 'Marcus Reid', notes: '240-unit waterfront residential block. Flood mitigation allowance verified with civil engineers.' },
      { id: 'TND-103', name: 'Kirkstall Mill Lofts', client: 'Aireside Homes', sector: 'Residential', region: 'Yorkshire', value: 21.8, margin: 6.4, stage: 'Submitted', status: 'Live', dueDays: 27, returnDate: '2026-11-18', returnLabel: 'Wed 18 Nov', pricingPct: 78, priceDiff: 1.6, quality: 79, ganttStart: 15, ganttTakeoff: 20, ganttPricing: 16, ganttReview: 11, owner: 'Clara Chen', notes: 'Heritage mill conversion. Acoustic glazing and facade retention priced with specialist sub-contractor.' },
      { id: 'TND-104', name: "St Anne's Health Centre", client: 'Calder Health Partnership', sector: 'Health', region: 'Yorkshire', value: 19.4, margin: 7.5, stage: 'Shortlisted', status: 'Live', dueDays: 14, returnDate: '2026-11-23', returnLabel: 'Mon 23 Nov', pricingPct: 48, priceDiff: 1.4, quality: 85, ganttStart: 26, ganttTakeoff: 26, ganttPricing: 17, ganttReview: 10, owner: 'Elena Vance', notes: 'Primary care diagnostic wing. HTM-compliant MEP specification under commercial review.' },
      { id: 'TND-105', name: 'Calder Works Ph 2', client: 'Aire Valley Developments', sector: 'Commercial', region: 'Yorkshire', value: 16.5, margin: 6.6, stage: 'Go decision', status: 'New', dueDays: 32, returnDate: '2026-11-25', returnLabel: 'Wed 25 Nov', pricingPct: 28, priceDiff: 1.9, quality: 77, ganttStart: 31, ganttTakeoff: 25, ganttPricing: 15, ganttReview: 10, owner: 'David Brooks', notes: 'Light industrial & R&D workspace units. Groundworks BoQ takeoff 80% complete.' },
      { id: 'TND-106', name: 'Wharf Street Offices', client: 'Brigate Estates', sector: 'Commercial', region: 'Yorkshire', value: 28.0, margin: 6.8, stage: 'Submitted', status: 'Live', dueDays: 38, returnDate: '2026-12-03', returnLabel: 'Thu 3 Dec', pricingPct: 35, priceDiff: 0.4, quality: 82, ganttStart: 41, ganttTakeoff: 34, ganttPricing: 18, ganttReview: 7, owner: 'Marcus Reid', notes: 'Net-zero BREEAM Outstanding 6-storey commercial fit-out in central Leeds.' },
      { id: 'TND-107', name: 'Meadowbank Primary', client: 'Pennine Academy Trust', sector: 'Education', region: 'Yorkshire', value: 11.4, margin: 7.1, stage: 'Won', status: 'Won', dueDays: 0, returnDate: '2026-09-14', returnLabel: 'Mon 14 Sep', pricingPct: 100, priceDiff: 0.9, quality: 86, ganttStart: 0, ganttTakeoff: 0, ganttPricing: 0, ganttReview: 0, owner: 'Elena Vance', notes: 'Awarded contract! Pre-construction mobilisation scheduled for January.' },
      { id: 'TND-108', name: 'Harbour View Apartments', client: 'Northshore Living', sector: 'Residential', region: 'North East', value: 14.2, margin: 6.5, stage: 'Won', status: 'Won', dueDays: 0, returnDate: '2026-08-22', returnLabel: 'Sat 22 Aug', pricingPct: 100, priceDiff: 1.3, quality: 81, ganttStart: 0, ganttTakeoff: 0, ganttPricing: 0, ganttReview: 0, owner: 'Clara Chen', notes: 'Won within 1.3% of lowest bid with highest social value score.' },
      { id: 'TND-109', name: 'Calder Retail Park', client: 'Pennine Commercial REIT', sector: 'Commercial', region: 'Yorkshire', value: 12.4, margin: 6.2, stage: 'Lost', status: 'Lost', dueDays: 0, returnDate: '2026-09-04', returnLabel: 'Fri 4 Sep', pricingPct: 100, priceDiff: 4.2, quality: 71, ganttStart: 0, ganttTakeoff: 0, ganttPricing: 0, ganttReview: 0, owner: 'David Brooks', notes: 'Lost on price (+4.2% above lowest bid). Feedback noted strong logistics plan.' },
      { id: 'TND-110', name: 'Oakwood Care Village', client: 'Yorkshire Health Trust', sector: 'Health', region: 'Yorkshire', value: 15.8, margin: 7.4, stage: 'Shortlisted', status: 'Live', dueDays: 12, returnDate: '2026-11-08', returnLabel: 'Sun 8 Nov', pricingPct: 70, priceDiff: 1.7, quality: 76, ganttStart: 18, ganttTakeoff: 20, ganttPricing: 14, ganttReview: 8, owner: 'Elena Vance', notes: '80-bed dementia care facility. Post-tender interview confirmed.' },
      { id: 'TND-111', name: 'Doncaster Civic Library', client: 'South Yorks Council', sector: 'Education', region: 'Yorkshire', value: 9.6, margin: 6.3, stage: 'Invited', status: 'Live', dueDays: 13, returnDate: '2026-11-09', returnLabel: 'Mon 9 Nov', pricingPct: 20, priceDiff: 3.1, quality: 79, ganttStart: 22, ganttTakeoff: 18, ganttPricing: 12, ganttReview: 6, owner: 'Clara Chen', notes: 'Initial tender pack downloaded; site walk scheduled next Tuesday.' },
      { id: 'TND-112', name: 'Humber Logistics Hub', client: 'Estuary Freight Group', sector: 'Commercial', region: 'North East', value: 13.6, margin: 6.7, stage: 'Lost', status: 'Lost', dueDays: 0, returnDate: '2026-07-19', returnLabel: 'Sun 19 Jul', pricingPct: 100, priceDiff: 6.4, quality: 68, ganttStart: 0, ganttTakeoff: 0, ganttPricing: 0, ganttReview: 0, owner: 'Marcus Reid', notes: 'Steel frame inflation pushed our bid +6.4% above winning competitor.' },
    ],
    tasks: [
      { id: 'TSK-201', title: 'Sign off structural steel allowance', tender: 'Northgate Academy', assignee: 'Elena Vance', priority: 'High', dueDate: '2026-10-29', status: 'Pending Approval', notes: 'Requires commercial director countersignature before submission.' },
      { id: 'TSK-202', title: 'Verify BREEAM MEP provisional sums', tender: 'Wharf Street Offices', assignee: 'Marcus Reid', priority: 'High', dueDate: '2026-11-04', status: 'In Review', notes: 'Check heat-pump plant sizing against latest Stage 3 drawings.' },
      { id: 'TSK-203', title: 'Approve preliminaries & crane schedule', tender: 'Riverside Quarter', assignee: 'David Brooks', priority: 'Medium', dueDate: '2026-11-06', status: 'Pending Approval', notes: 'Two luffing-jib tower cranes included for 44-week superstructure.' },
      { id: 'TSK-204', title: 'Audit acoustic glazing supplier quote', tender: 'Kirkstall Mill Lofts', assignee: 'Clara Chen', priority: 'Medium', dueDate: '2026-11-08', status: 'Pending Approval', notes: 'Confirm lead time does not impact critical path handover.' },
      { id: 'TSK-205', title: 'Finalize clinical gas installation BoQ', tender: "St Anne's Health Centre", assignee: 'Elena Vance', priority: 'High', dueDate: '2026-11-11', status: 'In Review', notes: 'Awaiting revised medical gas manifold schematic from consultant.' },
      { id: 'TSK-206', title: 'Archive post-award lessons learned', tender: 'Meadowbank Primary', assignee: 'Clara Chen', priority: 'Low', dueDate: '2026-10-15', status: 'Approved', notes: 'Benchmark rates uploaded to Rate Library.' },
    ],
    rates: [
      { id: 'RT-301', code: 'STR-104', item: 'Reinforced Concrete C32/40 Slab (250mm)', category: 'Substructure', unit: 'm³', rate: 168.50, supplier: 'Yorkshire Mix Ltd', updated: '2026-10-18', trend: '+2.4%' },
      { id: 'RT-302', code: 'STR-210', item: 'Fabricated Structural Steel S355 (Erected)', category: 'Superstructure', unit: 'tonne', rate: 2840.00, supplier: 'Pennine Steelworks', updated: '2026-10-21', trend: '-1.2%' },
      { id: 'RT-303', code: 'ENV-305', item: 'Unitised Double-Glazed Curtain Walling', category: 'Envelope', unit: 'm²', rate: 695.00, supplier: 'Nordic Facades UK', updated: '2026-10-14', trend: '+3.1%' },
      { id: 'RT-304', code: 'MEP-412', item: 'Commercial Air-Source Heat Pump System', category: 'MEP', unit: 'kW', rate: 1120.00, supplier: 'Aire Thermal Systems', updated: '2026-10-20', trend: '+1.8%' },
      { id: 'RT-305', code: 'FIN-508', item: 'Acoustic Suspended Ceiling Grid (Class A)', category: 'Finishes', unit: 'm²', rate: 64.25, supplier: 'Leeds Interiors Co', updated: '2026-10-09', trend: '+0.5%' },
      { id: 'RT-306', code: 'EXT-602', item: 'Permeable Block Paving & Sub-base', category: 'External Works', unit: 'm²', rate: 89.00, supplier: 'Calder Civils', updated: '2026-10-11', trend: '+1.1%' },
      { id: 'RT-307', code: 'STR-118', item: 'CFA Piling 600mm Dia (Inc. Spoil Removal)', category: 'Substructure', unit: 'm', rate: 142.00, supplier: 'Northern Foundations', updated: '2026-10-19', trend: '+2.0%' },
    ],
    activities: [
      { id: 'ACT-401', actor: 'Elena Vance', action: 'Updated pricing progress to 64%', target: 'Northgate Academy', category: 'Tender', timestamp: '2026-10-24 10:42', detail: 'Locked in structural steel & roofing sub-contract quotes.' },
      { id: 'ACT-402', actor: 'Marcus Reid', action: 'Submitted commercial review sign-off', target: 'Riverside Quarter', category: 'Approval', timestamp: '2026-10-24 09:15', detail: 'Margin verified at 6.9% with contingency reserve intact.' },
      { id: 'ACT-403', actor: 'Clara Chen', action: 'Updated unit rate STR-210 (-1.2%)', target: 'Rate library', category: 'Rate', timestamp: '2026-10-23 16:50', detail: 'Reflected Q4 Pennine Steelworks framework discount.' },
      { id: 'ACT-404', actor: 'David Brooks', action: 'Created new tender opportunity', target: 'Calder Works Ph 2', category: 'Tender', timestamp: '2026-10-23 14:20', detail: 'Imported client BoQ drawings and set return date to 25 Nov.' },
      { id: 'ACT-405', actor: 'Elena Vance', action: 'Logged tender outcome (Lost +4.2%)', target: 'Calder Retail Park', category: 'Tender', timestamp: '2026-10-22 11:05', detail: 'Recorded client quality score 71/100 for win-zone analytics.' },
      { id: 'ACT-406', actor: 'Marcus Reid', action: 'Exported Q3 Yorkshire pipeline report', target: 'All tenders', category: 'System', timestamp: '2026-10-21 17:30', detail: 'CSV summary shared with executive board.' },
    ],
    team: [
      { id: 'USR-1', name: 'Elena Vance', role: 'Senior Estimator', email: 'elena.vance@meridian.example', status: 'Online', avatar: f1, fallback: 'f1' },
      { id: 'USR-2', name: 'Marcus Reid', role: 'Commercial Director', email: 'marcus.reid@meridian.example', status: 'Online', avatar: m1, fallback: 'm1' },
      { id: 'USR-3', name: 'Clara Chen', role: 'Quantity Surveyor', email: 'clara.chen@meridian.example', status: 'Online', avatar: f2, fallback: 'f2' },
      { id: 'USR-4', name: 'David Brooks', role: 'Bid Manager', email: 'david.brooks@meridian.example', status: 'Away', avatar: m2, fallback: 'm2' },
    ],
    notifications: [
      { id: 'NTF-1', title: 'Northgate Academy pricing closes in 5 days', desc: 'Westfield Learning Trust return due Mon 2 Nov (64% priced).', time: '12m ago', read: false, tenderId: 'TND-101' },
      { id: 'NTF-2', title: 'Approval requested by Marcus Reid', desc: 'Preliminaries & crane schedule awaiting Estimator sign-off.', time: '1h ago', read: false, nav: 'tasks' },
      { id: 'NTF-3', title: 'Rate library updated: Structural Steel', desc: 'STR-210 updated to £2,840/tonne (-1.2% vs Q3).', time: '3h ago', read: false, nav: 'rate-library' },
      { id: 'NTF-4', title: 'St Anne\'s Health Centre shortlisted', desc: 'Calder Health Partnership confirmed interview slot.', time: 'Yesterday', read: true, tenderId: 'TND-104' },
    ],
  };
}
