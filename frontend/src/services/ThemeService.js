/**
 * ThemeService - Tema yönetimi
 * Dark mode, light mode, system theme
 */

class ThemeService {
    constructor() {
        this.themes = {
            light: {
                name: 'light',
                displayName: 'Açık Tema',
                icon: '☀️',
                colors: {
                    primary: '#667eea',
                    secondary: '#764ba2',
                    background: '#ffffff',
                    surface: '#f8f9fa',
                    text: '#333333',
                    textSecondary: '#666666',
                    border: '#e0e0e0',
                    shadow: 'rgba(0,0,0,0.1)',
                    success: '#10b981',
                    warning: '#f59e0b',
                    error: '#ef4444'
                }
            },
            dark: {
                name: 'dark',
                displayName: 'Koyu Tema',
                icon: '🌙',
                colors: {
                    primary: '#667eea',
                    secondary: '#764ba2',
                    background: '#1a1a1a',
                    surface: '#2d2d2d',
                    text: '#ffffff',
                    textSecondary: '#999999',
                    border: '#444444',
                    shadow: 'rgba(0,0,0,0.3)',
                    success: '#10b981',
                    warning: '#f59e0b',
                    error: '#ef4444'
                }
            }
        };
        
        this.currentTheme = 'light';
        this.listeners = [];
        this.init();
    }

    init() {
        // Kaydedilen temayı yükle
        const savedTheme = localStorage.getItem('flowmate-theme');
        if (savedTheme && this.themes[savedTheme]) {
            this.currentTheme = savedTheme;
        } else {
            // Sistem temasını kontrol et
            this.currentTheme = this.getSystemTheme();
        }
        
        this.applyTheme();
        this.setupSystemThemeListener();
    }

