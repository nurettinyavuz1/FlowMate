/**
 * Badge System - Başarı Rozetleri
 * Gamification ile kullanıcı motivasyonu
 */

import { motion } from 'framer-motion';
import { Lock, Sparkles, Award, Flame, Moon, Zap, Target, Calendar, Star } from 'lucide-react';
import './BadgeSystem.css';

// Rozet tanımları
const BADGES = [
    {
        id: 'first_plan',
        name: 'Başlangıç',
        description: 'İlk planını oluşturdun',
        icon: '🌱',
        lucideIcon: Award,
        color: '#4ade80',
        requirement: (stats) => stats.totalPlans >= 1
    },
    {
        id: 'streak_7',
        name: '7 Gün Serisi',
        description: '7 gün üst üste plan oluşturdun',
        icon: '🔥',
        lucideIcon: Flame,
        color: '#f97316',
        requirement: (stats) => stats.streak >= 7
    },
    {
        id: 'plans_10',
        name: 'Kararlı',
        description: '10 plan oluşturdun',
        icon: '⭐',
        lucideIcon: Star,
        color: '#fbbf24',
        requirement: (stats) => stats.totalPlans >= 10
    },
    {
        id: 'plans_50',
        name: 'Deneyimli',
        description: '50 plan oluşturdun',
        icon: '🏆',
        lucideIcon: Award,
        color: '#a855f7',
        requirement: (stats) => stats.totalPlans >= 50
    },
    {
        id: 'plans_100',
        name: 'Plan Ustası',
        description: '100 plan oluşturdun',
        icon: '💯',
        lucideIcon: Target,
        color: '#ec4899',
        requirement: (stats) => stats.totalPlans >= 100
    },
    {
        id: 'energy_master',
        name: 'Enerji Ustası',
        description: '10/10 enerji ile plan oluşturdun',
        icon: '⚡',
        lucideIcon: Zap,
        color: '#eab308',
        requirement: (stats) => stats.maxEnergy >= 10
    },
    {
        id: 'night_owl',
        name: 'Gece Kuşu',
        description: 'Gece yarısından sonra plan oluşturdun',
        icon: '🌙',
        lucideIcon: Moon,
        color: '#6366f1',
        requirement: (stats) => stats.hasNightPlan
    },
    {
        id: 'early_bird',
        name: 'Erken Kalkan',
        description: 'Sabah 6 dan önce plan oluşturdun',
        icon: '🌅',
        lucideIcon: Calendar,
        color: '#f472b6',
        requirement: (stats) => stats.hasEarlyPlan
    },
    {
        id: 'consistent',
        name: 'Tutarlı',
        description: '30 gün içinde 20 plan oluşturdun',
        icon: '💎',
        lucideIcon: Sparkles,
        color: '#22d3ee',
        requirement: (stats) => stats.monthlyPlans >= 20
    }
];

// İstatistik hesaplama helper
export function calculateBadgeStats() {
    try {
        const history = JSON.parse(localStorage.getItem('flowmate-plan-history') || '[]');

        const now = new Date();
        const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

        // Streak hesaplama
        let streak = 0;
        const sortedDates = [...new Set(
            history.map(p => new Date(p.timestamp).toDateString())
        )].sort((a, b) => new Date(b) - new Date(a));

        for (let i = 0; i < sortedDates.length; i++) {
            const date = new Date(sortedDates[i]);
            const expectedDate = new Date(now);
            expectedDate.setDate(expectedDate.getDate() - i);

            if (date.toDateString() === expectedDate.toDateString()) {
                streak++;
            } else {
                break;
            }
        }

        // Gece ve sabah planları
        const hasNightPlan = history.some(p => {
            const hour = new Date(p.timestamp).getHours();
            return hour >= 0 && hour < 5;
        });

        const hasEarlyPlan = history.some(p => {
            const hour = new Date(p.timestamp).getHours();
            return hour >= 5 && hour < 7;
        });

        // Son 30 gündeki planlar
        const monthlyPlans = history.filter(p =>
            new Date(p.timestamp) >= oneMonthAgo
        ).length;

        // Max enerji
        const maxEnergy = Math.max(...history.map(p => p.energy || 0), 0);

        return {
            totalPlans: history.length,
            streak,
            hasNightPlan,
            hasEarlyPlan,
            monthlyPlans,
            maxEnergy
        };
    } catch {
        return {
            totalPlans: 0,
            streak: 0,
            hasNightPlan: false,
            hasEarlyPlan: false,
            monthlyPlans: 0,
            maxEnergy: 0
        };
    }
}

// Rozet kartı bileşeni
function BadgeCard({ badge, unlocked, index }) {
    const Icon = badge.lucideIcon;

    return (
        <motion.div
            className={`badge-card ${unlocked ? 'unlocked' : 'locked'}`}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.05 }}
            whileHover={unlocked ? { scale: 1.05, y: -5 } : {}}
            style={unlocked ? {
                '--badge-color': badge.color,
                '--badge-glow': `${badge.color}40`
            } : {}}
        >
            <div className="badge-icon">
                {unlocked ? (
                    <span className="badge-emoji">{badge.icon}</span>
                ) : (
                    <Lock size={24} />
                )}
            </div>
            <div className="badge-info">
                <h4 className="badge-name">{badge.name}</h4>
                <p className="badge-description">{badge.description}</p>
            </div>
            {unlocked && (
                <motion.div
                    className="badge-sparkle"
                    animate={{
                        scale: [1, 1.2, 1],
                        opacity: [0.5, 1, 0.5]
                    }}
                    transition={{
                        duration: 2,
                        repeat: Infinity,
                        ease: "easeInOut"
                    }}
                >
                    <Sparkles size={16} />
                </motion.div>
            )}
        </motion.div>
    );
}

// Ana bileşen
export default function BadgeSystem() {
    const stats = calculateBadgeStats();

    const unlockedBadges = BADGES.filter(b => b.requirement(stats));
    const lockedBadges = BADGES.filter(b => !b.requirement(stats));

    return (
        <div className="badge-system">
            <div className="badge-header">
                <div className="badge-title">
                    <Award size={24} />
                    <h3>Başarı Rozetleri</h3>
                </div>
                <div className="badge-progress">
                    <span className="unlocked-count">{unlockedBadges.length}</span>
                    <span className="total-count">/ {BADGES.length}</span>
                </div>
            </div>

            <div className="badge-grid">
                {/* Kazanılmış rozetler önce */}
                {unlockedBadges.map((badge, index) => (
                    <BadgeCard
                        key={badge.id}
                        badge={badge}
                        unlocked={true}
                        index={index}
                    />
                ))}
                {/* Kilitli rozetler */}
                {lockedBadges.map((badge, index) => (
                    <BadgeCard
                        key={badge.id}
                        badge={badge}
                        unlocked={false}
                        index={unlockedBadges.length + index}
                    />
                ))}
            </div>

            {unlockedBadges.length === 0 && (
                <div className="no-badges">
                    <p>Henüz rozet kazanmadın. Plan oluşturmaya başla!</p>
                </div>
            )}
        </div>
    );
}
