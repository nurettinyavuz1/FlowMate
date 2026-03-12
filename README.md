# 🧠 FlowMate - ML Destekli Kişisel Planlayıcı

<p align="center">
  <img src="https://img.shields.io/badge/React-19.x-61DAFB?style=for-the-badge&logo=react" alt="React" />
  <img src="https://img.shields.io/badge/Node.js-20.x-339933?style=for-the-badge&logo=node.js" alt="Node.js" />
  <img src="https://img.shields.io/badge/MongoDB-7.x-47A248?style=for-the-badge&logo=mongodb" alt="MongoDB" />
  <img src="https://img.shields.io/badge/OpenAI-GPT--4-412991?style=for-the-badge&logo=openai" alt="OpenAI" />
</p>

FlowMate, **Naive Bayes makine öğrenmesi algoritması** ve **GPT-4** yapay zeka desteğiyle kullanıcının ruh halini analiz eden ve kişiselleştirilmiş günlük planlar oluşturan modern bir web uygulamasıdır.

## 📚 İçindekiler

- [Özellikler](#-özellikler)
- [Teknolojiler](#-teknolojiler)
- [Kurulum](#-kurulum)
- [Kullanım](#-kullanım)
- [API Referansı](#-api-referansı)
- [ML Model](#-ml-model)
- [Proje Yapısı](#-proje-yapısı)

---

## ✨ Özellikler

| Özellik | Açıklama |
|---------|----------|
| 🧠 **ML Sınıflandırma** | Naive Bayes algoritması ile Türkçe ruh hali analizi (%95 F1-Score) |
| 📊 **Dashboard** | Chart.js ile enerji trendi ve mood dağılımı grafikleri |
| 🤖 **AI Asistan** | GPT-4 destekli chatbot ve plan oluşturucu |
| 🔐 **Güvenlik** | JWT authentication, bcrypt, helmet, rate limiting |
| 📱 **Responsive** | Tüm cihazlarda uyumlu modern tasarım |
| 🌓 **Dark/Light Mode** | Kullanıcı tercihine göre tema desteği |

---

## 🛠 Teknolojiler

### Frontend
- **React 19** - UI framework
- **React Router 7** - Sayfa yönlendirme
- **Chart.js** - Grafik görselleştirme
- **Framer Motion** - Animasyonlar
- **Lucide React** - İkon seti
- **Vite** - Build tool

### Backend
- **Node.js** - Runtime
- **Express.js** - Web framework
- **MongoDB + Mongoose** - Veritabanı
- **OpenAI API** - GPT-4 entegrasyonu
- **JWT** - Authentication
- **Helmet** - Güvenlik başlıkları

### ML/AI
- **Naive Bayes Classifier** - Ruh hali sınıflandırma
- **Sentiment Analysis** - Türkçe duygu analizi

---

## 🚀 Kurulum

### Gereksinimler
- Node.js 18+
- MongoDB (opsiyonel, JSON fallback mevcut)
- OpenAI API anahtarı

### 1. Repoyu Klonla
```bash
git clone https://github.com/yourusername/flowmate.git
cd flowmate
```

### 2. Backend Kurulumu
```bash
cd backend
npm install
cp .env.example .env
# .env dosyasını düzenle (API anahtarlarını ekle)
```

### 3. Frontend Kurulumu
```bash
cd frontend
npm install
```

### 4. Ortam Değişkenleri

**Backend (.env)**
```env
PORT=4000
MONGODB_URI=mongodb://localhost:27017/flowmate
JWT_SECRET=your-secret-key
OPENAI_API_KEY=sk-your-openai-api-key
CORS_ORIGIN=http://localhost:5173
```

**Frontend (.env)**
```env
VITE_API_URL=http://localhost:4000
```

### 5. Uygulamayı Başlat

**Backend:**
```bash
cd backend
node server.pro.js
```

**Frontend:**
```bash
cd frontend
npm run dev
```

Uygulama `http://localhost:5175` adresinde çalışacaktır.

---

## 📖 Kullanım

1. **Kayıt/Giriş**: E-posta ve şifre ile hesap oluşturun
2. **Enerji Seviyesi**: 1-10 arası enerji seviyenizi seçin
3. **Ruh Hali**: Mevcut ruh halinizi belirtin (mutlu, üzgün, stresli, odaklı)
4. **Plan Oluştur**: ML analizi ve AI ile kişisel günlük plan alın
5. **Dashboard**: Haftalık mood ve enerji trendlerinizi takip edin
6. **Chatbot**: AI asistanla sohbet edin

---

## 📡 API Referansı

### Authentication
| Endpoint | Method | Açıklama |
|----------|--------|----------|
| `/api/auth/register` | POST | Yeni kullanıcı kaydı |
| `/api/auth/login` | POST | Kullanıcı girişi |
| `/api/auth/me` | GET | Mevcut kullanıcı bilgisi |

### Plan & Chat
| Endpoint | Method | Açıklama |
|----------|--------|----------|
| `/api/ai-plan` | POST | ML + AI destekli plan oluşturma |
| `/api/chat` | POST | Chatbot mesaj gönderme |
| `/api/sentiment` | POST | Duygu analizi |

### İstatistikler
| Endpoint | Method | Açıklama |
|----------|--------|----------|
| `/api/stats/weekly` | GET | Haftalık mood istatistikleri |
| `/api/stats/monthly` | GET | Aylık özet |
| `/api/stats/history` | GET | Plan geçmişi |

### Sistem
| Endpoint | Method | Açıklama |
|----------|--------|----------|
| `/api/health` | GET | Sağlık kontrolü |
| `/api/model-info` | GET | ML model bilgisi |

---

## 🤖 ML Model

### Naive Bayes Sınıflandırıcı

FlowMate, Türkçe metin için özel olarak eğitilmiş bir **Multinomial Naive Bayes** sınıflandırıcı kullanır.

#### Model Özellikleri
- **Sınıflar**: mutlu, mutsuz, nötr, üretken
- **Eğitim/Test Oranı**: 80/20
- **Laplace Smoothing**: α = 1
- **Performans**:
  - Accuracy: ~95%
  - F1-Score: ~0.95 (macro avg)

#### Hibrit Yaklaşım
1. **Direkt Eşleme**: UI chip seçimleri için (%95 güven)
2. **Naive Bayes ML**: Uzun metin girişleri için olasılıksal sınıflandırma

#### Örnek Kullanım
```javascript
import { classifyMood } from './ml-model.js';

const result = classifyMood("Bugün kendimi çok enerjik hissediyorum");
// { category: "mutlu", confidence: 0.87, ... }
```

---

## 📁 Proje Yapısı

```
flowmate/
├── backend/
│   ├── config/
│   │   └── database.js      # MongoDB bağlantısı
│   ├── middleware/
│   │   └── auth.js          # JWT authentication
│   ├── models/
│   │   ├── User.js          # Kullanıcı modeli
│   │   └── MoodLog.js       # Mood log modeli
│   ├── routes/
│   │   ├── auth.js          # Auth endpoints
│   │   └── stats.js         # İstatistik endpoints
│   ├── ml-model.js          # ML sınıflandırma
│   ├── naive-bayes-classifier.js  # Naive Bayes implementasyonu
│   ├── training-data.json   # Eğitim verisi
│   └── server.pro.js        # Ana sunucu
│
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   └── flowmate.js  # API client
│   │   ├── components/
│   │   │   ├── Navbar.jsx   # Navigasyon
│   │   │   ├── Chatbot.jsx  # AI chatbot
│   │   │   └── ...
│   │   ├── pages/
│   │   │   ├── LandingPage.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   └── Profile.jsx
│   │   ├── App.jsx          # Ana uygulama
│   │   └── main.jsx
│   └── package.json
│
└── README.md
```

---

## 🎓 Akademik Bilgi

Bu proje **Bitirme Projesi** olarak geliştirilmiştir.

### Kullanılan Akademik Kavramlar
- **Makine Öğrenmesi**: Naive Bayes sınıflandırma
- **Doğal Dil İşleme**: Türkçe sentiment analizi
- **Yapay Zeka**: LLM (GPT-4) entegrasyonu
- **Full-Stack Geliştirme**: React + Node.js + MongoDB

---

## 📄 Lisans

MIT License - Detaylar için [LICENSE](LICENSE) dosyasına bakın.

---

<p align="center">
  <strong>FlowMate</strong> ile günlerinizi daha verimli planlayın! 🚀
</p>
