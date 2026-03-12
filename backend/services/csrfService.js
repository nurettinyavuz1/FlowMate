/**
 * CSRF Token Service - Basit CSRF koruması
 * Session tabanlı token yönetimi
 */

import crypto from 'crypto';

class CSRFService {
    constructor() {
        this.tokens = new Map(); // token -> { expires, used }
        this.cleanupInterval = 5 * 60 * 1000; // 5 dakika
        this.startCleanup();
    }

    // Yeni CSRF token oluştur
    generateToken() {
        const token = crypto.randomBytes(32).toString('hex');
        const expires = new Date(Date.now() + this.cleanupInterval);
        
        this.tokens.set(token, {
            expires,
            used: false
        });

        return token;
    }

    // Token doğrula
    validateToken(token) {
        const tokenData = this.tokens.get(token);
        
        if (!tokenData) {
            return false;
        }

        if (tokenData.used || tokenData.expires < new Date()) {
            this.tokens.delete(token);
            return false;
        }

        // Token'ı kullanıldı olarak işaretle
        tokenData.used = true;
        
        return true;
    }

    // Süresi geçmiş token'ları temizle
    cleanup() {
        const now = new Date();
        for (const [token, data] of this.tokens.entries()) {
            if (data.expires < now || data.used) {
                this.tokens.delete(token);
            }
        }
    }

    // Otomatik temizlik başlat
    startCleanup() {
        setInterval(() => {
            this.cleanup();
        }, this.cleanupInterval);
    }

    // Token sayısı (debug için)
    getTokenCount() {
        return this.tokens.size;
    }
}

// Singleton instance
const csrfService = new CSRFService();

export default csrfService;
