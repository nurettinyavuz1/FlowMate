/**
 * PersonalInsights Component
 * Kişisel istatistikler ve analiz kartları
 */

import { useMemo, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Clock, TrendingUp, BarChart3 } from 'lucide-react';
import './PersonalInsights.css';

const dayNames = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

const timeSlots = [
    { name: 'Sabah', range: '06:00-12:00', emoji: '🌅', start: 6, end: 12 },
    { name: 'Öğle', range: '12:00-17:00', emoji: '☀️', start: 12, end: 17 },
    { name: 'Akşam', range: '17:00-21:00', emoji: '🌆', start: 17, end: 21 },
    { name: 'Gece', range: '21:00-06:00', emoji: '🌙', start: 21, end: 6 }
];

export default function PersonalInsights({ planHistory = [] }) {
    const [nowTs, setNowTs] = useState(0);
    useEffect(() => {
        const id = setInterval(() => setNowTs(Date.now()), 60000);
        return () => clearInterval(id);
    }, []);
    // En aktif gün hesaplama
    const mostActiveDay = useMemo(() => {
        if (planHistory.length === 0) return null;

        const dayCounts = {};
        planHistory.forEach(plan => {
            const day = new Date(plan.timestamp || plan.date).getDay();
            dayCounts[day] = (dayCounts[day] || 0) + 1;
        });

        const maxDay = Object.entries(dayCounts).reduce((max, [day, count]) =>
            count > (max.count || 0) ? { day: parseInt(day), count } : max
            , { day: 0, count: 0 });

        return {
            name: dayNames[maxDay.day],
            count: maxDay.count,
            percentage: Math.round((maxDay.count / planHistory.length) * 100)
        };
    }, [planHistory]);

    // En aktif saat dilimi hesaplama
    const mostActiveTime = useMemo(() => {
        if (planHistory.length === 0) return null;

        const timeCounts = { Sabah: 0, Öğle: 0, Akşam: 0, Gece: 0 };

        planHistory.forEach(plan => {
            const hour = new Date(plan.timestamp || plan.date).getHours();

            if (hour >= 6 && hour < 12) timeCounts['Sabah']++;
            else if (hour >= 12 && hour < 17) timeCounts['Öğle']++;
            else if (hour >= 17 && hour < 21) timeCounts['Akşam']++;
            else timeCounts['Gece']++;
        });

        const maxSlot = Object.entries(timeCounts).reduce((max, [name, count]) =>
            count > (max.count || 0) ? { name, count } : max
            , { name: 'Sabah', count: 0 });

        const slot = timeSlots.find(s => s.name === maxSlot.name);

        return {
            ...slot,
            count: maxSlot.count,
            percentage: Math.round((maxSlot.count / planHistory.length) * 100)
        };
    }, [planHistory]);

    // Ortalama haftalık aktivite
    const weeklyAverage = useMemo(() => {
        if (planHistory.length === 0) return 0;

        const firstDate = new Date(Math.min(...planHistory.map(p =>
            new Date(p.timestamp || p.date).getTime()
        )));
        const weeks = Math.max(1, Math.ceil((nowTs - firstDate.getTime()) / (7 * 24 * 60 * 60 * 1000)));

        return (planHistory.length / weeks).toFixed(1);
    }, [planHistory, nowTs]);

    // Ortalama enerji (ruh haline göre)
    const energyByMood = useMemo(() => {
        if (planHistory.length === 0) return null;

        const moodEnergies = {};
        planHistory.forEach(plan => {
            const mood = plan.mood || 'nötr';
            if (!moodEnergies[mood]) moodEnergies[mood] = [];
            moodEnergies[mood].push(plan.energy || 5);
        });

        const best = Object.entries(moodEnergies).reduce((max, [mood, energies]) => {
            const avg = energies.reduce((a, b) => a + b, 0) / energies.length;
            return avg > (max.avg || 0) ? { mood, avg } : max;
        }, { mood: 'nötr', avg: 0 });

        return {
            mood: best.mood,
            avgEnergy: best.avg.toFixed(1)
        };
    }, [planHistory]);

    if (planHistory.length < 3) {
        return (
            <div className="personal-insights empty">
                <div className="insights-empty-icon">🔮</div>
                <p>Kişisel analiz için en az 3 plan gerekli</p>
            </div>
        );
    }

    return (
        <div className="personal-insights">
            <div className="insights-header">
                <h3>🔮 Kişisel Analizler</h3>
            </div>

            <div className="insights-grid">
                {/* En aktif gün */}
                <motion.div
                    className="insight-card"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                >
                    <div className="insight-icon day">
                        <Calendar size={20} />
                    </div>
                    <div className="insight-content">
                        <span className="insight-value">{mostActiveDay?.name || '—'}</span>
                        <span className="insight-label">En Aktif Gün</span>
                    </div>
                    {mostActiveDay && (
                        <div className="insight-badge">
                            %{mostActiveDay.percentage}
                        </div>
                    )}
                </motion.div>

                {/* En aktif saat */}
                <motion.div
                    className="insight-card"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                >
                    <div className="insight-icon time">
                        <Clock size={20} />
                    </div>
                    <div className="insight-content">
                        <span className="insight-value">
                            {mostActiveTime?.emoji} {mostActiveTime?.name || '—'}
                        </span>
                        <span className="insight-label">En Verimli Zaman</span>
                    </div>
                    {mostActiveTime && (
                        <div className="insight-badge">
                            %{mostActiveTime.percentage}
                        </div>
                    )}
                </motion.div>

                {/* Haftalık ortalama */}
                <motion.div
                    className="insight-card"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                >
                    <div className="insight-icon weekly">
                        <BarChart3 size={20} />
                    </div>
                    <div className="insight-content">
                        <span className="insight-value">{weeklyAverage}</span>
                        <span className="insight-label">Haftalık Ort. Plan</span>
                    </div>
                </motion.div>

                {/* En enerjik ruh hali */}
                <motion.div
                    className="insight-card"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                >
                    <div className="insight-icon energy">
                        <TrendingUp size={20} />
                    </div>
                    <div className="insight-content">
                        <span className="insight-value">{energyByMood?.mood || '—'}</span>
                        <span className="insight-label">En Enerjik Mod</span>
                    </div>
                    {energyByMood && (
                        <div className="insight-badge energy-badge">
                            ⚡ {energyByMood.avgEnergy}
                        </div>
                    )}
                </motion.div>
            </div>
        </div>
    );
}
