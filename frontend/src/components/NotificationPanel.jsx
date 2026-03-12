/**
 * NotificationPanel - Bildirim Paneli Dropdown
 * Navbar'daki zil ikonuna tıklanınca açılır
 */
import { useState, useEffect, useRef } from 'react';
import { Bell, BellOff, Clock, Trash2, Check, CheckCheck, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import notificationService from '../services/NotificationService';
import './NotificationPanel.css';

export default function NotificationPanel() {
    const [open, setOpen] = useState(false);
    const [permission, setPermission] = useState(notificationService.getPermission());
    const [history, setHistory] = useState([]);
    const [reminders, setReminders] = useState([]);
    const [unread, setUnread] = useState(0);
    const panelRef = useRef(null);
    const [nowTs, setNowTs] = useState(0);

    // Verileri yükle
    const refresh = () => {
        setHistory(notificationService.getHistory());
        setReminders(notificationService.getReminders());
        setUnread(notificationService.getUnreadCount());
        setPermission(notificationService.getPermission());
    };

    useEffect(() => {
        setTimeout(refresh, 0);
        const unsub = notificationService.subscribe(refresh);
        return unsub;
    }, []);
    useEffect(() => {
        const id = setInterval(() => setNowTs(Date.now()), 60000);
        return () => clearInterval(id);
    }, []);

    // Dışına tıklanınca kapat
    useEffect(() => {
        const handler = (e) => {
            if (panelRef.current && !panelRef.current.contains(e.target)) {
                setOpen(false);
            }
        };
        if (open) document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, [open]);

    // Panel açıldığında okundu olarak işaretle
    useEffect(() => {
        if (open) {
            notificationService.markAllRead();
        }
    }, [open]);

    const handlePermission = async () => {
        const result = await notificationService.requestPermission();
        setPermission(result);
        if (result === 'granted') {
            notificationService.send('FlowMate 🎉', 'Bildirimler aktif! Artık hatırlatmalar alacaksınız.');
        }
    };

    const handleTestNotification = () => {
        notificationService.send(
            '🧪 Test Bildirimi',
            'FlowMate bildirimleri çalışıyor!',
            '✅'
        );
    };

    const formatTime = (ts) => {
        const d = new Date(ts);
        const now = new Date();
        const diff = now - d;

        if (diff < 60000) return 'Az önce';
        if (diff < 3600000) return `${Math.floor(diff / 60000)} dk önce`;
        if (diff < 86400000) return `${Math.floor(diff / 3600000)} saat önce`;
        return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
    };

    const formatRemaining = (ts) => {
        const diff = ts - nowTs;
        if (diff <= 0) return 'Şimdi';
        const mins = Math.ceil(diff / 60000);
        if (mins < 60) return `${mins} dk sonra`;
        return `${Math.floor(mins / 60)} sa ${mins % 60} dk sonra`;
    };

    return (
        <div className="notif-panel-wrapper" ref={panelRef}>
            {/* Zil Butonu */}
            <motion.button
                className="action-btn notification-btn"
                onClick={() => setOpen(!open)}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
            >
                <Bell size={18} />
                {unread > 0 && (
                    <span className="notif-badge">{unread > 9 ? '9+' : unread}</span>
                )}
            </motion.button>

            {/* Panel */}
            <AnimatePresence>
                {open && (
                    <motion.div
                        className="notif-panel"
                        initial={{ opacity: 0, y: -10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -10, scale: 0.95 }}
                        transition={{ duration: 0.2 }}
                    >
                        {/* Header */}
                        <div className="notif-panel-header">
                            <h4>🔔 Bildirimler</h4>
                            <button className="notif-close-btn" onClick={() => setOpen(false)}>
                                <X size={16} />
                            </button>
                        </div>

                        {/* İzin Durumu */}
                        {permission !== 'granted' && (
                            <div className="notif-permission">
                                <BellOff size={16} />
                                <span>Bildirimler kapalı</span>
                                <button onClick={handlePermission}>
                                    {permission === 'denied' ? 'Tarayıcıdan Aç' : 'İzin Ver'}
                                </button>
                            </div>
                        )}

                        {/* Aktif Hatırlatmalar */}
                        {reminders.length > 0 && (
                            <div className="notif-section">
                                <div className="notif-section-title">
                                    <Clock size={14} /> Bekleyen Hatırlatmalar
                                </div>
                                {reminders.map((r) => (
                                    <div key={r.id} className="notif-item reminder">
                                        <span className="notif-icon">⏰</span>
                                        <div className="notif-content">
                                            <span className="notif-title">{r.title}</span>
                                            <span className="notif-meta">{formatRemaining(r.scheduledFor)}</span>
                                        </div>
                                        <button
                                            className="notif-dismiss"
                                            onClick={() => notificationService.cancelReminder(r.id)}
                                        >
                                            <X size={14} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Geçmiş */}
                        <div className="notif-section">
                            <div className="notif-section-title">
                                <CheckCheck size={14} /> Geçmiş
                                {history.length > 0 && (
                                    <button
                                        className="notif-clear-btn"
                                        onClick={() => { notificationService.clearHistory(); refresh(); }}
                                    >
                                        <Trash2 size={12} /> Temizle
                                    </button>
                                )}
                            </div>
                            {history.length === 0 ? (
                                <div className="notif-empty">
                                    <span>🔕</span>
                                    Henüz bildirim yok
                                </div>
                            ) : (
                                history.slice(0, 10).map((n, i) => (
                                    <div key={i} className={`notif-item ${n.read ? '' : 'unread'}`}>
                                        <span className="notif-icon">{n.icon || '🔔'}</span>
                                        <div className="notif-content">
                                            <span className="notif-title">{n.title}</span>
                                            <span className="notif-body">{n.body}</span>
                                            <span className="notif-meta">{formatTime(n.time)}</span>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        {/* Alt Aksiyonlar */}
                        {permission === 'granted' && (
                            <div className="notif-panel-footer">
                                <button onClick={handleTestNotification}>
                                    🧪 Test Bildirimi
                                </button>
                            </div>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
