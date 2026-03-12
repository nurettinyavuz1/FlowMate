/**
 * AccessibilityService - WCAG 2.1 AA uyumluluğu
 * Erişilebilirlik özellikleri ve kontrolleri
 */

class AccessibilityService {
    constructor() {
        this.settings = {
            reducedMotion: false,
            highContrast: false,
            largeText: false,
            screenReaderMode: false,
            focusVisible: true,
            announcements: true,
            keyboardNavigation: true
        };
        
        this.announcer = null;
        this.focusTrap = null;
        this.skipLinks = [];
        this.init();
    }

    init() {
        this.setupAnnouncer();
        this.setupMediaQueries();
        this.setupSkipLinks();
        this.setupKeyboardNavigation();
        this.loadSettings();
    }

    // Media query'leri ayarla
    setupMediaQueries() {
        // Reduced motion
        if (window.matchMedia) {
            const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
            this.settings.reducedMotion = motionQuery.matches;
            
            motionQuery.addEventListener('change', (e) => {
                this.settings.reducedMotion = e.matches;
                this.applySettings();
            });

            // High contrast
            const contrastQuery = window.matchMedia('(prefers-contrast: high)');
            this.settings.highContrast = contrastQuery.matches;
            
            contrastQuery.addEventListener('change', (e) => {
                this.settings.highContrast = e.matches;
                this.applySettings();
            });
        }
    }

    // Skip link'leri ayarla
    setupSkipLinks() {
        const skipLinks = [
            { href: '#main-content', text: 'Ana içeriğe geç' },
            { href: '#navigation', text: 'Navigasyona geç' },
            { href: '#search', text: 'Aramaya geç' }
        ];

        skipLinks.forEach(link => {
            const element = document.createElement('a');
            element.href = link.href;
            element.textContent = link.text;
            element.className = 'skip-link';
            element.setAttribute('role', 'navigation');
            element.setAttribute('aria-label', link.text);
            
            document.body.insertBefore(element, document.body.firstChild);
            this.skipLinks.push(element);
        });
    }

    // Klavye navigasyonu
    setupKeyboardNavigation() {
        document.addEventListener('keydown', (e) => {
            // Tab tuşu için focus management
            if (e.key === 'Tab') {
                this.handleTabNavigation(e);
            }
            
            // Escape tuşu için modal kapatma
            if (e.key === 'Escape') {
                this.handleEscapeKey(e);
            }
            
            // Enter/Space için aktivasyon
            if (e.key === 'Enter' || e.key === ' ') {
                this.handleActivationKeys(e);
            }
        });
    }

    handleTabNavigation(e) {
        if (!this.settings.keyboardNavigation) return;
        
        // Focus visible indicator'ı göster
        document.body.classList.add('keyboard-navigation');
        
        // Focus indicator'ı 3 saniye sonra gizle
        setTimeout(() => {
            document.body.classList.remove('keyboard-navigation');
        }, 3000);
    }

    handleEscapeKey(e) {
        // Aktif modal'i veya dropdown'u kapat
        const activeModal = document.querySelector('.modal[aria-hidden="false"]');
        if (activeModal) {
            const closeBtn = activeModal.querySelector('.modal-close, [aria-label="Kapat"]');
            if (closeBtn) {
                closeBtn.click();
            }
        }
    }

    handleActivationKeys(e) {
        // Focus'lu element için Enter/Space ile aktivasyon
        const focusedElement = document.activeElement;
        
        if (focusedElement && (focusedElement.role === 'button' || 
            focusedElement.tagName === 'BUTTON' || 
            focusedElement.tagName === 'A' || 
            focusedElement.type === 'checkbox' || 
            focusedElement.type === 'radio')) {
            
            if (e.key === ' ' && focusedElement.type !== 'text' && focusedElement.type !== 'textarea') {
                e.preventDefault();
                focusedElement.click();
            }
        }
    }

