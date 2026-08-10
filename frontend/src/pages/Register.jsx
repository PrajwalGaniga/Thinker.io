import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import authService from '../services/authService';
import styles from '../styles/global.module.css';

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

  if (success) {
    return (
      <div className={styles.splitLayout}>
        <div className={styles.authVisual}>
          <div style={{ position: 'relative', zIndex: 2, textAlign: 'center', maxWidth: '400px' }}>
            <div style={{
              width: '120px', height: '120px', 
              borderRadius: '50%', 
              background: 'radial-gradient(circle at top left, #6BE0AE, #0F172A)', 
              margin: '0 auto 2rem',
              boxShadow: '0 0 40px rgba(107, 224, 174, 0.4), inset 0 0 20px rgba(255,255,255,0.5)',
              border: '2px solid rgba(255,255,255,0.2)'
            }}></div>
            <div className={styles.glassPanel}>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '0.5rem' }}>Next-gen Assessment</h2>
              <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.875rem', lineHeight: 1.5 }}>
                Powered by deep analytics and an intuitive UI to elevate your learning experience.
              </p>
            </div>
          </div>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem', background: 'var(--canvas)' }}>
          <div className={styles.card} style={{ maxWidth: '420px', width: '100%', textAlign: 'center', padding: '3rem' }}>
            <div style={{
              width: 52, height: 52,
              background: 'var(--mint-bg)',
              borderRadius: 'var(--radius-md)',
              margin: '0 auto 1.5rem',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: '1px solid rgba(107, 224, 174, 0.3)'
            }}>
              <span style={{ fontSize: '1.5rem' }}>✓</span>
            </div>
            <h2 style={{ color: 'var(--text-primary)', marginBottom: '0.5rem', fontSize: '1.25rem', fontWeight: 700 }}>
              Registration successful!
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Redirecting you to login...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.splitLayout}>
      
      {/* Left side: AI Visual */}
      <div className={styles.authVisual}>
        <div style={{ position: 'relative', zIndex: 2, textAlign: 'center', maxWidth: '400px' }}>
          <div style={{
            width: '120px', height: '120px', 
            borderRadius: '50%', 
            background: 'radial-gradient(circle at top left, #6BE0AE, #0F172A)', 
            margin: '0 auto 2rem',
            boxShadow: '0 0 40px rgba(107, 224, 174, 0.4), inset 0 0 20px rgba(255,255,255,0.5)',
            border: '2px solid rgba(255,255,255,0.2)'
          }}></div>
          <div className={styles.glassPanel}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '0.5rem' }}>Join Thinker.io</h2>
            <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.875rem', lineHeight: 1.5 }}>
              Create your account to start taking exams and tracking your progress.
            </p>
          </div>
        </div>
      </div>

      {/* Right side: Register Form */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem', background: 'var(--canvas)' }}>
        <div style={{ width: '100%', maxWidth: '400px' }}>
          
          <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
            <div style={{
              width: 48,
              height: 48,
              background: 'var(--dark-ui)',
              borderRadius: '12px',
              margin: '0 auto 1.25rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <span style={{ color: '#fff', fontSize: '1.25rem', fontWeight: 700 }}>T</span>
            </div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.5rem', letterSpacing: '-0.02em' }}>
              Create your account
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              Join Thinker.io as a student
            </p>
          </div>

          <div className={styles.card} style={{ padding: '2.5rem' }}>
            {error && <div className={styles.alertError} style={{ marginBottom: '1.5rem', padding: '12px' }}>{error}</div>}

            <form onSubmit={handleSubmit}>
              <div className={styles.inputGroup} style={{ marginBottom: '1.5rem' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Full name</label>
                <input 
                  type="text" 
                  name="name"
                  className={styles.input} 
                  style={{ padding: '12px 14px', background: '#fff' }}
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Your full name"
                  required 
                />
              </div>
              <div className={styles.inputGroup} style={{ marginBottom: '1.5rem' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Email address</label>
                <input 
                  type="email" 
                  name="email"
                  className={styles.input} 
                  style={{ padding: '12px 14px', background: '#fff' }}
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  required 
                />
              </div>
              <div className={styles.inputGroup} style={{ marginBottom: '1.5rem' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Password</label>
                <input 
                  type="password" 
                  name="password"
                  className={styles.input} 
                  style={{ padding: '12px 14px', background: '#fff' }}
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Min 8 characters"
                  required 
                />
              </div>
              <div className={styles.inputGroup} style={{ marginBottom: '2rem' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Confirm password</label>
                <input 
                  type="password" 
                  name="confirmPassword"
                  className={styles.input} 
                  style={{ padding: '12px 14px', background: '#fff' }}
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Repeat password"
                  required 
                />
              </div>
              <button 
                type="submit" 
                className={styles.btn} 
                style={{ width: '100%', padding: '12px', fontSize: '0.95rem' }}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Creating Account...' : 'Register'}
              </button>
            </form>
          </div>

          <div style={{ textAlign: 'center', marginTop: '2rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'var(--text-primary)', fontWeight: 600, textDecoration: 'none' }}>
              Sign in
            </Link>
          </div>
          
        </div>
      </div>
    </div>
  );
};

export default Register;
