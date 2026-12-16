import { useState } from 'react';
import {
  LayoutDashboard,
  ClipboardCheck,
  Wallet,
  FileText,
  Building2,
  Menu,
  LogOut
} from 'lucide-react';

export default function Sidebar({
  currentView,
  onSelectView,
  openCollectCount,
  nonActiveTaxCount,
  currentUser,
  onLogout
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    {
      id: 'collections',
      label: 'Collections',
      icon: ClipboardCheck,
      badge: openCollectCount,
      badgeClass: 'bg-sky-100 text-sky-700'
    },
    { id: 'payments', label: 'Payments', icon: Wallet },
    {
      id: 'invoices',
      label: 'Invoices & Tax',
      icon: FileText,
      badge: nonActiveTaxCount,
      badgeClass: 'bg-amber-100 text-amber-700'
    },
    { id: 'customers', label: 'Customers & Credit', icon: Building2 }
  ];

  const handleNav = (id) => {
    onSelectView(id);
    setMobileOpen(false);
  };

  return (
    <aside className="w-full md:w-64 md:h-full md:overflow-y-auto bg-white border-b md:border-b-0 md:border-r border-slate-200 flex-shrink-0 flex flex-col justify-between">
      <div>
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-sky-600 text-white flex items-center justify-center font-bold text-sm shadow-sm">
              FC
            </div>
            <div>
              <div className="font-bold text-slate-900 text-sm leading-tight">FinanceDesk</div>
              <div className="text-xs text-slate-500">Collecting System</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label="Toggle Menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>

        <nav className={`${mobileOpen ? 'block' : 'hidden'} md:block p-3 space-y-5`}>
          <div>
            <div className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Collecting
            </div>
            <div className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = currentView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={
                      active
                        ? 'w-full flex items-center justify-between text-left px-3 py-2 rounded-lg text-sm font-semibold bg-sky-50 text-sky-700 transition-colors'
                        : 'w-full flex items-center justify-between text-left px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors'
                    }
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4" /> {item.label}
                    </span>
                    {typeof item.badge === 'number' && (
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-semibold tabular-nums ${item.badgeClass}`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </nav>
      </div>

      <div
        className={`${
          mobileOpen ? 'block' : 'hidden'
        } md:block p-3.5 border-t border-slate-100 bg-slate-50/70 space-y-2.5`}
      >
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-0.5">
            Signed In
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-800 truncate">
              {currentUser?.full_name || 'User'}
            </span>
            <span
              className={`text-[10px] px-1.5 py-0.5 rounded font-semibold capitalize ${
                currentUser?.role === 'admin'
                  ? 'bg-sky-100 text-sky-700'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {currentUser?.role || 'collector'}
            </span>
          </div>
          <div className="text-[11px] text-slate-500 truncate">@{currentUser?.username}</div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" /> Logout
        </button>
      </div>
    </aside>
  );
}
