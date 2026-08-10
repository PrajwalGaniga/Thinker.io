import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import quizService from '../../services/quizService';
import malpracticeService from '../../services/malpracticeService';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '../../components/ui/Table';
import { LoadingState, ErrorState, EmptyState } from '../../components/ui/States';
import { MdArrowBack, MdSettings, MdBarChart, MdWarning, MdDelete, MdDownload, MdVisibility, MdVisibilityOff } from 'react-icons/md';

const QuizDetails = () => {
  const { quizId } = useParams();
  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [toggling, setToggling] = useState(false);
  
  const [showRestartKey, setShowRestartKey] = useState(false);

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

  if (loading) return <LoadingState />;
  if (!quiz) return <ErrorState description={error || 'Quiz not found'} />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)', maxWidth: '900px', margin: '0 auto' }}>
      <div>
        <Button 
          variant="ghost" 
          onClick={() => navigate('/admin')} 
          style={{ padding: 0, color: 'var(--text-muted)', height: 'auto' }}
        >
          <MdArrowBack style={{ marginRight: 'var(--space-1)' }} /> Back to Dashboard
        </Button>
      </div>

      <div style={{ padding: 'var(--space-6)', background: 'var(--surface)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
        
        {/* Header Section */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--space-6)', paddingBottom: 'var(--space-4)', borderBottom: '1px solid var(--border)' }}>
          <div>
            <h2 style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: 'var(--space-2)' }}>
              {quiz.name}
            </h2>
            <div style={{ display: 'flex', gap: 'var(--space-6)', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-muted)' }}>Quiz ID:</span>
                <span style={{ fontFamily: 'var(--font-pixel)', fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>{quiz.quiz_id}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-muted)' }}>Restart Key:</span>
                <span style={{ fontFamily: 'var(--font-pixel)', fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: showRestartKey ? 'normal' : '4px' }}>
                  {showRestartKey ? quiz.restart_key : '••••••••'}
                </span>
                <button 
                  onClick={() => setShowRestartKey(!showRestartKey)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', alignItems: 'center' }}
                  title={showRestartKey ? "Hide key" : "Show key"}
                >
                  {showRestartKey ? <MdVisibilityOff size={16} /> : <MdVisibility size={16} />}
                </button>
              </div>
            </div>
          </div>
          <Badge variant={quiz.status === 'published' ? (quiz.is_active ? 'success' : 'warning') : quiz.status === 'archived' ? 'default' : 'warning'}>
            {quiz.status === 'published' ? (quiz.is_active ? 'LIVE' : 'PAUSED') : quiz.status.toUpperCase()}
          </Badge>
        </div>

        {error && <div style={{ color: 'var(--danger)', padding: 'var(--space-3)', backgroundColor: 'var(--danger-muted)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)', fontSize: '14px' }}>{error}</div>}

        {/* Metadata Section - Clean Text Based */}
        <div style={{ display: 'grid', gridTemplateColumns: '150px 1fr', gap: 'var(--space-3)', marginBottom: 'var(--space-6)', fontSize: '14px' }}>
          <div style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Subject</div>
          <div style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{quiz.subject}</div>
          
          <div style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Duration</div>
          <div style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{quiz.duration_minutes} minutes</div>
          
          <div style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Pass Mark</div>
          <div style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{quiz.pass_percentage}%</div>
          
          <div style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Questions</div>
          <div style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{quiz.question_count || 0} questions</div>
        </div>

        {quiz.description && (
          <div style={{ marginBottom: 'var(--space-6)' }}>
            <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-2)' }}>Description</div>
            <p style={{ fontSize: '14px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.6 }}>{quiz.description}</p>
          </div>
        )}

        {/* Primary Actions */}
        <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap', alignItems: 'center', paddingTop: 'var(--space-4)', borderTop: '1px solid var(--border)' }}>
          <Button onClick={() => navigate(`/admin/quizzes/${quiz.quiz_id}/questions`)}>
            <MdSettings size={18} style={{ marginRight: 'var(--space-2)' }} /> Manage Questions
          </Button>
          
          {quiz.status === 'draft' && (
            <Button 
              variant="outline" 
              onClick={handlePublish} 
              isLoading={publishing}
              style={{ borderColor: 'var(--success)', color: 'var(--success)' }}
            >
              Publish Quiz
            </Button>
          )}

          {quiz.status === 'published' && (
            <>
              <Button 
                variant={quiz.is_active ? 'outline' : 'primary'}
                onClick={handleToggleStatus}
                isLoading={toggling}
                style={quiz.is_active ? { borderColor: 'var(--warning)', color: 'var(--warning)' } : { backgroundColor: 'var(--success)', borderColor: 'var(--success)' }}
              >
                {quiz.is_active ? 'Pause Exam' : 'Activate Exam'}
              </Button>
              
              <Button 
                variant="outline"
                onClick={handleToggleAnswerKey}
              >
                {quiz.publish_answer_key ? <><MdVisibilityOff size={16} style={{ marginRight: 'var(--space-2)' }} /> Hide Answers from Students</> : <><MdVisibility size={16} style={{ marginRight: 'var(--space-2)' }} /> Publish Answers to Students</>}
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Reporting Section */}
      <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap', alignItems: 'center', marginTop: 'var(--space-4)' }}>
        <Button 
          variant={showReport ? 'primary' : 'outline'}
          onClick={fetchReport} 
          isLoading={loadingReport}
        >
          <MdBarChart size={18} style={{ marginRight: 'var(--space-2)' }} /> {showReport ? 'Hide Report' : 'View Report'}
        </Button>
        
        <Button 
          variant={showMalpractice ? 'primary' : 'outline'}
          onClick={fetchMalpractice} 
          isLoading={loadingMalpractice}
        >
          <MdWarning size={18} style={{ marginRight: 'var(--space-2)' }} /> {showMalpractice ? 'Hide Malpractice' : 'View Malpractice'}
        </Button>

        <Button 
          variant="ghost" 
          onClick={handleDelete} 
          style={{ color: 'var(--danger)', marginLeft: 'auto' }}
        >
          <MdDelete size={18} style={{ marginRight: 'var(--space-1)' }} /> Delete Quiz
        </Button>
      </div>

      {showReport && report && (
        <Card style={{ borderTop: '4px solid var(--info)' }}>
          <CardHeader style={{ display: 'flex', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <CardTitle>Student Report</CardTitle>
            {report.length > 0 && (
              <Button size="sm" onClick={downloadReport}>
                <MdDownload size={16} style={{ marginRight: 'var(--space-2)' }} /> Download Excel
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {report.length === 0 ? (
              <EmptyState 
                title="No Data Available"
                description="There are no completed attempts for this quiz yet."
                icon={MdBarChart}
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Roll No</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Score</TableHead>
                    <TableHead>Percentage</TableHead>
                    <TableHead>Result</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {report.map((r, i) => (
                    <TableRow key={r.attempt_id || i}>
                      <TableCell style={{ color: 'var(--text-secondary)' }}>{r.roll_number}</TableCell>
                      <TableCell style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{r.student_name}</TableCell>
                      <TableCell style={{ color: 'var(--text-secondary)' }}>{r.score} / {r.total_marks}</TableCell>
                      <TableCell style={{ color: 'var(--text-secondary)' }}>{r.percentage.toFixed(1)}%</TableCell>
                      <TableCell>
                        <Badge variant={r.result === 'PASS' ? 'success' : 'danger'}>{r.result}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}
      
      {showMalpractice && malpracticeEvents && (
        <Card style={{ borderTop: '4px solid var(--danger)' }}>
          <CardHeader>
            <CardTitle>Malpractice Events</CardTitle>
          </CardHeader>
          <CardContent>
            {malpracticeEvents.length === 0 ? (
              <EmptyState 
                title="No Malpractice Detected"
                description="This quiz has a clean record."
                icon={MdBarChart}
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student Name</TableHead>
                    <TableHead>Strike</TableHead>
                    <TableHead>Event</TableHead>
                    <TableHead>Question</TableHead>
                    <TableHead>Time</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {malpracticeEvents.map((r, i) => (
                    <TableRow key={r._id || i}>
                      <TableCell style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{r.student_name}</TableCell>
                      <TableCell><Badge variant="danger">{r.strike_number}</Badge></TableCell>
                      <TableCell style={{ color: 'var(--text-secondary)' }}>{r.description}</TableCell>
                      <TableCell style={{ color: 'var(--text-secondary)' }}>Q{r.question_number}</TableCell>
                      <TableCell style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{new Date(r.detected_at).toLocaleString()}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default QuizDetails;
