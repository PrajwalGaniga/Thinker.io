import React, { useState, useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import attemptService from '../../services/attemptService';
import styles from '../../styles/global.module.css';

const StudentDetails = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [quizDetails, setQuizDetails] = useState(null);
  
  const [formData, setFormData] = useState({
    roll_number: '',
    class_name: '',
    college_name: '',
    department: '',
    section: '',
    trainer_name: ''
  });
  
  const [error, setError] = useState('');
  const [isStarting, setIsStarting] = useState(false);

  useEffect(() => {
    // Retrieve verified quiz from session storage
    const storedQuiz = sessionStorage.getItem('verifiedQuiz');
    if (!storedQuiz) {
      navigate('/student/quiz');
      return;
    }
    setQuizDetails(JSON.parse(storedQuiz));
  }, [navigate]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleStartExam = async (e) => {
    e.preventDefault();
    setError('');
    setIsStarting(true);
    
    try {
      const data = await attemptService.startAttempt(quizDetails.quiz_id, formData);
      
      // Clear the verify payload
      sessionStorage.removeItem('verifiedQuiz');
      
      // Navigate to the exam
      navigate(`/student/exam/${data.attempt_id}`);
    } catch (err) {
      if (err.response?.status === 409) {
        setError(err.response.data.detail || 'You have already attempted this quiz.');
      } else if (err.response?.status === 422) {
        setError('Please check your inputs and ensure required fields are filled.');
      } else {
        setError('Failed to start the exam. Please try again.');
      }
      setIsStarting(false);
    }
  };

  if (!quizDetails) return null;

  return (
    <div className={styles.pageContainer} style={{ maxWidth: '600px' }}>
      <button 
        onClick={() => navigate('/student/quiz')} 
        style={{ background: 'none', border: 'none', color: '#0070f3', marginBottom: '1rem', cursor: 'pointer', padding: 0 }}
      >
        ← Back to Quiz Verification
      </button>

      <div className={styles.card}>
        <h2 style={{ marginBottom: '0.5rem' }}>Student Details</h2>
        <p style={{ color: '#666', marginBottom: '2rem' }}>Please confirm your details before starting the exam.</p>
        
        {error && <div className={styles.alertError}>{error}</div>}

        <div style={{ backgroundColor: '#f5f5f5', padding: '1rem', borderRadius: '6px', marginBottom: '2rem' }}>
          <div style={{ display: 'flex', marginBottom: '0.5rem' }}>
            <div style={{ width: '100px', color: '#666', fontWeight: '500' }}>Name:</div>
            <div>{user?.name}</div>
          </div>
          <div style={{ display: 'flex' }}>
            <div style={{ width: '100px', color: '#666', fontWeight: '500' }}>Email:</div>
            <div>{user?.email}</div>
          </div>
        </div>

        <form onSubmit={handleStartExam}>
          <div className={styles.inputGroup}>
            <label>Roll Number *</label>
            <input 
              type="text" 
              name="roll_number"
              className={styles.input} 
              value={formData.roll_number}
              onChange={handleChange}
              required 
            />
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className={styles.inputGroup}>
              <label>Class *</label>
              <input 
                type="text" 
                name="class_name"
                className={styles.input} 
                value={formData.class_name}
                onChange={handleChange}
                required 
              />
            </div>
            <div className={styles.inputGroup}>
              <label>College Name *</label>
              <input 
                type="text" 
                name="college_name"
                className={styles.input} 
                value={formData.college_name}
                onChange={handleChange}
                required 
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className={styles.inputGroup}>
              <label>Department</label>
              <input 
                type="text" 
                name="department"
                className={styles.input} 
                value={formData.department}
                onChange={handleChange}
              />
            </div>
            <div className={styles.inputGroup}>
              <label>Section</label>
              <input 
                type="text" 
                name="section"
                className={styles.input} 
                value={formData.section}
                onChange={handleChange}
              />
            </div>
          </div>
          
          <div className={styles.inputGroup} style={{ marginBottom: '2rem' }}>
            <label>Trainer / Test Given By</label>
            <input 
              type="text" 
              name="trainer_name"
              className={styles.input} 
              value={formData.trainer_name}
              onChange={handleChange}
            />
          </div>

          <div style={{ padding: '1rem', backgroundColor: '#e6f7ff', border: '1px solid #91d5ff', borderRadius: '4px', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
            <strong>Important:</strong> Once you click Start Exam, the timer will begin. You cannot pause or restart the exam.
          </div>

          <button 
            type="submit" 
            className={styles.btn} 
            style={{ width: '100%', fontSize: '1.1rem', padding: '0.8rem' }}
            disabled={isStarting}
          >
            {isStarting ? 'Starting Exam...' : 'Start Exam'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default StudentDetails;
