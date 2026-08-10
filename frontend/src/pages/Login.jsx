import React, { useState, useContext, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import styles from './Auth.module.css';
import { motion } from 'framer-motion';
import logoUrl from '../assets/logo.png';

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
      
      {/* Left side: Login Form */}
      <div className={styles.formContainer}>
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className={styles.formWrapper}
        >
          <motion.img 
            src={logoUrl} 
            alt="Thinker.io Logo" 
            className={styles.logo} 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1, ease: "easeOut" }}
          />
          
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <h1 className={styles.title}>Welcome back.</h1>
            <p className={styles.subtitle}>Continue your learning journey.</p>

            {error && <div className={styles.errorMessage}>{error}</div>}

            <form onSubmit={handleSubmit}>
              <div className={styles.inputGroup}>
                <label className={styles.label}>Email</label>
                <input
                  type="email"
                  name="email"
                  className={styles.input}
                  placeholder="name@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className={styles.inputGroup}>
                <label className={styles.label}>Password</label>
                <input
                  type="password"
                  name="password"
                  className={styles.input}
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className={styles.optionsRow}>
                <label className={styles.checkboxLabel}>
                  <input type="checkbox" />
                  Remember me
                </label>
                <Link to="#" className={styles.forgotLink}>Forgot password?</Link>
              </div>

              <button type="submit" className={styles.authButton} disabled={loading}>
                {loading ? 'SIGNING IN...' : 'SIGN IN'}
              </button>
            </form>

            <div className={styles.footerText}>
              Don't have an account?{' '}
              <Link to="/register" className={styles.footerLink}>
                Create one
              </Link>
            </div>
          </motion.div>
        </motion.div>
      </div>

      {/* Right side: Visual (Japanese Night Sakura) */}
      <div className={styles.authVisual}>
        <div className={styles.visualOverlay}></div>
      </div>
      
    </div>
  );
};

export default Login;
