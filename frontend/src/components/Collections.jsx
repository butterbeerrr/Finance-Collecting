import { useMemo, useState } from 'react';
import { Info, Search, Pencil } from 'lucide-react';
import ResizableTh from './ResizableTh';
import useResizableColumns from '../hooks/useResizableColumns';
import {
  BUCKET_META,
  COLLECTION_STATUSES,
  daysPastDue,
  fmtRp,
  fmtShortRp,
  getAgingBucket,
  getCollectionStatus,
  getRemaining,
  getTodayDate,
  isCollectible
} from '../constants/statuses';

const COLLECTION_COLUMNS = [
  { key: 'dueDate', defaultWidth: 130, minWidth: 95 },
  { key: 'invoiceNo', defaultWidth: 145, minWidth: 100 },
  { key: 'company', defaultWidth: 250, minWidth: 140 },
  { key: 'marketing', defaultWidth: 165, minWidth: 100 },
  { key: 'remaining', defaultWidth: 165, minWidth: 110 },
  { key: 'status', defaultWidth: 220, minWidth: 140 },
  { key: 'actions', defaultWidth: 130, minWidth: 100 }
];

export default function Collections({
  invoices,
  currentUser,
  bucket,
  onChangeBucket,
  onOpenDrawer
}) {
  const isAdmin = currentUser?.role === 'admin';
  const {
    widths,
    activeKey,
    totalWidth,
    startResize,
    resetColumn
  } = useResizableColumns('collections', COLLECTION_COLUMNS);
  const [marketingFilter, setMarketingFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [ptpTodayOnly, setPtpTodayOnly] = useState(false);
  const [ptpDate, setPtpDate] = useState('');
  const [search, setSearch] = useState('');
  const [sortOption, setSortOption] = useState('dueDate-asc');

  const today = getTodayDate();
  const activeOpen = useMemo(() => invoices.filter(isCollectible), [invoices]);

  const marketingOptions = useMemo(() => {
    const names = new Set();
    invoices.forEach((i) => {
      if (i.marketingName) names.add(i.marketingName);
    });
    return Array.from(names).sort();
  }, [invoices]);

  const filtered = useMemo(() => {
    const [sortBy, sortDir] = sortOption.split('-');
    return activeOpen
      .filter((inv) => {
        if (bucket !== 'all' && getAgingBucket(inv, today) !== bucket) return false;
        if (marketingFilter !== 'all' && inv.marketingName !== marketingFilter) return false;
        if (statusFilter !== 'all' && inv.collectionStatusId !== statusFilter) return false;
        if (ptpTodayOnly && inv.promiseToPayDate !== today) return false;
        if (ptpDate && inv.promiseToPayDate !== ptpDate) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          const comp = (inv.companyName || '').toLowerCase();
          const ct = (inv.contactName || '').toLowerCase();
          if (
            !inv.invoiceNo.toLowerCase().includes(q) &&
            !comp.includes(q) &&
            !ct.includes(q)
          ) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        let va;
        let vb;
        if (sortBy === 'remaining') {
          va = getRemaining(a);
          vb = getRemaining(b);
        } else if (sortBy === 'company') {
          va = a.companyName || '';
          vb = b.companyName || '';
        } else {
          va = a.dueDate || '';
          vb = b.dueDate || '';
        }
        if (va === vb) return 0;
        return sortDir === 'asc' ? (va > vb ? 1 : -1) : va < vb ? 1 : -1;
      });
  }, [activeOpen, bucket, marketingFilter, statusFilter, ptpTodayOnly, ptpDate, search, sortOption, today]);

  const buckets = ['all', 'gt_90', '61_90', '31_60', '8_30', '1_7', 'not_due'];
  const ptpTodayCount = activeOpen.filter((i) => i.promiseToPayDate === today).length;

  return (
    <div className="flex flex-col gap-4 flex-1 min-h-0">
      <div className="flex-shrink-0 bg-sky-50 border border-sky-200 rounded-lg px-4 py-2.5 flex items-center gap-2 text-xs text-sky-800">
        <Info className="w-4 h-4 flex-shrink-0" />
        <span>
          Only <strong>Active Tax Invoices</strong> with an unpaid or partial balance appear here.
          Partial payments (DP) remain open until fully settled.
        </span>
      </div>

      {/* Aging Tabs */}
      <div className="flex-shrink-0 flex flex-wrap gap-2">
        {buckets.map((k) => {
          const matching =
            k === 'all'
              ? activeOpen
              : activeOpen.filter((i) => getAgingBucket(i, today) === k);
          const count = matching.length;
          const total = matching.reduce((s, i) => s + getRemaining(i), 0);
          const active = bucket === k;
          return (
            <button
              key={k}
              type="button"
              onClick={() => onChangeBucket(k)}
              className={`px-3 py-2 rounded-lg border text-left transition-all ${
                active
                  ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-sky-300'
              }`}
            >
              <div
                className={`text-[11px] font-semibold ${
                  active ? 'text-sky-300' : 'text-slate-500'
                }`}
              >
                {BUCKET_META[k].label} ({count})
              </div>
              <div className="text-xs font-bold tabular-nums mt-0.5">{fmtShortRp(total)}</div>
            </button>
          );
        })}
      </div>

      {/* Filter & Sort Bar */}
      <div className="flex-shrink-0 bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoice, company, or customer contact..."
            className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>

        <select
          value={marketingFilter}
          onChange={(e) => setMarketingFilter(e.target.value)}
          className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg bg-white"
        >
          <option value="all">All Marketing PICs</option>
          {marketingOptions.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg bg-white"
        >
          <option value="all">All Collection Statuses</option>
          {COLLECTION_STATUSES.filter((s) => isAdmin || s.id !== '11').map((s) => (
            <option key={s.id} value={s.id}>
              {s.id} - {s.label}
            </option>
          ))}
        </select>

        <select
          value={sortOption}
          onChange={(e) => setSortOption(e.target.value)}
          className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg bg-white"
        >
          <option value="dueDate-asc">Due Date (Oldest First)</option>
          <option value="dueDate-desc">Due Date (Newest First)</option>
          <option value="remaining-desc">Remaining Balance (Highest)</option>
          <option value="company-asc">Company (A–Z)</option>
        </select>

        <button
          type="button"
          onClick={() => {
            setPtpTodayOnly((prev) => {
              const next = !prev;
              if (next) setPtpDate('');
              return next;
            });
          }}
          className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
            ptpTodayOnly
              ? 'bg-rose-600 text-white border-rose-600'
              : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
          }`}
        >
          Promise to Pay Today ({ptpTodayCount})
        </button>

        <div className="flex items-center gap-1.5">
          <label htmlFor="colPtpDate" className="text-xs font-medium text-slate-500 whitespace-nowrap">
            PTP Date:
          </label>
          <input
            id="colPtpDate"
            type="date"
            value={ptpDate}
            onChange={(e) => {
              setPtpDate(e.target.value);
              if (e.target.value) setPtpTodayOnly(false);
            }}
            className="px-2.5 py-1 text-xs border border-slate-200 rounded-lg bg-white"
          />
          {ptpDate && (
            <button
              type="button"
              onClick={() => setPtpDate('')}
              className="text-xs text-slate-400 hover:text-slate-600"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm flex-1 min-h-0 overflow-auto max-h-[65vh] md:max-h-none">
        <table
          className="text-left border-collapse table-fixed resizable-table"
          style={{ width: `${totalWidth}px`, minWidth: '100%' }}
        >
          <colgroup>
            {COLLECTION_COLUMNS.map((col) => (
              <col key={col.key} style={{ width: `${widths[col.key]}px` }} />
            ))}
          </colgroup>
          <thead className="sticky top-0 z-10 bg-slate-50 shadow-[inset_0_-1px_0_0_#e2e8f0]">
            <tr className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <ResizableTh
                colKey="dueDate"
                className="py-3 px-4"
                activeKey={activeKey}
                onStartResize={startResize}
                onResetColumn={resetColumn}
              >
                Due Date
              </ResizableTh>
              <ResizableTh
                colKey="invoiceNo"
                className="py-3 px-4"
                activeKey={activeKey}
                onStartResize={startResize}
                onResetColumn={resetColumn}
              >
                Invoice No.
              </ResizableTh>
              <ResizableTh
                colKey="company"
                className="py-3 px-4"
                activeKey={activeKey}
                onStartResize={startResize}
                onResetColumn={resetColumn}
              >
                Company &amp; Contact (Branch)
              </ResizableTh>
              <ResizableTh
                colKey="marketing"
                className="py-3 px-4"
                activeKey={activeKey}
                onStartResize={startResize}
                onResetColumn={resetColumn}
              >
                Marketing PIC
              </ResizableTh>
              <ResizableTh
                colKey="remaining"
                className="py-3 px-4"
                activeKey={activeKey}
                onStartResize={startResize}
                onResetColumn={resetColumn}
              >
                Remaining / Total
              </ResizableTh>
              <ResizableTh
                colKey="status"
                className="py-3 px-4"
                activeKey={activeKey}
                onStartResize={startResize}
                onResetColumn={resetColumn}
              >
                Status &amp; Aging
              </ResizableTh>
              <ResizableTh
                colKey="actions"
                className="py-3 px-4"
                activeKey={activeKey}
                onStartResize={startResize}
                onResetColumn={resetColumn}
              >
                Actions
              </ResizableTh>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-slate-400">
                  No invoices match your current filters.
                </td>
              </tr>
            ) : (
              filtered.map((inv) => {
                const bKey = getAgingBucket(inv, today);
                const d = daysPastDue(inv.dueDate, today);
                const st = getCollectionStatus(inv.collectionStatusId);
                return (
                  <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-medium text-slate-900 tabular-nums">
                        {inv.dueDate || '-'}
                      </div>
                      <div
                        className={`text-xs ${
                          d > 0 ? 'text-rose-600 font-medium' : 'text-emerald-600'
                        }`}
                      >
                        {d > 0 ? `${d}d overdue` : `${Math.abs(d)}d left`}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-semibold text-sky-700 whitespace-nowrap">
                      {inv.invoiceNo}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{inv.companyName}</div>
                      <div className="text-xs text-slate-500">
                        {inv.contactName || '-'} &bull; {inv.branchName || '-'}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {inv.marketingName || '-'}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap tabular-nums">
                      <div className="font-bold text-slate-900">
                        {fmtRp(getRemaining(inv))}
                      </div>
                      {Number(inv.paidAmount || 0) > 0 && (
                        <div className="text-[11px] text-slate-400">
                          of {fmtShortRp(inv.grandPrice)}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${BUCKET_META[bKey].badge}`}
                        >
                          {BUCKET_META[bKey].label}
                        </span>
                        <span
                          className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${st.badge}`}
                        >
                          {inv.collectionStatusId} &bull; {st.label}
                        </span>
                      </div>
                      {inv.actionDate && (
                        <div className="text-[11px] text-slate-500 mt-1">
                          {st.actionLabel}: <strong>{inv.actionDate}</strong>
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onOpenDrawer(inv.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-sky-400 hover:bg-sky-50 text-xs font-semibold text-slate-700"
                      >
                        <Pencil className="w-3.5 h-3.5" /> Detail / Log
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
