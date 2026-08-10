import React from 'react';
import styles from '../styles/global.module.css';

const MalpracticeWarning = ({ strikeNumber, maxStrikes, onContinue }) => {
  return (
    <div style={{ 
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, 
      backgroundColor: 'rgba(0,0,0,0.8)', zIndex: 1000,
      display: 'flex', alignItems: 'center', justifyContent: 'center' 
    }}>
      <div className={styles.card} style={{ width: '450px', maxWidth: '90%', borderTop: '4px solid #d00000', textAlign: 'center' }}>
        <h2 style={{ marginBottom: '1rem', color: '#d00000' }}>
          {strikeNumber === 2 ? 'FINAL WARNING' : 'WARNING'}
        </h2>
        
        <p style={{ marginBottom: '1.5rem', color: '#111', fontSize: '1.1rem', fontWeight: '500' }}>
          Malpractice detected.
        </p>
        
        <div style={{ backgroundColor: '#fff1f0', border: '1px solid #ffa39e', padding: '1rem', borderRadius: '4px', marginBottom: '1.5rem', textAlign: 'left' }}>
          <p style={{ margin: 0, color: '#cf1322' }}>
            <strong>Violation:</strong> {strikeNumber} of {maxStrikes}
          </p>
        </div>

        <p style={{ marginBottom: '1.5rem', color: '#444' }}>
          The current question has been locked.<br/><br/>
          {strikeNumber === 2 
            ? 'One more violation will automatically submit your exam.' 
            : 'Further violations may automatically submit your exam.'}
        </p>

        <button 
          className={styles.btn} 
          style={{ width: '100%', backgroundColor: '#d00000' }}
          onClick={onContinue}
        >
          Continue
        </button>
      </div>
    </div>
  );
};

export default MalpracticeWarning;
