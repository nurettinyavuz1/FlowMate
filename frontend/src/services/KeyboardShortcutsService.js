/**
 * KeyboardShortcutsService - Klavye kısayolları
 * Global ve component-specific shortcuts
 */

class KeyboardShortcutsService {
    constructor() {
        this.shortcuts = new Map();
        this.isListening = false;
        this.modifierKeys = ['ctrl', 'alt', 'shift', 'meta'];
        this.listeners = [];
        this.helpVisible = false;
        this.init();
    }

    init() {
        this.setupDefaultShortcuts();
        this.startListening();
    }

    // Varsayılan kısayolları ayarla
    setupDefaultShortcuts() {
        // Navigation shortcuts
        this.addShortcut('ctrl+k', {
            action: 'openSearch',
            description: 'Arama panelini aç',
            category: 'Navigation',
            global: true
        });

        this.addShortcut('ctrl+/', {
            action: 'toggleHelp',
            description: 'Kısayol yardımını göster/gizle',
            category: 'Help',
            global: true
        });

        this.addShortcut('ctrl+shift+d', {
            action: 'toggleDebug',
            description: 'Debug panelini aç/kapat',
            category: 'Development',
            global: true
        });

        this.addShortcut('ctrl+shift+h', {
            action: 'toggleHealth',
            description: 'Health panelini aç/kapat',
            category: 'Development',
            global: true
        });

        // App shortcuts
        this.addShortcut('ctrl+n', {
            action: 'newPlan',
            description: 'Yeni plan oluştur',
            category: 'App',
            global: false
        });

        this.addShortcut('ctrl+shift+n', {
            action: 'clearPlan',
            description: 'Planı temizle',
            category: 'App',
            global: false
        });

        this.addShortcut('ctrl+shift+c', {
            action: 'openChat',
            description: 'Chatbot\'u aç',
            category: 'App',
            global: false
        });

        this.addShortcut('ctrl+shift+s', {
            action: 'openSettings',
            description: 'Ayarları aç',
            category: 'App',
            global: false
        });

        this.addShortcut('ctrl+shift+p', {
            action: 'openProfile',
            description: 'Profili aç',
            category: 'App',
            global: false
        });

        // Theme shortcuts
        this.addShortcut('ctrl+shift+t', {
            action: 'toggleTheme',
            description: 'Temayı değiştir',
            category: 'Appearance',
            global: true
        });

        this.addShortcut('ctrl+shift+l', {
            action: 'setLightTheme',
            description: 'Açık tema',
            category: 'Appearance',
            global: true
        });

        this.addShortcut('ctrl+shift+m', {
            action: 'setDarkTheme',
            description: 'Koyu tema',
            category: 'Appearance',
            global: true
        });

        // Data shortcuts
        this.addShortcut('ctrl+shift+b', {
            action: 'createBackup',
            description: 'Yedek oluştur',
            category: 'Data',
            global: true
        });

        this.addShortcut('ctrl+shift+r', {
            action: 'restoreBackup',
            description: 'Yedek geri yükle',
            category: 'Data',
            global: true
        });

        // Utility shortcuts
        this.addShortcut('ctrl+shift+e', {
            action: 'exportData',
            description: 'Veri dışa aktar',
            category: 'Data',
            global: true
        });

        this.addShortcut('ctrl+shift+i', {
            action: 'importData',
            description: 'Veri içe aktar',
            category: 'Data',
            global: true
        });

        this.addShortcut('ctrl+shift+/', {
            action: 'clearCache',
            description: 'Önbelleği temizle',
            category: 'Data',
            global: true
        });

        // Quick actions
        this.addShortcut('ctrl+1', {
            action: 'setEnergy1',
            description: 'Enerji: 1',
            category: 'Quick Actions',
            global: false
        });

        this.addShortcut('ctrl+2', {
            action: 'setEnergy5',
            description: 'Enerji: 5',
            category: 'Quick Actions',
            global: false
        });

        this.addShortcut('ctrl+3', {
            action: 'setEnergy10',
            description: 'Enerji: 10',
            category: 'Quick Actions',
            global: false
        });

        this.addShortcut('ctrl+shift+1', {
            action: 'setMoodHappy',
            description: 'Ruh hali: Mutlu',
            category: 'Quick Actions',
            global: false
        });

        this.addShortcut('ctrl+shift+2', {
            action: 'setMoodTired',
            description: 'Ruh hali: Yorgun',
            category: 'Quick Actions',
            global: false
        });

        this.addShortcut('ctrl+shift+3', {
            action: 'setMoodStressed',
            description: 'Ruh hali: Stresli',
            category: 'Quick Actions',
            global: false
        });

        // Browser shortcuts
        this.addShortcut('f11', {
            action: 'toggleFullscreen',
            description: 'Tam ekran modu',
            category: 'Browser',
            global: true
        });

        this.addShortcut('ctrl+r', {
            action: 'refreshApp',
            description: 'Uygulamayı yenile',
            category: 'Browser',
            global: true
        });

        this.addShortcut('ctrl+shift+r', {
            action: 'hardRefresh',
            description: 'Sert yenile (cache temizle)',
            category: 'Browser',
            global: true
        });
    }

