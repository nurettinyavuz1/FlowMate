/**
 * SyncService - Cross-device synchronization service
 * MongoDB ile localStorage senkronizasyonu
 */

import { authAPI } from '../api/flowmate';

class SyncService {
    constructor() {
        this.syncInProgress = false;
        this.lastSyncTime = localStorage.getItem('flowmate-last-sync') || 0;
        this.syncInterval = 5 * 60 * 1000; // 5 dakika
        this.listeners = [];
    }

    // Senkronizasyon event listener'ı ekle
    addListener(callback) {
        this.listeners.push(callback);
    }

    // Event tetikle
    emit(event, data) {
        this.listeners.forEach(callback => callback(event, data));
    }

    // Tüm verileri senkronize et
    async syncAll() {
        if (this.syncInProgress || !authAPI.getMe) return;
        
        try {
            this.syncInProgress = true;
            this.emit('syncStart', { type: 'all' });

            const token = localStorage.getItem('flowmate-token');
            if (!token) {
                this.emit('syncError', { error: 'No authentication token' });
                return;
            }

            // Backend'den verileri çek
            const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:4000'}/api/sync/pull`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                throw new Error(`Sync failed: ${response.statusText}`);
            }

            const remoteData = await response.json();
            
            // Yerel verileri güncelle
            this.updateLocalData(remoteData);
            
            // Son senkronizasyon zamanını kaydet
            localStorage.setItem('flowmate-last-sync', Date.now().toString());
            this.lastSyncTime = Date.now();
            
            this.emit('syncComplete', { 
                type: 'all',
                timestamp: this.lastSyncTime,
                data: remoteData 
            });

        } catch (error) {
            console.error('Sync error:', error);
            this.emit('syncError', { error: error.message });
        } finally {
            this.syncInProgress = false;
        }
    }

    // Yerel verileri güncelle
    updateLocalData(remoteData) {
        try {
            // Plan geçmişi
            if (remoteData.planHistory && Array.isArray(remoteData.planHistory)) {
                localStorage.setItem('flowmate-plan-history', JSON.stringify(remoteData.planHistory));
            }

            // Chat geçmişi
            if (remoteData.chatHistory && Array.isArray(remoteData.chatHistory)) {
                localStorage.setItem('flowmate-chat-history', JSON.stringify(remoteData.chatHistory));
            }

            // Tamamlanan aktiviteler
            if (remoteData.completedActivities && typeof remoteData.completedActivities === 'object') {
                Object.keys(remoteData.completedActivities).forEach(date => {
                    localStorage.setItem(`flowmate-progress-${date}`, JSON.stringify(remoteData.completedActivities[date]));
                });
            }

            // Completion dates
            if (remoteData.completionDates && Array.isArray(remoteData.completionDates)) {
                localStorage.setItem('flowmate-completion-dates', JSON.stringify(remoteData.completionDates));
            }

            // Mevcut plan
            if (remoteData.currentPlan) {
                localStorage.setItem('flowmate-current-plan', JSON.stringify(remoteData.currentPlan));
            }

            // Kullanıcı ayarları
            if (remoteData.settings) {
                localStorage.setItem('flowmate-settings', JSON.stringify(remoteData.settings));
            }

            console.log('Local data updated from remote sync');

        } catch (error) {
            console.error('Local data update error:', error);
        }
    }

    // Yerel değişiklikleri remote'a gönder
    async pushChanges(dataType, data) {
        try {
            const token = localStorage.getItem('flowmate-token');
            if (!token) return;

            const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:4000'}/api/sync/push`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    type: dataType,
                    data: data,
                    timestamp: Date.now()
                })
            });

            if (!response.ok) {
                throw new Error(`Push failed: ${response.statusText}`);
            }

            this.emit('pushComplete', { type: dataType, data });

        } catch (error) {
            console.error('Push error:', error);
            this.emit('pushError', { type: dataType, error: error.message });
        }
    }

    // Otomatik senkronizasyonu başlat
    startAutoSync() {
        if (this.autoSyncInterval) {
            clearInterval(this.autoSyncInterval);
        }

        // İlk senkronizasyonu yap
        this.syncAll();

        // Periyodik senkronizasyon
        this.autoSyncInterval = setInterval(() => {
            const timeSinceLastSync = Date.now() - this.lastSyncTime;
            if (timeSinceLastSync >= this.syncInterval) {
                this.syncAll();
            }
        }, this.syncInterval);
    }

    // Otomatik senkronizasyonu durdur
    stopAutoSync() {
        if (this.autoSyncInterval) {
            clearInterval(this.autoSyncInterval);
            this.autoSyncInterval = null;
        }
    }

    // Manuel senkronizasyon tetikle
    async forceSync() {
        await this.syncAll();
    }

    // Veri tipi değiştiğinde çağrılır
    onDataChanged(dataType, data) {
        this.pushChanges(dataType, data);
    }

    // Bağlantı durumunu kontrol et
    async checkConnection() {
        try {
            const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:4000'}/api/health`, {
                method: 'GET',
                headers: { 'Content-Type': 'application/json' }
            });
            return response.ok;
        } catch {
            return false;
        }
    }
}

// Singleton instance
const syncService = new SyncService();

export default syncService;
