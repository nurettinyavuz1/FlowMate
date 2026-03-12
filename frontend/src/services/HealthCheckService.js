/**
 * Health Check Service - Sistem sağlık kontrolü
 * Tüm bileşenlerin durumunu izleme
 */

class HealthCheckService {
    constructor() {
        this.checks = new Map();
        this.isRunning = false;
        this.results = {};
        this.listeners = [];
    }

    // Health check listener ekle
    addListener(callback) {
        this.listeners.push(callback);
    }

    // Event tetikle
    emit(event, data) {
        this.listeners.forEach(callback => callback(event, data));
    }

    // Yeni health check ekle
    addCheck(id, config) {
        this.checks.set(id, {
            ...config,
            id,
            lastResult: null,
            lastChecked: null,
            consecutiveFailures: 0
        });
    }

    // Health check çalıştır
    async runCheck(id) {
        const check = this.checks.get(id);
        if (!check) {
            throw new Error(`Health check not found: ${id}`);
        }

        const startTime = performance.now();
        let result = {
            id,
            status: 'unknown',
            message: 'Checking...',
            timestamp: new Date().toISOString(),
            duration: 0,
            details: {}
        };

        try {
            if (typeof check.check === 'function') {
                // Custom check function
                const customResult = await check.check();
                result = {
                    ...result,
                    ...customResult,
                    status: customResult.status || 'unknown',
                    message: customResult.message || 'Check completed',
                    details: customResult.details || {}
                };
            } else if (check.type === 'api') {
                // API endpoint check
                result = await this.checkApiEndpoint(check);
            } else if (check.type === 'localStorage') {
                // LocalStorage check
                result = this.checkLocalStorage(check);
            } else if (check.type === 'performance') {
                // Performance check
                result = await this.checkPerformance(check);
            } else if (check.type === 'memory') {
                // Memory check
                result = this.checkMemory(check);
            }
        } catch (error) {
            result = {
                ...result,
                status: 'error',
                message: error.message,
                details: { error: error.toString() }
            };
        }

        result.duration = performance.now() - startTime;
        result.timestamp = new Date().toISOString();

        // Sonucu güncelle
        check.lastResult = result;
        check.lastChecked = result.timestamp;
        
        if (result.status === 'error' || result.status === 'warning') {
            check.consecutiveFailures++;
        } else {
            check.consecutiveFailures = 0;
        }

        this.results[id] = result;
        this.emit('checkCompleted', result);

        return result;
    }

    // Tüm checkleri çalıştır
    async runAllChecks() {
        if (this.isRunning) return;
        
        this.isRunning = true;
        this.emit('checkStarted', { timestamp: new Date().toISOString() });

        const promises = [];
        for (const [id] of this.checks) {
            promises.push(this.runCheck(id).catch(error => {
                console.error(`Health check ${id} failed:`, error);
                return {
                    id,
                    status: 'error',
                    message: error.message,
                    timestamp: new Date().toISOString(),
                    duration: 0,
                    details: { error: error.toString() }
                };
            }));
        }

        const results = await Promise.all(promises);
        
        this.isRunning = false;
        this.emit('allChecksCompleted', { 
            results,
            timestamp: new Date().toISOString(),
            overallStatus: this.calculateOverallStatus(results)
        });

        return results;
    }

    // API endpoint kontrolü
    async checkApiEndpoint(config) {
        const { url, method = 'GET', timeout = 5000, expectedStatus = 200 } = config;
        
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeout);

