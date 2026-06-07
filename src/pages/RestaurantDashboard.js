import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

function RestaurantDashboard({ navigateTo }) {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('add');
  const [restaurantInfo, setRestaurantInfo] = useState({ name: '', phone: '' });
  const [currentUserId, setCurrentUserId] = useState(null);
  const [form, setForm] = useState({
    food_name: '',
    quantity: '',
    pickup_time: '',
    location: '',
  });

  const update = (field, value) => setForm(prev => ({ ...prev, [field]: value }));

 const initUser = React.useCallback(async () => {
  const { data: { user } } = await supabase.auth.getUser();

  if (user) {
    setCurrentUserId(user.id);

    const { data } = await supabase
      .from('restaurants')
      .select('name, phone')
      .eq('email', user.email)
      .single();

    if (data) setRestaurantInfo(data);

    fetchListings(user.id);
  }
}, []);

useEffect(() => {
  initUser();
}, [initUser]);

  const fetchListings = async (userId) => {
    setFetchLoading(true);
    const { data, error } = await supabase
      .from('food_listings')
      .select('*')
      .eq('posted_by', userId)
      .order('created_at', { ascending: false });
    if (!error) setListings(data || []);
    setFetchLoading(false);
  };

  const handlePost = async () => {
    setLoading(true);
    setError('');
    setSuccess('');

    if (!form.food_name || !form.quantity || !form.pickup_time || !form.location) {
      setError('Please fill in all fields.');
      setLoading(false);
      return;
    }

    const { error: insertError } = await supabase.from('food_listings').insert([{
      food_name: form.food_name,
      quantity: form.quantity,
      pickup_time: form.pickup_time,
      location: form.location,
      status: 'available',
      restaurant_name: restaurantInfo.name || 'My Restaurant',
      restaurant_phone: restaurantInfo.phone || '',
      posted_by: currentUserId,
      reserved_by: null,
    }]);

    if (insertError) {
      setError(insertError.message);
    } else {
      setSuccess('🎉 Food listed! NGOs have been notified.');
      setForm({ food_name: '', quantity: '', pickup_time: '', location: '' });
      await fetchListings(currentUserId);
      setTimeout(() => {
        setSuccess('');
        setActiveTab('listings');
      }, 1500);
    }
    setLoading(false);
  };

  const handleDelete = async (id, postedBy) => {
    if (postedBy !== currentUserId) {
      alert('You can only delete your own listings!');
      return;
    }
    const confirmed = window.confirm('Are you sure you want to delete this listing?');
    if (!confirmed) return;
    const { error } = await supabase
      .from('food_listings')
      .delete()
      .eq('id', id)
      .eq('posted_by', currentUserId);
    if (error) {
      alert('Delete failed: ' + error.message);
    } else {
      await fetchListings(currentUserId);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    localStorage.removeItem('userType');
    navigateTo('home');
  };

  const availableListings = listings.filter(l => l.status === 'available');
  const reservedListings = listings.filter(l => l.status === 'reserved');
  const completedListings = listings.filter(l => l.status === 'completed');

  return (
    <div className="dashboard">
      <div className="sidebar">
        <div className="sidebar-brand">🍱 Food Rescue</div>
        <div className="sidebar-role">🏪 Restaurant Dashboard</div>
        <nav className="sidebar-nav">
          <div className={`sidebar-item ${activeTab === 'add' ? 'active' : ''}`} onClick={() => setActiveTab('add')}>➕ Post Food</div>
          <div className={`sidebar-item ${activeTab === 'listings' ? 'active' : ''}`} onClick={() => setActiveTab('listings')}>📋 My Listings</div>
          <div className={`sidebar-item ${activeTab === 'stats' ? 'active' : ''}`} onClick={() => setActiveTab('stats')}>📊 My Impact</div>
          <div className="sidebar-item badge-nav-btn" onClick={() => navigateTo('badges')}>🏆 My Donor Badge</div>
        </nav>
        <div className="sidebar-logout" onClick={handleLogout}>🚪 Logout</div>
      </div>

      <div className="dashboard-main">
        <div className="dashboard-header">
          <div>
            <h1>
              {activeTab === 'add' && 'Post Surplus Food'}
              {activeTab === 'listings' && 'My Food Listings'}
              {activeTab === 'stats' && 'My Impact'}
            </h1>
            <p className="dashboard-subtitle">
              {activeTab === 'add' && `Posting as: ${restaurantInfo.name || 'Your Restaurant'}`}
              {activeTab === 'listings' && 'Only your own food listings are shown here'}
              {activeTab === 'stats' && 'See the difference you are making'}
            </p>
          </div>
          <div className="header-stats">
            <div className="header-stat">
              <span className="header-stat-number">{availableListings.length}</span>
              <span className="header-stat-label">Available</span>
            </div>
            <div className="header-stat">
              <span className="header-stat-number">{reservedListings.length}</span>
              <span className="header-stat-label">Reserved</span>
            </div>
            <div className="header-stat">
              <span className="header-stat-number">{completedListings.length}</span>
              <span className="header-stat-label">Completed</span>
            </div>
          </div>
        </div>

        {activeTab === 'add' && (
          <div className="tab-content">
            <div className="form-card">
              <h2>New Food Listing</h2>
              <p className="form-card-subtitle">
                Your restaurant name and phone will be shown to NGOs automatically
              </p>
              {error && <div className="alert-error">{error}</div>}
              {success && <div className="alert-success">{success}</div>}

              <div className="restaurant-info-bar">
                <span>🏪 {restaurantInfo.name || 'Your Restaurant'}</span>
                <span>📞 {restaurantInfo.phone || 'No phone added'}</span>
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label>🍽️ Food Name *</label>
                  <input
                    type="text"
                    placeholder="e.g. Veg Biryani"
                    value={form.food_name}
                    onChange={e => update('food_name', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>👥 Quantity *</label>
                  <input
                    type="text"
                    placeholder="e.g. 30 meals"
                    value={form.quantity}
                    onChange={e => update('quantity', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>🕐 Pickup Time *</label>
                  <input
                    type="text"
                    placeholder="e.g. 8 PM - 10 PM today"
                    value={form.pickup_time}
                    onChange={e => update('pickup_time', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>📍 Location *</label>
                  <input
                    type="text"
                    placeholder="e.g. Kukatpally, Hyderabad"
                    value={form.location}
                    onChange={e => update('location', e.target.value)}
                  />
                </div>
              </div>
              <button className="post-btn" onClick={handlePost} disabled={loading}>
                {loading ? 'Posting...' : '🚀 Post Food Listing'}
              </button>
            </div>

            <div className="tips-card">
              <h3>💡 Tips for better response</h3>
              <ul>
                <li>✅ Be specific about the food type and quantity</li>
                <li>✅ Set a realistic pickup window of 2 to 3 hours</li>
                <li>✅ Add your area name so NGOs can find you easily</li>
                <li>✅ NGOs will see your phone number to contact you</li>
              </ul>
            </div>
          </div>
        )}

        {activeTab === 'listings' && (
          <div className="tab-content">
            {fetchLoading ? (
              <div className="loading-state">Loading your listings...</div>
            ) : listings.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">🍽️</div>
                <h3>No listings yet</h3>
                <p>Post your first food listing to get started!</p>
                <button className="post-btn" onClick={() => setActiveTab('add')}>
                  ➕ Post Food Now
                </button>
              </div>
            ) : (
              <div className="listings-grid">
                {listings.map(listing => (
                  <div key={listing.id} className={`listing-card ${listing.status}`}>
                    <div className="listing-card-header">
                      <span className={`status-badge ${listing.status}`}>
                        {listing.status === 'available' && '🟢 Available'}
                        {listing.status === 'reserved' && '🟡 Reserved by NGO'}
                        {listing.status === 'completed' && '✅ Completed'}
                      </span>
                      <span className="listing-date">
                        {new Date(listing.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <h3 className="listing-food-name">{listing.food_name}</h3>
                    <div className="listing-details">
                      <span>👥 {listing.quantity}</span>
                      <span>🕐 {listing.pickup_time}</span>
                      <span>📍 {listing.location}</span>
                    </div>
                    {listing.status === 'reserved' && (
                      <div className="reserved-notice">
                        🤝 An NGO has reserved this — prepare for pickup!
                      </div>
                    )}
                    {listing.status === 'available' && (
                      <div className="listing-actions">
                        <button
                          className="btn-delete"
                          style={{ width: '100%' }}
                          onClick={() => handleDelete(listing.id, listing.posted_by)}
                        >
                          🗑️ Delete Listing
                        </button>
                      </div>
                    )}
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
                <div className="stat-card-icon">🍽️</div>
                <div className="stat-card-number">{listings.length}</div>
                <div className="stat-card-label">Total Listings Posted</div>
              </div>
              <div className="stat-card blue">
                <div className="stat-card-icon">🤝</div>
                <div className="stat-card-number">{completedListings.length}</div>
                <div className="stat-card-label">Successful Rescues</div>
              </div>
              <div className="stat-card yellow">
                <div className="stat-card-icon">👥</div>
                <div className="stat-card-number">{completedListings.length * 25}</div>
                <div className="stat-card-label">Estimated Meals Served</div>
              </div>
              <div className="stat-card purple">
                <div className="stat-card-icon">🌍</div>
                <div className="stat-card-number">{(completedListings.length * 2.5).toFixed(1)} kg</div>
                <div className="stat-card-label">CO₂ Emissions Saved</div>
              </div>
            </div>
            <div className="impact-message">
              <h2>🌟 Thank you for making a difference!</h2>
              <p>Every meal you donate changes a life. Keep going — the community needs you.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default RestaurantDashboard;