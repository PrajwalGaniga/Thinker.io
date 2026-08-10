import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import attemptService from '../../services/attemptService';
import Loading from '../../components/Loading';
import styles from '../../styles/global.module.css';

import ExamFullscreenGuard from '../../components/ExamFullscreenGuard';
import ExamIntegrityMonitor from '../../components/ExamIntegrityMonitor';
import MalpracticeWarning from '../../components/MalpracticeWarning';
import AutoSubmitModal from '../../components/AutoSubmitModal';
import AdminRestartModal from '../../components/AdminRestartModal';
import QuestionLockBadge from '../../components/QuestionLockBadge';

const Exam = () => {
  const { attemptId } = useParams();
  const navigate = useNavigate();
  
  const [examActive, setExamActive] = useState(false);
  const [attempt, setAttempt] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({}); // { questionId: 'A' }
  const [isSaving, setIsSaving] = useState({}); // { questionId: true/false }
  
  const [lockedQuestions, setLockedQuestions] = useState({});
  const [malpracticeWarning, setMalpracticeWarning] = useState(null);
  const [showAutoSubmit, setShowAutoSubmit] = useState(false);
  const [showAdminRestart, setShowAdminRestart] = useState(false);
  
  const [timeLeft, setTimeLeft] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  
  const timerRef = useRef(null);

  useEffect(() => {
    const fetchExamData = async () => {
      try {
        const [statusData, questionsData] = await Promise.all([
          attemptService.getAttemptStatus(attemptId),
          attemptService.getQuestions(attemptId)
        ]);
        
        if (statusData.auto_submitted || statusData.status === 'auto_submitted') {
          setShowAutoSubmit(true);
        } else if (statusData.status === 'completed' || statusData.status === 'submitted') {
          navigate(`/student/result/${attemptId}`);
          return;
        }

        setAttempt(statusData);
        setQuestions(questionsData);
        
        const initialAnswers = {};
        questionsData.forEach(q => {
          if (q.selected_answer) {
            initialAnswers[q.id] = q.selected_answer;
          }
        });
        setAnswers(initialAnswers);
        
        if (statusData.locked_questions) {
          setLockedQuestions(statusData.locked_questions);
        }
        
      } catch (err) {
        setError('Failed to load exam data. Session may be expired or invalid.');
      } finally {
        setLoading(false);
      }
    };
    
    fetchExamData();
  }, [attemptId, navigate]);

  useEffect(() => {
    if (attempt?.expires_at && examActive && !showAutoSubmit) {
      const calculateTimeLeft = () => {
        const dateStr = attempt.expires_at.endsWith('Z') ? attempt.expires_at : `${attempt.expires_at}Z`;
        const expires = new Date(dateStr).getTime();
        const now = new Date().getTime();
        const diff = Math.floor((expires - now) / 1000);
        return diff > 0 ? diff : 0;
      };

      setTimeLeft(calculateTimeLeft());

      timerRef.current = setInterval(() => {
        const remaining = calculateTimeLeft();
        setTimeLeft(remaining);
        
        if (remaining <= 0) {
          clearInterval(timerRef.current);
          handleTimeUpSubmit();
        }
      }, 1000);

      return () => clearInterval(timerRef.current);
    }
  }, [attempt, examActive, showAutoSubmit]);

  const formatTime = (seconds) => {
    if (seconds === null) return '--:--';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleSelectAnswer = async (questionId, option) => {
    if (lockedQuestions[questionId]) return;
    
    setAnswers(prev => ({ ...prev, [questionId]: option }));
    setIsSaving(prev => ({ ...prev, [questionId]: true }));
    
    try {
      await attemptService.saveAnswer(attemptId, questionId, option);
    } catch (err) {
      if (err.response?.status === 409) {
         setLockedQuestions(prev => ({ ...prev, [questionId]: 'malpractice' }));
      }
      setError('Failed to save answer. Please check your connection.');
    } finally {
      setIsSaving(prev => ({ ...prev, [questionId]: false }));
    }
  };

  const handleSubmitExam = async () => {
    setIsSubmitting(true);
    setExamActive(false);
    if (document.fullscreenElement) {
       document.exitFullscreen().catch(() => {});
    }
    
    try {
      await attemptService.submitAttempt(attemptId);
      navigate(`/student/result/${attemptId}`);
    } catch (err) {
      setError('Failed to submit exam.');
      setIsSubmitting(false);
      setShowConfirm(false);
      setExamActive(true);
    }
  };

  const handleTimeUpSubmit = async () => {
    alert("Time is up! Your exam will be submitted automatically.");
    await handleSubmitExam();
  };

  const handleMalpracticeDetected = (response) => {
    if (!response.violation_recorded) return;
    
    setLockedQuestions(prev => ({ ...prev, [currentQ.id]: 'malpractice' }));
    
    if (response.auto_submitted) {
      setShowAutoSubmit(true);
      setExamActive(false);
    } else {
      setMalpracticeWarning({
        strikeNumber: response.strike_number,
        maxStrikes: response.max_strikes
      });
      setExamActive(false); // pause exam interaction until acknowledged
    }
  };

  if (loading) return <Loading />;
  if (error && !attempt) return <div className={styles.pageContainer}><div className={styles.alertError}>{error}</div></div>;
  if (!questions.length) return <div className={styles.pageContainer}>No questions found for this exam.</div>;

  const currentQ = questions[currentIndex];
  const totalAnswered = Object.keys(answers).length;

  if (showAutoSubmit) {
    return (
      <AutoSubmitModal 
        onExit={() => navigate('/student')}
        onRequestRestart={() => {
          setShowAutoSubmit(false);
          setShowAdminRestart(true);
        }}
      />
    );
  }
  
  if (showAdminRestart) {
    return (
      <AdminRestartModal 
        attemptId={attemptId}
        onRestartSuccess={(newAttemptId) => {
          setShowAdminRestart(false);
          window.location.href = `/student/exam/${newAttemptId}`;
        }}
        onCancel={() => {
          setShowAdminRestart(false);
          setShowAutoSubmit(true);
        }}
      />
    );
  }

  if (!examActive && !malpracticeWarning) {
    return <ExamFullscreenGuard onEnterFullscreen={() => setExamActive(true)} />;
  }

  return (
    <div style={{ maxWidth: '960px', margin: '0 auto', padding: '1.5rem' }}>
      <ExamIntegrityMonitor 
        attemptId={attemptId}
        currentQuestionId={currentQ?.id}
        currentQuestionNumber={currentIndex + 1}
        examActive={examActive}
        onMalpracticeDetected={handleMalpracticeDetected}
      />
      
      {malpracticeWarning && (
        <MalpracticeWarning 
          strikeNumber={malpracticeWarning.strikeNumber}
          maxStrikes={malpracticeWarning.maxStrikes}
          onContinue={() => {
            setMalpracticeWarning(null);
            setExamActive(true);
          }}
        />
      )}

      {/* Premium Exam Header */}
      <div style={{
        background: 'var(--dark-ui)',
        borderRadius: 'var(--radius-card)',
        padding: '1rem 1.5rem',
        marginBottom: '1.25rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div>
          <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.7rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '2px' }}>Quiz</div>
          <div style={{ color: '#fff', fontWeight: 700, fontSize: '0.95rem' }}>{attempt.quiz_id}</div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.7rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '2px' }}>Answered</div>
          <div style={{ color: '#fff', fontWeight: 700, fontSize: '0.95rem' }}>{totalAnswered} / {questions.length}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.7rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '2px' }}>Time Left</div>
          <div style={{ 
            color: timeLeft <= 60 ? '#f87171' : timeLeft <= 300 ? '#fbbf24' : '#6BE0AE', 
            fontWeight: 800, 
            fontSize: '1.3rem',
            fontVariantNumeric: 'tabular-nums',
            letterSpacing: '-0.02em'
          }}>
            {formatTime(timeLeft)}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap-reverse' }}>
        
        {/* Main Question Area */}
        <div style={{ flex: '1 1 520px' }}>
          <div className={styles.card} style={{ minHeight: '420px', display: 'flex', flexDirection: 'column', padding: '1.75rem' }}>
            
            {error && <div className={styles.alertError}>{error}</div>}
            {lockedQuestions[currentQ.id] && <QuestionLockBadge />}
            
            {/* Question Meta */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border)' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Question {currentIndex + 1} of {questions.length}
              </span>
              <span style={{
                padding: '3px 10px',
                borderRadius: 'var(--radius-pill)',
                fontSize: '0.75rem',
                fontWeight: 600,
                background: 'var(--accent-bg)',
                color: 'var(--accent)'
              }}>
                {currentQ.marks} {currentQ.marks === 1 ? 'mark' : 'marks'}
              </span>
            </div>

            {/* Question Text */}
            <div style={{ fontSize: '1.05rem', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '1.75rem', lineHeight: 1.7 }}>
              {currentQ.question_text}
            </div>

            {/* Options */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', flex: 1 }}>
              {['A', 'B', 'C', 'D'].map(opt => {
                const isSelected = answers[currentQ.id] === opt;
                const isLocked = lockedQuestions[currentQ.id];
                return (
                  <div 
                    key={opt}
                    onClick={() => handleSelectAnswer(currentQ.id, opt)}
                    style={{
                      padding: '0.9rem 1.25rem',
                      border: `1.5px solid ${isSelected ? 'var(--dark-ui)' : 'var(--border-hover)'}`,
                      borderRadius: 'var(--radius-md)',
                      background: isSelected ? 'var(--dark-ui)' : 'var(--surface)',
                      cursor: isLocked ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '1rem',
                      transition: 'all var(--transition)',
                      opacity: isLocked && !isSelected ? 0.5 : 1
                    }}
                  >
                    <div style={{ 
                      width: '22px', height: '22px', minWidth: '22px',
                      borderRadius: '50%', 
                      border: `2px solid ${isSelected ? 'rgba(255,255,255,0.6)' : 'var(--border-hover)'}`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: isSelected ? 'rgba(255,255,255,0.15)' : 'transparent'
                    }}>
                      {isSelected && <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#fff' }} />}
                    </div>
                    <span style={{ fontWeight: 700, fontSize: '0.8rem', color: isSelected ? 'rgba(255,255,255,0.7)' : 'var(--text-muted)', minWidth: '16px' }}>{opt}</span>
                    <span style={{ fontSize: '0.9rem', color: isSelected ? '#fff' : 'var(--text-primary)', fontWeight: isSelected ? 500 : 400 }}>{currentQ.options[opt]}</span>
                  </div>
                );
              })}
            </div>
            
            {/* Save indicator */}
            <div style={{ textAlign: 'right', fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.75rem', height: '18px' }}>
              {isSaving[currentQ.id] ? 'Saving...' : answers[currentQ.id] ? '✓ Saved' : ''}
            </div>

            {/* Navigation */}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1px solid var(--border)' }}>
              <button 
                className={styles.btnOutline} 
                onClick={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
                disabled={currentIndex === 0}
              >
                ← Previous
              </button>
              
              {currentIndex < questions.length - 1 ? (
                <button 
                  className={styles.btn} 
                  onClick={() => setCurrentIndex(prev => Math.min(questions.length - 1, prev + 1))}
                >
                  Next →
                </button>
              ) : (
                <button 
                  onClick={() => setShowConfirm(true)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: '#059669',
                    color: '#fff',
                    border: 'none',
                    padding: '10px 20px',
                    borderRadius: 'var(--radius-md)',
                    fontWeight: 600,
                    fontSize: '0.875rem',
                    cursor: 'pointer'
                  }}
                >
                  Finish Exam ✓
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right Sidebar - Navigator */}
        <div style={{ flex: '0 0 220px' }}>
          <div className={styles.card} style={{ padding: '1.25rem' }}>
            <div style={{ marginBottom: '1rem', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border)' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>Navigator</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{totalAnswered}</span> of {questions.length} answered
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '0.35rem', marginBottom: '1rem' }}>
              {questions.map((q, idx) => {
                const isLocked = lockedQuestions[q.id];
                const isAnswered = answers[q.id];
                const isCurrent = currentIndex === idx;
                
                let bg, color, border;
                if (isLocked) {
                  bg = 'var(--pink-bg)'; color = '#be185d'; border = 'rgba(243,141,182,0.4)';
                } else if (isCurrent) {
                  bg = 'var(--dark-ui)'; color = '#fff'; border = 'var(--dark-ui)';
                } else if (isAnswered) {
                  bg = 'var(--mint-bg)'; color = '#059669'; border = 'rgba(107,224,174,0.4)';
                } else {
                  bg = 'var(--canvas)'; color = 'var(--text-muted)'; border = 'var(--border-hover)';
                }
                
                return (
                  <div 
                    key={q.id}
                    onClick={() => setCurrentIndex(idx)}
                    style={{
                      aspectRatio: '1',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '0.75rem',
                      cursor: 'pointer',
                      fontWeight: isCurrent ? 700 : 500,
                      background: bg,
                      color,
                      border: `1px solid ${border}`,
                      position: 'relative',
                      transition: 'all var(--transition)'
                    }}
                  >
                    {idx + 1}
                    {isLocked && <span style={{ position: 'absolute', top: -4, right: -4, fontSize: '9px' }}>⚠</span>}
                  </div>
                );
              })}
            </div>

            {/* Legend */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginBottom: '1rem', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              {[
                { color: '#059669', bg: 'var(--mint-bg)', label: 'Answered' },
                { color: 'var(--text-muted)', bg: 'var(--canvas)', label: 'Not answered' },
                { color: '#be185d', bg: 'var(--pink-bg)', label: 'Locked (malpractice)' },
              ].map(({ color, bg, label }) => (
                <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <div style={{ width: 12, height: 12, borderRadius: 3, background: bg, border: `1px solid ${color}33`, flexShrink: 0 }} />
                  {label}
                </div>
              ))}
            </div>

            <button 
              onClick={() => setShowConfirm(true)}
              style={{
                width: '100%',
                background: '#EF4444',
                color: '#fff',
                border: 'none',
                padding: '10px',
                borderRadius: 'var(--radius-md)',
                fontWeight: 600,
                fontSize: '0.875rem',
                cursor: 'pointer',
                transition: 'opacity var(--transition)'
              }}
            >
              Submit Exam
            </button>
          </div>
        </div>

      </div>

      {/* Confirmation Modal */}
      {showConfirm && (
        <div style={{ 
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, 
          background: 'rgba(23, 26, 25, 0.6)',
          backdropFilter: 'blur(4px)',
          zIndex: 100,
          display: 'flex', alignItems: 'center', justifyContent: 'center' 
        }}>
          <div className={styles.card} style={{ width: '400px', maxWidth: '90%', padding: '2rem' }}>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>Submit exam?</h2>
            <p style={{ marginBottom: '1.5rem', color: 'var(--text-secondary)', fontSize: '0.875rem', lineHeight: 1.6 }}>
              You've answered <strong style={{ color: 'var(--text-primary)' }}>{totalAnswered}</strong> of <strong style={{ color: 'var(--text-primary)' }}>{questions.length}</strong> questions.
              {totalAnswered < questions.length && ` ${questions.length - totalAnswered} unanswered question(s) will count as wrong.`}{' '}
              Once submitted, you cannot change your answers.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button 
                className={styles.btnOutline} 
                onClick={() => setShowConfirm(false)}
                disabled={isSubmitting}
              >
                Keep going
              </button>
              <button 
                onClick={handleSubmitExam}
                disabled={isSubmitting}
                style={{
                  background: '#EF4444',
                  color: '#fff',
                  border: 'none',
                  padding: '10px 20px',
                  borderRadius: 'var(--radius-md)',
                  fontWeight: 600,
                  fontSize: '0.875rem',
                  cursor: isSubmitting ? 'not-allowed' : 'pointer',
                  opacity: isSubmitting ? 0.7 : 1
                }}
              >
                {isSubmitting ? 'Submitting...' : 'Submit exam'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Exam;
