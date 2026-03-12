/**
 * NotificationService - Tarayıcı Bildirim Yönetimi
 * İzin isteme, zamanlama, hatırlatma ve localStorage ile geçmiş takibi
 */

const STORAGE_KEY = 'flowmate-reminders';
const NOTIF_HISTORY_KEY = 'flowmate-notifications';

class NotificationService {
    constructor() {
        this.timers = new Map();
        this.listeners = new Set();
    }

    // İzin iste
    async requestPermission() {
        if (!('Notification' in window)) return 'unsupported';
        if (Notification.permission === 'granted') return 'granted';
        if (Notification.permission === 'denied') return 'denied';
        const result = await Notification.requestPermission();
        return result;
    }

    // İzin durumu
    getPermission() {
        if (!('Notification' in window)) return 'unsupported';
        return Notification.permission;
    }

    // Bildirim gönder
    send(title, body, icon = '🔔') {
        if (Notification.permission !== 'granted') return;

        const notif = new Notification(title, {
            body,
            icon: '/favicon.ico',
            badge: '/favicon.ico',
            tag: `flowmate-${Date.now()}`,
            silent: false
        });

        // Geçmişe kaydet
        this._saveToHistory({ title, body, icon, time: Date.now(), read: false });
        this._notifyListeners();

        notif.onclick = () => {
            window.focus();
            notif.close();
        };

        return notif;
    }

    // Hatırlatma zamanlayıcısı kur (dakika cinsinden)
    scheduleReminder(id, title, body, minutesFromNow) {
        // Varsa öncekini temizle
        if (this.timers.has(id)) {
            clearTimeout(this.timers.get(id));
        }

        const ms = minutesFromNow * 60 * 1000;
        const timer = setTimeout(() => {
            this.send(title, body, '⏰');
            this.timers.delete(id);
            this._removeReminder(id);
        }, ms);

        this.timers.set(id, timer);

        // LocalStorage'a kaydet
        this._saveReminder({
            id,
            title,
            body,
            scheduledFor: Date.now() + ms,
            createdAt: Date.now()
        });

        this._notifyListeners();
    }

    // Aktivite için hatırlatma
    scheduleActivityReminder(activity, minutesBefore = 5) {
        const [hours, minutes] = (activity.time || '09:00').split(':').map(Number);
        const now = new Date();
        const target = new Date();
        target.setHours(hours, minutes - minutesBefore, 0, 0);

        const diff = target.getTime() - now.getTime();
        if (diff <= 0) {
            // Zaman geçmiş, hemen hatırlat
            this.send(
                `${activity.emoji || '📌'} ${activity.title}`,
                `Şimdi başlama zamanı! (${activity.duration || ''})`,
                '⏰'
            );
            return;
        }

        const minutesFromNow = Math.ceil(diff / 60000);
        const id = `act-${activity.time}-${activity.title?.slice(0, 10)}`;
        this.scheduleReminder(
            id,
            `${activity.emoji || '📌'} ${activity.title}`,
            `${minutesBefore} dakika sonra başlıyor! (${activity.duration || ''})`,
            minutesFromNow
        );
    }

    // Tüm zamanlayıcıları iptal et
    clearAll() {
        this.timers.forEach(timer => clearTimeout(timer));
        this.timers.clear();
        localStorage.removeItem(STORAGE_KEY);
        this._notifyListeners();
    }

    // Belirli bir hatırlatmayı iptal et
    cancelReminder(id) {
        if (this.timers.has(id)) {
            clearTimeout(this.timers.get(id));
            this.timers.delete(id);
        }
        this._removeReminder(id);
        this._notifyListeners();
    }

    // Aktif hatırlatmaları getir
    getReminders() {
        try {
            const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
            return data.filter(r => r.scheduledFor > Date.now());
        } catch { return []; }
    }

    // Bildirim geçmişini getir
    getHistory() {
        try {
            return JSON.parse(localStorage.getItem(NOTIF_HISTORY_KEY) || '[]');
        } catch { return []; }
    }

    // Okunmamış bildirim sayısı
    getUnreadCount() {
        return this.getHistory().filter(n => !n.read).length + this.getReminders().length;
    }

    // Tüm bildirimleri okundu olarak işaretle
    markAllRead() {
        try {
            const history = this.getHistory();
            history.forEach(n => n.read = true);
            localStorage.setItem(NOTIF_HISTORY_KEY, JSON.stringify(history));
            this._notifyListeners();
        } catch { /* */ }
    }

    // Geçmişi temizle
    clearHistory() {
        localStorage.removeItem(NOTIF_HISTORY_KEY);
        this._notifyListeners();
    }

    // Listener kayıt
    subscribe(fn) {
        this.listeners.add(fn);
        return () => this.listeners.delete(fn);
    }

    // --- Private ---
    _notifyListeners() {
        this.listeners.forEach(fn => fn());
    }

    _saveReminder(reminder) {
        try {
            const existing = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
            const filtered = existing.filter(r => r.id !== reminder.id);
            filtered.push(reminder);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
        } catch { /* */ }
    }

    _removeReminder(id) {
        try {
            const existing = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
            localStorage.setItem(STORAGE_KEY, JSON.stringify(existing.filter(r => r.id !== id)));
        } catch { /* */ }
    }

    _saveToHistory(notif) {
        try {
            const history = this.getHistory();
            history.unshift(notif);
            // Son 50 bildirimi tut
            localStorage.setItem(NOTIF_HISTORY_KEY, JSON.stringify(history.slice(0, 50)));
        } catch { /* */ }
    }
}

// Singleton instance
const notificationService = new NotificationService();
export default notificationService;
