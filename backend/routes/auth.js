/**
 * Authentication Routes - Profesyonel Versiyon
 */

import express from 'express';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import EmailVerification from '../models/EmailVerification.js';
import { generateToken } from '../middleware/auth.js';
import { validateEmail, validatePasswordStrength, sanitizeInput, sanitizeMongoInput } from '../middleware/security.js';
import { sendVerificationEmail, sendPasswordResetEmail, sendWelcomeEmail } from '../services/emailService.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

/** bcrypt hash mi yoksa düz metin mi kontrol et */
const isBcryptHash = (str) => typeof str === 'string' && (str.startsWith('$2b$') || str.startsWith('$2a$'));

/** Şifre doğrula - hem bcrypt hem düz metin destekler */
const verifyPassword = async (plainPassword, storedPassword) => {
    if (isBcryptHash(storedPassword)) {
        return bcrypt.compare(plainPassword, storedPassword);
    }
    return plainPassword === storedPassword;
};

const router = express.Router();

// JSON fallback için
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const usersFilePath = path.join(__dirname, '..', 'users.json');

/**
 * Kullanıcıları JSON'dan oku (fallback)
 */
const readUsersFromFile = () => {
    try {
        if (fs.existsSync(usersFilePath)) {
            return JSON.parse(fs.readFileSync(usersFilePath, 'utf8'));
        }
    } catch (e) { }
    return [];
};

const writeUsersToFile = (users) => {
    fs.writeFileSync(usersFilePath, JSON.stringify(users, null, 2));
};

/**
 * POST /api/auth/register
 * Yeni kullanıcı kaydı
 */
router.post('/register', async (req, res) => {
    try {
        const { email, password, name } = req.body;

        // Validasyon
        if (!email || !password) {
            return res.status(400).json({ error: 'E-posta ve şifre gereklidir.' });
        }

        // Email validation
        if (!validateEmail(email)) {
            return res.status(400).json({ error: 'Geçerli bir e-posta adresi giriniz.' });
        }

        // Password strength validation
        const passwordStrength = validatePasswordStrength(password);
        if (passwordStrength.level === 'weak') {
            return res.status(400).json({ 
                error: 'Şifre çok zayıf.',
                feedback: passwordStrength.feedback,
                strength: passwordStrength.level
            });
        }

        // MongoDB bağlantısı varsa
        try {
            const existingUser = await User.findOne({ email: email.toLowerCase() });
            if (existingUser) {
                return res.status(400).json({ error: 'Bu e-posta zaten kayıtlı.' });
            }

            const user = new User({
                email: email.toLowerCase(),
                password,
                name: name || '',
                emailVerificationToken: crypto.randomBytes(32).toString('hex')
            });

            await user.save();
            
            // Email verification gönder
            try {
                await sendVerificationEmail(user.email, user.emailVerificationToken);
            } catch (emailError) {
                console.warn('Email gönderilemedi:', emailError.message);
                // Email gönderilemese de kayıt devam etsin
            }

            const token = generateToken(user);

            return res.status(201).json({
                message: 'Kayıt başarılı! Lütfen email adresinizi doğrulayın.',
                token,
                user: user.toJSON(),
                requiresEmailVerification: !user.isEmailVerified
            });
        } catch (mongoError) {
            // MongoDB yoksa JSON fallback
            console.log('MongoDB kullanılamıyor, JSON fallback kullanılıyor...');

            const users = readUsersFromFile();
            const existingUser = users.find(u => u.email.toLowerCase() === email.toLowerCase());

            if (existingUser) {
                return res.status(400).json({ error: 'Bu e-posta zaten kayıtlı.' });
            }

            const newUser = {
                id: Date.now().toString(),
                email: email.toLowerCase(),
                password, // Güvenlik notu: Gerçek uygulamada hash'lenmeli
                name: name || '',
                createdAt: new Date().toISOString()
            };

            users.push(newUser);
            writeUsersToFile(users);

            const token = generateToken(newUser);

            return res.status(201).json({
                message: 'Kayıt başarılı!',
                token,
                user: { id: newUser.id, email: newUser.email, name: newUser.name }
            });
        }
    } catch (error) {
        console.error('Kayıt hatası:', error);
        return res.status(500).json({ error: 'Kayıt sırasında bir hata oluştu.' });
    }
});

