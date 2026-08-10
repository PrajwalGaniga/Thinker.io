import React, { useState } from 'react';
import styles from '../styles/global.module.css';
import malpracticeService from '../services/malpracticeService';

const AdminRestartModal = ({ attemptId, onRestartSuccess, onCancel }) => {
  const [restartKey, setRestartKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRestart = async (e) => {
    e.preventDefault();
    if (!restartKey.trim()) return;
    
    setLoading(true);
    setError('');
    
    try {
      const response = await malpracticeService.adminRestartAttempt(attemptId, restartKey);
      onRestartSuccess(response.new_attempt_id);
    } catch (err) {
      setError(err.response?.data?.detail || 'Admin verification failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ 
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, 
      backgroundColor: 'rgba(0,0,0,0.9)', zIndex: 1000,
      display: 'flex', alignItems: 'center', justifyContent: 'center' 
    }}>
      <div className={styles.card} style={{ width: '450px', maxWidth: '90%' }}>
        <h2 style={{ marginBottom: '1rem' }}>Admin Verification Required</h2>
        
        <p style={{ marginBottom: '1.5rem', color: '#444' }}>
          Please enter the unique Restart Key for this quiz to authorize a restart.
        </p>

        {error && <div className={styles.alertError} style={{ marginBottom: '1rem' }}>{error}</div>}

        <form onSubmit={handleRestart}>
          <div className={styles.formGroup}>
            <label className={styles.label}>Restart Key:</label>
            <input 
              type="text"
              className={styles.input}
              value={restartKey}
              onChange={(e) => setRestartKey(e.target.value)}
              placeholder="Enter Restart Key"
              required
            />
          </div>
          
          <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
            <button 
              type="button"
              className={styles.btnOutline} 
              onClick={onCancel}
              style={{ flex: 1 }}
              disabled={loading}
            >
              Cancel
            </button>
            <button 
              type="submit"
              className={styles.btn} 
              style={{ flex: 1 }}
              disabled={loading}
            >
              {loading ? 'Verifying...' : 'Approve Restart'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AdminRestartModal;
