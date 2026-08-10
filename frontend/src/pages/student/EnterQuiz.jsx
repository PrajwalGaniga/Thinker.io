import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import quizService from '../../services/quizService';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { MdArrowBack, MdRocketLaunch } from 'react-icons/md';

const EnterQuiz = () => {
  const [quizCode, setQuizCode] = useState('');
  const [error, setError] = useState('');
  const [quizDetails, setQuizDetails] = useState(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const navigate = useNavigate();

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!quizCode.trim()) return;
    
    setError('');
    setIsVerifying(true);
    setQuizDetails(null);
    
    try {
      const data = await quizService.verifyQuiz(quizCode.trim());
      setQuizDetails(data);
    } catch (err) {
      if (err.response?.status === 404) {
        setError('Quiz not found. Please check the code and try again.');
      } else if (err.response?.status === 409) {
        setError(err.response.data.detail || 'Quiz is not available currently.');
      } else {
        setError('Failed to verify quiz. Please try again.');
      }
    } finally {
      setIsVerifying(false);
    }
  };

  const handleContinue = () => {
    sessionStorage.setItem('verifiedQuiz', JSON.stringify({
      ...quizDetails,
      quiz_id: quizCode.trim() 
    }));
    navigate('/student/quiz/details');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', maxWidth: '600px', margin: '0 auto', gap: 'var(--space-6)' }}>
      <div style={{ alignSelf: 'flex-start' }}>
        <Button 
          variant="ghost" 
          onClick={() => navigate('/student')} 
          style={{ padding: 0, color: 'var(--text-muted)', height: 'auto' }}
        >
          <MdArrowBack /> Back to Dashboard
        </Button>
      </div>

      <Card style={{ width: '100%', textAlign: 'center', border: '1px solid var(--accent-muted)', background: 'linear-gradient(to bottom, var(--surface), var(--background))' }}>
        <CardContent style={{ padding: 'var(--space-8)' }}>
          <div style={{ display: 'inline-flex', padding: 'var(--space-4)', borderRadius: 'var(--radius-full)', background: 'var(--accent-muted)', marginBottom: 'var(--space-4)' }}>
            <MdRocketLaunch size={32} style={{ color: 'var(--accent)' }} />
          </div>
          
          <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: 'var(--space-2)' }}>Enter Quiz Code</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: 'var(--space-6)' }}>Type the 7-character access code provided by your instructor.</p>
          
          {error && <div style={{ color: 'var(--danger)', padding: 'var(--space-3)', backgroundColor: 'var(--danger-muted)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)', fontSize: '14px', textAlign: 'left' }}>{error}</div>}

          <form onSubmit={handleVerify} style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'center', alignItems: 'flex-start' }}>
            <div style={{ flex: 1, maxWidth: '250px' }}>
              <Input 
                value={quizCode}
                onChange={(e) => setQuizCode(e.target.value)}
                placeholder="e.g. A7K29XZ"
                style={{ textTransform: 'uppercase', letterSpacing: '4px', textAlign: 'center', fontSize: '18px', fontWeight: 'bold', height: '48px' }}
                required
                maxLength={7}
              />
            </div>
            <Button 
              type="submit" 
              isLoading={isVerifying}
              disabled={!quizCode.trim()}
              style={{ height: '48px', padding: '0 var(--space-6)' }}
            >
              Verify Code
            </Button>
          </form>
        </CardContent>
      </Card>

      {quizDetails && (
        <Card style={{ width: '100%', borderTop: '4px solid var(--primary)' }}>
          <CardContent style={{ padding: 'var(--space-6)' }}>
            <div style={{ marginBottom: 'var(--space-6)', paddingBottom: 'var(--space-4)', borderBottom: '1px solid var(--border)' }}>
              <h3 style={{ fontSize: '20px', fontWeight: 700, marginBottom: 'var(--space-2)' }}>
                {quizDetails.name}
              </h3>
              <Badge variant="pixel">{quizCode.trim().toUpperCase()}</Badge>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)', marginBottom: 'var(--space-6)' }}>
              <div style={{ padding: 'var(--space-3)', background: 'var(--surface-muted)', borderRadius: 'var(--radius-md)' }}>
                <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 'var(--space-1)' }}>Subject</div>
                <div style={{ fontWeight: '600' }}>{quizDetails.subject}</div>
              </div>
              <div style={{ padding: 'var(--space-3)', background: 'var(--surface-muted)', borderRadius: 'var(--radius-md)' }}>
                <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 'var(--space-1)' }}>Questions</div>
                <div style={{ fontWeight: '600' }}>{quizDetails.question_count}</div>
              </div>
              <div style={{ padding: 'var(--space-3)', background: 'var(--surface-muted)', borderRadius: 'var(--radius-md)' }}>
                <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 'var(--space-1)' }}>Duration</div>
                <div style={{ fontWeight: '600' }}>{quizDetails.duration_minutes} min</div>
              </div>
              <div style={{ padding: 'var(--space-3)', background: 'var(--surface-muted)', borderRadius: 'var(--radius-md)' }}>
                <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 'var(--space-1)' }}>Pass Mark</div>
                <div style={{ fontWeight: '600' }}>{quizDetails.pass_percentage}%</div>
              </div>
            </div>
            
            {quizDetails.description && (
              <div style={{ marginBottom: 'var(--space-6)', padding: 'var(--space-4)', backgroundColor: 'var(--surface-muted)', borderRadius: 'var(--radius-md)' }}>
                <h4 style={{ fontSize: '13px', fontWeight: 700, marginBottom: 'var(--space-2)' }}>Description</h4>
                <p style={{ fontSize: '14px', color: 'var(--text-muted)', margin: 0 }}>{quizDetails.description}</p>
              </div>
            )}

            <Button 
              onClick={handleContinue} 
              style={{ width: '100%', height: '48px', fontSize: '16px' }}
            >
              Continue to Details
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default EnterQuiz;
