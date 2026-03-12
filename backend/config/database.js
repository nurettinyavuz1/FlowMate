/**
 * MongoDB Database Configuration
 * FlowMate - Profesyonel Bitirme Projesi
 */

import mongoose from 'mongoose';

const connectDB = async () => {
    try {
        const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/flowmate';

        const conn = await mongoose.connect(mongoURI, {
            // Modern mongoose doesn't need these options but kept for clarity
        });

        console.log(`✅ MongoDB Bağlantısı Başarılı: ${conn.connection.host}`);

        // Connection event handlers
        mongoose.connection.on('error', (err) => {
            console.error('❌ MongoDB bağlantı hatası:', err);
        });

        mongoose.connection.on('disconnected', () => {
            console.warn('⚠️ MongoDB bağlantısı kesildi');
        });

        return conn;
    } catch (error) {
        console.error('❌ MongoDB bağlantı hatası:', error.message);
        // Fallback: JSON dosyası kullanmaya devam et
        console.log('📁 Fallback: JSON dosyası ile devam ediliyor...');
        return null;
    }
};

export default connectDB;
