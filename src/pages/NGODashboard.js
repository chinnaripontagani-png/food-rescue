import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

function NGODashboard({ navigateTo }) {
  const [listings, setListings] = useState([]);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('browse');
  const [myReservedIds, setMyReservedIds] = useState([]);
  const [searchText, setSearchText] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [currentUserId, setCurrentUserId] = useState(null);
  const [reservingId, setReservingId] = useState(null);
  const [copiedPhone, setCopiedPhone] = useState(null);
  const [uploadingId, setUploadingId] = useState(null);
  const [proofForm, setProofForm] = useState({});

  useEffect(() => {
  const initialize = async () => {
    await initUser();
  };

  initialize();

  const channel = supabase
    .channel('food-alerts')
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'food_listings',
      },
      (payload) => {
        const newFood = payload.new;

        if (Notification.permission === 'granted') {
          new Notification('🍱 New Food Available!', {
            body: `${newFood.food_name} — ${newFood.quantity} at ${newFood.location}`,
            icon: '/favicon.ico',
          });
        }

        fetchListings();
      }
    )
    .subscribe();

  if (Notification.permission === 'default') {
    Notification.requestPermission();
  }

  return () => {
    supabase.removeChannel(channel);
  };
}, [initUser]);

  const initUser = React.useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      setCurrentUserId(user.id);
      const saved = JSON.parse(localStorage.getItem(`reservedIds_${user.id}`) || '[]');
      setMyReservedIds(saved);
    }
    await fetchListings();
  }, []);

  const fetchListings = async () => {
    setFetchLoading(true);
    const { data, error } = await supabase
      .from('food_listings')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error) setListings(data || []);
    setFetchLoading(false);
  };

  const handleReserve = async (listing) => {
    setReservingId(listing.id);

    const { data: fresh } = await supabase
      .from('food_listings')
      .select('status')
      .eq('id', listing.id)
      .single();

    if (!fresh || fresh.status !== 'available') {
      alert('Sorry! This food was just reserved by another NGO.');
      await fetchListings();
      setReservingId(null);
      return;
    }

    const { data: updated, error } = await supabase
      .from('food_listings')
      .update({ status: 'reserved', reserved_by: currentUserId })
      .eq('id', listing.id)
      .eq('status', 'available')
      .select();

    if (error || !updated || updated.length === 0) {
      alert('Sorry! This food was just reserved by another NGO.');
      await fetchListings();
      setReservingId(null);
      return;
    }

    const newReservedIds = [...myReservedIds, listing.id];
    setMyReservedIds(newReservedIds);
    localStorage.setItem(`reservedIds_${currentUserId}`, JSON.stringify(newReservedIds));
    setSuccessMsg(`🎉 You reserved "${listing.food_name}"! Check My Reservations for pickup details.`);
    await fetchListings();
    setReservingId(null);
    setTimeout(() => {
      setSuccessMsg('');
      setActiveTab('reserved');
    }, 2500);
  };

  const handleCancelReserve = async (listing) => {
    const { error } = await supabase
      .from('food_listings')
      .update({ status: 'available', reserved_by: null })
      .eq('id', listing.id);

    if (error) { alert('Failed to cancel: ' + error.message); return; }

    const updated = myReservedIds.filter(id => id !== listing.id);
    setMyReservedIds(updated);
    localStorage.setItem(`reservedIds_${currentUserId}`, JSON.stringify(updated));
    await fetchListings();
  };

  const handleSubmitProof = async (listing) => {
    const form = proofForm[listing.id] || {};
    if (!form.photoUrl) {
      alert('Please enter a photo URL or image link as proof.');
      return;
    }
    if (!form.count || isNaN(form.count)) {
      alert('Please enter how many people received food.');
      return;
    }

    setUploadingId(listing.id);

    const { error } = await supabase
      .from('food_listings')
      .update({
        status: 'completed',
        pickup_photo: form.photoUrl,
        distribution_count: parseInt(form.count),
      })
      .eq('id', listing.id);

    if (error) {
      alert('Failed to submit proof: ' + error.message);
      setUploadingId(null);
      return;
    }

    const updated = myReservedIds.filter(id => id !== listing.id);
    setMyReservedIds(updated);
    localStorage.setItem(`reservedIds_${currentUserId}`, JSON.stringify(updated));
    setSuccessMsg('✅ Proof submitted! Thank you for helping your community!');
    await fetchListings();
    setUploadingId(null);
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  const updateProofForm = (listingId, field, value) => {
    setProofForm(prev => ({
      ...prev,
      [listingId]: { ...(prev[listingId] || {}), [field]: value }
    }));
  };

  const handleCopyPhone = (phone, id) => {
    navigator.clipboard.writeText(phone);
    setCopiedPhone(id);
    setTimeout(() => setCopiedPhone(null), 2500);
  };

  const openWhatsApp = (phone) => {
    const cleaned = phone.replace(/\D/g, '');
    const number = cleaned.startsWith('91') ? cleaned : `91${cleaned}`;
    window.open(`https://web.whatsapp.com/send?phone=${number}&text=Hi! I am from Food Rescue platform. I have reserved your food listing and will be coming for pickup soon.`, '_blank');
  };

  const openGoogleMaps = (restaurantName, location) => {
    const query = encodeURIComponent(
      restaurantName
        ? `${restaurantName}, ${location}, Hyderabad, Telangana, India`
        : `${location}, Hyderabad, Telangana, India`
    );
    window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank');
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    localStorage.removeItem('userType');
    navigateTo('home');
  };

  const availableListings = listings.filter(l => l.status === 'available');
  const myReservedListings = listings.filter(l => myReservedIds.includes(l.id));
  const completedListings = listings.filter(l => l.status === 'completed');

  const filteredListings = availableListings.filter(l =>
    l.food_name.toLowerCase().includes(searchText.toLowerCase()) ||
    l.location.toLowerCase().includes(searchText.toLowerCase()) ||
    (l.restaurant_name && l.restaurant_name.toLowerCase().includes(searchText.toLowerCase()))
  );

  const PhoneSection = ({ listing }) => {
    if (!listing.restaurant_phone) return null;
    const cleaned = listing.restaurant_phone.replace(/\D/g, '');
    const number = cleaned.startsWith('91') ? cleaned : `91${cleaned}`;
    return (
      <div className="phone-section">
        <div className="phone-label">📞 Restaurant Contact</div>
        <div className="phone-number-display">{listing.restaurant_phone}</div>
        <div className="phone-buttons">
          <a href={`tel:${listing.restaurant_phone}`} className="phone-btn call-btn">
            📱 Call
          </a>
          
          <a
            href={`https://wa.me/${number}?text=Hi! I am from Food Rescue platform. I reserved your food listing and will come for pickup soon.`}
            target="_blank"
            rel="noreferrer"
            className="phone-btn whatsapp-btn"
          >
            💬 WhatsApp
          </a>
          <button
            className="phone-btn whatsapp-web-btn"
            onClick={() => openWhatsApp(listing.restaurant_phone)}
          >
            🖥️ WA Web
          </button>
          <button
            className="phone-btn copy-btn"
            onClick={() => handleCopyPhone(listing.restaurant_phone, listing.id)}
          >
            {copiedPhone === listing.id ? '✅ Copied!' : '📋 Copy'}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="dashboard">
      <div className="sidebar">
        <div className="sidebar-brand">🍱 Food Rescue</div>
        <div className="sidebar-role">🤲 NGO Dashboard</div>
        <nav className="sidebar-nav">
          <div className={`sidebar-item ${activeTab === 'browse' ? 'active' : ''}`} onClick={() => setActiveTab('browse')}>
            🔍 Browse Food
          </div>
          <div className={`sidebar-item ${activeTab === 'reserved' ? 'active' : ''}`} onClick={() => setActiveTab('reserved')}>
            📦 My Reservations
            {myReservedListings.length > 0 && (
              <span className="sidebar-badge">{myReservedListings.length}</span>
            )}
          </div>
          <div className={`sidebar-item ${activeTab === 'stats' ? 'active' : ''}`} onClick={() => setActiveTab('stats')}>
            📊 Our Impact
          </div>
        </nav>
        <div className="sidebar-logout" onClick={handleLogout}>🚪 Logout</div>
      </div>

      <div className="dashboard-main">
        <div className="dashboard-header">
          <div>
            <h1>
              {activeTab === 'browse' && 'Available Food Near You'}
              {activeTab === 'reserved' && 'My Reservations'}
              {activeTab === 'stats' && 'Our Impact'}
            </h1>
            <p className="dashboard-subtitle">
              {activeTab === 'browse' && 'First come first served — reserve before others!'}
              {activeTab === 'reserved' && 'Contact restaurant, collect food, upload proof'}
              {activeTab === 'stats' && 'See the lives your NGO is changing'}
            </p>
          </div>
          <div className="header-stats">
            <div className="header-stat">
              <span className="header-stat-number">{availableListings.length}</span>
              <span className="header-stat-label">Available Now</span>
            </div>
            <div className="header-stat">
              <span className="header-stat-number">{myReservedListings.length}</span>
              <span className="header-stat-label">My Reservations</span>
            </div>
          </div>
        </div>

        {successMsg && (
          <div className="alert-success" style={{ marginBottom: '24px' }}>{successMsg}</div>
        )}

        {activeTab === 'browse' && (
          <div className="tab-content">
            <div className="search-bar">
              <span className="search-icon">🔍</span>
              <input
                type="text"
                placeholder="Search by food, restaurant or location..."
                value={searchText}
                onChange={e => setSearchText(e.target.value)}
              />
              {searchText && (
                <span className="search-clear" onClick={() => setSearchText('')}>✕</span>
              )}
            </div>

            {fetchLoading ? (
              <div className="loading-state">Loading available food...</div>
            ) : filteredListings.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">🍽️</div>
                <h3>{searchText ? 'No results found' : 'No food available right now'}</h3>
                <p>{searchText ? 'Try a different search term' : 'Check back soon!'}</p>
                {searchText && (
                  <button className="post-btn" onClick={() => setSearchText('')}>Clear Search</button>
                )}
              </div>
            ) : (
              <div className="listings-grid">
                {filteredListings.map(listing => (
                  <div key={listing.id} className="listing-card available">
                    <div className="listing-card-header">
                      <span className="status-badge available">🟢 Available</span>
                      <span className="listing-date">
                        {new Date(listing.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <h3 className="listing-food-name">{listing.food_name}</h3>
                    <div className="listing-details">
                      <span>👥 {listing.quantity}</span>
                      <span>🕐 {listing.pickup_time}</span>
                      <span>📍 {listing.location}</span>
                      {listing.restaurant_name && <span>🏪 {listing.restaurant_name}</span>}
                    </div>
                    <button
                      className="btn-reserve"
                      onClick={() => handleReserve(listing)}
                      disabled={reservingId === listing.id}
                    >
                      {reservingId === listing.id ? '⏳ Reserving...' : '🤝 Reserve This Food'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'reserved' && (
          <div className="tab-content">
            {myReservedListings.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">📦</div>
                <h3>No reservations yet</h3>
                <p>Browse available food and reserve what your community needs!</p>
                <button className="post-btn" onClick={() => setActiveTab('browse')}>
                  🔍 Browse Food Now
                </button>
              </div>
            ) : (
              <div className="listings-grid">
                {myReservedListings.map(listing => (
                  <div key={listing.id} className="listing-card reserved location-card">
                    <div className="listing-card-header">
                      <span className="status-badge reserved">🟡 Reserved by You</span>
                      <span className="listing-date">
                        {new Date(listing.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <h3 className="listing-food-name">{listing.food_name}</h3>
                    <div className="listing-details">
                      <span>👥 {listing.quantity}</span>
                      <span>🕐 {listing.pickup_time}</span>
                    </div>

                    <div className="location-box">
                      <div className="location-label">📍 Pickup Location</div>
                      {listing.restaurant_name && (
                        <div className="location-restaurant-name">🏪 {listing.restaurant_name}</div>
                      )}
                      <div className="location-address">{listing.location}, Hyderabad</div>
                    </div>

                    <PhoneSection listing={listing} />

                    <button
                      className="btn-maps"
                      onClick={() => openGoogleMaps(listing.restaurant_name, listing.location)}
                    >
                      🗺️ Get Directions — Open in Google Maps
                    </button>

                    <div className="proof-section">
                      <div className="proof-title">📸 Upload Distribution Proof</div>
                      <p className="proof-subtitle">
                        After distributing food, submit proof to complete this pickup.
                        Admin will review your proof.
                      </p>
                      <div className="form-group" style={{ marginBottom: '10px' }}>
                        <label style={{ fontSize: '12px', color: 'rgba(255,255,255,0.6)' }}>
                          Photo URL (upload to Google Drive / ImgBB and paste link)
                        </label>
                        <input
                          type="text"
                          placeholder="https://your-photo-link.com/image.jpg"
                          value={(proofForm[listing.id] || {}).photoUrl || ''}
                          onChange={e => updateProofForm(listing.id, 'photoUrl', e.target.value)}
                          style={{
                            background: 'rgba(255,255,255,0.06)',
                            border: '1px solid rgba(255,255,255,0.12)',
                            borderRadius: '8px',
                            padding: '10px 12px',
                            color: '#fff',
                            fontSize: '13px',
                            width: '100%',
                            outline: 'none',
                            marginTop: '6px'
                          }}
                        />
                      </div>
                      <div className="form-group" style={{ marginBottom: '10px' }}>
                        <label style={{ fontSize: '12px', color: 'rgba(255,255,255,0.6)' }}>
                          How many people received food?
                        </label>
                        <input
                          type="number"
                          placeholder="e.g. 25"
                          value={(proofForm[listing.id] || {}).count || ''}
                          onChange={e => updateProofForm(listing.id, 'count', e.target.value)}
                          style={{
                            background: 'rgba(255,255,255,0.06)',
                            border: '1px solid rgba(255,255,255,0.12)',
                            borderRadius: '8px',
                            padding: '10px 12px',
                            color: '#fff',
                            fontSize: '13px',
                            width: '100%',
                            outline: 'none',
                            marginTop: '6px'
                          }}
                        />
                      </div>
                      <button
                        className="proof-submit-btn"
                        onClick={() => handleSubmitProof(listing)}
                        disabled={uploadingId === listing.id}
                      >
                        {uploadingId === listing.id ? '⏳ Submitting...' : '📸 Submit Proof & Complete Pickup'}
                      </button>
                    </div>

                    <button
                      className="btn-delete"
                      style={{ width: '100%', marginTop: '10px' }}
                      onClick={() => handleCancelReserve(listing)}
                    >
                      ✕ Cancel Reservation
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'stats' && (
          <div className="tab-content">
            <div className="stats-grid">
              <div className="stat-card green">
                <div className="stat-card-icon">🤝</div>
                <div className="stat-card-number">{myReservedListings.length + completedListings.length}</div>
                <div className="stat-card-label">Total Reservations</div>
              </div>
              <div className="stat-card blue">
                <div className="stat-card-icon">👥</div>
                <div className="stat-card-number">{(myReservedListings.length + completedListings.length) * 20}</div>
                <div className="stat-card-label">Estimated People Fed</div>
              </div>
              <div className="stat-card yellow">
                <div className="stat-card-icon">🌍</div>
                <div className="stat-card-number">{((myReservedListings.length + completedListings.length) * 3).toFixed(1)} kg</div>
                <div className="stat-card-label">Food Waste Prevented</div>
              </div>
              <div className="stat-card purple">
                <div className="stat-card-icon">💚</div>
                <div className="stat-card-number">{(myReservedListings.length + completedListings.length) * 5}</div>
                <div className="stat-card-label">Families Helped</div>
              </div>
            </div>
            <div className="impact-message">
              <h2>🌟 Your NGO is changing lives!</h2>
              <p>Every reservation puts food on someone's plate. Thank you!</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default NGODashboard;