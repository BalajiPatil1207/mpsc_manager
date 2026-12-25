import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FiCheckSquare, FiBookOpen, FiPlusCircle, FiTarget, FiBarChart2 } from 'react-icons/fi';

const BottomNav = () => {
  const location = useLocation();

  // Strictly the 5 requested features — instant 0ms tap navigation
  const navItems = [
    { name: 'Target', path: '/', icon: <FiCheckSquare size={22} /> },
    { name: 'Create', path: '/test-maker', icon: <FiPlusCircle size={22} /> },
    { name: 'Solve', path: '/practice', icon: <FiBookOpen size={22} /> },
    { name: 'Weekly', path: '/mock', icon: <FiTarget size={22} /> },
    { name: 'Analysis', path: '/analytics', icon: <FiBarChart2 size={22} /> }
  ];

  const prefetchRoute = (path) => {
    try {
      if (path === '/') import('../pages/Dashboard');
      else if (path === '/test-maker') import('../pages/TestMaker');
      else if (path === '/practice') import('../pages/Practice');
      else if (path === '/mock') import('../pages/WeeklyMock');
      else if (path === '/analytics') import('../pages/Analytics');
    } catch (e) {}
  };

  return (
    <nav className="bottom-nav">
      {navItems.map((item) => {
        const isActive = location.pathname === item.path;
        return (
          <Link
            key={item.path}
            to={item.path}
            className={`bottom-nav-item ${isActive ? 'active' : ''}`}
            onMouseEnter={() => prefetchRoute(item.path)}
            onTouchStart={() => prefetchRoute(item.path)}
          >
            <div className="bottom-nav-icon">{item.icon}</div>
            <span className="bottom-nav-label">{item.name}</span>
          </Link>
        );
      })}
    </nav>
  );
};

export default BottomNav;
