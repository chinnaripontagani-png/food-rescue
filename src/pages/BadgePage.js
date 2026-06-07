import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

const BADGES = [
  {
    id: 'platinum',
    name: 'Platinum Donor',
    emoji: '💎',
    min: 100000,
    color: '#e2e8f0',
    bg: 'rgba(226,232,240,0.1)',
    border: 'rgba(226,232,240,0.4)',
    desc: '100,000+ meals donated'
  },
  {
    id: 'gold',
    name: 'Gold Donor',
    emoji: '🥇',
    min: 10000,
    color: '#fbbf24',
    bg: 'rgba(251,191,36,0.1)',
    border: 'rgba(251,191,36,0.4)',
    desc: '10,000+ meals donated'
  },
  {
    id: 'silver',
    name: 'Silver Donor',
    emoji: '🥈',
    min: 1000,
    color: '#94a3b8',
    bg: 'rgba(148,163,184,0.1)',
    border: 'rgba(148,163,184,0.4)',
    desc: '1,000+ meals donated'
  },
  {
    id: 'bronze',
    name: 'Bronze Donor',
    emoji: '🥉',
    min: 100,
    color: '#cd7f32',
    bg: 'rgba(205,127,50,0.1)',
    border: 'rgba(205,127,50,0.4)',
    desc: '100+ meals donated'
  },
];

function getBadge(meals) {
  if (meals >= 100000) return BADGES[0];
  if (meals >= 10000) return BADGES[1];
  if (meals >= 1000) return BADGES[2];
  if (meals >= 100) return BADGES[3];
  return null;
}

function getNextBadge(meals) {
  if (meals < 100) return BADGES[3];
  if (meals < 1000) return BADGES[2];
  if (meals < 10000) return BADGES[1];
  if (meals < 100000) return BADGES[0];
  return null;
}

