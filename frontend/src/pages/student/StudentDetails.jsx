import React, { useState, useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import attemptService from '../../services/attemptService';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { MdArrowBack, MdInfoOutline } from 'react-icons/md';

const StudentDetails = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [quizDetails, setQuizDetails] = useState(null);
  
  const [formData, setFormData] = useState({
    roll_number: '',
    class_name: '',
    college_name: '',
    department: '',
    section: '',
    trainer_name: ''
  });
  
  const [error, setError] = useState('');
  const [isStarting, setIsStarting] = useState(false);

  useEffect(() => {
    const storedQuiz = sessionStorage.getItem('verifiedQuiz');
    if (!storedQuiz) {
      navigate('/student/quiz');
      return;
    }
    setQuizDetails(JSON.parse(storedQuiz));
  }, [navigate]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleStartExam = async (e) => {
    e.preventDefault();
    setError('');
    setIsStarting(true);
    
    try {
      const data = await attemptService.startAttempt(quizDetails.quiz_id, formData);
      sessionStorage.removeItem('verifiedQuiz');
      navigate(`/student/exam/${data.attempt_id}`);
    } catch (err) {
      if (err.response?.status === 409) {
        setError(err.response.data.detail || 'You have already attempted this quiz.');
      } else if (err.response?.status === 422) {
        setError('Please check your inputs and ensure required fields are filled.');
      } else {
        setError('Failed to start the exam. Please try again.');
      }
      setIsStarting(false);
    }
  };

  if (!quizDetails) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', maxWidth: '600px', margin: '0 auto', gap: 'var(--space-6)' }}>
      <div style={{ alignSelf: 'flex-start' }}>
        <Button 
          variant="ghost" 
          onClick={() => navigate('/student/quiz')} 
          style={{ padding: 0, color: 'var(--text-muted)', height: 'auto' }}
        >
          <MdArrowBack /> Back to Quiz Verification
        </Button>
      </div>

      <Card style={{ width: '100%', borderTop: '4px solid var(--accent)' }}>
        <CardContent style={{ padding: 'var(--space-6)' }}>
          <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: 'var(--space-1)' }}>Student Details</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: 'var(--space-6)' }}>Please confirm your details before starting the exam.</p>
          
          {error && <div style={{ color: 'var(--danger)', padding: 'var(--space-3)', backgroundColor: 'var(--danger-muted)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)', fontSize: '14px' }}>{error}</div>}

          <div style={{ backgroundColor: 'var(--surface-muted)', padding: 'var(--space-4)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-6)', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', marginBottom: 'var(--space-2)' }}>
              <div style={{ width: '100px', color: 'var(--text-muted)', fontWeight: '600', fontSize: '14px' }}>Name:</div>
              <div style={{ fontWeight: '500', fontSize: '14px' }}>{user?.name}</div>
            </div>
            <div style={{ display: 'flex' }}>
              <div style={{ width: '100px', color: 'var(--text-muted)', fontWeight: '600', fontSize: '14px' }}>Email:</div>
              <div style={{ fontWeight: '500', fontSize: '14px' }}>{user?.email}</div>
            </div>
          </div>

          <form onSubmit={handleStartExam} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <Input 
              label="Roll Number *"
              name="roll_number"
              placeholder="Enter your roll number"
              value={formData.roll_number}
              onChange={handleChange}
              required 
            />
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
              <Input 
                label="Class *"
                name="class_name"
                placeholder="e.g. CSE-A"
                value={formData.class_name}
                onChange={handleChange}
                required 
              />
              <Input 
                label="College Name *"
                name="college_name"
                placeholder="Enter your college name"
                value={formData.college_name}
                onChange={handleChange}
                required 
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
              <Input 
                label="Department"
                name="department"
                placeholder="e.g. Computer Science (optional)"
                value={formData.department}
                onChange={handleChange}
              />
              <Input 
                label="Section"
                name="section"
                placeholder="e.g. A (optional)"
                value={formData.section}
                onChange={handleChange}
              />
            </div>
            
            <Input 
              label="Trainer / Test Given By"
              name="trainer_name"
              placeholder="Enter trainer or test name (optional)"
              value={formData.trainer_name}
              onChange={handleChange}
            />

            <div style={{ display: 'flex', gap: 'var(--space-3)', padding: 'var(--space-4)', backgroundColor: 'var(--info-muted)', border: '1px solid rgba(59, 130, 246, 0.3)', borderRadius: 'var(--radius-md)', margin: 'var(--space-4) 0', color: 'var(--info)' }}>
              <MdInfoOutline size={20} style={{ flexShrink: 0 }} />
              <div style={{ fontSize: '13px', lineHeight: 1.5 }}>
                <strong style={{ fontWeight: 700 }}>Important:</strong> Once you click Start Exam, the timer will begin. You cannot pause or restart the exam. Full screen and anti-cheat tracking will be active.
              </div>
            </div>

            <Button 
              type="submit" 
              isLoading={isStarting}
              style={{ width: '100%', height: '48px', fontSize: '16px' }}
            >
              Start Exam
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default StudentDetails;
