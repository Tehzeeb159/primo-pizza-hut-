import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { api } from './api.js';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import NewOrder from './pages/NewOrder.jsx';
import Orders from './pages/Orders.jsx';
import Menu from './pages/Menu.jsx';
import Expenses from './pages/Expenses.jsx';
import ProfitLoss from './pages/ProfitLoss.jsx';
import Reports from './pages/Reports.jsx';
import Settings from './pages/Settings.jsx';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export default function App() {
  const [state, setState] = useState({ loading: true, user: null, settings: null });

  const refresh = useCallback(async () => {
    try {
      const { user, settings } = await api('/auth/me');
      setState({ loading: false, user, settings });
    } catch {
      setState({ loading: false, user: null, settings: null });
    }
  }, []);

  useEffect(() => {
    refresh();
    const onLogout = () => setState({ loading: false, user: null, settings: null });
    window.addEventListener('pph:logout', onLogout);
    return () => window.removeEventListener('pph:logout', onLogout);
  }, [refresh]);

  const logout = async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => {});
    setState({ loading: false, user: null, settings: null });
  };

  if (state.loading) return <div className="center-screen">Loading…</div>;
  if (!state.user) return <Login onLogin={refresh} />;

  const isAdmin = state.user.role === 'admin';
  const adminRoute = (el) => (isAdmin ? el : <Navigate to="/new-order" replace />);

  return (
    <AuthContext.Provider value={{ ...state, isAdmin, refresh, logout }}>
      <Layout>
        <Routes>
          <Route path="/" element={isAdmin ? <Dashboard /> : <Navigate to="/new-order" replace />} />
          <Route path="/new-order" element={<NewOrder />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/menu" element={adminRoute(<Menu />)} />
          <Route path="/expenses" element={adminRoute(<Expenses />)} />
          <Route path="/profit-loss" element={adminRoute(<ProfitLoss />)} />
          <Route path="/reports" element={adminRoute(<Reports />)} />
          <Route path="/settings" element={adminRoute(<Settings />)} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </AuthContext.Provider>
  );
}
