import React from 'react';

const QuestionLockBadge = () => {
  return (
    <div style={{
      backgroundColor: '#fff1f0',
      border: '1px solid #ffa39e',
      color: '#d00000',
      padding: '0.75rem',
      borderRadius: '4px',
      marginBottom: '1rem',
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem',
      fontWeight: '500'
    }}>
      <span style={{ fontSize: '1.2rem' }}>⚠</span>
      <div>
        <div style={{ fontWeight: 'bold' }}>MALPRACTICE</div>
        <div style={{ fontSize: '0.9rem', color: '#cf1322' }}>
          This question was locked because a malpractice violation was detected while answering this question.
        </div>
      </div>
    </div>
  );
};

export default QuestionLockBadge;
