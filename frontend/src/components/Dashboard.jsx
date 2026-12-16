import { useEffect, useRef } from 'react';
import Chart from 'chart.js/auto';
import {
  BUCKET_META,
  daysPastDue,
  fmtShortRp,
  getAgingBucket,
  getRemaining,
  getTodayDate,
  isCollectible
} from '../constants/statuses';

export default function Dashboard({ invoices, payments, onJumpBucket, onOpenDrawer }) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);

  const today = getTodayDate();
  const openInvoices = invoices.filter(isCollectible);
  const totalReceivable = openInvoices.reduce((s, i) => s + getRemaining(i), 0);
  const notDueTotal = openInvoices
    .filter((i) => daysPastDue(i.dueDate, today) <= 0)
    .reduce((s, i) => s + getRemaining(i), 0);
  const overdueTotal = totalReceivable - notDueTotal;
  const collectedMonth = payments.reduce((s, p) => s + Number(p.totalAmount || 0), 0);

  const bucketKeys = ['not_due', '1_7', '8_30', '31_60', '61_90', 'gt_90'];
  const bucketTotals = {};
  const bucketCounts = {};
  bucketKeys.forEach((k) => {
    const matching = openInvoices.filter((i) => getAgingBucket(i, today) === k);
    bucketTotals[k] = matching.reduce((s, i) => s + getRemaining(i), 0);
    bucketCounts[k] = matching.length;
  });

  const ptpToday = openInvoices.filter(
    (i) => i.promiseToPayDate && i.promiseToPayDate <= today
  );

  useEffect(() => {
    if (!canvasRef.current) return;
    if (chartRef.current) {
      chartRef.current.destroy();
    }
    const ctx = canvasRef.current.getContext('2d');
    chartRef.current = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
        datasets: [
          {
            label: 'Invoiced (Rp M)',
            data: [185, 210, 294, 223, 127],
            backgroundColor: '#cbd5e1',
            borderRadius: 6
          },
          {
            label: 'Collected (Rp M)',
            data: [160, 175, 220, 140, Math.round(collectedMonth / 1e6)],
            backgroundColor: '#0284c7',
            borderRadius: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: { boxWidth: 12, font: { family: 'Inter', size: 11 } }
          }
        },
        scales: {
          y: { beginAtZero: true, grid: { color: '#f1f5f9' } },
          x: { grid: { display: false } }
        }
      }
    });

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, [collectedMonth]);

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs font-medium text-slate-500">Total Receivable (Active Tax)</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
            {fmtShortRp(totalReceivable)}
          </div>
          <div className="text-xs text-slate-400 mt-1">{openInvoices.length} open invoices</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs font-medium text-slate-500">Not Yet Due</div>
          <div className="text-2xl font-extrabold text-emerald-600 mt-1 tabular-nums">
            {fmtShortRp(notDueTotal)}
          </div>
          <div className="text-xs text-slate-400 mt-1">Within payment term</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs font-medium text-slate-500">Total Overdue</div>
          <div className="text-2xl font-extrabold text-rose-600 mt-1 tabular-nums">
            {fmtShortRp(overdueTotal)}
          </div>
          <div className="text-xs text-rose-500 mt-1">Requires active follow-up</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs font-medium text-slate-500">Collected This Month</div>
          <div className="text-2xl font-extrabold text-sky-600 mt-1 tabular-nums">
            {fmtShortRp(collectedMonth)}
          </div>
          <div className="text-xs text-slate-400 mt-1">{payments.length} verified payments</div>
        </div>
      </div>

      {/* Clickable 6-Bucket Aging Summary */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-slate-900">
            Aging Summary (Click any bucket to filter Collections)
          </h2>
          <span className="text-xs text-slate-400">6-bucket coverage (no 8–30d gap)</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {bucketKeys.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => onJumpBucket(k)}
              className="text-left p-3 rounded-lg border border-slate-200 hover:border-sky-400 hover:bg-sky-50/50 transition-all"
            >
              <div className="text-xs font-semibold text-slate-500">{BUCKET_META[k].label}</div>
              <div className="text-base font-bold text-slate-900 mt-1 tabular-nums">
                {fmtShortRp(bucketTotals[k])}
              </div>
              <div className="text-[11px] text-sky-600 mt-0.5 font-medium">
                {bucketCounts[k]} invoices &rarr;
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Chart */}
        <div className="lg:col-span-2 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900 mb-3">
            Invoiced vs. Collected (Last 5 Months)
          </h2>
          <div className="relative h-72">
            <canvas ref={canvasRef} />
          </div>
        </div>

        {/* Today's PTP Queue */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-slate-900">Today&apos;s Promise-to-Pay Queue</h2>
            <span className="text-xs px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-semibold">
              {ptpToday.length} due
            </span>
          </div>
          <div className="space-y-2.5 flex-1 max-h-72 overflow-y-auto pr-1">
            {ptpToday.length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center">No promises due today.</p>
            ) : (
              ptpToday.map((inv) => (
                <button
                  key={inv.id}
                  type="button"
                  onClick={() => onOpenDrawer(inv.id)}
                  className="w-full text-left p-3 rounded-lg border border-slate-200 hover:border-sky-400 hover:bg-slate-50 transition-all"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">{inv.companyName}</span>
                    <span className="text-xs font-bold text-rose-600 tabular-nums">
                      {fmtShortRp(getRemaining(inv))}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {inv.invoiceNo} &bull; {inv.contactName ? inv.contactName.split(' (')[0] : '-'}
                  </div>
                  <div className="text-[11px] text-amber-700 font-medium mt-1">
                    PTP: {inv.promiseToPayDate}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
