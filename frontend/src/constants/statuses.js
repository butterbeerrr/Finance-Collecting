export const getTodayDate = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const CALL_STATUSES = [
  { id: '1', label: 'Phone Call' },
  { id: '2', label: 'WhatsApp' },
  { id: '3', label: 'Email' },
  { id: '4', label: 'SMS' },
  { id: '5', label: 'Visit' },
  { id: '6', label: 'Official Letter' },
  { id: '7', label: 'Third Party Contact' },
  { id: '8', label: 'Other' }
];

export const COLLECTION_STATUSES = [
  { id: '01', label: 'Invoice submission', actionLabel: 'Invoice Submission Date', badge: 'bg-slate-100 text-slate-700' },
  { id: '02', label: 'Negotiating', actionLabel: 'Call Back Date', badge: 'bg-sky-100 text-sky-800' },
  { id: '03', label: 'Unreachable', actionLabel: 'Call Back Date', badge: 'bg-amber-100 text-amber-800' },
  { id: '04', label: 'Promise to Pay', actionLabel: 'Promise to Pay Date', badge: 'bg-indigo-100 text-indigo-800' },
  { id: '05', label: 'Invalid Contact', actionLabel: 'Call Back Date', badge: 'bg-rose-100 text-rose-800' },
  { id: '06', label: 'Disputed', actionLabel: 'Call Back Date', badge: 'bg-purple-100 text-purple-800' },
  { id: '07', label: 'Warning Letter', actionLabel: 'Warning Letter Issued Date', badge: 'bg-orange-100 text-orange-800' },
  { id: '08', label: 'Partially Paid', actionLabel: 'Payment Received Date', badge: 'bg-amber-100 text-amber-800' },
  { id: '09', label: 'Paid', actionLabel: 'Payment Received Date', badge: 'bg-emerald-100 text-emerald-800' },
  { id: '10', label: 'Legal Action', actionLabel: 'Legal Action Date', badge: 'bg-red-100 text-red-800' },
  { id: '11', label: 'Write-Off', actionLabel: 'Write-off Date', badge: 'bg-slate-200 text-slate-700' }
];

export const BUCKET_META = {
  all: { label: 'All Active', badge: 'bg-slate-100 text-slate-700' },
  not_due: { label: 'Not Due', badge: 'bg-emerald-50 text-emerald-700 border border-emerald-200' },
  '1_7': { label: '1–7 Days', badge: 'bg-sky-50 text-sky-700 border border-sky-200' },
  '8_30': { label: '8–30 Days', badge: 'bg-amber-50 text-amber-700 border border-amber-200' },
  '31_60': { label: '31–60 Days', badge: 'bg-orange-50 text-orange-700 border border-orange-200' },
  '61_90': { label: '61–90 Days', badge: 'bg-rose-50 text-rose-700 border border-rose-200' },
  gt_90: { label: '> 90 Days', badge: 'bg-red-100 text-red-800 border border-red-300' }
};

export const getCallStatus = (id) =>
  CALL_STATUSES.find((s) => s.id === id) || { id, label: id || 'System' };

export const getCollectionStatus = (id) =>
  COLLECTION_STATUSES.find((s) => s.id === id) || COLLECTION_STATUSES[0];

export const fmtRp = (n) => 'Rp ' + Math.round(Number(n || 0)).toLocaleString('id-ID');

export const fmtShortRp = (n) => {
  const val = Number(n || 0);
  if (val >= 1e9) return 'Rp ' + (val / 1e9).toFixed(2) + 'B';
  if (val >= 1e6) return 'Rp ' + (val / 1e6).toFixed(1) + 'M';
  return fmtRp(val);
};

export const daysPastDue = (dueDateStr, todayStr = getTodayDate()) => {
  if (!dueDateStr) return 0;
  const d1 = new Date(`${todayStr}T00:00:00`);
  const d2 = new Date(`${dueDateStr}T00:00:00`);
  return Math.floor((d1 - d2) / (1000 * 60 * 60 * 24));
};

export const getAgingBucket = (inv, todayStr = getTodayDate()) => {
  const d = daysPastDue(inv.dueDate, todayStr);
  if (d <= 0) return 'not_due';
  if (d <= 7) return '1_7';
  if (d <= 30) return '8_30';
  if (d <= 60) return '31_60';
  if (d <= 90) return '61_90';
  return 'gt_90';
};

export const getRemaining = (inv) => Math.max(0, Number(inv.remainingBalance ?? 0));

export const isCollectible = (inv) =>
  inv.taxStatus === 'active' &&
  getRemaining(inv) > 0 &&
  inv.collectionStatusId !== '11' &&
  inv.paymentStatus !== 'cancelled';
