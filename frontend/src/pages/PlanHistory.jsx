/**
 * Plan History Component
 * Kullanıcının oluşturduğu planların geçmişi
 */

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Calendar, Clock, Zap, Brain, Trash2, Search,
    ChevronDown, ChevronUp, Filter, Download, FileJson, FileText
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import './PlanHistory.css';

const moodEmojis = {
    'mutlu': '😊',
    'mutsuz': '😔',
    'nötr': '😐',
    'üretken': '💪',
    'yorgun': '😴',
    'stresli': '😰',
    'odaklı': '🎯'
};

const moodColors = {
    'mutlu': '#4ade80',
    'mutsuz': '#f87171',
    'nötr': '#94a3b8',
    'üretken': '#818cf8',
    'yorgun': '#fbbf24',
    'stresli': '#ef4444',
    'odaklı': '#3b82f6'
};

export default function PlanHistory() {
    const toast = useToast();
    const [plans, setPlans] = useState([]);
    const [filteredPlans, setFilteredPlans] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [moodFilter, setMoodFilter] = useState('all');
    const [expandedId, setExpandedId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [showExportMenu, setShowExportMenu] = useState(false);

    useEffect(() => {
        loadPlanHistory();
    }, []);

    useEffect(() => {
        filterPlans();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [plans, moodFilter, searchTerm]);

    const loadPlanHistory = () => {
        try {
            const history = localStorage.getItem('flowmate-plan-history');
            if (history) {
                setPlans(JSON.parse(history));
            }
        } catch (e) {
            console.error('Plan history load error:', e);
        } finally {
            setLoading(false);
        }
    };

    const filterPlans = useCallback(() => {
        let filtered = [...plans];

        // Mood filtresi
        if (moodFilter !== 'all') {
            filtered = filtered.filter(p => p.mood === moodFilter);
        }

        // Arama
        if (searchTerm.trim()) {
            const term = searchTerm.toLowerCase();
            filtered = filtered.filter(p =>
                p.plan?.toLowerCase().includes(term) ||
                p.mood?.toLowerCase().includes(term)
            );
        }

        setFilteredPlans(filtered);
    }, [plans, moodFilter, searchTerm]);

    const deletePlan = (id) => {
        const updated = plans.filter(p => p.id !== id);
        setPlans(updated);
        localStorage.setItem('flowmate-plan-history', JSON.stringify(updated));
    };

    const clearAllHistory = () => {
        if (window.confirm('Tüm plan geçmişini silmek istediğinize emin misiniz?')) {
            setPlans([]);
            localStorage.removeItem('flowmate-plan-history');
            toast.info('Tüm plan geçmişi silindi');
        }
    };

    // Export fonksiyonları
    const exportAsJSON = () => {
        if (filteredPlans.length === 0) {
            toast.warning('Dışa aktarılacak plan bulunamadı');
            return;
        }

        const dataStr = JSON.stringify(filteredPlans, null, 2);
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = url;
        link.download = `flowmate-plans-${new Date().toISOString().split('T')[0]}.json`;
        link.click();

        URL.revokeObjectURL(url);
        setShowExportMenu(false);
        toast.success(`${filteredPlans.length} plan JSON olarak indirildi`);
    };

    const exportAsText = () => {
        if (filteredPlans.length === 0) {
            toast.warning('Dışa aktarılacak plan bulunamadı');
            return;
        }

        let textContent = `FlowMate Plan Geçmişi\n`;
        textContent += `Oluşturma Tarihi: ${new Date().toLocaleString('tr-TR')}\n`;
        textContent += `Toplam Plan: ${filteredPlans.length}\n`;
        textContent += `${'='.repeat(50)}\n\n`;

        filteredPlans.forEach((plan, index) => {
            textContent += `Plan #${index + 1}\n`;
            textContent += `-`.repeat(30) + '\n';
            textContent += `Tarih: ${formatDate(plan.timestamp)}\n`;
            textContent += `Ruh Hali: ${moodEmojis[plan.mood] || ''} ${plan.mood}\n`;
            textContent += `Enerji: ${plan.energy}/10\n`;
            if (plan.mlAnalysis) {
                textContent += `ML Kategori: ${plan.mlAnalysis.category} (${Math.round((plan.mlAnalysis.confidence || 0) * 100)}%)\n`;
            }
            textContent += `\nPlan:\n${plan.plan}\n\n`;
        });

        const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = url;
        link.download = `flowmate-plans-${new Date().toISOString().split('T')[0]}.txt`;
        link.click();

        URL.revokeObjectURL(url);
        setShowExportMenu(false);
        toast.success(`${filteredPlans.length} plan metin olarak indirildi`);
    };

    const formatDate = (timestamp) => {
        const date = new Date(timestamp);
        return date.toLocaleDateString('tr-TR', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const formatRelativeDate = (timestamp) => {
        const now = new Date();
        const date = new Date(timestamp);
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 60) return `${diffMins} dakika önce`;
        if (diffHours < 24) return `${diffHours} saat önce`;
        if (diffDays < 7) return `${diffDays} gün önce`;
        return formatDate(timestamp);
    };

    const uniqueMoods = [...new Set(plans.map(p => p.mood))];

    if (loading) {
        return (
            <div className="plan-history loading-state">
                <div className="loading-spinner"></div>
                <p>Yükleniyor...</p>
            </div>
        );
    }

    return (
        <div className="plan-history">
            <div className="history-header">
                <div>
                    <h1>Plan Geçmişi</h1>
                    <p>Oluşturduğunuz tüm planlar</p>
                </div>
                <div className="header-actions">
                    {plans.length > 0 && (
                        <>
                            {/* Export Dropdown */}
                            <div className="export-dropdown">
                                <button
                                    className="export-btn"
                                    onClick={() => setShowExportMenu(!showExportMenu)}
                                >
                                    <Download size={16} />
                                    Dışa Aktar
                                    <ChevronDown size={14} className={showExportMenu ? 'rotated' : ''} />
                                </button>
                                {showExportMenu && (
                                    <motion.div
                                        className="export-menu"
                                        initial={{ opacity: 0, y: -10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                    >
                                        <button onClick={exportAsJSON}>
                                            <FileJson size={16} />
                                            JSON olarak indir
                                        </button>
                                        <button onClick={exportAsText}>
                                            <FileText size={16} />
                                            Metin olarak indir
                                        </button>
                                    </motion.div>
                                )}
                            </div>

                            <button className="clear-all-btn" onClick={clearAllHistory}>
                                <Trash2 size={16} />
                                Tümünü Sil
                            </button>
                        </>
                    )}
                </div>
            </div>

            {/* Filters */}
            {plans.length > 0 && (
                <div className="history-filters">
                    <div className="search-box">
                        <Search size={18} />
                        <input
                            type="text"
                            placeholder="Planlarda ara..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <div className="mood-filter">
                        <Filter size={16} />
                        <select
                            value={moodFilter}
                            onChange={(e) => setMoodFilter(e.target.value)}
                        >
                            <option value="all">Tüm Ruh Halleri</option>
                            {uniqueMoods.map(mood => (
                                <option key={mood} value={mood}>
                                    {moodEmojis[mood] || '📊'} {mood}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            )}

            {/* Stats Summary */}
            {plans.length > 0 && (
                <div className="history-stats">
                    <div className="stat-item">
                        <Calendar size={18} />
                        <span>{plans.length} Plan</span>
                    </div>
                    <div className="stat-item">
                        <Zap size={18} />
                        <span>Ort. Enerji: {(plans.reduce((sum, p) => sum + (p.energy || 0), 0) / plans.length).toFixed(1)}</span>
                    </div>
                </div>
            )}

            {/* Plan List */}
            <div className="history-list">
                {filteredPlans.length === 0 ? (
                    <motion.div
                        className="no-plans"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                    >
                        <div className="no-plans-icon">📋</div>
                        <h3>{plans.length === 0 ? 'Henüz plan oluşturmadınız' : 'Eşleşen plan bulunamadı'}</h3>
                        <p>{plans.length === 0 ? 'Ana sayfadan plan oluşturarak başlayın!' : 'Farklı bir arama terimi deneyin.'}</p>
                    </motion.div>
                ) : (
                    <AnimatePresence>
                        {filteredPlans.map((plan, index) => (
                            <motion.div
                                key={plan.id}
                                className={`plan-card ${expandedId === plan.id ? 'expanded' : ''}`}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -20 }}
                                transition={{ delay: index * 0.05 }}
                            >
                                <div
                                    className="plan-card-header"
                                    onClick={() => setExpandedId(expandedId === plan.id ? null : plan.id)}
                                >
                                    <div className="plan-mood-badge" style={{ backgroundColor: moodColors[plan.mood] || '#6b75ff' }}>
                                        {moodEmojis[plan.mood] || '📊'}
                                    </div>
                                    <div className="plan-meta">
                                        <div className="plan-title">
                                            <span className="mood-text">{plan.mood}</span>
                                            <span className="energy-text">
                                                <Zap size={14} /> {plan.energy}/10
                                            </span>
                                        </div>
                                        <div className="plan-date">
                                            <Clock size={12} />
                                            {formatRelativeDate(plan.timestamp)}
                                        </div>
                                    </div>
                                    <div className="plan-actions">
                                        <button
                                            className="delete-btn"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                deletePlan(plan.id);
                                            }}
                                            title="Bu planı sil"
                                        >
                                            <Trash2 size={14} />
                                            <span>Sil</span>
                                        </button>
                                        {expandedId === plan.id ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                                    </div>
                                </div>

                                <AnimatePresence>
                                    {expandedId === plan.id && (
                                        <motion.div
                                            className="plan-card-content"
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: 'auto', opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            transition={{ duration: 0.2 }}
                                        >
                                            {plan.mlAnalysis && (
                                                <div className="ml-info">
                                                    <Brain size={14} />
                                                    <span>
                                                        ML: {plan.mlAnalysis.category}
                                                        ({Math.round((plan.mlAnalysis.confidence || 0) * 100)}% güven)
                                                    </span>
                                                </div>
                                            )}
                                            <pre className="plan-text">{plan.plan}</pre>
                                            <div className="plan-full-date">
                                                📅 {formatDate(plan.timestamp)}
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                )}
            </div>
        </div>
    );
}
