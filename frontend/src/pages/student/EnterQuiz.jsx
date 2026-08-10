import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import quizService from '../../services/quizService';
import styles from '../../styles/global.module.css';

const EnterQuiz = () => {
  const [quizCode, setQuizCode] = useState('');
  const [error, setError] = useState('');
  const [quizDetails, setQuizDetails] = useState(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const navigate = useNavigate();

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!quizCode.trim()) return;
    
    setError('');
    setIsVerifying(true);
    setQuizDetails(null);
    
    try {
      const data = await quizService.verifyQuiz(quizCode.trim());
      setQuizDetails(data);
    } catch (err) {
      if (err.response?.status === 404) {
        setError('Quiz not found. Please check the code and try again.');
      } else if (err.response?.status === 409) {
        setError(err.response.data.detail || 'Quiz is not available currently.');
      } else {
        setError('Failed to verify quiz. Please try again.');
      }
    } finally {
      setIsVerifying(false);
    }
  };

  const handleContinue = () => {
    // Store the verified quiz in sessionStorage to pass it to the next step
    sessionStorage.setItem('verifiedQuiz', JSON.stringify({
      ...quizDetails,
      quiz_id: quizCode.trim() // Actually verify response already has it, but ensuring it
    }));
    navigate('/student/quiz/details');
  };

  return (
    <div className={styles.pageContainer} style={{ maxWidth: '600px' }}>
      <button 
        onClick={() => navigate('/student')} 
        style={{ background: 'none', border: 'none', color: '#0070f3', marginBottom: '1rem', cursor: 'pointer', padding: 0 }}
      >
        ← Back to Dashboard
      </button>

      <div className={styles.card} style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <h2 style={{ marginBottom: '1.5rem' }}>Enter Quiz Code</h2>
        
        {error && <div className={styles.alertError} style={{ textAlign: 'left' }}>{error}</div>}

        <form onSubmit={handleVerify} style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
          <input 
            type="text" 
            className={styles.input} 
            value={quizCode}
            onChange={(e) => setQuizCode(e.target.value)}
            placeholder="e.g. A7K29XZ"
            style={{ maxWidth: '250px', textTransform: 'uppercase', letterSpacing: '2px', textAlign: 'center', fontWeight: 'bold' }}
            required
            maxLength={7}
          />
          <button 
            type="submit" 
            className={styles.btn}
            disabled={isVerifying || !quizCode.trim()}
          >
            {isVerifying ? 'Verifying...' : 'Verify Quiz'}
          </button>
        </form>
      </div>

      {quizDetails && (
        <div className={styles.card}>
          <h3 style={{ marginBottom: '1.5rem', borderBottom: '1px solid #eee', paddingBottom: '1rem' }}>
            {quizDetails.name}
          </h3>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '2rem' }}>
            <div>
              <div style={{ fontSize: '0.85rem', color: '#666' }}>Subject</div>
              <div style={{ fontWeight: '500' }}>{quizDetails.subject}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.85rem', color: '#666' }}>Questions</div>
              <div style={{ fontWeight: '500' }}>{quizDetails.question_count}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.85rem', color: '#666' }}>Duration</div>
              <div style={{ fontWeight: '500' }}>{quizDetails.duration_minutes} minutes</div>
            </div>
            <div>
              <div style={{ fontSize: '0.85rem', color: '#666' }}>Pass Percentage</div>
              <div style={{ fontWeight: '500' }}>{quizDetails.pass_percentage}%</div>
            </div>
          </div>
          
          {quizDetails.description && (
            <div style={{ marginBottom: '2rem', padding: '1rem', backgroundColor: '#f9f9f9', borderRadius: '4px' }}>
              <p style={{ color: '#444' }}>{quizDetails.description}</p>
            </div>
          )}

          <button 
            onClick={handleContinue} 
            className={styles.btn}
            style={{ width: '100%' }}
          >
            Continue to Details
          </button>
        </div>
      )}
    </div>
  );
};

export default EnterQuiz;