    // Kısayol ekle
    addShortcut(key, config) {
        const normalizedKey = this.normalizeKey(key);
        this.shortcuts.set(normalizedKey, {
            key: normalizedKey,
            ...config,
            count: 0,
            lastUsed: null
        });
    }

    // Kısayol kaldır
    removeShortcut(key) {
        const normalizedKey = this.normalizeKey(key);
        return this.shortcuts.delete(normalizedKey);
    }

    // Key'i normalize et
    normalizeKey(key) {
        return key.toLowerCase().replace(/\s+/g, '');
    }

    // Key'i parse et
    parseKey(event) {
        const parts = [];
        
        if (event.ctrlKey) parts.push('ctrl');
        if (event.altKey) parts.push('alt');
        if (event.shiftKey) parts.push('shift');
        if (event.metaKey) parts.push('meta');
        
        // Key'i al
        let key = event.key.toLowerCase();
        
        // Özel key'leri normalize et
        const keyMap = {
            ' ': 'space',
            'arrowup': 'up',
            'arrowdown': 'down',
            'arrowleft': 'left',
            'arrowright': 'right',
            'escape': 'esc'
        };
        
        key = keyMap[key] || key;
        parts.push(key);
        
        return parts.join('+');
    }

    // Dinlemeyi başlat
    startListening() {
        if (this.isListening) return;
        
        this.isListening = true;
        document.addEventListener('keydown', this.handleKeyDown.bind(this));
        document.addEventListener('keyup', this.handleKeyUp.bind(this));
    }

    // Dinlemeyi durdur
    stopListening() {
        if (!this.isListening) return;
        
        this.isListening = false;
        document.removeEventListener('keydown', this.handleKeyDown.bind(this));
        document.removeEventListener('keyup', this.handleKeyUp.bind(this));
    }

    // Key down event handler
    handleKeyDown(event) {
        // Input alanlarında kısayolları engelle (global olmayanlar için)
        if (!this.shouldHandleShortcut(event)) {
            return;
        }

        const key = this.parseKey(event);
        const shortcut = this.shortcuts.get(key);

        if (shortcut) {
            event.preventDefault();
            event.stopPropagation();
            
            // Kısayol kullanımını kaydet
            shortcut.count++;
            shortcut.lastUsed = new Date().toISOString();
            
            // Event'i tetikle
            this.emit('shortcut', {
                action: shortcut.action,
                key,
                shortcut,
                event
            });

            // Help'i göster/gizle
            if (shortcut.action === 'toggleHelp') {
                this.toggleHelp();
            }
        }
    }

    // Key up event handler
    handleKeyUp(event) {
        // Key up için özel logic
    }

