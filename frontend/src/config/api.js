/**
 * API Base URL
 * Dev: Boş = Vite proxy kullanır (same-origin, Safari uyumlu)
 * Prod localhost: Boş = proxy veya Express same-origin kullanır
 * Prod deploy: VITE_API_URL veya hostname + 4000
 * 
 * KRİTİK: Safari "localhost" için IPv6 (::1) kullanır.
 * Eğer API URL'i "http://localhost:4000" olursa Safari IPv6 ile
 * bağlanmaya çalışır ve başarısız olur.
 * Çözüm: localhost'ta her zaman relative URL kullan (boş string).
 */
export function getApiBase() {
  // .env'de URL varsa kullan
  if (import.meta.env.VITE_API_URL) {
    return String(import.meta.env.VITE_API_URL).replace(/\/$/, '');
  }
  // Dev modda proxy kullan
  if (import.meta.env.DEV) {
    return '';
  }
  // Production build
  if (typeof window !== 'undefined') {
    const { hostname } = window.location;
    // localhost/127.0.0.1/::1 → relative URL kullan (proxy veya Express same-origin)
    // Safari IPv6 sorunu nedeniyle asla "http://localhost:4000" KULLANMA
    if (!hostname || hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1' || hostname === '0.0.0.0') {
      return '';
    }
    // Gerçek deploy (production sunucu) → hostname + port
    const { protocol } = window.location;
    return `${protocol}//${hostname}:4000`;
  }
  return '';
}
