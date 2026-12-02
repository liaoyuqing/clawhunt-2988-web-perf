import { NavLink, Outlet, useLocation } from 'react-router-dom';

const NAV = [
  { to: '/', label: '工作台' },
  { to: '/members', label: '会员列表' },
  { to: '/cockpit', label: '驾驶舱' },
  { to: '/site', label: '官网首页' },
];

export default function Layout() {
  const { pathname } = useLocation();
  const isSite = pathname.startsWith('/site');

  return (
    <div className={isSite ? 'shell site' : 'shell'}>
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" />
          <span>会员空间平台</span>
        </div>
        <nav className="nav">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="topbar-right">
          <span>运营中心</span>
          <span className="avatar">运</span>
        </div>
      </header>
      <main className="page">
        <Outlet />
      </main>
    </div>
  );
}
