/**
 * Email Service - SMTP ile ücretsiz email gönderimi
 * Gmail SMTP kullanarak email verification ve password reset
 */

import nodemailer from 'nodemailer';

// Gmail SMTP transporter (ücretsiz)
const createTransporter = () => {
    return nodemailer.createTransporter({
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: process.env.SMTP_PORT || 587,
        secure: false,
        auth: {
            user: process.env.SMTP_USER || 'flowmate.app@gmail.com', // Gmail adresi
            pass: process.env.SMTP_PASS || 'app-password' // Gmail app password
        }
    });
};

/**
 * Email verification gönderimi
 */
export const sendVerificationEmail = async (email, verificationToken) => {
    try {
        const transporter = createTransporter();
        const verificationUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/verify-email?token=${verificationToken}`;
        
        const mailOptions = {
            from: `"FlowMate" <${process.env.SMTP_USER || 'flowmate.app@gmail.com'}>`,
            to: email,
            subject: 'FlowMate - Email Doğrulama',
            html: `
                <div style="max-width: 600px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif;">
                    <div style="text-align: center; margin-bottom: 30px;">
                        <h1 style="color: #667eea; margin: 0;">🌟 FlowMate</h1>
                        <p style="color: #666; margin: 5px 0;">Akıllı Günlük Planlayıcı</p>
                    </div>
                    
                    <div style="background: #f8f9fa; padding: 30px; border-radius: 10px; margin: 20px 0;">
                        <h2 style="color: #333; margin-top: 0;">Email Adresini Doğrula</h2>
                        <p style="color: #666; line-height: 1.6;">
                            FlowMate'e hoş geldin! Hesabını aktifleştirmek için aşağıdaki butona tıkla:
                        </p>
                        
                        <div style="text-align: center; margin: 30px 0;">
                            <a href="${verificationUrl}" 
                               style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
                                      color: white; padding: 15px 30px; text-decoration: none; 
                                      border-radius: 25px; font-weight: bold; display: inline-block;">
                                Email Doğrula
                            </a>
                        </div>
                        
                        <p style="color: #999; font-size: 14px; text-align: center;">
                            Bu buton 24 saat geçerlidir. Eğer buton çalışmazsa:<br>
                            <a href="${verificationUrl}" style="color: #667eea;">${verificationUrl}</a>
                        </p>
                    </div>
                    
                    <div style="text-align: center; color: #999; font-size: 12px; margin-top: 30px;">
                        <p>Bu email otomatik olarak gönderildi. Lütfen yanıtlamayın.</p>
                        <p>© 2026 FlowMate. Tüm hakları saklıdır.</p>
                    </div>
                </div>
            `
        };

        await transporter.sendMail(mailOptions);
        console.log(`Verification email sent to ${email}`);
        return true;
    } catch (error) {
        console.error('Email sending error:', error);
        return false;
    }
};

/**
 * Password reset email gönderimi
 */
export const sendPasswordResetEmail = async (email, resetToken) => {
    try {
        const transporter = createTransporter();
        const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password?token=${resetToken}`;
        
        const mailOptions = {
            from: `"FlowMate" <${process.env.SMTP_USER || 'flowmate.app@gmail.com'}>`,
            to: email,
            subject: 'FlowMate - Şifre Sıfırlama',
            html: `
                <div style="max-width: 600px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif;">
                    <div style="text-align: center; margin-bottom: 30px;">
                        <h1 style="color: #667eea; margin: 0;">🌟 FlowMate</h1>
                        <p style="color: #666; margin: 5px 0;">Akıllı Günlük Planlayıcı</p>
                    </div>
                    
                    <div style="background: #f8f9fa; padding: 30px; border-radius: 10px; margin: 20px 0;">
                        <h2 style="color: #333; margin-top: 0;">Şifreni Sıfırla</h2>
                        <p style="color: #666; line-height: 1.6;">
                            Şifre sıfırlama talebin aldık. Yeni şifre oluşturmak için aşağıdaki butona tıkla:
                        </p>
                        
                        <div style="text-align: center; margin: 30px 0;">
                            <a href="${resetUrl}" 
                               style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
                                      color: white; padding: 15px 30px; text-decoration: none; 
                                      border-radius: 25px; font-weight: bold; display: inline-block;">
                                Şifreyi Sıfırla
                            </a>
                        </div>
                        
                        <p style="color: #999; font-size: 14px; text-align: center;">
                            Bu link 1 saat geçerlidir. Eğer buton çalışmazsa:<br>
                            <a href="${resetUrl}" style="color: #667eea;">${resetUrl}</a>
                        </p>
                        
                        <div style="background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 20px 0;">
                            <p style="color: #856404; margin: 0; font-size: 14px;">
                                <strong>⚠️ Güvenlik Uyarısı:</strong> Bu emaili talep etmediyseniz lütfen dikkate almayın.
                            </p>
                        </div>
                    </div>
                    
                    <div style="text-align: center; color: #999; font-size: 12px; margin-top: 30px;">
                        <p>Bu email otomatik olarak gönderildi. Lütfen yanıtlamayın.</p>
                        <p>© 2026 FlowMate. Tüm hakları saklıdır.</p>
                    </div>
                </div>
            `
        };

        await transporter.sendMail(mailOptions);
        console.log(`Password reset email sent to ${email}`);
        return true;
    } catch (error) {
        console.error('Email sending error:', error);
        return false;
    }
};

