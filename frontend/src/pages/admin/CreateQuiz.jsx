import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import quizService from '../../services/quizService';
import styles from '../../styles/global.module.css';

const CreateQuiz = () => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    subject: '',
    duration_minutes: 60,
    pass_percentage: 40
  });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'number' ? Number(value) : value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    
    try {
      const quiz = await quizService.createQuiz(formData);
      navigate(`/admin/quizzes/${quiz.quiz_id}/questions`);
    } catch (err) {
      if (err.response?.status === 422) {
        setError('Validation error. Please check your inputs.');
      } else {
        setError('Failed to create quiz');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto', padding: '2rem' }}>
      <button 
        onClick={() => navigate('/admin')} 
        className={styles.btnOutline}
        style={{ marginBottom: '1.5rem', background: 'transparent', border: 'none', padding: 0 }}
      >
        ← Back to Dashboard
      </button>

      <div className={styles.card} style={{ padding: '2.5rem' }}>
        <div style={{ marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>Create Quiz</h2>
          <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '0.95rem' }}>Set up a new assessment for your students.</p>
        </div>
        
        {error && <div className={styles.alertError} style={{ marginBottom: '2rem' }}>{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className={styles.inputGroup} style={{ marginBottom: '1.5rem' }}>
            <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.5rem', display: 'block' }}>Quiz Name *</label>
            <input 
              type="text" 
              name="name" 
              className={styles.input}
              value={formData.name} 
              onChange={handleChange} 
              required 
              placeholder="e.g. Midterm Examination"
            />
          </div>
          
          <div className={styles.inputGroup} style={{ marginBottom: '1.5rem' }}>
            <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.5rem', display: 'block' }}>Description</label>
            <textarea 
              name="description" 
              className={styles.input} 
              value={formData.description} 
              onChange={handleChange}
              rows="3"
              style={{ resize: 'vertical' }}
              placeholder="Brief instructions or summary of the quiz..."
            />
          </div>
          
          <div className={styles.inputGroup} style={{ marginBottom: '1.5rem' }}>
            <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.5rem', display: 'block' }}>Subject *</label>
            <input 
              type="text" 
              name="subject" 
              className={styles.input}
              value={formData.subject} 
              onChange={handleChange} 
              required 
              placeholder="e.g. Computer Networks"
            />
          </div>
          
          <div style={{ display: 'flex', gap: '1.5rem', marginBottom: '2rem', padding: '1.5rem', background: 'var(--canvas)', borderRadius: 'var(--radius-md)' }}>
            <div className={styles.inputGroup} style={{ flex: 1, marginBottom: 0 }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.5rem', display: 'block' }}>Duration (minutes) *</label>
              <input 
                type="number" 
                name="duration_minutes" 
                className={styles.input}
                style={{ background: '#fff' }}
                value={formData.duration_minutes} 
                onChange={handleChange} 
                min="1" 
                max="300"
                required 
              />
            </div>
            <div className={styles.inputGroup} style={{ flex: 1, marginBottom: 0 }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.5rem', display: 'block' }}>Pass Percentage (%) *</label>
              <input 
                type="number" 
                name="pass_percentage" 
                className={styles.input}
                style={{ background: '#fff' }}
                value={formData.pass_percentage} 
                onChange={handleChange} 
                min="0" 
                max="100"
                required 
              />
            </div>
          </div>
          
          <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
            <button 
              type="submit" 
              className={styles.btn} 
              disabled={isSubmitting}
              style={{ padding: '0.8rem 2rem', minWidth: '150px' }}
            >
              {isSubmitting ? 'Creating...' : 'Create Quiz'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateQuiz;
