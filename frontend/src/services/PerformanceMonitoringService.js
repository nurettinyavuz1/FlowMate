/**
 * Performance Monitoring Service - Web Vitals ve performans metrikleri
 * Ücretsiz performans takibi
 */

class PerformanceMonitoringService {
    constructor() {
        this.metrics = {
            navigation: {},
            resources: [],
            vitals: {},
            userInteractions: [],
            apiCalls: []
        };
        this.observers = new Map();
        this.init();
    }

    init() {
        try {
            // Web Vitals monitoring
            this.observeWebVitals();
            
            // Navigation timing
            this.observeNavigationTiming();
            
            // Resource timing
            this.observeResourceTiming();
            
            // User interactions
            this.observeUserInteractions();
            
            // API calls
            this.observeApiCalls();
        } catch (error) {
            console.warn('Performance monitoring initialization failed:', error);
        }
    }

    observeWebVitals() {
        // Largest Contentful Paint (LCP)
        this.observeLCP();
        
        // First Input Delay (FID)
        this.observeFID();
        
        // Cumulative Layout Shift (CLS)
        this.observeCLS();
        
        // First Contentful Paint (FCP)
        this.observeFCP();
    }

    observeLCP() {
        if ('PerformanceObserver' in window) {
            const observer = new PerformanceObserver((list) => {
                const entries = list.getEntries();
                const lcpEntry = entries[entries.length - 1];
                
                this.metrics.vitals.lcp = {
                    value: lcpEntry.startTime,
                    element: lcpEntry.element?.tagName || 'unknown',
                    url: lcpEntry.url || window.location.href,
                    timestamp: Date.now()
                };
                
                this.saveMetrics();
            });
            
            observer.observe({ entryTypes: ['largest-contentful-paint'] });
            this.observers.set('lcp', observer);
        }
    }

    observeFID() {
        if ('PerformanceObserver' in window) {
            const observer = new PerformanceObserver((list) => {
                const entries = list.getEntries();
                entries.forEach(entry => {
                    this.metrics.vitals.fid = {
                        value: entry.processingStart - entry.startTime,
                        inputType: entry.name || 'unknown',
                        timestamp: Date.now()
                    };
                    this.saveMetrics();
                });
            });
            
            observer.observe({ entryTypes: ['first-input'] });
            this.observers.set('fid', observer);
        }
    }

