import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import attemptService from '../../services/attemptService';
import styles from '../../styles/global.module.css';
import html2pdf from 'html2pdf.js';

const StudentReport = () => {
  const { attemptId } = useParams();
  const navigate = useNavigate();
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const reportRef = useRef();

  useEffect(() => {
    const fetchReport = async () => {
      try {
        const data = await attemptService.getAnswerKeyReport(attemptId);
        setReportData(data);
      } catch (err) {
        setError(err.response?.data?.detail || 'Failed to load report');
      } finally {
        setLoading(false);
      }
    };
    fetchReport();
  }, [attemptId]);

  const handleDownloadPdf = () => {
    setGeneratingPdf(true);
    const element = reportRef.current;
    
    // Configure html2pdf options
    const opt = {
      margin:       10,
      filename:     `Quiz_Report_${reportData?.quiz_info?.name || 'Exam'}.pdf`,
      image:        { type: 'jpeg', quality: 0.98 },
      html2canvas:  { scale: 2, useCORS: true },
      jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    html2pdf().set(opt).from(element).save().then(() => {
      setGeneratingPdf(false);
    }).catch(err => {
      console.error('PDF generation failed', err);
      setGeneratingPdf(false);
      alert('Failed to generate PDF. Please try again.');
    });
  };

  if (loading) {
    return <div className={styles.pageContainer} style={{ textAlign: 'center', paddingTop: '4rem', color: 'var(--text-muted)' }}>Loading report...</div>;
  }

  if (error) {
    return (
      <div className={styles.pageContainer}>
        <div className={styles.alertError}>{error}</div>
        <button onClick={() => navigate('/student')} className={styles.btnOutline} style={{ marginTop: '1rem' }}>
          ← Back to Dashboard
        </button>
      </div>
    );
  }

  if (!reportData) return null;

  const { quiz_info, attempt_info, questions } = reportData;
  const isPassed = attempt_info.result === 'PASS';

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '2rem' }}>
      
      {/* Header Actions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <button onClick={() => navigate('/student')} className={styles.btnOutline}>
          ← Back to Dashboard
        </button>
        <button 
          onClick={handleDownloadPdf} 
          className={styles.btn} 
          style={{ background: 'var(--dark-ui)', color: '#fff' }}
          disabled={generatingPdf}
        >
          {generatingPdf ? 'Generating PDF...' : 'Download PDF ↓'}
        </button>
      </div>

      <div ref={reportRef} style={{ background: 'var(--canvas)' }}>
        {/* Report Header Card */}
        <div className={styles.card} style={{ padding: '2.5rem 2rem', textAlign: 'center', marginBottom: '2rem' }}>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
            {quiz_info.name}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', marginBottom: '2rem' }}>
            {quiz_info.subject}
          </p>
          
          <div style={{ display: 'flex', justifyContent: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
            <div style={{ flex: '1', minWidth: '120px', padding: '1rem', background: 'var(--surface)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>Score</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)' }}>{attempt_info.score} / {attempt_info.total_marks}</div>
            </div>
            <div style={{ flex: '1', minWidth: '120px', padding: '1rem', background: 'var(--surface)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>Percentage</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)' }}>{attempt_info.percentage.toFixed(1)}%</div>
            </div>
            <div style={{ flex: '1', minWidth: '120px', padding: '1rem', background: isPassed ? 'var(--mint-bg)' : 'var(--pink-bg)', borderRadius: 'var(--radius-md)', border: `1px solid ${isPassed ? 'rgba(107,224,174,0.4)' : 'rgba(243,141,182,0.4)'}` }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: isPassed ? '#059669' : '#be185d', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>Result</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: isPassed ? '#059669' : '#be185d' }}>
                {attempt_info.result}
              </div>
            </div>
          </div>
        </div>

        <h2 style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '1.25rem', paddingLeft: '0.5rem' }}>
          Answer Key & Review
        </h2>
        
        {/* Questions List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {questions.map((q, idx) => {
            const isCorrect = q.status === 'CORRECT';
            const isMalpractice = q.status === 'MALPRACTICE';
            const isUnattempted = q.status === 'UNATTEMPTED';
            
            let cardBorder = 'var(--border)';
            let headerBg = 'var(--surface)';
            if (isCorrect) {
              cardBorder = 'rgba(107,224,174,0.6)';
              headerBg = 'var(--mint-bg)';
            } else if (!isUnattempted) {
              cardBorder = 'rgba(243,141,182,0.6)';
              headerBg = 'var(--pink-bg)';
            }

            return (
              <div 
                key={q.question_id} 
                className={styles.card}
                style={{ 
                  padding: 0, 
                  overflow: 'hidden',
                  border: `1px solid ${cardBorder}`
                }}
              >
                {/* Question Header */}
                <div style={{ 
                  padding: '1rem 1.5rem', 
                  background: headerBg,
                  borderBottom: `1px solid ${cardBorder}`,
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center'
                }}>
                  <h3 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Question {q.question_number}
                  </h3>
                  <span style={{ 
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    color: isCorrect ? '#059669' : (isUnattempted ? 'var(--text-muted)' : '#be185d')
                  }}>
                    {q.earned_marks} / {q.marks} {q.marks === 1 ? 'mark' : 'marks'}
                  </span>
                </div>
                
                <div style={{ padding: '1.5rem' }}>
                  <p style={{ fontSize: '1.05rem', marginBottom: '1.5rem', fontWeight: 500, color: 'var(--text-primary)', lineHeight: 1.6 }}>{q.text}</p>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {q.options.map((opt, oIdx) => {
                      const isCorrectAnswer = opt === q.correct_answer;
                      const isSelectedAnswer = opt === q.selected_answer;
                      
                      let optBg = 'var(--surface)';
                      let optBorder = 'var(--border)';
                      let optColor = 'var(--text-primary)';
                      let iconColor = 'var(--text-muted)';
                      
                      if (isCorrectAnswer) {
                        optBg = 'var(--mint-bg)';
                        optBorder = 'rgba(107,224,174,0.5)';
                        optColor = '#059669';
                        iconColor = '#059669';
                      } else if (isSelectedAnswer && !isCorrectAnswer) {
                        optBg = 'var(--pink-bg)';
                        optBorder = 'rgba(243,141,182,0.5)';
                        optColor = '#be185d';
                        iconColor = '#be185d';
                      }
                      
                      return (
                        <div 
                          key={oIdx} 
                          style={{ 
                            padding: '0.8rem 1.25rem', 
                            borderRadius: 'var(--radius-md)',
                            border: `1.5px solid ${optBorder}`,
                            background: optBg,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '1rem'
                          }}
                        >
                          <div style={{ 
                            width: '24px', height: '24px', minWidth: '24px',
                            borderRadius: '50%', 
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            background: isCorrectAnswer ? '#059669' : isSelectedAnswer ? '#be185d' : 'var(--border)',
                            color: (isCorrectAnswer || isSelectedAnswer) ? '#fff' : 'var(--text-muted)',
                            fontSize: '0.75rem',
                            fontWeight: 700
                          }}>
                            {String.fromCharCode(65 + oIdx)}
                          </div>
                          <span style={{ fontWeight: isCorrectAnswer || isSelectedAnswer ? 600 : 400, color: optColor }}>
                            {opt}
                          </span>
                          {isCorrectAnswer && <span style={{ marginLeft: 'auto', fontWeight: 700, fontSize: '0.8rem', color: '#059669' }}>✓ Correct</span>}
                          {isSelectedAnswer && !isCorrectAnswer && <span style={{ marginLeft: 'auto', fontWeight: 700, fontSize: '0.8rem', color: '#be185d' }}>✗ Your Answer</span>}
                        </div>
                      );
                    })}
                  </div>
                  
                  {isMalpractice && (
                    <div style={{ marginTop: '1.25rem', padding: '1rem', background: 'var(--pink-bg)', color: '#be185d', borderRadius: 'var(--radius-md)', border: '1px solid rgba(243,141,182,0.3)', fontSize: '0.875rem' }}>
                      <strong style={{ fontWeight: 700 }}>Note:</strong> No marks awarded due to malpractice violation.
                    </div>
                  )}
                  {isUnattempted && (
                    <div style={{ marginTop: '1.25rem', padding: '1rem', background: 'var(--surface)', color: 'var(--text-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', fontSize: '0.875rem' }}>
                      <strong style={{ fontWeight: 700 }}>Note:</strong> Question was not attempted.
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default StudentReport;

