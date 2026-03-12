/**
 * Toast Context - Global Bildirim Yönetimi
 * Uygulama genelinde toast bildirimleri için context
 */

import { createContext, useContext, useState, useCallback } from 'react';

const ToastContext = createContext(null);

export function useToast() {
    const context = useContext(ToastContext);
    if (!context) {
        throw new Error('useToast must be used within a ToastProvider');
    }
    return context;
}

export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);

    const removeToast = useCallback((id) => {
        setToasts(prev => prev.filter(toast => toast.id !== id));
    }, []);

    const showToast = useCallback((message, type = 'info', duration = 4000) => {
        const id = Date.now() + Math.random();
        const newToast = { id, message, type, duration };

        setToasts(prev => [...prev, newToast]);

        if (duration > 0) {
            setTimeout(() => {
                removeToast(id);
            }, duration);
        }

        return id;
    }, [removeToast]);

    // Kısayol fonksiyonlar
    const success = useCallback((message, duration) =>
        showToast(message, 'success', duration), [showToast]);

    const error = useCallback((message, duration) =>
        showToast(message, 'error', duration), [showToast]);

    const warning = useCallback((message, duration) =>
        showToast(message, 'warning', duration), [showToast]);

    const info = useCallback((message, duration) =>
        showToast(message, 'info', duration), [showToast]);

    const value = {
        toasts,
        showToast,
        removeToast,
        success,
        error,
        warning,
        info
    };

    return (
        <ToastContext.Provider value={value}>
            {children}
        </ToastContext.Provider>
    );
}

export default ToastContext;
