import React, { useContext } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import styles from '../styles/global.module.css';

const roleLabel = (role) => {
  if (role === 'superadmin') return 'Super Admin';
  if (role === 'admin') return 'Admin';
  return 'Student';
};

const Header = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();

  if (!user) return null;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Determine page title based on route
  const getPageTitle = () => {
    const path = location.pathname;
    if (path.includes('/admin/quizzes/create')) return 'Create Quiz';
    if (path.includes('/admin/quizzes') && path.includes('/questions')) return 'Manage Questions';
    if (path.includes('/admin/quizzes')) return 'Quiz Details';
    if (path.includes('/student/quiz/details')) return 'Quiz Details';
    if (path.includes('/student/report')) return 'Report';
    return 'Dashboard';
  };

  return (
    <header className={styles.header}>
      {/* Left side: Page Title */}
      <div>
        <h1 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
          {getPageTitle()}
        </h1>
      </div>

      {/* Right side: Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
        
        {/* Decorative Avatars */}
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: '#FCA5A5', border: '2px solid var(--canvas)', zIndex: 3 }}></div>
          <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: '#FCD34D', border: '2px solid var(--canvas)', marginLeft: '-8px', zIndex: 2 }}></div>
          <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: '#93C5FD', border: '2px solid var(--canvas)', marginLeft: '-8px', zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', color: '#fff', fontWeight: 600 }}>+3</div>
        </div>

        {/* Notifications */}
        <button style={{ background: 'var(--surface)', border: '1px solid var(--border)', width: '36px', height: '36px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', cursor: 'pointer' }}>
          <span style={{ fontSize: '14px' }}>🔔</span>
          <span style={{ position: 'absolute', top: '-2px', right: '-2px', width: '10px', height: '10px', background: '#F43F5E', borderRadius: '50%', border: '2px solid var(--canvas)' }}></span>
        </button>

        {/* Profile Capsule */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'var(--surface)', padding: '6px 16px 6px 6px', borderRadius: 'var(--radius-pill)', border: '1px solid var(--border)' }}>
          <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--mint-bg)', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '14px' }}>
            {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1 }}>{user.name}</span>
            <span style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '4px' }}>{roleLabel(user.role)}</span>
          </div>
          <button 
            onClick={handleLogout}
            style={{ marginLeft: '12px', background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}
            title="Logout"
          >
            <span style={{ fontSize: '14px' }}>🚪</span>
          </button>
        </div>

      </div>
    </header>
  );
};

export default Header;
