/**
 * PlanCreator - Premium Plan Hazırlama Sayfası
 * Modern, dikkat çekici ve animasyonlu tasarım
 */
import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { getPlan } from '../api/flowmate';
import PomodoroTimer from '../components/PomodoroTimer';
import notificationService from '../services/NotificationService';
import './PlanCreator.css';

export default function PlanCreator() {
    const { t, i18n } = useTranslation();
    const [energy, setEnergy] = useState(5);
    const [mood, setMood] = useState('');
    const [plan, setPlan] = useState('');
    const [planStructured, setPlanStructured] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [mlAnalysis, setMlAnalysis] = useState(null);
    const [savedPlan, setSavedPlan] = useState('');
    const [showConfetti, setShowConfetti] = useState(false);
    const [pomodoroActivity, setPomodoroActivity] = useState(null);
    const [completedActivities, setCompletedActivities] = useState([]);
    const todayKey = new Date().toISOString().slice(0, 10);
    const [streak, setStreak] = useState(0);

    // Advanced context inputs
    const [sleepHours, setSleepHours] = useState(7);
    const [wakeTime, setWakeTime] = useState('07:00');
    const [sleepTime, setSleepTime] = useState('23:00');
    const [goals, setGoals] = useState('');
    const [hasWorkSchedule, setHasWorkSchedule] = useState(false);
    const [workStart, setWorkStart] = useState('09:00');
    const [workEnd, setWorkEnd] = useState('17:00');

    const moodOptions = [
        { id: 'mutlu', labelKey: 'moods.mutlu', emoji: '😊', color: '#4ade80', gradient: 'linear-gradient(135deg, #22c55e, #4ade80)' },
        { id: 'yorgun', labelKey: 'moods.yorgun', emoji: '😴', color: '#f59e0b', gradient: 'linear-gradient(135deg, #d97706, #f59e0b)' },
        { id: 'stresli', labelKey: 'moods.stresli', emoji: '😰', color: '#ef4444', gradient: 'linear-gradient(135deg, #dc2626, #ef4444)' },
        { id: 'odaklı', labelKey: 'moods.odaklı', emoji: '🎯', color: '#3b82f6', gradient: 'linear-gradient(135deg, #2563eb, #3b82f6)' },
        { id: 'üzgün', labelKey: 'moods.üzgün', emoji: '😢', color: '#8b5cf6', gradient: 'linear-gradient(135deg, #7c3aed, #8b5cf6)' }
    ];

    // Kategori renkleri
    const categoryColors = {
        wellness: { bg: 'rgba(34, 197, 94, 0.15)', border: 'rgba(34, 197, 94, 0.3)', text: '#4ade80' },
        productivity: { bg: 'rgba(59, 130, 246, 0.15)', border: 'rgba(59, 130, 246, 0.3)', text: '#60a5fa' },
        social: { bg: 'rgba(244, 114, 182, 0.15)', border: 'rgba(244, 114, 182, 0.3)', text: '#f472b6' },
        fitness: { bg: 'rgba(251, 146, 60, 0.15)', border: 'rgba(251, 146, 60, 0.3)', text: '#fb923c' },
        nutrition: { bg: 'rgba(250, 204, 21, 0.15)', border: 'rgba(250, 204, 21, 0.3)', text: '#fbbf24' },
        learning: { bg: 'rgba(139, 92, 246, 0.15)', border: 'rgba(139, 92, 246, 0.3)', text: '#a78bfa' },
        creativity: { bg: 'rgba(236, 72, 153, 0.15)', border: 'rgba(236, 72, 153, 0.3)', text: '#ec4899' },
        rest: { bg: 'rgba(148, 163, 184, 0.15)', border: 'rgba(148, 163, 184, 0.3)', text: '#94a3b8' }
    };

    const priorityConfig = {
        high: { labelKey: 'priorities.high', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.15)' },
        medium: { labelKey: 'priorities.medium', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.15)' },
        low: { labelKey: 'priorities.low', color: '#22c55e', bg: 'rgba(34, 197, 94, 0.15)' }
    };

    const sectionThemes = {
        morning: { gradient: 'linear-gradient(135deg, rgba(251, 191, 36, 0.15), rgba(245, 158, 11, 0.08))', border: 'rgba(251, 191, 36, 0.3)', accent: '#fbbf24' },
        afternoon: { gradient: 'linear-gradient(135deg, rgba(251, 146, 60, 0.15), rgba(249, 115, 22, 0.08))', border: 'rgba(251, 146, 60, 0.3)', accent: '#fb923c' },
        evening: { gradient: 'linear-gradient(135deg, rgba(139, 92, 246, 0.15), rgba(99, 102, 241, 0.08))', border: 'rgba(139, 92, 246, 0.3)', accent: '#a78bfa' }
    };

    // Enerji seviyesi renkleri
    const getEnergyColor = (value) => {
        if (value <= 3) return { main: '#ef4444', light: 'rgba(239, 68, 68, 0.2)' };
        if (value <= 6) return { main: '#f59e0b', light: 'rgba(245, 158, 11, 0.2)' };
        return { main: '#22c55e', light: 'rgba(34, 197, 94, 0.2)' };
    };

    const energyColor = getEnergyColor(energy);
    const energyPercentage = (energy / 10) * 100;

    useEffect(() => {
        try {
            const saved = JSON.parse(localStorage.getItem(`flowmate-progress-${todayKey}`) || '[]');
            if (Array.isArray(saved)) setCompletedActivities(saved);
        } catch { /* */ }
    }, [todayKey]);

    useEffect(() => {
        try {
            localStorage.setItem(`flowmate-progress-${todayKey}`, JSON.stringify(completedActivities));
            if (completedActivities.length > 0) {
                const dates = JSON.parse(localStorage.getItem('flowmate-completion-dates') || '[]');
                const d = todayKey;
                if (!dates.includes(d)) {
                    const updated = [...dates, d].sort();
                    localStorage.setItem('flowmate-completion-dates', JSON.stringify(updated));
                }
                const seq = JSON.parse(localStorage.getItem('flowmate-completion-dates') || '[]').sort();
                let streakCalc = 0;
                let cur = new Date(d);
                while (seq.includes(cur.toISOString().slice(0, 10))) {
                    streakCalc += 1;
                    cur.setDate(cur.getDate() - 1);
                }
                setStreak(streakCalc);
            }
        } catch { /* */ }
    }, [completedActivities, todayKey]);

    // Saved plan load
    useEffect(() => {
        const sp = localStorage.getItem('flowmate-saved-plan');
        if (sp) setSavedPlan(sp);
    }, []);

    // Chatbot'tan plan değişikliklerini dinle
    useEffect(() => {
        const handler = (e) => {
            if (e.detail?.planStructured) {
                setPlanStructured(e.detail.planStructured);
            }
        };
        window.addEventListener('flowmate-plan-updated', handler);
        return () => window.removeEventListener('flowmate-plan-updated', handler);
    }, []);

    // Plan oluştur
    const handleGeneratePlan = async () => {
        if (!mood) {
            setError(t('planCreator.selectMood'));
            return;
        }
        setError('');
        setLoading(true);
        setPlanStructured(null);

        try {
            const context = {
                sleepHours,
                wakeTime,
                sleepTime,
                goals: goals.trim() || undefined,
                workSchedule: hasWorkSchedule ? { start: workStart, end: workEnd } : undefined
            };
            const result = await getPlan(energy, mood, context);
            const preferEn = (i18n.language?.split('-')[0] === 'en');
            const planText = preferEn
                ? (result.plan_en || result.plan || result)
                : (result.plan_tr || result.plan || result);
            setPlan(planText);
            setMlAnalysis(result.ml_analysis || null);

            // Yapılandırılmış plan verisini al (dil duyarlı)
            const structured = preferEn
                ? (result.plan_structured_en || result.plan_structured)
                : (result.plan_structured || result.plan_structured_en);
            if (structured) {
                setPlanStructured(structured);
            } else {
                // plan text JSON olabilir, parse dene
                try {
                    let jsonStr = String(planText).trim();
                    if (jsonStr.startsWith('```')) {
                        jsonStr = jsonStr.replace(/^```(?:json)?\s*/, '').replace(/\s*```$/, '');
                    }
                    const parsed = JSON.parse(jsonStr);
                    if (parsed.sections) setPlanStructured(parsed);
                } catch { /* text plan olarak bırak */ }
            }

            setShowConfetti(true);
            setTimeout(() => setShowConfetti(false), 3000);

            // Plan geçmişine kaydet (Dashboard için)
            saveToPlanHistory(energy, mood, planText, result.ml_analysis);

            // Chatbot için plan context'i localStorage'a kaydet
            try {
                const chatbotPlanData = {
                    plan: planText,
                    planStructured: structured || null,
                    energy,
                    mood,
                    mlAnalysis: result.ml_analysis || null,
                    timestamp: new Date().toISOString()
                };
                localStorage.setItem('flowmate-current-plan', JSON.stringify(chatbotPlanData));
            } catch (e) {
                console.warn('Chatbot plan context save error:', e);
            }
        } catch (err) {
            console.error('Plan hatası:', err);
            setError(t('planCreator.planError'));
        } finally {
            setLoading(false);
        }
    };

    // Plan geçmişine kaydet
    const saveToPlanHistory = (energy, mood, plan, mlAnalysis) => {
        try {
            const history = JSON.parse(localStorage.getItem('flowmate-plan-history') || '[]');
            const newEntry = {
                id: Date.now(),
                timestamp: new Date().toISOString(),
                energy,
                mood,
                plan: plan.substring(0, 500), // İlk 500 karakter
                mlAnalysis: mlAnalysis ? {
                    category: mlAnalysis.mood_category,
                    confidence: mlAnalysis.confidence
                } : null
            };

            // Son 30 kaydı tut
            const updatedHistory = [newEntry, ...history].slice(0, 30);
            localStorage.setItem('flowmate-plan-history', JSON.stringify(updatedHistory));
        } catch (e) {
            console.error('Plan history save error:', e);
        }
    };

    const saveTodayPlan = () => {
        if (!plan) return;
        localStorage.setItem('flowmate-saved-plan', plan);
        setSavedPlan(plan);
    };

    const deleteSavedPlan = () => {
        localStorage.removeItem('flowmate-saved-plan');
        setSavedPlan('');
    };

    // Planı paylaş - Web Share API veya clipboard
    const sharePlan = async () => {
        if (!plan) return;

        const shareText = `🌟 FlowMate Günlük Planım\n\n${plan}\n\n---\n📱 FlowMate ile oluşturuldu`;

        // Web Share API destekleniyorsa kullan
        if (navigator.share) {
            try {
                await navigator.share({
                    title: 'FlowMate Günlük Planım',
                    text: shareText
                });
            } catch (err) {
                // Kullanıcı iptal etti veya hata oluştu, clipboard'a kopyala
                if (err.name !== 'AbortError') {
                    copyToClipboard(shareText);
                }
            }
        } else {
            // Web Share API desteklenmiyorsa clipboard'a kopyala
            copyToClipboard(shareText);
        }
    };

    const copyToClipboard = async (text) => {
        try {
            await navigator.clipboard.writeText(text);
            // Görsel feedback için geçici tooltip göster
            const btn = document.querySelector('.share-btn');
            if (btn) {
                const originalText = btn.innerHTML;
                btn.innerHTML = '<span>✅</span> Kopyalandı!';
                btn.classList.add('copied');
                setTimeout(() => {
                    btn.innerHTML = originalText;
                    btn.classList.remove('copied');
                }, 2000);
            }
        } catch (err) {
            console.error('Clipboard error:', err);
        }
    };
    const exportICS = () => {
        try {
            const lines = [];
            lines.push('BEGIN:VCALENDAR');
            lines.push('VERSION:2.0');
            lines.push('PRODID:-//FlowMate//EN');
            const day = new Date().toISOString().slice(0, 10).replace(/-/g, '');
            const tz = 'Z';
            (planStructured?.sections || []).forEach((sec, si) => {
                (sec.activities || []).forEach((a, ai) => {
                    const [hh, mm] = String(a.time || '09:00').split(':').map(Number);
                    const start = new Date(); start.setHours(hh, mm, 0, 0);
                    const durMin = parseInt(String(a.duration || '30min').replace(/\D/g, '')) || 30;
                    const end = new Date(start.getTime() + durMin * 60000);
                    const dtStart = `${day}T${String(start.getHours()).padStart(2, '0')}${String(start.getMinutes()).padStart(2, '0')}00${tz}`;
                    const dtEnd = `${day}T${String(end.getHours()).padStart(2, '0')}${String(end.getMinutes()).padStart(2, '0')}00${tz}`;
                    lines.push('BEGIN:VEVENT');
                    lines.push(`UID:${day}-${si}-${ai}@flowmate`);
                    lines.push(`DTSTAMP:${day}T000000${tz}`);
                    lines.push(`DTSTART:${dtStart}`);
                    lines.push(`DTEND:${dtEnd}`);
                    lines.push(`SUMMARY:${a.emoji || ''} ${a.title}`);
                    lines.push(`DESCRIPTION:${(a.description || '').replace(/\r?\n/g, ' ')}`);
                    lines.push('END:VEVENT');
                });
            });
            lines.push('END:VCALENDAR');
            const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `flowmate-${day}.ics`;
            a.click();
        } catch (e) {
            console.error('ICS export error', e);
        }
    };

    const getGreeting = () => {
        const hour = new Date().getHours();
        if (hour < 6) return { text: t('greetings.goodNight'), emoji: '🌙', period: t('periods.rest') };
        if (hour < 12) return { text: t('greetings.goodMorning'), emoji: '🌅', period: t('periods.morningDesc') };
        if (hour < 17) return { text: t('greetings.goodDay'), emoji: '☀️', period: t('periods.afternoonDesc') };
        if (hour < 21) return { text: t('greetings.goodEvening'), emoji: '🌆', period: t('periods.eveningDesc') };
        return { text: t('greetings.goodNight'), emoji: '🌙', period: t('periods.restDesc') };
    };

    const greeting = getGreeting();

    return (
        <div className="plan-creator">
            {/* Background */}
            <div className="plan-bg-effects">
                <div className="plan-gradient-orb orb-1"></div>
                <div className="plan-gradient-orb orb-2"></div>
                <div className="plan-particles"></div>
            </div>

            {/* Confetti effect */}
            {showConfetti && <div className="confetti-container">
                {[...Array(12)].map((_, i) => (
                    <div key={i} className="confetti" style={{
                        left: `${Math.random() * 100}%`,
                        animationDelay: `${Math.random() * 1.5}s`,
                        backgroundColor: ['#4ade80', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6'][Math.floor(Math.random() * 5)]
                    }}></div>
                ))}
            </div>}

            {/* Main content */}
            <div className="plan-content">
                {/* Greeting header */}
                <div className="plan-greeting">
                    <span className="greeting-emoji">{greeting.emoji}</span>
                    <h1 className="greeting-text">{greeting.text}!</h1>
                    <p className="greeting-subtext">{greeting.period}</p>
                </div>

                {/* Main card */}
                <div className="plan-main-card">
                    <div className="plan-card-glow"></div>

                    <header className="plan-header">
                        <div className="plan-header-icon">
                            <span>✨</span>
                        </div>
                        <h2>{t('planCreator.createPlan')}</h2>
                        <p>{t('planCreator.aiSubtitle')}</p>
                    </header>

                    {/* Energy Section */}
                    <section className="plan-section energy-section">
                        <div className="section-header">
                            <div className="section-icon" style={{ background: energyColor.light }}>
                                <span>⚡</span>
                            </div>
                            <div className="section-title">
                                <h3>{t('planCreator.energyLevel')}</h3>
                                <span className="energy-badge" style={{
                                    background: energyColor.light,
                                    color: energyColor.main
                                }}>
                                    {energy}/10
                                </span>
                            </div>
                        </div>

                        <div className="energy-slider-container">
                            <div className="energy-track">
                                <div
                                    className="energy-fill"
                                    style={{
                                        width: `${energyPercentage}%`,
                                        background: `linear-gradient(90deg, ${energyColor.main}80, ${energyColor.main})`
                                    }}
                                ></div>
                                <input
                                    type="range"
                                    min="1"
                                    max="10"
                                    value={energy}
                                    onChange={(e) => setEnergy(Number(e.target.value))}
                                    className="energy-range"
                                />
                            </div>
                            <div className="energy-labels">
                                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(num => (
                                    <span
                                        key={num}
                                        className={`energy-label ${energy === num ? 'active' : ''}`}
                                        style={{ color: energy === num ? energyColor.main : undefined }}
                                    >
                                        {num}
                                    </span>
                                ))}
                            </div>
                        </div>

                        <div className="energy-indicator">
                            <span className="indicator-icon">
                                {energy <= 3 ? '🔋' : energy <= 6 ? '⚡' : '🔥'}
                            </span>
                            <span className="indicator-text">
                                {energy <= 3 ? t('planCreator.lowEnergy') :
                                    energy <= 6 ? t('planCreator.midEnergy') :
                                        t('planCreator.highEnergy')}
                            </span>
                        </div>
                    </section>

                    {/* Mood Section */}
                    <section className="plan-section mood-section">
                        <div className="section-header">
                            <div className="section-icon mood-icon">
                                <span>🎭</span>
                            </div>
                            <div className="section-title">
                                <h3>{t('planCreator.moodLabel')}</h3>
                                <span className="mood-selected">
                                    {mood ? t(moodOptions.find(m => m.id === mood)?.labelKey) : t('common.select')}
                                </span>
                            </div>
                        </div>

                        <div className="mood-grid">
                            {moodOptions.map((option) => (
                                <button
                                    key={option.id}
                                    className={`mood-card ${mood === option.id ? 'active' : ''}`}
                                    onClick={() => setMood(option.id)}
                                    style={{
                                        '--mood-color': option.color,
                                        '--mood-gradient': option.gradient
                                    }}
                                >
                                    <span className="mood-emoji">{option.emoji}</span>
                                    <span className="mood-label">{t(option.labelKey)}</span>
                                    {mood === option.id && <div className="mood-check">✓</div>}
                                </button>
                            ))}
                        </div>
                    </section>

                    {/* Sleep Section */}
                    <section className="plan-section context-section sleep-section">
                        <div className="section-header">
                            <div className="section-icon sleep-icon">
                                <span>🌙</span>
                            </div>
                            <div className="section-title">
                                <h3>{t('planCreator.sleepInfo')}</h3>
                                <span className="context-badge">{sleepHours} {t('planCreator.hours')}</span>
                            </div>
                        </div>

                        <div className="sleep-inputs-grid">
                            <div className="sleep-hours-input">
                                <label className="context-label">{t('planCreator.sleepHoursLabel')}</label>
                                <div className="sleep-slider-container">
                                    <div className="sleep-track">
                                        <div className="sleep-fill" style={{ width: `${((sleepHours - 3) / 9) * 100}%` }}></div>
                                        <input
                                            type="range"
                                            min="3"
                                            max="12"
                                            value={sleepHours}
                                            onChange={(e) => setSleepHours(Number(e.target.value))}
                                            className="sleep-range"
                                        />
                                    </div>
                                    <div className="sleep-indicator">
                                        <span className="indicator-icon">
                                            {sleepHours <= 5 ? '😴' : sleepHours <= 7 ? '😊' : '💪'}
                                        </span>
                                        <span className="indicator-text">
                                            {sleepHours <= 5 ? t('planCreator.poorSleep') :
                                                sleepHours <= 7 ? t('planCreator.normalSleep') :
                                                    t('planCreator.goodSleep')}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="time-pickers-row">
                                <div className="time-picker-group">
                                    <label className="context-label">
                                        <span className="label-icon">☀️</span>
                                        {t('planCreator.wakeTime')}
                                    </label>
                                    <input
                                        type="time"
                                        value={wakeTime}
                                        onChange={(e) => setWakeTime(e.target.value)}
                                        className="time-input"
                                    />
                                </div>
                                <div className="time-picker-group">
                                    <label className="context-label">
                                        <span className="label-icon">🌙</span>
                                        {t('planCreator.sleepTimePlan')}
                                    </label>
                                    <input
                                        type="time"
                                        value={sleepTime}
                                        onChange={(e) => setSleepTime(e.target.value)}
                                        className="time-input"
                                    />
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Goals Section */}
                    <section className="plan-section context-section goals-section">
                        <div className="section-header">
                            <div className="section-icon goals-icon">
                                <span>🎯</span>
                            </div>
                            <div className="section-title">
                                <h3>{t('planCreator.dailyGoals')}</h3>
                                <span className="context-badge optional-badge">{t('planCreator.optional')}</span>
                            </div>
                        </div>

                        <div className="goals-input-wrapper">
                            <textarea
                                className="goals-textarea"
                                value={goals}
                                onChange={(e) => setGoals(e.target.value.slice(0, 200))}
                                placeholder={t('planCreator.goalsPlaceholder')}
                                maxLength={200}
                                rows={3}
                            />
                            <div className="goals-char-count">
                                <span>{goals.length}/200</span>
                            </div>
                        </div>
                    </section>

                    {/* Work Schedule Section */}
                    <section className="plan-section context-section work-section">
                        <div className="section-header">
                            <div className="section-icon work-icon">
                                <span>💼</span>
                            </div>
                            <div className="section-title">
                                <h3>{t('planCreator.workSchedule')}</h3>
                            </div>
                            <label className="work-toggle">
                                <input
                                    type="checkbox"
                                    checked={hasWorkSchedule}
                                    onChange={(e) => setHasWorkSchedule(e.target.checked)}
                                />
                                <span className="toggle-slider"></span>
                            </label>
                        </div>

                        {hasWorkSchedule && (
                            <div className="work-time-row">
                                <div className="time-picker-group">
                                    <label className="context-label">
                                        <span className="label-icon">🏢</span>
                                        {t('planCreator.workStart')}
                                    </label>
                                    <input
                                        type="time"
                                        value={workStart}
                                        onChange={(e) => setWorkStart(e.target.value)}
                                        className="time-input"
                                    />
                                </div>
                                <div className="work-arrow">→</div>
                                <div className="time-picker-group">
                                    <label className="context-label">
                                        <span className="label-icon">🏠</span>
                                        {t('planCreator.workEnd')}
                                    </label>
                                    <input
                                        type="time"
                                        value={workEnd}
                                        onChange={(e) => setWorkEnd(e.target.value)}
                                        className="time-input"
                                    />
                                </div>
                            </div>
                        )}
                    </section>

                    {/* Error */}
                    {error && (
                        <div className="plan-error">
                            <span>⚠️</span>
                            <p>{error}</p>
                        </div>
                    )}

                    {/* Generate Button */}
                    <button
                        className={`generate-btn ${loading ? 'loading' : ''}`}
                        onClick={handleGeneratePlan}
                        disabled={loading}
                    >
                        {loading ? (
                            <>
                                <div className="btn-spinner"></div>
                                <span>{t('planCreator.generating')}</span>
                            </>
                        ) : (
                            <>
                                <span className="btn-icon">🚀</span>
                                <span>{t('planCreator.generate')}</span>
                                <span className="btn-arrow">→</span>
                            </>
                        )}
                    </button>
                </div>

                {/* Plan Output - Premium Design */}
                {plan && (
                    <div className="plan-output-card premium">
                        {/* Animated glow effect */}
                        <div className="output-glow"></div>

                        {/* Header with success animation */}
                        <div className="output-header">
                            <div className="output-icon-wrapper">
                                <div className="output-icon-ring"></div>
                                <div className="output-icon">✨</div>
                            </div>
                            <div className="output-title">
                                <h3>{planStructured?.summary?.title || t('planCreator.planReady')}</h3>
                                <p>{planStructured?.summary?.subtitle || t('planCreator.aiCreated')}</p>
                            </div>
                            <div className="output-badge">
                                <span className="badge-pulse"></span>
                                <span>{t('planCreator.new')}</span>
                            </div>
                        </div>

                        {/* ML Analysis Card */}
                        {mlAnalysis && (
                            <div className="ml-analysis-section">
                                <div className="ml-card">
                                    <div className="ml-card-header">
                                        <span className="ml-brain">🧠</span>
                                        <span>{t('planCreator.mlAnalysis')}</span>
                                    </div>
                                    <div className="ml-stats-grid">
                                        <div className="ml-stat-item">
                                            <div className="stat-icon mood-stat">😊</div>
                                            <div className="stat-info">
                                                <span className="stat-label">{t('planCreator.mood')}</span>
                                                <span className="stat-value">{mlAnalysis.mood_category}</span>
                                            </div>
                                        </div>
                                        <div className="ml-stat-item">
                                            <div className="stat-icon confidence-stat">📊</div>
                                            <div className="stat-info">
                                                <span className="stat-label">{t('planCreator.confidence')}</span>
                                                <span className="stat-value">{Math.round(mlAnalysis.confidence * 100)}%</span>
                                            </div>
                                            <div className="confidence-bar">
                                                <div className="confidence-fill" style={{ width: `${mlAnalysis.confidence * 100}%` }}></div>
                                            </div>
                                        </div>
                                        <div className="ml-stat-item">
                                            <div className="stat-icon energy-stat">⚡</div>
                                            <div className="stat-info">
                                                <span className="stat-label">{t('planCreator.energy')}</span>
                                                <span className="stat-value">{mlAnalysis.energy_level || t('planCreator.optimal')}</span>
                                            </div>
                                        </div>
                                        <div className="ml-stat-item">
                                            <div className="stat-icon time-stat">🕐</div>
                                            <div className="stat-info">
                                                <span className="stat-label">{t('planCreator.time')}</span>
                                                <span className="stat-value">{mlAnalysis.time_of_day || t('planCreator.now')}</span>
                                            </div>
                                        </div>
                                    </div>
                                    {(i18n.language?.split('-')[0] === 'en' ? mlAnalysis?.ml_advice_en : mlAnalysis?.ml_advice) && (
                                        <div className="ml-advice-box">
                                            <span className="advice-icon">💡</span>
                                            <span className="advice-text">{i18n.language?.split('-')[0] === 'en' ? mlAnalysis?.ml_advice_en : mlAnalysis?.ml_advice}</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Motivation Quote */}
                        {planStructured?.summary?.motivationQuote && (
                            <div className="sp-motivation-card">
                                <div className="sp-quote-mark">❝</div>
                                <p className="sp-quote-text">{planStructured.summary.motivationQuote}</p>
                                {planStructured.summary.quoteAuthor && (
                                    <span className="sp-quote-author">— {planStructured.summary.quoteAuthor}</span>
                                )}
                            </div>
                        )}

                        {/* Focus Area Badge */}
                        {planStructured?.summary?.focusArea && (
                            <div className="sp-focus-badge">
                                <span className="sp-focus-icon">🎯</span>
                                <span>{t('planCreator.todayFocus')}: <strong>{planStructured.summary.focusArea}</strong></span>
                            </div>
                        )}

                        {/* === STRUCTURED PLAN SECTIONS === */}
                        {planStructured?.sections ? (
                            <div className="sp-sections-container">
                                {planStructured.sections.map((section, sIdx) => {
                                    const theme = sectionThemes[section.id] || sectionThemes.morning;
                                    return (
                                        <div key={sIdx} className={`sp-section sp-section-${section.id}`}
                                            style={{ background: theme.gradient, borderColor: theme.border }}>
                                            <div className="sp-section-header">
                                                <span className="sp-section-emoji">{section.emoji}</span>
                                                <div className="sp-section-info">
                                                    <h4 className="sp-section-title" style={{ color: theme.accent }}>{section.title}</h4>
                                                    <span className="sp-section-time">{section.timeRange}</span>
                                                </div>
                                                <div className="sp-section-count">{section.activities?.length || 0} {t('planCreator.activityCount')}</div>
                                            </div>
                                            {section.description && (
                                                <p className="sp-section-desc">{section.description}</p>
                                            )}
                                            <div className="sp-activities">
                                                {(section.activities || []).map((act, aIdx) => {
                                                    const catColor = categoryColors[act.category] || categoryColors.productivity;
                                                    const priConfig = priorityConfig[act.priority] || priorityConfig.medium;
                                                    return (
                                                        <div key={aIdx} className="sp-activity-card">
                                                            <div className="sp-act-left">
                                                                <div className="sp-act-time">{act.time}</div>
                                                                <div className="sp-act-timeline"></div>
                                                            </div>
                                                            <div className="sp-act-body">
                                                                <div className="sp-act-header">
                                                                    <span className="sp-act-emoji">{act.emoji}</span>
                                                                    <h5 className="sp-act-title">{act.title}</h5>
                                                                </div>
                                                                <p className="sp-act-desc">{act.description}</p>
                                                                {act.rationale && (
                                                                    <div className="sp-act-tip">
                                                                        <span>🧠</span> {act.rationale}
                                                                    </div>
                                                                )}
                                                                {Array.isArray(act.howTo) && act.howTo.length > 0 && (
                                                                    <div className="sp-act-tip">
                                                                        <span>🛠️</span> {i18n.language?.split('-')[0] === 'en' ? 'How to:' : 'Nasıl:'}
                                                                        <ul style={{ margin: '6px 0 0 20px' }}>
                                                                            {act.howTo.map((step, idx) => (
                                                                                <li key={idx} style={{ color: '#9aa3c9' }}>{step}</li>
                                                                            ))}
                                                                        </ul>
                                                                    </div>
                                                                )}
                                                                {act.expectedOutcome && (
                                                                    <div className="sp-act-tip">
                                                                        <span>✅</span> {i18n.language?.split('-')[0] === 'en' ? 'Expected outcome:' : 'Beklenen çıktı:'} {act.expectedOutcome}
                                                                    </div>
                                                                )}
                                                                <div className="sp-act-badges">
                                                                    <span className="sp-badge sp-badge-duration">⏱ {act.duration}</span>
                                                                    <span className="sp-badge sp-badge-priority" style={{ background: priConfig.bg, color: priConfig.color }}>
                                                                        {t(priConfig.labelKey)}
                                                                    </span>
                                                                    <span className="sp-badge sp-badge-category" style={{ background: catColor.bg, color: catColor.text, borderColor: catColor.border }}>
                                                                        {act.category}
                                                                    </span>
                                                                    {act.energyImpact && (
                                                                        <span className="sp-badge sp-badge-energy">{act.energyImpact} enerji</span>
                                                                    )}
                                                                </div>
                                                                {act.tip && (
                                                                    <div className="sp-act-tip">
                                                                        <span>💡</span> {act.tip}
                                                                    </div>
                                                                )}
                                                                <div className="sp-act-buttons">
                                                                    <button
                                                                        className={`sp-pomodoro-btn ${completedActivities.includes(`${sIdx}-${aIdx}`) ? 'completed' : ''}`}
                                                                        onClick={() => setPomodoroActivity({ ...act, _key: `${sIdx}-${aIdx}` })}
                                                                        disabled={completedActivities.includes(`${sIdx}-${aIdx}`)}
                                                                    >
                                                                        {completedActivities.includes(`${sIdx}-${aIdx}`)
                                                                            ? `✅ ${t('planCreator.completed')}`
                                                                            : `🎯 ${t('planCreator.startPomodoro')}`
                                                                        }
                                                                    </button>
                                                                    <button
                                                                        className="sp-remind-btn"
                                                                        onClick={async () => {
                                                                            const perm = await notificationService.requestPermission();
                                                                            if (perm === 'granted') {
                                                                                notificationService.scheduleActivityReminder(act, 5);
                                                                                const el = document.querySelector(`[data-remind="${sIdx}-${aIdx}"]`);
                                                                                if (el) { el.textContent = `✅ ${t('planCreator.reminderSet')}`; el.disabled = true; }
                                                                            } else {
                                                                                alert(t('planCreator.notificationPermission'));
                                                                            }
                                                                        }}
                                                                        data-remind={`${sIdx}-${aIdx}`}
                                                                    >
                                                                        ⏰ {t('planCreator.remind')}
                                                                    </button>
                                                                    <button
                                                                        className="sp-done-btn"
                                                                        onClick={() => {
                                                                            const key = `${sIdx}-${aIdx}`;
                                                                            setCompletedActivities(prev => prev.includes(key) ? prev : [...prev, key]);
                                                                        }}
                                                                        disabled={completedActivities.includes(`${sIdx}-${aIdx}`)}
                                                                    >
                                                                        ✓ {t('planCreator.markDone')}
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            /* FALLBACK: Eski text-based rendering */
                            <div className="plan-content-wrapper">
                                <div className="intro-section">
                                    <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', margin: 0, color: '#c5caeb', fontSize: '14px', lineHeight: '1.8' }}>{plan}</pre>
                                </div>
                            </div>
                        )}

                        {/* Daily Tips */}
                        {planStructured?.dailyTips && planStructured.dailyTips.length > 0 && (
                            <div className="sp-tips-section">
                                <h4 className="sp-tips-title">💎 {t('planCreator.dailyTips')}</h4>
                                <div className="sp-tips-grid">
                                    {planStructured.dailyTips.map((tip, i) => (
                                        <div key={i} className="sp-tip-card">
                                            <span className="sp-tip-emoji">{tip.emoji}</span>
                                            <div className="sp-tip-content">
                                                <strong>{tip.title}</strong>
                                                <p>{tip.text}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Nutrition Advice */}
                        {planStructured?.nutritionAdvice && (
                            <div className="sp-nutrition-section">
                                <h4 className="sp-nutrition-title">🥗 {t('planCreator.nutritionAdvice')}</h4>
                                <div className="sp-nutrition-grid">
                                    <div className="sp-nutrition-item"><span>🌅</span><div><strong>{t('planCreator.breakfast')}</strong><p>{planStructured.nutritionAdvice.breakfast}</p></div></div>
                                    <div className="sp-nutrition-item"><span>☀️</span><div><strong>{t('planCreator.lunch')}</strong><p>{planStructured.nutritionAdvice.lunch}</p></div></div>
                                    <div className="sp-nutrition-item"><span>🌆</span><div><strong>{t('planCreator.dinner')}</strong><p>{planStructured.nutritionAdvice.dinner}</p></div></div>
                                    <div className="sp-nutrition-item"><span>🍎</span><div><strong>{t('planCreator.snacks')}</strong><p>{planStructured.nutritionAdvice.snacks}</p></div></div>
                                    <div className="sp-nutrition-item sp-hydration"><span>💧</span><div><strong>{t('planCreator.hydration')}</strong><p>{planStructured.nutritionAdvice.hydration}</p></div></div>
                                </div>
                            </div>
                        )}

                        {/* Evening Reflection */}
                        {planStructured?.eveningReflection && (
                            <div className="sp-reflection-section">
                                <h4 className="sp-reflection-title">🌙 {t('planCreator.eveningReflection')}</h4>
                                <div className="sp-reflection-grid">
                                    <div className="sp-reflection-item"><span>🤔</span><p>{planStructured.eveningReflection.question}</p></div>
                                    <div className="sp-reflection-item"><span>🙏</span><p>{planStructured.eveningReflection.gratitude}</p></div>
                                    <div className="sp-reflection-item"><span>📋</span><p>{planStructured.eveningReflection.tomorrowPrep}</p></div>
                                </div>
                            </div>
                        )}

                        {/* Action Buttons — Premium Layout */}
                        <div className="output-actions-premium">
                            {/* Progress Tracker */}
                            <div className="progress-card">
                                <div className="progress-header">
                                    <span>📈 {t('planCreator.dailyProgress')}</span>
                                    <span className="progress-streak">🔥 {t('planCreator.streak')}: {streak}</span>
                                </div>
                                <div className="progress-bar">
                                    <div
                                        className="progress-fill"
                                        style={{
                                            width: `${Math.round(((completedActivities.length) / ((planStructured?.sections || []).reduce((s, sec) => s + (sec.activities?.length || 0), 0) || 1)) * 100)}%`
                                        }}
                                    />
                                </div>
                                <div className="progress-info">
                                    <span>{completedActivities.length}/{(planStructured?.sections || []).reduce((s, sec) => s + (sec.activities?.length || 0), 0)} {t('planCreator.completedShort')}</span>
                                </div>
                            </div>

                            {/* Section Divider — Primary Actions */}
                            <div className="actions-section-divider">
                                <span className="divider-line" />
                                <span className="divider-label">⚡ Hızlı İşlemler</span>
                                <span className="divider-line" />
                            </div>

                            {/* Primary Actions */}
                            <div className="actions-primary">
                                <button className="action-btn action-save" onClick={saveTodayPlan}>
                                    <span className="action-icon-wrap">
                                        <span className="action-icon">💾</span>
                                    </span>
                                    <span className="action-text-group">
                                        <span className="action-label">{t('common.save')}</span>
                                        <span className="action-desc">Planı kaydet</span>
                                    </span>
                                </button>
                                <button className="action-btn action-share" onClick={sharePlan}>
                                    <span className="action-icon-wrap">
                                        <span className="action-icon">📤</span>
                                    </span>
                                    <span className="action-text-group">
                                        <span className="action-label">{t('common.share')}</span>
                                        <span className="action-desc">Arkadaşlarınla paylaş</span>
                                    </span>
                                </button>
                                <button className="action-btn action-delete" onClick={() => {
                                    if (confirm(t('planCreator.confirmDelete') || 'Planı silmek istediğinize emin misiniz?')) {
                                        setPlan('');
                                        setPlanStructured(null);
                                        setMlAnalysis(null);
                                    }
                                }}>
                                    <span className="action-icon-wrap">
                                        <span className="action-icon">🗑️</span>
                                    </span>
                                    <span className="action-text-group">
                                        <span className="action-label">{t('common.delete') || 'Sil'}</span>
                                        <span className="action-desc">Planı kaldır</span>
                                    </span>
                                </button>
                            </div>

                            {/* Section Divider — Tools */}
                            <div className="actions-section-divider">
                                <span className="divider-line" />
                                <span className="divider-label">🛠️ Araçlar</span>
                                <span className="divider-line" />
                            </div>

                            {/* Secondary Tools */}
                            <div className="actions-secondary">
                                <button className="tool-btn tool-copy" onClick={() => {
                                    const copyText = planStructured
                                        ? planStructured.sections.map(s => `${s.emoji} ${s.title}\n${(s.activities || []).map(a => `${a.time} - ${a.title}: ${a.description}`).join('\n')}`).join('\n\n')
                                        : plan;
                                    navigator.clipboard.writeText(copyText);
                                    const btn = document.querySelector('.tool-copy .tool-label');
                                    if (btn) {
                                        const orig = btn.textContent;
                                        btn.textContent = '✅ ' + t('common.copied');
                                        setTimeout(() => { btn.textContent = orig; }, 2000);
                                    }
                                }}>
                                    <span className="tool-icon-wrap"><span className="tool-icon">📋</span></span>
                                    <span className="tool-label">{t('common.copy')}</span>
                                    <span className="tool-desc">Panoya kopyala</span>
                                </button>
                                <button className="tool-btn tool-calendar" onClick={exportICS}>
                                    <span className="tool-icon-wrap"><span className="tool-icon">📅</span></span>
                                    <span className="tool-label">.ics Takvim</span>
                                    <span className="tool-desc">Takvime aktar</span>
                                </button>
                                <button className="tool-btn tool-image" onClick={() => {
                                    try {
                                        const canvas = document.createElement('canvas');
                                        const ctx = canvas.getContext('2d');
                                        canvas.width = 1080; canvas.height = 1920;
                                        ctx.fillStyle = '#0d1128';
                                        ctx.fillRect(0, 0, canvas.width, canvas.height);
                                        ctx.fillStyle = '#e4e7ff';
                                        ctx.font = 'bold 48px system-ui';
                                        ctx.fillText('FlowMate Günlük Planı', 80, 120);
                                        const actsTotal = (planStructured?.sections || []).reduce((s, sec) => s + (sec.activities?.length || 0), 0);
                                        ctx.font = '24px system-ui';
                                        ctx.fillStyle = '#9aa3c9';
                                        ctx.fillText(`Aktivite: ${actsTotal} · Enerji: ${energy}/10 · Mood: ${mood || '-'}`, 80, 170);
                                        let y = 240;
                                        (planStructured?.sections || []).slice(0, 6).forEach((sec) => {
                                            ctx.fillStyle = '#c4cbf5';
                                            ctx.font = 'bold 28px system-ui';
                                            ctx.fillText(`${sec.emoji || ''} ${sec.title}`, 80, y);
                                            y += 34;
                                            ctx.font = '22px system-ui';
                                            ctx.fillStyle = '#e5e7ff';
                                            (sec.activities || []).slice(0, 4).forEach((a) => {
                                                const line = `${a.time || ''} ${a.emoji || ''} ${a.title}`;
                                                ctx.fillText(line, 100, y);
                                                y += 28;
                                            });
                                            y += 16;
                                        });
                                        ctx.fillStyle = '#7a82a6';
                                        ctx.font = '20px system-ui';
                                        ctx.fillText('flowmate.app · AI destekli plan', 80, canvas.height - 80);
                                        const url = canvas.toDataURL('image/png');
                                        const a = document.createElement('a');
                                        a.href = url;
                                        a.download = `flowmate-plan-${new Date().toISOString().slice(0, 10)}.png`;
                                        a.click();
                                    } catch (e) {
                                        console.error('Export image error', e);
                                    }
                                }}>
                                    <span className="tool-icon-wrap"><span className="tool-icon">🖼️</span></span>
                                    <span className="tool-label">Görsel</span>
                                    <span className="tool-desc">PNG olarak indir</span>
                                </button>
                                <button className="tool-btn tool-twitter" onClick={() => {
                                    const tweet = `FlowMate Günlük Planım 🌟\nEnerji: ${energy}/10 · Mood: ${mood}\n${(planStructured?.sections || []).slice(0, 2).map(s => `${s.title}: ${(s.activities || []).slice(0, 2).map(a => a.title).join(', ')}`).join('\n')}\n#FlowMate`;
                                    const url = 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(tweet);
                                    window.open(url, '_blank');
                                }}>
                                    <span className="tool-icon-wrap"><span className="tool-icon">𝕏</span></span>
                                    <span className="tool-label">X'te Paylaş</span>
                                    <span className="tool-desc">Tweet olarak paylaş</span>
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Saved Plan */}
                {savedPlan && (
                    <div className="saved-plan-card">
                        <div className="saved-header">
                            <span className="saved-icon">📦</span>
                            <h3>{t('planCreator.savedPlan')}</h3>
                        </div>
                        <div className="saved-content">
                            <pre>{savedPlan}</pre>
                        </div>
                        <button className="delete-btn" onClick={deleteSavedPlan}>
                            <span>🗑️</span> {t('planCreator.deletePlan')}
                        </button>
                    </div>
                )}
            </div>

            {/* Pomodoro Timer Modal */}
            {pomodoroActivity && (
                <PomodoroTimer
                    activity={pomodoroActivity}
                    onClose={() => setPomodoroActivity(null)}
                    onComplete={(act) => {
                        setCompletedActivities(prev => [...prev, act._key]);
                        setPomodoroActivity(null);
                    }}
                />
            )}
        </div>
    );
}
