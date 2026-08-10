import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import quizService from '../../services/quizService';
import Loading from '../../components/Loading';
import styles from '../../styles/global.module.css';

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
      } catch (err) {
        setError('Failed to delete question');
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');

    try {
      if (editingId) {
        const updated = await quizService.updateQuestion(quizId, editingId, formData);
        setQuestions(questions.map(q => q.id === editingId ? updated : q));
      } else {
        const created = await quizService.createQuestion(quizId, formData);
        setQuestions([...questions, created]);
      }
      resetForm();
    } catch (err) {
      if (err.response?.status === 422) {
        setError('Validation error. Please check your inputs.');
      } else {
        setError('Failed to save question');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImportFile(file);
    setError('');
    
    try {
      const data = await quizService.previewImportQuestions(quizId, file);
      setImportPreview(data.questions);
      setImportErrors(data.errors || []);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to preview file');
      setImportPreview(null);
      setImportErrors([]);
    }
  };

  const handleImport = async () => {
    if (!importFile) return;
    setImporting(true);
    setError('');
    try {
      const res = await quizService.importQuestions(quizId, importFile);
      const questionsData = await quizService.getQuestions(quizId);
      setQuestions(questionsData);
      
      // Update local quiz question count mapping too
      setQuiz({...quiz, question_count: (quiz.question_count || 0) + res.questions_added});
      
      setShowImport(false);
      setImportFile(null);
      setImportPreview(null);
      setImportErrors([]);
      alert(`Success: ${res.questions_added} questions added.`);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to import questions');
    } finally {
      setImporting(false);
    }
  };

  const downloadTemplate = async (type) => {
    try {
      // Need to use the same api instance to send the auth token
      const response = await quizService.getQuestions(quizId); // dummy check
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
      setError('Failed to download template');
    }
  };

  if (loading) return <Loading />;

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '2rem' }}>
      <button 
        onClick={() => navigate(`/admin/quizzes/${quizId}`)} 
        className={styles.btnOutline}
        style={{ marginBottom: '1.5rem', background: 'transparent', border: 'none', padding: 0 }}
      >
        ← Back to Quiz Details
      </button>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>Questions Manager</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{quiz?.name} <span style={{ opacity: 0.5 }}>({quizId})</span></p>
        </div>
        
        {isPublished ? (
          <div style={{ background: 'var(--pink-bg)', color: '#be185d', padding: '0.5rem 1rem', borderRadius: 'var(--radius-md)', fontWeight: 600, fontSize: '0.85rem' }}>
            🔒 Quiz Published (Questions Locked)
          </div>
        ) : (
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            {!showForm && !showImport && (
              <>
                <button onClick={() => setShowImport(true)} className={styles.btnOutline}>
                  Import CSV / Excel
                </button>
                <button onClick={() => setShowForm(true)} className={styles.btn}>
                  + Add Question
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {error && <div className={styles.alertError} style={{ marginBottom: '1.5rem' }}>{error}</div>}

      {showForm && (
        <div className={styles.card} style={{ marginBottom: '2.5rem', borderLeft: '4px solid var(--dark-ui)', padding: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0 }}>{editingId ? 'Edit Question' : 'Add New Question'}</h3>
            <button type="button" onClick={resetForm} className={styles.btnOutline} style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}>
              Cancel
            </button>
          </div>
          <form onSubmit={handleSubmit}>
            <div className={styles.inputGroup} style={{ marginBottom: '1.5rem' }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Question Text *</label>
              <textarea 
                className={styles.input}
                value={formData.question_text}
                onChange={e => setFormData({...formData, question_text: e.target.value})}
                required
                rows="3"
                style={{ resize: 'vertical' }}
              />
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem', marginBottom: '1.5rem' }}>
              <div className={styles.inputGroup} style={{ marginBottom: 0 }}>
                <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Option A *</label>
                <input 
                  type="text" className={styles.input} required
                  value={formData.options.A}
                  onChange={e => setFormData({...formData, options: {...formData.options, A: e.target.value}})}
                />
              </div>
              <div className={styles.inputGroup} style={{ marginBottom: 0 }}>
                <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Option B *</label>
                <input 
                  type="text" className={styles.input} required
                  value={formData.options.B}
                  onChange={e => setFormData({...formData, options: {...formData.options, B: e.target.value}})}
                />
              </div>
              <div className={styles.inputGroup} style={{ marginBottom: 0 }}>
                <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Option C *</label>
                <input 
                  type="text" className={styles.input} required
                  value={formData.options.C}
                  onChange={e => setFormData({...formData, options: {...formData.options, C: e.target.value}})}
                />
              </div>
              <div className={styles.inputGroup} style={{ marginBottom: 0 }}>
                <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Option D *</label>
                <input 
                  type="text" className={styles.input} required
                  value={formData.options.D}
                  onChange={e => setFormData({...formData, options: {...formData.options, D: e.target.value}})}
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '1.5rem', marginBottom: '2rem', padding: '1.5rem', background: 'var(--canvas)', borderRadius: 'var(--radius-md)' }}>
              <div className={styles.inputGroup} style={{ flex: 1, marginBottom: 0 }}>
                <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Correct Answer *</label>
                <select 
                  className={styles.input}
                  value={formData.correct_answer}
                  onChange={e => setFormData({...formData, correct_answer: e.target.value})}
                  style={{ background: '#fff' }}
                >
                  <option value="A">Option A</option>
                  <option value="B">Option B</option>
                  <option value="C">Option C</option>
                  <option value="D">Option D</option>
                </select>
              </div>
              <div className={styles.inputGroup} style={{ flex: 1, marginBottom: 0 }}>
                <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Marks *</label>
                <input 
                  type="number" className={styles.input} required min="1"
                  value={formData.marks}
                  onChange={e => setFormData({...formData, marks: Number(e.target.value)})}
                  style={{ background: '#fff' }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className={styles.btn} disabled={isSubmitting} style={{ padding: '0.8rem 2rem' }}>
                {isSubmitting ? 'Saving...' : (editingId ? 'Update Question' : 'Save Question')}
              </button>
            </div>
          </form>
        </div>
      )}

      {showImport && !isPublished && (
        <div className={styles.card} style={{ marginBottom: '2.5rem', borderLeft: '4px solid #059669', padding: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0 }}>Bulk Import Questions</h3>
            <button onClick={() => { setShowImport(false); setImportFile(null); setImportPreview(null); setImportErrors([]); setError(''); }} className={styles.btnOutline} style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}>Close</button>
          </div>
          
          <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
            <button onClick={() => downloadTemplate('csv')} className={styles.btnOutline} style={{ fontSize: '0.85rem' }}>
              Download CSV Template
            </button>
            <button onClick={() => downloadTemplate('xlsx')} className={styles.btnOutline} style={{ fontSize: '0.85rem' }}>
              Download Excel Template
            </button>
          </div>
          
          <div style={{ 
            border: '2px dashed var(--border-hover)', 
            padding: '3rem 2rem', 
            textAlign: 'center', 
            borderRadius: 'var(--radius-lg)', 
            marginBottom: '1.5rem', 
            background: 'var(--surface)',
            transition: 'all var(--transition)'
          }}>
            <input 
              type="file" 
              accept=".csv, .xlsx, .xls"
              onChange={handleFileSelect}
              style={{ display: 'none' }}
              id="file-upload"
            />
            <label htmlFor="file-upload" style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'var(--mint-bg)', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', marginBottom: '0.5rem' }}>
                +
              </div>
              <span style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)' }}>Click to select a file</span>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Supported formats: .csv, .xlsx</span>
            </label>
          </div>

          {importFile && (
            <div style={{ padding: '1rem', background: 'var(--canvas)', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              <strong style={{ color: 'var(--text-primary)' }}>Selected file:</strong> {importFile.name}
            </div>
          )}

          {importErrors.length > 0 && (
            <div style={{ background: 'var(--pink-bg)', border: '1px solid rgba(243,141,182,0.4)', color: '#be185d', padding: '1.25rem', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem', maxHeight: '200px', overflowY: 'auto' }}>
              <h4 style={{ margin: '0 0 0.75rem 0', fontSize: '0.95rem', fontWeight: 700 }}>Validation Issues ({importErrors.length}):</h4>
              <ul style={{ margin: 0, paddingLeft: '1.5rem', fontSize: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                {importErrors.map((err, i) => <li key={i}>{err}</li>)}
              </ul>
              <div style={{ marginTop: '1rem', fontSize: '0.85rem', fontWeight: 600 }}>
                Please fix these issues and re-upload the file. No questions will be imported.
              </div>
            </div>
          )}

          {importPreview && importPreview.length > 0 && importErrors.length === 0 && (
            <div>
              <div style={{ background: 'var(--mint-bg)', border: '1px solid rgba(107,224,174,0.4)', color: '#059669', padding: '1rem', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem', fontWeight: 600 }}>
                ✓ {importPreview.length} valid questions ready for import.
              </div>
              <button 
                onClick={handleImport} 
                className={styles.btn} 
                disabled={importing}
                style={{ width: '100%', padding: '0.8rem' }}
              >
                {importing ? 'Importing...' : `Confirm & Import ${importPreview.length} Questions`}
              </button>
            </div>
          )}
        </div>
      )}

      <div>
        {questions.length === 0 && !showForm ? (
          <div className={styles.card} style={{ textAlign: 'center', padding: '4rem 2rem', color: 'var(--text-secondary)' }}>
            <div style={{ fontSize: '2rem', marginBottom: '1rem', opacity: 0.5 }}>📋</div>
            <p style={{ fontSize: '1.1rem', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>No questions added yet</p>
            <p style={{ fontSize: '0.9rem' }}>Add a question manually or import them from a spreadsheet.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '1.25rem' }}>
            {questions.map((q, index) => (
              <div key={q.id} className={styles.card} style={{ padding: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem' }}>
                  <div style={{ fontWeight: 600, fontSize: '1.05rem', color: 'var(--text-primary)', lineHeight: 1.5 }}>
                    <span style={{ color: 'var(--text-muted)', marginRight: '0.5rem' }}>Q{index + 1}.</span>
                    {q.question_text}
                  </div>
                  {!isPublished && (
                    <div style={{ display: 'flex', gap: '0.75rem', marginLeft: '1rem' }}>
                      <button onClick={() => handleEdit(q)} style={{ background: 'var(--canvas)', border: 'none', color: 'var(--text-primary)', cursor: 'pointer', padding: '0.4rem 0.8rem', borderRadius: 'var(--radius-sm)', fontSize: '0.8rem', fontWeight: 600 }}>Edit</button>
                      <button onClick={() => handleDelete(q.id)} style={{ background: 'var(--pink-bg)', border: 'none', color: '#be185d', cursor: 'pointer', padding: '0.4rem 0.8rem', borderRadius: 'var(--radius-sm)', fontSize: '0.8rem', fontWeight: 600 }}>Delete</button>
                    </div>
                  )}
                </div>
                
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1.25rem', color: 'var(--text-secondary)' }}>
                  {['A', 'B', 'C', 'D'].map(opt => {
                    const isCorrect = q.correct_answer === opt;
                    return (
                      <div key={opt} style={{ 
                        padding: '0.75rem 1rem', 
                        background: isCorrect ? 'var(--mint-bg)' : 'var(--surface)', 
                        borderRadius: 'var(--radius-md)', 
                        border: isCorrect ? '1px solid rgba(107,224,174,0.4)' : '1px solid var(--border)',
                        color: isCorrect ? '#059669' : 'inherit',
                        fontWeight: isCorrect ? 600 : 400,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.75rem'
                      }}>
                        <span style={{ fontSize: '0.8rem', fontWeight: 700, color: isCorrect ? '#059669' : 'var(--text-muted)' }}>{opt}</span>
                        {q.options[opt]}
                        {isCorrect && <span style={{ marginLeft: 'auto', fontSize: '0.75rem' }}>✓</span>}
                      </div>
                    );
                  })}
                </div>
                
                <div style={{ display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid var(--border)', paddingTop: '1rem', marginTop: '1rem' }}>
                  <span style={{ background: 'var(--canvas)', padding: '0.3rem 0.8rem', borderRadius: 'var(--radius-pill)', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    {q.marks} {q.marks === 1 ? 'Mark' : 'Marks'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default QuestionManager;
