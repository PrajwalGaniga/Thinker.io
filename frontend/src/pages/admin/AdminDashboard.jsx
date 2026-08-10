import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import quizService from '../../services/quizService';
import Loading from '../../components/Loading';
import styles from '../../styles/global.module.css';

const StatusPill = ({ status, isActive }) => {
  if (status === 'published') {
    return isActive ? (
      <span className={styles.pillSuccess}>Live</span>
    ) : (
      <span className={styles.pillWarning}>Paused</span>
    );
  }
  return <span className={styles.pillNeutral}>Draft</span>;
};

const AdminDashboard = () => {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchQuizzes = async () => {
      try {
        const data = await quizService.getAdminQuizzes();
        setQuizzes(data);
      } catch (err) {
        setError('Failed to load quizzes');
      } finally {
        setLoading(false);
      }
    };
    fetchQuizzes();
  }, []);

  if (loading) return <Loading />;

  const totalQuizzes = quizzes.length;
  const published = quizzes.filter(q => q.status === 'published').length;
  const active = quizzes.filter(q => q.status === 'published' && q.is_active).length;
  const drafts = quizzes.filter(q => q.status === 'draft').length;

  return (
    <div>
      {/* Header handled by Layout */}

      {error && <div className={styles.alertError} style={{ marginBottom: '1rem' }}>{error}</div>}

      {/* Metric Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        {[
          { label: 'Total Quizzes', value: totalQuizzes, color: 'var(--text-primary)' },
          { label: 'Published', value: published, color: '#059669' },
          { label: 'Live & Active', value: active, color: '#2563EB' },
          { label: 'Drafts', value: drafts, color: 'var(--text-muted)' },
        ].map(({ label, value, color }) => (
          <div key={label} className={styles.card} style={{ padding: '1.5rem', cursor: 'default' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>
              {label}
            </div>
            <div style={{ fontSize: '2.5rem', fontWeight: 700, color, lineHeight: 1 }}>
              {value}
            </div>
          </div>
        ))}
      </div>

      {/* Quiz List */}
      <div className={styles.card} style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>Your Quizzes</h2>
          {quizzes.length > 0 && (
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{quizzes.length} total</span>
          )}
        </div>

        {quizzes.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '4rem 2rem' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '1rem', opacity: 0.4 }}>📋</div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
              No quizzes yet
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1.5rem' }}>
              Create your first quiz to get started
            </p>
            <button onClick={() => navigate('/admin/quizzes/create')} className={styles.btn}>
              Create your first quiz
            </button>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '0' }}>
            {quizzes.map((quiz) => (
              <div 
                key={quiz.id} 
                style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center', 
                  padding: '1.25rem 1.5rem',
                  borderBottom: '1px solid var(--border)',
                  cursor: 'pointer',
                  transition: 'background 0.2s ease',
                  background: 'var(--surface)'
                }}
                onMouseOver={(e) => e.currentTarget.style.background = 'var(--surface-raised)'}
                onMouseOut={(e) => e.currentTarget.style.background = 'var(--surface)'}
                onClick={() => navigate(`/admin/quizzes/${quiz.quiz_id}`)}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.4rem' }}>
                    <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
                      {quiz.name}
                    </h3>
                    <StatusPill status={quiz.status} isActive={quiz.is_active} />
                  </div>
                  <div style={{ display: 'flex', gap: '1.5rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    <span>ID: <strong style={{ color: 'var(--text-secondary)', fontFamily: 'monospace' }}>{quiz.quiz_id}</strong></span>
                    <span>Subject: <strong style={{ color: 'var(--text-secondary)' }}>{quiz.subject}</strong></span>
                    <span>Questions: <strong style={{ color: 'var(--text-secondary)' }}>{quiz.question_count || 0}</strong></span>
                    <span>Duration: <strong style={{ color: 'var(--text-secondary)' }}>{quiz.duration_minutes} min</strong></span>
                  </div>
                </div>
                <button 
                  onClick={(e) => { e.stopPropagation(); navigate(`/admin/quizzes/${quiz.quiz_id}`); }}
                  className={styles.btnOutline}
                  style={{ flexShrink: 0, marginLeft: '1rem' }}
                >
                  Manage →
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
