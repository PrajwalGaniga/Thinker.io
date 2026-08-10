import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import authService from '../services/authService';
import styles from './Auth.module.css';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardContent } from '../components/ui/Card';
import { motion, AnimatePresence } from 'framer-motion';
import { MdCheckCircle } from 'react-icons/md';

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
            <h2>Join Thinker.io</h2>
            <p>Create your account to start taking exams and tracking your progress.</p>
          </div>
        </motion.div>
      </div>

      {/* Right side: Form */}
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
              <h1 className={styles.title}>Registration successful!</h1>
              <p className={styles.subtitle}>Redirecting you to login...</p>
            </motion.div>
          ) : (
            <motion.div 
              key="form"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className={styles.formWrapper}
            >
              <div className={styles.header}>
                <div className={styles.logo}>T</div>
                <h1 className={styles.title}>Create your account</h1>
                <p className={styles.subtitle}>Join Thinker.io as a student</p>
              </div>

              <Card>
                <CardContent style={{ paddingTop: 'var(--space-5)' }}>
                  <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                    <Input
                      type="text"
                      name="name"
                      placeholder="Full name"
                      value={formData.name}
                      onChange={handleChange}
                      required
                    />
                    <Input
                      type="email"
                      name="email"
                      placeholder="Email address"
                      value={formData.email}
                      onChange={handleChange}
                      required
                    />
                    <Input
                      type="password"
                      name="password"
                      placeholder="Password (Min 8 characters)"
                      value={formData.password}
                      onChange={handleChange}
                      required
                    />
                    <Input
                      type="password"
                      name="confirmPassword"
                      placeholder="Confirm password"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      error={error}
                      required
                    />
                    <Button type="submit" isLoading={isSubmitting} style={{ width: '100%', marginTop: 'var(--space-2)' }}>
                      Register
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <div className={styles.footerText}>
                Already have an account?{' '}
                <Link to="/login" className={styles.footerLink}>
                  Sign in
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default Register;
