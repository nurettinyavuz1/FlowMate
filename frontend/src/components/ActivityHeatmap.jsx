/**
 * ActivityHeatmap Component
 * GitHub tarzı 90 günlük aktivite ısı haritası
 */

import { useState } from 'react';
import { motion } from 'framer-motion';
import './ActivityHeatmap.css';

export default function ActivityHeatmap({ planHistory = [] }) {
    const [tooltip, setTooltip] = useState({ show: false, x: 0, y: 0, date: '', count: 0 });

    // Son 90 günün verilerini hesapla
    const now = new Date();
    const planCountByDate = {};
    planHistory.forEach(plan => {
        const date = new Date(plan.timestamp || plan.date).toDateString();
        planCountByDate[date] = (planCountByDate[date] || 0) + 1;
    });
    const heatmapData = [];
    for (let i = 89; i >= 0; i--) {
        const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
        const dateString = date.toDateString();
        heatmapData.push({
            date,
            dateString,
            count: planCountByDate[dateString] || 0,
            level: getLevel(planCountByDate[dateString] || 0)
        });
    }

    // Yoğunluk seviyesi (0-4)
    function getLevel(count) {
        if (count === 0) return 0;
        if (count === 1) return 1;
        if (count <= 2) return 2;
        if (count <= 4) return 3;
        return 4;
    }

    // Haftaları grupla (7 günlük satırlar)
    const weeks = [];
    for (let i = 0; i < heatmapData.length; i += 7) {
        weeks.push(heatmapData.slice(i, i + 7));
    }

    // Tooltip göster
    const handleMouseEnter = (e, day) => {
        const rect = e.target.getBoundingClientRect();
        setTooltip({
            show: true,
            x: rect.left + rect.width / 2,
            y: rect.top - 10,
            date: day.date.toLocaleDateString('tr-TR', {
                day: 'numeric',
                month: 'long',
                year: 'numeric'
            }),
            count: day.count
        });
    };

    const handleMouseLeave = () => {
        setTooltip({ ...tooltip, show: false });
    };

    // Toplam aktivite
    const totalActivities = heatmapData.reduce((sum, d) => sum + d.count, 0);
    const activeDays = heatmapData.filter(d => d.count > 0).length;

    return (
        <div className="activity-heatmap">
            <div className="heatmap-header">
                <h3>📅 Aktivite Haritası</h3>
                <span className="heatmap-period">Son 90 gün</span>
            </div>

            <div className="heatmap-stats">
                <div className="heatmap-stat">
                    <span className="stat-number">{totalActivities}</span>
                    <span className="stat-label">Toplam Plan</span>
                </div>
                <div className="heatmap-stat">
                    <span className="stat-number">{activeDays}</span>
                    <span className="stat-label">Aktif Gün</span>
                </div>
            </div>

            <div className="heatmap-grid">
                {weeks.map((week, weekIndex) => (
                    <div key={weekIndex} className="heatmap-week">
                        {week.map((day, dayIndex) => (
                            <motion.div
                                key={dayIndex}
                                className={`heatmap-cell level-${day.level}`}
                                onMouseEnter={(e) => handleMouseEnter(e, day)}
                                onMouseLeave={handleMouseLeave}
                                whileHover={{ scale: 1.3 }}
                            />
                        ))}
                    </div>
                ))}
            </div>

            <div className="heatmap-legend">
                <span className="legend-label">Az</span>
                <div className="legend-cells">
                    <div className="heatmap-cell level-0" />
                    <div className="heatmap-cell level-1" />
                    <div className="heatmap-cell level-2" />
                    <div className="heatmap-cell level-3" />
                    <div className="heatmap-cell level-4" />
                </div>
                <span className="legend-label">Çok</span>
            </div>

            {/* Tooltip */}
            {tooltip.show && (
                <div
                    className="heatmap-tooltip"
                    style={{
                        left: tooltip.x,
                        top: tooltip.y,
                        transform: 'translate(-50%, -100%)'
                    }}
                >
                    <strong>{tooltip.date}</strong>
                    <span>{tooltip.count} plan</span>
                </div>
            )}
        </div>
    );
}
