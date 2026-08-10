import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import quizService from '../../services/quizService';
import malpracticeService from '../../services/malpracticeService';
import Loading from '../../components/Loading';
import styles from '../../styles/global.module.css';

const QuizDetails = () => {
  const { quizId } = useParams();
  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [report, setReport] = useState(null);
  const [loadingReport, setLoadingReport] = useState(false);
  const [showReport, setShowReport] = useState(false);
  
  const [malpracticeEvents, setMalpracticeEvents] = useState(null);
  const [loadingMalpractice, setLoadingMalpractice] = useState(false);
  const [showMalpractice, setShowMalpractice] = useState(false);
  
  const navigate = useNavigate();

  useEffect(() => {
    const fetchQuiz = async () => {
      try {
        const data = await quizService.getQuiz(quizId);
        setQuiz(data);
      } catch (err) {
        setError('Failed to load quiz details');
      } finally {
        setLoading(false);
      }
    };
    fetchQuiz();
  }, [quizId]);

  const handlePublish = async () => {
    setPublishing(true);
    setError('');
    try {
      const updated = await quizService.publishQuiz(quizId);
      setQuiz({ ...quiz, ...updated, status: 'published', is_active: true });
    } catch (err) {
      if (err.response?.status === 409) {
        setError(err.response?.data?.detail || 'Cannot publish this quiz.');
      } else {
        setError('Failed to publish quiz');
      }
    } finally {
      setPublishing(false);
    }
  };

  const handleToggleStatus = async () => {
    setToggling(true);
    setError('');
    const newStatus = !quiz.is_active;
    try {
      await quizService.updateQuizStatus(quizId, newStatus);
      setQuiz({ ...quiz, is_active: newStatus });
    } catch (err) {
      setError('Failed to update quiz status');
    } finally {
      setToggling(false);
    }
  };

  const handleToggleAnswerKey = async () => {
    setError('');
    const newValue = !quiz.publish_answer_key;
    try {
      await quizService.updateQuiz(quizId, { publish_answer_key: newValue });
      setQuiz({ ...quiz, publish_answer_key: newValue });
    } catch (err) {
      setError('Failed to update answer key visibility');
    }
  };

  const fetchReport = async () => {
    if (showReport) {
      setShowReport(false);
      return;
    }
    setLoadingReport(true);
    setError('');
    try {
      const data = await quizService.getQuizReport(quizId);
      setReport(data);
      setShowReport(true);
      setShowMalpractice(false);
    } catch (err) {
      setError('Failed to load report');
    } finally {
      setLoadingReport(false);
    }
  };

  const fetchMalpractice = async () => {
    if (showMalpractice) {
      setShowMalpractice(false);
      return;
    }
    setLoadingMalpractice(true);
    setError('');
    try {
      const data = await malpracticeService.getQuizMalpracticeEvents(quizId);
      setMalpracticeEvents(data);
      setShowMalpractice(true);
      setShowReport(false);
    } catch (err) {
      setError('Failed to load malpractice events');
    } finally {
      setLoadingMalpractice(false);
    }
  };

  const downloadReport = async () => {
    try {
      const api = (await import('../../services/api')).default;
      const res = await api.get(`/admin/quizzes/${quizId}/report/download`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `quiz_report_${quizId}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
    } catch (err) {
      setError('Failed to download report');
    }
  };

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete this quiz? This action cannot be undone.')) {
      try {
        await quizService.deleteQuiz(quizId);
        navigate('/admin');
      } catch (err) {
        setError('Failed to delete quiz');
      }
    }
  };

  if (loading) return <Loading />;
  if (!quiz) return <div className={styles.pageContainer} style={{ color: 'var(--text-muted)' }}>{error || 'Quiz not found'}</div>;

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '2rem' }}>
      <button 
        onClick={() => navigate('/admin')} 
        className={styles.btnOutline}
        style={{ marginBottom: '1.5rem', background: 'transparent', border: 'none', padding: 0 }}
      >
        ← Back to Dashboard
      </button>

      <div className={styles.card} style={{ padding: '2rem', marginBottom: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem' }}>
          <div>
            <h2 style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>{quiz.name}</h2>
            <div style={{ display: 'flex', gap: '1rem', color: 'var(--text-secondary)', fontSize: '0.9rem', alignItems: 'center' }}>
              <span>ID: <strong style={{ color: 'var(--text-primary)' }}>{quiz.quiz_id}</strong></span>
              <span style={{ color: 'var(--border)' }}>|</span>
              <span>Restart Key: <strong style={{ color: '#be185d', background: 'var(--pink-bg)', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>{quiz.restart_key}</strong></span>
            </div>
          </div>
          <span style={{ 
            padding: '0.4rem 1rem', 
            borderRadius: 'var(--radius-pill)', 
            fontSize: '0.8rem',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            background: quiz.status === 'published' ? 'var(--mint-bg)' : quiz.status === 'archived' ? 'var(--surface)' : 'var(--pink-bg)',
            color: quiz.status === 'published' ? '#059669' : quiz.status === 'archived' ? 'var(--text-secondary)' : '#be185d',
            border: `1px solid ${quiz.status === 'published' ? 'rgba(107,224,174,0.4)' : quiz.status === 'archived' ? 'var(--border)' : 'rgba(243,141,182,0.4)'}`
          }}>
            {quiz.status}
          </span>
        </div>

        {error && <div className={styles.alertError} style={{ marginBottom: '2rem' }}>{error}</div>}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1.25rem', marginBottom: '2.5rem' }}>
          <div style={{ padding: '1.25rem', background: 'var(--surface)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>Subject</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)' }}>{quiz.subject}</div>
          </div>
          <div style={{ padding: '1.25rem', background: 'var(--surface)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>Duration</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)' }}>{quiz.duration_minutes} min</div>
          </div>
          <div style={{ padding: '1.25rem', background: 'var(--surface)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>Passing Mark</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)' }}>{quiz.pass_percentage}%</div>
          </div>
          <div style={{ padding: '1.25rem', background: 'var(--surface)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>Questions</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)' }}>{quiz.question_count || 0}</div>
          </div>
        </div>
        
        {quiz.description && (
          <div style={{ marginBottom: '2.5rem', padding: '1.5rem', background: 'var(--surface)', borderRadius: 'var(--radius-md)' }}>
            <h3 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.75rem' }}>Description</h3>
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>{quiz.description}</p>
          </div>
        )}

        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <button 
            onClick={() => navigate(`/admin/quizzes/${quiz.quiz_id}/questions`)} 
            className={styles.btn}
            style={{ padding: '0.6rem 1.5rem' }}
          >
            Manage Questions
          </button>
          
          {quiz.status === 'draft' && (
            <button 
              onClick={handlePublish} 
              className={styles.btnOutline}
              style={{ borderColor: '#059669', color: '#059669', padding: '0.6rem 1.5rem', fontWeight: 600 }}
              disabled={publishing}
            >
              {publishing ? 'Publishing...' : 'Publish Quiz'}
            </button>
          )}

          {quiz.status === 'published' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', background: 'var(--surface)', padding: '0.4rem 1rem', borderRadius: 'var(--radius-pill)', border: '1px solid var(--border)' }}>
              <span style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Status:</span>
              <button 
                onClick={handleToggleStatus}
                disabled={toggling}
                style={{
                  background: quiz.is_active ? 'var(--mint-bg)' : 'var(--pink-bg)',
                  color: quiz.is_active ? '#059669' : '#be185d',
                  border: `1px solid ${quiz.is_active ? 'rgba(107,224,174,0.5)' : 'rgba(243,141,182,0.5)'}`,
                  padding: '0.2rem 0.75rem',
                  borderRadius: 'var(--radius-pill)',
                  cursor: 'pointer',
                  fontWeight: 700,
                  fontSize: '0.75rem',
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  opacity: toggling ? 0.7 : 1,
                  transition: 'all var(--transition)'
                }}
              >
                {quiz.is_active ? 'Active' : 'Inactive'}
              </button>
            </div>
          )}
          
          {quiz.status === 'published' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', background: 'var(--surface)', padding: '0.4rem 1rem', borderRadius: 'var(--radius-pill)', border: '1px solid var(--border)' }}>
              <span style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Answers:</span>
              <button 
                onClick={handleToggleAnswerKey}
                style={{
                  background: quiz.publish_answer_key ? 'var(--mint-bg)' : 'var(--surface)',
                  color: quiz.publish_answer_key ? '#059669' : 'var(--text-muted)',
                  border: `1px solid ${quiz.publish_answer_key ? 'rgba(107,224,174,0.5)' : 'var(--border)'}`,
                  padding: '0.2rem 0.75rem',
                  borderRadius: 'var(--radius-pill)',
                  cursor: 'pointer',
                  fontWeight: 700,
                  fontSize: '0.75rem',
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  transition: 'all var(--transition)'
                }}
              >
                {quiz.publish_answer_key ? 'Published' : 'Hidden'}
              </button>
            </div>
          )}

          <div style={{ width: '1px', height: '24px', background: 'var(--border)', margin: '0 0.5rem' }}></div>

          <button 
            onClick={fetchReport} 
            className={styles.btnOutline}
            style={{ padding: '0.6rem 1.25rem' }}
            disabled={loadingReport}
          >
            {loadingReport ? 'Loading...' : (showReport ? 'Hide Report' : '📊 View Report')}
          </button>
          
          <button 
            onClick={fetchMalpractice} 
            className={styles.btnOutline}
            style={{ padding: '0.6rem 1.25rem' }}
            disabled={loadingMalpractice}
          >
            {loadingMalpractice ? 'Loading...' : (showMalpractice ? 'Hide Malpractice' : '⚠️ View Malpractice')}
          </button>

          <button 
            onClick={handleDelete} 
            className={styles.btnOutline}
            style={{ padding: '0.6rem 1.25rem', borderColor: 'transparent', color: '#be185d', marginLeft: 'auto' }}
          >
            Delete Quiz
          </button>
        </div>
      </div>

      {showReport && report && (
        <div className={styles.card} style={{ padding: '2rem', borderTop: '4px solid var(--dark-ui)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>Student Report</h3>
            {report.length > 0 && (
              <button onClick={downloadReport} className={styles.btn} style={{ background: 'var(--dark-ui)', padding: '0.5rem 1rem' }}>
                Download Excel ↓
              </button>
            )}
          </div>
          
          {report.length === 0 ? (
            <div style={{ padding: '3rem 2rem', textAlign: 'center', background: 'var(--surface)', borderRadius: 'var(--radius-md)' }}>
              <div style={{ fontSize: '2rem', marginBottom: '1rem', opacity: 0.5 }}>📊</div>
              <p style={{ fontSize: '1.1rem', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>No Data Available</p>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: 0 }}>There are no completed attempts for this quiz yet.</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
                    <th style={{ padding: '1rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Roll No</th>
                    <th style={{ padding: '1rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Name</th>
                    <th style={{ padding: '1rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Score</th>
                    <th style={{ padding: '1rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Percentage</th>
                    <th style={{ padding: '1rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Result</th>
                  </tr>
                </thead>
                <tbody>
                  {report.map((r, i) => {
                    const isPassed = r.result === 'PASS';
                    return (
                      <tr key={r.attempt_id || i} style={{ borderBottom: '1px solid var(--border-hover)', transition: 'background var(--transition)' }}>
                        <td style={{ padding: '1rem', color: 'var(--text-primary)' }}>{r.roll_number}</td>
                        <td style={{ padding: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>{r.student_name}</td>
                        <td style={{ padding: '1rem', color: 'var(--text-secondary)' }}>{r.score} / {r.total_marks}</td>
                        <td style={{ padding: '1rem', color: 'var(--text-secondary)' }}>{r.percentage.toFixed(1)}%</td>
                        <td style={{ padding: '1rem' }}>
                          <span style={{ 
                            background: isPassed ? 'var(--mint-bg)' : 'var(--pink-bg)',
                            color: isPassed ? '#059669' : '#be185d',
                            padding: '0.2rem 0.6rem',
                            borderRadius: 'var(--radius-sm)',
                            fontSize: '0.75rem',
                            fontWeight: 700
                          }}>
                            {r.result}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      
      {showMalpractice && malpracticeEvents && (
        <div className={styles.card} style={{ padding: '2rem', borderTop: '4px solid #be185d' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>Malpractice Events</h3>
          </div>
          
          {malpracticeEvents.length === 0 ? (
            <div style={{ padding: '3rem 2rem', textAlign: 'center', background: 'var(--surface)', borderRadius: 'var(--radius-md)' }}>
              <div style={{ fontSize: '2rem', marginBottom: '1rem', opacity: 0.5 }}>✅</div>
              <p style={{ fontSize: '1.1rem', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>No Malpractice Detected</p>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: 0 }}>This quiz has a clean record.</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
                    <th style={{ padding: '1rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Student Name</th>
                    <th style={{ padding: '1rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Strike</th>
                    <th style={{ padding: '1rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Event</th>
                    <th style={{ padding: '1rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Question</th>
                    <th style={{ padding: '1rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {malpracticeEvents.map((r, i) => (
                    <tr key={r._id || i} style={{ borderBottom: '1px solid var(--border-hover)' }}>
                      <td style={{ padding: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>{r.student_name}</td>
                      <td style={{ padding: '1rem' }}>
                        <span style={{ 
                          background: 'var(--pink-bg)',
                          color: '#be185d',
                          padding: '0.2rem 0.5rem',
                          borderRadius: 'var(--radius-sm)',
                          fontSize: '0.75rem',
                          fontWeight: 700
                        }}>
                          {r.strike_number}
                        </span>
                      </td>
                      <td style={{ padding: '1rem', color: 'var(--text-secondary)' }}>{r.description}</td>
                      <td style={{ padding: '1rem', color: 'var(--text-secondary)' }}>Q{r.question_number}</td>
                      <td style={{ padding: '1rem', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{new Date(r.detected_at).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default QuizDetails;
