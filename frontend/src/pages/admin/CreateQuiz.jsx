import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import quizService from '../../services/quizService';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { MdArrowBack } from 'react-icons/md';

const CreateQuiz = () => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    subject: '',
    duration_minutes: 60,
    pass_percentage: 40
  });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'number' ? Number(value) : value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    
    try {
      const quiz = await quizService.createQuiz(formData);
      navigate(`/admin/quizzes/${quiz.quiz_id}/questions`);
    } catch (err) {
      if (err.response?.status === 422) {
        setError('Validation error. Please check your inputs.');
      } else {
        setError('Failed to create quiz');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
      <div>
        <Button 
          variant="ghost" 
          onClick={() => navigate('/admin')} 
          style={{ padding: 0, color: 'var(--text-muted)', height: 'auto' }}
        >
          <MdArrowBack /> Back to Dashboard
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle style={{ fontSize: '24px' }}>Create Quiz</CardTitle>
          <CardDescription>Set up a new assessment for your students.</CardDescription>
        </CardHeader>
        
        <CardContent>
          {error && <div style={{ color: 'var(--danger)', padding: 'var(--space-3)', backgroundColor: 'var(--danger-muted)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)', fontSize: '14px' }}>{error}</div>}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
              <label style={{ fontSize: '14px', fontWeight: 600 }}>Quiz Name *</label>
              <Input 
                type="text" 
                name="name" 
                value={formData.name} 
                onChange={handleChange} 
                required 
                placeholder="e.g. Midterm Examination"
              />
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
              <label style={{ fontSize: '14px', fontWeight: 600 }}>Description</label>
              <textarea 
                name="description" 
                value={formData.description} 
                onChange={handleChange}
                rows="3"
                style={{ 
                  width: '100%', 
                  borderRadius: 'var(--radius-md)', 
                  border: '1px solid var(--border)', 
                  padding: 'var(--space-3)', 
                  fontFamily: 'var(--font-sans)', 
                  fontSize: '14px',
                  resize: 'vertical' 
                }}
                placeholder="Brief instructions or summary of the quiz..."
              />
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
              <label style={{ fontSize: '14px', fontWeight: 600 }}>Subject *</label>
              <Input 
                type="text" 
                name="subject" 
                value={formData.subject} 
                onChange={handleChange} 
                required 
                placeholder="e.g. Computer Networks"
              />
            </div>
            
            <div style={{ display: 'flex', gap: 'var(--space-4)', padding: 'var(--space-4)', background: 'var(--surface-muted)', borderRadius: 'var(--radius-md)' }}>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
                <label style={{ fontSize: '14px', fontWeight: 600 }}>Duration (minutes) *</label>
                <Input 
                  type="number" 
                  name="duration_minutes" 
                  value={formData.duration_minutes} 
                  onChange={handleChange} 
                  min="1" 
                  max="300"
                  required 
                />
              </div>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
                <label style={{ fontSize: '14px', fontWeight: 600 }}>Pass Percentage (%) *</label>
                <Input 
                  type="number" 
                  name="pass_percentage" 
                  value={formData.pass_percentage} 
                  onChange={handleChange} 
                  min="0" 
                  max="100"
                  required 
                />
              </div>
            </div>
            
            <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 'var(--space-4)' }}>
              <Button 
                type="submit" 
                isLoading={isSubmitting}
              >
                Create Quiz
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default CreateQuiz;
