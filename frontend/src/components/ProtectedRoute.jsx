import React, { useContext } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import Loading from './Loading';

const ProtectedRoute = ({ requireRole }) => {
  const { user, loading } = useContext(AuthContext);

  if (loading) {
    return <Loading />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (requireRole) {
    if (requireRole === 'admin' && (user.role !== 'admin' && user.role !== 'superadmin')) {
      return <Navigate to="/" replace />;
    }
    if (requireRole === 'superadmin' && user.role !== 'superadmin') {
      return <Navigate to="/" replace />;
    }
    if (requireRole === 'student' && user.role !== 'student') {
      return <Navigate to="/" replace />;
    }
  }

  return <Outlet />;
};

export default ProtectedRoute;
