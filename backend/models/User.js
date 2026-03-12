/**
 * User Model - MongoDB Schema
 * FlowMate - Profesyonel Bitirme Projesi
 */

import mongoose from 'mongoose';
import bcrypt from 'bcrypt';

const UserSchema = new mongoose.Schema({
    email: {
        type: String,
        required: [true, 'E-posta adresi gereklidir'],
        unique: true,
        lowercase: true,
        trim: true,
        match: [/^\S+@\S+\.\S+$/, 'Geçerli bir e-posta adresi giriniz']
    },
    isEmailVerified: {
        type: Boolean,
        default: false
    },
    emailVerificationToken: {
        type: String,
        default: null
    },
    passwordResetToken: {
        type: String,
        default: null
    },
    passwordResetExpires: {
        type: Date,
        default: null
    },
    password: {
        type: String,
        required: [true, 'Şifre gereklidir'],
        minlength: [6, 'Şifre en az 6 karakter olmalıdır']
    },
    name: {
        type: String,
        trim: true,
        default: ''
    },
    avatar: {
        type: String,
        default: ''
    },
    preferences: {
        theme: {
            type: String,
            enum: ['light', 'dark'],
            default: 'dark'
        },
        notifications: {
            type: Boolean,
            default: true
        },
        language: {
            type: String,
            enum: ['tr', 'en'],
            default: 'tr'
        }
    },
    stats: {
        totalPlans: { type: Number, default: 0 },
        totalMoodLogs: { type: Number, default: 0 },
        totalCompletedActivities: { type: Number, default: 0 },
        streakDays: { type: Number, default: 0 },
        lastActiveDate: { type: Date, default: Date.now }
    },
    // Sync için ek alanlar
    chatHistory: {
        type: Array,
        default: []
    },
    currentPlan: {
        type: Object,
        default: null
    },
    settings: {
        type: Object,
        default: {}
    },
    lastSyncAt: {
        type: Date,
        default: null
    }
}, {
    timestamps: true // createdAt, updatedAt otomatik eklenir
});

// Şifre hashleme middleware
UserSchema.pre('save', async function (next) {
    if (!this.isModified('password')) return next();

    try {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
        next();
    } catch (error) {
        next(error);
    }
});

// Şifre doğrulama metodu
UserSchema.methods.comparePassword = async function (candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
};

// JSON dönüşümünde şifreyi gizle
UserSchema.methods.toJSON = function () {
    const user = this.toObject();
    delete user.password;
    return user;
};

const User = mongoose.model('User', UserSchema);

export default User;
