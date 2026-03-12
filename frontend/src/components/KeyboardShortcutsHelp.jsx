/**
 * KeyboardShortcutsHelp - Kısayol yardım paneli
 * Tüm klavye kısayollarını gösterir
 */

import React, { useState, useEffect } from 'react';
import { X, Search, Keyboard, Zap, Navigation, Palette, Database, Globe } from 'lucide-react';
import keyboardShortcutsService from '../services/KeyboardShortcutsService';
import './KeyboardShortcutsHelp.css';

export default function KeyboardShortcutsHelp({ isOpen, onClose }) {
    const [shortcuts, setShortcuts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [selectedCategory, setSelectedCategory] = useState('all');
    const [searchTerm, setSearchTerm] = useState('');
    const [stats, setStats] = useState(null);

    useEffect(() => {
        if (isOpen) {
            loadData();
        }
    }, [isOpen]);

    const loadData = () => {
        const allShortcuts = keyboardShortcutsService.getShortcuts();
        const allCategories = keyboardShortcutsService.getCategories();
        const shortcutStats = keyboardShortcutsService.getStats();
        
        setShortcuts(allShortcuts);
        setCategories(['all', ...allCategories]);
        setStats(shortcutStats);
    };

    const filteredShortcuts = shortcuts.filter(shortcut => {
        const matchesCategory = selectedCategory === 'all' || shortcut.category === selectedCategory;
        const matchesSearch = searchTerm === '' || 
            shortcut.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
            shortcut.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
            shortcut.key.toLowerCase().includes(searchTerm.toLowerCase());
        
        return matchesCategory && matchesSearch;
    });

    const getCategoryIcon = (category) => {
        const iconMap = {
            'Navigation': <Navigation size={16} />,
            'App': <Zap size={16} />,
            'Appearance': <Palette size={16} />,
            'Data': <Database size={16} />,
            'Development': <Keyboard size={16} />,
            'Browser': <Globe size={16} />,
            'Help': <Keyboard size={16} />,
            'Quick Actions': <Zap size={16} />
        };
        return iconMap[category] || <Keyboard size={16} />;
    };

    const formatKey = (key) => {
        return key.split('+').map(part => {
            const keyMap = {
                'ctrl': 'Ctrl',
                'alt': 'Alt',
                'shift': 'Shift',
                'meta': 'Cmd',
                'space': 'Space',
                'up': '↑',
                'down': '↓',
                'left': '←',
                'right': '→',
                'esc': 'Esc'
            };
            
            return keyMap[part] || part.toUpperCase();
        }).join(' + ');
    };

    const handleShortcutClick = (shortcut) => {
        // Kısayolu tetikle
        keyboardShortcutsService.emit('shortcut', {
            action: shortcut.action,
            key: shortcut.key,
            shortcut
        });
    };

    const exportShortcuts = () => {
        const data = keyboardShortcutsService.exportShortcuts();
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `keyboard-shortcuts-${Date.now()}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    if (!isOpen) return null;

    return (
        <div className="shortcuts-help-overlay">
            <div className="shortcuts-help-panel">
                <div className="shortcuts-help-header">
                    <div className="header-content">
                        <h2>⌨️ Keyboard Shortcuts</h2>
                        <p className="header-subtitle">
                            {stats?.totalShortcuts || 0} shortcuts available
                        </p>
                    </div>
                    <div className="header-actions">
                        <button onClick={exportShortcuts} title="Export shortcuts">
                            <Database size={16} />
                        </button>
                        <button onClick={onClose} title="Close">
                            <X size={16} />
                        </button>
                    </div>
                </div>

                <div className="shortcuts-help-content">
                    {/* Search */}
                    <div className="shortcuts-search">
                        <Search size={16} />
                        <input
                            type="text"
                            placeholder="Search shortcuts..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    {/* Categories */}
                    <div className="shortcuts-categories">
                        {categories.map(category => (
                            <button
                                key={category}
                                className={`category-btn ${selectedCategory === category ? 'active' : ''}`}
                                onClick={() => setSelectedCategory(category)}
                            >
                                {getCategoryIcon(category)}
                                <span>{category}</span>
                                {category === 'all' && (
                                    <span className="category-count">({shortcuts.length})</span>
                                )}
                            </button>
                        ))}
                    </div>

                    {/* Shortcuts List */}
                    <div className="shortcuts-list">
                        {filteredShortcuts.length === 0 ? (
                            <div className="no-shortcuts">
                                <Keyboard size={48} />
                                <p>No shortcuts found</p>
                                <p>Try adjusting your search or category filter</p>
                            </div>
                        ) : (
                            <div className="shortcuts-grid">
                                {filteredShortcuts.map(shortcut => (
                                    <div
                                        key={shortcut.key}
                                        className="shortcut-item"
                                        onClick={() => handleShortcutClick(shortcut)}
                                    >
                                        <div className="shortcut-key">
                                            <kbd>{formatKey(shortcut.key)}</kbd>
                                        </div>
                                        <div className="shortcut-info">
                                            <div className="shortcut-action">
                                                {shortcut.action}
                                            </div>
                                            <div className="shortcut-description">
                                                {shortcut.description}
                                            </div>
                                        </div>
                                        <div className="shortcut-meta">
                                            <span className="shortcut-category">
                                                {getCategoryIcon(shortcut.category)}
                                                {shortcut.category}
                                            </span>
                                            {shortcut.global && (
                                                <span className="shortcut-global">Global</span>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Stats */}
                    {stats && (
                        <div className="shortcuts-stats">
                            <h3>Usage Statistics</h3>
                            <div className="stats-grid">
                                <div className="stat-item">
                                    <span className="stat-label">Total Shortcuts:</span>
                                    <span className="stat-value">{stats.totalShortcuts}</span>
                                </div>
                                <div className="stat-item">
                                    <span className="stat-label">Global:</span>
                                    <span className="stat-value">{stats.globalShortcuts}</span>
                                </div>
                                <div className="stat-item">
                                    <span className="stat-label">Local:</span>
                                    <span className="stat-value">{stats.localShortcuts}</span>
                                </div>
                                {stats.mostUsed && (
                                    <div className="stat-item">
                                        <span className="stat-label">Most Used:</span>
                                        <span className="stat-value">
                                            {stats.mostUsed.action} ({stats.mostUsed.count} times)
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="shortcuts-help-footer">
                    <div className="footer-info">
                        <p>Press <kbd>Ctrl + /</kbd> to toggle this help</p>
                        <p>Click on any shortcut to trigger it</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
