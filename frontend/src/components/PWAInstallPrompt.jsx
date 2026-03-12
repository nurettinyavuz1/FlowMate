import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import './PWAInstallPrompt.css';

const DISMISS_KEY = 'flowmate-pwa-dismissed';
const DISMISS_DURATION = 7 * 24 * 60 * 60 * 1000; // 7 gün

export default function PWAInstallPrompt() {
  const { t } = useTranslation();
  const [deferred, setDeferred] = useState(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Daha önce kapatılmış mı kontrol et
    const dismissedAt = localStorage.getItem(DISMISS_KEY);
    if (dismissedAt && Date.now() - Number(dismissedAt) < DISMISS_DURATION) {
      return; // 7 gün henüz dolmamış, gösterme
    }

    const handler = (e) => {
      e.preventDefault();
      setDeferred(e);
      setVisible(true);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const install = async () => {
    if (!deferred) return;
    deferred.prompt();
    const res = await deferred.userChoice;
    setDeferred(null);
    setVisible(false);
    if (res.outcome === 'accepted') {
      // Kabul edildi, bir daha gösterme
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
      try { new Notification('FlowMate', { body: 'Uygulama yüklendi!', icon: '/icon-192x192.png' }); } catch (e) { console.debug(e); }
    }
  };

  const dismiss = () => {
    setVisible(false);
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
  };

  if (!visible) return null;
  return (
    <div className="pwa-install-banner">
      <div className="pwa-install-icon">📱</div>
      <div className="pwa-install-content">
        <div className="pwa-install-title">FlowMate'ı Yükle</div>
        <div className="pwa-install-desc">Ana ekrana ekleyerek offline da kullan</div>
      </div>
      <div className="pwa-install-actions">
        <button className="pwa-install-btn" onClick={install}>Yükle</button>
        <button className="pwa-dismiss-btn" onClick={dismiss}>✕</button>
      </div>
    </div>
  );
}
