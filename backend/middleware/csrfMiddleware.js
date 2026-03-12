/**
 * CSRF Token Middleware
 * GET /api/csrf-token -> token döndürür
 * POST/PUT/DELETE -> token doğrular
 */

import csrfService from '../services/csrfService.js';

/**
 * GET /api/csrf-token
 * Yeni CSRF token döndürür
 */
export const getCSRFToken = (req, res) => {
    try {
        const token = csrfService.generateToken();
        
        // Token'ı cookie'de ve response'da gönder
        res.cookie('csrf-token', token, {
            httpOnly: false, // JavaScript erişimi için
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 5 * 60 * 1000 // 5 dakika
        });

        res.json({ 
            csrfToken: token,
            message: 'CSRF token oluşturuldu'
        });
    } catch (error) {
        console.error('CSRF token creation error:', error);
        res.status(500).json({ error: 'CSRF token oluşturulamadı' });
    }
};

/**
 * CSRF doğrulama middleware
 */
export const validateCSRFToken = (req, res, next) => {
    // Sadece state-changing işlemler için kontrol et
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
        return next();
    }

    try {
        const token = req.headers['x-csrf-token'] || 
                     req.body._csrf || 
                     req.cookies['csrf-token'];

        if (!token) {
            return res.status(403).json({ 
                error: 'CSRF token gerekli',
                message: 'Form güvenlik token\'ı eksik'
            });
        }

        if (!csrfService.validateToken(token)) {
            return res.status(403).json({ 
                error: 'Geçersiz CSRF token',
                message: 'Form güvenlik token\'ı geçersiz veya süresi geçmiş'
            });
        }

        next();
    } catch (error) {
        console.error('CSRF validation error:', error);
        res.status(500).json({ error: 'CSRF doğrulanamadı' });
    }
};
