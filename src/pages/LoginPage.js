import React, { useState } from 'react';
import { supabase } from '../supabaseClient';

function LoginPage({ navigateTo, userType, setRedirectBlock }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [rejectedInfo, setRejectedInfo] = useState(null);
  const [pendingApproval, setPendingApproval] = useState(false);

  const handleLogin = async () => {
    setLoading(true);
    setError('');
    setRejectedInfo(null);
    setPendingApproval(false);

    const { data, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      setError(authError.message);
      setLoading(false);
      return;
    }

    const userEmail = data.user.email;

    const { data: adminData } = await supabase
      .from('admin_users')
      .select('email')
      .eq('email', userEmail)
      .single();

    if (adminData) {
      setRedirectBlock(false);
      navigateTo('admin-dashboard');
      setLoading(false);
      return;
    }

    if (userType === 'ngo') {
      const { data: ngoData } = await supabase
        .from('ngos')
        .select('is_approved, rejected, rejection_reason, name')
        .eq('email', userEmail)
        .single();

      if (!ngoData) {
        setRedirectBlock(true);
        await supabase.auth.signOut();
        setRedirectBlock(false);
        setError('NGO account not found. Please sign up first.');
        setLoading(false);
        return;
      }

      if (ngoData.rejected) {
        setRedirectBlock(true);
        await supabase.auth.signOut();
        setRejectedInfo({
          name: ngoData.name,
          reason: ngoData.rejection_reason,
        });
        setLoading(false);
        return;
      }

      if (!ngoData.is_approved) {
        setRedirectBlock(true);
        await supabase.auth.signOut();
        setPendingApproval(true);
        setLoading(false);
        return;
      }

      setRedirectBlock(false);
      navigateTo('ngo-dashboard');
    } else {
      setRedirectBlock(false);
      navigateTo('restaurant-dashboard');
    }

    setLoading(false);
  };

  if (pendingApproval) {
    return (
      <div className="auth-page">
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '64px', marginBottom: '16px' }}>⏳</div>
          <h2 style={{ marginBottom: '12px' }}>Under Review</h2>
          <p style={{ color: 'rgba(255,255,255,0.65)', marginBottom: '24px', lineHeight: '1.7' }}>
            Your NGO application is currently being reviewed by our admin team.
            You will be approved within <strong style={{ color: '#4ade80' }}>24 hours</strong>.
            Please check back later!
          </p>
          <div style={{
            background: 'rgba(74,222,128,0.08)',
            border: '1px solid rgba(74,222,128,0.2)',
            borderRadius: '12px',
            padding: '16px',
            marginBottom: '28px',
            textAlign: 'left',
          }}>
            <div style={{ fontSize: '13px', color: '#4ade80', fontWeight: 700, marginBottom: '8px' }}>
              💡 What happens next?
            </div>
            <ul style={{ fontSize: '13px', color: 'rgba(255,255,255,0.7)', paddingLeft: '16px', lineHeight: '2', margin: 0 }}>
              <li>Admin reviews your registration details</li>
              <li>Your organization number is verified</li>
              <li>Once approved you can login and reserve food</li>
              <li>If rejected you will see the reason here</li>
            </ul>
          </div>
          <button
            className="auth-btn"
            onClick={() => {
              setPendingApproval(false);
              setEmail('');
              setPassword('');
            }}
          >
            ← Try Login Again
          </button>
          <div className="auth-back" style={{ marginTop: '12px' }} onClick={() => navigateTo('home')}>
            🏠 Back to Home
          </div>
        </div>
      </div>
    );
  }

  if (rejectedInfo) {
    return (
      <div className="auth-page">
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '64px', marginBottom: '16px' }}>❌</div>
          <h2 style={{ color: '#f87171', marginBottom: '12px' }}>
            Application Rejected
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.7)', marginBottom: '24px', fontSize: '15px', lineHeight: '1.7' }}>
            Hello <strong style={{ color: '#fff' }}>{rejectedInfo.name}</strong>,
            your NGO registration was reviewed and rejected by our admin team.
          </p>

          <div style={{
            background: 'rgba(239,68,68,0.1)',
            border: '1px solid rgba(239,68,68,0.3)',
            borderRadius: '12px',
            padding: '20px',
            marginBottom: '20px',
            textAlign: 'left',
          }}>
            <div style={{
              fontSize: '12px',
              color: '#f87171',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '1px',
              marginBottom: '10px',
            }}>
              📋 Reason for Rejection
            </div>
            <div style={{
              fontSize: '15px',
              color: '#ffffff',
              lineHeight: '1.7',
            }}>
              {rejectedInfo.reason
                ? rejectedInfo.reason
                : 'No specific reason was provided. Please contact support for more information.'}
            </div>
          </div>

          <div style={{
            background: 'rgba(74,222,128,0.08)',
            border: '1px solid rgba(74,222,128,0.2)',
            borderRadius: '12px',
            padding: '16px',
            marginBottom: '28px',
            textAlign: 'left',
          }}>
            <div style={{ fontSize: '13px', color: '#4ade80', fontWeight: 700, marginBottom: '8px' }}>
              💡 What can you do?
            </div>
            <ul style={{
              fontSize: '13px',
              color: 'rgba(255,255,255,0.7)',
              paddingLeft: '16px',
              lineHeight: '2',
              margin: 0,
            }}>
              <li>Read the rejection reason carefully above</li>
              <li>Correct your organization details</li>
              <li>Make sure your registration number is valid</li>
              <li>Register again with the correct information</li>
            </ul>
          </div>

          <button
            className="auth-btn"
            onClick={() => navigateTo('signup', 'ngo')}
            style={{ marginBottom: '12px' }}
          >
            🔄 Register Again with Correct Details
          </button>

          <div
            className="auth-back"
            onClick={() => {
              setRejectedInfo(null);
              setRedirectBlock(false);
              setEmail('');
              setPassword('');
            }}
          >
            ← Try a different account
          </div>

          <div
            className="auth-back"
            style={{ marginTop: '8px' }}
            onClick={() => {
              setRedirectBlock(false);
              navigateTo('home');
            }}
          >
            🏠 Back to Home
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">🍱 Food Rescue</div>
        <h2>Welcome back</h2>
        <p className="auth-subtitle">
          Login as a {userType === 'ngo' ? 'NGO / Charity' : 'Restaurant'}
        </p>

        {error && (
          <div className="auth-error" style={{ lineHeight: '1.6' }}>
            {error}
          </div>
        )}

        <div className="auth-form">
          <div className="form-group">
            <label>Email address</label>
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              placeholder="Your password"
              value={password}
              onChange={e => setPassword(e.target.value)}
            />
          </div>
          <button
            className="auth-btn"
            onClick={handleLogin}
            disabled={loading}
          >
            {loading ? 'Logging in...' : 'Login →'}
          </button>
        </div>

        <div className="auth-switch">
          Don't have an account?{' '}
          <span onClick={() => navigateTo('signup', userType)}>Sign up free</span>
        </div>
        <div className="auth-back" onClick={() => navigateTo('home')}>
          ← Back to Home
        </div>
      </div>
    </div>
  );
}

export default LoginPage;