import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import attemptService from '../../services/attemptService';
import Loading from '../../components/Loading';
import styles from '../../styles/global.module.css';

const Result = () => {
  const { attemptId } = useParams();
  const navigate = useNavigate();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchResult = async () => {
      try {
        const data = await attemptService.getResult(attemptId);
        setResult(data);
      } catch (err) {
        if (err.response?.status === 409) {
          setError('Exam is not yet submitted.');
        } else {
          setError('Failed to load result.');
        }
      } finally {
        setLoading(false);
      }
    };
    fetchResult();
  }, [attemptId]);

  if (loading) return <Loading />;
  if (error) return (
    <div className={styles.pageContainer}>
      <div className={styles.alertError}>{error}</div>
    </div>
  );

  const isPassed = result.result?.status === 'PASS';
  const pct = Math.round(result.result?.percentage || 0);

  return (
    <div style={{ 
      minHeight: 'calc(100vh - 60px)', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center',
      background: 'var(--canvas)',
      padding: '2rem'
    }}>
      <div style={{ width: '100%', maxWidth: '520px' }}>
        
        {/* Main Result Card */}
        <div className={styles.card} style={{ textAlign: 'center', padding: '3rem 2rem', marginBottom: '1rem' }}>
          
          {/* Score Circle */}
          <div style={{
            width: 130,
            height: 130,
            borderRadius: '50%',
            background: isPassed
              ? 'linear-gradient(135deg, rgba(107,224,174,0.2), rgba(107,224,174,0.05))'
              : 'linear-gradient(135deg, rgba(243,141,182,0.2), rgba(243,141,182,0.05))',
            border: `3px solid ${isPassed ? 'rgba(107,224,174,0.5)' : 'rgba(243,141,182,0.5)'}`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1.5rem',
          }}>
            <div style={{ 
              fontSize: '2.5rem', 
              fontWeight: 800, 
              lineHeight: 1,
              color: isPassed ? '#059669' : '#be185d'
            }}>
              {pct}%
            </div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              score
            </div>
          </div>

          {/* Quiz Name */}
          <h1 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
            {result.quiz?.name || 'Exam Complete'}
          </h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '2rem' }}>
            {result.quiz?.subject}
          </p>

          {/* PASS / FAIL Badge */}
          <div style={{ marginBottom: '2rem' }}>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '10px 28px',
              borderRadius: '9999px',
              fontSize: '1rem',
              fontWeight: 700,
              letterSpacing: '0.08em',
              color: isPassed ? '#059669' : '#be185d',
              background: isPassed ? 'var(--mint-bg)' : 'var(--pink-bg)',
              border: `1.5px solid ${isPassed ? 'rgba(107,224,174,0.4)' : 'rgba(243,141,182,0.4)'}`
            }}>
              {isPassed ? '✓ PASS' : '✗ FAIL'}
            </span>
          </div>

          {/* Stats Row */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1px', background: 'var(--border)', borderRadius: 'var(--radius-md)', overflow: 'hidden', marginBottom: '2rem' }}>
            {[
              { label: 'Points', value: `${result.result?.score} / ${result.result?.total_marks}` },
              { label: 'Correct', value: result.result?.correct_answers ?? '—' },
              { label: 'Questions', value: result.result?.total_questions ?? '—' },
            ].map(({ label, value }) => (
              <div key={label} style={{ background: 'var(--surface)', padding: '1rem 0.5rem', textAlign: 'center' }}>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600, marginBottom: '0.4rem' }}>
                  {label}
                </div>
                <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {value}
                </div>
              </div>
            ))}
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
            <button className={styles.btnOutline} onClick={() => navigate('/student')}>
              ← Dashboard
            </button>
            {result.publish_answer_key && (
              <button className={styles.btn} onClick={() => navigate(`/student/report/${attemptId}`)}>
                View Answer Key
              </button>
            )}
          </div>
        </div>

        {result.result?.auto_submitted && (
          <div className={styles.alertError} style={{ textAlign: 'center' }}>
            This exam was auto-submitted when the timer expired.
          </div>
        )}
      </div>
    </div>
  );
};

export default Result;
