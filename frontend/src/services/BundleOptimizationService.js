/**
 * Bundle Optimization Service
 * Code splitting, lazy loading, bundle analysis
 */

class BundleOptimizationService {
    constructor() {
        this.chunks = new Map();
        this.loadedChunks = new Set();
        this.loadingPromises = new Map();
        this.init();
    }

    init() {
        this.setupCodeSplitting();
        this.setupLazyLoading();
        this.setupPreloading();
        this.setupServiceWorker();
    }

    // Code splitting için chunk'lar
    setupCodeSplitting() {
        // Ana chunk'lar
        this.chunks.set('vendor', {
            name: 'vendor',
            modules: ['react', 'react-dom', 'react-router-dom'],
            priority: 'high'
        });

        this.chunks.set('core', {
            name: 'core',
            modules: ['@/App', '@/services/*'],
            priority: 'high'
        });

        this.chunks.set('ui', {
            name: 'ui',
            modules: ['@/components/*'],
            priority: 'medium'
        });

        this.chunks.set('utils', {
            name: 'utils',
            modules: ['@/utils/*'],
            priority: 'low'
        });
    }

    // Lazy loading
    setupLazyLoading() {
        // Intersection Observer ile lazy loading
        if ('IntersectionObserver' in window) {
            this.lazyImageObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        this.loadImage(entry.target);
                        this.lazyImageObserver.unobserve(entry.target);
                    }
                });
            }, {
                rootMargin: '50px 0px',
                threshold: 0.01
            });
        }
    }

    // Preloading
    setupPreloading() {
        // Critical resources preload
        this.preloadCriticalResources();
        
        // Route preloading
        this.setupRoutePreloading();
    }

    preloadCriticalResources() {
        const criticalResources = [
            '/fonts/inter-var.woff2',
            '/images/hero-bg.webp',
            '/api/health'
        ];

        criticalResources.forEach(resource => {
            const link = document.createElement('link');
            link.rel = 'preload';
            link.href = resource;
            
            if (resource.includes('.woff2')) {
                link.as = 'font';
                link.type = 'font/woff2';
                link.crossOrigin = 'anonymous';
            } else if (resource.includes('.webp')) {
                link.as = 'image';
            } else if (resource.includes('/api/')) {
                link.as = 'fetch';
            }
            
            document.head.appendChild(link);
        });
    }

    setupRoutePreloading() {
        // Mouse hover ile route preloading
        document.addEventListener('mouseover', (e) => {
            const link = e.target.closest('a[href]');
            if (link && link.href.startsWith(window.location.origin)) {
                this.preloadRoute(link.href);
            }
        }, { passive: true });
    }

    preloadRoute(href) {
        if (this.loadedChunks.has(href)) return;
        
        const link = document.createElement('link');
        link.rel = 'prefetch';
        link.href = href;
        document.head.appendChild(link);
        
        this.loadedChunks.add(href);
    }

    // Lazy image loading
    loadImage(img) {
        const src = img.dataset.src;
        if (!src) return;

        img.src = src;
        img.classList.remove('lazy');
        img.classList.add('loaded');
    }

    // Chunk dinamik yükleme
    async loadChunk(chunkName) {
        if (this.loadedChunks.has(chunkName)) {
            return;
        }

        if (this.loadingPromises.has(chunkName)) {
            return this.loadingPromises.get(chunkName);
        }

        const promise = this.importChunk(chunkName);
        this.loadingPromises.set(chunkName, promise);

        try {
            await promise;
            this.loadedChunks.add(chunkName);
            this.loadingPromises.delete(chunkName);
        } catch (error) {
            this.loadingPromises.delete(chunkName);
            throw error;
        }
    }

    async importChunk(chunkName) {
        const chunk = this.chunks.get(chunkName);
        if (!chunk) {
            throw new Error(`Chunk not found: ${chunkName}`);
        }

        // Gerçek implementasyonda webpack dynamic import kullanılır
        // Burada simülasyon
        return new Promise((resolve) => {
            setTimeout(() => {
                console.log(`Chunk ${chunkName} loaded`);
                resolve();
            }, 100);
        });
    }

    // Bundle analizi
    analyzeBundle() {
        const analysis = {
            totalChunks: this.chunks.size,
            loadedChunks: this.loadedChunks.size,
            loadingChunks: this.loadingPromises.size,
            chunks: Array.from(this.chunks.entries()).map(([name, config]) => ({
                name,
                modules: config.modules,
                priority: config.priority,
                loaded: this.loadedChunks.has(name),
                loading: this.loadingPromises.has(name)
            })),
            recommendations: this.getOptimizationRecommendations()
        };

        return analysis;
    }

    getOptimizationRecommendations() {
        const recommendations = [];

        // Yüksek öncelikli chunk'lar
        const highPriorityChunks = Array.from(this.chunks.values())
            .filter(chunk => chunk.priority === 'high')
            .filter(chunk => !this.loadedChunks.has(chunk.name));

        if (highPriorityChunks.length > 0) {
            recommendations.push({
                type: 'preload',
                priority: 'high',
                message: `${highPriorityChunks.length} yüksek öncelikli chunk önceden yüklenmeli`,
                chunks: highPriorityChunks.map(c => c.name)
            });
        }

        // Lazy loading optimization
        const lazyImages = document.querySelectorAll('img.lazy');
        if (lazyImages.length > 0) {
            recommendations.push({
                type: 'lazy-loading',
                priority: 'medium',
                message: `${lazyImages.length} resim lazy loading ile optimize edilebilir`,
                count: lazyImages.length
            });
        }

        // Bundle size
        const estimatedSize = this.estimateBundleSize();
        if (estimatedSize > 1024 * 1024) { // 1MB
            recommendations.push({
                type: 'bundle-size',
                priority: 'high',
                message: `Bundle boyutu büyük (${(estimatedSize / 1024 / 1024).toFixed(2)}MB), code splitting önerilir`,
                size: estimatedSize
            });
        }

        return recommendations;
    }

    estimateBundleSize() {
        // Simülasyon - gerçek implementasyonda webpack bundle analyzer kullanılır
        let size = 0;
        
        this.chunks.forEach(chunk => {
            // Module sayısına göre tahmin
            size += chunk.modules.length * 50 * 1024; // 50KB per module
        });

        return size;
    }

    // Service Worker entegrasyonu
    setupServiceWorker() {
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('/sw.js')
                .then(registration => {
                    console.log('Service Worker registered:', registration);
                    this.setupServiceWorkerUpdates(registration);
                })
                .catch(error => {
                    console.log('Service Worker registration failed:', error);
                });
        }
    }

    setupServiceWorkerUpdates(registration) {
        registration.addEventListener('updatefound', () => {
            const newWorker = registration.installing;
            
            newWorker.addEventListener('statechange', () => {
                if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                    // Yeni SW hazır, kullanıcıya bildirim göster
                    this.showUpdateNotification();
                }
            });
        });
    }

    showUpdateNotification() {
        // Update notification göster
        const notification = document.createElement('div');
        notification.className = 'update-notification';
        notification.innerHTML = `
            <div class="update-content">
                <p>Yeni versiyon mevcut! Yenilemek için tıklayın.</p>
                <button onclick="location.reload()">Yenile</button>
                <button onclick="this.parentElement.parentElement.remove()">İptal</button>
            </div>
        `;
        
        document.body.appendChild(notification);
    }

    // Performance monitoring
    measurePerformance() {
        const metrics = {
            navigation: performance.getEntriesByType('navigation')[0],
            resources: performance.getEntriesByType('resource'),
            paint: performance.getEntriesByType('paint'),
            memory: performance.memory
        };

        return {
            loadTime: metrics.navigation?.loadEventEnd - metrics.navigation?.navigationStart,
            domContentLoaded: metrics.navigation?.domContentLoadedEventEnd - metrics.navigation?.navigationStart,
            firstPaint: metrics.paint?.find(p => p.name === 'first-paint')?.startTime,
            firstContentfulPaint: metrics.paint?.find(p => p.name === 'first-contentful-paint')?.startTime,
            resourceCount: metrics.resources.length,
            totalResourceSize: metrics.resources.reduce((sum, r) => sum + (r.transferSize || 0), 0),
            memoryUsage: metrics.memory ? {
                used: metrics.memory.usedJSHeapSize,
                total: metrics.memory.totalJSHeapSize,
                limit: metrics.memory.jsHeapSizeLimit
            } : null
        };
    }

    // Cache stratejisi
    setupCacheStrategy() {
        const cacheName = 'flowmate-v1';
        const cacheStrategy = {
            // Static assets - cache first
            static: {
                strategy: 'cacheFirst',
                maxAge: 7 * 24 * 60 * 60 * 1000, // 7 gün
                patterns: ['*.js', '*.css', '*.woff2', '*.png', '*.jpg', '*.webp']
            },
            // API calls - network first
            api: {
                strategy: 'networkFirst',
                maxAge: 5 * 60 * 1000, // 5 dakika
                patterns: ['/api/']
            },
            // Pages - stale while revalidate
            pages: {
                strategy: 'staleWhileRevalidate',
                maxAge: 24 * 60 * 60 * 1000, // 1 gün
                patterns: ['/', '/app', '/dashboard']
            }
        };

        return cacheStrategy;
    }

    // Critical CSS extraction
    extractCriticalCSS() {
        // Critical CSS'i extract et
        const criticalCSS = `
            /* Critical CSS */
            body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
            .loading { display: flex; align-items: center; justify-content: center; height: 100vh; }
            .btn { padding: 8px 16px; border: none; border-radius: 4px; cursor: pointer; }
        `;

        return criticalCSS;
    }

    // Resource hints
    setupResourceHints() {
        // DNS prefetch
        const dnsPrefetch = [
            'fonts.googleapis.com',
            'api.openai.com',
            'generativelanguage.googleapis.com'
        ];

        dnsPrefetch.forEach(domain => {
            const link = document.createElement('link');
            link.rel = 'dns-prefetch';
            link.href = `//${domain}`;
            document.head.appendChild(link);
        });
    }

    // Cleanup
    cleanup() {
        if (this.lazyImageObserver) {
            this.lazyImageObserver.disconnect();
        }
    }
}

const bundleOptimizationService = new BundleOptimizationService();
export default bundleOptimizationService;
