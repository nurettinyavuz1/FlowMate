/**
 * ThemeToggle - Tema değiştirme bileşeni
 * Dark/Light/System theme seçimi
 */

import React, { useState, useEffect } from 'react';
import { Sun, Moon, Monitor } from 'lucide-react';
import themeService from '../services/ThemeService';
import './ThemeToggle.css';

export default function ThemeToggle({ showLabel = false, size = 'medium' }) {
    const [currentTheme, setCurrentTheme] = useState('light');
    const [availableThemes, setAvailableThemes] = useState([]);
    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        // Mevcut temayı al
        setCurrentTheme(themeService.getCurrentTheme());
        setAvailableThemes(themeService.getAvailableThemes());

        // Theme değişikliklerini dinle
        const handleThemeChange = (theme) => {
            setCurrentTheme(theme);
        };

        themeService.addListener(handleThemeChange);

        return () => {
            // Cleanup
        };
    }, []);

    const handleThemeChange = (themeName) => {
        themeService.setTheme(themeName);
        setIsOpen(false);
    };

    const handleSystemTheme = () => {
        themeService.useSystemTheme();
        setIsOpen(false);
    };

    const getThemeIcon = (themeName) => {
        switch (themeName) {
            case 'light':
                return <Sun size={16} />;
            case 'dark':
                return <Moon size={16} />;
            default:
                return <Monitor size={16} />;
        }
    };

    const getCurrentIcon = () => {
        return getThemeIcon(currentTheme);
    };

    const sizeClass = `theme-toggle-${size}`;

    return (
        <div className={`theme-toggle-container ${sizeClass}`}>
            <button
                className={`theme-toggle-button ${isOpen ? 'open' : ''}`}
                onClick={() => setIsOpen(!isOpen)}
                title={`Tema: ${currentTheme}`}
            >
                {getCurrentIcon()}
                {showLabel && (
                    <span className="theme-label">
                        {availableThemes.find(t => t.name === currentTheme)?.displayName || currentTheme}
                    </span>
                )}
            </button>

            {isOpen && (
                <div className="theme-dropdown">
                    <div className="theme-dropdown-header">
                        <h4>Tema Seçimi</h4>
                    </div>
                    
                    <div className="theme-options">
                        {availableThemes.map(theme => (
                            <button
                                key={theme.name}
                                className={`theme-option ${theme.isActive ? 'active' : ''}`}
                                onClick={() => handleThemeChange(theme.name)}
                            >
                                <span className="theme-option-icon">
                                    {getThemeIcon(theme.name)}
                                </span>
                                <span className="theme-option-name">
                                    {theme.displayName}
                                </span>
                                {theme.isActive && (
                                    <span className="theme-option-check">✓</span>
                                )}
                            </button>
                        ))}
                        
                        <div className="theme-divider"></div>
                        
                        <button
                            className="theme-option system-theme"
                            onClick={handleSystemTheme}
                        >
                            <span className="theme-option-icon">
                                <Monitor size={16} />
                            </span>
                            <span className="theme-option-name">
                                Sistem Teması
                            </span>
                        </button>
                    </div>
                </div>
            )}

            {/* Overlay for mobile */}
            {isOpen && (
                <div 
                    className="theme-toggle-overlay"
                    onClick={() => setIsOpen(false)}
                />
            )}
        </div>
    );
}
