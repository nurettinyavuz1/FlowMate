/**
 * Dashboard Component - Gelişmiş Analitik Versiyon
 * Dönem seçici, ısı haritası ve kişisel istatistikler
 */

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import {
    Activity, Calendar, TrendingUp, Target,
    ArrowUp, ArrowDown, Clock, Zap, Brain, RefreshCw
} from 'lucide-react';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    ArcElement,
    Title,
    Tooltip,
    Legend,
    Filler
} from 'chart.js';
import { Line, Doughnut } from 'react-chartjs-2';
import { statsAPI } from '../api/flowmate';
import ActivityHeatmap from '../components/ActivityHeatmap';
import PersonalInsights from '../components/PersonalInsights';
import MoodTrendChart from '../components/MoodTrendChart';
import MLDashboard from '../components/MLDashboard';
import './Dashboard.css';

// Chart.js kayıt
ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    ArcElement,
    Title,
    Tooltip,
    Legend,
    Filler
);

const moodColors = {
    'mutlu': { bg: 'rgba(74, 222, 128, 0.2)', border: '#4ade80' },
    'mutsuz': { bg: 'rgba(248, 113, 113, 0.2)', border: '#f87171' },
    'nötr': { bg: 'rgba(148, 163, 184, 0.2)', border: '#94a3b8' },
    'üretken': { bg: 'rgba(129, 140, 248, 0.2)', border: '#818cf8' },
    'yorgun': { bg: 'rgba(251, 191, 36, 0.2)', border: '#fbbf24' },
    'stresli': { bg: 'rgba(239, 68, 68, 0.2)', border: '#ef4444' },
    'odaklı': { bg: 'rgba(59, 130, 246, 0.2)', border: '#3b82f6' }
};

const moodEmojis = {
    'mutlu': '😊',
    'mutsuz': '😔',
    'nötr': '😐',
    'üretken': '💪',
    'yorgun': '😴',
    'stresli': '😰',
    'odaklı': '🎯'
};

/**
 * LocalStorage'dan plan geçmişini oku ve işle
 */
function getPlanHistory() {
    try {
        const history = localStorage.getItem('flowmate-plan-history');
        if (history) {
            return JSON.parse(history);
        }
    } catch (e) {
        console.error('Plan history parse error:', e);
    }
    return [];
}

/**
 * Dönem bazlı verileri hesapla
 */
function calculatePeriodStats(planHistory, periodDays) {
    const now = new Date();
    const periodAgo = periodDays === 'all'
        ? new Date(0)
        : new Date(now.getTime() - periodDays * 24 * 60 * 60 * 1000);

    // Dönem planları
    const periodPlans = planHistory.filter(p => {
        const planDate = new Date(p.timestamp || p.date);
        return planDate >= periodAgo;
    });

    // Mood dağılımı
    const moodCounts = {};
    const moodEnergies = {};

    periodPlans.forEach(p => {
        const mood = p.mood || 'nötr';
        moodCounts[mood] = (moodCounts[mood] || 0) + 1;
        moodEnergies[mood] = moodEnergies[mood] || [];
        moodEnergies[mood].push(p.energy || 5);
    });

    const moodDistribution = Object.entries(moodCounts).map(([mood, count]) => ({
        _id: mood,
        count,
        avgEnergy: moodEnergies[mood].length > 0
            ? moodEnergies[mood].reduce((a, b) => a + b, 0) / moodEnergies[mood].length
            : 0
    }));

    // Enerji trendi - son N plan (max 14)
    const trendLimit = Math.min(periodPlans.length, 14);
    const energyTrend = periodPlans.slice(-trendLimit).map(p => ({
        date: p.timestamp || p.date || new Date().toISOString(),
        energy: p.energy || 5,
        category: p.mood || 'nötr'
    }));

    return {
        moodDistribution,
        energyTrend,
        totalPlans: periodPlans.length,
        allTimePlans: planHistory.length
    };
}

/**
 * Trend hesaplama - önceki hafta ile karşılaştırma
 */
