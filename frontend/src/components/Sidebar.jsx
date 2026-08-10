import React, { useContext } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import styles from '../styles/global.module.css';

const Sidebar = () => {
  const { user } = useContext(AuthContext);
  const location = useLocation();
  const navigate = useNavigate();

  if (!user) return null;

  const role = user.role;
  const isSuperAdmin = role === 'superadmin';
  const isAdmin = role === 'admin';
  const isStudent = role === 'student';

  const homeLink = isSuperAdmin ? '/superadmin' : isAdmin ? '/admin' : '/student';

  const getNavItems = () => {
    if (isSuperAdmin) {
      return [
        { label: 'Dashboard', path: '/superadmin', icon: '📊' },
      ];
    } else if (isAdmin) {
      return [
        { label: 'Dashboard', path: '/admin', icon: '📊' },
        { label: 'Create Quiz', path: '/admin/quizzes/create', icon: '➕' },
      ];
    } else {
      return [
        { label: 'Dashboard', path: '/student', icon: '📊' },
        { label: 'Enter Quiz', path: '/student/quiz', icon: '📝' },
      ];
    }
  };

  const navItems = getNavItems();

  return (
    <aside className={styles.sidebar}>
      {/* Brand */}
      <div style={{ padding: '0.5rem 12px', marginBottom: '2rem' }}>
        <Link to={homeLink} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', textDecoration: 'none' }}>
          <div style={{ width: '28px', height: '28px', background: 'var(--dark-ui)', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 'bold' }}>
            T
          </div>
          <span style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>Thinker.io</span>
        </Link>
      </div>

      {/* Search (Decorative) */}
      <div style={{ marginBottom: '2rem', padding: '0 12px' }}>
        <div style={{ background: 'var(--canvas)', borderRadius: 'var(--radius-pill)', padding: '8px 12px', display: 'flex', alignItems: 'center', gap: '8px', border: '1px solid var(--border)' }}>
          <span style={{ fontSize: '12px', opacity: 0.5 }}>🔍</span>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Search...</span>
          <div style={{ marginLeft: 'auto', background: 'var(--surface)', padding: '2px 6px', borderRadius: '4px', fontSize: '10px', fontWeight: 600, color: 'var(--text-secondary)' }}>⌘K</div>
        </div>
      </div>

      {/* Navigation */}
      <div style={{ marginBottom: '1rem', padding: '0 12px' }}>
        <div style={{ fontSize: '10px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px', paddingLeft: '12px' }}>Main Menu</div>
      </div>
      <div className={styles.sidebarNavGroup}>
        {navItems.map((item) => (
          <Link 
            key={item.path} 
            to={item.path}
            className={`${styles.sidebarNavItem} ${location.pathname === item.path ? styles.active : ''}`}
          >
            <span>{item.icon}</span>
            {item.label}
          </Link>
        ))}
      </div>

      {/* Promotional / Status Card */}
      <div className={styles.sidebarPromo}>
        <div style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>✨</div>
        <h4 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '0.25rem' }}>Pro Plan</h4>
        <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.7)', marginBottom: '1rem' }}>Unlock advanced analytics and unlimited exams.</p>
        <button style={{ width: '100%', background: '#fff', color: 'var(--dark-ui)', border: 'none', padding: '6px 0', borderRadius: 'var(--radius-pill)', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}>Upgrade</button>
      </div>
    </aside>
  );
};

export default Sidebar;
