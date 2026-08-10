import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import attemptService from '../../services/attemptService';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { LoadingState, ErrorState } from '../../components/ui/States';
import { MdArrowBack, MdAnalytics } from 'react-icons/md';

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

  if (loading) return <LoadingState />;
  if (error) return <ErrorState description={error} />;

  const isPassed = result.result?.status === 'PASS';
  const pct = Math.round(result.result?.percentage || 0);

  return (
    <div style={{ 
      minHeight: 'calc(100vh - 60px)', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center',
      padding: 'var(--space-6)'
    }}>
      <div style={{ width: '100%', maxWidth: '560px' }}>
        <Card style={{ borderTop: `4px solid ${isPassed ? 'var(--success)' : 'var(--danger)'}` }}>
          <CardContent style={{ padding: 'var(--space-8)', textAlign: 'center' }}>
            
            {/* Score Circle */}
            <div style={{
              width: 140,
              height: 140,
              borderRadius: '50%',
              background: isPassed
                ? 'var(--success-muted)'
                : 'var(--danger-muted)',
              border: `4px solid ${isPassed ? 'var(--success)' : 'var(--danger)'}`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto var(--space-6)',
              boxShadow: `0 0 20px ${isPassed ? 'rgba(34, 197, 94, 0.2)' : 'rgba(239, 68, 68, 0.2)'}`
            }}>
              <div style={{ 
                fontSize: '40px', 
                fontWeight: 800, 
                lineHeight: 1,
                color: isPassed ? 'var(--success)' : 'var(--danger)'
              }}>
                {pct}%
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: 'var(--space-1)' }}>
                score
              </div>
            </div>

            {/* Quiz Name */}
            <h1 style={{ fontSize: '24px', fontWeight: 700, color: 'var(--foreground)', marginBottom: 'var(--space-1)' }}>
              {result.quiz?.name || 'Exam Complete'}
            </h1>
            <p style={{ fontSize: '14px', color: 'var(--text-muted)', marginBottom: 'var(--space-6)' }}>
              {result.quiz?.subject}
            </p>

            {/* PASS / FAIL Badge */}
            <div style={{ marginBottom: 'var(--space-8)' }}>
              <Badge variant={isPassed ? 'success' : 'danger'} style={{ fontSize: '16px', padding: 'var(--space-2) var(--space-6)', borderRadius: 'var(--radius-full)' }}>
                {isPassed ? '✓ PASS' : '✗ FAIL'}
              </Badge>
            </div>

            {/* Stats Row */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1px', background: 'var(--border)', borderRadius: 'var(--radius-md)', overflow: 'hidden', marginBottom: 'var(--space-8)' }}>
              {[
                { label: 'Points', value: `${result.result?.score} / ${result.result?.total_marks}` },
                { label: 'Correct', value: result.result?.correct_answers ?? '—' },
                { label: 'Questions', value: result.result?.total_questions ?? '—' },
              ].map(({ label, value }) => (
                <div key={label} style={{ background: 'var(--surface)', padding: 'var(--space-4) var(--space-2)' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600, marginBottom: 'var(--space-2)' }}>
                    {label}
                  </div>
                  <div style={{ fontSize: '18px', fontWeight: 700, color: 'var(--foreground)' }}>
                    {value}
                  </div>
                </div>
              ))}
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: 'var(--space-4)', justifyContent: 'center' }}>
              <Button variant="outline" onClick={() => navigate('/student')}>
                <MdArrowBack style={{ marginRight: 'var(--space-2)' }} /> Dashboard
              </Button>
              {result.publish_answer_key && (
                <Button onClick={() => navigate(`/student/report/${attemptId}`)}>
                  <MdAnalytics style={{ marginRight: 'var(--space-2)' }} /> View Answer Key
                </Button>
              )}
            </div>

            {result.result?.auto_submitted && (
              <div style={{ marginTop: 'var(--space-6)', fontSize: '13px', color: 'var(--danger)', backgroundColor: 'var(--danger-muted)', padding: 'var(--space-3)', borderRadius: 'var(--radius-md)' }}>
                This exam was auto-submitted when the timer expired.
              </div>
            )}

          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Result;
