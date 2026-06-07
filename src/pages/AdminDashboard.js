import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

function AdminDashboard({ navigateTo }) {
  const [pendingNGOs, setPendingNGOs] = useState([]);
  const [approvedNGOs, setApprovedNGOs] = useState([]);
  const [proofListings, setProofListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('pending');
  const [actionMsg, setActionMsg] = useState('');
  const [rejectModal, setRejectModal] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    setLoading(true);

    const { data: allNGOs, error: ngoError } = await supabase
      .from('ngos')
      .select('*')
      .order('created_at', { ascending: false });

    if (ngoError) {
      console.error('Error fetching NGOs:', ngoError);
    }

    const pending = (allNGOs || []).filter(n => !n.is_approved && !n.rejected);
    const approved = (allNGOs || []).filter(n => n.is_approved === true);

    setPendingNGOs(pending);
    setApprovedNGOs(approved);

    const { data: proofs } = await supabase
      .from('food_listings')
      .select('*')
      .eq('status', 'completed')
      .not('pickup_photo', 'is', null)
      .order('created_at', { ascending: false });

    setProofListings(proofs || []);
    setLoading(false);
  };

  const handleApprove = async (ngo) => {
    setProcessing(true);

    const { data, error } = await supabase
      .from('ngos')
      .update({
        is_approved: true,
        rejected: false,
        rejection_reason: null,
      })
      .eq('id', ngo.id)
      .select();

    if (error) {
      alert('Approve failed: ' + error.message);
      setProcessing(false);
      return;
    }

    if (!data || data.length === 0) {
      alert('Approve failed — no rows updated. Check Supabase policies.');
      setProcessing(false);
      return;
    }

    setActionMsg(`✅ ${ngo.name} approved! They can now login and reserve food.`);
    setTimeout(() => setActionMsg(''), 4000);
    setProcessing(false);
    fetchAll();
  };

  const handleRejectConfirm = async () => {
    if (!rejectReason.trim()) {
      alert('Please enter a reason for rejection.');
      return;
    }

    setProcessing(true);
    const ngo = rejectModal;

    const { data, error } = await supabase
      .from('ngos')
      .update({
        is_approved: false,
        rejected: true,
        rejection_reason: rejectReason.trim(),
      })
      .eq('id', ngo.id)
      .select();

    if (error) {
      alert('Reject failed: ' + error.message);
      setProcessing(false);
      return;
    }

    if (!data || data.length === 0) {
      alert('Reject failed — no rows updated. Check Supabase policies.');
      setProcessing(false);
      return;
    }

    setRejectModal(null);
    setRejectReason('');
    setActionMsg(`❌ ${ngo.name} rejected. Reason saved.`);
    setTimeout(() => setActionMsg(''), 4000);
    setProcessing(false);
    fetchAll();
  };

  const handleSuspend = async (ngo) => {
    const confirmed = window.confirm(`Suspend ${ngo.name}? They will lose access immediately.`);
    if (!confirmed) return;

    setProcessing(true);
    const { error } = await supabase
      .from('ngos')
      .update({ is_approved: false })
      .eq('id', ngo.id);

    if (error) {
      alert('Suspend failed: ' + error.message);
      setProcessing(false);
      return;
    }

    setActionMsg(`⛔ ${ngo.name} has been suspended.`);
    setTimeout(() => setActionMsg(''), 4000);
    setProcessing(false);
    fetchAll();
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    localStorage.removeItem('userType');
    navigateTo('home');
  };

  return (
    <div className="dashboard">

      {rejectModal && (
        <div className="modal-overlay">
          <div className="modal-card">
            <h2>❌ Reject NGO</h2>
            <p style={{ color: 'rgba(255,255,255,0.6)', marginBottom: '20px', lineHeight: '1.6' }}>
              You are rejecting <strong style={{ color: '#fff' }}>{rejectModal.name}</strong>.
              Please give a clear reason so they can correct and reapply.
            </p>
            <div className="form-group">
              <label style={{ fontSize: '13px', color: 'rgba(255,255,255,0.6)' }}>
                Reason for Rejection *
              </label>
              <textarea
                placeholder="e.g. Registration number is invalid. Please provide a valid NGO certificate."
                value={rejectReason}
                onChange={e => setRejectReason(e.target.value)}
                rows={4}
                style={{
                  width: '100%',
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.15)',
                  borderRadius: '10px',
                  padding: '12px',
                  color: '#ffffff',
                  fontSize: '14px',
                  resize: 'vertical',
                  outline: 'none',
                  marginTop: '8px',
                  fontFamily: 'inherit',
                  boxSizing: 'border-box',
                }}
              />
            </div>
            <div style={{ display: 'flex', gap: '12px', marginTop: '20px' }}>
              <button
                className="admin-reject-btn"
                onClick={handleRejectConfirm}
                disabled={processing}
                style={{ flex: 1, opacity: processing ? 0.6 : 1 }}
              >
                {processing ? '⏳ Rejecting...' : '❌ Confirm Rejection'}
              </button>
              <button
                onClick={() => { setRejectModal(null); setRejectReason(''); }}
                style={{
                  flex: 1,
                  padding: '12px',
                  background: 'rgba(255,255,255,0.08)',
                  color: '#ffffff',
                  border: '1px solid rgba(255,255,255,0.15)',
                  borderRadius: '10px',
                  fontSize: '15px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="sidebar">
        <div className="sidebar-brand">🍱 Food Rescue</div>
        <div className="sidebar-role">🛡️ Admin Dashboard</div>
        <nav className="sidebar-nav">
          <div
            className={`sidebar-item ${activeTab === 'pending' ? 'active' : ''}`}
            onClick={() => setActiveTab('pending')}
          >
            ⏳ Pending Approvals
            {pendingNGOs.length > 0 && (
              <span className="sidebar-badge">{pendingNGOs.length}</span>
            )}
          </div>
          <div
            className={`sidebar-item ${activeTab === 'approved' ? 'active' : ''}`}
            onClick={() => setActiveTab('approved')}
          >
            ✅ Approved NGOs
            {approvedNGOs.length > 0 && (
              <span className="sidebar-badge" style={{ background: '#4ade80' }}>
                {approvedNGOs.length}
              </span>
            )}
          </div>
          <div
            className={`sidebar-item ${activeTab === 'proofs' ? 'active' : ''}`}
            onClick={() => setActiveTab('proofs')}
          >
            📸 Distribution Proofs
          </div>
        </nav>
        <div className="sidebar-logout" onClick={handleLogout}>🚪 Logout</div>
      </div>

      <div className="dashboard-main">
        <div className="dashboard-header">
          <div>
            <h1>
              {activeTab === 'pending' && '⏳ Pending NGO Approvals'}
              {activeTab === 'approved' && '✅ Approved NGOs'}
              {activeTab === 'proofs' && '📸 Distribution Proofs'}
            </h1>
            <p className="dashboard-subtitle">
              {activeTab === 'pending' && 'Review NGO registrations — approve genuine, reject fake'}
              {activeTab === 'approved' && 'All verified NGOs currently active on the platform'}
              {activeTab === 'proofs' && 'Proof photos uploaded by NGOs after food distribution'}
            </p>
          </div>
          <div className="header-stats">
            <div className="header-stat">
              <span className="header-stat-number">{pendingNGOs.length}</span>
              <span className="header-stat-label">Pending</span>
            </div>
            <div className="header-stat">
              <span className="header-stat-number">{approvedNGOs.length}</span>
              <span className="header-stat-label">Approved</span>
            </div>
          </div>
        </div>

        {actionMsg && (
          <div className="alert-success" style={{ marginBottom: '24px' }}>
            {actionMsg}
          </div>
        )}

        {activeTab === 'pending' && (
          <div className="tab-content">
            {loading ? (
              <div className="loading-state">Loading pending NGOs...</div>
            ) : pendingNGOs.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">✅</div>
                <h3>No pending approvals</h3>
                <p>All NGO registrations have been reviewed!</p>
              </div>
            ) : (
              <div className="admin-list">
                {pendingNGOs.map(ngo => (
                  <div key={ngo.id} className="admin-card pending-card">
                    <div className="admin-card-header">
                      <div className="admin-ngo-name">{ngo.name}</div>
                      <span className="status-badge" style={{
                        background: 'rgba(251,191,36,0.15)',
                        color: '#fbbf24'
                      }}>
                        ⏳ Pending Review
                      </span>
                    </div>
                    <div className="admin-details">
                      <div className="admin-detail-item">
                        <span className="admin-detail-label">📋 Reg. Number</span>
                        <span className="admin-detail-value">
                          {ngo.org_registration || 'Not provided'}
                        </span>
                      </div>
                      <div className="admin-detail-item">
                        <span className="admin-detail-label">👤 Contact Person</span>
                        <span className="admin-detail-value">
                          {ngo.contact_person || 'Not provided'}
                        </span>
                      </div>
                      <div className="admin-detail-item">
                        <span className="admin-detail-label">📧 Email</span>
                        <span className="admin-detail-value">{ngo.email}</span>
                      </div>
                      <div className="admin-detail-item">
                        <span className="admin-detail-label">📞 Phone</span>
                        <span className="admin-detail-value">
                          {ngo.phone || 'Not provided'}
                        </span>
                      </div>
                      <div className="admin-detail-item">
                        <span className="admin-detail-label">📍 Address</span>
                        <span className="admin-detail-value">
                          {ngo.address || 'Not provided'}
                        </span>
                      </div>
                      <div className="admin-detail-item">
                        <span className="admin-detail-label">📅 Applied On</span>
                        <span className="admin-detail-value">
                          {new Date(ngo.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                    <div className="admin-actions">
                      <button
                        className="admin-approve-btn"
                        onClick={() => handleApprove(ngo)}
                        disabled={processing}
                      >
                        {processing ? '⏳ Processing...' : '✅ Approve NGO'}
                      </button>
                      <button
                        className="admin-reject-btn"
                        onClick={() => {
                          setRejectModal(ngo);
                          setRejectReason('');
                        }}
                        disabled={processing}
                      >
                        ❌ Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'approved' && (
          <div className="tab-content">
            {loading ? (
              <div className="loading-state">Loading approved NGOs...</div>
            ) : approvedNGOs.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">🤲</div>
                <h3>No approved NGOs yet</h3>
                <p>Approve NGO registrations from the Pending tab</p>
              </div>
            ) : (
              <div className="admin-list">
                {approvedNGOs.map(ngo => (
                  <div key={ngo.id} className="admin-card approved-card">
                    <div className="admin-card-header">
                      <div className="admin-ngo-name">{ngo.name}</div>
                      <span className="status-badge available">✅ Approved</span>
                    </div>
                    <div className="admin-details">
                      <div className="admin-detail-item">
                        <span className="admin-detail-label">📋 Reg. Number</span>
                        <span className="admin-detail-value">
                          {ngo.org_registration || 'Not provided'}
                        </span>
                      </div>
                      <div className="admin-detail-item">
                        <span className="admin-detail-label">👤 Contact Person</span>
                        <span className="admin-detail-value">
                          {ngo.contact_person || 'Not provided'}
                        </span>
                      </div>
                      <div className="admin-detail-item">
                        <span className="admin-detail-label">📧 Email</span>
                        <span className="admin-detail-value">{ngo.email}</span>
                      </div>
                      <div className="admin-detail-item">
                        <span className="admin-detail-label">📞 Phone</span>
                        <span className="admin-detail-value">
                          {ngo.phone || 'Not provided'}
                        </span>
                      </div>
                      <div className="admin-detail-item">
                        <span className="admin-detail-label">📍 Address</span>
                        <span className="admin-detail-value">
                          {ngo.address || 'Not provided'}
                        </span>
                      </div>
                      <div className="admin-detail-item">
                        <span className="admin-detail-label">📅 Approved On</span>
                        <span className="admin-detail-value">
                          {new Date(ngo.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                    <div className="admin-actions">
                      <button
                        className="admin-reject-btn"
                        onClick={() => handleSuspend(ngo)}
                        disabled={processing}
                      >
                        ⛔ Suspend NGO
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'proofs' && (
          <div className="tab-content">
            {loading ? (
              <div className="loading-state">Loading proofs...</div>
            ) : proofListings.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">📸</div>
                <h3>No distribution proofs yet</h3>
                <p>NGOs will upload photos when they distribute food to people in need</p>
              </div>
            ) : (
              <div className="listings-grid">
                {proofListings.map(listing => (
                  <div key={listing.id} className="admin-card">
                    <div className="listing-card-header">
                      <span className="status-badge completed">✅ Completed</span>
                      <span className="listing-date">
                        {new Date(listing.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <h3 className="listing-food-name">{listing.food_name}</h3>
                    <div className="listing-details">
                      <span>👥 {listing.quantity}</span>
                      <span>📍 {listing.location}</span>
                      {listing.restaurant_name && (
                        <span>🏪 {listing.restaurant_name}</span>
                      )}
                      {listing.distribution_count && (
                        <span style={{ color: '#4ade80', fontWeight: 700 }}>
                          🤲 {listing.distribution_count} people fed
                        </span>
                      )}
                    </div>
                    {listing.pickup_photo && (
                      <a
                        href={listing.pickup_photo}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          display: 'block',
                          marginTop: '12px',
                          background: 'rgba(74,222,128,0.1)',
                          border: '1px solid rgba(74,222,128,0.3)',
                          borderRadius: '8px',
                          padding: '10px',
                          color: '#4ade80',
                          textDecoration: 'none',
                          fontSize: '14px',
                          textAlign: 'center',
                          fontWeight: 700,
                        }}
                      >
                        📸 View Distribution Photo
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminDashboard;