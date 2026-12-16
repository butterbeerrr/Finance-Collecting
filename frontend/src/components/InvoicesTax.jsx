import { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import ResizableTh from './ResizableTh';
import useResizableColumns from '../hooks/useResizableColumns';
import { fmtRp, getTodayDate, isCollectible } from '../constants/statuses';

const INVOICE_COLUMNS = [
  { key: 'select', defaultWidth: 44, minWidth: 40 },
  { key: 'invoiceDate', defaultWidth: 165, minWidth: 110 },
  { key: 'idMarketing', defaultWidth: 155, minWidth: 100 },
  { key: 'company', defaultWidth: 230, minWidth: 130 },
  { key: 'taxStatus', defaultWidth: 190, minWidth: 110 },
  { key: 'total', defaultWidth: 150, minWidth: 100 },
  { key: 'paymentStatus', defaultWidth: 135, minWidth: 95 },
  { key: 'action', defaultWidth: 165, minWidth: 110 }
];

export default function InvoicesTax({
  invoices,
  currentUser,
  onActivateTax,
  onEditTax,
  onOpenDrawer
}) {
  const isAdmin = currentUser?.role === 'admin';
  const visibleColumns = useMemo(
    () => (isAdmin ? INVOICE_COLUMNS : INVOICE_COLUMNS.filter((col) => col.key !== 'select')),
    [isAdmin]
  );
  const {
    widths,
    activeKey,
    totalWidth,
    startResize,
    resetColumn
  } = useResizableColumns('invoices', visibleColumns);
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [taxModal, setTaxModal] = useState(null);
  const [activationDate, setActivationDate] = useState(getTodayDate());
  const [fakturInput, setFakturInput] = useState('010.002-26.44559001');
  const [submitting, setSubmitting] = useState(false);

  const tabs = useMemo(
    () =>
      [
        { id: 'all', label: 'All Invoices' },
        { id: 'non_active', label: 'Tax Non-Active' },
        { id: 'active', label: 'Active (Collecting)' },
        { id: 'partially_paid', label: 'Partially Paid' },
        { id: 'paid', label: 'Paid' },
        { id: 'write_off', label: 'Write-Off' }
      ].filter((t) => isAdmin || t.id !== 'write_off'),
    [isAdmin]
  );

  const activeTab = !isAdmin && tab === 'write_off' ? 'all' : tab;

  const list = useMemo(() => {
    return invoices.filter((inv) => {
      if (activeTab === 'non_active' && inv.taxStatus !== 'non_active') return false;
      if (activeTab === 'active' && !isCollectible(inv)) return false;
      if (
        activeTab === 'partially_paid' &&
        (inv.paymentStatus !== 'partially_paid' || inv.collectionStatusId === '11')
      )
        return false;
      if (activeTab === 'paid' && inv.paymentStatus !== 'paid') return false;
      if (activeTab === 'write_off' && inv.collectionStatusId !== '11') return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const comp = (inv.companyName || '').toLowerCase();
        if (!inv.invoiceNo.toLowerCase().includes(q) && !comp.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [invoices, activeTab, search]);

  const toggleCheck = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const openTaxModal = (targetInvs, isEdit = false) => {
    if (!isAdmin) return;
    const first = targetInvs[0];
    setActivationDate(
      isEdit && first
        ? first.taxActivatedDate || first.invoiceDate || getTodayDate()
        : getTodayDate()
    );
    setFakturInput(
      isEdit && first ? first.taxInvoiceNo || '' : '010.002-26.44559001'
    );
    setTaxModal({ invoices: targetInvs, isEdit });
  };

  const handleConfirmTax = async () => {
    if (!taxModal) return;
    setSubmitting(true);
    try {
      const actDate = activationDate || getTodayDate();
      const faktur = fakturInput.trim() || '010.002-26.44559001';
      if (taxModal.isEdit) {
        const target = taxModal.invoices[0];
        await onEditTax(target.typeId, target.invoiceId, {
          taxActivatedDate: actDate,
          taxInvoiceNo: faktur,
          userId: String(currentUser.id),
          userName: currentUser.full_name
        });
      } else {
        await onActivateTax({
          invoices: taxModal.invoices.map((i) => ({
            typeId: i.typeId,
            invoiceId: i.invoiceId
          })),
          taxActivatedDate: actDate,
          taxInvoiceNo: faktur,
          userId: String(currentUser.id),
          userName: currentUser.full_name
        });
        setSelectedIds([]);
      }
      setTaxModal(null);
    } finally {
      setSubmitting(false);
    }
  };

  const selectedInvoiceObjects = invoices.filter((i) => selectedIds.includes(i.id));

  return (
    <div className="flex flex-col gap-4 flex-1 min-h-0">
      <div className="flex-shrink-0 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 bg-white p-1 rounded-xl border border-slate-200">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                activeTab === t.id
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Invoice / Company..."
            className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg bg-white"
          />
          {isAdmin && selectedInvoiceObjects.length > 0 && (
            <button
              type="button"
              onClick={() => openTaxModal(selectedInvoiceObjects, false)}
              className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold"
            >
              Activate {selectedInvoiceObjects.length} Tax Invoice(s)
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm flex-1 min-h-0 overflow-auto max-h-[65vh] md:max-h-none">
        <table
          className="text-left border-collapse table-fixed resizable-table"
          style={{ width: `${totalWidth}px`, minWidth: '100%' }}
        >
          <colgroup>
            {visibleColumns.map((col) => (
              <col key={col.key} style={{ width: `${widths[col.key]}px` }} />
            ))}
          </colgroup>
          <thead className="sticky top-0 z-10 bg-slate-50 shadow-[inset_0_-1px_0_0_#e2e8f0]">
            <tr className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {isAdmin && (
                <ResizableTh
                  colKey="select"
                  className="py-3 px-3"
                  resizable={false}
                  activeKey={activeKey}
                  onStartResize={startResize}
                  onResetColumn={resetColumn}
                />
              )}
              <ResizableTh
                colKey="invoiceDate"
                className="py-3 px-4"
                activeKey={activeKey}
                onStartResize={startResize}
                onResetColumn={resetColumn}
              >
                Invoice &amp; Date
              </ResizableTh>
              <ResizableTh
                colKey="idMarketing"
                className="py-3 px-4"
                activeKey={activeKey}
                onStartResize={startResize}
                onResetColumn={resetColumn}
              >
                ID / Marketing
              </ResizableTh>
              <ResizableTh
                colKey="company"
                className="py-3 px-4"
                activeKey={activeKey}
                onStartResize={startResize}
                onResetColumn={resetColumn}
              >
                Company (Contact &amp; Branch)
              </ResizableTh>
              <ResizableTh
                colKey="taxStatus"
                className="py-3 px-4"
                activeKey={activeKey}
                onStartResize={startResize}
                onResetColumn={resetColumn}
              >
                Tax Status
              </ResizableTh>
              <ResizableTh
                colKey="total"
                className="py-3 px-4"
                activeKey={activeKey}
                onStartResize={startResize}
                onResetColumn={resetColumn}
              >
                Total
              </ResizableTh>
              <ResizableTh
                colKey="paymentStatus"
                className="py-3 px-4"
                activeKey={activeKey}
                onStartResize={startResize}
                onResetColumn={resetColumn}
              >
                Payment Status
              </ResizableTh>
              <ResizableTh
                colKey="action"
                className="py-3 px-4"
                activeKey={activeKey}
                onStartResize={startResize}
                onResetColumn={resetColumn}
              >
                Action
              </ResizableTh>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {list.map((inv) => {
              const checked = selectedIds.includes(inv.id);
              return (
                <tr key={inv.id} className="hover:bg-slate-50/70">
                  {isAdmin && (
                    <td className="py-3 px-3">
                      {inv.taxStatus === 'non_active' && (
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleCheck(inv.id)}
                          className="rounded border-slate-300 text-sky-600"
                        />
                      )}
                    </td>
                  )}
                  <td className="py-3 px-4 whitespace-nowrap">
                    <div className="font-semibold text-slate-900">{inv.invoiceNo}</div>
                    <div className="text-xs text-slate-400">
                      {inv.invoiceDate} &bull; Term {inv.termOfPaymentValue}d
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                    <div>{inv.id}</div>
                    <div className="text-slate-400">{inv.marketingName || '-'}</div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-900">{inv.companyName}</div>
                    <div className="text-xs text-slate-500">
                      {inv.contactName || '-'} &bull; {inv.branchName || '-'}
                    </div>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    {inv.taxStatus === 'active' ? (
                      <>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold">
                          Tax Active
                        </span>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          {inv.taxInvoiceNo}
                          {inv.taxActivatedDate ? ` • ${inv.taxActivatedDate}` : ''}
                        </div>
                      </>
                    ) : (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 font-semibold">
                        Non-Active
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right font-semibold tabular-nums whitespace-nowrap">
                    {fmtRp(inv.grandPrice)}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    {inv.collectionStatusId === '11' ? (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 font-semibold">
                        Write-Off
                      </span>
                    ) : inv.paymentStatus === 'paid' ? (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold">
                        Paid
                      </span>
                    ) : inv.paymentStatus === 'partially_paid' ? (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold">
                        Partially Paid
                      </span>
                    ) : (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-semibold">
                        Unpaid
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap space-x-1">
                    {inv.taxStatus === 'non_active' ? (
                      isAdmin ? (
                        <button
                          type="button"
                          onClick={() => openTaxModal([inv], false)}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white"
                        >
                          Activate Tax
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400 font-medium">Admin only</span>
                      )
                    ) : (
                      <>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => openTaxModal([inv], true)}
                            className="px-2.5 py-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-xs font-semibold text-amber-800"
                          >
                            Edit Tax
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenDrawer(inv.id)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-sky-400 text-xs font-semibold text-slate-700"
                        >
                          View
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Tax Activation & Edit Modal */}
      {taxModal && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Activate Tax Invoice (Faktur Pajak)
              </h2>
              <button
                type="button"
                onClick={() => setTaxModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-xs text-slate-600">
                {taxModal.isEdit ? (
                  <>
                    Edit Tax Invoice number or activation date for{' '}
                    <strong>{taxModal.invoices[0]?.invoiceNo}</strong>. Changing the date
                    recalculates the payment due date.
                  </>
                ) : (
                  <>
                    Activating Tax Invoice for{' '}
                    <strong>{taxModal.invoices.length}</strong> invoice(s) starts the
                    payment term clock from the selected Activation Date and moves them into{' '}
                    <strong>Collections</strong>.
                  </>
                )}
              </p>

              <div>
                <label
                  htmlFor="taxActivationDate"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Tax Activation Date (Payment Term Start Date)
                </label>
                <input
                  id="taxActivationDate"
                  type="date"
                  value={activationDate}
                  onChange={(e) => setActivationDate(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label
                  htmlFor="fakturInput"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Faktur Pajak Number
                </label>
                <input
                  id="fakturInput"
                  type="text"
                  value={fakturInput}
                  onChange={(e) => setFakturInput(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setTaxModal(null)}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleConfirmTax}
                  className="px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-xs font-semibold"
                >
                  {submitting
                    ? 'Saving...'
                    : taxModal.isEdit
                      ? 'Save Tax Changes'
                      : 'Confirm Activation'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
