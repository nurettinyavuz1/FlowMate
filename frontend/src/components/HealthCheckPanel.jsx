/**
 * HealthCheckPanel - Sistem durumu paneli
 * Health check sonuçlarını gösterir
 */

import React, { useState, useEffect } from 'react';
import { Activity, CheckCircle, XCircle, AlertTriangle, RefreshCw, Download } from 'lucide-react';
import healthCheckService from '../services/HealthCheckService';
import './HealthCheckPanel.css';

export default function HealthCheckPanel() {
    const [isOpen, setIsOpen] = useState(false);
    const [results, setResults] = useState({});
    const [isRunning, setIsRunning] = useState(false);
    const [lastCheck, setLastCheck] = useState(null);
    const [autoCheck, setAutoCheck] = useState(false);

    useEffect(() => {
        if (isOpen) {
            loadResults();
            startAutoCheck();
        } else {
            stopAutoCheck();
        }
        
        return () => {
            stopAutoCheck();
        };
    }, [isOpen]);

    const loadResults = async () => {
        try {
            setIsRunning(true);
            const checkResults = await healthCheckService.runAllChecks();
            setResults(checkResults.reduce((acc, result) => {
                acc[result.id] = result;
                return acc;
            }, {}));
            setLastCheck(new Date().toISOString());
        } catch (error) {
            console.error('Health check failed:', error);
        } finally {
            setIsRunning(false);
        }
    };

    const startAutoCheck = () => {
        healthCheckService.startAutoCheck(60000); // 1 dakikada bir
        setAutoCheck(true);
    };

    const stopAutoCheck = () => {
        healthCheckStatus.stopAutoCheck();
        setAutoCheck(false);
    };

    const runSingleCheck = async (id) => {
        try {
            const result = await healthCheckService.runCheck(id);
            setResults(prev => ({
                ...prev,
                [id]: result
            }));
        } catch (error) {
            console.error(`Health check ${id} failed:`, error);
        }
    };

    const exportReport = () => {
        const report = healthCheckService.generateReport();
        const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `health-check-report-${Date.now()}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const getStatusIcon = (status) => {
        switch (status) {
            case 'healthy':
                return <CheckCircle size={16} className="status-healthy" />;
            case 'warning':
                return <AlertTriangle size={16} className="status-warning" />;
            case 'error':
                return <XCircle size={16} className="status-error" />;
            default:
                return <Activity size={16} className="status-unknown" />;
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'healthy':
                return '#10b981';
            case 'warning':
                return '#f59e0b';
            case 'error':
                return '#ef4444';
            default:
                return '#6b7280';
        }
    };

    const getOverallStatus = () => {
        const statusCounts = Object.values(results).reduce((acc, result) => {
            acc[result.status] = (acc[result.status] || 0) + 1;
            return acc;
        }, {});

        if (statusCounts.error > 0) return 'critical';
        if (statusCounts.warning > 0) return 'warning';
        if (statusCounts.healthy > 0) return 'healthy';
        return 'unknown';
    };

    const overallStatus = getOverallStatus();

    if (!isOpen) {
        return (
            <button
                onClick={() => setIsOpen(true)}
                className="health-toggle"
                title="Health Checks"
            >
                <Activity size={20} />
            </button>
        );
    }

    return (
        <div className="health-panel-overlay">
            <div className="health-panel">
                <div className="health-header">
                    <h2>🏥 Health Checks</h2>
                    <div className="health-actions">
                        <button 
                            onClick={loadResults}
                            disabled={isRunning}
                            className={isRunning ? 'running' : ''}
                        >
                            <RefreshCw size={16} className={isRunning ? 'spinning' : ''} />
                            {isRunning ? 'Checking...' : 'Refresh'}
                        </button>
                        <button onClick={exportReport} title="Export Report">
                            <Download size={16} />
                        </button>
                        <button onClick={() => setIsOpen(false)} title="Close">
                            ✕
                        </button>
                    </div>
                </div>

                <div className="health-content">
                    {/* Overall Status */}
                    <div className="overall-status">
                        <div className="status-indicator">
                            {getStatusIcon(overallStatus)}
                            <span className="status-text">
                                Overall Status: {overallStatus.toUpperCase()}
                            </span>
                        </div>
                        <div className="status-details">
                            <span className="timestamp">
                                Last check: {lastCheck ? new Date(lastCheck).toLocaleString() : 'Never'}
                            </span>
                            <span className="auto-check">
                                Auto-check: {autoCheck ? 'Enabled' : 'Disabled'}
                            </span>
                        </div>
                    </div>

                    {/* Auto-check Toggle */}
                    <div className="auto-check-toggle">
                        <label className="toggle-switch">
                            <input
                                type="checkbox"
                                checked={autoCheck}
                                onChange={(e) => {
                                    if (e.target.checked) {
                                        startAutoCheck();
                                    } else {
                                        stopAutoCheck();
                                    }
                                }}
                            />
                            <span className="slider"></span>
                        </label>
                        <span className="toggle-label">Auto-check every 1 minute</span>
                    </div>

                    {/* Individual Checks */}
                    <div className="checks-list">
                        {Object.values(results).map(result => (
                            <div key={result.id} className="health-check-item">
                                <div className="check-header">
                                    <div className="check-info">
                                        <h4>{result.id}</h4>
                                        <p>{result.message}</p>
                                    </div>
                                    <div className="check-status">
                                        {getStatusIcon(result.status)}
                                        <span className="status-text">
                                            {result.status.toUpperCase()}
                                        </span>
                                    </div>
                                </div>
                                
                                {result.details && Object.keys(result.details).length > 0 && (
                                    <div className="check-details">
                                        <h5>Details:</h5>
                                        <pre className="details-content">
                                            {JSON.stringify(result.details, null, 2)}
                                        </pre>
                                    </div>
                                )}
                                
                                <div className="check-actions">
                                    <button 
                                        onClick={() => runSingleCheck(result.id)}
                                        disabled={isRunning}
                                        className="btn-sm"
                                    >
                                        Check Now
                                    </button>
                                    <button 
                                        onClick={() => runSingleCheck(result.id)}
                                        disabled={isRunning}
                                        className="btn-sm btn-secondary"
                                    >
                                        Retry
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Summary */}
                    <div className="health-summary">
                        <h3>Summary</h3>
                        <div className="summary-grid">
                            <div className="summary-item">
                                <span className="summary-label">Healthy:</span>
                                <span className="summary-value healthy">
                                    {Object.values(results).filter(r => r.status === 'healthy').length}
                                </span>
                            </div>
                            <div className="summary-item">
                                <span className="summary-label">Warnings:</span>
                                <span className="summary-value warning">
                                    {Object.values(results).filter(r => r.status === 'warning').length}
                                </span>
                            </div>
                            <div className="summary-item">
                                <span className="summary-label">Errors:</span>
                                <span className="summary-value error">
                                    {Object.values(results).filter(r => r.status === 'error').length}
                                </span>
                            </div>
                            <div className="summary-item">
                                <span className="summary-label">Unknown:</span>
                                <span className="summary-value unknown">
                                    {Object.values(results).filter(r => r.status === 'unknown').length}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
