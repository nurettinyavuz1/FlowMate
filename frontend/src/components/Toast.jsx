/**
 * Toast Component - Bildirim Bileşeni
 * Şık, animasyonlu toast bildirimleri
 */

import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle, AlertCircle, AlertTriangle, Info } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import './Toast.css';

const toastIcons = {
    success: CheckCircle,
    error: AlertCircle,
    warning: AlertTriangle,
    info: Info
};

const toastColors = {
    success: {
        bg: 'linear-gradient(135deg, rgba(34, 197, 94, 0.95), rgba(22, 163, 74, 0.95))',
        border: '#22c55e',
        icon: '#dcfce7'
    },
    error: {
        bg: 'linear-gradient(135deg, rgba(239, 68, 68, 0.95), rgba(220, 38, 38, 0.95))',
        border: '#ef4444',
        icon: '#fee2e2'
    },
    warning: {
        bg: 'linear-gradient(135deg, rgba(245, 158, 11, 0.95), rgba(217, 119, 6, 0.95))',
        border: '#f59e0b',
        icon: '#fef3c7'
    },
    info: {
        bg: 'linear-gradient(135deg, rgba(99, 102, 241, 0.95), rgba(79, 70, 229, 0.95))',
        border: '#6366f1',
        icon: '#e0e7ff'
    }
};

function ToastItem({ toast, onClose }) {
    const Icon = toastIcons[toast.type] || Info;
    const colors = toastColors[toast.type] || toastColors.info;

    return (
        <motion.div
            className="toast-item"
            initial={{ opacity: 0, x: 100, scale: 0.8 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 100, scale: 0.8 }}
            transition={{ type: 'spring', stiffness: 400, damping: 25 }}
            style={{
                background: colors.bg,
                borderColor: colors.border
            }}
        >
            <div className="toast-icon" style={{ color: colors.icon }}>
                <Icon size={20} />
            </div>
            <span className="toast-message">{toast.message}</span>
            <button
                className="toast-close"
                onClick={() => onClose(toast.id)}
                aria-label="Kapat"
            >
                <X size={16} />
            </button>

            {/* Progress bar */}
            {toast.duration > 0 && (
                <motion.div
                    className="toast-progress"
                    initial={{ scaleX: 1 }}
                    animate={{ scaleX: 0 }}
                    transition={{ duration: toast.duration / 1000, ease: 'linear' }}
                    style={{ backgroundColor: colors.icon }}
                />
            )}
        </motion.div>
    );
}

export default function Toast() {
    const { toasts, removeToast } = useToast();

    return (
        <div className="toast-container">
            <AnimatePresence mode="popLayout">
                {toasts.map(toast => (
                    <ToastItem
                        key={toast.id}
                        toast={toast}
                        onClose={removeToast}
                    />
                ))}
            </AnimatePresence>
        </div>
    );
}
