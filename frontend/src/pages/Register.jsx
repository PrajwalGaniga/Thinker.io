import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import authService from '../services/authService';
import styles from './Auth.module.css';
import { motion, AnimatePresence } from 'framer-motion';
import { MdCheckCircle } from 'react-icons/md';
import logoUrl from '../assets/logo.png';

const Register = () => {
  const [formData, setFormData] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      return setError("Passwords do not match");
    }

    if (formData.password.length < 8) {
      return setError("Password must be at least 8 characters");
    }

    setIsSubmitting(true);
    try {
      await authService.register({
        name: formData.name,
        email: formData.email,
        password: formData.password
      });
      setSuccess(true);
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      if (err.response?.status === 409) {
        setError('Email already registered');
      } else if (err.response?.status === 422) {
        setError('Validation error. Please check your inputs.');
      } else {
        setError('Unable to connect to the server');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.splitLayout}>
      
      {/* Left side: Form */}
      <div className={styles.formContainer}>
        <AnimatePresence mode="wait">
          {success ? (
            <motion.div 
              key="success"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className={styles.formWrapper}
              style={{ textAlign: 'center' }}
            >
              <MdCheckCircle size={64} style={{ color: 'var(--success)', margin: '0 auto var(--space-4)' }} />
              <h1 className={styles.title} style={{ fontSize: '2.5rem' }}>Registration successful</h1>
              <p className={styles.subtitle}>Redirecting you to login...</p>
            </motion.div>
          ) : (
            <motion.div 
              key="form"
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
                <h1 className={styles.title}>Join Thinker.io.</h1>
                <p className={styles.subtitle}>Create your account to start taking exams.</p>

                {error && <div className={styles.errorMessage}>{error}</div>}

                <form onSubmit={handleSubmit}>
                  <div className={styles.inputGroup} style={{ marginBottom: 'var(--space-3)' }}>
                    <label className={styles.label}>Full name</label>
                    <input
                      type="text"
                      name="name"
                      className={styles.input}
                      placeholder="John Doe"
                      value={formData.name}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className={styles.inputGroup} style={{ marginBottom: 'var(--space-3)' }}>
                    <label className={styles.label}>Email address</label>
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

                  <div className={styles.inputGroup} style={{ marginBottom: 'var(--space-3)' }}>
                    <label className={styles.label}>Password</label>
                    <input
                      type="password"
                      name="password"
                      className={styles.input}
                      placeholder="Min 8 characters"
                      value={formData.password}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className={styles.inputGroup} style={{ marginBottom: 'var(--space-5)' }}>
                    <label className={styles.label}>Confirm password</label>
                    <input
                      type="password"
                      name="confirmPassword"
                      className={styles.input}
                      placeholder="Confirm password"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <button type="submit" className={styles.authButton} disabled={isSubmitting}>
                    {isSubmitting ? 'CREATING ACCOUNT...' : 'CREATE ACCOUNT'}
                  </button>
                </form>

                <div className={styles.footerText}>
                  Already have an account?{' '}
                  <Link to="/login" className={styles.footerLink}>
                    Sign in
                  </Link>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Right side: Visual (Japanese Night Sakura) */}
      <div className={styles.authVisual}>
        <div className={styles.visualOverlay}></div>
      </div>
      
    </div>
  );
};

export default Register;
