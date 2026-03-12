/**
 * BackupService - Veri yedekleme sistemi
 * Otomatik ve manuel yedekleme
 */

class BackupService {
    constructor() {
        this.backupKeys = [
            'flowmate-token',
            'flowmate-saved-plan',
            'flowmate-progress',
            'flowmate-completion-dates',
            'flowmate-current-plan',
            'flowmate-chat-history',
            'flowmate-onboarding-completed',
            'flowmate-onboarding-date',
            'flowmate-performance-metrics',
            'flowmate-ab-tests',
            'flowmate-settings',
            'flowmate-theme',
            'flowmate-language'
        ];
        
        this.backupHistory = [];
        this.autoBackupInterval = null;
        this.maxBackups = 10;
        this.loadBackupHistory();
    }

    // Yedekleme geçmişini yükle
    loadBackupHistory() {
        try {
            const saved = localStorage.getItem('flowmate-backup-history');
            if (saved) {
                this.backupHistory = JSON.parse(saved);
            }
        } catch (error) {
            console.warn('Failed to load backup history:', error);
        }
    }

    // Yedekleme geçmişini kaydet
    saveBackupHistory() {
        try {
            localStorage.setItem('flowmate-backup-history', JSON.stringify(this.backupHistory));
        } catch (error) {
            console.warn('Failed to save backup history:', error);
        }
    }

    // Tüm verileri yedekle
    createBackup(name = null) {
        const backupData = {
            id: `backup_${Date.now()}`,
            name: name || `Backup ${new Date().toLocaleString()}`,
            timestamp: new Date().toISOString(),
            version: '1.0.0',
            data: {},
            metadata: {
                totalKeys: 0,
                totalSize: 0,
                userAgent: navigator.userAgent,
                url: window.location.href
            }
        };

        // FlowMate ile ilgili tüm verileri topla
        this.backupKeys.forEach(key => {
            try {
                const value = localStorage.getItem(key);
                if (value !== null) {
                    backupData.data[key] = value;
                    backupData.metadata.totalKeys++;
                    backupData.metadata.totalSize += new Blob([value]).size;
                }
            } catch (error) {
                console.warn(`Failed to backup key ${key}:`, error);
            }
        });

        // Yedekleme geçmişine ekle
        this.backupHistory.unshift(backupData);
        
        // Maksimum yedek sayısını koru
        if (this.backupHistory.length > this.maxBackups) {
            this.backupHistory = this.backupHistory.slice(0, this.maxBackups);
        }

        this.saveBackupHistory();
        
        return backupData;
    }

    // Yedeği geri yükle
    restoreBackup(backupId) {
        const backup = this.backupHistory.find(b => b.id === backupId);
        if (!backup) {
            throw new Error(`Backup not found: ${backupId}`);
        }

        // Önce mevcut verileri yedekle
        this.createBackup('Pre-restore backup');

        // Verileri geri yükle
        Object.entries(backup.data).forEach(([key, value]) => {
            try {
                localStorage.setItem(key, value);
            } catch (error) {
                console.warn(`Failed to restore key ${key}:`, error);
            }
        });

        return backup;
    }

    // Yedeği sil
    deleteBackup(backupId) {
        const index = this.backupHistory.findIndex(b => b.id === backupId);
        if (index !== -1) {
            this.backupHistory.splice(index, 1);
            this.saveBackupHistory();
            return true;
        }
        return false;
    }