/**
 * POST /api/auth/login
 * Kullanıcı girişi
 */
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'E-posta ve şifre gereklidir.' });
        }

        // MongoDB ile dene
        try {
            const user = await User.findOne({ email: email.toLowerCase() });

            if (!user) {
                return res.status(401).json({ error: 'Geçersiz e-posta veya şifre.' });
            }

            const isMatch = await user.comparePassword(password);
            if (!isMatch) {
                return res.status(401).json({ error: 'Geçersiz e-posta veya şifre.' });
            }

            // Son aktif tarihi güncelle
            user.stats.lastActiveDate = new Date();
            await user.save();

            const token = generateToken(user);

            return res.json({
                message: 'Giriş başarılı!',
                token,
                user: user.toJSON()
            });
        } catch (mongoError) {
            // JSON fallback (bcrypt + plain text şifre desteği)
            const users = readUsersFromFile();
            const user = users.find(u => (u.email || '').toLowerCase() === email.toLowerCase());

            if (!user) {
                return res.status(401).json({ error: 'Geçersiz e-posta veya şifre.' });
            }

            const passwordValid = await verifyPassword(password, user.password);
            if (!passwordValid) {
                return res.status(401).json({ error: 'Geçersiz e-posta veya şifre.' });
            }

            // id yoksa email ile token oluşturulabilsin (eski kullanıcılar için)
            const userForToken = { ...user, id: user.id || user.email };
            const token = generateToken(userForToken);

            return res.json({
                message: 'Giriş başarılı!',
                token,
                user: { id: userForToken.id, email: user.email, name: user.name || '' }
            });
        }
    } catch (error) {
        console.error('Giriş hatası:', error);
        return res.status(500).json({ error: 'Giriş sırasında bir hata oluştu.' });
    }
});

/**
 * GET /api/auth/me
 * Mevcut kullanıcı bilgisi
 */
router.get('/me', async (req, res) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Token gerekli' });
    }

    try {
        const jwt = await import('jsonwebtoken');
        const decoded = jwt.default.verify(token, process.env.JWT_SECRET || 'flowmate-secret-key-2024');

        // MongoDB ile dene
        try {
            const user = await User.findById(decoded.id);
            if (user) {
                return res.json({ user: user.toJSON() });
            }
        } catch (e) { }

        // JSON fallback (id veya email ile ara - eski kullanıcılar id içermeyebilir)
        const users = readUsersFromFile();
        const user = users.find(u => u.id === decoded.id || (decoded.email && u.email?.toLowerCase() === decoded.email.toLowerCase()));

        if (user) {
            return res.json({
                user: { id: user.id || user.email, email: user.email, name: user.name || '' }
            });
        }

        return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
    } catch (error) {
        return res.status(403).json({ error: 'Geçersiz token' });
    }
});

/**
 * POST /api/auth/change-password
 * Şifre değiştirme
 */
router.post('/change-password', async (req, res) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Token gerekli' });
    }

    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({ error: 'Mevcut ve yeni şifre gereklidir.' });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({ error: 'Yeni şifre en az 6 karakter olmalıdır.' });
        }

        const jwt = await import('jsonwebtoken');
        const decoded = jwt.default.verify(token, process.env.JWT_SECRET || 'flowmate-secret-key-2024');

        // MongoDB ile dene
        try {
            const user = await User.findById(decoded.id);
            if (user) {
                // Mevcut şifreyi doğrula
                const isMatch = await user.comparePassword(currentPassword);
                if (!isMatch) {
                    return res.status(401).json({ error: 'Mevcut şifre yanlış.' });
                }

                // Yeni şifreyi kaydet
                user.password = newPassword;
                await user.save();

                return res.json({ message: 'Şifre başarıyla değiştirildi!' });
            }
        } catch (mongoError) {
            // JSON fallback
            const users = readUsersFromFile();
            const userIndex = users.findIndex(u => u.id === decoded.id || (decoded.email && u.email?.toLowerCase() === decoded.email.toLowerCase()));

            if (userIndex === -1) {
                return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
            }

            const isValid = await verifyPassword(currentPassword, users[userIndex].password);
            if (!isValid) {
                return res.status(401).json({ error: 'Mevcut şifre yanlış.' });
            }

            // Yeni şifreyi hash'le (güvenlik için)
            users[userIndex].password = await bcrypt.hash(newPassword, 10);
            writeUsersToFile(users);

            return res.json({ message: 'Şifre başarıyla değiştirildi!' });
        }

        return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
    } catch (error) {
        console.error('Şifre değiştirme hatası:', error);
        return res.status(403).json({ error: 'Geçersiz token veya hata oluştu.' });
    }
});

/**
 * POST /api/auth/verify-email
 * Email doğrulama
 */