    observeCLS() {
        if ('PerformanceObserver' in window) {
            let clsValue = 0;
            
            const observer = new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                    if (!entry.hadRecentInput) {
                        clsValue += entry.value;
                    }
                }
                
                this.metrics.vitals.cls = {
                    value: clsValue,
                    timestamp: Date.now()
                };
                
                this.saveMetrics();
            });
            
            observer.observe({ entryTypes: ['layout-shift'] });
            this.observers.set('cls', observer);
        }
    }

    observeFCP() {
        if ('PerformanceObserver' in window) {
            const observer = new PerformanceObserver((list) => {
                const entries = list.getEntries();
                const fcpEntry = entries.find(entry => entry.name === 'first-contentful-paint');
                
                if (fcpEntry) {
                    this.metrics.vitals.fcp = {
                        value: fcpEntry.startTime,
                        timestamp: Date.now()
                    };
                    this.saveMetrics();
                }
            });
            
            observer.observe({ entryTypes: ['paint'] });
            this.observers.set('fcp', observer);
        }
    }

    observeNavigationTiming() {
        if ('performance' in window && 'getEntriesByType' in performance) {
            const navigationEntries = performance.getEntriesByType('navigation');
            if (navigationEntries.length > 0) {
                const nav = navigationEntries[0];
                
                this.metrics.navigation = {
                    dns: nav.domainLookupEnd - nav.domainLookupStart,
                    tcp: nav.connectEnd - nav.connectStart,
                    ssl: nav.secureConnectionStart > 0 ? nav.connectEnd - nav.secureConnectionStart : 0,
                    ttfb: nav.responseStart - nav.requestStart,
                    download: nav.responseEnd - nav.responseStart,
                    domLoad: nav.domContentLoadedEventEnd - nav.domContentLoadedEventStart,
                    load: nav.loadEventEnd - nav.loadEventStart,
                    total: nav.loadEventEnd - nav.navigationStart,
                    timestamp: Date.now()
                };
                
                this.saveMetrics();
            }
        }
    }

    observeResourceTiming() {
        if ('PerformanceObserver' in window) {
            const observer = new PerformanceObserver((list) => {
                const entries = list.getEntries();
                entries.forEach(entry => {
                    const resource = {
                        name: entry.name,
                        type: this.getResourceType(entry.name),
                        duration: entry.duration,
                        size: entry.transferSize || 0,
                        timestamp: Date.now()
                    };
                    
                    // Sadece son 100 kaydı tut
                    if (this.metrics.resources.length >= 100) {
                        this.metrics.resources.shift();
                    }
                    
                    this.metrics.resources.push(resource);
                });
                
                this.saveMetrics();
            });
            
            observer.observe({ entryTypes: ['resource'] });
            this.observers.set('resources', observer);
        }
    }

    getResourceType(url) {
        if (url.includes('.js')) return 'script';
        if (url.includes('.css')) return 'stylesheet';
        if (url.match(/\.(jpg|jpeg|png|gif|webp|svg)$/i)) return 'image';
        if (url.match(/\.(woff|woff2|ttf|eot)$/i)) return 'font';
        if (url.includes('/api/')) return 'api';
        return 'other';
    }

    observeUserInteractions() {
        // Click events
        document.addEventListener('click', (event) => {
            this.metrics.userInteractions.push({
                type: 'click',
                target: event.target.tagName,
                timestamp: Date.now()
            });
            
            if (this.metrics.userInteractions.length >= 50) {
                this.metrics.userInteractions.shift();
            }
            
            this.saveMetrics();
        });

        // Form submissions
        document.addEventListener('submit', (event) => {
            this.metrics.userInteractions.push({
                type: 'submit',
                target: event.target.tagName,
                timestamp: Date.now()
            });
            
            this.saveMetrics();
        });
    }

    observeApiCalls() {
        // Fetch API calls
        const originalFetch = window.fetch;
        window.fetch = async (...args) => {
            const startTime = performance.now();
            const url = args[0];
            
            try {
                const response = await originalFetch(...args);
                const endTime = performance.now();
                
                this.metrics.apiCalls.push({
                    url: typeof url === 'string' ? url : url.url,
                    method: args[1]?.method || 'GET',
                    status: response.status,
                    duration: endTime - startTime,
                    timestamp: Date.now()
                });
                
                if (this.metrics.apiCalls.length >= 50) {
                    this.metrics.apiCalls.shift();
                }
                
                this.saveMetrics();
                return response;
            } catch (error) {
                const endTime = performance.now();
                
                this.metrics.apiCalls.push({
                    url: typeof url === 'string' ? url : url.url,
                    method: args[1]?.method || 'GET',
                    error: error.message,
                    duration: endTime - startTime,
                    timestamp: Date.now()
                });
                
                this.saveMetrics();
                throw error;
            }
        };
    }

    // Custom metrik ekle
    addMetric(name, value, unit = 'ms') {
        this.metrics[name] = {
            value,
            unit,
            timestamp: Date.now()
        };
        
        this.saveMetrics();
    }

    // Metrikleri localStorage'a kaydet
    saveMetrics() {
        try {
            const data = {
                metrics: this.metrics,
                timestamp: Date.now(),
                url: window.location.href,
                userAgent: navigator.userAgent
            };
            
            localStorage.setItem('flowmate-performance-metrics', JSON.stringify(data));
        } catch (error) {
            console.warn('Failed to save performance metrics:', error);
        }
    }

    // Metrikleri getir
    getMetrics() {
        try {
            const saved = localStorage.getItem('flowmate-performance-metrics');
            if (saved) {
                return JSON.parse(saved);
            }
        } catch (error) {
            console.warn('Failed to load performance metrics:', error);
        }
        
        return this.metrics;
    }

    // Performans raporu oluştur
    generateReport() {
        const metrics = this.getMetrics();
        
        const report = {
            timestamp: new Date().toISOString(),
            url: window.location.href,
            vitals: metrics.vitals || {},
            navigation: metrics.navigation || {},
            resources: {
                total: metrics.resources.length,
                slowResources: metrics.resources.filter(r => r.duration > 1000),
                largeResources: metrics.resources.filter(r => r.size > 1000000)
            },
            userInteractions: {
                total: metrics.userInteractions.length,
                types: this.countByType(metrics.userInteractions, 'type')
            },
            apiCalls: {
                total: metrics.apiCalls.length,
                averageDuration: this.calculateAverage(metrics.apiCalls, 'duration'),
                errorRate: this.calculateErrorRate(metrics.apiCalls),
                slowCalls: metrics.apiCalls.filter(call => call.duration > 2000)
            },
            score: this.calculatePerformanceScore(metrics)
        };
        
        return report;
    }

    countByType(array, field) {
        return array.reduce((acc, item) => {
            acc[item[field]] = (acc[item[field]] || 0) + 1;
            return acc;
        }, {});
    }

    calculateAverage(array, field) {
        if (array.length === 0) return 0;
        const sum = array.reduce((acc, item) => acc + (item[field] || 0), 0);
        return sum / array.length;
    }

    calculateErrorRate(array) {
        if (array.length === 0) return 0;
        const errors = array.filter(item => item.error).length;
        return (errors / array.length) * 100;
    }

    calculatePerformanceScore(metrics) {
        let score = 100;
        
        // LCP scoring (0-2.5s = 100, 4s+ = 0)
        if (metrics.vitals.lcp) {
            const lcp = metrics.vitals.lcp.value;
            if (lcp > 4000) score -= 25;
            else if (lcp > 2500) score -= 15;
        }
        
        // FID scoring (0-100ms = 100, 300ms+ = 0)
        if (metrics.vitals.fid) {
            const fid = metrics.vitals.fid.value;
            if (fid > 300) score -= 25;
            else if (fid > 100) score -= 15;
        }
        
        // CLS scoring (0-0.1 = 100, 0.25+ = 0)
        if (metrics.vitals.cls) {
            const cls = metrics.vitals.cls.value;
            if (cls > 0.25) score -= 25;
            else if (cls > 0.1) score -= 15;
        }
        
        return Math.max(0, Math.round(score));
    }

    // Cleanup
    destroy() {
        this.observers.forEach(observer => {
            observer.disconnect();
        });
        this.observers.clear();
    }
}

// Singleton instance
const performanceMonitoringService = new PerformanceMonitoringService();

export default performanceMonitoringService;
