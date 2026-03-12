/**
 * ThemeContext - Tema ve Accent Renk Yönetimi
 * Light/Dark mode + 6 accent renk preset
 */

import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const ACCENT_THEMES = {
    indigo: {
        name: 'Indigo',
        accent: '#6b75ff',
        accentDark: '#7f8cff',
        gradient: 'linear-gradient(135deg, #5563ff, #7b5cff)',
        glow: 'rgba(107, 117, 255, 0.35)',
        light: 'rgba(107, 117, 255, 0.1)',
        lightDark: 'rgba(107, 117, 255, 0.15)',
        swatch: '#6b75ff'
    },
    emerald: {
        name: 'Emerald',
        accent: '#10b981',
        accentDark: '#34d399',
        gradient: 'linear-gradient(135deg, #059669, #10b981)',
        glow: 'rgba(16, 185, 129, 0.35)',
        light: 'rgba(16, 185, 129, 0.1)',
        lightDark: 'rgba(16, 185, 129, 0.15)',
        swatch: '#10b981'
    },
    rose: {
        name: 'Rose',
        accent: '#f43f5e',
        accentDark: '#fb7185',
        gradient: 'linear-gradient(135deg, #e11d48, #f43f5e)',
        glow: 'rgba(244, 63, 94, 0.35)',
        light: 'rgba(244, 63, 94, 0.1)',
        lightDark: 'rgba(244, 63, 94, 0.15)',
        swatch: '#f43f5e'
    },
    amber: {
        name: 'Amber',
        accent: '#f59e0b',
        accentDark: '#fbbf24',
        gradient: 'linear-gradient(135deg, #d97706, #f59e0b)',
        glow: 'rgba(245, 158, 11, 0.35)',
        light: 'rgba(245, 158, 11, 0.1)',
        lightDark: 'rgba(245, 158, 11, 0.15)',
        swatch: '#f59e0b'
    },
    cyan: {
        name: 'Cyan',
        accent: '#06b6d4',
        accentDark: '#22d3ee',
        gradient: 'linear-gradient(135deg, #0891b2, #06b6d4)',
        glow: 'rgba(6, 182, 212, 0.35)',
        light: 'rgba(6, 182, 212, 0.1)',
        lightDark: 'rgba(6, 182, 212, 0.15)',
        swatch: '#06b6d4'
    },
    violet: {
        name: 'Violet',
        accent: '#8b5cf6',
        accentDark: '#a78bfa',
        gradient: 'linear-gradient(135deg, #7c3aed, #8b5cf6)',
        glow: 'rgba(139, 92, 246, 0.35)',
        light: 'rgba(139, 92, 246, 0.1)',
        lightDark: 'rgba(139, 92, 246, 0.15)',
        swatch: '#8b5cf6'
    }
};

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
    const [mode, setModeState] = useState(() => localStorage.getItem('flowmate-theme') || 'dark');
    const [accentTheme, setAccentThemeState] = useState(() => localStorage.getItem('flowmate-accent') || 'indigo');
    const [fontSize, setFontSizeState] = useState(() => parseInt(localStorage.getItem('flowmate-fontsize') || '14'));
    const [layout, setLayoutState] = useState(() => localStorage.getItem('flowmate-layout') || 'comfortable');

    const applyTheme = useCallback((m, accent, fsize = fontSize, layoutMode = layout) => {
        const root = document.documentElement;
        const theme = ACCENT_THEMES[accent] || ACCENT_THEMES.indigo;
        const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        const resolvedMode = m === 'system' ? (prefersDark ? 'dark' : 'light') : m;
        const isDark = resolvedMode === 'dark';

        document.body.classList.remove('light-mode', 'dark-mode');
        document.body.classList.add(`${resolvedMode}-mode`);

        root.style.setProperty('--fm-accent', isDark ? theme.accentDark : theme.accent);
        root.style.setProperty('--fm-accent-light', isDark ? theme.lightDark : theme.light);
        root.style.setProperty('--fm-accent-gradient', theme.gradient);
        root.style.setProperty('--fm-accent-glow', theme.glow);

        root.style.setProperty('--fm-font-base', `${Math.max(12, Math.min(18, fsize))}px`);
        root.style.setProperty('--fm-spacing-scale', layoutMode === 'compact' ? '0.85' : '1');
    }, [fontSize, layout]);

    // Başlangıçta localStorage'dan yükle
    useEffect(() => {
        applyTheme(mode, accentTheme, fontSize, layout);
    }, [applyTheme, mode, accentTheme, fontSize, layout]);

    const setMode = useCallback((m) => {
        setModeState(m);
        localStorage.setItem('flowmate-theme', m);
        applyTheme(m, accentTheme);
    }, [accentTheme, applyTheme]);

    const setAccentTheme = useCallback((accent) => {
        if (!ACCENT_THEMES[accent]) return;
        setAccentThemeState(accent);
        localStorage.setItem('flowmate-accent', accent);
        applyTheme(mode, accent);
    }, [mode, applyTheme]);

    const toggleMode = useCallback(() => {
        setMode(mode === 'dark' ? 'light' : 'dark');
    }, [mode, setMode]);

    const setFontSize = useCallback((size) => {
        const s = Math.max(12, Math.min(18, parseInt(size)));
        setFontSizeState(s);
        localStorage.setItem('flowmate-fontsize', String(s));
        applyTheme(mode, accentTheme, s, layout);
    }, [mode, accentTheme, layout, applyTheme]);

    const setLayout = useCallback((l) => {
        const val = l === 'compact' ? 'compact' : 'comfortable';
        setLayoutState(val);
        localStorage.setItem('flowmate-layout', val);
        applyTheme(mode, accentTheme, fontSize, val);
    }, [mode, accentTheme, fontSize, applyTheme]);

    return (
        <ThemeContext.Provider value={{
            mode,
            accentTheme,
            fontSize,
            layout,
            setMode,
            setAccentTheme,
            toggleMode,
            setFontSize,
            setLayout,
            accentThemes: ACCENT_THEMES
        }}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    const ctx = useContext(ThemeContext);
    if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
    return ctx;
}

export { ACCENT_THEMES };
export default ThemeContext;
