import { useCallback, useEffect, useRef, useState } from 'react';
import {
  activateTax,
  clearAuthToken,
  createActivityLog,
  createPayment,
  editTax,
  getActivityLogs,
  getAuthToken,
  getCompanies,
  getInvoices,
  getMe,
  getPayments,
  setAuthToken,
  setUnauthorizedHandler,
  toggleDispute
} from './api/client';
import { getRemaining, isCollectible } from './constants/statuses';
import LoginPage from './components/LoginPage';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import Collections from './components/Collections';
import InvoiceDrawer from './components/InvoiceDrawer';
import Payments from './components/Payments';
import InvoicesTax from './components/InvoicesTax';
import Customers from './components/Customers';
import Toast from './components/Toast';

const VIEW_HEADERS = {
  dashboard: {
    title: 'Dashboard',
    subtitle:
      "Live receivables, 6-bucket aging breakdown, and today's Promise-to-Pay queue"
  },
  collections: {
    title: 'Collections (Track Collecting)',
    subtitle:
      'Active tax invoices with remaining balance > 0 — click any row to log follow-ups or record payment'
  },
  payments: {
    title: 'Payments & Multi-Invoice Allocation',
    subtitle:
      'Dedicated money-in ledger supporting 1-payment-to-many-invoices and partial down payments'
  },
  invoices: {
    title: 'Invoices & Tax Activation',
    subtitle:
      'Master sales invoice hub (Contact & Branch) — activate Tax Invoice to start collecting'
  },
  customers: {
    title: 'Customers & Credit Management',
    subtitle:
      'Company payment scores, credit limit utilization, multiple customer contacts & branch addresses'
  }
};

const VIEW_PATHS = {
  dashboard: '/',
  collections: '/collections',
  payments: '/payments',
  invoices: '/invoices',
  customers: '/customers'
};

const viewFromPath = (pathname) => {
  const matched = Object.entries(VIEW_PATHS).find(([, path]) => path === pathname);
  return matched ? matched[0] : 'dashboard';
};

