/**
 * Statistics Routes - Dashboard için
 */

import express from 'express';
import MoodLog from '../models/MoodLog.js';
import User from '../models/User.js';

const router = express.Router();

/**
 * GET /api/stats/weekly
 * Haftalık mood istatistikleri
 */
router.get('/weekly', async (req, res) => {
    try {
        const userId = req.user.id;

        // Haftalık mood dağılımı
        const moodStats = await MoodLog.getWeeklyStats(userId);

        // Enerji trendi
        const energyTrend = await MoodLog.getEnergyTrend(userId, 7);

        return res.json({
            moodDistribution: moodStats,
            energyTrend: energyTrend.map(log => ({
                date: log.date,
                energy: log.energy,
                mood: log.mood,
                category: log.moodCategory
            }))
        });
    } catch (error) {
        console.error('Haftalık istatistik hatası:', error);

        // Mock data (veritabanı yoksa)
        return res.json({
            moodDistribution: [
                { _id: 'mutlu', count: 3, avgEnergy: 7.5 },
                { _id: 'nötr', count: 2, avgEnergy: 5.0 },
                { _id: 'mutsuz', count: 1, avgEnergy: 3.0 },
                { _id: 'üretken', count: 1, avgEnergy: 8.0 }
            ],
            energyTrend: []
        });
    }
});

/**
 * GET /api/stats/monthly
 * Aylık özet
 */
router.get('/monthly', async (req, res) => {
    try {
        const userId = req.user.id;
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const logs = await MoodLog.find({
            userId,
            date: { $gte: thirtyDaysAgo }
        });

        const totalLogs = logs.length;
        const avgEnergy = logs.reduce((sum, log) => sum + log.energy, 0) / totalLogs || 0;

        const moodCounts = {};
        logs.forEach(log => {
            moodCounts[log.moodCategory] = (moodCounts[log.moodCategory] || 0) + 1;
        });

        const dominantMood = Object.entries(moodCounts)
            .sort((a, b) => b[1] - a[1])[0]?.[0] || 'nötr';

        return res.json({
            totalLogs,
            averageEnergy: Math.round(avgEnergy * 10) / 10,
            dominantMood,
            moodBreakdown: moodCounts
        });
    } catch (error) {
        console.error('Aylık istatistik hatası:', error);

        return res.json({
            totalLogs: 0,
            averageEnergy: 5,
            dominantMood: 'nötr',
            moodBreakdown: {}
        });
    }
});

/**
 * GET /api/stats/history
 * Plan geçmişi
 */
router.get('/history', async (req, res) => {
    try {
        const userId = req.user.id;
        const { limit = 10, page = 1 } = req.query;

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const logs = await MoodLog.find({ userId })
            .sort({ date: -1 })
            .skip(skip)
            .limit(parseInt(limit))
            .select('energy mood moodCategory plan date timeOfDay');

        const total = await MoodLog.countDocuments({ userId });

        return res.json({
            logs,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / parseInt(limit))
            }
        });
    } catch (error) {
        console.error('Geçmiş hatası:', error);
        return res.json({ logs: [], pagination: { page: 1, limit: 10, total: 0, pages: 0 } });
    }
});

/**
 * GET /api/stats/user
 * Kullanıcı istatistikleri
 */
router.get('/user', async (req, res) => {
    try {
        const userId = req.user.id;
        const user = await User.findById(userId).select('stats preferences createdAt');

        if (!user) {
            return res.json({
                totalPlans: 0,
                totalMoodLogs: 0,
                streakDays: 0,
                memberSince: new Date()
            });
        }

        return res.json({
            totalPlans: user.stats.totalPlans,
            totalMoodLogs: user.stats.totalMoodLogs,
            streakDays: user.stats.streakDays,
            lastActive: user.stats.lastActiveDate,
            memberSince: user.createdAt,
            preferences: user.preferences
        });
    } catch (error) {
        console.error('Kullanıcı stats hatası:', error);
        return res.json({
            totalPlans: 0,
            totalMoodLogs: 0,
            streakDays: 0,
            memberSince: new Date()
        });
    }
});

export default router;
