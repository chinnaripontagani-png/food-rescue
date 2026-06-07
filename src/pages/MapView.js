import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { supabase } from '../supabaseClient';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const greenIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const HYDERABAD_LOCATIONS = {
  'banjara hills': [17.4156, 78.4485],
  'jubilee hills': [17.4326, 78.4071],
  'hitech city': [17.4435, 78.3772],
  'gachibowli': [17.4400, 78.3489],
  'madhapur': [17.4485, 78.3908],
  'kondapur': [17.4601, 78.3553],
  'kukatpally': [17.4849, 78.3959],
  'begumpet': [17.4418, 78.4680],
  'secunderabad': [17.4399, 78.4983],
  'lb nagar': [17.3490, 78.5521],
  'dilsukhnagar': [17.3688, 78.5247],
  'ameerpet': [17.4375, 78.4483],
  'sr nagar': [17.4527, 78.4396],
  'miyapur': [17.4965, 78.3479],
  'patancheru': [17.5350, 78.2637],
  'uppal': [17.4057, 78.5592],
  'nacharam': [17.4028, 78.5366],
  'habsiguda': [17.4097, 78.5339],
  'tarnaka': [17.4252, 78.5337],
  'malkajgiri': [17.4480, 78.5206],
  'bowenpally': [17.4680, 78.4893],
  'trimulgherry': [17.4564, 78.5152],
  'marredpally': [17.4490, 78.5080],
  'gandhinagar': [17.3900, 78.4751],
  'charminar': [17.3616, 78.4747],
  'abids': [17.3850, 78.4736],
  'nampally': [17.3886, 78.4685],
  'koti': [17.3795, 78.4835],
  'mehdipatnam': [17.3934, 78.4381],
  'tolichowki': [17.4048, 78.4207],
  'attapur': [17.3833, 78.4138],
  'rajendranagar': [17.3354, 78.4223],
  'shamshabad': [17.2403, 78.4294],
  'indresham': [17.5200, 78.3800],
  'hyderabad': [17.3850, 78.4867],
};

function getCoordinates(location) {
  if (!location) return null;
  const lower = location.toLowerCase();
  for (const [key, coords] of Object.entries(HYDERABAD_LOCATIONS)) {
    if (lower.includes(key)) return coords;
  }
  return [17.3850 + (Math.random() - 0.5) * 0.1, 78.4867 + (Math.random() - 0.5) * 0.1];
}

function MapView({ navigateTo }) {
  const [listings, setListings] = useState([]);
  const [fetchLoading, setFetchLoading] = useState(true);

  useEffect(() => {
    fetchListings();
  }, []);

  const fetchListings = async () => {
    setFetchLoading(true);
    const { data } = await supabase
      .from('food_listings')
      .select('*')
      .eq('status', 'available');
    setListings(data || []);
    setFetchLoading(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    localStorage.removeItem('userType');
    navigateTo('home');
  };

  const mappedListings = listings
    .map(l => ({ ...l, coords: getCoordinates(l.location) }))
    .filter(l => l.coords);

  return (
    <div className="dashboard">
      <div className="sidebar">
        <div className="sidebar-brand">🍱 Food Rescue</div>
        <div className="sidebar-role">🗺️ Food Map</div>
        <nav className="sidebar-nav">
          <div className="sidebar-item" onClick={() => navigateTo('ngo-dashboard')}>
            ← Back to Dashboard
          </div>
        </nav>
        <div className="sidebar-logout" onClick={handleLogout}>🚪 Logout</div>
      </div>

      <div className="dashboard-main" style={{ padding: 0 }}>
        <div style={{ padding: '24px 40px', borderBottom: '1px solid rgba(255,255,255,0.08)', background: '#0f1117' }}>
          <h1 style={{ fontSize: '28px', fontWeight: 800 }}>🗺️ Food Map — Hyderabad</h1>
          <p style={{ color: 'rgba(255,255,255,0.5)', marginTop: '4px' }}>
            {fetchLoading ? 'Loading...' : `${mappedListings.length} food listings available — click a pin to see details`}
          </p>
        </div>

        {fetchLoading ? (
          <div className="loading-state">Loading map...</div>
        ) : (
          <MapContainer
            center={[17.3850, 78.4867]}
            zoom={12}
            style={{ width: '100%', height: 'calc(100vh - 121px)' }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {mappedListings.map(listing => (
              <Marker
                key={listing.id}
                position={listing.coords}
                icon={greenIcon}
              >
                <Popup>
                  <div style={{ minWidth: '200px' }}>
                    <div style={{ fontWeight: 700, fontSize: '16px', color: '#16a34a', marginBottom: '8px' }}>
                      {listing.food_name}
                    </div>
                    <div style={{ fontSize: '13px', color: '#374151', lineHeight: '1.8' }}>
                      👥 {listing.quantity}<br />
                      🕐 {listing.pickup_time}<br />
                      📍 {listing.location}<br />
                      {listing.restaurant_name && <>🏪 {listing.restaurant_name}</>}
                    </div>
                    <div style={{
                      marginTop: '10px',
                      background: '#4ade80',
                      color: '#0f1117',
                      padding: '8px',
                      borderRadius: '6px',
                      textAlign: 'center',
                      fontWeight: 700,
                      fontSize: '13px',
                      cursor: 'pointer'
                    }}
                      onClick={() => navigateTo('ngo-dashboard')}
                    >
                      🤝 Go to Dashboard to Reserve
                    </div>
                  </div>
                </Popup>
              </Marker>
            ))}

            {mappedListings.length === 0 && (
              <Marker position={[17.3850, 78.4867]}>
                <Popup>
                  <div style={{ fontWeight: 700, color: '#16a34a' }}>
                    🍱 No food available yet!<br />
                    <span style={{ fontWeight: 400, fontSize: '13px', color: '#374151' }}>
                      Check back soon — restaurants post daily.
                    </span>
                  </div>
                </Popup>
              </Marker>
            )}
          </MapContainer>
        )}
      </div>
    </div>
  );
}

export default MapView;