    // Sistem temasını al
    getSystemTheme() {
        if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
            return 'dark';
        }
        return 'light';
    }

    // Sistem tema değişikliklerini dinle
    setupSystemThemeListener() {
        if (window.matchMedia) {
            const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
            
            mediaQuery.addEventListener('change', (e) => {
                const savedTheme = localStorage.getItem('flowmate-theme');
                if (!savedTheme) {
                    // Kullanıcı manuel tema seçmediyse sistem temasını takip et
                    this.currentTheme = e.matches ? 'dark' : 'light';
                    this.applyTheme();
                    this.emit('themeChanged', this.currentTheme);
                }
            });
        }
    }

    // Tema değiştir
    setTheme(themeName) {
        if (!this.themes[themeName]) {
            throw new Error(`Theme not found: ${themeName}`);
        }
        
        this.currentTheme = themeName;
        localStorage.setItem('flowmate-theme', themeName);
        this.applyTheme();
        this.emit('themeChanged', themeName);
    }

    // Temayı uygula
    applyTheme() {
        const theme = this.themes[this.currentTheme];
        const root = document.documentElement;
        
        // CSS değişkenlerini ayarla
        Object.entries(theme.colors).forEach(([key, value]) => {
            root.style.setProperty(`--color-${key}`, value);
        });
        
        // Theme attribute'ını ayarla
        root.setAttribute('data-theme', this.currentTheme);
        
        // Body class'ını güncelle
        document.body.className = document.body.className.replace(/theme-\w+/g, '');
        document.body.classList.add(`theme-${this.currentTheme}`);
        
        // Meta theme-color'ı güncelle
        this.updateMetaThemeColor(theme.colors.background);
    }

    // Meta theme-color'ı güncelle
    updateMetaThemeColor(color) {
        let metaThemeColor = document.querySelector('meta[name="theme-color"]');
        if (!metaThemeColor) {
            metaThemeColor = document.createElement('meta');
            metaThemeColor.name = 'theme-color';
            document.head.appendChild(metaThemeColor);
        }
        metaThemeColor.content = color;
    }

    // Mevcut temayı al
    getCurrentTheme() {
        return this.currentTheme;
    }

    // Tüm temaları al
    getAvailableThemes() {
        return Object.keys(this.themes).map(key => ({
            ...this.themes[key],
            isActive: key === this.currentTheme
        }));
    }

    // Tema renklerini al
    getThemeColors(themeName = null) {
        const theme = this.themes[themeName || this.currentTheme];
        return theme ? theme.colors : null;
    }

    // Belirli bir renk al
    getColor(colorName, themeName = null) {
        const colors = this.getThemeColors(themeName);
        return colors ? colors[colorName] : null;
    }

    // Event listener ekle
    addListener(callback) {
        this.listeners.push(callback);
    }

    // Event tetikle
    emit(event, data) {
        this.listeners.forEach(callback => callback(event, data));
    }

    // Tema geçişi yap (toggle)
    toggleTheme() {
        const nextTheme = this.currentTheme === 'light' ? 'dark' : 'light';
        this.setTheme(nextTheme);
        return nextTheme;
    }

    // Sistem temasını kullan
    useSystemTheme() {
        localStorage.removeItem('flowmate-theme');
        this.currentTheme = this.getSystemTheme();
        this.applyTheme();
        this.emit('themeChanged', this.currentTheme);
    }

    // CSS custom properties oluştur
    generateCSS() {
        let css = ':root {\n';
        
        Object.entries(this.themes).forEach(([themeName, theme]) => {
            css += `  /* ${theme.displayName} */\n`;
            Object.entries(theme.colors).forEach(([colorName, colorValue]) => {
                css += `  --color-${colorName}: ${colorValue};\n`;
            });
            css += '\n';
        });
        
        css += '}\n\n';
        
        // Theme-specific styles
        css += '[data-theme="light"] {\n';
        Object.entries(this.themes.light.colors).forEach(([colorName, colorValue]) => {
            css += `  --color-${colorName}: ${colorValue};\n`;
        });
        css += '}\n\n';
        
        css += '[data-theme="dark"] {\n';
        Object.entries(this.themes.dark.colors).forEach(([colorName, colorValue]) => {
            css += `  --color-${colorName}: ${colorValue};\n`;
        });
        css += '}\n';
        
        return css;
    }

    // Tema geçiş animasyonu
    animateThemeChange(callback) {
        document.body.style.transition = 'background-color 0.3s ease, color 0.3s ease';
        
        setTimeout(() => {
            callback();
            
            setTimeout(() => {
                document.body.style.transition = '';
            }, 300);
        }, 10);
    }

    // Tema geçişini animasyonlu yap
    setThemeAnimated(themeName) {
        if (!this.themes[themeName]) {
            throw new Error(`Theme not found: ${themeName}`);
        }
        
        this.animateThemeChange(() => {
            this.setTheme(themeName);
        });
    }

    // Tema tercihlerini kaydet
    savePreferences(preferences) {
        const prefs = {
            theme: this.currentTheme,
            ...preferences,
            timestamp: new Date().toISOString()
        };
        
        localStorage.setItem('flowmate-theme-preferences', JSON.stringify(prefs));
    }

    // Tema tercihlerini yükle
    loadPreferences() {
        try {
            const saved = localStorage.getItem('flowmate-theme-preferences');
            if (saved) {
                return JSON.parse(saved);
            }
        } catch (error) {
            console.warn('Failed to load theme preferences:', error);
        }
        return null;
    }

    // Tema geçmişini al
    getThemeHistory() {
        try {
            const saved = localStorage.getItem('flowmate-theme-history');
            if (saved) {
                return JSON.parse(saved);
            }
        } catch (error) {
            console.warn('Failed to load theme history:', error);
        }
        return [];
    }

    // Tema geçmişine ekle
    addToHistory(themeName) {
        const history = this.getThemeHistory();
        history.unshift({
            theme: themeName,
            timestamp: new Date().toISOString()
        });
        
        // Son 10 kaydı tut
        if (history.length > 10) {
            history.splice(10);
        }
        
        localStorage.setItem('flowmate-theme-history', JSON.stringify(history));
    }
}

// Singleton instance
const themeService = new ThemeService();

export default themeService;
