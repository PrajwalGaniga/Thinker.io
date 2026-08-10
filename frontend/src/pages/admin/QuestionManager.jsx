import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import quizService from '../../services/quizService';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Badge } from '../../components/ui/Badge';
import { LoadingState, ErrorState, EmptyState } from '../../components/ui/States';
import { FileDropzone } from '../../components/ui/FileDropzone';
import { toast } from 'sonner';
import { MdArrowBack, MdAdd, MdUploadFile, MdDownload, MdEdit, MdDelete, MdCheck, MdListAlt, MdLock } from 'react-icons/md';

const QuestionManager = () => {
  const { quizId } = useParams();
  const [questions, setQuestions] = useState([]);
  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    question_text: '',
    options: { A: '', B: '', C: '', D: '' },
    correct_answer: 'A',
    marks: 1
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Import state
  const [showImport, setShowImport] = useState(false);
  const [importFile, setImportFile] = useState(null);
  const [importPreview, setImportPreview] = useState(null);
  const [importErrors, setImportErrors] = useState([]);
  const [importing, setImporting] = useState(false);

  const isPublished = quiz?.status === 'published';

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [quizData, questionsData] = await Promise.all([
          quizService.getQuiz(quizId),
          quizService.getQuestions(quizId)
        ]);
        setQuiz(quizData);
        setQuestions(questionsData);
      } catch (err) {
        setError('Failed to load questions');
        toast.error('Failed to load questions');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [quizId]);

  const resetForm = () => {
    setFormData({
      question_text: '',
      options: { A: '', B: '', C: '', D: '' },
      correct_answer: 'A',
      marks: 1
    });
    setEditingId(null);
    setShowForm(false);
  };

  const handleEdit = (q) => {
    setFormData({
      question_text: q.question_text,
      options: { ...q.options },
      correct_answer: q.correct_answer,
      marks: q.marks
    });
    setEditingId(q.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this question?')) {
      try {
        await quizService.deleteQuestion(quizId, id);
        setQuestions(questions.filter(q => q.id !== id));
        toast.success('Question deleted successfully');
      } catch (err) {
        toast.error('Failed to delete question');
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (editingId) {
        const updated = await quizService.updateQuestion(quizId, editingId, formData);
        setQuestions(questions.map(q => q.id === editingId ? updated : q));
        toast.success('Question updated successfully');
      } else {
        const created = await quizService.createQuestion(quizId, formData);
        setQuestions([...questions, created]);
        toast.success('Question added successfully');
      }
      resetForm();
    } catch (err) {
      if (err.response?.status === 422) {
        toast.error('Validation error. Please check your inputs.');
      } else {
        toast.error('Failed to save question');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFileSelect = async (file) => {
    if (!file) return;
    setImportFile(file);
    
    try {
      const data = await quizService.previewImportQuestions(quizId, file);
      setImportPreview(data.questions);
      setImportErrors(data.errors || []);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to preview file');
      setImportPreview(null);
      setImportErrors([]);
    }
  };

  const handleImport = async () => {
    if (!importFile) return;
    setImporting(true);
    try {
      const res = await quizService.importQuestions(quizId, importFile);
      const questionsData = await quizService.getQuestions(quizId);
      setQuestions(questionsData);
      
      setQuiz({...quiz, question_count: (quiz.question_count || 0) + res.questions_added});
      
      setShowImport(false);
      setImportFile(null);
      setImportPreview(null);
      setImportErrors([]);
      toast.success(`Success: ${res.questions_added} questions added.`);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to import questions');
    } finally {
      setImporting(false);
    }
  };

  const downloadTemplate = async (type) => {
    try {
      await quizService.getQuestions(quizId); // dummy check for auth
      const api = (await import('../../services/api')).default;
      const res = await api.get(`/admin/question-template/${type}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `question_template.${type}`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
    } catch (err) {
      toast.error('Failed to download template');
    }
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState description={error} />;

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      <div>
        <Button 
          variant="ghost" 
          onClick={() => navigate(`/admin/quizzes/${quizId}`)} 
          style={{ padding: 0, color: 'var(--text-muted)', height: 'auto' }}
        >
          <MdArrowBack /> Back to Quiz Details
        </Button>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: '24px', fontWeight: 700, margin: 0, marginBottom: 'var(--space-1)' }}>Questions Manager</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', margin: 0 }}>
            {quiz?.name} <Badge variant="pixel" style={{ marginLeft: 'var(--space-2)' }}>{quizId}</Badge>
          </p>
        </div>
        
        {isPublished ? (
          <Badge variant="danger" style={{ padding: 'var(--space-2) var(--space-4)', fontSize: '14px' }}>
            <MdLock style={{ marginRight: 'var(--space-1)' }} /> Quiz Published (Questions Locked)
          </Badge>
        ) : (
          <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
            {!showForm && !showImport && (
              <>
                <Button variant="outline" onClick={() => setShowImport(true)}>
                  <MdUploadFile size={18} /> Import CSV / Excel
                </Button>
                <Button onClick={() => setShowForm(true)}>
                  <MdAdd size={18} /> Add Question
                </Button>
              </>
            )}
          </div>
        )}
      </div>

      {showForm && (
        <Card style={{ borderTop: '4px solid var(--primary)' }}>
          <CardHeader style={{ display: 'flex', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <CardTitle>{editingId ? 'Edit Question' : 'Add New Question'}</CardTitle>
            <Button variant="ghost" onClick={resetForm} size="sm">Cancel</Button>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
                <label style={{ fontSize: '14px', fontWeight: 600 }}>Question Text *</label>
                <textarea 
                  className="input"
                  value={formData.question_text}
                  onChange={e => setFormData({...formData, question_text: e.target.value})}
                  required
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
                />
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
                <Input 
                  label="Option A *" required
                  value={formData.options.A}
                  onChange={e => setFormData({...formData, options: {...formData.options, A: e.target.value}})}
                />
                <Input 
                  label="Option B *" required
                  value={formData.options.B}
                  onChange={e => setFormData({...formData, options: {...formData.options, B: e.target.value}})}
                />
                <Input 
                  label="Option C *" required
                  value={formData.options.C}
                  onChange={e => setFormData({...formData, options: {...formData.options, C: e.target.value}})}
                />
                <Input 
                  label="Option D *" required
                  value={formData.options.D}
                  onChange={e => setFormData({...formData, options: {...formData.options, D: e.target.value}})}
                />
              </div>

              <div style={{ display: 'flex', gap: 'var(--space-4)', padding: 'var(--space-4)', background: 'var(--surface-muted)', borderRadius: 'var(--radius-md)' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '14px', fontWeight: 600, display: 'block', marginBottom: 'var(--space-1)' }}>Correct Answer *</label>
                  <Select 
                    value={formData.correct_answer}
                    onChange={e => setFormData({...formData, correct_answer: e.target.value})}
                    options={[
                      { value: 'A', label: 'Option A' },
                      { value: 'B', label: 'Option B' },
                      { value: 'C', label: 'Option C' },
                      { value: 'D', label: 'Option D' },
                    ]}
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '14px', fontWeight: 600, display: 'block', marginBottom: 'var(--space-1)' }}>Marks *</label>
                  <Input 
                    type="number" required min="1"
                    value={formData.marks}
                    onChange={e => setFormData({...formData, marks: Number(e.target.value)})}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 'var(--space-2)' }}>
                <Button type="submit" isLoading={isSubmitting}>
                  {editingId ? 'Update Question' : 'Save Question'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {showImport && !isPublished && (
        <Card style={{ borderTop: '4px solid var(--success)' }}>
          <CardHeader style={{ display: 'flex', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <CardTitle>Bulk Import Questions</CardTitle>
            <Button variant="ghost" onClick={() => { setShowImport(false); setImportFile(null); setImportPreview(null); setImportErrors([]); }} size="sm">Close</Button>
          </CardHeader>
          <CardContent>
            <div style={{ display: 'flex', gap: 'var(--space-3)', marginBottom: 'var(--space-5)' }}>
              <Button variant="outline" size="sm" onClick={() => downloadTemplate('csv')}>
                <MdDownload size={16} /> Download CSV Template
              </Button>
              <Button variant="outline" size="sm" onClick={() => downloadTemplate('xlsx')}>
                <MdDownload size={16} /> Download Excel Template
              </Button>
            </div>
            
            <div style={{ marginBottom: 'var(--space-5)' }}>
              <FileDropzone onFileSelect={handleFileSelect} />
            </div>

            {importFile && (
              <div style={{ padding: 'var(--space-3)', background: 'var(--surface-muted)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-5)', fontSize: '14px' }}>
                <strong>Selected file:</strong> {importFile.name}
              </div>
            )}

            {importErrors.length > 0 && (
              <div style={{ background: 'var(--danger-muted)', border: '1px solid var(--danger)', color: 'var(--danger)', padding: 'var(--space-4)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-5)' }}>
                <h4 style={{ margin: '0 0 var(--space-2) 0', fontSize: '14px', fontWeight: 700 }}>Validation Issues ({importErrors.length}):</h4>
                <ul style={{ margin: 0, paddingLeft: 'var(--space-4)', fontSize: '13px', display: 'flex', flexDirection: 'column', gap: '4px', maxHeight: '200px', overflowY: 'auto' }}>
                  {importErrors.map((err, i) => <li key={i}>{err}</li>)}
                </ul>
                <div style={{ marginTop: 'var(--space-3)', fontSize: '13px', fontWeight: 600 }}>
                  Please fix these issues and re-upload the file. No questions will be imported.
                </div>
              </div>
            )}

            {importPreview && importPreview.length > 0 && importErrors.length === 0 && (
              <div>
                <div style={{ background: 'var(--success-muted)', border: '1px solid var(--success)', color: 'var(--success)', padding: 'var(--space-3)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)', fontWeight: 600, fontSize: '14px' }}>
                  ✓ {importPreview.length} valid questions ready for import.
                </div>
                <Button 
                  onClick={handleImport} 
                  isLoading={importing}
                  style={{ width: '100%' }}
                >
                  Confirm & Import {importPreview.length} Questions
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <div>
        {questions.length === 0 && !showForm ? (
          <EmptyState 
            title="No questions added yet"
            description="Add a question manually or import them from a spreadsheet."
            icon={MdListAlt}
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            {questions.map((q, index) => (
              <Card key={q.id}>
                <CardContent style={{ padding: 'var(--space-5)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--space-4)' }}>
                    <div style={{ fontWeight: 600, fontSize: '16px', color: 'var(--foreground)', lineHeight: 1.5 }}>
                      <span style={{ color: 'var(--text-muted)', marginRight: 'var(--space-2)' }}>Q{index + 1}.</span>
                      {q.question_text}
                    </div>
                    {!isPublished && (
                      <div style={{ display: 'flex', gap: 'var(--space-2)', marginLeft: 'var(--space-4)' }}>
                        <Button variant="secondary" size="sm" onClick={() => handleEdit(q)}>
                          <MdEdit size={16} /> Edit
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(q.id)} style={{ color: 'var(--danger)' }}>
                          <MdDelete size={16} />
                        </Button>
                      </div>
                    )}
                  </div>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
                    {['A', 'B', 'C', 'D'].map(opt => {
                      const isCorrect = q.correct_answer === opt;
                      return (
                        <div key={opt} style={{ 
                          padding: 'var(--space-3)', 
                          background: isCorrect ? 'var(--success-muted)' : 'var(--surface)', 
                          borderRadius: 'var(--radius-md)', 
                          border: isCorrect ? '1px solid var(--success)' : '1px solid var(--border)',
                          color: isCorrect ? 'var(--success)' : 'var(--foreground)',
                          fontWeight: isCorrect ? 600 : 400,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 'var(--space-3)'
                        }}>
                          <span style={{ fontSize: '13px', fontWeight: 700, color: isCorrect ? 'var(--success)' : 'var(--border-strong)' }}>{opt}</span>
                          <span style={{ fontSize: '14px' }}>{q.options[opt]}</span>
                          {isCorrect && <MdCheck style={{ marginLeft: 'auto' }} />}
                        </div>
                      );
                    })}
                  </div>
                  
                  <div style={{ display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid var(--border)', paddingTop: 'var(--space-3)' }}>
                    <Badge variant="default">
                      {q.marks} {q.marks === 1 ? 'Mark' : 'Marks'}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default QuestionManager;
