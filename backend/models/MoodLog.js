/**
 * MoodLog Model - MongoDB Schema
 * Kullanıcı ruh hali ve enerji geçmişi
 */

import mongoose from 'mongoose';

const MoodLogSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    energy: {
        type: Number,
        required: true,
        min: 1,
        max: 10
    },
    mood: {
        type: String,
        required: true,
        trim: true
    },
    moodCategory: {
        type: String,
        enum: ['mutlu', 'mutsuz', 'nötr', 'üretken'],
        required: true
    },
    confidence: {
        type: Number,
        min: 0,
        max: 1
    },
    plan: {
        type: String,
        default: ''
    },
    mlAnalysis: {
        category: String,
        confidence: Number,
        advice: String,
        modelType: String
    },
    timeOfDay: {
        type: String,
        enum: ['sabah', 'öğle', 'akşam', 'gece']
    },
    date: {
        type: Date,
        default: Date.now,
        index: true
    }
}, {
    timestamps: true
});

// Kullanıcının son 7 günlük mood istatistikleri
MoodLogSchema.statics.getWeeklyStats = async function (userId) {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    return this.aggregate([
        {
            $match: {
                userId: new mongoose.Types.ObjectId(userId),
                date: { $gte: sevenDaysAgo }
            }
        },
        {
            $group: {
                _id: '$moodCategory',
                count: { $sum: 1 },
                avgEnergy: { $avg: '$energy' }
            }
        }
    ]);
};

// Kullanıcının enerji trendi
MoodLogSchema.statics.getEnergyTrend = async function (userId, days = 7) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    return this.find({
        userId,
        date: { $gte: startDate }
    })
        .select('energy mood moodCategory date')
        .sort({ date: 1 });
};

const MoodLog = mongoose.model('MoodLog', MoodLogSchema);

export default MoodLog;
