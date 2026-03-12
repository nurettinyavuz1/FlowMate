/**
 * FlowMate - Profesyonel Versiyon
 * React Router ile çoklu sayfa yapısı
 */

import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';

// Pages
import React, { Suspense } from 'react';
const LandingPage = React.lazy(() => import('./pages/LandingPage'));
const Dashboard = React.lazy(() => import('./pages/Dashboard'));
const Profile = React.lazy(() => import('./pages/Profile'));
const PlanCreator = React.lazy(() => import('./pages/PlanCreator'));
const PlanHistory = React.lazy(() => import('./pages/PlanHistory'));

// Components
import Chatbot from './components/Chatbot.clean.jsx';
import PWAInstallPrompt from './components/PWAInstallPrompt.jsx';
import Navbar from './components/Navbar';
import Toast from './components/Toast';
import OnboardingFlow from './components/OnboardingFlow';

// Context
import { ToastProvider } from './context/ToastContext';
import { ThemeProvider } from './context/ThemeContext';

// Services
import syncService from './services/SyncService';

// API
import { getApiBase } from './config/api';

// Styles
import './App.css';

/**
 * Main App Content - Router içinde
 */
function AppContent() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();

  // Auth state
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);



  // Auth form state
  const [authMode, setAuthMode] = useState('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  // Initialize on mount
  useEffect(() => {

    // Auth check - sync from localStorage
    const token = localStorage.getItem('flowmate-token');
    const savedEmail = localStorage.getItem('flowmate-email');
    const savedName = localStorage.getItem('flowmate-name');
    const hasSeenOnboarding = localStorage.getItem('flowmate-onboarding-completed');

    if (token) {
      setIsLoggedIn(true);
      setEmail(savedEmail || '');
      setUser({ name: savedName || savedEmail?.split('@')[0], email: savedEmail });

      // Sync service'i başlat
      syncService.startAutoSync();

      // Onboarding gösterilmemişse göster
      if (!hasSeenOnboarding) {
        setShowOnboarding(true);
      }
    }

    // Mark auth check as complete
    setAuthChecked(true);
  }, []);



  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);

    try {
      const apiBase = getApiBase();
      const endpoint = authMode === 'login' ? '/auth/login' : '/auth/register';

      const bodyData = authMode === 'register'
        ? { name: fullName, email, password }
        : { email, password };

      const res = await fetch(apiBase + endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyData)
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setAuthError(data.error || data.message || t('auth.authFailed'));
        return;
      }

      if (data.token) {
        localStorage.setItem('flowmate-token', data.token);
        localStorage.setItem('flowmate-email', email);
        const userName = data.user?.name || fullName || email.split('@')[0];
        localStorage.setItem('flowmate-name', userName);
        setIsLoggedIn(true);
        setUser({ name: userName, email: data.user?.email || email });
        navigate('/app');
      }
    } catch (err) {
      console.error('Auth error:', err);
      setAuthError(t('auth.serverError'));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('flowmate-token');
    localStorage.removeItem('flowmate-email');
    localStorage.removeItem('flowmate-saved-plan');
    setIsLoggedIn(false);
    setUser(null);
    navigate('/');
  };

  // Landing page handler
  const handleGetStarted = () => {
    if (isLoggedIn) {
      navigate('/app');
    } else {
      navigate('/login');
    }
  };

  // Check if on landing page
  const isLandingPage = location.pathname === '/';
  const isAuthPage = location.pathname === '/login';

  // Wait for initial auth check
  if (!authChecked) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner"></div>
        <p>{t('common.loading')}</p>
      </div>
    );
  }

  return (
    <div className="app-container">
      <PWAInstallPrompt />

      {/* Onboarding Flow */}
      {showOnboarding && (
        <OnboardingFlow
          onComplete={() => {
            setShowOnboarding(false);
            navigate('/app');
          }}
          onClose={() => setShowOnboarding(false)}
        />
      )}

      {/* Show Navbar on authenticated pages */}
      {isLoggedIn && !isLandingPage && !isAuthPage && (
        <Navbar
          user={user}
          onLogout={handleLogout}
        />
      )}

      <Suspense fallback={<div className="loading-screen"><div className="loading-spinner"></div><p>{t('common.loading')}</p></div>}>
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
          >
            <Routes location={location}>
              {/* Landing Page */}
              <Route
                path="/"
                element={<LandingPage onGetStarted={handleGetStarted} />}
              />

              {/* Login/Register */}
              <Route
                path="/login"
                element={
                  isLoggedIn ? <Navigate to="/app" replace /> : (
                    <div className="auth-page">
                      <div className="fm-card auth-card">
                        <header className="fm-header">
                          <h1 className="fm-title">{t('auth.title')}</h1>
                          <p className="fm-subtitle">{t('auth.subtitle')}</p>
                        </header>

                        <div className="auth-tabs">
                          <button
                            className={`auth-tab ${authMode === 'login' ? 'active' : ''}`}
                            onClick={() => setAuthMode('login')}
                          >
                            {t('auth.login')}
                          </button>
                          <button
                            className={`auth-tab ${authMode === 'register' ? 'active' : ''}`}
                            onClick={() => setAuthMode('register')}
                          >
                            {t('auth.register')}
                          </button>
                        </div>

                        {authError && <p className="fm-error">{authError}</p>}

                        <form className="fm-form" onSubmit={handleAuthSubmit}>
                          {/* İsim alanı - sadece kayıt modunda */}
                          {authMode === 'register' && (
                            <div className="fm-field">
                              <label className="fm-label">{t('auth.fullName')}</label>
                              <input
                                className="fm-input"
                                type="text"
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                required
                                placeholder={t('auth.fullNamePlaceholder')}
                              />
                            </div>
                          )}
                          <div className="fm-field">
                            <label className="fm-label">{t('auth.email')}</label>
                            <input
                              className="fm-input"
                              type="email"
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              required
                              placeholder={t('auth.emailPlaceholder')}
                            />
                          </div>
                          <div className="fm-field">
                            <label className="fm-label">{t('auth.password')}</label>
                            <input
                              className="fm-input"
                              type="password"
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              required
                              placeholder={t('auth.passwordPlaceholder')}
                            />
                          </div>
                          <button className="fm-button" type="submit" disabled={authLoading}>
                            {authLoading
                              ? (authMode === 'login' ? t('auth.loggingIn') : t('auth.registering'))
                              : (authMode === 'login' ? t('auth.login') : t('auth.register'))
                            }
                          </button>
                        </form>

                        <button className="back-btn" onClick={() => navigate('/')}>
                          {t('auth.backToHome')}
                        </button>
                      </div>
                    </div>
                  )
                }
              />

              {/* Main App - Plan Creator */}
              <Route
                path="/app"
                element={
                  !isLoggedIn ? <Navigate to="/login" replace /> : (
                    <>
                      <PlanCreator />
                      <Chatbot />
                    </>
                  )
                }
              />

              {/* Dashboard */}
              <Route
                path="/dashboard"
                element={
                  !isLoggedIn ? <Navigate to="/login" replace /> : <Dashboard />
                }
              />

              {/* Profile */}
              <Route
                path="/profile"
                element={
                  !isLoggedIn ? <Navigate to="/login" replace /> : <Profile onLogout={handleLogout} />
                }
              />

              {/* Plan History */}
              <Route
                path="/history"
                element={
                  !isLoggedIn ? <Navigate to="/login" replace /> : <PlanHistory />
                }
              />

              {/* Catch all */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </motion.div>
        </AnimatePresence>
      </Suspense>
    </div>
  );
}

/**
 * App Wrapper with Router and Providers
 */
export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <ToastProvider>
          <AppContent />
          <Toast />
        </ToastProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
