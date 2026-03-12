/**
 * Security Middleware - CSRF Protection ve Input Sanitization
 * FlowMate Backend Güvenlik Katmanı
 */

import csrf from 'csurf';
import createDOMPurify from 'dompurify';
import { JSDOM } from 'jsdom';

// CSRF protection setup
export const csrfProtection = csrf({
    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict'
    }
});

// Input sanitization için DOM window oluştur
const window = new JSDOM('').window;
const DOMPurify = createDOMPurify(window);

/**
 * XSS korumalı input sanitization
 */
export const sanitizeInput = (input) => {
    if (typeof input !== 'string') return input;
    
    return DOMPurify.sanitize(input, {
        ALLOWED_TAGS: [
            'b', 'i', 'em', 'strong', 'u', 'span', 'p', 'br',
            'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'
        ],
        ALLOWED_ATTR: [
            'class', 'style', 'title'
        ],
        ALLOW_DATA_ATTR: false,
        FORBID_SCRIPT: true,
        FORBID_TAGS: ['script', 'object', 'embed', 'iframe', 'form', 'input', 'textarea']
    });
};

/**
 * MongoDB injection korumalı input sanitization
 */
export const sanitizeMongoInput = (input) => {
    if (typeof input !== 'string') return input;
    
    // MongoDB operatörlerini temizle
    return input.replace(/[\$]/g, '').replace(/\./g, '');
};

/**
 * Email validation
 */
export const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
};

/**
 * Password strength validation
 */
export const validatePasswordStrength = (password) => {
    const minLength = 8;
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumbers = /\d/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    
    const strength = {
        score: 0,
        feedback: []
    };
    
    if (password.length >= minLength) strength.score += 1;
    else strength.feedback.push(`En az ${minLength} karakter olmalı`);
    
    if (hasUpperCase) strength.score += 1;
    else strength.feedback.push('En az bir büyük harf içermeli');
    
    if (hasLowerCase) strength.score += 1;
    else strength.feedback.push('En az bir küçük harf içermeli');
    
    if (hasNumbers) strength.score += 1;
    else strength.feedback.push('En az bir rakam içermeli');
    
    if (hasSpecialChar) strength.score += 1;
    else strength.feedback.push('En az bir özel karakter içermeli');
    
    // Strength seviyesi
    if (strength.score <= 2) strength.level = 'weak';
    else if (strength.score <= 3) strength.level = 'medium';
    else strength.level = 'strong';
    
    return strength;
};

/**
 * Rate limiting için IP bazlı key
 */
export const getRateLimitKey = (req) => {
    const forwarded = req.headers['x-forwarded-for'];
    const ip = forwarded ? forwarded.split(',')[0] : req.connection.remoteAddress;
    return ip || 'unknown';
};

/**
 * Güvenli response headers
 */
export const setSecurityHeaders = (res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
};