function BadgePage({ navigateTo }) {
  const [restaurantInfo, setRestaurantInfo] = useState(null);
  const [totalMeals, setTotalMeals] = useState(0);
  const [leaderboard, setLeaderboard] = useState([]);
  const [activeTab, setActiveTab] = useState('mybadge');
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: restData } = await supabase
        .from('restaurants')
        .select('name, phone, address, total_meals_donated')
        .eq('email', user.email)
        .single();

      if (restData) {
        const { data: listings } = await supabase
          .from('food_listings')
          .select('quantity')
          .eq('restaurant_name', restData.name)
          .eq('status', 'completed');

        let calculatedMeals = 0;
        if (listings) {
          listings.forEach(l => {
            const num = parseInt(l.quantity);
            if (!isNaN(num)) calculatedMeals += num;
          });
        }

        setTotalMeals(calculatedMeals);
        setRestaurantInfo(restData);

        await supabase
          .from('restaurants')
          .update({
            total_meals_donated: calculatedMeals,
            badge: getBadge(calculatedMeals)?.id || 'none'
          })
          .eq('email', user.email);
      }
    }

    const { data: lb } = await supabase
      .from('restaurants')
      .select('name, total_meals_donated, badge, address')
      .order('total_meals_donated', { ascending: false })
      .limit(20);

    if (lb) setLeaderboard(lb.filter(r => r.total_meals_donated > 0));
    setLoading(false);
  };

  const handleCopyBadge = () => {
    const badge = getBadge(totalMeals);
    if (!badge) return;
    const text = `🍱 ${restaurantInfo?.name} is a ${badge.emoji} ${badge.name} on Food Rescue Platform! We have donated ${totalMeals}+ meals to people in need. Join us at foodrescue.in #FoodRescue #ZeroFoodWaste #Hyderabad`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const currentBadge = getBadge(totalMeals);
  const nextBadge = getNextBadge(totalMeals);
  const progressToNext = nextBadge
    ? Math.min((totalMeals / nextBadge.min) * 100, 100)
    : 100;

  return (
    <div className="dashboard">
      <div className="sidebar">
        <div className="sidebar-brand">🍱 Food Rescue</div>
        <div className="sidebar-role">🏆 Donor Badges</div>
        <nav className="sidebar-nav">
          <div className={`sidebar-item ${activeTab === 'mybadge' ? 'active' : ''}`} onClick={() => setActiveTab('mybadge')}>
            🏅 My Badge
          </div>
          <div className={`sidebar-item ${activeTab === 'leaderboard' ? 'active' : ''}`} onClick={() => setActiveTab('leaderboard')}>
            🏆 Leaderboard
          </div>
          <div className={`sidebar-item ${activeTab === 'allbadges' ? 'active' : ''}`} onClick={() => setActiveTab('allbadges')}>
            💎 All Badges
          </div>
          <div className="sidebar-item" onClick={() => navigateTo('restaurant-dashboard')}>
            ← Back to Dashboard
          </div>
        </nav>
        <div className="sidebar-logout" onClick={async () => {
          await supabase.auth.signOut();
          localStorage.removeItem('userType');
          navigateTo('home');
        }}>🚪 Logout</div>
      </div>

      <div className="dashboard-main">

        {/* MY BADGE TAB */}
        {activeTab === 'mybadge' && (
          <div className="tab-content">
            {loading ? (
              <div className="loading-state">Loading your badge...</div>
            ) : (
              <>
                <div className="badge-hero-card">
                  {currentBadge ? (
                    <>
                      <div className="badge-hero-emoji">{currentBadge.emoji}</div>
                      <div className="badge-hero-name" style={{ color: currentBadge.color }}>
                        {currentBadge.name}
                      </div>
                      <div className="badge-hero-restaurant">{restaurantInfo?.name}</div>
                      <div className="badge-hero-meals">
                        <span className="badge-meals-number">{totalMeals.toLocaleString()}</span>
                        <span className="badge-meals-label">meals donated</span>
                      </div>
                      <button
                        className="badge-share-btn"
                        onClick={handleCopyBadge}
                      >
                        {copied ? '✅ Copied! Share on Social Media' : '📤 Copy Badge to Share on Social Media'}
                      </button>
                    </>
                  ) : (
                    <>
                      <div className="badge-hero-emoji">🌱</div>
                      <div className="badge-hero-name" style={{ color: '#4ade80' }}>
                        New Donor
                      </div>
                      <div className="badge-hero-restaurant">{restaurantInfo?.name}</div>
                      <div className="badge-hero-meals">
                        <span className="badge-meals-number">{totalMeals}</span>
                        <span className="badge-meals-label">meals donated so far</span>
                      </div>
                      <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '14px', marginTop: '8px' }}>
                        Donate 100 meals to earn your first Bronze badge!
                      </p>
                    </>
                  )}
                </div>

                {nextBadge && (
                  <div className="progress-card">
                    <div className="progress-header">
                      <span>Progress to {nextBadge.emoji} {nextBadge.name}</span>
                      <span style={{ color: nextBadge.color }}>
                        {totalMeals.toLocaleString()} / {nextBadge.min.toLocaleString()} meals
                      </span>
                    </div>
                    <div className="progress-bar-bg">
                      <div
                        className="progress-bar-fill"
                        style={{
                          width: `${progressToNext}%`,
                          background: nextBadge.color
                        }}
                      />
                    </div>
                    <p className="progress-note">
                      {(nextBadge.min - totalMeals).toLocaleString()} more meals to go!
                      Keep posting food listings and NGOs will complete them.
                    </p>
                  </div>
                )}

                {currentBadge && (
                  <div className="embed-card">
                    <h3>🌐 Embed Badge on Your Website</h3>
                    <p>Copy this code and paste it on your restaurant website:</p>
                    <div className="embed-code">
                      {`<div style="display:inline-block;background:#0f1117;border:2px solid ${currentBadge.border};border-radius:12px;padding:12px 20px;font-family:sans-serif;text-align:center;">
  <div style="font-size:32px">${currentBadge.emoji}</div>
  <div style="color:${currentBadge.color};font-weight:700">${currentBadge.name}</div>
  <div style="color:#fff;font-size:13px">${restaurantInfo?.name}</div>
  <div style="color:#4ade80;font-size:12px">${totalMeals}+ meals donated</div>
  <div style="color:#666;font-size:10px">via Food Rescue Platform</div>
</div>`}
                    </div>
                    <button
                      className="badge-share-btn"
                      style={{ marginTop: '12px' }}
                      onClick={() => {
                        const code = `<div style="display:inline-block;background:#0f1117;border:2px solid ${currentBadge.border};border-radius:12px;padding:12px 20px;font-family:sans-serif;text-align:center;"><div style="font-size:32px">${currentBadge.emoji}</div><div style="color:${currentBadge.color};font-weight:700">${currentBadge.name}</div><div style="color:#fff;font-size:13px">${restaurantInfo?.name}</div><div style="color:#4ade80;font-size:12px">${totalMeals}+ meals donated</div><div style="color:#666;font-size:10px">via Food Rescue Platform</div></div>`;
                        navigator.clipboard.writeText(code);
                        alert('✅ Embed code copied!');
                      }}
                    >
                      📋 Copy Embed Code
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* LEADERBOARD TAB */}
        {activeTab === 'leaderboard' && (
          <div className="tab-content">
            <div className="leaderboard-header">
              <h1>🏆 Top Food Donors — Hyderabad</h1>
              <p className="dashboard-subtitle">Restaurants making the biggest difference in our community</p>
            </div>

            {loading ? (
              <div className="loading-state">Loading leaderboard...</div>
            ) : leaderboard.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">🏆</div>
                <h3>No donors yet</h3>
                <p>Be the first restaurant on the leaderboard!</p>
              </div>
            ) : (
              <div className="leaderboard-list">
                {leaderboard.map((restaurant, index) => {
                  const badge = getBadge(restaurant.total_meals_donated);
                  return (
                    <div key={index} className={`leaderboard-item ${index === 0 ? 'first' : index === 1 ? 'second' : index === 2 ? 'third' : ''}`}>
                      <div className="leaderboard-rank">
                        {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `#${index + 1}`}
                      </div>
                      <div className="leaderboard-info">
                        <div className="leaderboard-name">{restaurant.name}</div>
                        <div className="leaderboard-location">{restaurant.address || 'Hyderabad'}</div>
                      </div>
                      <div className="leaderboard-right">
                        {badge && (
                          <span className="leaderboard-badge" style={{ color: badge.color }}>
                            {badge.emoji} {badge.name}
                          </span>
                        )}
                        <div className="leaderboard-meals">
                          {restaurant.total_meals_donated.toLocaleString()} meals
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ALL BADGES TAB */}
        {activeTab === 'allbadges' && (
          <div className="tab-content">
            <div className="leaderboard-header">
              <h1>💎 Donation Badge System</h1>
              <p className="dashboard-subtitle">Earn badges by donating meals — become a hero in your community!</p>
            </div>
            <div className="all-badges-grid">
              {BADGES.map(badge => (
                <div
                  key={badge.id}
                  className="badge-info-card"
                  style={{ borderColor: badge.border, background: badge.bg }}
                >
                  <div className="badge-info-emoji">{badge.emoji}</div>
                  <div className="badge-info-name" style={{ color: badge.color }}>{badge.name}</div>
                  <div className="badge-info-desc">{badge.desc}</div>
                  {currentBadge?.id === badge.id && (
                    <div className="badge-yours">✅ You have this!</div>
                  )}
                  {totalMeals >= badge.min ? (
                    <div className="badge-earned">🎉 Earned!</div>
                  ) : (
                    <div className="badge-needed">
                      {(badge.min - totalMeals).toLocaleString()} meals to go
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="badge-how-card">
              <h3>📋 How to earn badges</h3>
              <ul>
                <li>✅ Post food listings on your dashboard</li>
                <li>✅ NGOs reserve and pick up your food</li>
                <li>✅ NGO marks pickup as done — meals count automatically</li>
                <li>✅ Your badge updates in real time</li>
                <li>✅ Share your badge on social media to inspire others!</li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default BadgePage;