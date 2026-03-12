/**
 * LandingPage Component
 * Profesyonel Tanıtım Sayfası
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import {
    Brain, Sparkles, Target, Calendar,
    TrendingUp, MessageCircle, Shield, Zap,
    ChevronRight, Star, Check
} from 'lucide-react';
import './LandingPage.css';

export default function LandingPage({ onGetStarted }) {
    const { t, i18n } = useTranslation();
    const [isVisible] = useState(true);

    const features = [
        { icon: Brain, titleKey: 'landing.featML', descKey: 'landing.featMLDesc' },
        { icon: Calendar, titleKey: 'landing.featPlan', descKey: 'landing.featPlanDesc' },
        { icon: TrendingUp, titleKey: 'landing.featProgress', descKey: 'landing.featProgressDesc' },
        { icon: MessageCircle, titleKey: 'landing.featChatbot', descKey: 'landing.featChatbotDesc' }
    ];

    const stats = [
        { value: '95%', labelKey: 'landing.statML' },
        { value: '4', labelKey: 'landing.statMood' },
        { value: '24/7', labelKey: 'landing.statAI' },
        { value: '100%', labelKey: 'landing.statLanguage' }
    ];

    const testimonials = [
        { name: 'Ahmet Y.', roleKey: 'landing.testimonial1Role', textKey: 'landing.testimonial1Text', rating: 5 },
        { name: 'Elif K.', roleKey: 'landing.testimonial2Role', textKey: 'landing.testimonial2Text', rating: 5 },
        { name: 'Mehmet S.', roleKey: 'landing.testimonial3Role', textKey: 'landing.testimonial3Text', rating: 5 }
    ];

    return (
        <div className="landing-page">
            {/* Language Switcher - Top Right */}
            <div style={{ position: 'fixed', top: 20, right: 20, zIndex: 1000 }}>
                <select
                    value={i18n.language?.split('-')[0] || 'tr'}
                    onChange={(e) => { i18n.changeLanguage(e.target.value); localStorage.setItem('flowmate-language', e.target.value); }}
                    style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid rgba(107,117,255,0.4)', background: 'rgba(26,32,64,0.8)', color: '#e4e7ff', cursor: 'pointer' }}
                >
                    <option value="tr">Türkçe</option>
                    <option value="en">English</option>
                </select>
            </div>

            {/* Hero Section */}
            <section className="hero-section">
                <motion.div
                    className="hero-content"
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: isVisible ? 1 : 0, y: isVisible ? 0 : 30 }}
                    transition={{ duration: 0.8 }}
                >
                    <div className="hero-badge">
                        <Sparkles size={16} />
                        <span>{t('landing.badge')}</span>
                    </div>

                    <h1 className="hero-title">
                        {t('landing.heroTitle')}
                        <span className="gradient-text">{t('landing.heroTitleHighlight')}</span>
                    </h1>

                    <p className="hero-subtitle">
                        {t('landing.heroSubtitle')}
                    </p>

                    <div className="hero-actions">
                        <motion.button
                            className="btn-primary"
                            onClick={onGetStarted}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                        >
                            {t('landing.getStarted')}
                            <ChevronRight size={20} />
                        </motion.button>
                        <button
                            className="btn-secondary"
                            onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })}
                        >
                            {t('landing.howItWorks')}
                        </button>
                    </div>

                    {/* Stats */}
                    <div className="hero-stats">
                        {stats.map((stat, i) => (
                            <motion.div
                                key={i}
                                className="stat-item"
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.5 + i * 0.1 }}
                            >
                                <span className="stat-value">{stat.value}</span>
                                <span className="stat-label">{t(stat.labelKey)}</span>
                            </motion.div>
                        ))}
                    </div>
                </motion.div>

                {/* Hero Visual */}
                <motion.div
                    className="hero-visual"
                    initial={{ opacity: 0, x: 50 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.8, delay: 0.3 }}
                >
                    <div className="app-preview">
                        <div className="preview-header">
                            <div className="preview-dots">
                                <span></span><span></span><span></span>
                            </div>
                            <span>FlowMate</span>
                        </div>
                        <div className="preview-content">
                            <div className="preview-mood">
                                <Brain className="preview-icon" />
                                <span>{t('planCreator.mood')}: {t('moods.mutlu')} 😊</span>
                                <div className="confidence-bar">
                                    <div className="confidence-fill" style={{ width: '92%' }}></div>
                                </div>
                                <span className="confidence-text">92% {t('planCreator.confidence')}</span>
                            </div>
                            <div className="preview-plan">
                                <p>🌅 08:00 - Güne enerjik başla</p>
                                <p>💪 10:00 - Önemli görevleri tamamla</p>
                                <p>☕ 12:00 - Öğle molası</p>
                            </div>
                        </div>
                    </div>
                </motion.div>
            </section>

            {/* Features Section */}
            <section className="features-section">
                <div className="section-header">
                    <h2>{t('landing.features')}</h2>
                    <p>{t('landing.featuresSubtitle')}</p>
                </div>

                <div className="features-grid">
                    {features.map((feature, i) => (
                        <motion.div
                            key={i}
                            className="feature-card"
                            initial={{ opacity: 0, y: 30 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.1 }}
                            viewport={{ once: true }}
                        >
                            <div className="feature-icon">
                                <feature.icon size={28} />
                            </div>
                            <h3>{t(feature.titleKey)}</h3>
                            <p>{t(feature.descKey)}</p>
                        </motion.div>
                    ))}
                </div>
            </section>

            {/* How It Works - Enhanced */}
            <section className="how-section" id="how-it-works">
                <div className="section-header">
                    <motion.div
                        className="section-badge"
                        initial={{ opacity: 0, scale: 0.8 }}
                        whileInView={{ opacity: 1, scale: 1 }}
                        viewport={{ once: true }}
                    >
                        <Zap size={16} />
                        <span>{t('landing.stepBadge')}</span>
                    </motion.div>
                    <h2>{t('landing.howTitle')}</h2>
                    <p>{t('landing.howSubtitle')}</p>
                </div>

                <div className="steps-container">
                    {/* Step 1 */}
                    <motion.div
                        className="step-card"
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                        viewport={{ once: true }}
                    >
                        <div className="step-number">1</div>
                        <div className="step-icon energy-icon">⚡</div>
                        <h3>{t('landing.step1Title')}</h3>
                        <p>{t('landing.step1Desc')}</p>
                        <div className="step-features">
                            <span>🎚️ {t('landing.step1Features.0')}</span>
                            <span>🎭 {t('landing.step1Features.1')}</span>
                        </div>
                    </motion.div>

                    <div className="step-connector">
                        <div className="connector-line"></div>
                        <div className="connector-arrow">→</div>
                    </div>

                    {/* Step 2 */}
                    <motion.div
                        className="step-card highlight"
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                        viewport={{ once: true }}
                    >
                        <div className="step-number">2</div>
                        <div className="step-icon ai-icon">🧠</div>
                        <h3>{t('landing.step2Title')}</h3>
                        <p>{t('landing.step2Desc')}</p>
                        <div className="step-features">
                            <span>🔬 {t('landing.step2Features.0')}</span>
                            <span>🎯 {t('landing.step2Features.1')}</span>
                        </div>
                    </motion.div>

                    <div className="step-connector">
                        <div className="connector-line"></div>
                        <div className="connector-arrow">→</div>
                    </div>

                    {/* Step 3 */}
                    <motion.div
                        className="step-card"
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 }}
                        viewport={{ once: true }}
                    >
                        <div className="step-number">3</div>
                        <div className="step-icon plan-icon">📋</div>
                        <h3>{t('landing.step3Title')}</h3>
                        <p>{t('landing.step3Desc')}</p>
                        <div className="step-features">
                            <span>🤖 {t('landing.step3Features.0')}</span>
                            <span>📊 {t('landing.step3Features.1')}</span>
                        </div>
                    </motion.div>
                </div>

                {/* Extra Info */}
                <motion.div
                    className="how-extra"
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    transition={{ delay: 0.4 }}
                    viewport={{ once: true }}
                >
                    <div className="extra-item">
                        <Shield size={20} />
                        <span>{t('landing.privacy')}</span>
                    </div>
                    <div className="extra-item">
                        <Zap size={20} />
                        <span>{t('landing.instant')}</span>
                    </div>
                    <div className="extra-item">
                        <Target size={20} />
                        <span>{t('landing.scientific')}</span>
                    </div>
                </motion.div>
            </section>

            {/* Testimonials */}
            <section className="testimonials-section">
                <div className="section-header">
                    <h2>{t('landing.testimonials')}</h2>
                    <p>{t('landing.testimonialsSubtitle')}</p>
                </div>

                <div className="testimonials-grid">
                    {testimonials.map((testimonial, i) => (
                        <motion.div
                            key={i}
                            className="testimonial-card"
                            initial={{ opacity: 0, scale: 0.9 }}
                            whileInView={{ opacity: 1, scale: 1 }}
                            transition={{ delay: i * 0.1 }}
                            viewport={{ once: true }}
                        >
                            <div className="testimonial-stars">
                                {[...Array(testimonial.rating)].map((_, j) => (
                                    <Star key={j} size={16} fill="#fbbf24" color="#fbbf24" />
                                ))}
                            </div>
                            <p className="testimonial-text">"{t(testimonial.textKey)}"</p>
                            <div className="testimonial-author">
                                <div className="author-avatar">{testimonial.name[0]}</div>
                                <div>
                                    <strong>{testimonial.name}</strong>
                                    <span>{t(testimonial.roleKey)}</span>
                                </div>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </section>

            {/* CTA Section */}
            <section className="cta-section">
                <motion.div
                    className="cta-content"
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                >
                    <h2>{t('landing.ctaTitle')}</h2>
                    <p>{t('landing.ctaSubtitle')}</p>
                    <motion.button
                        className="btn-primary btn-lg"
                        onClick={onGetStarted}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                    >
                        {t('landing.ctaButton')}
                        <Zap size={20} />
                    </motion.button>
                </motion.div>
            </section>

            {/* Footer */}
            <footer className="landing-footer">
                <div className="footer-content">
                    <div className="footer-brand">
                        <h3>FlowMate</h3>
                        <p>{t('landing.footerBrand')}</p>
                    </div>
                    <div className="footer-tech">
                        <span>{t('landing.footerTech')}</span>
                        <div className="tech-badges">
                            <span>React</span>
                            <span>Node.js</span>
                            <span>Naive Bayes</span>
                            <span>GPT-4</span>
                            <span>MongoDB</span>
                        </div>
                    </div>
                    <div className="footer-copyright">
                        <p>{t('landing.copyright')}</p>
                    </div>
                </div>
            </footer>
        </div>
    );
}
