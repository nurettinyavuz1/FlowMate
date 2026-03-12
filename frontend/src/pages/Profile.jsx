/**
 * Profile Page Component - Güncellenmiş
 * Kullanıcı profili, ayarlar, avatar ve rozetler
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import {
    User, Mail, Moon, Sun, Bell, BellOff,
    Globe, Lock, Save, LogOut, Calendar,
    TrendingUp, Award, X, Eye, EyeOff, Check, Camera
} from 'lucide-react';
import { authAPI, statsAPI } from '../api/flowmate';
import BadgeSystem from '../components/BadgeSystem';
import ThemeCustomizer from '../components/ThemeCustomizer';
import { getApiBase } from '../config/api';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';
import './Profile.css';

export default function Profile({ onLogout }) {
    const { t, i18n } = useTranslation();
    const toast = useToast();
    const { mode, setMode } = useTheme();
    const fileInputRef = useRef(null);

    const [user, setUser] = useState(null);
    const [avatar, setAvatar] = useState(null);
    const [stats, setStats] = useState(null);
    const [preferences, setPreferences] = useState({
        theme: 'dark',
        notifications: true,
        language: 'tr'
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');

    // Şifre değiştirme state'leri
    const [showPasswordModal, setShowPasswordModal] = useState(false);
    const [passwordData, setPasswordData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });
    const [passwordError, setPasswordError] = useState('');
    const [passwordSuccess, setPasswordSuccess] = useState('');
    const [changingPassword, setChangingPassword] = useState(false);
    const [showPasswords, setShowPasswords] = useState({
        current: false,
        new: false,
        confirm: false
    });

    useEffect(() => {
        fetchUserData();
        const savedAvatar = localStorage.getItem('flowmate-avatar');
        if (savedAvatar) setAvatar(savedAvatar);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const fetchUserData = useCallback(async () => {
        try {
            // localStorage'dan plan geçmişi istatistikleri
            const planHistory = JSON.parse(localStorage.getItem('flowmate-plan-history') || '[]');
            const localStats = {
                totalPlans: planHistory.length,
                totalMoodLogs: planHistory.length,
                streakDays: calculateStreak(planHistory),
                memberSince: localStorage.getItem('flowmate-member-since') || new Date().toISOString()
            };

            const [userData, userStats] = await Promise.all([
                authAPI.getMe().catch(() => null),
                statsAPI.getUserStats().catch(() => localStats)
            ]);

            if (userData?.user) {
                setUser(userData.user);
                if (userData.user.preferences) {
                    setPreferences(userData.user.preferences);
                    if (userData.user.preferences.language) {
                        i18n.changeLanguage(userData.user.preferences.language);
                        localStorage.setItem('flowmate-language', userData.user.preferences.language);
                    }
                }
            } else {
                const email = localStorage.getItem('flowmate-email');
                const name = localStorage.getItem('flowmate-name');
                const lang = localStorage.getItem('flowmate-language') || i18n.language?.split('-')[0] || 'tr';
                setUser({ email, name: name || '' });
                setPreferences(prev => ({ ...prev, language: lang }));
            }

            setStats(userStats || localStats);
        } catch {
            console.error('User data fetch error');
        } finally {
            setLoading(false);
        }
    }, [i18n]);

    const calculateStreak = (planHistory) => {
        if (planHistory.length === 0) return 0;

        const sortedDates = planHistory
            .map(p => new Date(p.timestamp).toDateString())
            .filter((date, index, self) => self.indexOf(date) === index)
            .sort((a, b) => new Date(b) - new Date(a));

        let streak = 0;
        const today = new Date().toDateString();
        const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toDateString();

        if (sortedDates[0] !== today && sortedDates[0] !== yesterday) {
            return 0;
        }

        for (let i = 0; i < sortedDates.length; i++) {
            const expected = new Date(Date.now() - i * 24 * 60 * 60 * 1000).toDateString();
            if (sortedDates.includes(expected)) {
                streak++;
            } else {
                break;
            }
        }

        return streak;
    };

    const handlePreferenceChange = (key, value) => {
        setPreferences(prev => ({ ...prev, [key]: value }));

        if (key === 'theme') {
            setMode(value);
        }
        if (key === 'language') {
            i18n.changeLanguage(value);
            localStorage.setItem('flowmate-language', value);
        }
    };

    const handleSave = async () => {
        setSaving(true);
        setMessage('');

        try {
            // API call to save preferences would go here
            await new Promise(resolve => setTimeout(resolve, 500));
            toast.success(t('profile.settingsSaved'));
        } catch {
            toast.error(t('profile.error'));
        } finally {
            setSaving(false);
        }
    };

    // Avatar yükleme
    const handleAvatarChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Boyut kontrolü (max 2MB)
        if (file.size > 2 * 1024 * 1024) {
            toast.error(t('profile.fileTooBig'));
            return;
        }

        // Tip kontrolü
        if (!file.type.startsWith('image/')) {
            toast.error(t('profile.imageOnly'));
            return;
        }

        const reader = new FileReader();
        reader.onload = (event) => {
            const base64 = event.target?.result;
            setAvatar(base64);
            localStorage.setItem('flowmate-avatar', base64);
            toast.success(t('profile.avatarUpdated'));
        };
        reader.readAsDataURL(file);
    };

    const removeAvatar = () => {
        setAvatar(null);
        localStorage.removeItem('flowmate-avatar');
        toast.info(t('profile.avatarRemoved'));
    };

    // Şifre değiştirme
    const handlePasswordChange = async (e) => {
        e.preventDefault();
        setPasswordError('');
        setPasswordSuccess('');

        const { currentPassword, newPassword, confirmPassword } = passwordData;

        // Validasyon
        if (!currentPassword || !newPassword || !confirmPassword) {
            setPasswordError(t('profile.fillAll'));
            return;
        }

        if (newPassword.length < 6) {
            setPasswordError(t('profile.minLength'));
            return;
        }

        if (newPassword !== confirmPassword) {
            setPasswordError(t('profile.passwordsMismatch'));
            return;
        }

        setChangingPassword(true);

        try {
            const apiBase = getApiBase();
            const token = localStorage.getItem('flowmate-token');

            const res = await fetch(`${apiBase}/api/auth/change-password`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    currentPassword,
                    newPassword
                })
            });

            const data = await res.json();

            if (!res.ok) {
                setPasswordError(data.error || t('profile.changeFailed'));
                return;
            }

            setPasswordSuccess(t('profile.changeSuccess'));
            setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });

            // 2 saniye sonra modalı kapat
            setTimeout(() => {
                setShowPasswordModal(false);
                setPasswordSuccess('');
            }, 2000);

        } catch (error) {
            console.error('Password change error:', error);
            setPasswordError(t('auth.serverError'));
        } finally {
            setChangingPassword(false);
        }
    };

    const formatDate = (dateString) => {
        if (!dateString) return t('profile.unknown');
        return new Date(dateString).toLocaleDateString(i18n.language === 'en' ? 'en-US' : 'tr-TR', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    };

    if (loading) {
        return (
            <div className="profile loading">
                <div className="loading-spinner"></div>
                <p>{t('common.loading')}</p>
            </div>
        );
    }

    return (
        <div className="profile">
            <div className="profile-header">
                <h1>{t('profile.title')}</h1>
                <p>{t('profile.subtitle')}</p>
            </div>

            <div className="profile-grid">
                {/* User Info Card */}
                <motion.div
                    className="profile-card user-card"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                >
                    <div
                        className={`user-avatar-container ${!avatar ? 'empty-avatar' : ''}`}
                        onClick={() => fileInputRef.current?.click()}
                    >
                        {avatar ? (
                            <img src={avatar} alt="Avatar" className="user-avatar-img" />
                        ) : (
                            <div className="user-avatar">
                                <Camera size={32} />
                                <span className="avatar-cta">{t('profile.addPhoto')}</span>
                            </div>
                        )}
                        {avatar && (
                            <div className="avatar-overlay">
                                <Camera size={20} />
                                <span>{t('profile.changePhoto')}</span>
                            </div>
                        )}
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleAvatarChange}
                            style={{ display: 'none' }}
                        />
                    </div>
                    {avatar && (
                        <button className="remove-avatar-btn" onClick={removeAvatar}>
                            <X size={14} /> {t('profile.remove')}
                        </button>
                    )}
                    <div className="user-info">
                        <h2>{user?.name || t('profile.flowmateUser')}</h2>
                        <p><Mail size={14} /> {user?.email || t('profile.noEmail')}</p>
                    </div>
                    <div className="user-badge">
                        <Award size={16} />
                        <span>{t('profile.proUser')}</span>
                    </div>
                </motion.div>

                {/* Stats Card */}
                <motion.div
                    className="profile-card stats-card"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                >
                    <h3>{t('profile.stats')}</h3>
                    <div className="stats-list">
                        <div className="stat-row">
                            <Calendar size={18} />
                            <span>{t('profile.totalPlan')}</span>
                            <strong>{stats?.totalPlans || 0}</strong>
                        </div>
                        <div className="stat-row">
                            <TrendingUp size={18} />
                            <span>{t('profile.moodLog')}</span>
                            <strong>{stats?.totalMoodLogs || 0}</strong>
                        </div>
                        <div className="stat-row">
                            <Award size={18} />
                            <span>{t('profile.streak')}</span>
                            <strong>{stats?.streakDays || 0} 🔥</strong>
                        </div>
                    </div>
                    <p className="member-since">
                        {t('profile.membership')}: {formatDate(stats?.memberSince || user?.createdAt)}
                    </p>
                </motion.div>

                {/* Preferences Card */}
                <motion.div
                    className="profile-card preferences-card"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                >
                    <h3>{t('profile.preferences')}</h3>

                    {/* Theme Toggle */}
                    <div className="preference-row">
                        <div className="pref-info">
                            {mode === 'dark' ? <Moon size={18} /> : <Sun size={18} />}
                            <span>{t('profile.theme')}</span>
                        </div>
                        <div className="toggle-group">
                            <button
                                className={`toggle-btn ${mode === 'light' ? 'active' : ''}`}
                                onClick={() => handlePreferenceChange('theme', 'light')}
                            >
                                <Sun size={16} /> {t('profile.light')}
                            </button>
                            <button
                                className={`toggle-btn ${mode === 'dark' ? 'active' : ''}`}
                                onClick={() => handlePreferenceChange('theme', 'dark')}
                            >
                                <Moon size={16} /> {t('profile.dark')}
                            </button>
                        </div>
                    </div>

                    {/* Accent Color Customizer */}
                    <ThemeCustomizer />

                    {/* Notifications Toggle */}
                    <div className="preference-row">
                        <div className="pref-info">
                            {preferences.notifications ? <Bell size={18} /> : <BellOff size={18} />}
                            <span>{t('profile.notifications')}</span>
                        </div>
                        <button
                            className={`switch ${preferences.notifications ? 'on' : ''}`}
                            onClick={() => handlePreferenceChange('notifications', !preferences.notifications)}
                        >
                            <span className="switch-handle"></span>
                        </button>
                    </div>

                    {/* Language */}
                    <div className="preference-row">
                        <div className="pref-info">
                            <Globe size={18} />
                            <span>{t('profile.language')}</span>
                        </div>
                        <select
                            value={preferences.language || i18n.language?.split('-')[0] || 'tr'}
                            onChange={(e) => handlePreferenceChange('language', e.target.value)}
                            className="pref-select"
                        >
                            <option value="tr">Türkçe</option>
                            <option value="en">English</option>
                        </select>
                    </div>

                    {message && <p className="save-message">{message}</p>}

                    <button
                        className="save-btn"
                        onClick={handleSave}
                        disabled={saving}
                    >
                        <Save size={18} />
                        {saving ? t('common.saving') : t('common.save')}
                    </button>
                </motion.div>

                {/* Security Card */}
                <motion.div
                    className="profile-card security-card"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                >
                    <h3>{t('profile.security')}</h3>

                    <button
                        className="security-btn"
                        onClick={() => setShowPasswordModal(true)}
                    >
                        <Lock size={18} />
                        {t('profile.changePassword')}
                    </button>

                    <button
                        className="logout-btn"
                        onClick={onLogout}
                    >
                        <LogOut size={18} />
                        {t('profile.logout')}
                    </button>
                </motion.div>

                {/* Badges Section - Full Width */}
                <motion.div
                    className="profile-card badges-card full-width"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                >
                    <BadgeSystem />
                </motion.div>
            </div>

            {/* Password Change Modal */}
            <AnimatePresence>
                {showPasswordModal && (
                    <motion.div
                        className="modal-overlay"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setShowPasswordModal(false)}
                    >
                        <motion.div
                            className="password-modal"
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="modal-header">
                                <h3><Lock size={20} /> {t('profile.changePassword')}</h3>
                                <button
                                    className="close-modal-btn"
                                    onClick={() => setShowPasswordModal(false)}
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            <form onSubmit={handlePasswordChange} className="password-form">
                                {/* Current Password */}
                                <div className="password-field">
                                    <label>{t('profile.currentPassword')}</label>
                                    <div className="password-input-wrapper">
                                        <input
                                            type={showPasswords.current ? 'text' : 'password'}
                                            value={passwordData.currentPassword}
                                            onChange={(e) => setPasswordData(prev => ({
                                                ...prev,
                                                currentPassword: e.target.value
                                            }))}
                                            placeholder={t('profile.currentPasswordPlaceholder')}
                                        />
                                        <button
                                            type="button"
                                            className="toggle-visibility"
                                            onClick={() => setShowPasswords(prev => ({
                                                ...prev,
                                                current: !prev.current
                                            }))}
                                        >
                                            {showPasswords.current ? <EyeOff size={18} /> : <Eye size={18} />}
                                        </button>
                                    </div>
                                </div>

                                {/* New Password */}
                                <div className="password-field">
                                    <label>{t('profile.newPassword')}</label>
                                    <div className="password-input-wrapper">
                                        <input
                                            type={showPasswords.new ? 'text' : 'password'}
                                            value={passwordData.newPassword}
                                            onChange={(e) => setPasswordData(prev => ({
                                                ...prev,
                                                newPassword: e.target.value
                                            }))}
                                            placeholder={t('profile.newPasswordPlaceholder')}
                                        />
                                        <button
                                            type="button"
                                            className="toggle-visibility"
                                            onClick={() => setShowPasswords(prev => ({
                                                ...prev,
                                                new: !prev.new
                                            }))}
                                        >
                                            {showPasswords.new ? <EyeOff size={18} /> : <Eye size={18} />}
                                        </button>
                                    </div>
                                </div>

                                {/* Confirm Password */}
                                <div className="password-field">
                                    <label>{t('profile.confirmPassword')}</label>
                                    <div className="password-input-wrapper">
                                        <input
                                            type={showPasswords.confirm ? 'text' : 'password'}
                                            value={passwordData.confirmPassword}
                                            onChange={(e) => setPasswordData(prev => ({
                                                ...prev,
                                                confirmPassword: e.target.value
                                            }))}
                                            placeholder={t('profile.confirmPasswordPlaceholder')}
                                        />
                                        <button
                                            type="button"
                                            className="toggle-visibility"
                                            onClick={() => setShowPasswords(prev => ({
                                                ...prev,
                                                confirm: !prev.confirm
                                            }))}
                                        >
                                            {showPasswords.confirm ? <EyeOff size={18} /> : <Eye size={18} />}
                                        </button>
                                    </div>
                                </div>

                                {passwordError && (
                                    <div className="password-error">
                                        <X size={16} /> {passwordError}
                                    </div>
                                )}

                                {passwordSuccess && (
                                    <div className="password-success">
                                        <Check size={16} /> {passwordSuccess}
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    className="change-password-btn"
                                    disabled={changingPassword}
                                >
                                    {changingPassword ? t('profile.changing') : t('profile.changePasswordBtn')}
                                </button>
                            </form>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
