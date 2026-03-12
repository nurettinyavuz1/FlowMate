/**
 * ThemeCustomizer - Accent Renk Seçici
 * 6 renk teması arasında seçim yapma
 */

import { motion } from 'framer-motion';
import { Palette, Check } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import './ThemeCustomizer.css';

export default function ThemeCustomizer() {
    const { accentTheme, setAccentTheme, accentThemes, mode, setMode, fontSize, setFontSize, layout, setLayout } = useTheme();

    return (
        <div className="theme-customizer">
            <div className="tc-label">
                <Palette size={18} />
                <span>Accent Rengi</span>
            </div>
            <div className="tc-swatches">
                {Object.entries(accentThemes).map(([key, theme]) => (
                    <motion.button
                        key={key}
                        className={`tc-swatch ${accentTheme === key ? 'active' : ''}`}
                        onClick={() => setAccentTheme(key)}
                        whileTap={{ scale: 0.85 }}
                        title={theme.name}
                        style={{
                            '--swatch-color': theme.swatch,
                            '--swatch-glow': theme.glow
                        }}
                    >
                        <span className="tc-swatch-inner" />
                        {accentTheme === key && (
                            <motion.span
                                className="tc-check"
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                            >
                                <Check size={12} strokeWidth={3} />
                            </motion.span>
                        )}
                    </motion.button>
                ))}
            </div>
            <div className="tc-controls" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 10 }}>
                <div className="tc-control">
                    <label style={{ fontSize: 12, color: '#9aa3c9' }}>Tema</label>
                    <select value={mode} onChange={(e) => setMode(e.target.value)} style={{ width: '100%', padding: '8px 10px', borderRadius: 10, border: '1px solid rgba(120,120,180,0.4)', background: 'rgba(18,20,44,0.6)', color: '#e4e7ff' }}>
                        <option value="system">Sistem</option>
                        <option value="light">Açık</option>
                        <option value="dark">Koyu</option>
                    </select>
                </div>
                <div className="tc-control">
                    <label style={{ fontSize: 12, color: '#9aa3c9' }}>Yazı Boyutu</label>
                    <input type="range" min="12" max="18" value={fontSize} onChange={(e) => setFontSize(e.target.value)} />
                </div>
                <div className="tc-control">
                    <label style={{ fontSize: 12, color: '#9aa3c9' }}>Yerleşim</label>
                    <select value={layout} onChange={(e) => setLayout(e.target.value)} style={{ width: '100%', padding: '8px 10px', borderRadius: 10, border: '1px solid rgba(120,120,180,0.4)', background: 'rgba(18,20,44,0.6)', color: '#e4e7ff' }}>
                        <option value="comfortable">Rahat</option>
                        <option value="compact">Kompakt</option>
                    </select>
                </div>
            </div>
        </div>
    );
}
