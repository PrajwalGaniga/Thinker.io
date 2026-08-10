import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import quizService from '../../services/quizService';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState, LoadingState, ErrorState } from '../../components/ui/States';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '../../components/ui/Table';
import { MdLibraryBooks, MdAddBox, MdArrowForward } from 'react-icons/md';

const StatusBadge = ({ status, isActive }) => {
  if (status === 'published') {
    return isActive ? (
      <Badge variant="success">Live</Badge>
    ) : (
      <Badge variant="warning">Paused</Badge>
    );
  }
  return <Badge variant="default">Draft</Badge>;
};

const AdminDashboard = () => {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchQuizzes = async () => {
      try {
        const data = await quizService.getAdminQuizzes();
        setQuizzes(data);
      } catch (err) {
        setError('Failed to load quizzes');
      } finally {
        setLoading(false);
      }
    };
    fetchQuizzes();
  }, []);

  if (loading) return <LoadingState />;
  if (error) return <ErrorState description={error} />;

  const totalQuizzes = quizzes.length;
  const published = quizzes.filter(q => q.status === 'published').length;
  const active = quizzes.filter(q => q.status === 'published' && q.is_active).length;
  const drafts = quizzes.filter(q => q.status === 'draft').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      {/* Metric Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--space-4)' }}>
        {[
          { label: 'Total Quizzes', value: totalQuizzes, color: 'var(--foreground)' },
          { label: 'Published', value: published, color: 'var(--success)' },
          { label: 'Live & Active', value: active, color: 'var(--info)' },
          { label: 'Drafts', value: drafts, color: 'var(--text-muted)' },
        ].map(({ label, value, color }) => (
          <Card key={label}>
            <CardContent style={{ padding: 'var(--space-5)' }}>
              <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-2)' }}>
                {label}
              </div>
              <div style={{ fontSize: '32px', fontWeight: 700, color, lineHeight: 1 }}>
                {value}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quiz List */}
      <Card>
        <div style={{ padding: 'var(--space-5)', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 600, margin: 0 }}>Recent Quizzes</h2>
          <Button variant="outline" size="sm" onClick={() => navigate('/admin/quizzes/create')}>
            <MdAddBox size={16} /> New Quiz
          </Button>
        </div>

        {quizzes.length === 0 ? (
          <EmptyState 
            title="No quizzes yet" 
            description="Create your first quiz to get started." 
            icon={MdLibraryBooks}
            action={<Button onClick={() => navigate('/admin/quizzes/create')}>Create Quiz</Button>}
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Quiz Name</TableHead>
                <TableHead>Subject</TableHead>
                <TableHead>Code</TableHead>
                <TableHead>Questions</TableHead>
                <TableHead>Status</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {quizzes.map((quiz) => (
                <TableRow 
                  key={quiz.id} 
                  style={{ cursor: 'pointer' }}
                  onClick={() => navigate(`/admin/quizzes/${quiz.quiz_id}`)}
                >
                  <TableCell style={{ fontWeight: 500 }}>{quiz.name}</TableCell>
                  <TableCell>{quiz.subject}</TableCell>
                  <TableCell><Badge variant="pixel">{quiz.quiz_id}</Badge></TableCell>
                  <TableCell>{quiz.question_count || 0}</TableCell>
                  <TableCell>
                    <StatusBadge status={quiz.status} isActive={quiz.is_active} />
                  </TableCell>
                  <TableCell style={{ textAlign: 'right' }}>
                    <Button variant="ghost" size="icon">
                      <MdArrowForward size={18} />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
};

export default AdminDashboard;
