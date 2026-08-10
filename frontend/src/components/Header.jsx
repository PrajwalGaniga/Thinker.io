import React, { useContext } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import styles from './Header.module.css';
import { MdLogout } from 'react-icons/md';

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
        <h1 className={styles.title}>{getPageTitle()}</h1>
      </div>

      {/* Right side: Controls */}
      <div className={styles.controls}>
        
        {/* Profile Capsule */}
        <div className={styles.profileCapsule} style={{ border: '1px solid var(--border)', background: 'var(--surface)' }}>
          <div className={styles.profileInitials} style={{ background: 'var(--surface-muted)', color: 'var(--text-secondary)' }}>
            {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
          </div>
          <div className={styles.profileInfo}>
            <span className={styles.profileName} style={{ color: 'var(--text-primary)' }}>{user.name}</span>
            <span className={styles.profileRole} style={{ color: 'var(--text-muted)' }}>{roleLabel(user.role)}</span>
          </div>
          <button 
            onClick={handleLogout}
            className={styles.logoutBtn}
            title="Logout"
            style={{ color: 'var(--text-muted)' }}
          >
            <MdLogout size={18} />
          </button>
        </div>

      </div>
    </header>
  );
};

export default Header;
