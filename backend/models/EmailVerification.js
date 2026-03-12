/**
 * Email Verification Model - MongoDB Schema
 */

import mongoose from 'mongoose';

const emailVerificationSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
        lowercase: true,
        trim: true
    },
    token: {
        type: String,
        required: true,
        unique: true
    },
    type: {
        type: String,
        enum: ['verification', 'password_reset'],
        required: true
    },
    expiresAt: {
        type: Date,
        required: true,
        default: function() {
            // Verification: 24 saat, Password reset: 1 saat
            return new Date(Date.now() + (this.type === 'verification' ? 24 : 1) * 60 * 60 * 1000);
        }
    },
    used: {
        type: Boolean,
        default: false
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

// Otomatik temizlik - süresi geçmiş token'ları sil
emailVerificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model('EmailVerification', emailVerificationSchema);
