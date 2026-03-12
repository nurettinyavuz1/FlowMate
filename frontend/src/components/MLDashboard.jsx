/**
 * MLDashboard - Gelişmiş ML Model Analitik Paneli
 * Naive Bayes model performansı, sınıf metrikleri ve güven dağılımı
 */

import { useState, useEffect, useMemo } from 'react';
import {
    Chart as ChartJS,
    RadialLinearScale,
    PointElement,
    LineElement,
    Filler,
    CategoryScale,
    LinearScale,
    BarElement,
    Tooltip,
    Legend
} from 'chart.js';
import { Radar, Bar } from 'react-chartjs-2';
import { Brain, Activity, BarChart3, Target, Cpu, Database, Layers, Award } from 'lucide-react';
import { motion } from 'framer-motion';
import './MLDashboard.css';

// Chart.js kayıt
ChartJS.register(
    RadialLinearScale,
    PointElement,
    LineElement,
    Filler,
    CategoryScale,
    LinearScale,
    BarElement,
    Tooltip,
    Legend
);

const classEmojis = {
    'mutlu': '😊',
    'mutsuz': '😔',
    'nötr': '😐',
    'üretken': '💪'
};

const classColors = {
    'mutlu': { bg: 'rgba(74, 222, 128, 0.2)', border: '#4ade80', solid: '#22c55e' },
    'mutsuz': { bg: 'rgba(248, 113, 113, 0.2)', border: '#f87171', solid: '#ef4444' },
    'nötr': { bg: 'rgba(148, 163, 184, 0.2)', border: '#94a3b8', solid: '#64748b' },
    'üretken': { bg: 'rgba(129, 140, 248, 0.2)', border: '#818cf8', solid: '#6366f1' }
};

