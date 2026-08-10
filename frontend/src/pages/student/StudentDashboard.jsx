import React, { useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import attemptService from '../../services/attemptService';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '../../components/ui/Table';
import { EmptyState, LoadingState } from '../../components/ui/States';
import { MdLibraryBooks, MdRocketLaunch, MdArrowForward } from 'react-icons/md';

const StudentDashboard = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const data = await attemptService.getHistory();
        setHistory(data);
      } catch (err) {
        console.error("Failed to load history", err);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  const passed = history.filter(a => a.result === 'PASS').length;
  const avgPct = history.length > 0
    ? (history.reduce((sum, a) => sum + a.percentage, 0) / history.length).toFixed(1)
    : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      {/* Stats + CTA Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--space-4)' }}>
        {[
          { label: 'Exams Taken', value: history.length, color: 'var(--foreground)' },
          { label: 'Passed', value: passed, color: 'var(--success)' },
          { label: 'Avg Score', value: avgPct ? `${avgPct}%` : '—', color: 'var(--info)' },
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

        {/* Action Card */}
        <Card 
          style={{ 
            background: 'linear-gradient(135deg, var(--foreground), var(--background))', 
            border: '1px solid var(--border)',
            cursor: 'pointer',
            transition: 'transform var(--transition-fast)'
          }}
          onClick={() => navigate('/student/quiz')}
          onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
          onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
        >
          <CardContent style={{ padding: 'var(--space-5)', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'flex-start' }}>
            <MdRocketLaunch size={24} style={{ color: 'var(--accent)', marginBottom: 'var(--space-2)' }} />
            <h3 style={{ fontSize: '20px', fontWeight: 700, color: 'var(--background)', marginBottom: 'var(--space-1)' }}>Start Exam</h3>
            <p style={{ fontSize: '13px', color: 'rgba(255, 255, 255, 0.7)', marginBottom: 'var(--space-4)', margin: 0 }}>Enter a unique code to begin.</p>
            <Button variant="outline" size="sm" style={{ color: 'var(--background)', borderColor: 'rgba(255,255,255,0.2)', backgroundColor: 'rgba(255,255,255,0.1)', backdropFilter: 'blur(4px)' }}>
              Enter Code <MdArrowForward style={{ marginLeft: 'var(--space-2)' }} />
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* History Table */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        
        <CardContent style={{ padding: 0 }}>
          {loading ? (
            <LoadingState />
          ) : history.length === 0 ? (
            <div style={{ padding: 'var(--space-8)' }}>
              <EmptyState 
                title="No exams taken yet" 
                description="Start with 'Enter Quiz' above." 
                icon={MdLibraryBooks} 
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Quiz</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Score</TableHead>
                  <TableHead>Result</TableHead>
                  <TableHead style={{ textAlign: 'right' }}></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {history.map((att) => (
                  <TableRow key={att.attempt_id}>
                    <TableCell style={{ fontWeight: 600 }}>{att.quiz_name}</TableCell>
                    <TableCell>{att.subject}</TableCell>
                    <TableCell>{new Date(att.submitted_at).toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' })}</TableCell>
                    <TableCell>
                      {att.score} / {att.total_marks} <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>({att.percentage.toFixed(1)}%)</span>
                    </TableCell>
                    <TableCell>
                      <Badge variant={att.result === 'PASS' ? 'success' : 'danger'}>
                        {att.result === 'PASS' ? 'Pass' : 'Fail'}
                      </Badge>
                    </TableCell>
                    <TableCell style={{ textAlign: 'right' }}>
                      {att.publish_answer_key ? (
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => navigate(`/student/report/${att.attempt_id}`)}
                        >
                          View Report
                        </Button>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Not available</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default StudentDashboard;