    // Yedeği indir
    downloadBackup(backupId = null) {
        const backup = backupId 
            ? this.backupHistory.find(b => b.id === backupId)
            : this.createBackup();

        if (!backup) {
            throw new Error('No backup found');
        }

        const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `flowmate-backup-${backup.id}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        return backup;
    }

    // Yedeği dosyadan yükle
    uploadBackup(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            
            reader.onload = (e) => {
                try {
                    const backup = JSON.parse(e.target.result);
                    
                    // Yedeği doğrula
                    if (!backup.id || !backup.data || !backup.timestamp) {
                        throw new Error('Invalid backup format');
                    }

                    // Yedeği geçmişe ekle
                    this.backupHistory.unshift(backup);
                    
                    if (this.backupHistory.length > this.maxBackups) {
                        this.backupHistory = this.backupHistory.slice(0, this.maxBackups);
                    }

                    this.saveBackupHistory();
                    resolve(backup);
                } catch (error) {
                    reject(new Error('Failed to parse backup file'));
                }
            };

            reader.onerror = () => {
                reject(new Error('Failed to read backup file'));
            };

            reader.readAsText(file);
        });
    }

    // Otomatik yedeklemeyi başlat
    startAutoBackup(intervalMs = 24 * 60 * 60 * 1000) { // 24 saat
        this.stopAutoBackup();
        
        this.autoBackupInterval = setInterval(() => {
            this.createBackup('Auto backup');
        }, intervalMs);
    }

    // Otomatik yedeklemeyi durdur
    stopAutoBackup() {
        if (this.autoBackupInterval) {
            clearInterval(this.autoBackupInterval);
            this.autoBackupInterval = null;
        }
    }

    // Yedekleme geçmişini al
    getBackupHistory() {
        return this.backupHistory;
    }

    // Yedekleme istatistikleri
    getBackupStats() {
        const stats = {
            totalBackups: this.backupHistory.length,
            totalSize: 0,
            oldestBackup: null,
            newestBackup: null,
            autoBackupEnabled: this.autoBackupInterval !== null
        };

        if (this.backupHistory.length > 0) {
            stats.oldestBackup = this.backupHistory[this.backupHistory.length - 1];
            stats.newestBackup = this.backupHistory[0];
            
            stats.totalSize = this.backupHistory.reduce((sum, backup) => {
                return sum + (backup.metadata?.totalSize || 0);
            }, 0);
        }

        return stats;
    }

    // Yedeği doğrula
    validateBackup(backup) {
        const errors = [];
        
        if (!backup.id) errors.push('Missing backup ID');
        if (!backup.timestamp) errors.push('Missing timestamp');
        if (!backup.data) errors.push('Missing data');
        if (!backup.version) errors.push('Missing version');
        
        if (backup.data) {
            const requiredKeys = ['flowmate-token'];
            requiredKeys.forEach(key => {
                if (!backup.data[key]) {
                    errors.push(`Missing required key: ${key}`);
                }
            });
        }

        return {
            isValid: errors.length === 0,
            errors
        };
    }

    // Temizlik - eski yedekleri sil
    cleanup(olderThanDays = 30) {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);
        
        const originalLength = this.backupHistory.length;
        this.backupHistory = this.backupHistory.filter(backup => {
            const backupDate = new Date(backup.timestamp);
            return backupDate > cutoffDate;
        });
        
        const removedCount = originalLength - this.backupHistory.length;
        
        if (removedCount > 0) {
            this.saveBackupHistory();
        }
        
        return removedCount;
    }

    // Veri senkronizasyon durumu
    getSyncStatus() {
        const currentData = {};
        let totalKeys = 0;
        let totalSize = 0;

        this.backupKeys.forEach(key => {
            try {
                const value = localStorage.getItem(key);
                if (value !== null) {
                    currentData[key] = value;
                    totalKeys++;
                    totalSize += new Blob([value]).size;
                }
            } catch (error) {
                console.warn(`Failed to check key ${key}:`, error);
            }
        });

        return {
            totalKeys,
            totalSize,
            currentData,
            lastBackup: this.backupHistory[0] || null,
            hasBackup: this.backupHistory.length > 0
        };
    }

    // Diff - yedek ile mevcut veriyi karşılaştır
    compareWithBackup(backupId) {
        const backup = this.backupHistory.find(b => b.id === backupId);
        if (!backup) {
            throw new Error(`Backup not found: ${backupId}`);
        }

        const currentStatus = this.getSyncStatus();
        const diff = {
            added: [],
            removed: [],
            modified: [],
            unchanged: []
        };

        // Mevcut verileri kontrol et
        Object.keys(currentStatus.currentData).forEach(key => {
            const currentValue = currentStatus.currentData[key];
            const backupValue = backup.data[key];

            if (!backupValue) {
                diff.added.push(key);
            } else if (currentValue !== backupValue) {
                diff.modified.push(key);
            } else {
                diff.unchanged.push(key);
            }
        });

        // Yedekte olan ama mevcut olmayanları kontrol et
        Object.keys(backup.data).forEach(key => {
            if (!currentStatus.currentData[key]) {
                diff.removed.push(key);
            }
        });

        return diff;
    }
}

// Singleton instance
const backupService = new BackupService();

export default backupService;
