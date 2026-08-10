import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import attemptService from '../../services/attemptService';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { LoadingState, ErrorState } from '../../components/ui/States';

import ExamFullscreenGuard from '../../components/ExamFullscreenGuard';
import ExamIntegrityMonitor from '../../components/ExamIntegrityMonitor';
import MalpracticeWarning from '../../components/MalpracticeWarning';
import AutoSubmitModal from '../../components/AutoSubmitModal';
import AdminRestartModal from '../../components/AdminRestartModal';
import QuestionLockBadge from '../../components/QuestionLockBadge';

import { MdArrowBack, MdArrowForward, MdCheckCircle, MdWarning, MdTimer } from 'react-icons/md';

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
      setExamActive(false); 
    }
  };

  if (loading) return <LoadingState />;
  if (error && !attempt) return <div style={{ padding: 'var(--space-8)' }}><ErrorState description={error} /></div>;
  if (!questions.length) return <div style={{ padding: 'var(--space-8)' }}><ErrorState description="No questions found for this exam." /></div>;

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
    <div style={{ maxWidth: '1000px', margin: '0 auto', padding: 'var(--space-4)', display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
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
        background: 'var(--foreground)',
        borderRadius: 'var(--radius-lg)',
        padding: 'var(--space-4) var(--space-6)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        color: 'var(--background)'
      }}>
        <div>
          <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '4px' }}>Quiz ID</div>
          <div style={{ fontWeight: 700, fontSize: '14px' }}><Badge variant="pixel" style={{ color: 'var(--foreground)', backgroundColor: 'var(--accent)' }}>{attempt.quiz_id}</Badge></div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '4px' }}>Answered</div>
          <div style={{ fontWeight: 700, fontSize: '16px' }}>{totalAnswered} / {questions.length}</div>
        </div>
        <div style={{ textAlign: 'right', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <MdTimer size={24} style={{ color: timeLeft <= 60 ? 'var(--danger)' : timeLeft <= 300 ? 'var(--warning)' : 'var(--accent)' }} />
          <div>
            <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '4px' }}>Time Left</div>
            <div style={{ 
              color: timeLeft <= 60 ? 'var(--danger)' : timeLeft <= 300 ? 'var(--warning)' : 'var(--accent)', 
              fontWeight: 800, 
              fontSize: '20px',
              fontVariantNumeric: 'tabular-nums',
              letterSpacing: '-0.02em',
              lineHeight: 1
            }}>
              {formatTime(timeLeft)}
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap-reverse', alignItems: 'flex-start' }}>
        
        {/* Main Question Area */}
        <div style={{ flex: '1 1 520px' }}>
          <Card style={{ minHeight: '420px', display: 'flex', flexDirection: 'column' }}>
            <CardContent style={{ padding: 'var(--space-6)', flex: 1, display: 'flex', flexDirection: 'column' }}>
              
              {error && <div style={{ color: 'var(--danger)', padding: 'var(--space-3)', backgroundColor: 'var(--danger-muted)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)', fontSize: '14px' }}>{error}</div>}
              {lockedQuestions[currentQ.id] && <QuestionLockBadge />}
              
              {/* Question Meta */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)', paddingBottom: 'var(--space-4)', borderBottom: '1px solid var(--border)' }}>
                <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Question {currentIndex + 1} of {questions.length}
                </span>
                <Badge variant="default">
                  {currentQ.marks} {currentQ.marks === 1 ? 'mark' : 'marks'}
                </Badge>
              </div>

              {/* Question Text */}
              <div style={{ fontSize: '18px', fontWeight: 500, color: 'var(--foreground)', marginBottom: 'var(--space-6)', lineHeight: 1.6 }}>
                {currentQ.question_text}
              </div>

              {/* Options */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)', flex: 1 }}>
                {['A', 'B', 'C', 'D'].map(opt => {
                  const isSelected = answers[currentQ.id] === opt;
                  const isLocked = lockedQuestions[currentQ.id];
                  return (
                    <div 
                      key={opt}
                      onClick={() => handleSelectAnswer(currentQ.id, opt)}
                      style={{
                        padding: 'var(--space-4)',
                        border: `1px solid ${isSelected ? 'var(--foreground)' : 'var(--border)'}`,
                        borderRadius: 'var(--radius-md)',
                        background: isSelected ? 'var(--foreground)' : 'var(--surface-muted)',
                        cursor: isLocked ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--space-4)',
                        transition: 'all var(--transition-fast)',
                        opacity: isLocked && !isSelected ? 0.5 : 1
                      }}
                    >
                      <div style={{ 
                        width: '24px', height: '24px', minWidth: '24px',
                        borderRadius: '50%', 
                        border: `2px solid ${isSelected ? 'rgba(255,255,255,0.6)' : 'var(--border-strong)'}`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        background: isSelected ? 'rgba(255,255,255,0.15)' : 'transparent'
                      }}>
                        {isSelected && <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: 'var(--background)' }} />}
                      </div>
                      <span style={{ fontWeight: 700, fontSize: '14px', color: isSelected ? 'rgba(255,255,255,0.7)' : 'var(--border-strong)', minWidth: '16px' }}>{opt}</span>
                      <span style={{ fontSize: '16px', color: isSelected ? 'var(--background)' : 'var(--foreground)', fontWeight: isSelected ? 500 : 400 }}>{currentQ.options[opt]}</span>
                    </div>
                  );
                })}
              </div>
              
              {/* Save indicator */}
              <div style={{ textAlign: 'right', fontSize: '12px', color: 'var(--text-muted)', marginTop: 'var(--space-3)', height: '18px' }}>
                {isSaving[currentQ.id] ? 'Saving...' : answers[currentQ.id] ? '✓ Saved' : ''}
              </div>

              {/* Navigation */}
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 'var(--space-6)', paddingTop: 'var(--space-5)', borderTop: '1px solid var(--border)' }}>
                <Button 
                  variant="outline"
                  onClick={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
                  disabled={currentIndex === 0}
                >
                  <MdArrowBack style={{ marginRight: 'var(--space-2)' }} /> Previous
                </Button>
                
                {currentIndex < questions.length - 1 ? (
                  <Button 
                    onClick={() => setCurrentIndex(prev => Math.min(questions.length - 1, prev + 1))}
                  >
                    Next <MdArrowForward style={{ marginLeft: 'var(--space-2)' }} />
                  </Button>
                ) : (
                  <Button 
                    variant="primary"
                    onClick={() => setShowConfirm(true)}
                    style={{ backgroundColor: 'var(--success)', borderColor: 'var(--success)', color: 'white' }}
                  >
                    Finish Exam <MdCheckCircle style={{ marginLeft: 'var(--space-2)' }} />
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Sidebar - Navigator */}
        <div style={{ flex: '0 0 280px' }}>
          <Card>
            <CardContent style={{ padding: 'var(--space-5)' }}>
              <div style={{ marginBottom: 'var(--space-4)', paddingBottom: 'var(--space-3)', borderBottom: '1px solid var(--border)' }}>
                <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-2)' }}>Navigator</div>
                <div style={{ fontSize: '14px', color: 'var(--foreground)' }}>
                  <span style={{ fontWeight: 700, fontSize: '18px' }}>{totalAnswered}</span> of {questions.length} answered
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 'var(--space-2)', marginBottom: 'var(--space-5)' }}>
                {questions.map((q, idx) => {
                  const isLocked = lockedQuestions[q.id];
                  const isAnswered = answers[q.id];
                  const isCurrent = currentIndex === idx;
                  
                  let bg, color, border;
                  if (isLocked) {
                    bg = 'var(--danger-muted)'; color = 'var(--danger)'; border = 'rgba(239, 68, 68, 0.4)';
                  } else if (isCurrent) {
                    bg = 'var(--foreground)'; color = 'var(--background)'; border = 'var(--foreground)';
                  } else if (isAnswered) {
                    bg = 'var(--success-muted)'; color = 'var(--success)'; border = 'rgba(34, 197, 94, 0.4)';
                  } else {
                    bg = 'var(--surface-muted)'; color = 'var(--border-strong)'; border = 'var(--border)';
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
                        fontSize: '13px',
                        cursor: 'pointer',
                        fontWeight: isCurrent ? 700 : 500,
                        background: bg,
                        color,
                        border: `1px solid ${border}`,
                        position: 'relative',
                        transition: 'all var(--transition-fast)'
                      }}
                    >
                      {idx + 1}
                      {isLocked && <MdWarning style={{ position: 'absolute', top: -6, right: -6, fontSize: '14px', color: 'var(--danger)', backgroundColor: 'var(--background)', borderRadius: '50%' }} />}
                    </div>
                  );
                })}
              </div>

              {/* Legend */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', marginBottom: 'var(--space-5)', fontSize: '12px', color: 'var(--text-muted)' }}>
                {[
                  { color: 'var(--success)', bg: 'var(--success-muted)', label: 'Answered' },
                  { color: 'var(--text-muted)', bg: 'var(--surface-muted)', label: 'Not answered' },
                  { color: 'var(--danger)', bg: 'var(--danger-muted)', label: 'Locked (malpractice)' },
                ].map(({ color, bg, label }) => (
                  <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                    <div style={{ width: 14, height: 14, borderRadius: 3, background: bg, border: `1px solid ${color}55`, flexShrink: 0 }} />
                    {label}
                  </div>
                ))}
              </div>

              <Button 
                onClick={() => setShowConfirm(true)}
                variant="primary"
                style={{ width: '100%', backgroundColor: 'var(--danger)', borderColor: 'var(--danger)', color: 'white' }}
              >
                Submit Exam
              </Button>
            </CardContent>
          </Card>
        </div>

      </div>

      <Modal 
        isOpen={showConfirm} 
        onClose={() => setShowConfirm(false)}
        title="Submit exam?"
        description={`You've answered ${totalAnswered} of ${questions.length} questions. ${totalAnswered < questions.length ? `${questions.length - totalAnswered} unanswered question(s) will count as wrong. ` : ''}Once submitted, you cannot change your answers.`}
      >
        <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'flex-end', marginTop: 'var(--space-4)' }}>
          <Button 
            variant="outline" 
            onClick={() => setShowConfirm(false)}
            disabled={isSubmitting}
          >
            Keep going
          </Button>
          <Button 
            onClick={handleSubmitExam}
            isLoading={isSubmitting}
            style={{ backgroundColor: 'var(--danger)', borderColor: 'var(--danger)', color: 'white' }}
          >
            Submit exam
          </Button>
        </div>
      </Modal>
    </div>
  );
};

export default Exam;