/**
 * Welcome email gönderimi
 */
export const sendWelcomeEmail = async (email, name) => {
    try {
        const transporter = createTransporter();
        
        const mailOptions = {
            from: `"FlowMate" <${process.env.SMTP_USER || 'flowmate.app@gmail.com'}>`,
            to: email,
            subject: 'FlowMate\'e Hoş Geldin! 🎉',
            html: `
                <div style="max-width: 600px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif;">
                    <div style="text-align: center; margin-bottom: 30px;">
                        <h1 style="color: #667eea; margin: 0;">🌟 FlowMate</h1>
                        <p style="color: #666; margin: 5px 0;">Akıllı Günlük Planlayıcı</p>
                    </div>
                    
                    <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 10px; margin: 20px 0;">
                        <h2 style="margin-top: 0;">Hoş Geldin, ${name || 'Arkadaşım'}! 👋</h2>
                        <p style="line-height: 1.6;">
                            FlowMate ailesine katıldığın için çok mutluyuz! Artık yapay zeka destekli planlarla verimliliğini artırabilirsin.
                        </p>
                    </div>
                    
                    <div style="background: #f8f9fa; padding: 30px; border-radius: 10px; margin: 20px 0;">
                        <h3 style="color: #333; margin-top: 0;">🚀 Hemen Başla!</h3>
                        <ol style="color: #666; line-height: 1.8;">
                            <li>Enerji seviyeni seç (1-10)</li>
                            <li>Ruh halini belirt</li>
                            <li>AI destekli planını oluştur</li>
                            <li>Chatbot'tan yardım al</li>
                        </ol>
                        
                        <div style="text-align: center; margin: 30px 0;">
                            <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/app" 
                               style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
                                      color: white; padding: 15px 30px; text-decoration: none; 
                                      border-radius: 25px; font-weight: bold; display: inline-block;">
                                Plan Oluştur
                            </a>
                        </div>
                    </div>
                    
                    <div style="text-align: center; color: #999; font-size: 12px; margin-top: 30px;">
                        <p>Soruların mı var? <a href="mailto:support@flowmate.app" style="color: #667eea;">support@flowmate.app</a></p>
                        <p>© 2026 FlowMate. Tüm hakları saklıdır.</p>
                    </div>
                </div>
            `
        };

        await transporter.sendMail(mailOptions);
        console.log(`Welcome email sent to ${email}`);
        return true;
    } catch (error) {
        console.error('Email sending error:', error);
        return false;
    }
};
