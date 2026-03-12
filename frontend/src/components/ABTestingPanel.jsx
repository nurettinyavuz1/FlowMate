/**
 * ABTestingPanel - A/B test yönetim paneli
 * Test oluşturma, sonuçları görme, yönetme
 */

import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell } from 'recharts';
import abTestingService from '../services/ABTestingService';
import './ABTestingPanel.css';

export default function ABTestingPanel() {
    const [activeTests, setActiveTests] = useState([]);
    const [testResults, setTestResults] = useState({});
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [newTest, setNewTest] = useState({
        name: '',
        description: '',
        variants: [
            { id: 'control', weight: 50, name: 'Control' },
            { id: 'variant', weight: 50, name: 'Variant' }
        ]
    });

    useEffect(() => {
        loadData();
    }, []);

    const loadData = () => {
        const tests = abTestingService.getActiveTests();
        setActiveTests(tests);
        
        const results = {};
        tests.forEach(test => {
            results[test.id] = abTestingService.getTestResults(test.id);
        });
        setTestResults(results);
    };

    const handleCreateTest = () => {
        if (!newTest.name.trim()) return;

        const testId = `test_${Date.now()}`;
        abTestingService.createTest(testId, {
            name: newTest.name,
            description: newTest.description,
            variants: newTest.variants,
            isActive: true
        });

        setNewTest({
            name: '',
            description: '',
            variants: [
                { id: 'control', weight: 50, name: 'Control' },
                { id: 'variant', weight: 50, name: 'Variant' }
            ]
        });
        setShowCreateForm(false);
        loadData();
    };

    const handleEndTest = (testId) => {
        abTestingService.endTest(testId);
        loadData();
    };

    const handleDeleteTest = (testId) => {
        if (confirm('Bu testi silmek istediğinizden emin misiniz?')) {
            abTestingService.deleteTest(testId);
            loadData();
        }
    };

    const addVariant = () => {
        const newVariant = {
            id: `variant_${Date.now()}`,
            weight: 25,
            name: `Variant ${newTest.variants.length + 1}`
        };
        setNewTest(prev => ({
            ...prev,
            variants: [...prev.variants, newVariant]
        }));
    };

    const updateVariant = (index, field, value) => {
        const updatedVariants = [...newTest.variants];
        updatedVariants[index] = {
            ...updatedVariants[index],
            [field]: value
        };
        setNewTest(prev => ({
            ...prev,
            variants: updatedVariants
        }));
    };

    const removeVariant = (index) => {
        if (newTest.variants.length > 2) {
            const updatedVariants = newTest.variants.filter((_, i) => i !== index);
            setNewTest(prev => ({
                ...prev,
                variants: updatedVariants
            }));
        }
    };

    const getChartData = (results) => {
        if (!results || !results.variants) return [];

        return Object.entries(results.variants).map(([variantId, data]) => ({
            name: data.name,
            users: data.users,
            interactions: data.interactions,
            conversionRate: data.conversionRate
        }));
    };

    const COLORS = ['#667eea', '#764ba2', '#f59e0b', '#10b981', '#ef4444'];

    return (
        <div className="ab-testing-panel">
            <div className="panel-header">
                <h2>🧪 A/B Testing Panel</h2>
                <div className="header-actions">
                    <button 
                        className="btn-primary"
                        onClick={() => setShowCreateForm(true)}
                    >
                        + Yeni Test
                    </button>
                    <button 
                        className="btn-secondary"
                        onClick={loadData}
                    >
                        🔄 Yenile
                    </button>
                </div>
            </div>

            {/* Test İstatistikleri */}
            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-value">{activeTests.length}</div>
                    <div className="stat-label">Aktif Test</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value">{abTestingService.getStats().totalAssignments}</div>
                    <div className="stat-label">Toplam Katılım</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value">{abTestingService.getStats().totalInteractions}</div>
                    <div className="stat-label">Toplam Etkileşim</div>
                </div>
            </div>

            {/* Test Oluşturma Formu */}
            {showCreateForm && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <h3>Yeni A/B Test Oluştur</h3>
                        <div className="form-group">
                            <label>Test Adı</label>
                            <input
                                type="text"
                                value={newTest.name}
                                onChange={(e) => setNewTest(prev => ({ ...prev, name: e.target.value }))}
                                placeholder="Örn: Buton Rengi Testi"
                            />
                        </div>
                        <div className="form-group">
                            <label>Açıklama</label>
                            <textarea
                                value={newTest.description}
                                onChange={(e) => setNewTest(prev => ({ ...prev, description: e.target.value }))}
                                placeholder="Testin amacını açıklayın..."
                                rows={3}
                            />
                        </div>

                        <div className="variants-section">
                            <h4>Varyantlar</h4>
                            {newTest.variants.map((variant, index) => (
                                <div key={variant.id} className="variant-row">
                                    <input
                                        type="text"
                                        value={variant.name}
                                        onChange={(e) => updateVariant(index, 'name', e.target.value)}
                                        placeholder="Variant adı"
                                    />
                                    <input
                                        type="number"
                                        value={variant.weight}
                                        onChange={(e) => updateVariant(index, 'weight', parseInt(e.target.value))}
                                        min="1"
                                        max="100"
                                        placeholder="Ağırlık"
                                    />
                                    <span>%</span>
                                    {newTest.variants.length > 2 && (
                                        <button 
                                            className="btn-danger btn-sm"
                                            onClick={() => removeVariant(index)}
                                        >
                                            Sil
                                        </button>
                                    )}
                                </div>
                            ))}
                            <button 
                                className="btn-secondary btn-sm"
                                onClick={addVariant}
                            >
                                + Variant Ekle
                            </button>
                        </div>

                        <div className="form-actions">
                            <button className="btn-primary" onClick={handleCreateTest}>
                                Oluştur
                            </button>
                            <button className="btn-secondary" onClick={() => setShowCreateForm(false)}>
                                İptal
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Aktif Testler */}
            <div className="tests-list">
                {activeTests.length === 0 ? (
                    <div className="empty-state">
                        <p>Henüz aktif test bulunmuyor.</p>
                        <button 
                            className="btn-primary"
                            onClick={() => setShowCreateForm(true)}
                        >
                            İlk Testi Oluştur
                        </button>
                    </div>
                ) : (
                    activeTests.map(test => {
                        const results = testResults[test.id];
                        const chartData = getChartData(results);

                        return (
                            <div key={test.id} className="test-card">
                                <div className="test-header">
                                    <div>
                                        <h3>{test.name}</h3>
                                        <p>{test.description}</p>
                                    </div>
                                    <div className="test-actions">
                                        <button 
                                            className="btn-warning btn-sm"
                                            onClick={() => handleEndTest(test.id)}
                                        >
                                            Bitir
                                        </button>
                                        <button 
                                            className="btn-danger btn-sm"
                                            onClick={() => handleDeleteTest(test.id)}
                                        >
                                            Sil
                                        </button>
                                    </div>
                                </div>

                                {results && (
                                    <div className="test-results">
                                        <div className="results-summary">
                                            <div className="summary-item">
                                                <span className="label">Toplam Katılım:</span>
                                                <span className="value">{results.totalUsers}</span>
                                            </div>
                                            <div className="summary-item">
                                                <span className="label">Variant Sayısı:</span>
                                                <span className="value">{Object.keys(results.variants).length}</span>
                                            </div>
                                        </div>

                                        {/* Grafikler */}
                                        <div className="charts-container">
                                            <div className="chart-section">
                                                <h4>Kullanıcı Dağılımı</h4>
                                                <BarChart width={400} height={200} data={chartData}>
                                                    <CartesianGrid strokeDasharray="3 3" />
                                                    <XAxis dataKey="name" />
                                                    <YAxis />
                                                    <Tooltip />
                                                    <Bar dataKey="users" fill="#667eea" />
                                                </BarChart>
                                            </div>

                                            <div className="chart-section">
                                                <h4>Conversion Rate</h4>
                                                <PieChart width={200} height={200}>
                                                    <Pie
                                                        data={chartData}
                                                        cx={100}
                                                        cy={100}
                                                        labelLine={false}
                                                        label={({ name, value }) => `${name}: ${value.toFixed(1)}%`}
                                                        outerRadius={80}
                                                        fill="#8884d8"
                                                        dataKey="conversionRate"
                                                    >
                                                        {chartData.map((entry, index) => (
                                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                                        ))}
                                                    </Pie>
                                                    <Tooltip />
                                                </PieChart>
                                            </div>
                                        </div>

                                        {/* Variant Detayları */}
                                        <div className="variants-details">
                                            <h4>Variant Detayları</h4>
                                            {Object.entries(results.variants).map(([variantId, data]) => (
                                                <div key={variantId} className="variant-detail">
                                                    <div className="variant-name">{data.name}</div>
                                                    <div className="variant-stats">
                                                        <span>Kullanıcı: {data.users}</span>
                                                        <span>Etkileşim: {data.interactions}</span>
                                                        <span>CR: {data.conversionRate.toFixed(1)}%</span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )
                    })
                )}
            </div>
        </div>
    );
}
