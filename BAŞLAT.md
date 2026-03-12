# FlowMate - Başlatma Rehberi

## Safari "Sunucuya Bağlanamıyor" Sorunu Çözüldü ✓

Vite proxy kullanılıyor - API istekleri artık **same-origin** gider, Safari ile tam uyumlu.

## Adımlar

### 1. Backend'i Başlat
```bash
cd backend
node server.js
```
✅ "FlowMate backend 4000 portunda çalışıyor" mesajını görmelisin.

### 2. Frontend'i Başlat (ayrı terminal)
```bash
cd frontend
npm run dev
```

### 3. Tarayıcıda Aç
- **http://127.0.0.1:5175** (Safari için önerilen)
- veya http://localhost:5175
- Safari, Chrome, Firefox - hepsi çalışır

### Önemli
- Önce backend, sonra frontend başlatılmalı
- `.env` dosyası **olmasın** veya `VITE_API_URL` **boş** olsun (dev modda proxy kullanılır)