        try {
            const response = await fetch(url, {
                method,
                signal: controller.signal,
                headers: config.headers || {}
            });

            clearTimeout(timeoutId);

            const responseTime = performance.now();
            
            return {
                status: response.status === expectedStatus ? 'healthy' : 'unhealthy',
                message: `HTTP ${response.status} ${response.statusText}`,
                details: {
                    url,
                    method,
                    status: response.status,
                    statusText: response.statusText,
                    responseTime: responseTime,
                    headers: Object.fromEntries(response.headers.entries())
                }
            };
        } catch (error) {
            clearTimeout(timeoutId);
            
            if (error.name === 'AbortError') {
                return {
                    status: 'timeout',
                    message: `Request timeout after ${timeout}ms`,
                    details: { url, method, timeout }
                };
            }
            
            return {
                status: 'error',
                message: error.message,
                details: { url, method, error: error.toString() }
            };
        }
    }

    // LocalStorage kontrolü
    checkLocalStorage(config) {
        const { key, expectedType, maxSize = 1024 * 1024 } = config;
        
        try {
            const value = localStorage.getItem(key);
            
            if (value === null && config.required) {
                return {
                    status: 'error',
                    message: `Required key '${key}' not found`,
                    details: { key, required: config.required }
                };
            }

            if (value !== null && expectedType) {
                const actualType = typeof value;
                if (actualType !== expectedType) {
                    return {
                        status: 'warning',
                        message: `Expected type ${expectedType}, got ${actualType}`,
                        details: { key, expectedType, actualType }
                    };
                }
            }

            if (value !== null) {
                const size = new Blob([value]).size;
                if (size > maxSize) {
                    return {
                        status: 'warning',
                        message: `Storage size (${size}B) exceeds limit (${maxSize}B)`,
                        details: { key, size, maxSize }
                    };
                }
            }

            return {
                status: 'healthy',
                message: `Key '${key}' is ${value ? 'present' : 'absent'}`,
                details: { key, size: value ? new Blob([value]).size : 0, type: typeof value }
            };
        } catch (error) {
            return {
                status: 'error',
                message: `LocalStorage error: ${error.message}`,
                details: { error: error.toString() }
            };
        }
    }

    // Performance kontrolü
    async checkPerformance(config) {
        const { metric, threshold } = config;
        
        try {
            if (metric === 'navigation') {
                const navEntries = performance.getEntriesByType('navigation');
                if (navEntries.length === 0) {
                    return {
                        status: 'warning',
                        message: 'No navigation entries found',
                        details: { metric }
                    };
                }

                const nav = navEntries[0];
                const loadTime = nav.loadEventEnd - nav.navigationStart;

                if (threshold && loadTime > threshold) {
                    return {
                        status: 'warning',
                        message: `Load time (${loadTime}ms) exceeds threshold (${threshold}ms)`,
                        details: { metric, loadTime, threshold }
                    };
                }

                return {
                    status: 'healthy',
                    message: `Load time: ${loadTime}ms`,
                    details: { metric, loadTime, threshold }
                };
            }

            if (metric === 'vitals') {
                const vitals = this.getWebVitals();
                
                for (const [name, value] of Object.entries(vitals)) {
                    const threshold = config.thresholds?.[name];
                    if (threshold && value > threshold) {
                        return {
                            status: 'warning',
                            message: `${name} (${value}) exceeds threshold (${threshold})`,
                            details: { metric, vitals, threshold }
                        };
                    }
                }

                return {
                    status: 'healthy',
                    message: 'All Web Vitals within thresholds',
                    details: { metric, vitals }
                };
            }

            return {
                status: 'unknown',
                message: `Unknown performance metric: ${metric}`,
                details: { metric }
            };
        } catch (error) {
            return {
                status: 'error',
                message: `Performance check error: ${error.message}`,
                details: { error: error.toString() }
            };
        }
    }

    // Memory kontrolü
    checkMemory(config) {
        try {
            if (performance.memory) {
                const memory = performance.memory;
                const { usedJSHeapSize, totalJSHeapSize, jsHeapSizeLimit } = memory;
                
                const usagePercent = (usedJSHeapSize / totalJSHeapSize) * 100;
                
                if (config.threshold && usagePercent > config.threshold) {
                    return {
                        status: 'warning',
                        message: `Memory usage (${usagePercent.toFixed(1)}%) exceeds threshold (${config.threshold}%)`,
                        details: { 
                            usedJSHeapSize,
                            totalJSHeapSize,
                            jsHeapSizeLimit,
                            usagePercent
                        }
                    };
                }

                return {
                    status: 'healthy',
                    message: `Memory usage: ${usagePercent.toFixed(1)}%`,
                    details: { 
                        usedJSHeapSize,
                        totalJSHeapSize,
                        jsHeapSizeLimit,
                        usagePercent
                    }
                };
            }

            return {
                status: 'unknown',
                message: 'Performance.memory not available',
                details: {}
            };
        } catch (error) {
            return {
                status: 'error',
                message: `Memory check error: ${error.message}`,
                details: { error: error.toString() }
            };
        }
    }

    // Web Vitals al
    getWebVitals() {
        const vitals = {};
        
        // Navigation timing
        const navEntries = performance.getEntriesByType('navigation');
        if (navEntries.length > 0) {
            const nav = navEntries[0];
            vitals.loadTime = nav.loadEventEnd - nav.navigationStart;
            vitals.domContentLoaded = nav.domContentLoadedEventEnd - nav.navigationStart;
        }

        // Resource timing
        const resourceEntries = performance.getEntriesByType('resource');
        vitals.resourceCount = resourceEntries.length;
        
        if (resourceEntries.length > 0) {
            const totalSize = resourceEntries.reduce((sum, entry) => sum + (entry.transferSize || 0), 0);
            vitals.totalResourceSize = totalSize;
            vitals.averageResourceTime = resourceEntries.reduce((sum, entry) => sum + entry.duration, 0) / resourceEntries.length;
        }

        return vitals;
    }

    // Genel durum hesapla
    calculateOverallStatus(results) {
        const statusCounts = results.reduce((acc, result) => {
            acc[result.status] = (acc[result.status] || 0) + 1;
            return acc;
        }, {});

        if (statusCounts.error > 0) {
            return 'critical';
        } else if (statusCounts.warning > 0) {
            return 'warning';
        } else if (statusCounts.healthy > 0) {
            return 'healthy';
        } else {
            return 'unknown';
        }
    }

    // Otomatik health check başlat
    startAutoCheck(intervalMs = 60000) {
        if (this.autoCheckInterval) {
            clearInterval(this.autoCheckInterval);
        }

        this.autoCheckInterval = setInterval(() => {
            this.runAllChecks();
        }, intervalMs);
    }

    // Otomatik health check durdur
    stopAutoCheck() {
        if (this.autoCheckInterval) {
            clearInterval(this.autoCheckInterval);
            this.autoCheckInterval = null;
        }
    }

    // Sonuçları al
    getResults() {
        return this.results;
    }

    // Sonuç raporu oluştur
    generateReport() {
        const results = this.getResults();
        const overallStatus = this.calculateOverallStatus(Object.values(results));
        
        return {
            timestamp: new Date().toISOString(),
            overallStatus,
            totalChecks: this.checks.size,
            results: Object.values(results),
            summary: {
                healthy: Object.values(results).filter(r => r.status === 'healthy').length,
                warning: Object.values(results).filter(r => r.status === 'warning').length,
                error: Object.values(results).filter(r => r.status === 'error').length,
                unknown: Object.values(results).filter(r => r.status === 'unknown').length
            }
        };
    }
}

// Singleton instance
const healthCheckService = new HealthCheckService();

export default healthCheckService;
