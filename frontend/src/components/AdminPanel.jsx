/**
 * AdminPanel - Basik yönetim paneli
 * Kullanıcı yönetimi, sistem durumu, istatistikler
 */

import React, { useState, useEffect } from 'react';
import { Users, Activity, Database, Shield, TrendingUp, Settings, Eye, EyeOff } from 'lucide-react';
import './AdminPanel.css';

export default function AdminPanel() {
    const [activeTab, setActiveTab] = useState('overview');
    const [users, setUsers] = useState([]);
    const [stats, setStats] = useState({});
    const [loading, setLoading] = useState(true);
    const [showPasswords, setShowPasswords] = useState(false);

    // Verileri yükle
    useEffect(() => {
        loadDashboardData();
    }, [activeTab]);

    const loadDashboardData = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('flowmate-token');
            const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:4000';

            if (activeTab === 'users') {
                // Kullanıcı listesi (mock data - gerçek uygulamada backend'den gelir)
                const mockUsers = [
                    {
                        id: '1',
                        email: 'user1@example.com',
                        name: 'Ahmet Yılmaz',
                        isEmailVerified: true,
                        createdAt: '2024-01-15',
                        lastActive: '2024-02-24',
                        totalPlans: 45,
                        streakDays: 12
                    },
                    {
                        id: '2', 
                        email: 'user2@example.com',
                        name: 'Ayşe Demir',
                        isEmailVerified: false,
                        createdAt: '2024-01-20',
                        lastActive: '2024-02-23',
                        totalPlans: 23,
                        streakDays: 5
                    },
                    {
                        id: '3',
                        email: 'admin@flowmate.com',
                        name: 'Admin User',
                        isEmailVerified: true,
                        createdAt: '2024-01-01',
                        lastActive: '2024-02-24',
                        totalPlans: 156,
                        streakDays: 30
                    }
                ];
                setUsers(mockUsers);
            } else if (activeTab === 'overview') {
                // Sistem istatistikleri
                const mockStats = {
                    totalUsers: 1250,
                    activeUsers: 890,
                    totalPlans: 15420,
                    todayPlans: 342,
                    avgSessionTime: '12:45',
                    topMood: 'mutlu',
                    serverUptime: '99.8%',
                    dbStatus: 'MongoDB Connected',
                    mlAccuracy: 0.78
                };
                setStats(mockStats);
            }
        } catch (error) {
            console.error('Admin data loading error:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleUserAction = async (userId, action) => {
        try {
            // Gerçek uygulamada backend API çağrısı
            console.log(`${action} user ${userId}`);
            
            if (action === 'delete') {
                setUsers(prev => prev.filter(u => u.id !== userId));
            } else if (action === 'toggleVerification') {
                setUsers(prev => prev.map(u => 
                    u.id === userId ? { ...u, isEmailVerified: !u.isEmailVerified } : u
                ));
            }
        } catch (error) {
            console.error('User action error:', error);
        }
    };

    const renderOverview = () => (
        <div className="admin-overview">
            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon">
                        <Users size={32} />
                    </div>
                    <div className="stat-content">
                        <h3>{stats.totalUsers}</h3>
                        <p>Toplam Kullanıcı</p>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon">
                        <Activity size={32} />
                    </div>
                    <div className="stat-content">
                        <h3>{stats.activeUsers}</h3>
                        <p>Aktif Kullanıcı</p>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon">
                        <TrendingUp size={32} />
                    </div>
                    <div className="stat-content">
                        <h3>{stats.totalPlans}</h3>
                        <p>Toplam Plan</p>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon">
                        <Database size={32} />
                    </div>
                    <div className="stat-content">
                        <h3>{stats.dbStatus}</h3>
                        <p>Veritabanı</p>
                    </div>
                </div>
            </div>

            <div className="system-info">
                <h3>Sistem Durumu</h3>
                <div className="info-grid">
                    <div className="info-item">
                        <span className="info-label">Sunucu Süresi:</span>
                        <span className="info-value">{stats.serverUptime}</span>
                    </div>
                    <div className="info-item">
                        <span className="info-label">Ortalama Oturum:</span>
                        <span className="info-value">{stats.avgSessionTime}</span>
                    </div>
                    <div className="info-item">
                        <span className="info-label">Bugünkü Planlar:</span>
                        <span className="info-value">{stats.todayPlans}</span>
                    </div>
                    <div className="info-item">
                        <span className="info-label">ML Doğruluk:</span>
                        <span className="info-value">{(stats.mlAccuracy * 100).toFixed(1)}%</span>
                    </div>
                    <div className="info-item">
                        <span className="info-label">En Popüler Mood:</span>
                        <span className="info-value">{stats.topMood}</span>
                    </div>
                </div>
            </div>
        </div>
    );

    const renderUsers = () => (
        <div className="admin-users">
            <div className="users-header">
                <h3>Kullanıcı Yönetimi</h3>
                <div className="users-actions">
                    <button className="btn-primary">Yeni Kullanıcı</button>
                    <button className="btn-secondary">Export CSV</button>
                </div>
            </div>

            <div className="users-table">
                <table>
                    <thead>
                        <tr>
                            <th>Kullanıcı</th>
                            <th>Email</th>
                            <th>Durum</th>
                            <th>Kayıp</th>
                            <th>Son Aktif</th>
                            <th>Planlar</th>
                            <th>Streak</th>
                            <th>İşlemler</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map(user => (
                            <tr key={user.id}>
                                <td className="user-cell">
                                    <div className="user-avatar">
                                        {user.name.charAt(0).toUpperCase()}
                                    </div>
                                    <span>{user.name}</span>
                                </td>
                                <td>{user.email}</td>
                                <td>
                                    <span className={`status-badge ${user.isEmailVerified ? 'verified' : 'unverified'}`}>
                                        {user.isEmailVerified ? '✓ Doğrulanmış' : '⏳ Beklemede'}
                                    </span>
                                </td>
                                <td>{user.createdAt}</td>
                                <td>{user.lastActive}</td>
                                <td>{user.totalPlans}</td>
                                <td>{user.streakDays} gün</td>
                                <td>
                                    <div className="action-buttons">
                                        <button 
                                            onClick={() => handleUserAction(user.id, 'toggleVerification')}
                                            className="btn-sm"
                                        >
                                            {user.isEmailVerified ? 'İptal Et' : 'Doğrula'}
                                        </button>
                                        <button className="btn-sm btn-danger">Sil</button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );

    const renderSettings = () => (
        <div className="admin-settings">
            <h3>Sistem Ayarları</h3>
            <div className="settings-grid">
                <div className="setting-group">
                    <h4>Email Ayarları</h4>
                    <div className="setting-item">
                        <label>Email Gönderimi</label>
                        <select defaultValue="enabled">
                            <option value="enabled">Etkin</option>
                            <option value="disabled">Devre Dışı</option>
                        </select>
                    </div>
                    <div className="setting-item">
                        <label>SMTP Sunucu</label>
                        <input type="text" defaultValue="smtp.gmail.com" disabled />
                    </div>
                </div>

                <div className="setting-group">
                    <h4>Security Ayarları</h4>
                    <div className="setting-item">
                        <label>CSRF Koruma</label>
                        <select defaultValue="enabled">
                            <option value="enabled">Etkin</option>
                            <option value="disabled">Devre Dışı</option>
                        </select>
                    </div>
                    <div className="setting-item">
                        <label>Rate Limiting</label>
                        <input type="number" defaultValue="100" disabled />
                    </div>
                </div>

                <div className="setting-group">
                    <h4>ML Ayarları</h4>
                    <div className="setting-item">
                        <label>Model Tipi</label>
                        <select defaultValue="naive-bayes">
                            <option value="naive-bayes">Naive Bayes</option>
                            <option value="svm">SVM</option>
                        </select>
                    </div>
                    <div className="setting-item">
                        <label>Otomatik Retrain</label>
                        <select defaultValue="weekly">
                            <option value="weekly">Haftalık</option>
                            <option value="monthly">Aylık</option>
                            <option value="disabled">Devre Dışı</option>
                        </select>
                    </div>
                </div>
            </div>

            <div className="settings-actions">
                <button className="btn-primary">Ayarları Kaydet</button>
                <button className="btn-secondary">İptal</button>
            </div>
        </div>
    );

    if (loading) {
        return (
            <div className="admin-loading">
                <div className="loading-spinner"></div>
                <p>Yükleniyor...</p>
            </div>
        );
    }

    return (
        <div className="admin-panel">
            <div className="admin-header">
                <h1>🛡️ Admin Panel</h1>
                <div className="admin-user">
                    <span>Admin</span>
                    <Settings size={20} />
                </div>
            </div>

            <div className="admin-tabs">
                <button 
                    className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
                    onClick={() => setActiveTab('overview')}
                >
                    <Activity size={16} />
                    Genel Bakış
                </button>
                <button 
                    className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`}
                    onClick={() => setActiveTab('users')}
                >
                    <Users size={16} />
                    Kullanıcılar
                </button>
                <button 
                    className={`tab-btn ${activeTab === 'settings' ? 'active' : ''}`}
                    onClick={() => setActiveTab('settings')}
                >
                    <Settings size={16} />
                    Ayarlar
                </button>
            </div>

            <div className="admin-content">
                {activeTab === 'overview' && renderOverview()}
                {activeTab === 'users' && renderUsers()}
                {activeTab === 'settings' && renderSettings()}
            </div>
        </div>
    );
}
