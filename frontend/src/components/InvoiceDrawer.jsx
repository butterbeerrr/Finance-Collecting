import { useEffect, useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
import {
  BUCKET_META,
  CALL_STATUSES,
  COLLECTION_STATUSES,
  fmtRp,
  getAgingBucket,
  getCallStatus,
  getCollectionStatus,
  getRemaining,
  getTodayDate
} from '../constants/statuses';

export default function InvoiceDrawer({
  invoice,
  activityLogs,
  currentUser,
  onClose,
  onToggleDispute,
  onSubmitLog,
  onShowToast
}) {
  const [callStatusId, setCallStatusId] = useState('2');
  const [collectionStatusId, setCollectionStatusId] = useState('01');
  const [actionDate, setActionDate] = useState('');
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Bank Transfer (BCA)');
  const [referenceNo, setReferenceNo] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (invoice) {
      setCallStatusId('2');
      setCollectionStatusId(invoice.collectionStatusId || '01');
      setActionDate(invoice.actionDate || getTodayDate());
      setPaymentAmount(
        invoice.collectionStatusId === '09' ? String(getRemaining(invoice)) : ''
      );
      setPaymentMethod('Bank Transfer (BCA)');
      setReferenceNo('');
      setNote('');
    }
  }, [invoice]);

  if (!invoice) return null;

  const isAdmin = currentUser?.role === 'admin';
  const rem = getRemaining(invoice);
  const bKey = getAgingBucket(invoice);
  const collMeta = getCollectionStatus(collectionStatusId);
  const currentStatusMeta = getCollectionStatus(invoice.collectionStatusId);
  const showPayFields = collectionStatusId === '08' || collectionStatusId === '09';

  const logs = activityLogs.filter(
    (l) => l.invoiceTypeId === invoice.typeId && l.invoiceId === invoice.invoiceId
  );

  const waDigits = (invoice.contactWhatsapp || '').replace(/[^0-9]/g, '');
  const contactShort = invoice.contactName ? invoice.contactName.split(' (')[0] : '';
  const waMsg = encodeURIComponent(
    `Halo ${contactShort}, kami mengingatkan tagihan ${invoice.invoiceNo} (${invoice.companyName}) sebesar ${fmtRp(rem)} yang jatuh tempo pada ${invoice.dueDate || '-'}. Terima kasih.`
  );

  const handleCollectionStatusChange = (val) => {
    setCollectionStatusId(val);
    if (val === '09') {
      setPaymentAmount(String(rem));
    } else if (val === '08') {
      setPaymentAmount('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!note.trim()) return;
    if (showPayFields) {
      const amt = Number(paymentAmount || 0);
      if (amt <= 0 || amt > rem) {
        onShowToast(`Enter a valid amount (1 to ${fmtRp(rem)})`);
        return;
      }
    }

    setSubmitting(true);
    try {
      await onSubmitLog(invoice, {
        invoiceTypeId: invoice.typeId,
        invoiceId: invoice.invoiceId,
        companyId: invoice.companyId,
        userId: String(currentUser.id),
        userName: currentUser.full_name,
        callStatusId,
        collectionStatusId,
        actionDate: actionDate || getTodayDate(),
        note: note.trim(),
        paymentAmount: showPayFields ? Number(paymentAmount) : null,
        paymentMethod: showPayFields ? paymentMethod : null,
        referenceNo: showPayFields ? referenceNo.trim() || '-' : null
      });
      setNote('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 bg-slate-900/40 z-40 transition-opacity"
        onClick={onClose}
      />
      <aside className="fixed top-0 right-0 h-full w-full max-w-xl bg-white shadow-2xl z-50 flex flex-col">
        <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between bg-slate-50">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900">{invoice.invoiceNo}</h2>
              <span
                className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${BUCKET_META[bKey].badge}`}
              >
                {BUCKET_META[bKey].label}
              </span>
              {invoice.disputed && (
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 font-semibold">
                  Disputed
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {invoice.companyName} &bull; Due: {invoice.dueDate || '-'} &bull;{' '}
              {invoice.marketingName || ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Balance & Dispute */}
          <div className="grid grid-cols-2 gap-3 bg-sky-50/70 border border-sky-100 p-3.5 rounded-xl">
            <div>
              <div className="text-[11px] text-slate-500">Remaining Balance</div>
              <div className="text-lg font-extrabold text-slate-900 tabular-nums">
                {fmtRp(rem)}
              </div>
              <div className="text-[11px] text-slate-500">
                Paid: {fmtRp(invoice.paidAmount)} / {fmtRp(invoice.grandPrice)}
              </div>
            </div>
            <div className="flex flex-col justify-between items-end">
              <button
                type="button"
                onClick={() => onToggleDispute(invoice)}
                className={`text-xs px-2.5 py-1 rounded-md border font-semibold ${
                  invoice.disputed
                    ? 'bg-purple-600 text-white border-purple-600'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {invoice.disputed ? 'Resolve Dispute' : 'Flag Dispute'}
              </button>
              <div className="text-[11px] text-slate-500 mt-1">
                {currentStatusMeta.actionLabel}:{' '}
                <strong>{invoice.actionDate || 'Not set'}</strong>
              </div>
            </div>
          </div>

          {/* Contact & Branch */}
          <div className="border border-slate-200 rounded-xl p-3.5 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800">Customer Contact &amp; Branch</span>
              {waDigits && (
                <a
                  href={`https://wa.me/${waDigits}?text=${waMsg}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                >
                  <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Reminder
                </a>
              )}
            </div>
            <div className="text-slate-700">
              <strong>Contact:</strong>{' '}
              {invoice.contactName
                ? `${invoice.contactName} (${invoice.contactEmail || '-'})`
                : '-'}
            </div>
            <div className="text-slate-700">
              <strong>Branch:</strong>{' '}
              {invoice.branchName
                ? `${invoice.branchName} — ${invoice.branchAddress || ''}`
                : '-'}
            </div>
            <div className="text-slate-500">
              <strong>Invoice ID:</strong> {invoice.id} &bull; <strong>Tax:</strong>{' '}
              {invoice.taxInvoiceNo || 'Non-Active'}
              {invoice.taxActivatedDate ? ` (Activated ${invoice.taxActivatedDate})` : ''}
            </div>
          </div>

          {/* Add Log Form */}
          <form
            onSubmit={handleSubmit}
            className="border border-slate-200 rounded-xl p-3.5 bg-slate-50 space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800">+ Add Follow-Up Log</span>
              <span className="text-[10px] text-slate-500">
                Log timestamp saved automatically
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <label
                  htmlFor="logCallStatus"
                  className="block text-[11px] font-semibold text-slate-600 mb-1"
                >
                  Call Status (Method)
                </label>
                <select
                  id="logCallStatus"
                  value={callStatusId}
                  onChange={(e) => setCallStatusId(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  {CALL_STATUSES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.id} - {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="logCollStatus"
                  className="block text-[11px] font-semibold text-slate-600 mb-1"
                >
                  Collection Status
                </label>
                <select
                  id="logCollStatus"
                  value={collectionStatusId}
                  onChange={(e) => handleCollectionStatusChange(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  {COLLECTION_STATUSES.filter(
                    (s) => isAdmin || s.id !== '11' || invoice.collectionStatusId === '11'
                  ).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.id} - {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="logActionDate"
                  className="block text-[11px] font-semibold text-sky-700 mb-1"
                >
                  {collMeta.actionLabel}
                </label>
                <input
                  id="logActionDate"
                  type="date"
                  value={actionDate}
                  onChange={(e) => setActionDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                />
              </div>
            </div>

            {showPayFields && (
              <div className="p-2.5 rounded-lg bg-emerald-50/70 border border-emerald-200 space-y-2">
                <div className="text-[11px] font-bold text-emerald-800">
                  Payment Details (For This Invoice Only)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <label
                      htmlFor="logPayAmount"
                      className="block text-[11px] font-semibold text-slate-600 mb-1"
                    >
                      Amount Paid (Rp)
                    </label>
                    <input
                      id="logPayAmount"
                      type="number"
                      min="1"
                      max={rem}
                      value={paymentAmount}
                      onChange={(e) => setPaymentAmount(e.target.value)}
                      placeholder="e.g. 25000000"
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="logPayMethod"
                      className="block text-[11px] font-semibold text-slate-600 mb-1"
                    >
                      Payment Method
                    </label>
                    <select
                      id="logPayMethod"
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                    >
                      <option value="Bank Transfer (BCA)">Bank Transfer (BCA)</option>
                      <option value="Bank Transfer (Mandiri)">Bank Transfer (Mandiri)</option>
                      <option value="Giro">Giro</option>
                      <option value="Cash">Cash</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="logPayRef"
                      className="block text-[11px] font-semibold text-slate-600 mb-1"
                    >
                      Reference No.
                    </label>
                    <input
                      id="logPayRef"
                      type="text"
                      value={referenceNo}
                      onChange={(e) => setReferenceNo(e.target.value)}
                      placeholder="e.g. TRF-1029"
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                    />
                  </div>
                </div>
              </div>
            )}

            <textarea
              rows={2}
              required
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                isAdmin
                  ? 'Result of communication (or write-off reason e.g. bankruptcy)...'
                  : 'Result of communication...'
              }
              className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold"
            >
              {submitting ? 'Saving...' : 'Save Log Entry'}
            </button>
          </form>

          {/* Activity History */}
          <div>
            <div className="text-xs font-bold text-slate-700 mb-2">
              Activity History (Latest &rarr; Oldest)
            </div>
            <div className="space-y-2">
              {logs.length === 0 ? (
                <div className="text-xs text-slate-400">No logs yet.</div>
              ) : (
                logs.map((l) => {
                  const stLabel = l.collectionStatusId
                    ? `${l.collectionStatusId} - ${getCollectionStatus(l.collectionStatusId).label}`
                    : 'Log';
                  const callLabel = l.callStatusId
                    ? getCallStatus(l.callStatusId).label
                    : 'System';
                  const createdStr = l.createdAt ? l.createdAt.replace('T', ' ').slice(0, 16) : '';
                  return (
                    <div
                      key={l.id}
                      className="p-2.5 rounded-lg border border-slate-100 bg-white text-xs"
                    >
                      <div className="flex justify-between text-slate-500">
                        <strong className="text-slate-800">
                          {stLabel} ({callLabel})
                        </strong>
                        <span>{createdStr}</span>
                      </div>
                      <p className="text-slate-700 mt-1">{l.note}</p>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        by {l.userName}
                        {l.actionDate ? ` • Action Date: ${l.actionDate}` : ''}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-slate-200 bg-white flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
          >
            Close
          </button>
        </div>
      </aside>
    </>
  );
}
