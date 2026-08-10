import React, { useState, useContext, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import styles from '../styles/global.module.css';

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
      
      // Navigate based on the actual backend role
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
        
        {/* Floating elements */}
        <div style={{ position: 'absolute', top: '20%', left: '15%', padding: '8px 16px', background: 'rgba(255,255,255,0.1)', backdropFilter: 'blur(8px)', borderRadius: 'var(--radius-pill)', border: '1px solid rgba(255,255,255,0.15)', fontSize: '0.75rem', color: '#fff' }}>
          Real-time metrics
        </div>
        <div style={{ position: 'absolute', bottom: '25%', right: '15%', padding: '8px 16px', background: 'rgba(255,255,255,0.1)', backdropFilter: 'blur(8px)', borderRadius: 'var(--radius-pill)', border: '1px solid rgba(255,255,255,0.15)', fontSize: '0.75rem', color: '#fff' }}>
          Secure sessions
        </div>
      </div>

      {/* Right side: Login Form */}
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
              Welcome back
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              Enter your details to access your dashboard.
            </p>
          </div>

          <div className={styles.card} style={{ padding: '2.5rem' }}>
            {error && <div className={styles.alertError} style={{ marginBottom: '1.5rem', padding: '12px' }}>{error}</div>}

            <form onSubmit={handleSubmit}>
              <div className={styles.inputGroup} style={{ marginBottom: '1.5rem' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Email address</label>
                <input 
                  type="email" 
                  name="email" 
                  className={styles.input} 
                  style={{ padding: '12px 14px', background: '#fff' }}
                  value={formData.email} 
                  onChange={handleChange} 
                  placeholder="name@company.com"
                  required 
                />
              </div>

              <div className={styles.inputGroup} style={{ marginBottom: '2rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', margin: 0 }}>Password</label>
                  <span style={{ fontSize: '0.75rem', color: 'var(--accent)', cursor: 'pointer', fontWeight: 500 }}>Forgot?</span>
                </div>
                <input 
                  type="password" 
                  name="password" 
                  className={styles.input}
                  style={{ padding: '12px 14px', background: '#fff' }} 
                  value={formData.password} 
                  onChange={handleChange} 
                  placeholder="••••••••"
                  required 
                />
              </div>

              <button 
                type="submit" 
                className={styles.btn} 
                style={{ width: '100%', padding: '12px', fontSize: '0.95rem' }}
                disabled={loading}
              >
                {loading ? 'Signing in...' : 'Sign in'}
              </button>
            </form>
          </div>

          <div style={{ textAlign: 'center', marginTop: '2rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Don't have an account?{' '}
            <Link to="/register" style={{ color: 'var(--text-primary)', fontWeight: 600, textDecoration: 'none' }}>
              Register here
            </Link>
          </div>
          
        </div>
      </div>
    </div>
  );
};

export default Login;