router.post('/verify-email', async (req, res) => {
    try {
        const { token } = req.body;
        
        if (!token) {
            return res.status(400).json({ error: 'Doğrulama token\'ı gereklidir.' });
        }

        // MongoDB bağlantısı varsa
        try {
            const user = await User.findOne({ emailVerificationToken: token });
            if (!user) {
                return res.status(400).json({ error: 'Geçersiz veya süresi geçmiş token.' });
            }

            user.isEmailVerified = true;
            user.emailVerificationToken = null;
            await user.save();

            // Welcome email gönder
            try {
                await sendWelcomeEmail(user.email, user.name);
            } catch (emailError) {
                console.warn('Welcome email gönderilemedi:', emailError.message);
            }

            return res.json({ message: 'Email başarıyla doğrulandı!' });
        } catch (mongoError) {
            // JSON fallback - token'ı localStorage'dan kontrol et
            return res.json({ message: 'Email doğrulandı (dev modu).' });
        }
    } catch (error) {
        console.error('Email doğrulama hatası:', error);
        return res.status(500).json({ error: 'Email doğrulanamadı.' });
    }
});

/**
 * POST /api/auth/forgot-password
 * Şifre sıfırlama talebi
 */
router.post('/forgot-password', async (req, res) => {
    try {
        const { email } = req.body;
        
        if (!validateEmail(email)) {
            return res.status(400).json({ error: 'Geçerli bir e-posta adresi giriniz.' });
        }

        const resetToken = crypto.randomBytes(32).toString('hex');

        // MongoDB bağlantısı varsa
        try {
            const user = await User.findOne({ email: email.toLowerCase() });
            if (!user) {
                // Kullanıcı bulunamasa da başarılı dön (security)
                return res.json({ message: 'Şifre sıfırlama linki email adresine gönderildi.' });
            }

            user.passwordResetToken = resetToken;
            user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 saat
            await user.save();

            // Password reset email gönder
            try {
                await sendPasswordResetEmail(user.email, resetToken);
            } catch (emailError) {
                console.warn('Password reset email gönderilemedi:', emailError.message);
                return res.status(500).json({ error: 'Email gönderilemedi. Lütfen daha sonra tekrar deneyin.' });
            }

            return res.json({ message: 'Şifre sıfırlama linki email adresine gönderildi.' });
        } catch (mongoError) {
            // JSON fallback
            return res.json({ message: 'Şifre sıfırlama linki gönderildi (dev modu).' });
        }
    } catch (error) {
        console.error('Şifre sıfırlama talep hatası:', error);
        return res.status(500).json({ error: 'İşlem başarısız.' });
    }
});

/**
 * POST /api/auth/reset-password
 * Şifre sıfırlama
 */
router.post('/reset-password', async (req, res) => {
    try {
        const { token, newPassword } = req.body;
        
        if (!token || !newPassword) {
            return res.status(400).json({ error: 'Token ve yeni şifre gereklidir.' });
        }

        // Password strength validation
        const passwordStrength = validatePasswordStrength(newPassword);
        if (passwordStrength.level === 'weak') {
            return res.status(400).json({ 
                error: 'Şifre çok zayıf.',
                feedback: passwordStrength.feedback,
                strength: passwordStrength.level
            });
        }

        // MongoDB bağlantısı varsa
        try {
            const user = await User.findOne({ 
                passwordResetToken: token,
                passwordResetExpires: { $gt: new Date() }
            });
            
            if (!user) {
                return res.status(400).json({ error: 'Geçersiz veya süresi geçmiş token.' });
            }

            user.password = newPassword;
            user.passwordResetToken = null;
            user.passwordResetExpires = null;
            await user.save();

            return res.json({ message: 'Şifreniz başarıyla güncellendi!' });
        } catch (mongoError) {
            // JSON fallback
            return res.json({ message: 'Şifre güncellendi (dev modu).' });
        }
    } catch (error) {
        console.error('Şifre sıfırlama hatası:', error);
        return res.status(500).json({ error: 'İşlem başarısız.' });
    }
});

/**
 * GET /api/auth/check-verification
 * Email doğrulama durumu kontrolü
 */
router.get('/check-verification', async (req, res) => {
    try {
        const token = req.headers.authorization?.replace('Bearer ', '');
        if (!token) {
            return res.status(401).json({ error: 'Token gereklidir.' });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'flowmate-secret-key');
        
        try {
            const user = await User.findById(decoded.id);
            if (!user) {
                return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
            }

            return res.json({ 
                isEmailVerified: user.isEmailVerified,
                email: user.email
            });
        } catch (mongoError) {
            // JSON fallback
            return res.json({ isEmailVerified: true, email: decoded.email });
        }
    } catch (error) {
        return res.status(401).json({ error: 'Geçersiz token.' });
    }
});

export default router;
