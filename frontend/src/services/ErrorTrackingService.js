/**
 * Error Tracking Service - Sentry entegrasyonu
 * Ücretsiz tier için error tracking
 */

class ErrorTrackingService {
    constructor() {
        this.isInitialized = false;
        this.errorQueue = [];
        this.init();
    }

    init() {
        try {
            if (typeof window !== 'undefined' && window.Sentry) {
                window.Sentry.init({
                    dsn: 'YOUR_SENTRY_DSN',
                    environment: process.env.NODE_ENV || 'development',
                    release: 'flowmate@1.0.0',
                    tracesSampleRate: 0.1
                });
                this.isInitialized = true;
            }
            this.flushErrorQueue();
        } catch (error) {
            console.warn('Sentry initialization failed:', error);
        }
    }

    captureException(error, context = {}) {
        if (this.isInitialized && window.Sentry) {
            window.Sentry.captureException(error, {
                tags: {
                    component: context.component || 'unknown',
                    action: context.action || 'unknown'
                }
            });
        } else {
            this.errorQueue.push({ error, context, timestamp: Date.now() });
        }
    }

    flushErrorQueue() {
        if (this.isInitialized && this.errorQueue.length > 0) {
            this.errorQueue.forEach(item => {
                this.captureException(item.error, item.context);
            });
            this.errorQueue = [];
        }
    }

    trackEvent(eventName, properties = {}) {
        if (this.isInitialized && window.Sentry) {
            window.Sentry.addBreadcrumb({
                category: 'user',
                message: eventName,
                data: properties
            });
        }
    }
}

const errorTrackingService = new ErrorTrackingService();
export default errorTrackingService;