function calculateTrend(planHistory) {
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

    const thisWeek = planHistory.filter(p => {
        const d = new Date(p.timestamp || p.date);
        return d >= weekAgo;
    });

    const lastWeek = planHistory.filter(p => {
        const d = new Date(p.timestamp || p.date);
        return d >= twoWeeksAgo && d < weekAgo;
    });

    const thisWeekAvg = thisWeek.length > 0
        ? thisWeek.reduce((sum, p) => sum + (p.energy || 5), 0) / thisWeek.length
        : 0;

    const lastWeekAvg = lastWeek.length > 0
        ? lastWeek.reduce((sum, p) => sum + (p.energy || 5), 0) / lastWeek.length
        : 0;

    if (lastWeekAvg === 0) return { value: 0, direction: 'neutral' };

    const change = ((thisWeekAvg - lastWeekAvg) / lastWeekAvg) * 100;
    return {
        value: Math.abs(change).toFixed(0),
        direction: change >= 0 ? 'up' : 'down'
    };
}

/**
 * Streak (ardışık gün) hesapla
 */
function calculateStreak(planHistory) {
    if (planHistory.length === 0) return 0;

    const sortedDates = planHistory
        .map(p => new Date(p.timestamp || p.date).toDateString())
        .filter((date, index, self) => self.indexOf(date) === index)
        .sort((a, b) => new Date(b) - new Date(a));

    let streak = 0;
    const today = new Date().toDateString();
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toDateString();

    // Bugün veya dün başlıyor mu?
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
}

