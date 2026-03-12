/**
 * OnboardingFlow - Yeni kullanıcı yönlendirme akışı
 * FlowMate'e başlangıç turu
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, ChevronLeft, Check, X, Sparkles, Target, Brain, Calendar, Shield } from 'lucide-react';
import './OnboardingFlow.css';

export default function OnboardingFlow({ onComplete, onClose }) {
    const [currentStep, setCurrentStep] = useState(0);
    const [completedSteps, setCompletedSteps] = useState([]);
    const [skipOnboarding, setSkipOnboarding] = useState(false);

    // Onboarding tamamlanmışsa gösterme
    useEffect(() => {
        const hasSeenOnboarding = localStorage.getItem('flowmate-onboarding-completed');
        if (hasSeenOnboarding) {
            onComplete?.();
        }
    }, [onComplete]);

    const steps = [
        {
            id: 'welcome',
            title: 'FlowMate\'e Hoş Geldin! 🎉',
            description: 'Kişiselleştirilmiş günlük planlarınla verimliliğini artır',
            icon: <Sparkles size={48} />,
            content: (
                <div className="onboarding-content">
                    <div className="feature-grid">
                        <div className="feature-card">
                            <Brain size={32} />
                            <h4>AI Destekli Planlama</h4>
                            <p>Ruh haline göre akıllı planlar oluştur</p>
                        </div>
                        <div className="feature-card">
                            <Target size={32} />
                            <h4>Hedef Takibi</h4>
                            <p>Günlük hedeflerini takip et ve ilerlemeni gör</p>
                        </div>
                        <div className="feature-card">
                            <Calendar size={32} />
                            <h4>Plan Geçmişi</h4>
                            <p>Tüm planlarını tek yerden yönet</p>
                        </div>
                    </div>
                </div>
            )
        },
        {
            id: 'mood',
            title: 'Ruh Halini Anla 🧠',
            description: 'AI nasıl hissettiğini anlar ve buna göre planlar oluşturur',
            icon: <Brain size={48} />,
            content: (
                <div className="onboarding-content">
                    <div className="mood-examples">
                        <h4>Mood Seçenekleri:</h4>
                        <div className="mood-grid">
                            <div className="mood-item">
                                <span className="mood-emoji">😊</span>
                                <span>Mutlu</span>
                            </div>
                            <div className="mood-item">
                                <span className="mood-emoji">💪</span>
                                <span>Üretken</span>
                            </div>
                            <div className="mood-item">
                                <span className="mood-emoji">😐</span>
                                <span>Nötr</span>
                            </div>
                            <div className="mood-item">
                                <span className="mood-emoji">😔</span>
                                <span>Mutsuz</span>
                            </div>
                        </div>
                        <p className="mood-tip">
                            💡 İpucu: Dürüst olmak, daha iyi planlar almana yardımcı olur!
                        </p>
                    </div>
                </div>
            )
        },
        {
            id: 'energy',
            title: 'Enerji Seviyen 📊',
            description: '1-10 arası enerji seviyenle planların yoğunluğunu ayarla',
            icon: <Target size={48} />,
            content: (
                <div className="onboarding-content">
                    <div className="energy-scale">
                        <h4>Enerji Seviyeleri:</h4>
                        <div className="energy-levels">
                            <div className="energy-level">
                                <span className="energy-number">1-3</span>
                                <span className="energy-label">Düşük Enerji</span>
                                <span className="energy-desc">Hafif aktiviteler, dinlenme odaklı</span>
                            </div>
                            <div className="energy-level">
                                <span className="energy-number">4-6</span>
                                <span className="energy-label">Orta Enerji</span>
                                <span className="energy-desc">Dengeli program, çalışma ve mola</span>
                            </div>
                            <div className="energy-level">
                                <span className="energy-number">7-10</span>
                                <span className="energy-label">Yüksek Enerji</span>
                                <span className="energy-desc">Yoğun çalışma, peak performance</span>
                            </div>
                        </div>
                    </div>
                </div>
            )
        },
        {
            id: 'chatbot',
            title: 'AI Asistanın 🤖',
            description: 'Her an yanında olan akıllı asistanın',
            icon: <Brain size={48} />,
            content: (
                <div className="onboarding-content">
                    <div className="chatbot-features">
                        <h4>Chatbot Özellikleri:</h4>
                        <ul className="feature-list">
                            <li><Check size={16} /> Anlık plan önerileri</li>
                            <li><Check size={16} /> Motivasyon desteği</li>
                            <li><Check size={16} /> Verimlilik ipuçları</li>
                            <li><Check size={16} /> Konuşma geçmişi</li>
                            <li><Check size={16} /> Context-aware yanıtlar</li>
                        </ul>
                        <div className="chatbot-preview">
                            <div className="preview-message bot">
                                👋 Merhaba! Bugün nasıl hissediyorsun?
                            </div>
                            <div className="preview-message user">
                                Enerjim 8, üretken hissediyorum
                            </div>
                        </div>
                    </div>
                </div>
            )
        },
        {
            id: 'security',
            title: 'Güvenliğin Önemli 🔒',
            description: 'Verilerin güvende, sen huzurda',
            icon: <Shield size={48} />,
            content: (
                <div className="onboarding-content">
                    <div className="security-features">
                        <h4>Güvenlik Özellikleri:</h4>
                        <div className="security-grid">
                            <div className="security-item">
                                <Shield size={24} />
                                <h5>End-to-End Şifreleme</h5>
                                <p>Verilerin SSL ile korunur</p>
                            </div>
                            <div className="security-item">
                                <Shield size={24} />
                                <h5>Input Validation</h5>
                                <p>XSS ve injection koruması</p>
                            </div>
                            <div className="security-item">
                                <Shield size={24} />
                                <h5>Rate Limiting</h5>
                                <p>API abuse koruması</p>
                            </div>
                        </div>
                    </div>
                </div>
            )
        },
        {
            id: 'ready',
            title: 'Hazırsın! 🚀',
            description: 'FlowMate macerana başlamak için hazır',
            icon: <Sparkles size={48} />,
            content: (
                <div className="onboarding-content">
                    <div className="ready-content">
                        <h4>Harika! Şimdi:</h4>
                        <ol className="ready-steps">
                            <li>Enerji seviyeni seç</li>
                            <li>Ruh halini belirt</li>
                            <li>AI destekli planını oluştur</li>
                            <li>Chatbot'tan yardım al</li>
                        </ol>
                        <div className="ready-cta">
                            <h5>İlk planını oluştur!</h5>
                            <p>Plan Oluştur sayfasına yönlendirileceksin</p>
                        </div>
                    </div>
                </div>
            )
        }
    ];

    const handleNext = () => {
        if (currentStep < steps.length - 1) {
            setCompletedSteps(prev => [...prev, steps[currentStep].id]);
            setCurrentStep(prev => prev + 1);
        } else {
            handleComplete();
        }
    };

    const handlePrevious = () => {
        if (currentStep > 0) {
            setCurrentStep(prev => prev - 1);
        }
    };

    const handleComplete = () => {
        localStorage.setItem('flowmate-onboarding-completed', 'true');
        localStorage.setItem('flowmate-onboarding-date', new Date().toISOString());
        onComplete?.();
    };

    const handleSkip = () => {
        setSkipOnboarding(true);
        localStorage.setItem('flowmate-onboarding-completed', 'true');
        onComplete?.();
    };

    const currentStepData = steps[currentStep];
    const isLastStep = currentStep === steps.length - 1;
    const isFirstStep = currentStep === 0;

    return (
        <AnimatePresence>
            <motion.div
                className="onboarding-overlay"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
            >
                <motion.div
                    className="onboarding-modal"
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.8, opacity: 0 }}
                    transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                >
                    {/* Close Button */}
                    <button
                        className="onboarding-close"
                        onClick={onClose}
                        title="Kapat"
                    >
                        <X size={20} />
                    </button>

                    {/* Progress Bar */}
                    <div className="onboarding-progress">
                        <div className="progress-dots">
                            {steps.map((step, index) => (
                                <div
                                    key={step.id}
                                    className={`progress-dot ${index === currentStep ? 'active' : ''} ${completedSteps.includes(step.id) ? 'completed' : ''}`}
                                />
                            ))}
                        </div>
                        <div className="progress-text">
                            Adım {currentStep + 1} / {steps.length}
                        </div>
                    </div>

                    {/* Step Content */}
                    <div className="onboarding-step">
                        <motion.div
                            className="step-icon"
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ delay: 0.2 }}
                        >
                            {currentStepData.icon}
                        </motion.div>

                        <motion.div
                            className="step-header"
                            initial={{ y: 20, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ delay: 0.3 }}
                        >
                            <h2>{currentStepData.title}</h2>
                            <p>{currentStepData.description}</p>
                        </motion.div>

                        <motion.div
                            className="step-content"
                            initial={{ y: 20, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ delay: 0.4 }}
                        >
                            {currentStepData.content}
                        </motion.div>
                    </div>

                    {/* Navigation */}
                    <motion.div
                        className="onboarding-navigation"
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.5 }}
                    >
                        <div className="nav-left">
                            {!isFirstStep && (
                                <button
                                    className="nav-btn secondary"
                                    onClick={handlePrevious}
                                >
                                    <ChevronLeft size={16} />
                                    Geri
                                </button>
                            )}
                            <button
                                className="nav-btn secondary"
                                onClick={handleSkip}
                            >
                                Atla
                            </button>
                        </div>

                        <div className="nav-right">
                            <button
                                className="nav-btn primary"
                                onClick={handleNext}
                            >
                                {isLastStep ? 'Başla!' : 'Sonraki'}
                                <ChevronRight size={16} />
                            </button>
                        </div>
                    </motion.div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}
