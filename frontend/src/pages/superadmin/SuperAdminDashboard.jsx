import React, { useState, useEffect } from 'react';
import superAdminService from '../../services/superAdminService';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '../../components/ui/Table';
import { Modal } from '../../components/ui/Modal';
import { LoadingState, ErrorState, EmptyState } from '../../components/ui/States';
import { toast } from 'sonner';
import { MdAdd, MdDelete, MdAdminPanelSettings } from 'react-icons/md';

const SuperAdminDashboard = () => {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchAdmins();
  }, []);

  const fetchAdmins = async () => {
    try {
      const data = await superAdminService.getAdmins();
      setAdmins(data);
    } catch (err) {
      setError('Failed to fetch admins.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      await superAdminService.createAdmin(formData);
      setShowModal(false);
      setFormData({ name: '', email: '', password: '' });
      fetchAdmins();
      toast.success('Admin created successfully');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to create admin.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteAdmin = async (adminId) => {
    if (window.confirm('Are you sure you want to delete this admin?')) {
      try {
        await superAdminService.deleteAdmin(adminId);
        fetchAdmins();
        toast.success('Admin deleted successfully');
      } catch (err) {
        toast.error('Failed to delete admin.');
      }
    }
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState description={error} />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: '24px', fontWeight: 700, margin: 0 }}>Super Admin Dashboard</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', margin: 0, marginTop: 'var(--space-1)' }}>Manage platform administrators</p>
        </div>
        <Button onClick={() => setShowModal(true)}>
          <MdAdd size={18} /> Create New Admin
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Administrators</CardTitle>
        </CardHeader>
        <CardContent style={{ padding: 0 }}>
          {admins.length === 0 ? (
            <div style={{ padding: 'var(--space-6)' }}>
              <EmptyState 
                title="No admins found" 
                description="There are currently no admins on the platform." 
                icon={MdAdminPanelSettings} 
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead style={{ textAlign: 'right' }}>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {admins.map((admin) => (
                  <TableRow key={admin.id}>
                    <TableCell style={{ fontWeight: 600 }}>{admin.name}</TableCell>
                    <TableCell>{admin.email}</TableCell>
                    <TableCell>
                      <Badge variant={admin.is_active ? 'success' : 'danger'}>
                        {admin.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell style={{ textAlign: 'right' }}>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => handleDeleteAdmin(admin.id)}
                        style={{ color: 'var(--danger)' }}
                      >
                        <MdDelete size={16} />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Modal 
        isOpen={showModal} 
        onClose={() => setShowModal(false)}
        title="Create Admin"
        description="Add a new administrator to the platform."
      >
        <form onSubmit={handleCreateAdmin} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)', marginTop: 'var(--space-4)' }}>
          <Input 
            label="Admin Name"
            value={formData.name}
            onChange={(e) => setFormData({...formData, name: e.target.value})}
            required 
          />
          <Input 
            label="Email Address"
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({...formData, email: e.target.value})}
            required 
          />
          <Input 
            label="Password"
            type="password"
            value={formData.password}
            onChange={(e) => setFormData({...formData, password: e.target.value})}
            required 
          />
          <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'flex-end', marginTop: 'var(--space-2)' }}>
            <Button type="button" variant="outline" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button type="submit" isLoading={isSubmitting}>Create Admin</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default SuperAdminDashboard;
