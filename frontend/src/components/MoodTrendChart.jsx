/**
 * MoodTrendChart - Gelişmiş Haftalık Mood/Enerji Trend Grafiği
 * Çoklu dataset: enerji, mood skoru, hareketli ortalama
 */
import { useMemo } from 'react';
import { Line } from 'react-chartjs-2';
import { TrendingUp, BarChart3 } from 'lucide-react';
import { motion } from 'framer-motion';
import './MoodTrendChart.css';

const moodScoreMap = {
    'mutlu': 9, 'üretken': 8, 'odaklı': 7,
    'nötr': 5, 'yorgun': 3, 'stresli': 2, 'mutsuz': 1
};

const moodEmojis = {
    'mutlu': '😊', 'mutsuz': '😔', 'nötr': '😐', 'üretken': '💪',
    'yorgun': '😴', 'stresli': '😰', 'odaklı': '🎯'
};

const moodColorMap = {
    'mutlu': '#4ade80', 'mutsuz': '#f87171', 'nötr': '#94a3b8',
    'üretken': '#818cf8', 'yorgun': '#fbbf24', 'stresli': '#ef4444', 'odaklı': '#3b82f6'
};

function computeMovingAvg(data, window = 3) {
    return data.map((_, i, arr) => {
        const start = Math.max(0, i - window + 1);
        const slice = arr.slice(start, i + 1);
        return +(slice.reduce((a, b) => a + b, 0) / slice.length).toFixed(1);
    });
}

export default function MoodTrendChart({ planHistory = [] }) {
    const chartData = useMemo(() => {
        if (planHistory.length === 0) return null;

        // Son 14 planı al ve tarihe göre sırala
        const sorted = [...planHistory]
            .sort((a, b) => new Date(a.timestamp || a.date) - new Date(b.timestamp || b.date))
            .slice(-14);

        const labels = sorted.map(p => {
            const d = new Date(p.timestamp || p.date);
            return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
        });

        const energies = sorted.map(p => p.energy || 5);
        const moodScores = sorted.map(p => moodScoreMap[p.mood] || 5);
        const moods = sorted.map(p => p.mood || 'nötr');
        const energyMA = computeMovingAvg(energies);

        return {
            labels,
            moods,
            datasets: [
                {
                    label: 'Enerji',
                    data: energies,
                    borderColor: '#6366f1',
                    backgroundColor: 'rgba(99, 102, 241, 0.08)',
                    fill: true,
                    tension: 0.4,
                    borderWidth: 2.5,
                    pointBackgroundColor: moods.map(m => moodColorMap[m] || '#6366f1'),
                    pointBorderColor: '#1a1f3e',
                    pointBorderWidth: 2,
                    pointRadius: 5,
                    pointHoverRadius: 8
                },
                {
                    label: 'Mood Skoru',
                    data: moodScores,
                    borderColor: '#22c55e',
                    backgroundColor: 'rgba(34, 197, 94, 0.06)',
                    fill: true,
                    tension: 0.4,
                    borderWidth: 2,
                    borderDash: [6, 3],
                    pointBackgroundColor: '#22c55e',
                    pointBorderColor: '#1a1f3e',
                    pointBorderWidth: 2,
                    pointRadius: 4,
                    pointHoverRadius: 7
                },
                {
                    label: 'Hareketli Ort.',
                    data: energyMA,
                    borderColor: 'rgba(251, 191, 36, 0.6)',
                    borderWidth: 1.5,
                    borderDash: [3, 3],
                    pointRadius: 0,
                    tension: 0.5,
                    fill: false
                }
            ]
        };
    }, [planHistory]);

    const options = useMemo(() => ({
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
            mode: 'index',
            intersect: false
        },
        plugins: {
            legend: {
                position: 'top',
                align: 'end',
                labels: {
                    color: '#9aa3c9',
                    padding: 16,
                    font: { size: 11, weight: 500 },
                    usePointStyle: true,
                    pointStyleWidth: 8
                }
            },
            tooltip: {
                backgroundColor: 'rgba(15, 19, 40, 0.95)',
                titleColor: '#e4e7ff',
                bodyColor: '#9aa3c9',
                borderColor: 'rgba(99, 102, 241, 0.3)',
                borderWidth: 1,
                padding: 14,
                displayColors: true,
                callbacks: {
                    afterTitle: (items) => {
                        if (!chartData?.moods) return '';
                        const idx = items[0]?.dataIndex;
                        const mood = chartData.moods[idx];
                        return `${moodEmojis[mood] || ''} ${mood || ''}`;
                    },
                    label: (ctx) => {
                        if (ctx.datasetIndex === 0) return ` Enerji: ${ctx.parsed.y}/10`;
                        if (ctx.datasetIndex === 1) return ` Mood: ${ctx.parsed.y}/10`;
                        return ` Ortalama: ${ctx.parsed.y}`;
                    }
                }
            }
        },
        scales: {
            y: {
                min: 0,
                max: 10,
                grid: { color: 'rgba(99, 102, 241, 0.07)' },
                ticks: {
                    color: '#6b7194',
                    stepSize: 2,
                    font: { size: 11 }
                }
            },
            x: {
                grid: { display: false },
                ticks: {
                    color: '#6b7194',
                    font: { size: 10 },
                    maxRotation: 0
                }
            }
        }
    }), [chartData]);

    // İstatistik özeti
    const summary = useMemo(() => {
        if (!planHistory.length) return null;
        const recent = planHistory.slice(-7);
        const avgEnergy = +(recent.reduce((s, p) => s + (p.energy || 5), 0) / recent.length).toFixed(1);
        const avgMood = +(recent.reduce((s, p) => s + (moodScoreMap[p.mood] || 5), 0) / recent.length).toFixed(1);
        const bestMood = recent.reduce((best, p) =>
            (moodScoreMap[p.mood] || 5) > (moodScoreMap[best.mood] || 5) ? p : best
            , recent[0]);
        return { avgEnergy, avgMood, bestMood: bestMood?.mood || 'nötr' };
    }, [planHistory]);

    if (!chartData) {
        return (
            <div className="mood-trend-card empty">
                <div className="mood-trend-empty-icon">📈</div>
                <p>Trend grafiği için plan oluşturun</p>
            </div>
        );
    }

    return (
        <motion.div
            className="mood-trend-card"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
        >
            <div className="mood-trend-header">
                <div className="mood-trend-title">
                    <TrendingUp size={20} />
                    <h3>Mood & Enerji Trendi</h3>
                </div>
                {summary && (
                    <div className="mood-trend-summary">
                        <span className="trend-stat">
                            ⚡ <strong>{summary.avgEnergy}</strong>
                        </span>
                        <span className="trend-stat">
                            {moodEmojis[summary.bestMood]} <strong>{summary.bestMood}</strong>
                        </span>
                    </div>
                )}
            </div>
            <div className="mood-trend-chart-area">
                <Line data={chartData} options={options} />
            </div>
            {summary && (
                <div className="mood-trend-footer">
                    <div className="trend-footer-item">
                        <BarChart3 size={14} />
                        <span>Son 7 gün ort. enerji: <strong>{summary.avgEnergy}</strong></span>
                    </div>
                    <div className="trend-footer-item">
                        <span>Ort. mood skoru: <strong>{summary.avgMood}/10</strong></span>
                    </div>
                </div>
            )}
        </motion.div>
    );
}
