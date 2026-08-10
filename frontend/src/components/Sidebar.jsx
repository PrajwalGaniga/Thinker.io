import React, { useContext } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import styles from './Sidebar.module.css';
import { MdDashboard, MdAddBox, MdEditDocument } from 'react-icons/md';
import clsx from 'clsx';

const Sidebar = () => {
  const { user } = useContext(AuthContext);
  const location = useLocation();

  if (!user) return null;

  const role = user.role;
  const isSuperAdmin = role === 'superadmin';
  const isAdmin = role === 'admin';

  const homeLink = isSuperAdmin ? '/superadmin' : isAdmin ? '/admin' : '/student';

  const getNavItems = () => {
    if (isSuperAdmin) {
      return [
        { label: 'Dashboard', path: '/superadmin', icon: <MdDashboard size={20} /> },
      ];
    } else if (isAdmin) {
      return [
        { label: 'Dashboard', path: '/admin', icon: <MdDashboard size={20} /> },
        { label: 'Create Quiz', path: '/admin/quizzes/create', icon: <MdAddBox size={20} /> },
      ];
    } else {
      return [
        { label: 'Dashboard', path: '/student', icon: <MdDashboard size={20} /> },
        { label: 'Enter Quiz', path: '/student/quiz', icon: <MdEditDocument size={20} /> },
      ];
    }
  };

  const navItems = getNavItems();

  return (
    <aside className={styles.sidebar}>
      {/* Brand */}
      <Link to={homeLink} className={styles.brand}>
        <div className={styles.logo}>T</div>
        <span className={styles.brandName}>Thinker.io</span>
      </Link>

      {/* Navigation */}
      <div className={styles.navGroup} style={{ marginTop: 'var(--space-4)' }}>
        <div className={styles.menuTitle} style={{ color: 'var(--text-muted)' }}>MAIN</div>
        {navItems.map((item) => (
          <Link 
            key={item.path} 
            to={item.path}
            className={clsx(styles.navItem, location.pathname === item.path && styles.active)}
          >
            {item.icon}
            {item.label}
          </Link>
        ))}
      </div>
    </aside>
  );
};

export default Sidebar;
