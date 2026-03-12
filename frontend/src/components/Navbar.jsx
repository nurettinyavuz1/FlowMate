/**
 * Navbar Component - Premium Version
 * Görsel olarak gelişmiş navigasyon bileşeni
 */

import { NavLink, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
    Home, LayoutDashboard, User, Sun, Moon, LogOut,
    Menu, X, Sparkles, Bell, Settings, History, Globe
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../context/ThemeContext';
import NotificationPanel from './NotificationPanel';
import './Navbar.css';

export default function Navbar({ user, onLogout }) {
    const { mode: theme, toggleMode: toggleTheme } = useTheme();
    const { t, i18n } = useTranslation();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const [currentTime, setCurrentTime] = useState(new Date());
    const [avatar, setAvatar] = useState(() => localStorage.getItem('flowmate-avatar'));
    const location = useLocation();

    // Load avatar from localStorage
    useEffect(() => {
        // Listen for storage changes
        const handleStorage = () => {
            setAvatar(localStorage.getItem('flowmate-avatar'));
        };
        window.addEventListener('storage', handleStorage);
        return () => window.removeEventListener('storage', handleStorage);
    }, []);

    // Scroll effect
    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 10);
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    // Clock update
    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 60000);
        return () => clearInterval(timer);
    }, []);

    const navItems = [
        { to: '/app', icon: Home, label: t('nav.home'), emoji: '🏠' },
        { to: '/dashboard', icon: LayoutDashboard, label: t('nav.dashboard'), emoji: '📊' },
        { to: '/history', icon: History, label: t('nav.history'), emoji: '📋' },
        { to: '/profile', icon: User, label: t('nav.profile'), emoji: '👤' }
    ];

    const getGreeting = () => {
        const hour = currentTime.getHours();
        if (hour < 6) return { text: t('greetings.goodNight'), emoji: '🌙' };
        if (hour < 12) return { text: t('greetings.goodMorning'), emoji: '🌅' };
        if (hour < 17) return { text: t('greetings.goodDay'), emoji: '☀️' };
        if (hour < 21) return { text: t('greetings.goodEvening'), emoji: '🌆' };
        return { text: t('greetings.goodNight'), emoji: '🌙' };
    };

    const greeting = getGreeting();
    const userName = user?.name || user?.email?.split('@')[0] || t('nav.user');
    const userInitial = user?.name?.[0] || user?.email?.[0]?.toUpperCase() || 'U';

    return (
        <nav className={`navbar-premium ${scrolled ? 'scrolled' : ''}`}>
            {/* Animated background gradient */}
            <div className="navbar-bg-gradient"></div>

            <div className="navbar-container">
                {/* Logo Section */}
                <NavLink to="/app" className="navbar-brand">
                    <div className="brand-icon">
                        <Sparkles size={22} />
                        <div className="brand-glow"></div>
                    </div>
                    <div className="brand-text">
                        <span className="brand-name">FlowMate</span>
                        <span className="brand-tagline">{t('nav.brandTagline')}</span>
                    </div>
                </NavLink>

                {/* Desktop Navigation */}
                <div className="navbar-nav">
                    {navItems.map((item) => {
                        const isActive = location.pathname === item.to;
                        return (
                            <NavLink
                                key={item.to}
                                to={item.to}
                                className={`nav-item ${isActive ? 'active' : ''}`}
                            >
                                <span className="nav-emoji">{item.emoji}</span>
                                <item.icon size={18} className="nav-icon" />
                                <span className="nav-label">{item.label}</span>
                                {isActive && <div className="nav-indicator"></div>}
                            </NavLink>
                        );
                    })}
                </div>

                {/* Right Section */}
                <div className="navbar-right">
                    {/* Time & Greeting */}
                    <div className="navbar-greeting">
                        <span className="greeting-emoji">{greeting.emoji}</span>
                        <div className="greeting-text">
                            <span className="greeting-hello">{greeting.text}</span>
                            <span className="greeting-time">
                                {currentTime.toLocaleTimeString(i18n.language === 'en' ? 'en-US' : 'tr-TR', {
                                    hour: '2-digit',
                                    minute: '2-digit'
                                })}
                            </span>
                        </div>
                    </div>

                    {/* Divider */}
                    <div className="navbar-divider"></div>

                    {/* Language Toggle */}
                    <select
                        value={i18n.language?.split('-')[0] || 'tr'}
                        onChange={(e) => { i18n.changeLanguage(e.target.value); localStorage.setItem('flowmate-language', e.target.value); }}
                        className="lang-select"
                        title={t('profile.language')}
                        style={{ marginRight: 4, padding: '6px 8px', borderRadius: 8, border: '1px solid rgba(107,117,255,0.3)', background: 'rgba(26,32,64,0.5)', color: '#e4e7ff', fontSize: 13, cursor: 'pointer' }}
                    >
                        <option value="tr">TR</option>
                        <option value="en">EN</option>
                    </select>

                    {/* Theme Toggle */}
                    <motion.button
                        className="action-btn theme-btn"
                        onClick={toggleTheme}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        title={theme === 'light' ? t('nav.darkTheme') : t('nav.lightTheme')}
                    >
                        {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
                    </motion.button>

                    {/* Bildirim Paneli */}
                    <NotificationPanel />

                    {/* User Profile */}
                    <div className="user-profile">
                        <div className="user-avatar-container">
                            {avatar ? (
                                <img src={avatar} alt="Avatar" className="user-avatar-img" />
                            ) : (
                                <div className="user-avatar">
                                    {userInitial}
                                </div>
                            )}
                            <div className="user-status online"></div>
                        </div>
                        <div className="user-info">
                            <span className="user-name">{userName}</span>
                            <span className="user-role">Premium</span>
                        </div>
                    </div>

                    {/* Logout */}
                    <motion.button
                        className="action-btn logout-btn"
                        onClick={onLogout}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        title={t('nav.logout')}
                    >
                        <LogOut size={18} />
                    </motion.button>

                    {/* Mobile Toggle */}
                    <button
                        className="mobile-toggle"
                        onClick={() => setMobileOpen(!mobileOpen)}
                    >
                        {mobileOpen ? <X size={24} /> : <Menu size={24} />}
                    </button>
                </div>
            </div>

            {/* Mobile Menu */}
            {mobileOpen && (
                <motion.div
                    className="mobile-menu"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                >
                    <div className="mobile-greeting">
                        <span>{greeting.emoji} {greeting.text}, {userName}!</span>
                    </div>

                    {navItems.map((item) => (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            className={({ isActive }) => `mobile-link ${isActive ? 'active' : ''}`}
                            onClick={() => setMobileOpen(false)}
                        >
                            <span className="mobile-emoji">{item.emoji}</span>
                            <item.icon size={20} />
                            <span>{item.label}</span>
                        </NavLink>
                    ))}

                    <div className="mobile-actions">
                        <button className="mobile-theme" onClick={toggleTheme}>
                            {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
                            <span>{theme === 'light' ? t('nav.darkTheme') : t('nav.lightTheme')}</span>
                        </button>

                        <select
                            className="mobile-lang-select"
                            value={i18n.language?.split('-')[0] || 'tr'}
                            onChange={(e) => { i18n.changeLanguage(e.target.value); localStorage.setItem('flowmate-language', e.target.value); }}
                            style={{ margin: '8px 0', padding: '8px 12px', borderRadius: 8, border: '1px solid rgba(107,117,255,0.3)', background: 'rgba(26,32,64,0.5)', color: '#e4e7ff' }}
                        >
                            <option value="tr">Türkçe</option>
                            <option value="en">English</option>
                        </select>

                        <button className="mobile-logout" onClick={onLogout}>
                            <LogOut size={20} />
                            <span>{t('nav.logout')}</span>
                        </button>
                    </div>
                </motion.div>
            )}
        </nav>
    );
}
