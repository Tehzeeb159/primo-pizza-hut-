import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../App.jsx';
import Icon from './Icon.jsx';

const NAV = [
  { to: '/', label: 'Dashboard', icon: 'dashboard', admin: true },
  { to: '/new-order', label: 'New Order', icon: 'plus' },
  { to: '/orders', label: 'All Orders', icon: 'list' },
  { to: '/menu', label: 'Menu Management', icon: 'menu', admin: true },
  { to: '/expenses', label: 'Expenses', icon: 'wallet', admin: true },
  { to: '/profit-loss', label: 'Profit & Loss', icon: 'scale', admin: true },
  { to: '/reports', label: 'Reports', icon: 'chart', admin: true },
  { to: '/settings', label: 'Settings', icon: 'settings', admin: true },
];

export default function Layout({ children }) {
  const { user, settings, isAdmin, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const current = NAV.find((n) => n.to === location.pathname);

  return (
    <div className="app">
      <header className="topbar">
        <button className="icon-btn" onClick={() => setOpen(true)} aria-label="Open menu"><Icon name="burger" /></button>
        <span className="topbar-title">{current?.label || settings.restaurantName}</span>
      </header>

      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-mark">P</div>
          <div>
            <div className="brand-name">{settings.restaurantName}</div>
            <div className="brand-sub">Restaurant Manager</div>
          </div>
          <button className="icon-btn sidebar-close" onClick={() => setOpen(false)} aria-label="Close menu"><Icon name="close" /></button>
        </div>
        <nav>
          {NAV.filter((n) => isAdmin || !n.admin).map((n) => (
            <NavLink key={n.to} to={n.to} end className="nav-link" onClick={() => setOpen(false)}>
              <Icon name={n.icon} /> {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-user">
          <div>
            <div className="user-name">{user.name}</div>
            <div className="user-role">{user.role === 'admin' ? 'Admin' : 'Cashier'}</div>
          </div>
          <button className="icon-btn" onClick={logout} title="Log out" aria-label="Log out"><Icon name="logout" /></button>
        </div>
      </aside>

      <main className="main">{children}</main>
    </div>
  );
}