export default function App() {
  const [currentView, setCurrentView] = useState(() => viewFromPath(window.location.pathname));
  const [collectionBucket, setCollectionBucket] = useState('all');
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [invoices, setInvoices] = useState([]);
  const [payments, setPayments] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [activeDrawerId, setActiveDrawerId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const toastTimerRef = useRef(null);

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(''), 3200);
  }, []);

  const redirectToLogin = useCallback(() => {
    if (window.location.pathname !== '/login') {
      window.history.replaceState(null, '', '/login');
    }
  }, []);

  const navigateToView = useCallback((viewId) => {
    const nextView = VIEW_PATHS[viewId] ? viewId : 'dashboard';
    setCurrentView(nextView);
    const targetPath = VIEW_PATHS[nextView];
    if (window.location.pathname !== targetPath) {
      window.history.pushState(null, '', targetPath);
    }
  }, []);

  const refreshData = useCallback(async () => {
    setLoading(true);
    try {
      const [invs, pays, comps, logs] = await Promise.all([
        getInvoices(),
        getPayments(),
        getCompanies(),
        getActivityLogs()
      ]);
      setInvoices(invs);
      setPayments(pays);
      setCompanies(comps);
      setActivityLogs(logs);
      setError('');
    } catch (err) {
      if (err.response?.status !== 401) {
        setError(
          'Could not connect to backend API at http://localhost:8080/api. Ensure Spring Boot is running.'
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const handleLogout = useCallback(() => {
    clearAuthToken();
    setCurrentUser(null);
    setInvoices([]);
    setPayments([]);
    setCompanies([]);
    setActivityLogs([]);
    setActiveDrawerId(null);
    setError('');
    redirectToLogin();
  }, [redirectToLogin]);

  useEffect(() => {
    setUnauthorizedHandler(handleLogout);
    return () => setUnauthorizedHandler(null);
  }, [handleLogout]);

  useEffect(() => {
    let active = true;
    const token = getAuthToken();
    if (!token) {
      redirectToLogin();
      setAuthLoading(false);
      return undefined;
    }

    getMe()
      .then((user) => {
        if (!active) return;
        setCurrentUser(user);
        if (window.location.pathname === '/login') {
          window.history.replaceState(null, '', '/');
          setCurrentView('dashboard');
        }
        refreshData();
      })
      .catch(() => {
        if (!active) return;
        clearAuthToken();
        setCurrentUser(null);
        redirectToLogin();
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });

    return () => {
      active = false;
    };
  }, [redirectToLogin, refreshData]);

  useEffect(() => {
    const onPopState = () => {
      if (!currentUser) {
        redirectToLogin();
        return;
      }
      setCurrentView(viewFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [currentUser, redirectToLogin]);

  const handleLoginSuccess = (authData) => {
    setAuthToken(authData.token);
    setCurrentUser({
      id: authData.id,
      username: authData.username,
      full_name: authData.full_name,
      role: authData.role || 'collector'
    });
    setCurrentView('dashboard');
    window.history.replaceState(null, '', '/');
    refreshData();
  };

  const handleJumpBucket = (bucket) => {
    setCollectionBucket(bucket);
    navigateToView('collections');
  };

  const handleToggleDispute = async (invoice) => {
    try {
      const updated = await toggleDispute(invoice.typeId, invoice.invoiceId, {
        userId: String(currentUser.id),
        userName: currentUser.full_name
      });
      await refreshData();
      showToast(
        updated.disputed
          ? `${invoice.invoiceNo} marked as Disputed`
          : `Dispute cleared for ${invoice.invoiceNo}`
      );
    } catch {
      showToast('Failed to update dispute status');
    }
  };

  const handleSubmitLog = async (invoice, payload) => {
    try {
      await createActivityLog(payload);
      await refreshData();
      const updatedList = await getInvoices();
      const updatedInv = updatedList.find((i) => i.id === invoice.id);
      if (payload.collectionStatusId === '11') {
        setActiveDrawerId(null);
        showToast(`${invoice.invoiceNo} marked as Write-Off and removed from Collections`);
      } else if (updatedInv && getRemaining(updatedInv) === 0) {
        setActiveDrawerId(null);
        showToast(`${invoice.invoiceNo} fully paid and removed from Collections`);
      } else if (payload.paymentAmount > 0) {
        showToast(`Partial payment recorded for ${invoice.invoiceNo}`);
      } else {
        showToast('Activity log saved');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save log entry');
    }
  };

  const handleCreatePayment = async (payload) => {
    try {
      const saved = await createPayment(payload);
      await refreshData();
      showToast(
        `Payment ${saved.paymentNo} saved across ${(saved.allocations || []).length} invoice(s)`
      );
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save payment');
      throw err;
    }
  };

  const handleActivateTax = async (payload) => {
    try {
      const updated = await activateTax(payload);
      await refreshData();
      showToast(`Activated ${updated.length} tax invoice(s)`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to activate tax invoice');
      throw err;
    }
  };

  const handleEditTax = async (typeId, invoiceId, payload) => {
    try {
      const updated = await editTax(typeId, invoiceId, payload);
      await refreshData();
      showToast(`Updated tax invoice for ${updated.invoiceNo}`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update tax invoice');
      throw err;
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-500">
        Verifying session...
      </div>
    );
  }

  if (!currentUser) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  const openCollectCount = invoices.filter(isCollectible).length;
  const nonActiveTaxCount = invoices.filter((i) => i.taxStatus === 'non_active').length;
  const activeDrawerInvoice = invoices.find((i) => i.id === activeDrawerId) || null;
  const header = VIEW_HEADERS[currentView] || VIEW_HEADERS.dashboard;
  const isTableView = ['collections', 'payments', 'invoices'].includes(currentView);

  return (
    <div className="min-h-screen md:h-screen md:overflow-hidden flex flex-col md:flex-row">
      <Sidebar
        currentView={currentView}
        onSelectView={navigateToView}
        openCollectCount={openCollectCount}
        nonActiveTaxCount={nonActiveTaxCount}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      <main className="flex-1 min-w-0 flex flex-col md:min-h-0 md:overflow-hidden">
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 flex-shrink-0 sticky top-0 z-20">
          <div>
            <h1 className="text-lg font-bold text-slate-900">{header.title}</h1>
            <p className="text-xs text-slate-500">{header.subtitle}</p>
          </div>
        </header>

        <div
          className={
            isTableView
              ? 'p-4 sm:p-6 flex-1 min-h-0 flex flex-col gap-4 md:overflow-hidden'
              : 'p-4 sm:p-6 space-y-6 flex-1 min-h-0 md:overflow-y-auto'
          }
        >
          {error && (
            <div className="flex-shrink-0 bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-xl text-xs flex items-center justify-between gap-3">
              <span>{error}</span>
              <button
                type="button"
                onClick={refreshData}
                className="px-3 py-1 rounded-lg bg-rose-600 text-white font-semibold hover:bg-rose-700"
              >
                Retry
              </button>
            </div>
          )}

          {loading ? (
            <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-sm text-slate-500">
              Loading Finance Collecting data...
            </div>
          ) : (
            <>
              {currentView === 'dashboard' && (
                <Dashboard
                  invoices={invoices}
                  payments={payments}
                  onJumpBucket={handleJumpBucket}
                  onOpenDrawer={setActiveDrawerId}
                />
              )}
              {currentView === 'collections' && (
                <Collections
                  invoices={invoices}
                  currentUser={currentUser}
                  bucket={collectionBucket}
                  onChangeBucket={setCollectionBucket}
                  onOpenDrawer={setActiveDrawerId}
                />
              )}
              {currentView === 'payments' && (
                <Payments
                  payments={payments}
                  companies={companies}
                  invoices={invoices}
                  currentUser={currentUser}
                  onCreatePayment={handleCreatePayment}
                  onShowToast={showToast}
                />
              )}
              {currentView === 'invoices' && (
                <InvoicesTax
                  invoices={invoices}
                  currentUser={currentUser}
                  onActivateTax={handleActivateTax}
                  onEditTax={handleEditTax}
                  onOpenDrawer={setActiveDrawerId}
                />
              )}
              {currentView === 'customers' && (
                <Customers
                  companies={companies}
                  invoices={invoices}
                  onShowToast={showToast}
                />
              )}
            </>
          )}
        </div>
      </main>

      <InvoiceDrawer
        invoice={activeDrawerInvoice}
        activityLogs={activityLogs}
        currentUser={currentUser}
        onClose={() => setActiveDrawerId(null)}
        onToggleDispute={handleToggleDispute}
        onSubmitLog={handleSubmitLog}
        onShowToast={showToast}
      />

      <Toast message={toastMsg} />
    </div>
  );
}
