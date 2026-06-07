import React, { useState, useEffect } from 'react';
import './App.css';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import RestaurantDashboard from './pages/RestaurantDashboard';
import NGODashboard from './pages/NGODashboard';
import BadgePage from './pages/BadgePage';
import AdminDashboard from './pages/AdminDashboard';
import { supabase } from './supabaseClient';

function App() {
  const [page, setPage] = useState('home');
  const [userType, setUserType] = useState('restaurant');
  const [sessionChecked, setSessionChecked] = useState(false);
  const [blockRedirect, setBlockRedirect] = useState(false);

  const checkSession = async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (session) {
      const userEmail = session.user.email;
      const savedUserType =
        localStorage.getItem('userType') || 'restaurant';

      setUserType(savedUserType);

      const { data: adminData } = await supabase
        .from('admin_users')
        .select('email')
        .eq('email', userEmail)
        .single();

      if (adminData) {
        setPage('admin-dashboard');
        setSessionChecked(true);
        return;
      }

      if (savedUserType === 'ngo') {
        const { data: ngoData } = await supabase
          .from('ngos')
          .select('is_approved')
          .eq('email', userEmail)
          .single();

        if (ngoData && ngoData.is_approved) {
          setPage('ngo-dashboard');
        } else {
          await supabase.auth.signOut();
          setPage('home');
        }
      } else {
        setPage('restaurant-dashboard');
      }
    }

    setSessionChecked(true);
  };

  useEffect(() => {
    checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session && !blockRedirect) {
        const currentPage = window.location.href;

        if (!currentPage.includes('login')) {
          setPage('home');
        }
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [blockRedirect]);

  const navigateTo = async (targetPage, type = '') => {
    if (
      targetPage === 'restaurant-dashboard' ||
      targetPage === 'admin-dashboard'
    ) {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session) {
        const { data: adminData } = await supabase
          .from('admin_users')
          .select('email')
          .eq('email', session.user.email)
          .single();

        if (adminData) {
          setPage('admin-dashboard');
          return;
        }
      }
    }

    setPage(targetPage);

    if (type) {
      setUserType(type);
      localStorage.setItem('userType', type);
    }
  };

  const setRedirectBlock = (val) => {
    setBlockRedirect(val);
  };

  if (!sessionChecked) {
    return (
      <div
        style={{
          minHeight: '100vh',
          background: '#0f1117',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#4ade80',
          fontSize: '20px',
        }}
      >
        🍱 Loading Food Rescue...
      </div>
    );
  }

  if (page === 'login')
    return (
      <LoginPage
        navigateTo={navigateTo}
        userType={userType}
        setRedirectBlock={setRedirectBlock}
      />
    );

  if (page === 'signup')
    return (
      <SignupPage
        navigateTo={navigateTo}
        userType={userType}
      />
    );

  if (page === 'restaurant-dashboard')
    return <RestaurantDashboard navigateTo={navigateTo} />;

  if (page === 'ngo-dashboard')
    return <NGODashboard navigateTo={navigateTo} />;

  if (page === 'badges')
    return <BadgePage navigateTo={navigateTo} />;

  if (page === 'admin-dashboard')
    return <AdminDashboard navigateTo={navigateTo} />;

  return <HomePage navigateTo={navigateTo} />;
}

export default App;