import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import ResizableTh from './ResizableTh';
import useResizableColumns from '../hooks/useResizableColumns';
import {
  fmtRp,
  fmtShortRp,
  getRemaining,
  getTodayDate,
  isCollectible
} from '../constants/statuses';

const PAYMENT_COLUMNS = [
  { key: 'paymentNo', defaultWidth: 145, minWidth: 100 },
  { key: 'date', defaultWidth: 120, minWidth: 95 },
  { key: 'company', defaultWidth: 185, minWidth: 120 },
  { key: 'method', defaultWidth: 210, minWidth: 130 },
  { key: 'allocations', defaultWidth: 240, minWidth: 140 },
  { key: 'amount', defaultWidth: 155, minWidth: 110 },
  { key: 'recordedBy', defaultWidth: 145, minWidth: 100 }
];

export default function Payments({
  payments,
  companies,
  invoices,
  currentUser,
  onCreatePayment,
  onShowToast
}) {
  const {
    widths,
    activeKey,
    totalWidth,
    startResize,
    resetColumn
  } = useResizableColumns('payments', PAYMENT_COLUMNS);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedCompId, setSelectedCompId] = useState('');
  const [paymentDate, setPaymentDate] = useState(getTodayDate());
  const [totalAmount, setTotalAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Bank Transfer (BCA)');
  const [referenceNo, setReferenceNo] = useState('');
  const [proofUrl, setProofUrl] = useState('');
  const [allocMap, setAllocMap] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const openModal = (preCompId = null) => {
    const defaultComp = preCompId || (companies[0] ? String(companies[0].id) : '');
    setSelectedCompId(defaultComp);
    setPaymentDate(getTodayDate());
    setTotalAmount('');
    setPaymentMethod('Bank Transfer (BCA)');
    setReferenceNo('');
    setProofUrl('');
    setAllocMap({});
    setModalOpen(true);
  };

  const openInvs = invoices.filter(
    (i) => String(i.companyId) === String(selectedCompId) && isCollectible(i)
  );

  const allocSum = openInvs.reduce(
    (sum, inv) => sum + Number(allocMap[inv.id] || 0),
    0
  );
  const totalNum = Number(totalAmount || 0);
  const unallocated = totalNum - allocSum;

  const handleAutoAllocate = () => {
    let rem = Number(totalAmount || 0);
    if (rem <= 0) {
      onShowToast('Enter Total Amount Received first');
      return;
    }
    const sorted = [...openInvs].sort((a, b) =>
      (a.dueDate || '').localeCompare(b.dueDate || '')
    );
    const nextMap = {};
    sorted.forEach((inv) => {
      const maxInv = getRemaining(inv);
      const take = Math.min(rem, maxInv);
      nextMap[inv.id] = take > 0 ? String(take) : '0';
      rem -= take;
    });
    setAllocMap(nextMap);
  };

  const handleSubmit = async () => {
    if (totalNum <= 0) {
      onShowToast('Please enter a valid payment amount');
      return;
    }
    const allocations = [];
    openInvs.forEach((inv) => {
      const amt = Number(allocMap[inv.id] || 0);
      if (amt > 0) {
        allocations.push({
          typeId: inv.typeId,
          invoiceId: inv.invoiceId,
          allocatedAmount: amt
        });
      }
    });

    if (allocations.length === 0 || allocSum > totalNum) {
      onShowToast('Check allocated amounts (must be > 0 and <= Total Received)');
      return;
    }

    setSubmitting(true);
    try {
      await onCreatePayment({
        companyId: Number(selectedCompId),
        paymentDate: paymentDate || getTodayDate(),
        totalAmount: totalNum,
        paymentMethod,
        referenceNo: referenceNo.trim() || '-',
        proofUrl: proofUrl.trim(),
        createdByUserId: String(currentUser.id),
        createdByName: currentUser.full_name,
        allocations
      });
      setModalOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 flex-1 min-h-0">
      <div className="flex-shrink-0 flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <div className="text-sm font-bold text-slate-900">Incoming Payment Ledger</div>
          <div className="text-xs text-slate-500">
            Each payment can be split across multiple invoices or applied as a partial Down
            Payment (DP).
          </div>
        </div>
        <button
          type="button"
          onClick={() => openModal()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold"
        >
          <Plus className="w-4 h-4" /> New Payment Allocation
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm flex-1 min-h-0 overflow-auto max-h-[65vh] md:max-h-none">
        <table
          className="text-left border-collapse table-fixed resizable-table"
          style={{ width: `${totalWidth}px`, minWidth: '100%' }}
        >
          <colgroup>
            {PAYMENT_COLUMNS.map((col) => (
              <col key={col.key} style={{ width: `${widths[col.key]}px` }} />
            ))}
          </colgroup>
          <thead className="sticky top-0 z-10 bg-slate-50 shadow-[inset_0_-1px_0_0_#e2e8f0]">
            <tr className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <ResizableTh
                colKey="paymentNo"
                className="py-3 px-4"
                activeKey={activeKey}
                onStartResize={startResize}
                onResetColumn={resetColumn}
              >
                Payment No.
              </ResizableTh>
              <ResizableTh
                colKey="date"
                className="py-3 px-4"
                activeKey={activeKey}
                onStartResize={startResize}
                onResetColumn={resetColumn}
              >
                Date
              </ResizableTh>
              <ResizableTh
                colKey="company"
                className="py-3 px-4"
                activeKey={activeKey}
                onStartResize={startResize}
                onResetColumn={resetColumn}
              >
                Company
              </ResizableTh>
              <ResizableTh
                colKey="method"
                className="py-3 px-4"
                activeKey={activeKey}
                onStartResize={startResize}
                onResetColumn={resetColumn}
              >
                Method &amp; Ref
              </ResizableTh>
              <ResizableTh
                colKey="allocations"
                className="py-3 px-4"
                activeKey={activeKey}
                onStartResize={startResize}
                onResetColumn={resetColumn}
              >
                Allocated Invoices
              </ResizableTh>
              <ResizableTh
                colKey="amount"
                className="py-3 px-4"
                activeKey={activeKey}
                onStartResize={startResize}
                onResetColumn={resetColumn}
              >
                Total Amount
              </ResizableTh>
              <ResizableTh
                colKey="recordedBy"
                className="py-3 px-4"
                activeKey={activeKey}
                onStartResize={startResize}
                onResetColumn={resetColumn}
              >
                Recorded By
              </ResizableTh>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {payments.map((p) => (
              <tr key={p.id} className="hover:bg-slate-50/70">
                <td className="py-3 px-4 font-semibold text-sky-700 whitespace-nowrap">
                  {p.paymentNo}
                </td>
                <td className="py-3 px-4 whitespace-nowrap tabular-nums">
                  {p.paymentDate}
                </td>
                <td className="py-3 px-4 font-medium text-slate-900">
                  {p.companyName || '-'}
                </td>
                <td className="py-3 px-4">
                  <div className="text-slate-800 font-medium">{p.paymentMethod}</div>
                  <div className="text-xs text-slate-400">
                    {p.referenceNo || '-'}{' '}
                    {p.proofUrl ? `• ${p.proofUrl}` : ''}
                  </div>
                </td>
                <td className="py-3 px-4">
                  <div className="flex flex-wrap gap-1.5">
                    {(p.allocations || []).map((a, idx) => (
                      <span
                        key={`${a.invoiceTypeId}-${a.invoiceId}-${idx}`}
                        className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium"
                      >
                        {a.invoiceNo}: {fmtShortRp(a.allocatedAmount)}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="py-3 px-4 text-right font-bold text-emerald-700 whitespace-nowrap tabular-nums">
                  {fmtRp(p.totalAmount)}
                </td>
                <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                  {p.createdByName}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Record Payment Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Record Payment &amp; Allocate Invoices
                </h2>
                <p className="text-xs text-slate-500">
                  1 payment can settle multiple invoices or record a partial Down Payment (DP)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Company
                  </label>
                  <select
                    value={selectedCompId}
                    onChange={(e) => {
                      setSelectedCompId(e.target.value);
                      setAllocMap({});
                    }}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {companies.map((c) => (
                      <option key={c.id} value={String(c.id)}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Payment Date
                  </label>
                  <input
                    type="date"
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Total Amount Received (Rp)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={totalAmount}
                    onChange={(e) => setTotalAmount(e.target.value)}
                    placeholder="e.g. 50000000"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Payment Method
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="Bank Transfer (BCA)">Bank Transfer (BCA)</option>
                    <option value="Bank Transfer (Mandiri)">Bank Transfer (Mandiri)</option>
                    <option value="Giro">Giro</option>
                    <option value="Cash">Cash</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Reference No.
                  </label>
                  <input
                    type="text"
                    value={referenceNo}
                    onChange={(e) => setReferenceNo(e.target.value)}
                    placeholder="e.g. TRF-BCA-10293"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Proof Filename (Optional)
                  </label>
                  <input
                    type="text"
                    value={proofUrl}
                    onChange={(e) => setProofUrl(e.target.value)}
                    placeholder="e.g. transfer_slip.jpg"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">
                    Allocate to Active Invoices ({openInvs.length} open)
                  </span>
                  <button
                    type="button"
                    onClick={handleAutoAllocate}
                    className="text-xs font-semibold text-sky-600 hover:text-sky-700"
                  >
                    Auto-Allocate (Oldest First)
                  </button>
                </div>
                <div className="divide-y divide-slate-100 max-h-52 overflow-y-auto">
                  {openInvs.length === 0 ? (
                    <div className="p-4 text-xs text-slate-400 text-center">
                      No open active tax invoices for this company.
                    </div>
                  ) : (
                    openInvs.map((inv) => (
                      <div
                        key={inv.id}
                        className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <div className="font-semibold text-slate-900">
                            {inv.invoiceNo}{' '}
                            <span className="text-slate-400 font-normal">
                              (Due {inv.dueDate})
                            </span>
                          </div>
                          <div className="text-slate-500">
                            Remaining:{' '}
                            <strong className="tabular-nums">
                              {fmtRp(getRemaining(inv))}
                            </strong>
                          </div>
                        </div>
                        <input
                          type="number"
                          min="0"
                          max={getRemaining(inv)}
                          value={allocMap[inv.id] ?? 0}
                          onChange={(e) =>
                            setAllocMap((prev) => ({ ...prev, [inv.id]: e.target.value }))
                          }
                          className="w-36 px-2.5 py-1.5 text-right border border-slate-200 rounded-lg tabular-nums font-semibold"
                        />
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-4 py-2.5 rounded-lg text-xs">
                <span>
                  Allocated:{' '}
                  <strong className="text-slate-900 tabular-nums">
                    {fmtRp(allocSum)}
                  </strong>
                </span>
                <span>
                  Unallocated:{' '}
                  <strong
                    className={`tabular-nums font-bold ${
                      unallocated < 0 ? 'text-rose-600' : 'text-sky-700'
                    }`}
                  >
                    {fmtRp(unallocated)}
                  </strong>
                </span>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSubmit}
                  className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-xs font-semibold"
                >
                  {submitting ? 'Saving...' : 'Save Payment & Update Invoices'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
