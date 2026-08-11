import React, { useState } from 'react';
import styles from '../styles/global.module.css';

const ExamFullscreenGuard = ({ onEnterFullscreen }) => {
  const [error, setError] = useState('');

  const requestFullscreen = async () => {
    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      } else if (document.documentElement.mozRequestFullScreen) {
        await document.documentElement.mozRequestFullScreen();
      } else if (document.documentElement.webkitRequestFullscreen) {
        await document.documentElement.webkitRequestFullscreen();
      } else if (document.documentElement.msRequestFullscreen) {
        await document.documentElement.msRequestFullscreen();
      }
      onEnterFullscreen();
    } catch (err) {
      setError('Could not enter fullscreen. Please try again or check browser permissions.');
    }
  };

  return (
    <div className={styles.pageContainer} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '80vh' }}>
      <div className={styles.card} style={{ maxWidth: '500px', textAlign: 'center' }}>
        <h2 style={{ marginBottom: '1rem', color: '#111' }}>Fullscreen Mode Required</h2>
        <p style={{ color: '#444', marginBottom: '2rem', lineHeight: '1.6' }}>
          Your exam will run in fullscreen mode.<br />
          Leaving fullscreen will be treated as a malpractice violation.
        </p>
        
        {error && <div className={styles.alertError} style={{ marginBottom: '1.5rem' }}>{error}</div>}
        
        <button 
          className={styles.btn} 
          style={{ width: '100%', fontSize: '1.2rem', padding: '1rem', color: '#fff', backgroundColor: 'var(--accent)', fontWeight: 'bold' }}
          onClick={requestFullscreen}
        >
          ⛶ Start Quiz in Full Screen Mode
        </button>
      </div>
    </div>
  );
};

export default ExamFullscreenGuard;