    // Kısayolun handle edilip edilmeyeceğini kontrol et
    shouldHandleShortcut(event) {
        const target = event.target;
        const tagName = target.tagName.toLowerCase();
        
        // Input, textarea, contenteditable alanlarında
        if (tagName === 'input' || tagName === 'textarea' || target.isContentEditable) {
            // Sadece global kısayollar handle et
            const key = this.parseKey(event);
            const shortcut = this.shortcuts.get(key);
            return shortcut && shortcut.global;
        }
        
        return true;
    }

    // Event listener ekle
    addListener(callback) {
        this.listeners.push(callback);
    }

    // Event tetikle
    emit(event, data) {
        this.listeners.forEach(callback => callback(event, data));
    }

    // Kısayolları al
    getShortcuts(category = null) {
        const shortcuts = Array.from(this.shortcuts.values());
        
        if (category) {
            return shortcuts.filter(s => s.category === category);
        }
        
        return shortcuts;
    }

    // Kategorileri al
    getCategories() {
        const categories = new Set();
        this.shortcuts.forEach(shortcut => {
            categories.add(shortcut.category);
        });
        return Array.from(categories).sort();
    }

    // Help'i göster/gizle
    toggleHelp() {
        this.helpVisible = !this.helpVisible;
        this.emit('helpToggle', { visible: this.helpVisible });
    }

    // Help'i göster
    showHelp() {
        this.helpVisible = true;
        this.emit('helpToggle', { visible: true });
    }

    // Help'i gizle
    hideHelp() {
        this.helpVisible = false;
        this.emit('helpToggle', { visible: false });
    }

    // Kısayol istatistikleri
    getStats() {
        const stats = {
            totalShortcuts: this.shortcuts.size,
            globalShortcuts: 0,
            localShortcuts: 0,
            mostUsed: null,
            categories: {}
        };

        this.shortcuts.forEach(shortcut => {
            if (shortcut.global) {
                stats.globalShortcuts++;
            } else {
                stats.localShortcuts++;
            }

            // Kategori istatistikleri
            if (!stats.categories[shortcut.category]) {
                stats.categories[shortcut.category] = 0;
            }
            stats.categories[shortcut.category]++;

            // En çok kullanılan
            if (!stats.mostUsed || shortcut.count > stats.mostUsed.count) {
                stats.mostUsed = shortcut;
            }
        });

        return stats;
    }

    // Kısayol kullanım geçmişi
    getUsageHistory() {
        const history = [];
        this.shortcuts.forEach(shortcut => {
            if (shortcut.count > 0) {
                history.push({
                    action: shortcut.action,
                    count: shortcut.count,
                    lastUsed: shortcut.lastUsed,
                    category: shortcut.category
                });
            }
        });
        
        return history.sort((a, b) => b.count - a.count);
    }

    // Kısayolları export et
    exportShortcuts() {
        const data = {
            shortcuts: Array.from(this.shortcuts.entries()),
            stats: this.getStats(),
            exportedAt: new Date().toISOString()
        };
        
        return JSON.stringify(data, null, 2);
    }

    // Kısayolları import et
    importShortcuts(data) {
        try {
            const parsed = JSON.parse(data);
            
            if (parsed.shortcuts && Array.isArray(parsed.shortcuts)) {
                this.shortcuts.clear();
                parsed.shortcuts.forEach(([key, config]) => {
                    this.shortcuts.set(key, config);
                });
                
                this.emit('shortcutsImported', { count: parsed.shortcuts.length });
                return true;
            }
        } catch (error) {
            console.error('Failed to import shortcuts:', error);
            return false;
        }
        
        return false;
    }

    // Kısayolları sıfırla
    resetShortcuts() {
        this.shortcuts.clear();
        this.setupDefaultShortcuts();
        this.emit('shortcutsReset');
    }

    // Kısayolun var olup olmadığını kontrol et
    hasShortcut(key) {
        const normalizedKey = this.normalizeKey(key);
        return this.shortcuts.has(normalizedKey);
    }

    // Kısayol bilgisini al
    getShortcut(key) {
        const normalizedKey = this.normalizeKey(key);
        return this.shortcuts.get(normalizedKey);
    }
}

// Singleton instance
const keyboardShortcutsService = new KeyboardShortcutsService();

export default keyboardShortcutsService;
