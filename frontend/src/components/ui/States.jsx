import React from 'react';
import { MdInbox, MdErrorOutline } from 'react-icons/md';
import styles from './States.module.css';

export const EmptyState = ({ title, description, icon: Icon = MdInbox, action }) => (
  <div className={styles.container}>
    <Icon size={48} className={styles.icon} />
    <h3 className={styles.title}>{title}</h3>
    {description && <p className={styles.description}>{description}</p>}
    {action && <div className={styles.action}>{action}</div>}
  </div>
);

export const LoadingState = ({ message = 'Loading...' }) => (
  <div className={styles.container}>
    <div className="animate-spin">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 2V6M12 18V22M6 12H2M22 12H18M19.07 4.93L16.24 7.76M7.76 16.24L4.93 19.07M19.07 19.07L16.24 16.24M7.76 7.76L4.93 4.93" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </div>
    <p className={styles.description}>{message}</p>
  </div>
);

export const ErrorState = ({ title = 'Something went wrong', description, action }) => (
  <div className={styles.container}>
    <MdErrorOutline size={48} className={styles.icon} style={{ color: 'var(--danger)' }} />
    <h3 className={styles.title}>{title}</h3>
    {description && <p className={styles.description}>{description}</p>}
    {action && <div className={styles.action}>{action}</div>}
  </div>
);