export default function Dashboard() {
    const { t, i18n } = useTranslation();
    const [weeklyData, setWeeklyData] = useState({ moodDistribution: [], energyTrend: [] });
    const [planHistory, setPlanHistory] = useState([]);
    const [/* userStats */, /* setUserStats */] = useState(null);
    const [loading, setLoading] = useState(true);
    const [trend, setTrend] = useState({ value: 0, direction: 'neutral' });
    const [streak, setStreak] = useState(0);
    const [totalPlans, setTotalPlans] = useState(0);
    const [selectedPeriod, setSelectedPeriod] = useState(7);

    const periods = [
        { value: 7, label: t('dashboard.period7') },
        { value: 30, label: t('dashboard.period30') },
        { value: 'all', label: t('dashboard.periodAll') }
    ];

    useEffect(() => {
        loadDashboardData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Dönem değiştiğinde verileri yeniden hesapla
    useEffect(() => {
        if (planHistory.length > 0) {
            const stats = calculatePeriodStats(planHistory, selectedPeriod);
            setWeeklyData(stats);
        }
    }, [selectedPeriod, planHistory]);

    const loadDashboardData = useCallback(async () => {
        setLoading(true);

        try {
            // LocalStorage'dan plan geçmişi
            const history = getPlanHistory();
            setPlanHistory(history);

            // İlk yükleme için istatistikleri hesapla
            const stats = calculatePeriodStats(history, selectedPeriod);
            setWeeklyData(stats);
            setTotalPlans(stats.allTimePlans);

            // Trend hesapla
            const trendData = calculateTrend(history);
            setTrend(trendData);

            // Streak hesapla
            const streakDays = calculateStreak(history);
            setStreak(streakDays);

            try {
                await statsAPI.getUserStats();
            } catch { /* */ }
        } catch (error) {
            console.error('Dashboard data error:', error);
        } finally {
            setLoading(false);
        }
    }, [selectedPeriod]);

    // Chart data - Enerji trendi (memoized)
    const energyChartData = useMemo(() => ({
        labels: weeklyData.energyTrend?.length > 0
            ? weeklyData.energyTrend.map((d) => {
                const date = new Date(d.date);
                return date.toLocaleDateString(i18n.language === 'en' ? 'en-US' : 'tr-TR', { weekday: 'short' });
            })
            : ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'],
        datasets: [{
            label: t('dashboard.energyLabel'),
            data: weeklyData.energyTrend?.length > 0
                ? weeklyData.energyTrend.map(d => d.energy)
                : [0, 0, 0, 0, 0, 0, 0],
            borderColor: '#6b75ff',
            backgroundColor: 'rgba(107, 117, 255, 0.1)',
            fill: true,
            tension: 0.4,
            pointBackgroundColor: weeklyData.energyTrend?.map(d =>
                moodColors[d.category]?.border || '#6b75ff'
            ) || [],
            pointBorderColor: '#fff',
            pointBorderWidth: 2,
            pointRadius: 6
        }]
    }), [weeklyData.energyTrend, t, i18n.language]);

    // Chart options (memoized - değişmez)
    const energyChartOptions = useMemo(() => ({
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false },
            tooltip: {
                backgroundColor: 'rgba(26, 32, 64, 0.95)',
                titleColor: '#e4e7ff',
                bodyColor: '#9aa3c9',
                borderColor: 'rgba(107, 117, 255, 0.3)',
                borderWidth: 1,
                padding: 12,
                displayColors: false,
                callbacks: {
                    label: (context) => t('dashboard.energyTooltip', { value: context.parsed.y })
                }
            }
        },
        scales: {
            y: {
                min: 0,
                max: 10,
                grid: { color: 'rgba(107, 117, 255, 0.1)' },
                ticks: { color: '#7a82a6' }
            },
            x: {
                grid: { display: false },
                ticks: { color: '#7a82a6' }
            }
        }
    }), [t]);

    // Chart data - Mood dağılımı (memoized)
    const moodDistributionData = useMemo(() => ({
        labels: weeklyData.moodDistribution?.length > 0
            ? weeklyData.moodDistribution.map(d =>
                `${moodEmojis[d._id] || '📊'} ${d._id.charAt(0).toUpperCase() + d._id.slice(1)}`
            )
            : [t('dashboard.noData')],
        datasets: [{
            data: weeklyData.moodDistribution?.length > 0
                ? weeklyData.moodDistribution.map(d => d.count)
                : [1],
            backgroundColor: weeklyData.moodDistribution?.length > 0
                ? weeklyData.moodDistribution.map(d =>
                    moodColors[d._id]?.border || '#6b75ff'
                )
                : ['#4b5563'],
            borderWidth: 0,
            spacing: 2
        }]
    }), [weeklyData.moodDistribution, t]);

    // Doughnut options (memoized - değişmez)
    const doughnutOptions = useMemo(() => ({
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'bottom',
                labels: { color: '#9aa3c9', padding: 16, font: { size: 12 } }
            }
        },
        cutout: '70%'
    }), []);

    // Ortalama enerji (memoized)
    const avgEnergy = useMemo(() =>
        weeklyData.energyTrend?.length > 0
            ? (weeklyData.energyTrend.reduce((sum, d) => sum + d.energy, 0) / weeklyData.energyTrend.length).toFixed(1)
            : '—'
        , [weeklyData.energyTrend]);

    // Dominant mood (memoized)
    const dominantMood = useMemo(() =>
        weeklyData.moodDistribution?.reduce((max, d) =>
            d.count > (max?.count || 0) ? d : max, null)?._id || 'nötr'
        , [weeklyData.moodDistribution]);

    // No data state
    const hasData = weeklyData.energyTrend?.length > 0;

    if (loading) {
        return (
            <div className="dashboard loading-state">
                <div className="loading-spinner"></div>
                <p>{t('dashboard.loadingData')}</p>
            </div>
        );
    }

    return (
        <div className="dashboard">
            <div className="dashboard-header">
                <div>
                    <h1>{t('dashboard.title')}</h1>
                    <p>{t('dashboard.subtitle')}</p>
                </div>
                <div className="header-controls">
                    {/* Dönem Seçici */}
                    <div className="period-selector">
                        {periods.map(period => (
                            <button
                                key={period.value}
                                className={`period-btn ${selectedPeriod === period.value ? 'active' : ''}`}
                                onClick={() => setSelectedPeriod(period.value)}
                            >
                                {period.label}
                            </button>
                        ))}
                    </div>
                    <motion.button
                        className="refresh-btn"
                        onClick={loadDashboardData}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                    >
                        <RefreshCw size={18} />
                        <span>{t('dashboard.refresh')}</span>
                    </motion.button>
                </div>
            </div>

            {/* Quick Stats */}
            <div className="stats-grid">
                <motion.div
                    className="stat-card"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                >
                    <div className="stat-icon energy">
                        <Zap size={24} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{avgEnergy}</span>
                        <span className="stat-label">{t('dashboard.avgEnergy')}</span>
                    </div>
                    {hasData && trend.value > 0 && (
                        <div className={`stat-trend ${trend.direction}`}>
                            {trend.direction === 'up' ? <ArrowUp size={16} /> : <ArrowDown size={16} />}
                            <span>{trend.direction === 'up' ? '+' : '-'}{trend.value}%</span>
                        </div>
                    )}
                </motion.div>

                <motion.div
                    className="stat-card"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                >
                    <div className="stat-icon mood">
                        <Brain size={24} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">
                            {hasData ? `${moodEmojis[dominantMood] || '😐'} ${dominantMood}` : '—'}
                        </span>
                        <span className="stat-label">{t('dashboard.dominantMood')}</span>
                    </div>
                </motion.div>

                <motion.div
                    className="stat-card"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                >
                    <div className="stat-icon plans">
                        <Calendar size={24} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{totalPlans}</span>
                        <span className="stat-label">{t('dashboard.totalPlans')}</span>
                    </div>
                </motion.div>

                <motion.div
                    className="stat-card"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                >
                    <div className="stat-icon streak">
                        <Target size={24} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{streak}</span>
                        <span className="stat-label">{t('dashboard.streak')}</span>
                    </div>
                </motion.div>
            </div>

            {/* No Data Message */}
            {!hasData && (
                <motion.div
                    className="no-data-message"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                >
                    <div className="no-data-icon">📊</div>
                    <h3>{t('dashboard.noData')}</h3>
                    <p>{t('dashboard.noDataDesc')}</p>
                </motion.div>
            )}

            {/* Charts */}
            {hasData && (
                <div className="charts-grid">
                    <motion.div
                        className="chart-card energy-chart"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.5 }}
                    >
                        <div className="chart-header">
                            <h3><TrendingUp size={20} /> {t('dashboard.energyTrend')}</h3>
                            <span className="chart-period">
                                {selectedPeriod === 'all' ? t('dashboard.allTime') : t('dashboard.lastDays', { count: selectedPeriod })}
                            </span>
                        </div>
                        <div className="chart-container">
                            <Line data={energyChartData} options={energyChartOptions} />
                        </div>
                    </motion.div>

                    <motion.div
                        className="chart-card mood-chart"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.6 }}
                    >
                        <div className="chart-header">
                            <h3><Activity size={20} /> {t('dashboard.moodDistribution')}</h3>
                            <span className="chart-period">
                                {selectedPeriod === 'all' ? t('dashboard.allTime') : t('dashboard.lastDays', { count: selectedPeriod })}
                            </span>
                        </div>
                        <div className="chart-container doughnut">
                            <Doughnut data={moodDistributionData} options={doughnutOptions} />
                        </div>
                    </motion.div>
                </div>
            )}

            {/* ML Model Analitikleri */}
            <MLDashboard />

            {/* Mood & Enerji Trend Grafiği */}
            {hasData && (
                <MoodTrendChart planHistory={planHistory} />
            )}

            {/* Recent Activity */}
            {hasData && (
                <motion.div
                    className="activity-card"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.7 }}
                >
                    <div className="activity-header">
                        <h3><Clock size={20} /> {t('dashboard.recentActivities')}</h3>
                    </div>
                    <div className="activity-list">
                        {weeklyData.energyTrend?.slice(-5).reverse().map((log, i) => (
                            <div key={i} className="activity-item">
                                <div className="activity-emoji">
                                    {moodEmojis[log.category] || '📝'}
                                </div>
                                <div className="activity-details">
                                    <span className="activity-mood">{log.category || t('dashboard.record')}</span>
                                    <span className="activity-energy">{t('planCreator.energy')}: {log.energy}/10</span>
                                </div>
                                <div className="activity-date">
                                    {new Date(log.date).toLocaleDateString(i18n.language === 'en' ? 'en-US' : 'tr-TR', {
                                        day: 'numeric',
                                        month: 'short'
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                </motion.div>
            )}

            {/* Analytics Section */}
            {hasData && (
                <div className="analytics-grid">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.8 }}
                    >
                        <ActivityHeatmap planHistory={planHistory} />
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.9 }}
                    >
                        <PersonalInsights planHistory={planHistory} />
                    </motion.div>
                </div>
            )}
        </div>
    );
}