    // Announcer (screen reader için duyurular)
    setupAnnouncer() {
        this.announcer = document.createElement('div');
        this.announcer.setAttribute('aria-live', 'polite');
        this.announcer.setAttribute('aria-atomic', 'true');
        this.announcer.className = 'sr-only';
        this.announcer.style.cssText = `
            position: absolute;
            left: -10000px;
            width: 1px;
            height: 1px;
            overflow: hidden;
        `;
        document.body.appendChild(this.announcer);
    }

    // Duyuru yap
    announce(message, priority = 'polite') {
        if (!this.settings.announcements || !this.announcer) return;
        
        this.announcer.setAttribute('aria-live', priority);
        this.announcer.textContent = message;
        
        // Duyuruyu temizle
        setTimeout(() => {
            this.announcer.textContent = '';
        }, 1000);
    }

    // Focus trap (modal için)
    createFocusTrap(element) {
        const focusableElements = element.querySelectorAll(
            'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        
        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];
        
        const trapFocus = (e) => {
            if (e.key === 'Tab') {
                if (e.shiftKey) {
                    if (document.activeElement === firstElement) {
                        lastElement.focus();
                        e.preventDefault();
                    }
                } else {
                    if (document.activeElement === lastElement) {
                        firstElement.focus();
                        e.preventDefault();
                    }
                }
            }
        };
        
        element.addEventListener('keydown', trapFocus);
        
        return {
            element,
            focusableElements,
            firstElement,
            lastElement,
            destroy: () => {
                element.removeEventListener('keydown', trapFocus);
            }
        };
    }

    // Ayarları uygula
    applySettings() {
        const root = document.documentElement;
        
        // Reduced motion
        if (this.settings.reducedMotion) {
            root.style.setProperty('--transition-duration', '0s');
            root.style.setProperty('--animation-duration', '0s');
            document.body.classList.add('reduced-motion');
        } else {
            document.body.classList.remove('reduced-motion');
        }
        
        // High contrast
        if (this.settings.highContrast) {
            root.style.setProperty('--contrast-mode', 'high');
            document.body.classList.add('high-contrast');
        } else {
            document.body.classList.remove('high-contrast');
        }
        
        // Large text
        if (this.settings.largeText) {
            root.style.setProperty('--font-size-multiplier', '1.2');
            document.body.classList.add('large-text');
        } else {
            document.body.classList.remove('large-text');
        }
        
        // Screen reader mode
        if (this.settings.screenReaderMode) {
            document.body.classList.add('screen-reader-mode');
        } else {
            document.body.classList.remove('screen-reader-mode');
        }
        
        // Focus visible
        if (this.settings.focusVisible) {
            document.body.classList.add('focus-visible');
        } else {
            document.body.classList.remove('focus-visible');
        }
        
        this.saveSettings();
    }

    // Ayarı değiştir
    updateSetting(setting, value) {
        if (this.settings.hasOwnProperty(setting)) {
            this.settings[setting] = value;
            this.applySettings();
            this.announce(`${setting} ${value ? 'etkinleştirildi' : 'devre dışı bırakıldı'}`);
        }
    }

    // Ayarları kaydet
    saveSettings() {
        try {
            localStorage.setItem('flowmate-accessibility-settings', JSON.stringify(this.settings));
        } catch (error) {
            console.warn('Failed to save accessibility settings:', error);
        }
    }

    // Ayarları yükle
    loadSettings() {
        try {
            const saved = localStorage.getItem('flowmate-accessibility-settings');
            if (saved) {
                const settings = JSON.parse(saved);
                Object.assign(this.settings, settings);
                this.applySettings();
            }
        } catch (error) {
            console.warn('Failed to load accessibility settings:', error);
        }
    }

    // Element için ARIA attributes ekle
    addAriaAttributes(element, attributes) {
        Object.entries(attributes).forEach(([key, value]) => {
            element.setAttribute(`aria-${key}`, value);
        });
    }

