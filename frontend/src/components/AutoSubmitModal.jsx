import React from 'react';
import styles from '../styles/global.module.css';

const AutoSubmitModal = ({ onExit, onRequestRestart }) => {
  return (
    <div style={{ 
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, 
      backgroundColor: 'rgba(0,0,0,0.9)', zIndex: 1000,
      display: 'flex', alignItems: 'center', justifyContent: 'center' 
    }}>
      <div className={styles.card} style={{ width: '450px', maxWidth: '90%', borderTop: '4px solid #d00000', textAlign: 'center' }}>
        <h2 style={{ marginBottom: '1rem', color: '#d00000' }}>EXAM AUTO-SUBMITTED</h2>
        
        <p style={{ marginBottom: '1.5rem', color: '#333' }}>
          Three malpractice violations were detected.<br /><br />
          Your exam has been automatically submitted.<br />
          Your answers have been recorded.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <button 
            className={styles.btnOutline} 
            onClick={onExit}
          >
            Exit Exam
          </button>
          
          <button 
            className={styles.btn} 
            style={{ backgroundColor: '#111' }}
            onClick={onRequestRestart}
          >
            Request Admin Restart
          </button>
        </div>
      </div>
    </div>
  );
};

export default AutoSubmitModal;
