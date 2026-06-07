import React, { useState } from 'react';
import { supabase } from '../supabaseClient';

function SignupPage({ navigateTo, userType }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    password: '',
    org_registration: '',
    contact_person: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const update = (field, value) => setForm(prev => ({ ...prev, [field]: value }));

  const handleSignup = async () => {
    setLoading(true);
    setError('');

    if (!form.name || !form.email || !form.password) {
      setError('Please fill in name, email and password.');
      setLoading(false);
      return;
    }

    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      setLoading(false);
      return;
    }

    if (userType === 'ngo' && (!form.org_registration || !form.contact_person)) {
      setError('NGOs must provide organization registration number and contact person name.');
      setLoading(false);
      return;
    }

    const { data, error: authError } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: {
        emailRedirectTo: null,
        data: { name: form.name, user_type: userType }
      }
    });

    if (authError) {
      setError(authError.message);
      setLoading(false);
      return;
    }

    const table = userType === 'ngo' ? 'ngos' : 'restaurants';
    const insertData = userType === 'ngo'
      ? {
          name: form.name,
          email: form.email,
          phone: form.phone,
          address: form.address,
          org_registration: form.org_registration,
          contact_person: form.contact_person,
          is_approved: false,
        }
      : {
          name: form.name,
          email: form.email,
          phone: form.phone,
          address: form.address,
        };

    const { error: dbError } = await supabase.from(table).insert([insertData]);

    if (dbError) {
      setError(dbError.message);
      setLoading(false);
      return;
    }

    if (userType === 'ngo') {
      setSuccess(true);
    } else {
      navigateTo('restaurant-dashboard');
    }
    setLoading(false);
  };

  if (success && userType === 'ngo') {
    return (
      <div className="auth-page">
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '60px', marginBottom: '20px' }}>⏳</div>
          <h2>Application Submitted!</h2>
          <p style={{ color: 'rgba(255,255,255,0.6)', marginTop: '12px', lineHeight: '1.7' }}>
            Your NGO registration is under review. Our admin team will verify your organization
            details and approve your account within 24 hours. You will be able to login once approved.
          </p>
          <div style={{
            background: 'rgba(74,222,128,0.1)',
            border: '1px solid rgba(74,222,128,0.3)',
            borderRadius: '12px',
            padding: '16px',
            marginTop: '24px',
            fontSize: '14px',
            color: '#4ade80'
          }}>
            ✅ Registration Number: {form.org_registration}<br />
            ✅ Contact Person: {form.contact_person}<br />
            ✅ Email: {form.email}
          </div>
          <button
            className="auth-btn"
            style={{ marginTop: '24px' }}
            onClick={() => navigateTo('home')}
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">🍱 Food Rescue</div>
        <h2>Create your account</h2>
        <p className="auth-subtitle">
          Register as a {userType === 'ngo' ? 'NGO / Charity' : 'Restaurant'}
        </p>

        {userType === 'ngo' && (
          <div className="ngo-notice">
            🔍 NGO accounts require admin verification before access.
            Please provide accurate details for faster approval.
          </div>
        )}

        {error && <div className="auth-error">{error}</div>}

        <div className="auth-form">
          <div className="form-group">
            <label>{userType === 'ngo' ? 'NGO / Charity Name' : 'Restaurant Name'} *</label>
            <input
              type="text"
              placeholder="Enter full name"
              value={form.name}
              onChange={e => update('name', e.target.value)}
            />
          </div>

          {userType === 'ngo' && (
            <>
              <div className="form-group">
                <label>Organization Registration Number *</label>
                <input
                  type="text"
                  placeholder="e.g. NGO/2024/HYD/12345"
                  value={form.org_registration}
                  onChange={e => update('org_registration', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>Contact Person Name *</label>
                <input
                  type="text"
                  placeholder="Name of the responsible person"
                  value={form.contact_person}
                  onChange={e => update('contact_person', e.target.value)}
                />
              </div>
            </>
          )}

          <div className="form-group">
            <label>Email address *</label>
            <input
              type="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={e => update('email', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>Phone number</label>
            <input
              type="text"
              placeholder="+91 98765 43210"
              value={form.phone}
              onChange={e => update('phone', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>Address</label>
            <input
              type="text"
              placeholder="Your city / area"
              value={form.address}
              onChange={e => update('address', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>Password * (minimum 6 characters)</label>
            <input
              type="password"
              placeholder="Create a strong password"
              value={form.password}
              onChange={e => update('password', e.target.value)}
            />
          </div>
          <button className="auth-btn" onClick={handleSignup} disabled={loading}>
            {loading ? 'Creating account...' : userType === 'ngo' ? 'Submit for Verification →' : 'Create Account →'}
          </button>
        </div>

        <div className="auth-switch">
          Already have an account?{' '}
          <span onClick={() => navigateTo('login', userType)}>Login</span>
        </div>
        <div className="auth-back" onClick={() => navigateTo('home')}>
          ← Back to Home
        </div>
      </div>
    </div>
  );
}

export default SignupPage;