    // Heading hierarchy kontrolü
    validateHeadingHierarchy() {
        const headings = document.querySelectorAll('h1, h2, h3, h4, h5, h6');
        const issues = [];
        let lastLevel = 0;
        
        headings.forEach((heading, index) => {
            const level = parseInt(heading.tagName.charAt(1));
            
            // Boş heading kontrolü
            if (!heading.textContent.trim()) {
                issues.push({
                    type: 'empty-heading',
                    element: heading,
                    message: 'Boş heading bulundu'
                });
            }
            
            // Hierarchy kontrolü
            if (level > lastLevel + 1) {
                issues.push({
                    type: 'heading-skip',
                    element: heading,
                    message: `Heading seviyesi atlandı: H${lastLevel} -> H${level}`
                });
            }
            
            lastLevel = level;
        });
        
        return issues;
    }

    // Color contrast kontrolü
    validateColorContrast(element) {
        const styles = window.getComputedStyle(element);
        const color = styles.color;
        const backgroundColor = styles.backgroundColor;
        
        // Basit contrast hesaplaması
        const getLuminance = (rgb) => {
            const [r, g, b] = rgb.match(/\d+/g).map(Number);
            const rsRGB = r / 255;
            const gsRGB = g / 255;
            const bsRGB = b / 255;
            
            const rLinear = rsRGB <= 0.03928 ? rsRGB / 12.92 : Math.pow((rsRGB + 0.055) / 1.055, 2.4);
            const gLinear = gsRGB <= 0.03928 ? gsRGB / 12.92 : Math.pow((gsRGB + 0.055) / 1.055, 2.4);
            const bLinear = bsRGB <= 0.03928 ? bsRGB / 12.92 : Math.pow((bsRGB + 0.055) / 1.055, 2.4);
            
            return 0.2126 * rLinear + 0.7152 * gLinear + 0.0722 * bLinear;
        };
        
        const rgbToHex = (rgb) => {
            const [r, g, b] = rgb.match(/\d+/g).map(Number);
            return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
        };
        
        try {
            const colorLum = getLuminance(color);
            const bgLum = getLuminance(backgroundColor);
            const contrast = (Math.max(colorLum, bgLum) + 0.05) / (Math.min(colorLum, bgLum) + 0.05);
            
            return {
                contrast: contrast,
                passes: contrast >= 4.5, // WCAG AA standard
                color: rgbToHex(color),
                backgroundColor: rgbToHex(backgroundColor)
            };
        } catch (error) {
            return { error: 'Failed to calculate contrast' };
        }
    }

    // Form erişilebilirliği kontrolü
    validateFormAccessibility(form) {
        const issues = [];
        
        // Label kontrolü
        const inputs = form.querySelectorAll('input, select, textarea');
        inputs.forEach(input => {
            const label = form.querySelector(`label[for="${input.id}"]`) ||
                          input.closest('label') ||
                          input.getAttribute('aria-label') ||
                          input.getAttribute('aria-labelledby');
            
            if (!label) {
                issues.push({
                    type: 'missing-label',
                    element: input,
                    message: 'Form elemanı için label bulunamadı'
                });
            }
        });
        
        // Required field kontrolü
        inputs.forEach(input => {
            if (input.required) {
                const ariaRequired = input.getAttribute('aria-required');
                if (ariaRequired === 'false') {
                    issues.push({
                        type: 'aria-required-mismatch',
                        element: input,
                        message: 'Required field için aria-required="false" kullanılmış'
                    });
                }
            }
        });
        
        return issues;
    }

    // Link erişilebilirliği kontrolü
    validateLinkAccessibility(link) {
        const issues = [];
        
        // Link text kontrolü
        const text = link.textContent.trim();
        if (!text) {
            issues.push({
                type: 'empty-link',
                element: link,
                message: 'Link metni boş'
            });
        }
        
        // "click here" gibi generic metinler
        const genericTexts = ['click here', 'tıklayın', 'buraya tıklayın', 'daha fazla'];
        if (genericTexts.some(generic => text.toLowerCase().includes(generic))) {
            issues.push({
                type: 'generic-link-text',
                element: link,
                message: 'Generic link text kullanılmış'
            });
        }
        
        // New window/external link kontrolü
        if (link.target === '_blank' || link.rel?.includes('external')) {
            const ariaLabel = link.getAttribute('aria-label');
            if (!ariaLabel || !ariaLabel.toLowerCase().includes('yeni pencere') || !ariaLabel.toLowerCase().includes('external')) {
                issues.push({
                    type: 'missing-aria-label',
                    element: link,
                    message: 'External/new window link için aria-label eksik'
                });
            }
        }
        
        return issues;
    }