export default function MLDashboard() {
    const [modelInfo, setModelInfo] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const classesAll = useMemo(() => ['mutlu', 'mutsuz', 'nötr', 'üretken'], []);

    // API'den model bilgisi al
    useEffect(() => {
        fetchModelInfo();
    }, []);

    const fetchModelInfo = async () => {
        try {
            setLoading(true);
            const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:4000';
            const res = await fetch(`${apiBase}/api/model-info`);
            if (!res.ok) throw new Error('Model info alınamadı');
            const data = await res.json();
            setModelInfo(data);
        } catch (e) {
            console.error('ML Dashboard hata:', e);
            setError(e.message);
        } finally {
            setLoading(false);
        }
    };

    // localStorage'dan güven dağılımı
    const confidenceData = useMemo(() => {
        try {
            const history = JSON.parse(localStorage.getItem('flowmate-plan-history') || '[]');
            const withML = history.filter(p => p.mlAnalysis?.confidence);

            if (withML.length === 0) return null;

            // Güven aralıkları
            const ranges = { '0-20%': 0, '20-40%': 0, '40-60%': 0, '60-80%': 0, '80-100%': 0 };
            withML.forEach(p => {
                const c = p.mlAnalysis.confidence * 100;
                if (c < 20) ranges['0-20%']++;
                else if (c < 40) ranges['20-40%']++;
                else if (c < 60) ranges['40-60%']++;
                else if (c < 80) ranges['60-80%']++;
                else ranges['80-100%']++;
            });

            // Sınıf dağılımı
            const categories = {};
            withML.forEach(p => {
                const cat = p.mlAnalysis.category || 'nötr';
                categories[cat] = (categories[cat] || 0) + 1;
            });

            return { ranges, categories, total: withML.length };
        } catch {
            return null;
        }
    }, []);

    const confusionFromHistory = useMemo(() => {
        try {
            const history = JSON.parse(localStorage.getItem('flowmate-plan-history') || '[]');
            const matrix = {};
            classesAll.forEach(a => { matrix[a] = {}; classesAll.forEach(p => { matrix[a][p] = 0; }); });
            let correct = 0;
            let total = 0;
            history.forEach(item => {
                const actual = String(item.mood || '').toLowerCase();
                const predicted = String(item.mlAnalysis?.category || '').toLowerCase();
                if (classesAll.includes(actual) && classesAll.includes(predicted)) {
                    matrix[actual][predicted] += 1;
                    total += 1;
                    if (actual === predicted) correct += 1;
                }
            });
            const accuracy = total > 0 ? correct / total : 0;
            return { matrix, total, correct, accuracy };
        } catch {
            return null;
        }
    }, [classesAll]);

    const abTestStats = useMemo(() => {
        try {
            const history = JSON.parse(localStorage.getItem('flowmate-plan-history') || '[]');
            const withFlag = history.filter(p => typeof p.mlAnalysis?.fallback_used !== 'undefined');
            const aCount = withFlag.filter(p => p.mlAnalysis?.fallback_used === false).length;
            const bCount = withFlag.filter(p => p.mlAnalysis?.fallback_used === true).length;
            const total = withFlag.length;
            const aPct = total ? Math.round((aCount / total) * 100) : 0;
            const bPct = total ? Math.round((bCount / total) * 100) : 0;
            return { aCount, bCount, total, aPct, bPct };
        } catch {
            return { aCount: 0, bCount: 0, total: 0, aPct: 0, bPct: 0 };
        }
    }, []);

    // Radar chart data - sınıf performansı 
    const radarData = useMemo(() => {
        if (!modelInfo?.evaluation?.classMetrics) return null;

        const classes = Object.keys(modelInfo.evaluation.classMetrics);
        const metrics = modelInfo.evaluation.classMetrics;

        return {
            labels: classes.map(c => `${classEmojis[c] || '📊'} ${c.charAt(0).toUpperCase() + c.slice(1)}`),
            datasets: [
                {
                    label: 'Precision',
                    data: classes.map(c => metrics[c].precision),
                    borderColor: '#6b75ff',
                    backgroundColor: 'rgba(107, 117, 255, 0.15)',
                    pointBackgroundColor: '#6b75ff',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    borderWidth: 2
                },
                {
                    label: 'Recall',
                    data: classes.map(c => metrics[c].recall),
                    borderColor: '#4ade80',
                    backgroundColor: 'rgba(74, 222, 128, 0.1)',
                    pointBackgroundColor: '#4ade80',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    borderWidth: 2
                },
                {
                    label: 'F1-Score',
                    data: classes.map(c => metrics[c].f1),
                    borderColor: '#f59e0b',
                    backgroundColor: 'rgba(245, 158, 11, 0.1)',
                    pointBackgroundColor: '#f59e0b',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    borderWidth: 2
                }
            ]
        };
    }, [modelInfo]);

    const radarOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'bottom',
                labels: { color: '#9aa3c9', padding: 16, font: { size: 12 } }
            }
        },
        scales: {
            r: {
                beginAtZero: true,
                max: 1,
                ticks: {
                    color: '#7a82a6',
                    backdropColor: 'transparent',
                    stepSize: 0.25
                },
                grid: { color: 'rgba(107, 117, 255, 0.15)' },
                pointLabels: { color: '#c4cbf5', font: { size: 12 } },
                angleLines: { color: 'rgba(107, 117, 255, 0.1)' }
            }
        }
    };

    // Confidence distribution bar chart
    const confidenceChartData = useMemo(() => {
        if (!confidenceData) return null;

        return {
            labels: Object.keys(confidenceData.ranges),
            datasets: [{
                label: 'Tahmin Sayısı',
                data: Object.values(confidenceData.ranges),
                backgroundColor: [
                    'rgba(239, 68, 68, 0.6)',
                    'rgba(245, 158, 11, 0.6)',
                    'rgba(148, 163, 184, 0.6)',
                    'rgba(59, 130, 246, 0.6)',
                    'rgba(74, 222, 128, 0.6)'
                ],
                borderColor: [
                    '#ef4444',
                    '#f59e0b',
                    '#94a3b8',
                    '#3b82f6',
                    '#4ade80'
                ],
                borderWidth: 1,
                borderRadius: 6
            }]
        };
    }, [confidenceData]);

    const confidenceChartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false },
            tooltip: {
                backgroundColor: 'rgba(26, 32, 64, 0.95)',
                titleColor: '#e4e7ff',
                bodyColor: '#9aa3c9',
                borderColor: 'rgba(107, 117, 255, 0.3)',
                borderWidth: 1
            }
        },
        scales: {
            y: {
                beginAtZero: true,
                grid: { color: 'rgba(107, 117, 255, 0.1)' },
                ticks: { color: '#7a82a6', stepSize: 1 }
            },
            x: {
                grid: { display: false },
                ticks: { color: '#7a82a6' }
            }
        }
    };

    if (loading) {
        return (
            <div className="ml-dashboard loading">
                <div className="ml-loading-spinner"></div>
                <span>ML model verileri yükleniyor...</span>
            </div>
        );
    }

    if (error || !modelInfo) {
        return (
            <div className="ml-dashboard error">
                <span className="ml-error-icon">⚠️</span>
                <span>ML model verileri alınamadı</span>
            </div>
        );
    }

    const evaluation = modelInfo.evaluation;
    const accuracy = evaluation ? Math.round(evaluation.accuracy * 100) : 0;
    const classes = evaluation?.classMetrics ? Object.keys(evaluation.classMetrics) : [];

    return (
        <motion.div
            className="ml-dashboard"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
        >
            {/* Section Header */}
            <div className="ml-section-header">
                <div className="ml-section-title">
                    <Brain size={22} />
                    <h2>ML Model Analitikleri</h2>
                </div>
                <div className="ml-section-badge">
                    <Cpu size={14} />
                    <span>Naive Bayes</span>
                </div>
            </div>

            {/* Top Stats Row */}
            <div className="ml-stats-row">
                <div className="ml-stat-card accuracy">
                    <div className="ml-stat-gauge">
                        <svg viewBox="0 0 100 100" className="gauge-svg">
                            <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(107,117,255,0.15)" strokeWidth="8" />
                            <circle
                                cx="50" cy="50" r="42" fill="none"
                                stroke={accuracy >= 70 ? '#4ade80' : accuracy >= 50 ? '#f59e0b' : '#ef4444'}
                                strokeWidth="8"
                                strokeDasharray={`${accuracy * 2.64} 264`}
                                strokeLinecap="round"
                                transform="rotate(-90 50 50)"
                                className="gauge-progress"
                            />
                        </svg>
                        <div className="gauge-value">
                            <span className="gauge-number">{accuracy}</span>
                            <span className="gauge-unit">%</span>
                        </div>
                    </div>
                    <div className="ml-stat-label">
                        <Target size={14} />
                        <span>Doğruluk</span>
                    </div>
                </div>

                <div className="ml-stat-card">
                    <div className="ml-stat-icon">
                        <Database size={20} />
                    </div>
                    <div className="ml-stat-info">
                        <span className="ml-stat-value">{evaluation?.totalSamples || 0}</span>
                        <span className="ml-stat-desc">Test Örneği</span>
                    </div>
                </div>

                <div className="ml-stat-card">
                    <div className="ml-stat-icon correct">
                        <Award size={20} />
                    </div>
                    <div className="ml-stat-info">
                        <span className="ml-stat-value">{evaluation?.correctPredictions || 0}</span>
                        <span className="ml-stat-desc">Doğru Tahmin</span>
                    </div>
                </div>

                <div className="ml-stat-card">
                    <div className="ml-stat-icon classes">
                        <Layers size={20} />
                    </div>
                    <div className="ml-stat-info">
                        <span className="ml-stat-value">{classes.length}</span>
                        <span className="ml-stat-desc">Sınıf</span>
                    </div>
                </div>
            </div>

            {/* Main Content Grid */}
            <div className="ml-content-grid">
                {/* Class Performance Table */}
                <div className="ml-card class-table">
                    <div className="ml-card-header">
                        <BarChart3 size={18} />
                        <h3>Sınıf Performansı</h3>
                    </div>
                    <div className="ml-class-list">
                        <div className="ml-class-header-row">
                            <span>Sınıf</span>
                            <span>Precision</span>
                            <span>Recall</span>
                            <span>F1</span>
                        </div>
                        {classes.map(cls => {
                            const m = evaluation.classMetrics[cls];
                            const color = classColors[cls] || classColors['nötr'];
                            return (
                                <div key={cls} className="ml-class-row">
                                    <div className="ml-class-name">
                                        <span className="ml-class-emoji">{classEmojis[cls] || '📊'}</span>
                                        <span>{cls}</span>
                                    </div>
                                    <div className="ml-metric-cell">
                                        <div className="ml-metric-bar"
                                            style={{ '--bar-width': `${m.precision * 100}%`, '--bar-color': color.border }}
                                        />
                                        <span>{(m.precision * 100).toFixed(0)}%</span>
                                    </div>
                                    <div className="ml-metric-cell">
                                        <div className="ml-metric-bar"
                                            style={{ '--bar-width': `${m.recall * 100}%`, '--bar-color': '#4ade80' }}
                                        />
                                        <span>{(m.recall * 100).toFixed(0)}%</span>
                                    </div>
                                    <div className="ml-metric-cell">
                                        <div className="ml-metric-bar"
                                            style={{ '--bar-width': `${m.f1 * 100}%`, '--bar-color': '#f59e0b' }}
                                        />
                                        <span>{(m.f1 * 100).toFixed(0)}%</span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Radar Chart */}
                {radarData && (
                    <div className="ml-card radar-card">
                        <div className="ml-card-header">
                            <Activity size={18} />
                            <h3>Performans Radari</h3>
                        </div>
                        <div className="ml-radar-container">
                            <Radar data={radarData} options={radarOptions} />
                        </div>
                    </div>
                )}
            </div>

            {/* Confidence Distribution */}
            {confidenceChartData && (
                <div className="ml-card confidence-card">
                    <div className="ml-card-header">
                        <Target size={18} />
                        <h3>Güven Dağılımı</h3>
                        <span className="ml-card-badge">{confidenceData.total} tahmin</span>
                    </div>
                    <div className="ml-confidence-container">
                        <Bar data={confidenceChartData} options={confidenceChartOptions} />
                    </div>
                </div>
            )}

            {/* Confusion Matrix */}
            {confusionFromHistory && confusionFromHistory.total > 0 && (
                <div className="ml-card confusion-card">
                    <div className="ml-card-header">
                        <BarChart3 size={18} />
                        <h3>Confusion Matrix (Kullanıcı Geçmişi)</h3>
                        <span className="ml-card-badge">
                            Doğruluk {Math.round(confusionFromHistory.accuracy * 100)}% · {confusionFromHistory.total} örnek
                        </span>
                    </div>
                    <div className="ml-confusion-grid">
                        <div className="ml-conf-row ml-conf-header">
                            <span>Gerçek \\ Tahmin</span>
                            {classesAll.map(c => <span key={`h-${c}`}>{c}</span>)}
                        </div>
                        {classesAll.map(actual => (
                            <div className="ml-conf-row" key={`r-${actual}`}>
                                <span className="ml-conf-actual">{actual}</span>
                                {classesAll.map(pred => (
                                    <span key={`c-${actual}-${pred}`} className="ml-conf-cell">
                                        {confusionFromHistory.matrix[actual][pred]}
                                    </span>
                                ))}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* A/B Test: Fallback vs AI Plan */}
            {abTestStats.total > 0 && (
                <div className="ml-card ab-card">
                    <div className="ml-card-header">
                        <BarChart3 size={18} />
                        <h3>A/B Test: AI vs Fallback</h3>
                        <span className="ml-card-badge">{abTestStats.total} örnek</span>
                    </div>
                    <div className="ml-ab-grid">
                        <div className="ml-ab-item">
                            <span className="ml-ab-label">AI Plan</span>
                            <span className="ml-ab-value">{abTestStats.aCount}</span>
                            <span className="ml-ab-pct">{abTestStats.aPct}%</span>
                        </div>
                        <div className="ml-ab-item">
                            <span className="ml-ab-label">Fallback Plan</span>
                            <span className="ml-ab-value">{abTestStats.bCount}</span>
                            <span className="ml-ab-pct">{abTestStats.bPct}%</span>
                        </div>
                    </div>
                </div>
            )}

            {/* Model Info Footer */}
            <div className="ml-model-footer">
                <div className="ml-footer-item">
                    <span className="ml-footer-label">Model</span>
                    <span className="ml-footer-value">{modelInfo.name}</span>
                </div>
                <div className="ml-footer-item">
                    <span className="ml-footer-label">Dil</span>
                    <span className="ml-footer-value">{modelInfo.language}</span>
                </div>
                <div className="ml-footer-item">
                    <span className="ml-footer-label">Görev</span>
                    <span className="ml-footer-value">{modelInfo.task}</span>
                </div>
            </div>
        </motion.div>
    );
}
