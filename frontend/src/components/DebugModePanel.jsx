/**
 * DebugModePanel - Geliştirici paneli
 * Debug modu için sistem bilgileri ve kontroller
 */

import React, { useState, useEffect } from 'react';
import { Terminal, Database, Activity, Cpu, HardDrive, Wifi, Bug, Settings, Trash2, Download, RefreshCw } from 'lucide-react';
import './DebugModePanel.css';

export default function DebugModePanel() {
    const [isOpen, setIsOpen] = useState(false);
    const [systemInfo, setSystemInfo] = useState({});
    const [localStorageData, setLocalStorageData] = useState({});
    const [performanceData, setPerformanceData] = useState({});
    const [apiStatus, setApiStatus] = useState({});
    const [logs, setLogs] = useState([]);

    useEffect(() => {
        if (isOpen) {
            loadSystemInfo();
            loadLocalStorageData();
            loadPerformanceData();
            checkApiStatus();
            startLogCapture();
        }
        
        return () => {
            stopLogCapture();
        };
    }, [isOpen]);

    const loadSystemInfo = () => {
        const info = {
            userAgent: navigator.userAgent,
            platform: navigator.platform,
            language: navigator.language,
            cookieEnabled: navigator.cookieEnabled,
            onLine: navigator.onLine,
            hardwareConcurrency: navigator.hardwareConcurrency,
            deviceMemory: navigator.deviceMemory,
            screenResolution: `${screen.width}x${screen.height}`,
            colorDepth: screen.colorDepth,
            pixelRatio: window.devicePixelRatio,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            timestamp: new Date().toISOString()
        };
        setSystemInfo(info);
    };

    const loadLocalStorageData = () => {
        try {
            const data = {};
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key && key.startsWith('flowmate-')) {
                    const value = localStorage.getItem(key);
                    const size = new Blob([value]).size;
                    data[key] = {
                        value: value.length > 100 ? value.substring(0, 100) + '...' : value,
                        size: size,
                        type: typeof value
                    };
                }
            }
            setLocalStorageData(data);
        } catch (error) {
            addLog('error', 'Failed to load localStorage data');
        }
    };

    const loadPerformanceData = () => {
        try {
            const saved = localStorage.getItem('flowmate-performance-metrics');
            if (saved) {
                const metrics = JSON.parse(saved);
                setPerformanceData(metrics.metrics || {});
            }
        } catch (error) {
            addLog('error', 'Failed to load performance data');
        }
    };

    const checkApiStatus = async () => {
        const endpoints = [
            '/api/health',
            '/api/model-info',
            '/api/csrf-token'
        ];

        const status = {};
        
        for (const endpoint of endpoints) {
            try {
                const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:4000'}${endpoint}`);
                status[endpoint] = {
                    status: response.status,
                    ok: response.ok,
                    timestamp: new Date().toISOString()
                };
            } catch (error) {
                status[endpoint] = {
                    status: 'error',
                    error: error.message,
                    timestamp: new Date().toISOString()
                };
            }
        }
        
        setApiStatus(status);
    };

    const startLogCapture = () => {
        // Console log'ları yakala
        const originalConsole = {
            log: console.log,
            error: console.error,
            warn: console.warn,
            info: console.info
        };

        console.log = (...args) => {
            originalConsole.log(...args);
            addLog('info', args.join(' '));
        };

        console.error = (...args) => {
            originalConsole.error(...args);
            addLog('error', args.join(' '));
        };

        console.warn = (...args) => {
            originalConsole.warn(...args);
            addLog('warning', args.join(' '));
        };

        console.info = (...args) => {
            originalConsole.info(...args);
            addLog('info', args.join(' '));
        };
    };

    const stopLogCapture = () => {
        // Console'u eski haline getir
        // Bu kısım production'da kullanılmamalı
    };

    const addLog = (level, message) => {
        const log = {
            level,
            message,
            timestamp: new Date().toISOString()
        };
        
        setLogs(prev => {
            const newLogs = [...prev, log];
            // Son 100 log'u tut
            return newLogs.slice(-100);
        });
    };

    const clearLogs = () => {
        setLogs([]);
    };

    const clearLocalStorage = () => {
        const flowmateKeys = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith('flowmate-')) {
                flowmateKeys.push(key);
            }
        }
        
        flowmateKeys.forEach(key => {
            localStorage.removeItem(key);
        });
        
        loadLocalStorageData();
        addLog('info', 'Cleared all FlowMate localStorage data');
    };

    const exportDebugData = () => {
        const debugData = {
            timestamp: new Date().toISOString(),
            systemInfo,
            localStorageData,
            performanceData,
            apiStatus,
            logs
        };
        
        const blob = new Blob([JSON.stringify(debugData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `flowmate-debug-${Date.now()}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        addLog('info', 'Debug data exported');
    };

    const refreshData = () => {
        loadSystemInfo();
        loadLocalStorageData();
        loadPerformanceData();
        checkApiStatus();
        addLog('info', 'Debug data refreshed');
    };

    const simulateError = () => {
        throw new Error('This is a test error for debugging');
    };

    if (!isOpen) {
        return (
            <button
                onClick={() => setIsOpen(true)}
                className="debug-toggle"
                title="Debug Panel"
            >
                <Bug size={20} />
            </button>
        );
    }

    return (
        <div className="debug-panel-overlay">
            <div className="debug-panel">
                <div className="debug-header">
                    <h2>🔧 Debug Panel</h2>
                    <div className="debug-actions">
                        <button onClick={refreshData} title="Refresh Data">
                            <RefreshCw size={16} />
                        </button>
                        <button onClick={exportDebugData} title="Export Data">
                            <Download size={16} />
                        </button>
                        <button onClick={() => setIsOpen(false)} title="Close">
                            ✕
                        </button>
                    </div>
                </div>

                <div className="debug-content">
                    <div className="debug-section">
                        <h3><Terminal size={16} /> System Info</h3>
                        <div className="info-grid">
                            <div className="info-item">
                                <span className="info-label">User Agent:</span>
                                <span className="info-value">{systemInfo.userAgent}</span>
                            </div>
                            <div className="info-item">
                                <span className="info-label">Platform:</span>
                                <span className="info-value">{systemInfo.platform}</span>
                            </div>
                            <div className="info-item">
                                <span className="info-label">Language:</span>
                                <span className="info-value">{systemInfo.language}</span>
                            </div>
                            <div className="info-item">
                                <span className="info-label">Online:</span>
                                <span className="info-value">{systemInfo.onLine ? '✅' : '❌'}</span>
                            </div>
                            <div className="info-item">
                                <span className="info-label">CPU Cores:</span>
                                <span className="info-value">{systemInfo.hardwareConcurrency}</span>
                            </div>
                            <div className="info-item">
                                <span className="info-label">Memory:</span>
                                <span className="info-value">{systemInfo.deviceMemory}GB</span>
                            </div>
                            <div className="info-item">
                                <span className="info-label">Screen:</span>
                                <span className="info-value">{systemInfo.screenResolution}</span>
                            </div>
                        </div>
                    </div>

                    <div className="debug-section">
                        <h3><Database size={16} /> Local Storage</h3>
                        <div className="storage-info">
                            <div className="storage-stats">
                                <span>Keys: {Object.keys(localStorageData).length}</span>
                                <button onClick={clearLocalStorage} className="btn-danger btn-sm">
                                    <Trash2 size={14} /> Clear All
                                </button>
                            </div>
                            <div className="storage-items">
                                {Object.entries(localStorageData).map(([key, data]) => (
                                    <div key={key} className="storage-item">
                                        <span className="storage-key">{key}</span>
                                        <span className="storage-type">{data.type}</span>
                                        <span className="storage-size">{data.size}B</span>
                                        <span className="storage-value">{data.value}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="debug-section">
                        <h3><Activity size={16} /> API Status</h3>
                        <div className="api-status">
                            {Object.entries(apiStatus).map(([endpoint, status]) => (
                                <div key={endpoint} className="api-item">
                                    <span className="api-endpoint">{endpoint}</span>
                                    <span className={`api-status ${status.ok ? 'success' : 'error'}`}>
                                        {status.ok ? '✅' : '❌'} {status.status}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="debug-section">
                        <h3><Cpu size={16} /> Performance</h3>
                        <div className="performance-info">
                            {performanceData.vitals && (
                                <div className="vitals-grid">
                                    <div className="vital-item">
                                        <span className="vital-label">LCP:</span>
                                        <span className="vital-value">
                                            {performanceData.vitals.lcp?.value?.toFixed(0)}ms
                                        </span>
                                    </div>
                                    <div className="vital-item">
                                        <span className="vital-label">FID:</span>
                                        <span className="vital-value">
                                            {performanceData.vitals.fid?.value?.toFixed(0)}ms
                                        </span>
                                    </div>
                                    <div className="vital-item">
                                        <span className="vital-label">CLS:</span>
                                        <span className="vital-value">
                                            {performanceData.vitals.cls?.value?.toFixed(3)}
                                        </span>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="debug-section">
                        <h3><Settings size={16} /> Debug Actions</h3>
                        <div className="debug-actions-grid">
                            <button onClick={simulateError} className="btn-warning">
                                🐛 Simulate Error
                            </button>
                            <button onClick={clearLogs} className="btn-secondary">
                                🗑️ Clear Logs
                            </button>
                            <button onClick={refreshData} className="btn-primary">
                                🔄 Refresh All
                            </button>
                        </div>
                    </div>

                    <div className="debug-section">
                        <h3><Terminal size={16} /> Console Logs</h3>
                        <div className="logs-container">
                            {logs.length === 0 ? (
                                <div className="no-logs">No logs yet</div>
                            ) : (
                                <div className="logs-list">
                                    {logs.map((log, index) => (
                                        <div key={index} className={`log-entry log-${log.level}`}>
                                            <span className="log-timestamp">
                                                {new Date(log.timestamp).toLocaleTimeString()}
                                            </span>
                                            <span className="log-level">
                                                [{log.level.toUpperCase()}]
                                            </span>
                                            <span className="log-message">
                                                {log.message}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
