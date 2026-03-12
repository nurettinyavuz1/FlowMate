/**
 * JWT Authentication Middleware
 */

import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'flowmate-secret-key-2024';

/**
 * Token doğrulama middleware
 */
export const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
        return res.status(401).json({ error: 'Erişim token\'ı gerekli' });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    } catch (error) {
        return res.status(403).json({ error: 'Geçersiz veya süresi dolmuş token' });
    }
};

/**
 * Optional auth - token varsa doğrula, yoksa devam et
 */
export const optionalAuth = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (token) {
        try {
            const decoded = jwt.verify(token, JWT_SECRET);
            req.user = decoded;
        } catch (error) {
            // Token geçersiz ama devam et
        }
    }
    next();
};

/**
 * JWT token oluştur
 */
export const generateToken = (user) => {
    return jwt.sign(
        {
            id: user._id || user.id,
            email: user.email
        },
        JWT_SECRET,
        { expiresIn: '7d' }
    );
};

export default { authenticateToken, optionalAuth, generateToken };
