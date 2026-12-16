import { useState } from 'react';
import { X } from 'lucide-react';
import { fmtRp, fmtShortRp } from '../constants/statuses';

export default function Customers({ companies, invoices, onShowToast }) {
  const [scoreFilter, setScoreFilter] = useState('all');
  const [selectedCompany, setSelectedCompany] = useState(null);

  const scores = ['all', 'excellent', 'good', 'fair', 'poor'];
  const scoreStyle = {
    all: 'bg-slate-100 text-slate-700',
    excellent: 'bg-emerald-100 text-emerald-800',
    good: 'bg-sky-100 text-sky-800',
    fair: 'bg-amber-100 text-amber-800',
    poor: 'bg-rose-100 text-rose-800'
  };

  const list = companies.filter((c) => {
    if (scoreFilter !== 'all' && c.paymentScore !== scoreFilter) return false;
    return true;
  });

  const compInvs = selectedCompany
    ? invoices.filter((i) => i.companyId === selectedCompany.id)
    : [];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        {scores.map((s) => {
          const count =
            s === 'all'
              ? companies.length
              : companies.filter((c) => c.paymentScore === s).length;
          const active = scoreFilter === s;
          return (
            <button
              key={s}
              type="button"
              onClick={() => setScoreFilter(s)}
              className={`p-3 rounded-xl border text-left transition-all ${
                active
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white border-slate-200 hover:border-sky-300'
              }`}
            >
              <div
                className={`text-xs font-semibold capitalize ${
                  active ? 'text-sky-300' : 'text-slate-500'
                }`}
              >
                {s === 'all' ? 'All Companies' : s}
              </div>
              <div className="text-xl font-extrabold mt-0.5 tabular-nums">{count}</div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {list.map((c) => {
          const debt = Number(c.currentDebt || 0);
          const limit = Number(c.creditLimit || 1);
          const pct = Math.min(100, Math.round((debt / limit) * 100));
          const barColor =
            pct >= 95 ? 'bg-rose-600' : pct >= 75 ? 'bg-amber-500' : 'bg-emerald-500';
          return (
            <div
              key={c.id}
              className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-slate-900">{c.name}</h3>
                    <div className="text-xs text-slate-500 mt-0.5">
                      NPWP: {c.npwp || '-'}
                    </div>
                  </div>
                  <span
                    className={`text-xs px-2.5 py-0.5 rounded-full font-semibold capitalize ${
                      scoreStyle[c.paymentScore] || scoreStyle.good
                    }`}
                  >
                    {c.paymentScore}
                  </span>
                </div>
                <div className="mt-3">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-500">
                      Current Debt:{' '}
                      <strong className="text-slate-800">{fmtShortRp(debt)}</strong>
                    </span>
                    <span className="text-slate-500">
                      Limit: {fmtShortRp(c.creditLimit)} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full ${barColor}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              </div>
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>
                  {(c.contacts || []).length} contact(s) &bull; {(c.branches || []).length}{' '}
                  branch(es)
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedCompany(c)}
                  className="font-semibold text-sky-600 hover:text-sky-700"
                >
                  View Profile &amp; History &rarr;
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Company Detail Modal */}
      {selectedCompany && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {selectedCompany.name}
                </h2>
                <p className="text-xs text-slate-500">
                  NPWP: {selectedCompany.npwp} &bull; Payment Score:{' '}
                  <strong className="capitalize">{selectedCompany.paymentScore}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCompany(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
                <div>
                  <span className="text-slate-500">Total Current Debt:</span>{' '}
                  <strong className="text-slate-900 text-sm block mt-0.5">
                    {fmtRp(selectedCompany.currentDebt)}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500">Credit Limit:</span>{' '}
                  <strong className="text-slate-900 text-sm block mt-0.5">
                    {fmtRp(selectedCompany.creditLimit)}
                  </strong>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="border border-slate-200 rounded-xl p-3.5">
                  <h3 className="text-xs font-bold text-slate-800 mb-2">
                    Customer Contacts (Buyers / PICs)
                  </h3>
                  <div className="space-y-2 text-xs">
                    {(selectedCompany.contacts || []).map((ct) => (
                      <div key={ct.id} className="p-2 rounded bg-slate-50">
                        <div className="font-semibold text-slate-900">{ct.name}</div>
                        <div className="text-slate-500">
                          {ct.email} &bull; WA: +{ct.whatsappNumber}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="border border-slate-200 rounded-xl p-3.5">
                  <h3 className="text-xs font-bold text-slate-800 mb-2">
                    Customer Branches (Addresses)
                  </h3>
                  <div className="space-y-2 text-xs">
                    {(selectedCompany.branches || []).map((br) => (
                      <div key={br.id} className="p-2 rounded bg-slate-50">
                        <div className="font-semibold text-slate-900">
                          {br.branchName}{' '}
                          {br.isPrimary && (
                            <span className="text-[10px] text-sky-600">(HQ)</span>
                          )}
                        </div>
                        <div className="text-slate-500">{br.fullAddress}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-bold text-slate-800">
                    Transaction History ({compInvs.length} invoices)
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      onShowToast(`Generated SOA PDF for ${selectedCompany.name}`)
                    }
                    className="text-xs font-semibold text-sky-600 hover:text-sky-700"
                  >
                    Download Statement of Account (SOA)
                  </button>
                </div>
                <div className="border border-slate-200 rounded-xl max-h-48 overflow-y-auto divide-y divide-slate-100 text-xs">
                  {compInvs.map((i) => (
                    <div
                      key={i.id}
                      className="px-3.5 py-2 flex items-center justify-between"
                    >
                      <div>
                        <strong>{i.invoiceNo}</strong> ({i.invoiceDate}) &bull;{' '}
                        {i.contactName ? i.contactName.split(' (')[0] : ''}
                      </div>
                      <div className="tabular-nums font-semibold">
                        {fmtRp(i.grandPrice)}{' '}
                        <span className="text-slate-400">({i.paymentStatus})</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
