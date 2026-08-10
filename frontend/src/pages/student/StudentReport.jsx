import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import attemptService from '../../services/attemptService';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { LoadingState, ErrorState } from '../../components/ui/States';
import html2pdf from 'html2pdf.js';
import { MdArrowBack, MdDownload, MdCheck, MdClose, MdWarning, MdInfoOutline } from 'react-icons/md';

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

  if (loading) return <LoadingState />;
  if (error) return <ErrorState description={error} />;
  if (!reportData) return null;

  const { quiz_info, attempt_info, questions } = reportData;
  const isPassed = attempt_info.result === 'PASS';

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      
      {/* Header Actions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Button variant="ghost" onClick={() => navigate('/student')} style={{ padding: 0, color: 'var(--text-muted)', height: 'auto' }}>
          <MdArrowBack /> Dashboard
        </Button>
        <Button 
          onClick={handleDownloadPdf} 
          isLoading={generatingPdf}
        >
          <MdDownload size={18} style={{ marginRight: 'var(--space-2)' }} /> Download PDF
        </Button>
      </div>

      <div ref={reportRef} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
        {/* Report Header Card */}
        <Card>
          <CardContent style={{ padding: 'var(--space-6)', textAlign: 'center' }}>
            <h1 style={{ fontSize: '24px', fontWeight: 700, color: 'var(--foreground)', marginBottom: 'var(--space-1)' }}>
              {quiz_info.name}
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: 'var(--space-6)' }}>
              {quiz_info.subject}
            </p>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 'var(--space-4)' }}>
              <div style={{ padding: 'var(--space-4)', background: 'var(--surface-muted)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-2)' }}>Score</div>
                <div style={{ fontSize: '24px', fontWeight: 700, color: 'var(--foreground)' }}>{attempt_info.score} / {attempt_info.total_marks}</div>
              </div>
              <div style={{ padding: 'var(--space-4)', background: 'var(--surface-muted)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-2)' }}>Percentage</div>
                <div style={{ fontSize: '24px', fontWeight: 700, color: 'var(--foreground)' }}>{attempt_info.percentage.toFixed(1)}%</div>
              </div>
              <div style={{ padding: 'var(--space-4)', background: isPassed ? 'var(--success-muted)' : 'var(--danger-muted)', borderRadius: 'var(--radius-md)', border: `1px solid ${isPassed ? 'var(--success)' : 'var(--danger)'}` }}>
                <div style={{ fontSize: '12px', fontWeight: 600, color: isPassed ? 'var(--success)' : 'var(--danger)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-2)' }}>Result</div>
                <div style={{ fontSize: '24px', fontWeight: 700, color: isPassed ? 'var(--success)' : 'var(--danger)' }}>
                  {attempt_info.result}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <h2 style={{ fontSize: '18px', fontWeight: 600, color: 'var(--foreground)', marginTop: 'var(--space-2)' }}>
          Answer Key & Review
        </h2>
        
        {/* Questions List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
          {questions.map((q, idx) => {
            const isCorrect = q.status === 'CORRECT';
            const isMalpractice = q.status === 'MALPRACTICE';
            const isUnattempted = q.status === 'UNATTEMPTED';
            
            let cardBorder = 'var(--border)';
            let headerBg = 'var(--surface)';
            if (isCorrect) {
              cardBorder = 'var(--success)';
              headerBg = 'var(--success-muted)';
            } else if (!isUnattempted) {
              cardBorder = 'var(--danger)';
              headerBg = 'var(--danger-muted)';
            }

            return (
              <Card key={q.question_id} style={{ border: `1px solid ${cardBorder}` }}>
                {/* Question Header */}
                <div style={{ 
                  padding: 'var(--space-4) var(--space-6)', 
                  background: headerBg,
                  borderBottom: `1px solid ${cardBorder}`,
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center',
                  borderTopLeftRadius: 'calc(var(--radius-xl) - 1px)',
                  borderTopRightRadius: 'calc(var(--radius-xl) - 1px)'
                }}>
                  <h3 style={{ fontSize: '14px', fontWeight: 700, color: 'var(--foreground)', margin: 0, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Question {q.question_number}
                  </h3>
                  <span style={{ 
                    fontWeight: 700,
                    fontSize: '14px',
                    color: isCorrect ? 'var(--success)' : (isUnattempted ? 'var(--border-strong)' : 'var(--danger)')
                  }}>
                    {q.earned_marks} / {q.marks} {q.marks === 1 ? 'mark' : 'marks'}
                  </span>
                </div>
                
                <CardContent style={{ padding: 'var(--space-6)' }}>
                  <p style={{ fontSize: '16px', marginBottom: 'var(--space-6)', fontWeight: 500, color: 'var(--foreground)', lineHeight: 1.6 }}>{q.text}</p>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                    {q.options.map((opt, oIdx) => {
                      const isCorrectAnswer = opt === q.correct_answer;
                      const isSelectedAnswer = opt === q.selected_answer;
                      
                      let optBg = 'var(--surface-muted)';
                      let optBorder = 'var(--border)';
                      let optColor = 'var(--foreground)';
                      
                      if (isCorrectAnswer) {
                        optBg = 'var(--success-muted)';
                        optBorder = 'var(--success)';
                        optColor = 'var(--success)';
                      } else if (isSelectedAnswer && !isCorrectAnswer) {
                        optBg = 'var(--danger-muted)';
                        optBorder = 'var(--danger)';
                        optColor = 'var(--danger)';
                      }
                      
                      return (
                        <div 
                          key={oIdx} 
                          style={{ 
                            padding: 'var(--space-3) var(--space-4)', 
                            borderRadius: 'var(--radius-md)',
                            border: `1px solid ${optBorder}`,
                            background: optBg,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 'var(--space-4)'
                          }}
                        >
                          <div style={{ 
                            width: '24px', height: '24px', minWidth: '24px',
                            borderRadius: '50%', 
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            background: isCorrectAnswer ? 'var(--success)' : isSelectedAnswer ? 'var(--danger)' : 'var(--border)',
                            color: (isCorrectAnswer || isSelectedAnswer) ? 'var(--background)' : 'var(--border-strong)',
                            fontSize: '12px',
                            fontWeight: 700
                          }}>
                            {String.fromCharCode(65 + oIdx)}
                          </div>
                          <span style={{ fontWeight: isCorrectAnswer || isSelectedAnswer ? 600 : 400, color: optColor }}>
                            {opt}
                          </span>
                          {isCorrectAnswer && <span style={{ marginLeft: 'auto', fontWeight: 700, fontSize: '12px', color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '4px' }}><MdCheck size={16} /> Correct</span>}
                          {isSelectedAnswer && !isCorrectAnswer && <span style={{ marginLeft: 'auto', fontWeight: 700, fontSize: '12px', color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: '4px' }}><MdClose size={16} /> Your Answer</span>}
                        </div>
                      );
                    })}
                  </div>
                  
                  {isMalpractice && (
                    <div style={{ marginTop: 'var(--space-5)', padding: 'var(--space-4)', background: 'var(--danger-muted)', color: 'var(--danger)', borderRadius: 'var(--radius-md)', border: '1px solid rgba(239, 68, 68, 0.3)', fontSize: '14px', display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                      <MdWarning size={20} />
                      <strong style={{ fontWeight: 700 }}>Note:</strong> No marks awarded due to malpractice violation.
                    </div>
                  )}
                  {isUnattempted && (
                    <div style={{ marginTop: 'var(--space-5)', padding: 'var(--space-4)', background: 'var(--surface-muted)', color: 'var(--text-muted)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', fontSize: '14px', display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                      <MdInfoOutline size={20} />
                      <strong style={{ fontWeight: 700 }}>Note:</strong> Question was not attempted.
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default StudentReport;
