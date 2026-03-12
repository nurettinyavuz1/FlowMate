/**
 * PomodoroTimer - Premium Pomodoro Zamanlayıcı
 * Plan aktivitelerine entegre çalışır
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import { X, Play, Pause, RotateCcw, Coffee, Brain, CheckCircle } from 'lucide-react';
import './PomodoroTimer.css';

const MODES = {
    work: { label: 'Çalışma', duration: 25 * 60, color: '#6366f1', icon: '🎯' },
    shortBreak: { label: 'Kısa Mola', duration: 5 * 60, color: '#22c55e', icon: '☕' },
    longBreak: { label: 'Uzun Mola', duration: 15 * 60, color: '#3b82f6', icon: '🌿' }
};

export default function PomodoroTimer({ activity, onClose, onComplete }) {
    const [mode, setMode] = useState('work');
    const [timeLeft, setTimeLeft] = useState(MODES.work.duration);
    const [isRunning, setIsRunning] = useState(false);
    const [sessions, setSessions] = useState(0);
    const [completed, setCompleted] = useState(false);
    const intervalRef = useRef(null);
    const audioRef = useRef(null);

    // Ses efekti oluştur
    useEffect(() => {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        audioRef.current = ctx;
        return () => ctx.close();
    }, []);

    const playSound = useCallback(() => {
        try {
            const ctx = audioRef.current;
            if (!ctx) return;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.frequency.value = 800;
            osc.type = 'sine';
            gain.gain.setValueAtTime(0.3, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
            osc.start(ctx.currentTime);
            osc.stop(ctx.currentTime + 0.5);
        } catch { /* ses yoksa sessiz devam */ }
    }, []);

    // Zamanlayıcı mantığı
    useEffect(() => {
        if (isRunning) {
            intervalRef.current = setInterval(() => {
                setTimeLeft(prev => {
                    if (prev > 1) return prev - 1;
                    // Transition
                    setIsRunning(false);
                    playSound();
                    if (mode === 'work') {
                        const newSessions = sessions + 1;
                        setSessions(newSessions);
                        if (newSessions % 4 === 0) {
                            setMode('longBreak');
                            return MODES.longBreak.duration;
                        } else {
                            setMode('shortBreak');
                            return MODES.shortBreak.duration;
                        }
                    } else {
                        setMode('work');
                        return MODES.work.duration;
                    }
                });
            }, 1000);
        }
        return () => clearInterval(intervalRef.current);
    }, [isRunning, mode, sessions, playSound]);

    const switchMode = (newMode) => {
        setMode(newMode);
        setTimeLeft(MODES[newMode].duration);
        setIsRunning(false);
    };

    const toggleTimer = () => {
        setIsRunning(!isRunning);
    };

    const resetTimer = () => {
        setIsRunning(false);
        setTimeLeft(MODES[mode].duration);
    };

    const markComplete = () => {
        setCompleted(true);
        try { if (navigator.vibrate) navigator.vibrate([120, 60, 120]); } catch { /* */ }
        if (onComplete) onComplete(activity);
    };

    // Formatlama
    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
    const totalDuration = MODES[mode].duration;
    const progress = ((totalDuration - timeLeft) / totalDuration) * 100;
    const circumference = 2 * Math.PI * 120;
    const strokeDashoffset = circumference - (progress / 100) * circumference;

    return (
        <div className="pomodoro-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
            <div className="pomodoro-modal">
                {/* Üst kısım - Kapatma */}
                <button className="pomodoro-close" onClick={onClose}>
                    <X size={20} />
                </button>

                {/* Aktivite bilgisi */}
                {activity && (
                    <div className="pomodoro-activity-info">
                        <span className="pomodoro-act-emoji">{activity.emoji}</span>
                        <div>
                            <h4>{activity.title}</h4>
                            <span className="pomodoro-act-time">{activity.time} • {activity.duration}</span>
                        </div>
                        {completed && <CheckCircle className="pomodoro-done-icon" size={24} />}
                    </div>
                )}

                {/* Mod seçici */}
                <div className="pomodoro-modes">
                    {Object.entries(MODES).map(([key, val]) => (
                        <button
                            key={key}
                            className={`pomodoro-mode-btn ${mode === key ? 'active' : ''}`}
                            onClick={() => switchMode(key)}
                            style={mode === key ? { background: val.color } : {}}
                        >
                            {val.icon} {val.label}
                        </button>
                    ))}
                </div>

                {/* Dairesel zamanlayıcı */}
                <div className="pomodoro-timer-wrapper">
                    <svg className="pomodoro-ring" viewBox="0 0 260 260">
                        <circle
                            className="pomodoro-ring-bg"
                            cx="130" cy="130" r="120"
                            strokeWidth="6"
                        />
                        <circle
                            className="pomodoro-ring-progress"
                            cx="130" cy="130" r="120"
                            strokeWidth="6"
                            style={{
                                strokeDasharray: circumference,
                                strokeDashoffset: strokeDashoffset,
                                stroke: MODES[mode].color
                            }}
                        />
                    </svg>
                    <div className="pomodoro-time-display">
                        <span className="pomodoro-minutes">{String(minutes).padStart(2, '0')}</span>
                        <span className="pomodoro-separator">:</span>
                        <span className="pomodoro-seconds">{String(seconds).padStart(2, '0')}</span>
                    </div>
                    <span className="pomodoro-mode-label" style={{ color: MODES[mode].color }}>
                        {MODES[mode].label}
                    </span>
                </div>

                {/* Kontrol butonları */}
                <div className="pomodoro-controls">
                    <button className="pomodoro-ctrl-btn reset" onClick={resetTimer} title="Sıfırla">
                        <RotateCcw size={20} />
                    </button>
                    <button
                        className={`pomodoro-ctrl-btn main ${isRunning ? 'pause' : 'play'}`}
                        onClick={toggleTimer}
                        style={{ background: MODES[mode].color }}
                    >
                        {isRunning ? <Pause size={28} /> : <Play size={28} />}
                    </button>
                    <button
                        className="pomodoro-ctrl-btn complete"
                        onClick={markComplete}
                        title="Tamamlandı"
                        disabled={completed}
                    >
                        <CheckCircle size={20} />
                    </button>
                </div>

                {/* Oturum sayacı */}
                <div className="pomodoro-sessions">
                    <span className="pomodoro-sessions-label">Oturumlar</span>
                    <div className="pomodoro-dots">
                        {[...Array(4)].map((_, i) => (
                            <div
                                key={i}
                                className={`pomodoro-dot ${i < (sessions % 4) ? 'filled' : ''}`}
                                style={i < (sessions % 4) ? { background: MODES[mode].color } : {}}
                            />
                        ))}
                    </div>
                    <span className="pomodoro-session-count">{sessions} tamamlandı</span>
                </div>
            </div>
        </div>
    );
}
