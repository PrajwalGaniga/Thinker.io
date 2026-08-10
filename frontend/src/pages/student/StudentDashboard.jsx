import React, { useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import attemptService from '../../services/attemptService';
import styles from '../../styles/global.module.css';

const StudentDashboard = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const data = await attemptService.getHistory();
        setHistory(data);
      } catch (err) {
        console.error("Failed to load history", err);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  const passed = history.filter(a => a.result === 'PASS').length;
  const avgPct = history.length > 0
    ? (history.reduce((sum, a) => sum + a.percentage, 0) / history.length).toFixed(1)
    : null;

  return (
    <div>
      {/* Header handled by Layout */}

      {/* Stats + CTA Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        {[
          { label: 'Exams Taken', value: history.length },
          { label: 'Passed', value: passed },
          { label: 'Avg Score', value: avgPct ? `${avgPct}%` : '—' },
        ].map(({ label, value }) => (
          <div key={label} className={styles.card} style={{ padding: '1.5rem' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>
              {label}
            </div>
            <div style={{ fontSize: '2.5rem', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1 }}>
              {value}
            </div>
          </div>
        ))}

        {/* Futuristic AI Card for Enter Quiz */}
        <div 
          className={styles.aiCard}
          style={{ padding: '1.5rem', justifyContent: 'center', cursor: 'pointer', minHeight: '140px' }}
          onClick={() => navigate('/student/quiz')}
        >
          <div style={{ position: 'relative', zIndex: 2 }}>
            <div style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>🚀</div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.25rem' }}>Start Exam</h3>
            <p style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.7)', marginBottom: '1rem' }}>Enter a unique code to begin.</p>
            <button 
              style={{ 
                background: 'rgba(255,255,255,0.1)', 
                backdropFilter: 'blur(4px)',
                border: '1px solid rgba(255,255,255,0.2)', 
                color: '#fff', 
                padding: '6px 16px',
                borderRadius: 'var(--radius-pill)',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Enter Code →
            </button>
          </div>
        </div>
      </div>

      {/* History Table */}
      <div className={styles.card} style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border)' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
            Recent Activity
          </h2>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            Loading...
          </div>
        ) : history.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '4rem 2rem' }}>
            <div style={{ fontSize: '2rem', opacity: 0.3, marginBottom: '1rem' }}>📚</div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>No exams taken yet. Start with "Enter Quiz" above.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'var(--canvas)' }}>
                  {['Quiz', 'Subject', 'Date', 'Score', 'Result', ''].map(h => (
                    <th key={h} style={{ 
                      padding: '10px 16px', 
                      textAlign: 'left', 
                      fontSize: '0.75rem', 
                      fontWeight: 600, 
                      color: 'var(--text-muted)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      borderBottom: '1px solid var(--border)'
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {history.map((att, i) => (
                  <tr 
                    key={att.attempt_id} 
                    style={{ borderBottom: '1px solid var(--border)', transition: 'background var(--transition)' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--canvas)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <td style={{ padding: '12px 16px', fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {att.quiz_name}
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>{att.subject}</td>
                    <td style={{ padding: '12px 16px', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                      {new Date(att.submitted_at).toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                      {att.score} / {att.total_marks} <span style={{ color: 'var(--text-muted)' }}>({att.percentage.toFixed(1)}%)</span>
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      {att.result === 'PASS' ? (
                        <span className={styles.pillSuccess}>Pass</span>
                      ) : (
                        <span className={styles.pillDanger}>Fail</span>
                      )}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      {att.publish_answer_key ? (
                        <button 
                          onClick={() => navigate(`/student/report/${att.attempt_id}`)}
                          className={styles.btnOutline}
                          style={{ padding: '6px 14px', fontSize: '0.8rem' }}
                        >
                          View Report
                        </button>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Not available</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentDashboard;