    // Tüm erişilebilirlik kontrolleri
    runAccessibilityAudit() {
        const audit = {
            timestamp: new Date().toISOString(),
            issues: [],
            stats: {
                totalElements: 0,
                issuesFound: 0,
                categories: {}
            }
        };
        
        // Heading hierarchy
        const headingIssues = this.validateHeadingHierarchy();
        audit.issues.push(...headingIssues);
        
        // Forms
        const forms = document.querySelectorAll('form');
        forms.forEach(form => {
            const formIssues = this.validateFormAccessibility(form);
            audit.issues.push(...formIssues);
        });
        
        // Links
        const links = document.querySelectorAll('a[href]');
        links.forEach(link => {
            const linkIssues = this.validateLinkAccessibility(link);
            audit.issues.push(...linkIssues);
        });
        
        // İstatistikler
        audit.stats.totalElements = document.querySelectorAll('*').length;
        audit.stats.issuesFound = audit.issues.length;
        
        audit.issues.forEach(issue => {
            if (!audit.stats.categories[issue.type]) {
                audit.stats.categories[issue.type] = 0;
            }
            audit.stats.categories[issue.type]++;
        });
        
        return audit;
    }

    // Erişilebilirlik raporu oluştur
    generateAccessibilityReport() {
        const audit = this.runAccessibilityAudit();
        
        return {
            ...audit,
            settings: this.settings,
            recommendations: this.getRecommendations(audit),
            score: this.calculateAccessibilityScore(audit)
        };
    }

    // Öneriler oluştur
    getRecommendations(audit) {
        const recommendations = [];
        
        if (audit.stats.categories['missing-label']) {
            recommendations.push({
                priority: 'high',
                category: 'Forms',
                issue: 'Missing labels',
                description: 'Tüm form elemanları için label veya aria-label ekleyin'
            });
        }
        
        if (audit.stats.categories['empty-link']) {
            recommendations.push({
                priority: 'medium',
                category: 'Navigation',
                issue: 'Empty links',
                description: 'Tüm linkler için açıklayıcı metin ekleyin'
            });
        }
        
        if (audit.stats.categories['heading-skip']) {
            recommendations.push({
                priority: 'medium',
                category: 'Structure',
                issue: 'Heading hierarchy',
                description: 'Heading seviyelerini hiyerarşik olarak düzenleyin'
            });
        }
        
        return recommendations;
    }

    // Erişilebilirlik skoru hesapla
    calculateAccessibilityScore(audit) {
        const totalPossible = 100;
        let score = totalPossible;
        
        // Her issue için puan düş
        const penaltyMap = {
            'missing-label': 10,
            'empty-link': 5,
            'heading-skip': 8,
            'generic-link-text': 3,
            'missing-aria-label': 7,
            'empty-heading': 5
        };
        
        audit.issues.forEach(issue => {
            const penalty = penaltyMap[issue.type] || 2;
            score = Math.max(0, score - penalty);
        });
        
        return Math.round(score);
    }

    // Ayarları sıfırla
    resetSettings() {
        this.settings = {
            reducedMotion: false,
            highContrast: false,
            largeText: false,
            screenReaderMode: false,
            focusVisible: true,
            announcements: true,
            keyboardNavigation: true
        };
        
        this.applySettings();
        this.announce('Erişilebilirlik ayarları sıfırlandı');
    }
}

// Singleton instance
const accessibilityService = new AccessibilityService();

export default accessibilityService;
