import React, { useState, useContext, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import styles from './Auth.module.css';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardContent } from '../components/ui/Card';
import { motion } from 'framer-motion';

const Login = () => {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, user } = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      if (user.role === 'superadmin') navigate('/superadmin');
      else if (user.role === 'admin') navigate('/admin');
      else navigate('/student');
    }
  }, [user, navigate]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const userData = await login({ 
        email: formData.email, 
        password: formData.password
      });
      
      if (userData.role === 'superadmin') {
        navigate('/superadmin');
      } else if (userData.role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/student');
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.splitLayout}>
      
      {/* Left side: AI Visual */}
      <div className={styles.authVisual}>
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          style={{ position: 'relative', zIndex: 2, textAlign: 'center', maxWidth: '400px' }}
        >
          <div style={{
            width: '120px', height: '120px', 
            borderRadius: '50%', 
            background: 'radial-gradient(circle at top left, var(--accent), var(--foreground))', 
            margin: '0 auto 2rem',
            boxShadow: '0 0 40px rgba(199, 243, 107, 0.2), inset 0 0 20px rgba(255,255,255,0.1)',
            border: '2px solid rgba(255,255,255,0.1)'
          }}></div>
          <div className={styles.glassPanel}>
            <h2>Next-gen Assessment</h2>
            <p>Powered by deep analytics and an intuitive UI to elevate your learning experience.</p>
          </div>
        </motion.div>
      </div>

      {/* Right side: Login Form */}
      <div className={styles.formContainer}>
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className={styles.formWrapper}
        >
          <div className={styles.header}>
            <div className={styles.logo}>T</div>
            <h1 className={styles.title}>Welcome back</h1>
            <p className={styles.subtitle}>Enter your details to access your dashboard.</p>
          </div>

          <Card>
            <CardContent style={{ paddingTop: 'var(--space-5)' }}>
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                <Input
                  type="email"
                  name="email"
                  placeholder="name@company.com"
                  value={formData.email}
                  onChange={handleChange}
                  error={error && " "}
                  required
                />

                <Input
                  type="password"
                  name="password"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={handleChange}
                  error={error}
                  required
                />

                <Button type="submit" isLoading={loading} style={{ width: '100%', marginTop: 'var(--space-2)' }}>
                  Sign in
                </Button>
              </form>
            </CardContent>
          </Card>

          <div className={styles.footerText}>
            Don't have an account?{' '}
            <Link to="/register" className={styles.footerLink}>
              Register here
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Login;
