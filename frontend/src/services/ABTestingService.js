/**
 * A/B Testing Service - Basit A/B test altyapısı
 * Özellik testleri için kullanıcı segmentasyonu
 */

class ABTestingService {
    constructor() {
        this.tests = new Map();
        this.userAssignments = new Map();
        this.loadTestsFromStorage();
    }

    // Testleri localStorage'dan yükle
    loadTestsFromStorage() {
        try {
            const stored = localStorage.getItem('flowmate-ab-tests');
            if (stored) {
                const data = JSON.parse(stored);
                this.tests = new Map(data.tests || []);
                this.userAssignments = new Map(data.userAssignments || []);
            }
        } catch (error) {
            console.warn('A/B test data loading error:', error);
        }
    }

    // Testleri localStorage'a kaydet
    saveTestsToStorage() {
        try {
            const data = {
                tests: Array.from(this.tests.entries()),
                userAssignments: Array.from(this.userAssignments.entries())
            };
            localStorage.setItem('flowmate-ab-tests', JSON.stringify(data));
        } catch (error) {
            console.warn('A/B test data saving error:', error);
        }
    }

    // Yeni test oluştur
    createTest(testId, config) {
        const test = {
            id: testId,
            name: config.name,
            description: config.description,
            variants: config.variants || [
                { id: 'control', weight: 50, name: 'Control' },
                { id: 'variant', weight: 50, name: 'Variant' }
            ],
            startDate: config.startDate || new Date(),
            endDate: config.endDate,
            targetUsers: config.targetUsers || 'all', // 'all', 'new', 'returning'
            isActive: config.isActive !== false,
            metrics: config.metrics || [],
            createdAt: new Date()
        };

        this.tests.set(testId, test);
        this.saveTestsToStorage();
        return test;
    }

    // Kullanıcıyı test grubuna ata
    assignUserToTest(userId, testId) {
        const test = this.tests.get(testId);
        if (!test || !test.isActive) {
            return null;
        }

        // Önce atanmış mı kontrol et
        const assignmentKey = `${userId}-${testId}`;
        if (this.userAssignments.has(assignmentKey)) {
            return this.userAssignments.get(assignmentKey);
        }

        // Random variant seç (weight bazlı)
        const variant = this.selectVariant(test.variants);
        
        const assignment = {
            userId,
            testId,
            variantId: variant.id,
            variantName: variant.name,
            assignedAt: new Date(),
            hasSeen: false,
            interactions: []
        };

        this.userAssignments.set(assignmentKey, assignment);
        this.saveTestsToStorage();
        
        return assignment;
    }

    // Weight bazlı variant seçimi
    selectVariant(variants) {
        const totalWeight = variants.reduce((sum, v) => sum + v.weight, 0);
        let random = Math.random() * totalWeight;
        
        for (const variant of variants) {
            random -= variant.weight;
            if (random <= 0) {
                return variant;
            }
        }
        
        return variants[0]; // fallback
    }

    // Kullanıcının variant'ını al
    getUserVariant(userId, testId) {
        const assignmentKey = `${userId}-${testId}`;
        return this.userAssignments.get(assignmentKey);
    }

    // Test etkileşimini kaydet
    trackInteraction(userId, testId, interactionType, data = {}) {
        const assignment = this.getUserVariant(userId, testId);
        if (!assignment) return;

        assignment.hasSeen = true;
        assignment.interactions.push({
            type: interactionType,
            timestamp: new Date(),
            data
        });

        this.saveTestsToStorage();
    }

    // Test sonuçlarını analiz et
    getTestResults(testId) {
        const test = this.tests.get(testId);
        if (!test) return null;

        const results = {
            testId,
            testName: test.name,
            totalUsers: 0,
            variants: {}
        };

        // Tüm kullanıcı atamalarını analiz et
        for (const [key, assignment] of this.userAssignments.entries()) {
            if (assignment.testId === testId) {
                results.totalUsers++;
                
                if (!results.variants[assignment.variantId]) {
                    results.variants[assignment.variantId] = {
                        name: assignment.variantName,
                        users: 0,
                        interactions: 0,
                        conversionRate: 0,
                        interactionsByType: {}
                    };
                }
                
                const variant = results.variants[assignment.variantId];
                variant.users++;
                
                // Etkileşimleri say
                assignment.interactions.forEach(interaction => {
                    variant.interactions++;
                    
                    if (!variant.interactionsByType[interaction.type]) {
                        variant.interactionsByType[interaction.type] = 0;
                    }
                    variant.interactionsByType[interaction.type]++;
                });
                
                // Conversion rate (örnek: 'conversion' etkileşimi)
                const conversions = assignment.interactions.filter(i => i.type === 'conversion').length;
                variant.conversionRate = variant.users > 0 ? (conversions / variant.users) * 100 : 0;
            }
        }

        return results;
    }

    // Aktif testleri al
    getActiveTests() {
        const activeTests = [];
        const now = new Date();

        for (const [testId, test] of this.tests.entries()) {
            if (test.isActive && (!test.endDate || test.endDate > now)) {
                activeTests.push({
                    ...test,
                    results: this.getTestResults(testId)
                });
            }
        }

        return activeTests;
    }

    // Testi bitir
    endTest(testId) {
        const test = this.tests.get(testId);
        if (test) {
            test.isActive = false;
            test.endedAt = new Date();
            this.saveTestsToStorage();
        }
    }

    // Testi sil
    deleteTest(testId) {
        this.tests.delete(testId);
        
        // İlişkili kullanıcı atamalarını temizle
        for (const [key, assignment] of this.userAssignments.entries()) {
            if (assignment.testId === testId) {
                this.userAssignments.delete(key);
            }
        }
        
        this.saveTestsToStorage();
    }

    // Kullanıcının tüm test atamalarını al
    getUserAssignments(userId) {
        const assignments = [];
        
        for (const [key, assignment] of this.userAssignments.entries()) {
            if (assignment.userId === userId) {
                const test = this.tests.get(assignment.testId);
                if (test && test.isActive) {
                    assignments.push({
                        ...assignment,
                        testName: test.name,
                        testDescription: test.description
                    });
                }
            }
        }
        
        return assignments;
    }

    // İstatistikleri al
    getStats() {
        const stats = {
            totalTests: this.tests.size,
            activeTests: 0,
            totalAssignments: this.userAssignments.size,
            totalInteractions: 0
        };

        const now = new Date();
        for (const test of this.tests.values()) {
            if (test.isActive && (!test.endDate || test.endDate > now)) {
                stats.activeTests++;
            }
        }

        for (const assignment of this.userAssignments.values()) {
            stats.totalInteractions += assignment.interactions.length;
        }

        return stats;
    }
}

// Singleton instance
const abTestingService = new ABTestingService();

export default abTestingService;
