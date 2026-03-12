/**
 * FlowMate Backend Server - Profesyonel Versiyon
 * 
 * Özellikler:
 * - MongoDB veritabanı entegrasyonu
 * - JWT kimlik doğrulama
 * - Rate limiting ve güvenlik
 * - Naive Bayes ML sınıflandırma
 * - OpenAI entegrasyonu
 */

import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import OpenAI from "openai";
import { GoogleGenerativeAI } from "@google/generative-ai";
import Sentiment from "sentiment";
import connectDB from "./config/database.js";
import authRoutes from "./routes/auth.js";
import statsRoutes from "./routes/stats.js";
import { classifyMood, generateMoodAwareAdvice, getModelEvaluation, getTimeOfDay } from "./ml-model.js";
import MoodLog from "./models/MoodLog.js";
import User from "./models/User.js";
import { authenticateToken } from "./middleware/auth.js";
import { validateCSRFToken, getCSRFToken } from "./middleware/csrfMiddleware.js";
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';

// Security middleware
import { csrfProtection, sanitizeInput, sanitizeMongoInput, setSecurityHeaders, getRateLimitKey } from "./middleware/security.js";

dotenv.config();

const app = express();

// ==========================================
// 🔒 GÜVENLİK MIDDLEWARE'LERİ
// ==========================================

// Helmet - HTTP güvenlik başlıkları
app.use(helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// CSRF protection - geçici olarak devre dışı
// app.use(csrfProtection);

// Custom security headers
app.use((req, res, next) => {
    setSecurityHeaders(res);
    next();
});

// Input sanitization middleware
app.use((req, res, next) => {
    if (req.body) {
        Object.keys(req.body).forEach(key => {
            req.body[key] = sanitizeInput(req.body[key]);
        });
    }
    next();
});

// CSRF validation middleware (state-changing işlemler için)
// Auth rotaları hariç tutulur (login/register CSRF olmadan çalışmalı)
app.use('/api', (req, res, next) => {
    if (req.path.startsWith('/auth')) return next();
    validateCSRFToken(req, res, next);
});

// CORS yapılandırması
app.use(cors({
    origin: process.env.CORS_ORIGIN || ['http://localhost:5173', 'http://localhost:5175'],
    credentials: true
}));

// Rate limiting - API abuse koruması
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 dakika
    max: 100, // IP başına max istek
    message: { error: 'Çok fazla istek gönderildi. Lütfen bekleyin.' },
    keyGenerator: getRateLimitKey,
    standardHeaders: true,
    legacyHeaders: false
});
app.use('/api', limiter);

// Body parser
app.use(express.json({ limit: '10kb' }));

// Request logger
app.use((req, res, next) => {
    console.log(`➡️ ${new Date().toISOString()} | ${req.method} ${req.url}`);
    next();
});

// ==========================================
// 📊 VERİTABANI BAĞLANTISI
// ==========================================

let dbConnected = false;

const initializeDatabase = async () => {
    const conn = await connectDB();
    dbConnected = conn !== null;
   console.log(`📊 Veritabanı durumu: ${dbConnected ? 'MongoDB' : 'JSON Fallback'}`);
};

initializeDatabase();

// ==========================================
// 🧠 SENTIMENT ANALİZİ
// ==========================================

const sentiment = new Sentiment();

// Türkçe duygu sözlüğü
const turkishLexicon = {
    // Pozitif kelimeler
    "mutlu": 3, "mutluyum": 3, "harika": 4, "süper": 4, "mükemmel": 5,
    "güzel": 2, "iyi": 2, "iyiyim": 2, "sevinçli": 3, "neşeli": 3,
    "enerjik": 3, "heyecanlı": 3, "umutlu": 3, "rahat": 2, "huzurlu": 3,
    "keyifli": 3, "şanslı": 2, "başarılı": 3, "gurur": 3, "mutluluk": 4,
    // Negatif kelimeler
    "üzgün": -3, "mutsuz": -3, "kötü": -2, "kötüyüm": -2, "yorgun": -2,
    "stresli": -3, "endişeli": -2, "kaygılı": -2, "sinirli": -3, "kızgın": -3,
    "bunalmış": -3, "bıkkın": -2, "umutsuz": -4, "korkutucu": -3, "berbat": -4,
    "fena": -2, "fenayım": -2, "hasta": -2, "hastayım": -2
};

sentiment.registerLanguage('tr', { labels: turkishLexicon });

// ==========================================
// 🔑 AI İSTEMCİLERİ (OpenAI / Gemini)
// ==========================================

let openaiClient = null;
let geminiModel = null;
let aiProvider = 'none';

// OpenAI başlatma
if (process.env.OPENAI_API_KEY) {
    try {
        openaiClient = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
        aiProvider = 'openai';
        console.log('✅ OpenAI istemcisi başlatıldı');
    } catch (e) {
        console.error('❌ OpenAI başlatılamadı:', e.message);
    }
}

// Gemini başlatma (OpenAI yoksa veya hata verirse)
if (process.env.GEMINI_API_KEY && (!openaiClient || aiProvider === 'none')) {
    try {
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        geminiModel = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
        aiProvider = 'gemini';
        console.log('✅ Gemini AI istemcisi başlatıldı');
    } catch (e) {
        console.error('❌ Gemini AI başlatılamadı:', e.message);
    }
}

console.log(`🤖 Aktif AI Sağlayıcı: ${aiProvider.toUpperCase()}`);

/**
 * Ortak AI Yanıt Fonksiyonu
 */
async function generateAIResponse(prompt) {
    if (aiProvider === 'openai' && openaiClient) {
        const response = await openaiClient.chat.completions.create({
            model: "gpt-4o-mini",
            messages: [{ role: "user", content: prompt }]
        });
        return response.choices[0].message.content;
    } else if (aiProvider === 'gemini' && geminiModel) {
        const result = await geminiModel.generateContent(prompt);
        return result.response.text();
    } else {
        throw new Error("Aktif AI sağlayıcı bulunamadı. Lütfen .env dosyasını kontrol edin.");
    }
}

/**
 * Kullanıcı bağlam bilgilerini prompt string'e çevir
 */
function buildContextBlock(ctx = {}) {
    const lines = [];
    if (ctx.sleepHours != null) {
        const quality = ctx.sleepHours <= 5 ? 'yetersiz — dinlenme odaklı plan yap' : ctx.sleepHours <= 7 ? 'normal' : 'iyi — yoğun plan yapılabilir';
        lines.push(`Uyku süresi: ${ctx.sleepHours} saat (${quality})`);
    }
    if (ctx.wakeTime) lines.push(`Uyanma saati: ${ctx.wakeTime}`);
    if (ctx.sleepTime) lines.push(`Uyuma saati: ${ctx.sleepTime}`);
    if (ctx.goals) lines.push(`Günlük hedefler: ${ctx.goals}`);
    if (ctx.workSchedule) lines.push(`İş/okul saatleri: ${ctx.workSchedule.start} - ${ctx.workSchedule.end}`);
    return lines.length > 0 ? '\nKullanıcı bağlamı:\n' + lines.join('\n') : '';
}

function buildEnhancedPrompt(energy, mood, moodClassification, adviceResult, ctx = {}) {
    const contextBlock = buildContextBlock(ctx);
    const wakeTime = ctx.wakeTime || '07:00';
    const sleepTimePlan = ctx.sleepTime || '23:00';

    return `Sen FlowMate'in akıllı günlük planlayıcısısın. Kullanıcının durumu:
Enerji seviyesi: ${energy}/10
Ruh hali: ${mood}
Ruh hali kategorisi (Naive Bayes ML): ${moodClassification.category}
Güven oranı: %${Math.round(moodClassification.confidence * 100)}
Zaman dilimi: ${adviceResult.timeOfDay}
ML tavsiyesi: ${adviceResult.advice}${contextBlock}

KURALLAR:
1. Planı ${wakeTime} ile ${sleepTimePlan} arasında oluştur
2. ${ctx.workSchedule ? `İş/okul saatlerini (${ctx.workSchedule.start}-${ctx.workSchedule.end}) sabitle, bu saatlerde iş/okul aktivitesi yaz` : 'Esnek program — kullanıcının tercihi'}
3. ${ctx.sleepHours != null && ctx.sleepHours < 6 ? 'Uyku yetersiz — dinlenme ve kısa molalar ekle, yoğun aktivitelerden kaçın' : 'Normal/iyi uyku — dengeli program'}
4. ${ctx.goals ? `Kullanıcının hedeflerini plana entegre et: ${ctx.goals}` : 'Genel verimlilik odaklı plan'}
5. Her aktiviteye somut adımlar, süre ve beklenen çıktı ekle
6. 30-60 dakikalık zaman blokları kullan
7. Motivasyon veren, samimi bir dil kullan`;
}

async function translateToEnglish(text) {
    const prompt = `Translate the following Turkish plan to English while keeping emojis, headings, and structure intact. Return only the translated text.\n\n${text}`;
    const translated = await generateAIResponse(prompt);
    return translated;
}

async function generateStructuredPlan(energy, moodClassification, ctx = {}) {
    try {
        if (!geminiModel) return null;
        const wakeTime = ctx.wakeTime || '07:00';
        const sleepTimePlan = ctx.sleepTime || '23:00';
        const morningRange = `${wakeTime}-12:00`;
        const afternoonRange = '12:00-17:00';
        const eveningRange = `17:00-${sleepTimePlan}`;
        const contextHint = ctx.goals ? `\nKullanıcının hedefleri: ${ctx.goals}. Bunları aktivitelere entegre et.` : '';
        const workHint = ctx.workSchedule ? `\nİş/okul saatleri: ${ctx.workSchedule.start}-${ctx.workSchedule.end}. Bu saatler iş/okul bloğu olarak ayarla.` : '';
        const sleepHint = ctx.sleepHours != null ? `\nUyku: ${ctx.sleepHours} saat.${ctx.sleepHours < 6 ? ' Yetersiz uyku — dinlenme odaklı aktiviteler ekle.' : ''}` : '';

        const schemaPrompt = `
Bir günlük plan JSON'u üret. SADECE JSON döndür.

Kurallar: Türkçe yaz. Her bölümde 3-4 aktivite. Enerji ${energy <= 3 ? 'düşük(hafif aktiviteler)' : energy <= 6 ? 'orta(dengeli)' : 'yüksek(yoğun)'}.
Ruh hali kategorisi: ${moodClassification.category}. Güven: %${Math.round(moodClassification.confidence * 100)}.
Kategori: wellness|productivity|social|fitness|nutrition|learning|creativity|rest. priority: high|medium|low.
Aktivite açıklaması 2-3 cümle ve anlaşılır olmalı. Her aktivite için rationale, howTo (3-5 madde), expectedOutcome alanlarını da doldur.${contextHint}${workHint}${sleepHint}
Planı ${wakeTime} - ${sleepTimePlan} arasında oluştur. 30-60dk zaman blokları kullan.

JSON şeması:
{"summary":{"title":"...","subtitle":"...","motivationQuote":"...","quoteAuthor":"...","focusArea":"..."},"sections":[{"id":"morning","title":"SABAH","emoji":"🌅","timeRange":"${morningRange}","description":"...","activities":[{"time":"${wakeTime}","duration":"30dk","title":"...","description":"...","emoji":"🧘","priority":"high","category":"wellness","tip":"...","energyImpact":"+2","rationale":"...","howTo":["...","...","..."],"expectedOutcome":"..."}]},{"id":"afternoon","title":"ÖĞLE","emoji":"☀️","timeRange":"${afternoonRange}","description":"...","activities":[...]},{"id":"evening","title":"AKŞAM","emoji":"🌆","timeRange":"${eveningRange}","description":"...","activities":[...]}],"dailyTips":[{"emoji":"💧","title":"...","text":"..."}],"nutritionAdvice":{"breakfast":"...","lunch":"...","dinner":"...","snacks":"...","hydration":"..."},"eveningReflection":{"question":"...","gratitude":"...","tomorrowPrep":"..."}}
`;
        const result = await geminiModel.generateContent(schemaPrompt);
        const rawText = result.response.text() || "";
        let jsonStr = rawText.trim();
        if (jsonStr.startsWith('```')) {
            jsonStr = jsonStr.replace(/^```(?:json)?\s*/, '').replace(/\s*```$/, '');
        }
        const planData = JSON.parse(jsonStr);
        return { data: planData, jsonText: JSON.stringify(planData) };
    } catch {
        return null;
    }
}

async function generateStructuredPlanEN(energy, moodClassification, ctx = {}) {
    try {
        if (!geminiModel) return null;
        const wakeTime = ctx.wakeTime || '07:00';
        const sleepTimePlan = ctx.sleepTime || '23:00';
        const morningRange = `${wakeTime}-12:00`;
        const afternoonRange = '12:00-17:00';
        const eveningRange = `17:00-${sleepTimePlan}`;
        const contextHint = ctx.goals ? `\nUser's goals: ${ctx.goals}. Integrate these into activities.` : '';
        const workHint = ctx.workSchedule ? `\nWork/school hours: ${ctx.workSchedule.start}-${ctx.workSchedule.end}. Block these as work time.` : '';
        const sleepHint = ctx.sleepHours != null ? `\nSleep: ${ctx.sleepHours} hours.${ctx.sleepHours < 6 ? ' Insufficient sleep — add recovery activities.' : ''}` : '';

        const schemaPrompt = `
Create a daily plan JSON. Return ONLY JSON.

Rules: Write in English. 3-4 activities per section. Energy is ${energy <= 3 ? 'low (restorative)' : energy <= 6 ? 'medium (balanced)' : 'high (intense)'}.
Mood category: ${moodClassification.category}. Confidence: %${Math.round(moodClassification.confidence * 100)}.
Categories: wellness|productivity|social|fitness|nutrition|learning|creativity|rest. priority: high|medium|low.
Activity description must be 2-3 sentences and clear. Include rationale, howTo (3-5 items) and expectedOutcome for every activity.${contextHint}${workHint}${sleepHint}
Create plan between ${wakeTime} - ${sleepTimePlan}. Use 30-60min time blocks.

JSON schema:
{"summary":{"title":"...","subtitle":"...","motivationQuote":"...","quoteAuthor":"...","focusArea":"..."},"sections":[{"id":"morning","title":"MORNING","emoji":"🌅","timeRange":"${morningRange}","description":"...","activities":[{"time":"${wakeTime}","duration":"30min","title":"...","description":"...","emoji":"🧘","priority":"high","category":"wellness","tip":"...","energyImpact":"+2","rationale":"...","howTo":["...","...","..."],"expectedOutcome":"..."}]},{"id":"afternoon","title":"AFTERNOON","emoji":"☀️","timeRange":"${afternoonRange}","description":"...","activities":[...]},{"id":"evening","title":"EVENING","emoji":"🌆","timeRange":"${eveningRange}","description":"...","activities":[...]}],"dailyTips":[{"emoji":"💧","title":"...","text":"..."}],"nutritionAdvice":{"breakfast":"...","lunch":"...","dinner":"...","snacks":"...","hydration":"..."},"eveningReflection":{"question":"...","gratitude":"...","tomorrowPrep":"..."}}
`;
        const result = await geminiModel.generateContent(schemaPrompt);
        const rawText = result.response.text() || "";
        let jsonStr = rawText.trim();
        if (jsonStr.startsWith('```')) {
            jsonStr = jsonStr.replace(/^```(?:json)?\s*/, '').replace(/\s*```$/, '');
        }
        const planData = JSON.parse(jsonStr);
        return { data: planData, jsonText: JSON.stringify(planData) };
    } catch {
        return null;
    }
}

function enrichStructured(structuredData, energy, moodCategory, lang) {
    if (!structuredData || !structuredData.sections) return structuredData;
    const high = energy >= 7;
    const mid = energy >= 4 && energy < 7;
    const low = energy < 4;
    const rTR = high ? 'Yüksek enerjiyle en önemli işe odaklanmak verimi artırır.' : mid ? 'Dengeli enerji ile sürdürülebilir ilerleme sağlanır.' : 'Düşük enerjiyle kısa ve net görevler motivasyonu korur.';
    const rEN = high ? 'High energy helps focus on the most important work.' : mid ? 'Balanced energy supports sustainable progress.' : 'Low energy works best with short, clear tasks.';
    const outTR = 'Somut ilerleme ve net çıktı';
    const outEN = 'Tangible progress and a clear deliverable';
    const rationaleText = lang === 'en' ? rEN : rTR;
    const expectedText = lang === 'en' ? outEN : outTR;
    const buildHowTo = (time, category) => {
        const h = parseInt(time.split(':')[0]);
        const en = lang === 'en';
        const eHigh = high;
        const eMid = mid;
        const eLow = low;
        if (h >= 8 && h <= 10) {
            return en ? ['Define one clear outcome', 'Prepare workspace and tools', 'Start a 45–60 min focus block', 'Take a 5 min mobility break'] : ['Tek bir net çıktı tanımla', 'Çalışma alanı ve araçları hazırla', '45–60 dk odak bloğu başlat', '5 dk hareket molası ver'];
        }
        if (h === 11) {
            return en ? ['Review progress so far', 'Capture blockers in notes', 'Plan next micro-step', 'Hydrate'] : ['Şu ana kadarki ilerlemeyi gözden geçir', 'Engelleri not et', 'Bir sonraki mikro-adımı planla', 'Su iç'];
        }
        if (h === 12 || h === 13) {
            return en ? ['Choose a balanced plate', 'Eat mindfully without screens', 'Take a 10 min walk', 'Plan the next focus block'] : ['Dengeli bir tabak seç', 'Ekransız farkındalıkla ye', '10 dk yürüyüş yap', 'Bir sonraki odak bloğunu planla'];
        }
        if (h >= 14 && h <= 16) {
            return en ? ['Silence notifications', 'Break task into 3–5 steps', 'Run 2×25 min Pomodoro', 'Log a quick summary'] : ['Bildirimleri kapat', 'Görevi 3–5 adıma böl', '2×25 dk Pomodoro uygula', 'Kısa özet notu al'];
        }
        if (h === 17) {
            return en ? ['Wrap up open items', 'Prioritize 3 tasks for evening', 'Send pending messages', 'Tidy workspace'] : ['Açık işleri toparla', 'Akşam için 3 görevi önceliklendir', 'Bekleyen mesajları gönder', 'Çalışma alanını düzenle'];
        }
        if (h === 18) {
            return eHigh ? (en ? ['Warm up 5 min', 'Do 20–30 min cardio', 'Stretch 5 min', 'Track session'] : ['5 dk ısın', '20–30 dk kardiyo yap', '5 dk esneme', 'Seansı kaydet']) : (en ? ['Pick a creative hobby', 'Set a 25 min playful session', 'Minimize distractions', 'Share a small outcome'] : ['Yaratıcı bir hobi seç', '25 dk keyifli oturum ayarla', 'Dikkat dağıtıcıları azalt', 'Küçük bir çıktı paylaş']);
        }
        if (h === 19) {
            return en ? ['Compose a balanced dinner plate', 'Eat slowly', 'Avoid screens', 'Prepare water/tea'] : ['Dengeli akşam yemeği hazırla', 'Yavaşça ye', 'Ekranlardan uzak kal', 'Su/çay hazırla'];
        }
        if (h === 20) {
            return eHigh ? (en ? ['Select one learning topic', 'Take notes in outline form', 'Apply a small exercise', 'Summarize key takeaways'] : ['Tek bir öğrenme konusu seç', 'Ana hatlarla not al', 'Küçük bir alıştırma yap', 'Öğrendiklerini özetle']) : (en ? ['List 3 admin tasks', 'Timebox 20 min', 'Batch similar items', 'Close or defer'] : ['3 idari işi listele', '20 dk zaman kutusu belirle', 'Benzerleri grupla', 'Kapat veya ertele']);
        }
        if (h === 21) {
            return moodCategory === 'mutlu' ? (en ? ['Choose a shared activity', 'Keep devices aside', 'Be present and listen', 'Capture a memory'] : ['Paylaşımlı bir etkinlik seç', 'Cihazları kenara koy', 'Anda kal ve dinle', 'Bir anı kaydet']) : (en ? ['Pick a soothing hobby', 'Start a 25 min session', 'Low light and calm music', 'Note one pleasant moment'] : ['Rahatlatıcı bir hobi seç', '25 dk oturum başlat', 'Loş ışık ve sakin müzik', 'Bir hoş anı not al']);
        }
        if (h === 22) {
            return en ? ['Turn off blue light', '10 min breathing or meditation', 'Write 3 gratitudes', 'Plan 3 priorities for tomorrow'] : ['Mavi ışığı kapat', '10 dk nefes/meditasyon', '3 minnettarlık yaz', 'Yarın için 3 öncelik planla'];
        }
        if (h === 23) {
            return en ? ['Review the day outcomes', 'Note lessons and blockers', 'Prepare clothes/tools', 'Set wake-up plan'] : ['Günün çıktıları gözden geçir', 'Dersleri ve engelleri yaz', 'Kıyafet/araçları hazırla', 'Uyanma planını belirle'];
        }
        if (h === 0) {
            return en ? ['Lower room temperature slightly', 'Darken the room', 'No screens 30 min before', 'Sleep at consistent time'] : ['Oda sıcaklığını biraz düşür', 'Odayı karart', 'Uykudan 30 dk önce ekran yok', 'Tutarlı saatte uyu'];
        }
        return en ? ['Set a 30–45 min timer', 'Silence notifications', 'Break into steps', 'Do a short review after'] : ['Zamanlayıcıyı 30–45 dk ayarla', 'Bildirimleri kapat', 'Görevi adımlara böl', 'Bitiş sonrası kısa değerlendirme'];
    };
    structuredData.sections = structuredData.sections.map(sec => {
        const activities = (sec.activities || []).map(act => {
            return {
                ...act,
                description: act.description || (lang === 'en'
                    ? 'Focused session with a clear target and small steps.'
                    : 'Net hedef ve küçük adımlarla odaklı çalışma.'),
                rationale: act.rationale || rationaleText,
                howTo: buildHowTo(act.time || '00:00', act.category),
                expectedOutcome: act.expectedOutcome || expectedText
            };
        });
        return { ...sec, activities };
    });
    return structuredData;
}

function generateStructuredFallback(energy, moodCategory, adviceResult) {
    const hour = new Date().getHours();
    const schedule = generateSchedule(hour, energy, moodCategory, {
        work: ['Odaklı çalışma', 'Öncelikli görev', 'Proje ilerletme'],
        break: ['Kısa mola', 'Meditasyon', 'Yürüyüş']
    });
    const toAct = (line) => {
        const m = line.match(/^\s*(\d{2}:\d{2})\s*│\s*(.+)$/);
        if (!m) return null;
        const time = m[1];
        const text = m[2];
        const em = (text.match(/^([^\s]+)/) || [null, ''])[1];
        const title = text.replace(/^([^\s]+)\s*/, '');
        const rationale = energy >= 7 ? 'Yüksek enerjiyle en önemli işe odaklanmak günün verimini artırır.' :
            energy >= 4 ? 'Dengeli enerji ile sürdürülebilir ilerleme sağlanır.' :
                'Düşük enerjiyle kısa ve net görevler motivasyonu korur.';
        const howTo = [];
        const expectedOutcome = 'Belirlenen hedefte somut ilerleme ve net çıktı';
        return { time, duration: '30dk', title, description: `${title} üzerine odaklı çalışma. Net hedef belirleyerek küçük adımlarla ilerle.`, emoji: em || '✨', priority: 'medium', category: 'productivity', tip: 'Kısa odak', energyImpact: energy >= 7 ? '+2' : energy >= 4 ? '+1' : '0', rationale, howTo, expectedOutcome };
    };
    const activities = schedule.map(toAct).filter(Boolean);
    const splitByTime = (start, end) => activities.filter(a => {
        const h = parseInt(a.time.split(':')[0]);
        const hh = (end === 24 && h === 0) ? 24 : h;
        return hh >= start && (end === 24 ? hh <= end : hh < end);
    });
    return {
        summary: {
            title: moodCategory === 'üretken' ? 'Maksimum Verimlilik Planı' : moodCategory === 'mutlu' ? 'Pozitif Enerji Planı' : 'Günlük Plan',
            subtitle: `Enerji: ${energy}/10`,
            motivationQuote: 'Tutarlılık başarıyı getirir.',
            quoteAuthor: 'FlowMate',
            focusArea: moodCategory === 'üretken' ? 'Deep Work' : 'Dengeli Üretkenlik'
        },
        sections: [
            { id: 'morning', title: 'SABAH', emoji: '🌅', timeRange: '08:00-12:00', description: 'Güne hazırlık ve odak', activities: splitByTime(8, 12) },
            { id: 'afternoon', title: 'ÖĞLE', emoji: '☀️', timeRange: '12:00-17:00', description: 'İlerleme ve iş birliği', activities: splitByTime(12, 17) },
            { id: 'evening', title: 'AKŞAM', emoji: '🌆', timeRange: '17:00-00:00', description: 'Değerlendirme ve hazırlık', activities: splitByTime(17, 24) }
        ],
        dailyTips: [
            { emoji: '💧', title: 'Su İç', text: 'Her saat başı su içmeyi hatırla.' },
            { emoji: '☕', title: 'Akıllı Kafein', text: 'Öğleden sonra kafeini sınırlı tüket.' }
        ],
        nutritionAdvice: {
            breakfast: 'Protein ağırlıklı kahvaltı yap.',
            lunch: 'Hafif ve dengeli öğle yemeği.',
            dinner: 'Akşam hafif öğün tercih et.',
            snacks: 'Meyve ve kuruyemiş iyi seçenekler.',
            hydration: 'Gün boyu su tüketimini artır.'
        },
        eveningReflection: {
            question: 'Bugün ne öğrendim?',
            gratitude: 'Minnettar olduğun 3 şeyi yaz.',
            tomorrowPrep: 'Yarın için 3 öncelik belirle.'
        }
    };
}

function generateStructuredFallbackEN(energy, moodCategory, adviceResult) {
    const hour = new Date().getHours();
    const schedule = generateScheduleEN(hour, energy, moodCategory, {
        work: ['Focused work', 'Priority task', 'Advance project'],
        break: ['Short break', 'Meditation', 'Walk']
    });
    const toAct = (line) => {
        const m = line.match(/^\s*(\d{2}:\d{2})\s*│\s*(.+)$/);
        if (!m) return null;
        const time = m[1];
        const text = m[2];
        const em = (text.match(/^([^\s]+)/) || [null, ''])[1];
        const title = text.replace(/^([^\s]+)\s*/, '');
        const rationale = energy >= 7 ? 'High energy enables progress on the most important task.' :
            energy >= 4 ? 'Balanced energy supports sustainable progress.' :
                'Low energy requires short, clear tasks to maintain momentum.';
        const howTo = [];
        const expectedOutcome = 'Tangible progress and a clear deliverable on the chosen task';
        return { time, duration: '30min', title, description: `Focused work on ${title}. Define a clear outcome and progress via small steps.`, emoji: em || '✨', priority: 'medium', category: 'productivity', tip: 'Short focus', energyImpact: energy >= 7 ? '+2' : energy >= 4 ? '+1' : '0', rationale, howTo, expectedOutcome };
    };
    const activities = schedule.map(toAct).filter(Boolean);
    const splitByTime = (start, end) => activities.filter(a => {
        const h = parseInt(a.time.split(':')[0]);
        const hh = (end === 24 && h === 0) ? 24 : h;
        return hh >= start && (end === 24 ? hh <= end : hh < end);
    });
    return {
        summary: {
            title: moodCategory === 'üretken' ? 'Maximum Productivity Plan' : moodCategory === 'mutlu' ? 'Positive Energy Plan' : 'Daily Plan',
            subtitle: `Energy: ${energy}/10`,
            motivationQuote: 'Consistency creates success.',
            quoteAuthor: 'FlowMate',
            focusArea: moodCategory === 'üretken' ? 'Deep Work' : 'Balanced Productivity'
        },
        sections: [
            { id: 'morning', title: 'MORNING', emoji: '🌅', timeRange: '08:00-12:00', description: 'Prepare and focus for the day', activities: splitByTime(8, 12) },
            { id: 'afternoon', title: 'AFTERNOON', emoji: '☀️', timeRange: '12:00-17:00', description: 'Progress and collaboration', activities: splitByTime(12, 17) },
            { id: 'evening', title: 'EVENING', emoji: '🌆', timeRange: '17:00-00:00', description: 'Review and preparation', activities: splitByTime(17, 24) }
        ],
        dailyTips: [
            { emoji: '💧', title: 'Hydrate', text: 'Remember to drink water every hour.' },
            { emoji: '☕', title: 'Smart Caffeine', text: 'Limit afternoon caffeine intake.' }
        ],
        nutritionAdvice: {
            breakfast: 'Choose a protein-rich breakfast.',
            lunch: 'Light and balanced lunch.',
            dinner: 'Prefer a light dinner.',
            snacks: 'Fruits and nuts are great choices.',
            hydration: 'Increase water intake throughout the day.'
        },
        eveningReflection: {
            question: 'What did I learn today?',
            gratitude: 'Write 3 things you are grateful for.',
            tomorrowPrep: 'Define 3 priorities for tomorrow.'
        }
    };
}

// ==========================================
// 🛣️ ROTALAR
// ==========================================

// Auth rotaları
app.use("/api/auth", authRoutes);

// İstatistik rotaları (korumalı)
app.use("/api/stats", authenticateToken, statsRoutes);

// Eski rotalar için uyumluluk
app.use("/auth", authRoutes);

// ==========================================
// 📋 ANA API ENDPOINTLERI
// ==========================================

/**
 * Input doğrulama
 */
function validateInputs(energy, mood) {
    if (!energy || !mood) {
        return { error: "Enerji ve ruh hali gereklidir." };
    }
    const energyNum = parseInt(energy);
    if (isNaN(energyNum) || energyNum < 1 || energyNum > 10) {
        return { error: "Enerji 1-10 arasında olmalıdır." };
    }
    return null;
}

/**
 * Tekil plan oluşturma mantığını birleştirir
 * Auth varsa /api/ai-plan akışını, yoksa /ai-plan (legacy) akışını uygular
 */
async function buildUnifiedPlanResponse(energy, mood, reqUser, ctx = {}) {
    const validationError = validateInputs(energy, mood);
    if (validationError) return { status: 400, body: validationError };

    const moodClassification = classifyMood(mood);
    const adviceResult = generateMoodAwareAdvice(moodClassification.category, parseInt(energy));

    // Authenticated pipeline (same as /api/ai-plan)
    if (reqUser) {
        const prompt = buildEnhancedPrompt(energy, mood, moodClassification, adviceResult, ctx);

        const planText = await generateAIResponse(prompt);
        const plan_tr = planText || "Bugün için öneri bulunamadı.";

        let structured = await generateStructuredPlan(parseInt(energy), moodClassification, ctx);
        if (!structured) {
            structured = { data: generateStructuredFallback(parseInt(energy), moodClassification.category, adviceResult) };
        }
        let plan_en = null;
        try { plan_en = await translateToEnglish(plan_tr); } catch { plan_en = null; }
        if (!plan_en) {
            plan_en = generateFallbackPlanEN(parseInt(energy), moodClassification.category, adviceResult);
        }
        let structured_en = await generateStructuredPlanEN(parseInt(energy), moodClassification, ctx);
        if (!structured_en) {
            structured_en = { data: generateStructuredFallbackEN(parseInt(energy), moodClassification.category, adviceResult) };
        }
        let mlAdviceEn = null;
        try { mlAdviceEn = await generateAIResponse(`Translate to English: ${adviceResult.advice}`); } catch { mlAdviceEn = null; }

        const enriched_tr = structured?.data ? enrichStructured(structured.data, parseInt(energy), moodClassification.category, 'tr') : null;
        const enriched_en = structured_en?.data ? enrichStructured(structured_en.data, parseInt(energy), moodClassification.category, 'en') : null;

        return {
            status: 200,
            body: {
                plan: plan_tr,
                plan_tr: plan_tr,
                plan_en: plan_en,
                plan_structured: enriched_tr,
                plan_structured_en: enriched_en,
                ml_analysis: {
                    mood_category: moodClassification.category,
                    confidence: moodClassification.confidence,
                    probabilities: moodClassification.probabilities,
                    ml_advice: adviceResult.advice,
                    ml_advice_en: mlAdviceEn,
                    time_of_day: adviceResult.timeOfDay,
                    model_type: moodClassification.modelType,
                    model_accuracy: moodClassification.modelAccuracy
                }
            }
        };
    }

    // Legacy pipeline (same as /ai-plan)
    let plan;
    let usedFallback = false;
    try {
        const prompt = buildEnhancedPrompt(energy, mood, moodClassification, adviceResult, ctx);
        const planText = await generateAIResponse(prompt);
        plan = planText || null;
    } catch {
        usedFallback = true;
    }
    if (!plan || usedFallback) {
        plan = generateFallbackPlan(parseInt(energy), moodClassification.category, adviceResult);
    }
    const plan_tr = plan;
    let structured = await generateStructuredPlan(parseInt(energy), moodClassification, ctx);
    if (!structured) {
        structured = { data: generateStructuredFallback(parseInt(energy), moodClassification.category, adviceResult) };
    }
    let plan_en = null;
    try { plan_en = await translateToEnglish(plan_tr); } catch { plan_en = null; }
    if (!plan_en) {
        plan_en = generateFallbackPlanEN(parseInt(energy), moodClassification.category, adviceResult);
    }
    let structured_en = await generateStructuredPlanEN(parseInt(energy), moodClassification, ctx);
    if (!structured_en) {
        structured_en = { data: generateStructuredFallbackEN(parseInt(energy), moodClassification.category, adviceResult) };
    }
    let mlAdviceEn = null;
    try { mlAdviceEn = await generateAIResponse(`Translate to English: ${adviceResult.advice}`); } catch { mlAdviceEn = null; }

    const enriched_tr2 = structured?.data ? enrichStructured(structured.data, parseInt(energy), moodClassification.category, 'tr') : null;
    const enriched_en2 = structured_en?.data ? enrichStructured(structured_en.data, parseInt(energy), moodClassification.category, 'en') : null;
    return {
        status: 200,
        body: {
            plan: plan_tr,
            plan_tr: plan_tr,
            plan_en: plan_en,
            plan_structured: enriched_tr2,
            plan_structured_en: enriched_en2,
            ml_analysis: {
                mood_category: moodClassification.category,
                confidence: moodClassification.confidence,
                probabilities: moodClassification.probabilities,
                ml_advice: adviceResult.advice,
                ml_advice_en: mlAdviceEn,
                time_of_day: adviceResult.timeOfDay,
                model_type: moodClassification.modelType,
                model_accuracy: moodClassification.modelAccuracy,
                fallback_used: usedFallback
            }
        }
    };
}
function formatDetailedFromStructured(structured, ml) {
    if (!structured || !structured.sections) return '';
    const cleanse = (t) => String(t || '').trim();
    const lines = [];
    lines.push('📋 DETAYLI PROGRAM');
    (structured.sections || []).forEach((sec) => {
        const st = cleanse(sec.title);
        const se = cleanse(sec.emoji || '');
        lines.push(`${se ? se + ' ' : ''}${st}`);
        (sec.activities || []).forEach((a) => {
            const time = cleanse(a.time);
            const title = cleanse(a.title);
            const emoji = cleanse(a.emoji || '');
            const desc = cleanse(a.description || '');
            const outcome = cleanse(a.expectedOutcome || '');
            const how = Array.isArray(a.howTo) ? a.howTo.slice(0, 4).map((h) => `- ${cleanse(h)}`) : [];
            lines.push(`${time ? time + ' • ' : ''}${emoji ? emoji + ' ' : ''}${title}`);
            if (desc) lines.push(`Açıklama: ${desc}`);
            if (how.length) {
                lines.push('Görevler:');
                how.forEach((h) => lines.push(h));
            }
            if (outcome) lines.push(`Beklenen: ${outcome}`);
            lines.push('');
        });
        lines.push('');
    });
    if (ml?.ml_advice) {
        lines.push('💡 ML Tavsiyesi');
        lines.push(cleanse(ml.ml_advice));
    }
    return lines.join('\n');
}
/**
 * POST /api/ai-plan
 * AI destekli günlük plan oluşturma
 */
app.post("/api/ai-plan", authenticateToken, async (req, res) => {
    try {
        const { energy, mood, sleepHours, wakeTime, sleepTime, goals, workSchedule } = req.body;
        const ctx = { sleepHours, wakeTime, sleepTime, goals, workSchedule };
        const validationError = validateInputs(energy, mood);
        if (validationError) return res.status(400).json(validationError);

        // ML ile ruh hali sınıflandırma
        const moodClassification = classifyMood(mood);
        const adviceResult = generateMoodAwareAdvice(moodClassification.category, parseInt(energy));

        const prompt = buildEnhancedPrompt(energy, mood, moodClassification, adviceResult, ctx);

        const planText = await generateAIResponse(prompt);
        const plan_tr = planText || "Bugün için öneri bulunamadı.";
        let structured = await generateStructuredPlan(parseInt(energy), moodClassification, ctx);
        if (!structured) {
            structured = { data: generateStructuredFallback(parseInt(energy), moodClassification.category, adviceResult) };
        }
        let plan_en = null;
        try {
            plan_en = await translateToEnglish(plan_tr);
        } catch (e) {
            plan_en = null;
        }
        if (!plan_en) {
            plan_en = generateFallbackPlanEN(parseInt(energy), moodClassification.category, adviceResult);
        }
        let structured_en = await generateStructuredPlanEN(parseInt(energy), moodClassification, ctx);
        if (!structured) {
            structured = { data: generateStructuredFallback(parseInt(energy), moodClassification.category, adviceResult) };
        }
        if (!structured_en) {
            structured_en = { data: generateStructuredFallbackEN(parseInt(energy), moodClassification.category, adviceResult) };
        }
        let mlAdviceEn = null;
        try {
            mlAdviceEn = await generateAIResponse(`Translate to English: ${adviceResult.advice}`);
        } catch { mlAdviceEn = null; }

        // Mood log kaydet (MongoDB varsa)
        if (dbConnected && req.user) {
            try {
                const moodLog = new MoodLog({
                    userId: req.user.id,
                    energy: parseInt(energy),
                    mood,
                    moodCategory: moodClassification.category,
                    confidence: moodClassification.confidence,
                    plan: plan_tr,
                    mlAnalysis: {
                        category: moodClassification.category,
                        confidence: moodClassification.confidence,
                        advice: adviceResult.advice,
                        modelType: moodClassification.modelType
                    },
                    timeOfDay: adviceResult.timeOfDay
                });
                await moodLog.save();

                // Kullanıcı istatistiklerini güncelle
                await User.findByIdAndUpdate(req.user.id, {
                    $inc: { 'stats.totalPlans': 1, 'stats.totalMoodLogs': 1 },
                    $set: { 'stats.lastActiveDate': new Date() }
                });
            } catch (logError) {
                console.error('MoodLog kayıt hatası:', logError);
            }
        }

        const enriched_tr = structured?.data ? enrichStructured(structured.data, parseInt(energy), moodClassification.category, 'tr') : null;
        const enriched_en = structured_en?.data ? enrichStructured(structured_en.data, parseInt(energy), moodClassification.category, 'en') : null;
        return res.json({
            plan: plan_tr,
            plan_tr: plan_tr,
            plan_en: plan_en,
            plan_structured: enriched_tr,
            plan_structured_en: enriched_en,
            ml_analysis: {
                mood_category: moodClassification.category,
                confidence: moodClassification.confidence,
                probabilities: moodClassification.probabilities,
                ml_advice: adviceResult.advice,
                ml_advice_en: mlAdviceEn,
                time_of_day: adviceResult.timeOfDay,
                model_type: moodClassification.modelType,
                model_accuracy: moodClassification.modelAccuracy
            }
        });
    } catch (err) {
        console.error("AI Plan hatası:", err);
        return res.status(500).json({ error: "Plan oluşturulurken bir hata meydana geldi." });
    }
});

// Eski endpoint uyumluluğu
app.post("/ai-plan", async (req, res) => {
    try {
        const { energy, mood, sleepHours, wakeTime, sleepTime, goals, workSchedule } = req.body;
        const ctx = { sleepHours, wakeTime, sleepTime, goals, workSchedule };
        const validationError = validateInputs(energy, mood);
        if (validationError) return res.status(400).json(validationError);

        const moodClassification = classifyMood(mood);
        const adviceResult = generateMoodAwareAdvice(moodClassification.category, parseInt(energy));

        let plan;
        let usedFallback = false;

        try {
            const prompt = buildEnhancedPrompt(energy, mood, moodClassification, adviceResult, ctx);

            const planText = await generateAIResponse(prompt);
            plan = planText || null;
        } catch (aiError) {
            console.warn("OpenAI API hatası, fallback kullanılıyor:", aiError.message);
            usedFallback = true;
        }

        // Fallback: ML tabanlı plan oluştur
        if (!plan || usedFallback) {
            plan = generateFallbackPlan(parseInt(energy), moodClassification.category, adviceResult);
        }

        const plan_tr = plan || generateFallbackPlan(parseInt(energy), moodClassification.category, adviceResult);
        let structured = await generateStructuredPlan(parseInt(energy), moodClassification, ctx);
        if (!structured) {
            structured = { data: generateStructuredFallback(parseInt(energy), moodClassification.category, adviceResult) };
        }
        let plan_en = null;
        try {
            plan_en = await translateToEnglish(plan_tr);
        } catch {
            plan_en = null;
        }
        if (!plan_en) {
            plan_en = generateFallbackPlanEN(parseInt(energy), moodClassification.category, adviceResult);
        }
        let structured_en = await generateStructuredPlanEN(parseInt(energy), moodClassification, ctx);
        if (!structured_en) {
            structured_en = { data: generateStructuredFallbackEN(parseInt(energy), moodClassification.category, adviceResult) };
        }
        let mlAdviceEn = null;
        try {
            mlAdviceEn = await generateAIResponse(`Translate to English: ${adviceResult.advice}`);
        } catch { mlAdviceEn = null; }

        const enriched_tr2 = structured?.data ? enrichStructured(structured.data, parseInt(energy), moodClassification.category, 'tr') : null;
        const enriched_en2 = structured_en?.data ? enrichStructured(structured_en.data, parseInt(energy), moodClassification.category, 'en') : null;
        return res.json({
            plan: plan_tr,
            plan_tr: plan_tr,
            plan_en: plan_en,
            plan_structured: enriched_tr2,
            plan_structured_en: enriched_en2,
            ml_analysis: {
                mood_category: moodClassification.category,
                confidence: moodClassification.confidence,
                probabilities: moodClassification.probabilities,
                ml_advice: adviceResult.advice,
                ml_advice_en: mlAdviceEn,
                time_of_day: adviceResult.timeOfDay,
                model_type: moodClassification.modelType,
                model_accuracy: moodClassification.modelAccuracy,
                fallback_used: usedFallback
            }
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ error: "Plan oluşturulurken hata oluştu." });
    }
});
/**
 * Profesyonel Fallback Plan Oluşturucu
 * OpenAI olmadan ML tabanlı detaylı günlük plan
 */
function generateFallbackPlan(energy, moodCategory, adviceResult) {
    const hour = new Date().getHours();
    const timeOfDay = hour < 12 ? 'sabah' : hour < 17 ? 'öğleden sonra' : hour < 21 ? 'akşam' : 'gece';
    const date = new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });

    // Zaman dilimlerine göre aktivite önerileri
    const timeBasedActivities = {
        sabah: {
            work: ['Günlük hedeflerini belirle', 'En zorlu görevi ilk sıraya al', 'E-posta ve mesajları kontrol et'],
            break: ['Kahvaltı molası', 'Kısa stretching', '10 dakika meditasyon'],
            social: ['Ekip toplantısı', 'İş arkadaşlarıyla sohbet']
        },
        'öğleden sonra': {
            work: ['Devam eden projelere odaklan', 'Toplantılara katıl', 'Orta zorlukta görevleri tamamla'],
            break: ['Öğle yemeği molası', '15 dakika yürüyüş', 'Kahve molası'],
            social: ['İş birliği gerektiren görevler', 'Beyin fırtınası oturumları']
        },
        akşam: {
            work: ['Günü değerlendir', 'Yarın için hazırlık', 'Hafif idari işler'],
            break: ['Akşam yemeği', 'Hobilerle ilgilen', 'Kitap oku'],
            social: ['Aile/arkadaşlarla vakit geçir', 'Sosyal etkinlikler']
        },
        gece: {
            work: ['Günü not et', 'Yarının planını yap', 'E-postaları organize et'],
            break: ['Rahatlatıcı aktiviteler', 'Meditasyon', 'Uyku hazırlığı'],
            social: ['Online sohbetler', 'Aile zamanı']
        }
    };

    // Mood kategorisine göre özel öneriler
    const moodStrategies = {
        mutlu: {
            emoji: '😊',
            title: 'Pozitif Enerji Planı',
            focus: 'Yaratıcılık ve verimlilik',
            tips: [
                'Bu pozitif enerjiyi zorlu görevlere yönlendir',
                'Yaratıcı projeler için mükemmel bir gün',
                'Yeni fikirler geliştirmek için beyin fırtınası yap',
                'Sosyal aktivitelerde bulun, enerjini paylaş'
            ],
            avoid: 'Rutin ve sıkıcı görevlerle zamanını harcama'
        },
        mutsuz: {
            emoji: '🌈',
            title: 'Kendine Bakım Planı',
            focus: 'İyileşme ve öz-şefkat',
            tips: [
                'Bugün kendine nazik ol, bu geçici bir durum',
                'Küçük başarılara odaklan',
                'Sevdiğin aktivitelere zaman ayır',
                'Güvendiğin biriyle konuşmayı düşün'
            ],
            avoid: 'Kendini zorlu görevlerle bunaltma'
        },
        nötr: {
            emoji: '⚖️',
            title: 'Dengeli Verimlilik Planı',
            focus: 'Sürdürülebilir üretkenlik',
            tips: [
                'Orta zorlukta görevlerle başla',
                'Düzenli molalar ver',
                'Rutinlerini takip et',
                'Yeni bir şey denemek için iyi bir gün'
            ],
            avoid: 'Aşırı yüklenmekten kaçın'
        },
        üretken: {
            emoji: '🚀',
            title: 'Maksimum Verimlilik Planı',
            focus: 'Deep work ve odaklanma',
            tips: [
                'En önemli görevi ilk sıraya al',
                'Pomodoro tekniği kullan (25dk çalış, 5dk mola)',
                'Dikkat dağıtıcıları kapat',
                'Flow state\'e girmek için ortamını hazırla'
            ],
            avoid: 'Toplantılar ve kesintilerle enerjini dağıtma'
        }
    };

    const strategy = moodStrategies[moodCategory] || moodStrategies.nötr;
    const activities = timeBasedActivities[timeOfDay] || timeBasedActivities.sabah;

    // Enerji seviyesine göre yoğunluk ayarla
    const intensity = energy >= 7 ? 'yüksek' : energy >= 4 ? 'orta' : 'düşük';

    // Saat bazlı program oluştur
    const schedule = generateSchedule(hour, energy, moodCategory, activities);

    // Plan metnini oluştur
    const planLines = [
        `${strategy.emoji} ${strategy.title}`,
        `📅 ${date} | Enerji: ${energy}/10 | Odak: ${strategy.focus}`,
        '',
        '═══════════════════════════════════════',
        '',
        '🎯 BUGÜNÜN ÖNCELİKLERİ',
        '',
        ...strategy.tips.map((tip, i) => `   ${i + 1}. ${tip}`),
        '',
        '═══════════════════════════════════════',
        '',
        '📋 DETAYLI PROGRAM',
        '',
        ...schedule,
        '',
        '═══════════════════════════════════════',
        '',
        '💡 ML TAVSİYESİ',
        `   ${adviceResult.advice}`,
        '',
        '⚠️ KAÇINILMASI GEREKEN',
        `   ${strategy.avoid}`,
        '',
        '═══════════════════════════════════════',
        '',
        '🧠 VERİMLİLİK İPUÇLARI',
        '',
        ...getProductivityTips(energy, moodCategory),
        '',
        '═══════════════════════════════════════',
        ``,
        `✨ Güven Oranı: %${Math.round(adviceResult.confidence || 0.95 * 100)} | Yoğunluk: ${intensity}`
    ];

    return planLines.join('\n');
}

function generateFallbackPlanEN(energy, moodCategory, adviceResult) {
    const hour = new Date().getHours();
    const timeOfDay = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : hour < 21 ? 'evening' : 'night';
    const date = new Date().toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' });
    const timeBasedActivities = {
        morning: {
            work: ['Set daily goals', 'Tackle the hardest task first', 'Check emails and messages'],
            break: ['Breakfast break', 'Short stretching', '10-minute meditation'],
            social: ['Team meeting', 'Chat with colleagues']
        },
        afternoon: {
            work: ['Focus on ongoing projects', 'Join meetings', 'Complete medium-difficulty tasks'],
            break: ['Lunch break', '15-minute walk', 'Coffee break'],
            social: ['Collaboration tasks', 'Brainstorming sessions']
        },
        evening: {
            work: ['Review the day', 'Prepare for tomorrow', 'Light admin work'],
            break: ['Dinner', 'Spend time on hobbies', 'Read a book'],
            social: ['Time with family/friends', 'Social activities']
        },
        night: {
            work: ['Write the day\'s notes', 'Plan tomorrow', 'Organize emails'],
            break: ['Relaxing activities', 'Meditation', 'Sleep preparation'],
            social: ['Online chats', 'Family time']
        }
    };
    const moodStrategies = {
        mutlu: {
            emoji: '😊',
            title: 'Positive Energy Plan',
            focus: 'Creativity and productivity',
            tips: [
                'Channel this positive energy into challenging tasks',
                'Great day for creative projects',
                'Run a brainstorming session for new ideas',
                'Engage in social activities, share your energy'
            ],
            avoid: 'Avoid wasting time on routine, boring tasks'
        },
        mutsuz: {
            emoji: '🌈',
            title: 'Self-Care Plan',
            focus: 'Recovery and self-compassion',
            tips: [
                'Be kind to yourself; this is temporary',
                'Focus on small wins',
                'Make time for activities you enjoy',
                'Consider talking to someone you trust'
            ],
            avoid: 'Avoid overwhelming yourself with tough tasks'
        },
        nötr: {
            emoji: '⚖️',
            title: 'Balanced Productivity Plan',
            focus: 'Sustainable productivity',
            tips: [
                'Start with medium-difficulty tasks',
                'Take regular breaks',
                'Follow your routines',
                'Good day to try something new'
            ],
            avoid: 'Avoid overloading yourself'
        },
        üretken: {
            emoji: '🚀',
            title: 'Maximum Productivity Plan',
            focus: 'Deep work and focus',
            tips: [
                'Prioritize the most important task',
                'Use Pomodoro (25min work, 5min break)',
                'Turn off distractions',
                'Prepare your environment to enter flow state'
            ],
            avoid: 'Avoid scattering energy with meetings and interruptions'
        }
    };
    const strategy = moodStrategies[moodCategory] || moodStrategies.nötr;
    const activities = timeBasedActivities[timeOfDay] || timeBasedActivities.morning;
    const intensity = energy >= 7 ? 'high' : energy >= 4 ? 'medium' : 'low';
    const schedule = generateScheduleEN(hour, energy, moodCategory, activities);
    const planLines = [
        `${strategy.emoji} ${strategy.title}`,
        `📅 ${date} | Energy: ${energy}/10 | Focus: ${strategy.focus}`,
        '',
        '═══════════════════════════════════════',
        '',
        '🎯 TODAY\'S PRIORITIES',
        '',
        ...strategy.tips.map((tip, i) => `   ${i + 1}. ${tip}`),
        '',
        '═══════════════════════════════════════',
        '',
        '📋 DETAILED SCHEDULE',
        '',
        ...schedule,
        '',
        '═══════════════════════════════════════',
        '',
        '💡 ML ADVICE',
        `   ${adviceResult.advice}`,
        '',
        '⚠️ AVOID',
        `   ${strategy.avoid}`,
        '',
        '═══════════════════════════════════════',
        '',
        '🧠 PRODUCTIVITY TIPS',
        '',
        ...getProductivityTipsEN(energy, moodCategory),
        '',
        '═══════════════════════════════════════',
        ``,
        `✨ Confidence: %${Math.round(adviceResult.confidence || 0.95 * 100)} | Intensity: ${intensity}`
    ];
    return planLines.join('\n');
}

/**
 * Saat bazlı program oluştur
 */
function generateSchedule(currentHour, energy, mood, activities) {
    const schedule = [];
    const startHour = 8;
    const endHour = 25; // include 00:00 display via modulo

    for (let h = startHour; h < endHour; h++) {
        const displayHour = h % 24;
        const timeStr = `${displayHour.toString().padStart(2, '0')}:00`;
        let activity;

        if (h === startHour) {
            activity = '🌅 Güne başlangıç hazırlığı';
        } else if (h === 12 || h === 13) {
            activity = '🍽️ Öğle molası ve beslenme';
        } else if (h === 15) {
            activity = '☕ Enerji molası - kısa yürüyüş';
        } else if (h >= 18 && h < 24) {
            const eHigh = energy >= 6;
            const eMid = energy >= 4 && energy < 6;
            const map = {
                18: eHigh ? '🏃 Kısa kardiyo veya tempolu yürüyüş' : '🎨 Yaratıcı hobi zamanı',
                19: '🍽️ Dengeli akşam yemeği',
                20: eHigh ? '📚 Öğrenme/okuma oturumu' : '🧹 Hafif idari işler',
                21: mood === 'mutlu' ? '👥 Aile/arkadaşlarla kaliteli zaman' : '🎮 Hobi / düşük enerji eğlencesi',
                22: '🧘 Gece rutini: meditasyon ve dijital detoks',
                23: '📝 Gün değerlendirme ve yarın 3 öncelik'
            };
            activity = map[h] || (eHigh || eMid ? '🎯 Günü değerlendirme ve yarın hazırlığı' : '🧘 Rahatlatıcı aktiviteler');
        } else if (h === 24) {
            activity = '🛌 Uyku hazırlığı ve kapanış';
        } else if ((h - startHour) % 2 === 0) {
            const workActivities = activities.work || [];
            activity = `💼 ${workActivities[Math.floor(Math.random() * workActivities.length)] || 'Odaklı çalışma'}`;
        } else {
            const breakActivities = activities.break || [];
            activity = `✨ ${breakActivities[Math.floor(Math.random() * breakActivities.length)] || 'Mola'}`;
        }

        schedule.push(`   ${timeStr} │ ${activity}`);
    }

    return schedule;
}

function generateScheduleEN(currentHour, energy, mood, activities) {
    const schedule = [];
    const startHour = 8;
    const endHour = 25; // include 00:00 display via modulo
    for (let h = startHour; h < endHour; h++) {
        const displayHour = h % 24;
        const timeStr = `${displayHour.toString().padStart(2, '0')}:00`;
        let activity;
        if (h === startHour) {
            activity = '🌅 Morning preparation';
        } else if (h === 12 || h === 13) {
            activity = '🍽️ Lunch break and nutrition';
        } else if (h === 15) {
            activity = '☕ Energy break - short walk';
        } else if (h >= 18 && h < 24) {
            const eHigh = energy >= 6;
            const eMid = energy >= 4 && energy < 6;
            const map = {
                18: eHigh ? '🏃 Short cardio or brisk walk' : '🎨 Creative hobby time',
                19: '🍽️ Balanced dinner',
                20: eHigh ? '📚 Learning/reading session' : '🧹 Light admin tasks',
                21: mood === 'mutlu' ? '👥 Quality time with family/friends' : '🎮 Hobby / low-energy fun',
                22: '🧘 Night routine: meditation and digital detox',
                23: '📝 Day review and set 3 priorities for tomorrow'
            };
            activity = map[h] || (eHigh || eMid ? '🎯 Day review and prepare for tomorrow' : '🧘 Relaxing activities');
        } else if (h === 24) {
            activity = '🛌 Sleep prep and close the day';
        } else if ((h - startHour) % 2 === 0) {
            const workActivities = activities.work || [];
            activity = `💼 ${workActivities[Math.floor(Math.random() * workActivities.length)] || 'Focused work'}`;
        } else {
            const breakActivities = activities.break || [];
            activity = `✨ ${breakActivities[Math.floor(Math.random() * breakActivities.length)] || 'Break'}`;
        }
        schedule.push(`   ${timeStr} │ ${activity}`);
    }
    return schedule;
}

/**
 * Verimlilik ipuçları
 */
function getProductivityTips(energy, mood) {
    const tips = {
        highEnergy: [
            '   🔋 Enerjin yüksek! En zorlu görevleri şimdi yap',
            '   ⏱️ 90 dakikalık deep work blokları oluştur',
            '   🎧 Odaklanmak için lofi müzik veya sessizlik'
        ],
        lowEnergy: [
            '   💤 Enerjin düşük, küçük görevlerle başla',
            '   🚶 Her 30 dakikada ayağa kalk ve hareket et',
            '   💧 Bol su iç ve hafif atıştırmalıklar tercih et'
        ],
        productive: [
            '   🎯 Tek bir göreve odaklan, multitasking yapma',
            '   📵 Telefonu sessize al, bildirimleri kapat',
            '   ✅ Her tamamlanan görevi işaretle - dopamin boost'
        ],
        recovery: [
            '   🌿 Kendine şefkat göster, bu da üretkenlik',
            '   📝 Duygularını yazmak rahatlatabilir',
            '   🎵 Moralini yükseltecek müzikler dinle'
        ]
    };

    if (energy >= 7) return tips.highEnergy;
    if (energy <= 3) return tips.lowEnergy;
    if (mood === 'üretken') return tips.productive;
    if (mood === 'mutsuz') return tips.recovery;
    return tips.productive;
}

function getProductivityTipsEN(energy, mood) {
    const tips = {
        highEnergy: [
            '   🔋 High energy! Do the toughest tasks now',
            '   ⏱️ Create 90-minute deep work blocks',
            '   🎧 Use lofi music or silence for focus'
        ],
        lowEnergy: [
            '   💤 Low energy, start with small tasks',
            '   🚶 Stand up and move every 30 minutes',
            '   💧 Drink water and prefer light snacks'
        ],
        productive: [
            '   🎯 Focus on a single task, avoid multitasking',
            '   📵 Silence phone, turn off notifications',
            '   ✅ Mark each completed task for a dopamine boost'
        ],
        recovery: [
            '   🌿 Show self-compassion; this is also productivity',
            '   📝 Journaling can help you relax',
            '   🎵 Listen to uplifting music'
        ]
    };
    if (energy >= 7) return tips.highEnergy;
    if (energy <= 3) return tips.lowEnergy;
    if (mood === 'üretken') return tips.productive;
    if (mood === 'mutsuz') return tips.recovery;
    return tips.productive;
}

/**
 * POST /api/chat
 * Chatbot endpoint - Plan oluşturma destekli
 */
app.post("/api/chat", async (req, res) => {
    try {
        const { message, ml_context, plan_context } = req.body;
        if (!message?.trim()) return res.status(400).json({ error: "Mesaj boş olamaz." });

        const lowerMsg = message.toLowerCase();

        // ============================================
        // 🎯 PLAN OLUŞTURMA İSTEĞİ ALGILA
        // ============================================
        const planKeywords = ['plan', 'planla', 'program', 'ne yapayım', 'ne yapmalıyım', 'öner', 'öneri', 'tavsiye', 'oluştur', 'hazırla', 'yap'];
        const wantsPlan = planKeywords.some(kw => lowerMsg.includes(kw));

        // Enerji algıla
        const energyMatch = lowerMsg.match(/enerji[m]?\s*[:=]?\s*(\d+)/i) ||
            lowerMsg.match(/(\d+)\s*enerji/i) ||
            lowerMsg.match(/enerjim\s*(\d+)/i);

        // Ruh hali algıla
        const moodKeywords = {
            mutlu: ['mutlu', 'neşeli', 'keyifli', 'iyi', 'harika', 'süper', 'mükemmel', 'pozitif', 'happy'],
            mutsuz: ['mutsuz', 'üzgün', 'kötü', 'berbat', 'moral bozuk', 'depresif', 'kederli', 'sad'],
            üretken: ['üretken', 'verimli', 'odaklı', 'enerjik', 'motivasyonlu', 'aktif', 'productive'],
            stresli: ['stresli', 'gergin', 'kaygılı', 'endişeli', 'bunalmış', 'anksiyete', 'stressed'],
            yorgun: ['yorgun', 'bitkin', 'tükenmiş', 'uykusuz', 'halsiz', 'dermansız', 'tired']
        };

        let detectedMood = ml_context?.mood_category || null;
        for (const [moodType, keywords] of Object.entries(moodKeywords)) {
            if (keywords.some(kw => lowerMsg.includes(kw))) {
                detectedMood = moodType;
                break;
            }
        }

        // Plan oluşturma isteği tespit edildiyse → tekil plan akışını (ai-plan/legacy) aynen uygula
        if (wantsPlan && (energyMatch || detectedMood)) {
            const energy = energyMatch ? Math.min(Math.max(parseInt(energyMatch[1]), 1), 10) : (detectedMood === 'üretken' ? 8 : detectedMood === 'yorgun' ? 3 : detectedMood === 'stresli' ? 4 : 5);
            const moodText = detectedMood || 'nötr';

            console.log(`🎯 Chat üzerinden plan oluşturuluyor: enerji=${energy}, mood=${moodText}`);
            const unified = await buildUnifiedPlanResponse(energy, moodText, req.user || null);
            if (unified.status !== 200) {
                return res.status(unified.status).json(unified.body);
            }

            const gp = unified.body;
            const totalActivities = gp.plan_structured?.sections?.reduce((sum, s) => sum + (s.activities?.length || 0), 0) || 0;
            const detailed = formatDetailedFromStructured(gp.plan_structured, gp.ml_analysis);
            const replyText = detailed || gp.plan_tr || '';

            return res.json({
                reply: replyText,
                generated_plan: {
                    plan: gp.plan_tr,
                    plan_en: gp.plan_en,
                    plan_structured: gp.plan_structured,
                    plan_structured_en: gp.plan_structured_en,
                    mood: moodText,
                    energy: energy,
                    ml_analysis: gp.ml_analysis
                }
            });
        }

        // ============================================
        // 🗨️ NORMAL CHAT AKIŞI
        // ============================================
        let mlNote = "";
        if (ml_context) {
            const { mood_category, confidence, ml_advice } = ml_context;
            mlNote = `\nML Analizi:\n- Kategori: ${mood_category}\n- Güven: ${confidence}\n- Tavsiye: ${ml_advice}\n`;
        }

        // Plan context'i prompt'a ekle
        let planNote = "";
        if (plan_context) {
            if (plan_context.hasStructured && plan_context.sections) {
                const activitiesList = plan_context.sections.map(s => {
                    const acts = s.activities.map(a => `  ${a.time} - ${a.title}: ${a.description || ''} (${a.duration || ''})`).join('\n');
                    return `${s.title} (${s.timeRange}):\n${acts}`;
                }).join('\n');
                planNote = `\n\n📋 KULLANICININ MEVCUT PLANI:\nPlan Başlığı: ${plan_context.title || 'Günlük Plan'}\nEnerji: ${plan_context.energy || '?'}/10\nRuh Hali: ${plan_context.mood || '?'}\n\nAktiviteler:\n${activitiesList}\n`;
            } else if (plan_context.planText) {
                planNote = `\n\n📋 KULLANICININ MEVCUT PLANI (özet):\n${plan_context.planText}\n`;
            }

            if (plan_context.isModificationRequest) {
                planNote += `\n⚠️ KULLANICI PLANINI DEĞİŞTİRMEK İSTİYOR. Önerini yap ve hangi aktiviteyi nasıl değiştireceğini açıkla.\n`;
            }
        }

        const systemContext = plan_context
            ? `Sen FlowMate'in akıllı plan asistanısın. Kullanıcının aktif bir günlük planı var. Plan hakkında sorulara cevap verebilir, aktiviteleri hakkında bilgi verebilir ve plan değişikliği önerebilirsin. Türkçe cevap ver, kısa ve faydalı ol.`
            : `Sen FlowMate'in sohbet asistanısın. Türkçe cevap ver, kısa ve yardımcı ol.`;

        const prompt = `${systemContext}\n\nKullanıcının mesajı: "${message}" ${mlNote}${planNote}`;

        let replyText = null;
        try {
            replyText = await generateAIResponse(prompt);
        } catch (aiErr) {
            console.warn('AI yanıt hatası, fallback kullanılıyor:', aiErr.message);
        }

        // AI cevabı yoksa fallback
        if (!replyText) {
            if (plan_context?.isModificationRequest) {
                replyText = generatePlanModificationFallback(message, plan_context);
            } else if (plan_context) {
                replyText = generatePlanQueryFallback(message, plan_context);
            } else {
                replyText = generateChatbotFallback(message, ml_context);
            }
        }

        // Plan değiştirme önerisi oluştur (structured)
        let planModification = null;
        if (plan_context?.isModificationRequest && plan_context.hasStructured) {
            planModification = detectAndBuildModification(message, plan_context);
        }

        return res.json({ reply: replyText, plan_modification: planModification });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ reply: "Bir hata oluştu, lütfen tekrar deneyin." });
    }
});

// Eski chatbot endpoint uyumluluğu - Fallback destekli

/**
 * Plan sorgulama fallback - AI olmadan plan hakkında cevap ver
 */
function generatePlanQueryFallback(message, planContext) {
    const lower = message.toLowerCase();

    // Saat sorgusu
    const timeMatch = lower.match(/saat\s*(\d{1,2})/) || lower.match(/(\d{1,2}):?\d{0,2}.*ne\s*var/) || lower.match(/(\d{1,2}):?\d{0,2}.*ne\s*yap/);
    if (timeMatch && planContext.sections) {
        const queryHour = parseInt(timeMatch[1]);
        for (const section of planContext.sections) {
            for (const activity of section.activities) {
                const actHour = parseInt(activity.time);
                if (actHour === queryHour) {
                    return `⏰ Saat ${activity.time}'de planında:\n\n🎯 ${activity.title}\n📝 ${activity.description || ''}\n⏱ Süre: ${activity.duration || 'Belirtilmemiş'}\n📂 Kategori: ${activity.category || 'Genel'}`;
                }
            }
        }
        return `Saat ${queryHour}:00 için planında belirli bir aktivite bulamadım. Farklı bir saat dene veya "Planımı özetle" de.`;
    }

    // Plan özeti
    if (lower.includes('özetle') || lower.includes('özet') || lower.includes('planım ne')) {
        if (planContext.sections) {
            const total = planContext.sections.reduce((s, sec) => s + (sec.activities?.length || 0), 0);
            const summary = planContext.sections.map(s =>
                `${s.title} (${s.timeRange}): ${s.activities?.length || 0} aktivite`
            ).join('\n');
            return `📋 Plan Özeti:\n\n${planContext.title || 'Günlük Plan'}\n⚡ Enerji: ${planContext.energy}/10 | 🎭 Ruh Hali: ${planContext.mood}\n📊 Toplam ${total} aktivite\n\n${summary}\n\nDetay için "Saat X'te ne var?" diye sorabilirsin.`;
        }
        return `Planın hazır ama yapılandırılmış veri yok. Yeni bir plan oluşturmayı dene.`;
    }

    // Şimdi ne yapmalıyım
    if (lower.includes('şimdi') || lower.includes('ne yapmalıyım') || lower.includes('şu an')) {
        const now = new Date().getHours();
        if (planContext.sections) {
            for (const section of planContext.sections) {
                for (const activity of section.activities) {
                    const actHour = parseInt(activity.time);
                    if (actHour === now || actHour === now + 1) {
                        return `🎯 Şu an için önerilen aktivite:\n\n${activity.emoji || '📌'} ${activity.title}\n📝 ${activity.description || ''}\n⏱ Süre: ${activity.duration || '?'}\n\n💡 Başlamak için "Pomodoro başlat" butonunu kullanabilirsin!`;
                    }
                }
            }
        }
        return `Şu an için planında belirli bir aktivite bulamadım. Plan sayfasından aktivitelerine göz atabilirsin.`;
    }

    return `📋 Planın hakkında soru sorabilirsin:\n• "Saat 14'te ne var?"\n• "Planımı özetle"\n• "Ne yapmalıyım şimdi?"\n• "Aktivite değiştir"`;
}

/**
 * Plan değiştirme fallback
 */
function generatePlanModificationFallback(message, planContext) {
    return `🔄 Plan değişikliğini anladım!\n\nŞu an AI modeli aktif olmadığı için otomatik değiştirme yapamıyorum. Ancak:\n\n📋 Mevcut planındaki aktiviteleri görmek için "Planımı özetle" diyebilirsin.\n🎯 Plan sayfasından yeni bir plan oluşturabilirsin.\n\n💡 İpucu: Farklı bir enerji seviyesi veya ruh hali ile yeni plan oluşturmak en hızlı yol!`;
}

/**
 * Plan değişikliği algılama ve yapılandırma
 */
function detectAndBuildModification(message, planContext) {
    const lower = message.toLowerCase();

    // Saat bazlı değiştirme: "14:00'deki aktiviteyi X ile değiştir"
    const timeReplaceMatch = lower.match(/(\d{1,2})[:.:]?\d{0,2}.*(?:değiştir|güncelle|yerine)/);
    if (timeReplaceMatch && planContext.sections) {
        const targetHour = parseInt(timeReplaceMatch[1]);
        for (let sIdx = 0; sIdx < planContext.sections.length; sIdx++) {
            const section = planContext.sections[sIdx];
            for (let aIdx = 0; aIdx < (section.activities || []).length; aIdx++) {
                const activity = section.activities[aIdx];
                if (parseInt(activity.time) === targetHour) {
                    // Yeni aktivite adını mesajdan çıkar
                    const newTitle = extractNewActivity(lower);
                    if (newTitle) {
                        return {
                            action: 'replace',
                            sectionIndex: sIdx,
                            activityIndex: aIdx,
                            newActivity: {
                                title: newTitle,
                                description: `Kullanıcı tarafından değiştirildi`,
                                emoji: '🔄'
                            }
                        };
                    }
                }
            }
        }
    }

    return null;
}

function extractNewActivity(message) {
    // "X ile değiştir" veya "yerine X koy" kalıpları
    const patterns = [
        /(?:ile|la|le)\s+değiştir\s*$/,
        /yerine\s+(.+?)(?:\s+koy|\s+yap|\s*$)/,
        /(.+?)\s+(?:ile|la|le)\s+değiştir/
    ];

    for (const pattern of patterns) {
        const match = message.match(pattern);
        if (match && match[1]) {
            return match[1].trim();
        }
    }

    // Basit fallback: "değiştir" kelimesinden önceki son kelime grubu
    const beforeChange = message.split(/değiştir|güncelle/)[0];
    const words = beforeChange.trim().split(/\s+/);
    if (words.length >= 2) {
        return words.slice(-2).join(' ');
    }

    return null;
}


app.post("/chatbot", async (req, res) => {
    try {
        const { message, ml_context } = req.body;
        if (!message?.trim()) return res.status(400).json({ error: "Mesaj boş olamaz." });

        let reply;
        let usedFallback = false;

        try {
            let mlNote = "";
            if (ml_context) {
                mlNote = `\nKullanıcının ruh hali: ${ml_context.mood_category}, güven: ${Math.round((ml_context.confidence || 0) * 100)}%`;
            }

            const prompt = `Sen FlowMate'in sohbet asistanısın. Türkçe cevap ver, kısa ve yardımcı ol. Kullanıcının mesajı: "${message}"${mlNote}`;
            const replyText = await generateAIResponse(prompt);
            reply = replyText || null;
        } catch (aiError) {
            console.warn("Chatbot OpenAI hatası, fallback kullanılıyor:", aiError.message);
            usedFallback = true;
        }

        // Fallback yanıt
        if (!reply || usedFallback) {
            reply = generateChatbotFallback(message, ml_context);
        }

        return res.json({ reply, fallback_used: usedFallback });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ reply: "Bir hata oluştu, tekrar dener misin?" });
    }
});

/**
 * Chatbot için profesyonel fallback yanıt üreteci - Bilimsel ve detaylı
 */
function generateChatbotFallback(message, mlContext) {
    const lowerMsg = message.toLowerCase();
    const mood = mlContext?.mood_category || 'nötr';
    const hour = new Date().getHours();
    const timeGreeting = hour < 12 ? 'Günaydın' : hour < 18 ? 'İyi günler' : 'İyi akşamlar';
    const timeContext = hour < 6 ? 'gece' : hour < 12 ? 'sabah' : hour < 17 ? 'öğleden sonra' : hour < 21 ? 'akşam' : 'gece';

    // Enerji ve ruh hali algılama
    const energyMatch = lowerMsg.match(/enerji[m]?\s*[:=]?\s*(\d+)/i) ||
        lowerMsg.match(/(\d+)\s*enerji/i) ||
        lowerMsg.match(/enerjim\s*(\d+)/i);

    const moodKeywords = {
        mutlu: ['mutlu', 'neşeli', 'keyifli', 'iyi', 'harika', 'süper', 'mükemmel', 'pozitif'],
        mutsuz: ['mutsuz', 'üzgün', 'kötü', 'berbat', 'moral bozuk', 'depresif', 'kederli'],
        üretken: ['üretken', 'verimli', 'odaklı', 'enerjik', 'motivasyonlu', 'aktif'],
        stresli: ['stresli', 'gergin', 'kaygılı', 'endişeli', 'bunalmış', 'anksiyete'],
        yorgun: ['yorgun', 'bitkin', 'tükenmiş', 'uykusuz', 'halsiz', 'dermansız']
    };

    let detectedMood = mood;
    for (const [moodType, keywords] of Object.entries(moodKeywords)) {
        if (keywords.some(kw => lowerMsg.includes(kw))) {
            detectedMood = moodType;
            break;
        }
    }

    // Plan oluşturma isteği
    const planKeywords = ['plan', 'planla', 'program', 'ne yapayım', 'ne yapmalıyım', 'öner', 'öneri', 'tavsiye'];
    const wantsPlan = planKeywords.some(kw => lowerMsg.includes(kw));

    if (energyMatch || (wantsPlan && detectedMood !== 'nötr')) {
        const energy = energyMatch ? parseInt(energyMatch[1]) : (detectedMood === 'üretken' ? 8 : detectedMood === 'yorgun' ? 3 : 5);
        return generateChatPlan(energy, detectedMood, hour);
    }

    // Profesyonel anahtar kelime bazlı yanıtlar
    const responses = {
        greetings: {
            keywords: ['merhaba', 'selam', 'hey', 'günaydın', 'iyi günler', 'iyi akşamlar'],
            reply: `${timeGreeting}! 👋 Ben FlowMate AI asistanıyım.

🧠 Yapay zeka destekli kişiselleştirilmiş wellness koçun olarak hizmetindeyim.

✨ Sana şu konularda yardımcı olabilirim:
• Enerji ve ruh haline göre günlük plan oluşturma
• Bilimsel temelli verimlilik stratejileri
• Stres yönetimi ve motivasyon teknikleri
• Zaman yönetimi ve odaklanma ipuçları

📋 Plan için şöyle söyle:
"Enerjim 7, mutluyum, plan öner"

Bugün nasıl hissediyorsun? 💜`
        },
        plan: {
            keywords: ['plan', 'planla', 'program', 'günlük', 'takvim', 'ne yapmalıyım', 'öner'],
            reply: `📋 Kişiselleştirilmiş plan oluşturmak için ihtiyacım olan bilgiler:

1️⃣ **Enerji Seviyen** (1-10 arası)
   • 1-3: Düşük enerji - Restoratif aktiviteler
   • 4-6: Orta enerji - Dengeli program
   • 7-10: Yüksek enerji - Peak performance

2️⃣ **Ruh Halin**
   • Mutlu, Üretken, Stresli, Yorgun, Nötr

💡 **Örnek Komutlar:**
• "Enerjim 8, üretken hissediyorum"
• "3 enerji, yorgunum, plan ver"
• "Stresli bir günüm var, yardım et"

🎯 Circadian ritmine uygun, bilimsel temelli bir program hazırlayacağım!`
        },
        motivation: {
            keywords: ['motivasyon', 'motive', 'enerjim düşük'],
            reply: `💪 Motivasyon düşüklüğü yaşaman çok normal - bu geçici bir durum!

🧬 **Bilimsel Gerçek:** Dopamin seviyeleri gün içinde dalgalanır ve motivasyonumuzu doğrudan etkiler.

⚡ **Hemen Uygulayabileceğin 5 Teknik:**

1. **2 Dakika Kuralı** (James Clear)
   → Herhangi bir görevi sadece 2 dakika yap
   → Başlamak en zor kısım, devamı gelir

2. **Soğuk Su Yüzüne Çarp**
   → Norepinefrin salgılar, anında uyanıklık sağlar

3. **Güneş Işığına Çık** (5-10 dk)
   → Kortizol ve serotonin üretimini tetikler

4. **Micro-Win Oluştur**
   → Küçük bir görevi tamamla, dopamin salgılat

5. **Vücut Hareketi**
   → 60 saniye jumping jack → Kan dolaşımını artırır

🎯 Plan için enerji seviyeni söyle, sana özel bir program hazırlayayım!`
        },
        productivity: {
            keywords: ['üretken', 'verimli', 'çalışamıyorum', 'odaklanamıyorum', 'dikkat', 'konsantrasyon'],
            reply: `🎯 Verimlilik ve Odaklanma için Bilimsel Stratejiler:

🧠 **Beyin Nasıl Odaklanır?**
Prefrontal korteks sınırlı kaynağa sahiptir. Stratejik kullanmalısın.

⏱️ **Pomodoro Tekniği 2.0**
• 25 dk odak → 5 dk mola (temel)
• 52 dk odak → 17 dk mola (optimal - DeskTime araştırması)
• 90 dk odak → 20 dk mola (ultradian ritim)

🌊 **Flow State'e Girme:**
1. Tek bir göreve odaklan (multitasking beyin %40 kayıp)
2. Zorluk seviyesi: Ne çok kolay ne çok zor
3. Net hedef belirle
4. Dikkat dağıtıcıları kaldır

🔇 **Ortam Optimizasyonu:**
• Telefonu başka odaya koy
• Beyaz gürültü veya 40Hz binaural beats
• Sıcaklık: 21-22°C optimal

📊 Detaylı verimlilik planı için enerji seviyeni söyle!`
        },
        stress: {
            keywords: ['stres', 'gergin', 'kaygı', 'endişe', 'panik', 'bunaldım', 'anksiyete'],
            reply: `🧘 Stres Yönetimi - Bilimsel Yaklaşım

💙 Öncelikle: Hissettiğin şey geçerli ve geçici.

🫁 **Hemen Uygula - 4-7-8 Nefes Tekniği:**
1. 4 saniye burnundan nefes AL
2. 7 saniye TUTUL
3. 8 saniye ağızdan yavaşça VER
→ Parasempatik sistemi aktive eder, kalp ritmi düşer

🧬 **Stres Fizyolojisi:**
Kortizol ve adrenalin yükselmiş durumda. Bu normal bir survival mekanizması.

✅ **5 Dakikalık Reset Protokolü:**

1. **Grounding (30 sn)**
   → 5 şey gör, 4 şey dokun, 3 şey duy

2. **Cold Exposure**
   → Bileklere soğuk su (vagus sinirini uyarır)

3. **Fiziksel Hareket**
   → Stres hormonlarını metabolize et

4. **Cognitive Reframe**
   → "Bu stres veren değil, challenge eden bir durum"

📋 Stres azaltıcı özel plan için şöyle de:
"Stresli hissediyorum, enerji 4, plan öner"`
        },
        happy: {
            keywords: ['harika', 'süper', 'muhteşem', 'güzel gidiyor'],
            reply: `🎉 Bu harika bir ruh hali! Pozitif enerjiyi maksimum değerlendirelim!

🧬 **Bilimsel Gerçek:**
Mutlu olduğunda beynin serotonin, dopamin ve endorfin üretiyor. Bu anı productive'e çevirelim!

🚀 **Pozitif Enerji Stratejileri:**

1. **Yaratıcı Projelere Yönel**
   → Mutluluk yaratıcılığı %20 artırır (Harvard araştırması)

2. **Büyük Kararlar Al**
   → Pozitif duygular risk toleransını artırır

3. **Yeni Öğrenmeye Başla**
   → Dopamin reseptörleri aktif, öğrenme kolay

4. **Sosyal Bağ Kur**
   → Pozitif enerjiyi paylaş, oxytocin üret

5. **Gratitude Journal**
   → Bu anı kaydet, zor günlerde hatırla

📋 Peak performance planı için:
"Mutluyum, enerjim X, plan öner" de!`
        },
        sleep: {
            keywords: ['uyku', 'uyuyamıyorum', 'uykusuz', 'insomnia', 'yorgun'],
            reply: `😴 Uyku Kalitesi ve Circadian Ritim

🌙 **Uyku Hijyeni Protokolü:**

**Akşam Rutini (Uyudan 2 saat önce):**
1. Mavi ışık filtresi aç (melatonin üretimi)
2. Oda sıcaklığı: 18-19°C
3. Son kafein: Öğleden önce
4. Ekranları kapat (en az 30 dk önce)

**90 Dakika Kuralı:**
→ Uyku 90 dk'lık döngülerden oluşur
→ 6 saat (4 döngü) veya 7.5 saat (5 döngü) uyu
→ Döngü ortasında uyanmak yorgunluk yaratır

**Uyuyamıyorsan:**
1. Yataktan kalk (20 dk sonra)
2. Sıkıcı bir kitap oku
3. Journaling yap (düşünceleri boşalt)
4. Progressive muscle relaxation

📋 Gece rutini planı için enerji seviyeni söyle!`
        },
        about: {
            keywords: ['flowmate', 'bu uygulama', 'ne yapıyor', 'nasıl çalışıyor', 'özellik'],
            reply: `🤖 FlowMate - AI Destekli Wellness & Productivity Platform

🧠 **Teknoloji Altyapısı:**
• Naive Bayes ML modeli ile duygu analizi
• Türkçe NLP işleme
• Circadian ritim bazlı planlama

✨ **Temel Özellikler:**

📊 **Akıllı Plan Oluşturma**
→ Enerji + Mood + Saat = Kişisel program

🎯 **ML Duygu Analizi**
→ Yazdıklarından ruh halini analiz eder

⏰ **Circadian Uyumlu**
→ Biyolojik saatine göre aktivite önerir

📈 **Bilimsel Temelli**
→ Araştırmalara dayalı öneriler

🎮 **Nasıl Kullanılır?**
1. Enerji ve ruh halini söyle
2. Kişisel plan al
3. Günü optimize et!

Hemen dene: "Enerjim 6, plan öner" 💜`
        },
        thanks: {
            keywords: ['teşekkür', 'sağol', 'eyvallah', 'çok iyi', 'yardımcı oldun'],
            reply: `😊 Rica ederim! Yardımcı olabildiysem ne mutlu bana!

💜 Her zaman buradayım:
• Yeni plan istersen
• Motivasyon gerekirse
• Stresli hissedersen
• Verimlilik ipuçları için

🎯 Bir sonraki adım:
Enerji seviyeni ve ruh halini söyle, sana özel plan hazırlayayım!

İyi günler! 🌟`
        }
    };

    // Anahtar kelime eşleştirme
    for (const category of Object.values(responses)) {
        if (category.keywords.some(kw => lowerMsg.includes(kw))) {
            return category.reply;
        }
    }

    // Zaman ve mood bazlı akıllı varsayılan yanıt
    const contextualResponses = {
        sabah: {
            mutlu: `🌅 ${timeGreeting}! Güne pozitif başlamışsın, harika!

Sabah saatleri kortizol zirvesi - en zorlu görevler için ideal.
Enerji seviyeni söyle, verimli bir sabah planı hazırlayayım! 📋`,
            mutsuz: `💙 ${timeGreeting}. Sabahları zor olabiliyor, anlıyorum.

Yavaş bir başlangıç tamamen normal. Kendine nazik ol.
Enerji seviyeni söyle, yumuşak bir gün planı hazırlayayım.`,
            default: `🌅 ${timeGreeting}! Güne nasıl başlamak istersin?

Enerji seviyeni (1-10) ve ruh halini söyle, sana özel sabah rutini hazırlayayım! ☕`
        },
        'öğleden sonra': {
            mutlu: `☀️ Öğleden sonra enerjin yerinde görünüyor!

Bu saatler deep work için ideal. Büyük projeleri şimdi tackle et.
Enerji seviyeni söyle, verimli bir öğleden sonra planı hazırlayayım! 🎯`,
            yorgun: `😴 Öğleden sonra çöküşü (afternoon slump) çok yaygın.

Bu circadian ritmin doğal bir parçası. Kısa mola veya hafif aktivite yardımcı olur.
Enerji seviyeni söyle, toparlanma planı hazırlayayım! ☕`,
            default: `☀️ ${timeGreeting}! Öğleden sonra nasıl geçiyor?

Enerji ve ruh halini söyle, günün geri kalanını optimize edelim! 📊`
        },
        akşam: {
            mutlu: `🌆 ${timeGreeting}! Günü güzel bitiriyorsun!

Akşam saatleri kişisel gelişim ve hobi için ideal.
Enerji seviyeni söyle, verimli bir akşam planı hazırlayayım! 📚`,
            stresli: `🌆 ${timeGreeting}. Stresli bir gün olmuş gibi görünüyor.

Akşam, günü reset etmek için mükemmel. Biraz dinlenme zamanı.
Enerji seviyeni söyle, rahatlatıcı bir akşam planı hazırlayayım. 🧘`,
            default: `🌆 ${timeGreeting}! Günü nasıl bitirmek istersin?

Enerji ve ruh halini söyle, akşam rutini hazırlayayım! 🌙`
        },
        gece: {
            default: `🌙 ${timeGreeting}. Gece saatlerinde hala ayaktasın.

Uyku kalitesi için ekranları kapatma zamanı yaklaşıyor.
Nasıl hissediyorsun? Uyku rutini veya rahatlatıcı öneriler için yardımcı olabilirim. 💤`
        }
    };

    const timeResponses = contextualResponses[timeContext] || contextualResponses.sabah;
    return timeResponses[detectedMood] || timeResponses.default || timeResponses.sabah?.default;
}

/**
 * Chatbot için profesyonel kişiselleştirilmiş plan oluşturucu
 * Bilimsel temelli, detaylı açıklamalarla
 */
function generateChatPlan(energy, mood, hour) {
    const timeOfDay = hour < 12 ? 'sabah' : hour < 17 ? 'öğleden sonra' : hour < 21 ? 'akşam' : 'gece';
    const intensity = energy >= 7 ? 'yüksek' : energy >= 4 ? 'orta' : 'düşük';

    const moodEmojis = {
        mutlu: '😊', mutsuz: '💙', üretken: '🚀', stresli: '🧘', yorgun: '😴', nötr: '✨'
    };

    const emoji = moodEmojis[mood] || '✨';
    const moodTurkish = {
        mutlu: 'Mutlu', mutsuz: 'Düşük Ruh Hali', üretken: 'Üretken',
        stresli: 'Stresli', yorgun: 'Yorgun', nötr: 'Nötr'
    };

    // Bilimsel circadian ritim açıklamaları
    const circadianInfo = {
        sabah: '🧬 Sabah kortizol zirvesi - en zorlu görevler için ideal zaman',
        'öğleden sonra': '🧬 Öğleden sonra koordinasyon ve reaksiyon zirvesi',
        akşam: '🧬 Akşam vücut ısısı zirvesi - fiziksel aktivite için optimal',
        gece: '🧬 Gece melatonin üretimi başlıyor - dinlenme zamanı'
    };

    // Mood bazlı bilimsel stratejiler
    const moodScience = {
        mutlu: {
            explanation: '🧠 Serotonin ve dopamin seviyen yüksek - yaratıcılık ve öğrenme için mükemmel!',
            strategy: 'Pozitif duygu durumu risk toleransını ve yaratıcılığı artırır.',
            avoid: 'Bu enerjiyi düşük değerli işlere harcama.'
        },
        mutsuz: {
            explanation: '🧠 Düşük serotonin - küçük başarılar dopamin üretecek.',
            strategy: 'Behavioral activation: Hareket etmek ruh halini iyileştirir.',
            avoid: 'Izolasyon ve atıl kalmak döngüyü kötüleştirir.'
        },
        üretken: {
            explanation: '🧠 Flow state potansiyeli yüksek - prefrontal korteks aktif.',
            strategy: 'Deep work için mükemmel. Dikkat dağıtıcıları elimine et.',
            avoid: 'Multitasking flow\'u bozar, tek işe odaklan.'
        },
        stresli: {
            explanation: '🧠 Kortizol yüksek - parasempatik sistemi aktive etmeli.',
            strategy: 'Vagus siniri stimülasyonu stresi azaltır (nefes, soğuk su).',
            avoid: 'Yoğun mental görevler stresi artırır.'
        },
        yorgun: {
            explanation: '🧠 Adenozin birikimi yüksek - enerji konservasyonu gerekli.',
            strategy: 'Restoratif aktiviteler öncelikli. Power nap (20dk) etkili olabilir.',
            avoid: 'Yüksek kognitif yük gerektiren görevler.'
        },
        nötr: {
            explanation: '🧠 Dengeli durum - esnek planlama mümkün.',
            strategy: 'İstediğin yöne kanalize edebilirsin.',
            avoid: 'Verimsiz aktivitelerle günü kaybetme.'
        }
    };

    const currentMoodScience = moodScience[mood] || moodScience.nötr;

    // Profesyonel saat bazlı aktiviteler
    const professionalSchedule = {
        sabah: {
            yüksek: [
                { time: `${hour}:00`, activity: '☕ Mindful Morning', desc: 'Bilinçli uyanış, su içme, gün niyeti belirleme' },
                { time: `${String(hour + 1).padStart(2, '0')}:00`, activity: '💪 Deep Work Block 1', desc: 'En zorlu/önemli görev - kortizol zirvesi' },
                { time: `${String(hour + 2).padStart(2, '0')}:00`, activity: '🚶 Active Break', desc: '10dk yürüyüş + su + hafif atıştırmalık' },
                { time: `${String(hour + 3).padStart(2, '0')}:00`, activity: '🎯 Deep Work Block 2', desc: 'İkinci önemli görev veya projeye devam' }
            ],
            orta: [
                { time: `${hour}:00`, activity: '🍵 Gentle Start', desc: 'Yavaş tempolu uyanış, kahvaltı hazırlığı' },
                { time: `${String(hour + 1).padStart(2, '0')}:00`, activity: '📝 Light Tasks', desc: 'Mail, organizasyon, günlük planlama' },
                { time: `${String(hour + 2).padStart(2, '0')}:00`, activity: '🧘 Movement Break', desc: '15dk stretching veya yoga' },
                { time: `${String(hour + 3).padStart(2, '0')}:00`, activity: '🔧 Medium Focus', desc: 'Orta zorlukta görevler, rutin işler' }
            ],
            düşük: [
                { time: `${hour}:00`, activity: '🛏️ Rest & Recover', desc: 'Yavaş uyan, acele etme, vücudunu dinle' },
                { time: `${String(hour + 1).padStart(2, '0')}:00`, activity: '🍳 Nourishment', desc: 'Besleyici kahvaltı, protein ağırlıklı' },
                { time: `${String(hour + 2).padStart(2, '0')}:00`, activity: '🌿 Gentle Activity', desc: 'Kısa yürüyüş veya hafif stretching' },
                { time: `${String(hour + 3).padStart(2, '0')}:00`, activity: '📖 Low-Effort Tasks', desc: 'Okuma, basit organizasyon, dinlenme' }
            ]
        },
        'öğleden sonra': {
            yüksek: [
                { time: `${hour}:00`, activity: '🎯 Peak Performance', desc: 'En yoğun odak zamanı - projeleri ilerlet' },
                { time: `${String(hour + 1).padStart(2, '0')}:00`, activity: '💻 Creative Work', desc: 'Yaratıcı düşünce, problem çözme' },
                { time: `${String(hour + 2).padStart(2, '0')}:00`, activity: '☕ Strategic Break', desc: 'Kafein boost + 15dk yürüyüş' },
                { time: `${String(hour + 3).padStart(2, '0')}:00`, activity: '📊 Execution Mode', desc: 'Toplantılar, iletişim, koordinasyon' }
            ],
            orta: [
                { time: `${hour}:00`, activity: '📋 Organization', desc: 'Görevleri gözden geçir, önceliklendir' },
                { time: `${String(hour + 1).padStart(2, '0')}:00`, activity: '🔧 Routine Tasks', desc: 'Rutin ama gerekli işler' },
                { time: `${String(hour + 2).padStart(2, '0')}:00`, activity: '🚶 Walking Meeting', desc: '20dk yürüyüş - afternoon slump\'ı aş' },
                { time: `${String(hour + 3).padStart(2, '0')}:00`, activity: '📧 Communication', desc: 'Mail, mesaj, sosyal görevler' }
            ],
            düşük: [
                { time: `${hour}:00`, activity: '🛋️ Power Rest', desc: '20dk power nap veya göz dinlendirme' },
                { time: `${String(hour + 1).padStart(2, '0')}:00`, activity: '🎵 Ambient Work', desc: 'Müzik eşliğinde hafif iş' },
                { time: `${String(hour + 2).padStart(2, '0')}:00`, activity: '☕ Caffeine Boost', desc: 'Kahve/çay molası + hava alma' },
                { time: `${String(hour + 3).padStart(2, '0')}:00`, activity: '📝 Simple Tasks', desc: 'Basit, düşük eforlu işler' }
            ]
        },
        akşam: {
            yüksek: [
                { time: `${hour}:00`, activity: '🏃 Physical Exercise', desc: 'Vücut ısısı zirvesi - optimal egzersiz zamanı' },
                { time: `${String(hour + 1).padStart(2, '0')}:00`, activity: '🍽️ Healthy Dinner', desc: 'Dengeli beslenme, protein ağırlıklı' },
                { time: `${String(hour + 2).padStart(2, '0')}:00`, activity: '📚 Learning Time', desc: 'Kişisel gelişim, yeni beceri, okuma' },
                { time: `${String(hour + 3).padStart(2, '0')}:00`, activity: '🎮 Reward Time', desc: 'Keyifli aktivite, dopamin ödülü' }
            ],
            orta: [
                { time: `${hour}:00`, activity: '🍽️ Dinner Prep', desc: 'Yemek hazırlama, mindful cooking' },
                { time: `${String(hour + 1).padStart(2, '0')}:00`, activity: '📺 Decompression', desc: 'Günün stresini atma, dinlenme' },
                { time: `${String(hour + 2).padStart(2, '0')}:00`, activity: '📖 Hobby Time', desc: 'Hobi, okuma, yaratıcı aktivite' },
                { time: `${String(hour + 3).padStart(2, '0')}:00`, activity: '🧘 Wind Down', desc: 'Gevşeme, hafif stretching' }
            ],
            düşük: [
                { time: `${hour}:00`, activity: '🛁 Self-Care', desc: 'Sıcak duş/banyo, kas gevşetme' },
                { time: `${String(hour + 1).padStart(2, '0')}:00`, activity: '🍵 Light Meal', desc: 'Hafif akşam yemeği, sindirimi kolaylaştır' },
                { time: `${String(hour + 2).padStart(2, '0')}:00`, activity: '📺 Comfort Zone', desc: 'Sevilen dizi/film, rahatlatıcı içerik' },
                { time: `${String(hour + 3).padStart(2, '0')}:00`, activity: '🌙 Early Sleep Prep', desc: 'Erken yatmaya hazırlık, ekranları kapat' }
            ]
        },
        gece: {
            yüksek: [
                { time: `${hour}:00`, activity: '📖 Calm Reading', desc: 'Kitap okuma, melatonin üretimini destekle' },
                { time: `${String(Math.min(hour + 1, 23)).padStart(2, '0')}:00`, activity: '🧘 Meditation', desc: '10dk nefes meditasyonu, zihni sakinleştir' },
                { time: `${String(Math.min(hour + 1, 23)).padStart(2, '0')}:30`, activity: '🌙 Sleep Ritual', desc: 'Ekranları kapat, oda hazırlığı' }
            ],
            orta: [
                { time: `${hour}:00`, activity: '🎵 Relaxing Music', desc: 'Sakin müzik, ambient sesler' },
                { time: `${String(Math.min(hour + 1, 23)).padStart(2, '0')}:00`, activity: '📱 Digital Sunset', desc: 'Tüm ekranları kapat' },
                { time: `${String(Math.min(hour + 1, 23)).padStart(2, '0')}:30`, activity: '🛏️ Bed Time', desc: 'Yatağa gir, 90dk uyku döngüsü başlat' }
            ],
            düşük: [
                { time: 'Şimdi', activity: '📱 Screen Off', desc: 'Tüm ekranları hemen kapat' },
                { time: '+10dk', activity: '🌙 Sleep Now', desc: 'Yatağa geç, uyku borcu telafisi' },
                { time: '', activity: '✨ İyi Uykular', desc: 'Vücudun dinlenmeye ihtiyaç duyuyor' }
            ]
        }
    };

    const schedule = professionalSchedule[timeOfDay]?.[intensity] || professionalSchedule.sabah.orta;

    // Mood bazlı ek öneriler
    const moodSpecificTips = {
        mutlu: [
            '🌟 Bu enerjiyle zor görevleri tackle et',
            '💡 Yaratıcı projeler için ideal zaman',
            '🤝 Sosyal aktiviteler pozitifliği artırır'
        ],
        mutsuz: [
            '💙 Kendine gentle ol, küçük adımlar yeterli',
            '🚶 10dk yürüyüş ruh halini iyileştirir',
            '☀️ Güneş ışığı serotonin üretir'
        ],
        üretken: [
            '🎯 Flow state\'te kal, interruption\'ları minimize et',
            '⏱️ 90dk deep work bloklarını kullan',
            '🧠 Mükemmeliyetçiliği bırak, done > perfect'
        ],
        stresli: [
            '🫁 Her saat başı 4-7-8 nefes yap',
            '💧 Bol su iç, dehidrasyon stresi artırır',
            '🌿 Doğada 20dk stres hormonlarını düşürür'
        ],
        yorgun: [
            '😴 Power nap (20dk) enerjiyi yeniler',
            '☕ Kafein öğleden sonradan sonra dikkat',
            '🍎 Protein ve kompleks karbonhidrat enerji verir'
        ],
        nötr: [
            '✨ Günü pozitife yönlendir',
            '🎯 Bir ana hedef belirle',
            '📝 Küçük wins büyük motivasyon getirir'
        ]
    };

    const tips = moodSpecificTips[mood] || moodSpecificTips.nötr;

    // Plan çıktısını formatla
    const planLines = [
        `═══════════════════════════════════════`,
        `${emoji} KİŞİSELLEŞTİRİLMİŞ ${timeOfDay.toUpperCase()} PLANI`,
        `═══════════════════════════════════════`,
        ``,
        `📊 **Analiz Sonuçları:**`,
        `   • Enerji: ${energy}/10 (${intensity} yoğunluk)`,
        `   • Ruh Hali: ${moodTurkish[mood] || mood}`,
        `   • Zaman: ${timeOfDay.charAt(0).toUpperCase() + timeOfDay.slice(1)}`,
        ``,
        circadianInfo[timeOfDay],
        ``,
        currentMoodScience.explanation,
        ``,
        `───────────────────────────────────────`,
        `📅 PROGRAMIN`,
        `───────────────────────────────────────`,
        ``,
        ...schedule.map(s => `${s.time} │ ${s.activity}\n         └─ ${s.desc}`),
        ``,
        `───────────────────────────────────────`,
        `💡 MOOD'UNA ÖZEL ÖNERİLER`,
        `───────────────────────────────────────`,
        ``,
        ...tips,
        ``,
        `⚠️ DİKKAT: ${currentMoodScience.avoid}`,
        ``,
        `═══════════════════════════════════════`,
        `🎯 Farklı enerji/mood için yeni plan iste!`,
        `═══════════════════════════════════════`
    ];

    return planLines.join('\n');
}

/**
 * POST /api/sentiment
 * Duygu analizi
 */
app.post("/api/sentiment", async (req, res) => {
    try {
        const { text } = req.body;
        if (!text?.trim()) return res.status(400).json({ error: "Metin boş olamaz." });

        const result = sentiment.analyze(text, { language: 'tr' });
        const { score, comparative } = result;

        let sentimentLabel = "Nötr";
        if (score > 1) sentimentLabel = "Pozitif";
        else if (score < -1) sentimentLabel = "Negatif";

        // ML sınıflandırma
        const mlResult = classifyMood(text);

        return res.json({
            score,
            comparative,
            label: sentimentLabel,
            ml_category: mlResult.category,
            ml_confidence: mlResult.confidence,
            description: `Metin duygusu: ${sentimentLabel} (ML: ${mlResult.category}, güven: %${Math.round(mlResult.confidence * 100)})`
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ error: "Sentiment analizi başarısız" });
    }
});

// Eski sentiment endpoint
app.post("/sentiment", async (req, res) => {
    try {
        const { text } = req.body;
        if (!text?.trim()) return res.status(400).json({ error: "Metin boş olamaz." });

        const result = sentiment.analyze(text, { language: 'tr' });
        return res.json({
            score: result.score,
            comparative: result.comparative,
            label: result.score > 1 ? "Pozitif" : result.score < -1 ? "Negatif" : "Nötr"
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ error: "Sentiment analizi başarısız" });
    }
});

/**
 * GET /api/sync/pull
 * Kullanıcının tüm verilerini çek
 */
app.get("/api/sync/pull", authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;

        // Plan geçmişi
        const moodLogs = await MoodLog.find({ userId })
            .sort({ createdAt: -1 })
            .limit(50)
            .lean();

        const planHistory = moodLogs.map(log => ({
            id: log._id,
            timestamp: log.createdAt,
            energy: log.energy,
            mood: log.mood,
            plan: log.plan ? log.plan.substring(0, 500) : '',
            mlAnalysis: log.mlAnalysis ? {
                category: log.mlAnalysis.category,
                confidence: log.mlAnalysis.confidence
            } : null
        }));

        // Chat geçmişi (varsa)
        let chatHistory = [];
        try {
            const user = await User.findById(userId);
            if (user.chatHistory) {
                chatHistory = user.chatHistory;
            }
        } catch (e) {
            console.warn('Chat history alınamadı:', e);
        }

        // Settings
        const userSettings = await User.findById(userId).select('settings').lean();

        res.json({
            planHistory,
            chatHistory,
            settings: userSettings.settings || {},
            lastSync: new Date().toISOString()
        });

    } catch (error) {
        console.error('Sync pull error:', error);
        res.status(500).json({ error: 'Senkronizasyon başarısız' });
    }
});

/**
 * POST /api/sync/push
 * Kullanıcının yerel değişikliklerini kaydet
 */
app.post("/api/sync/push", authenticateToken, async (req, res) => {
    try {
        const { type, data, timestamp } = req.body;
        const userId = req.user.id;

        switch (type) {
            case 'chatHistory':
                await User.findByIdAndUpdate(userId, {
                    $set: {
                        chatHistory: data,
                        'stats.lastActiveDate': new Date()
                    }
                });
                break;

            case 'completedActivities':
                // Tamamlanan aktiviteleri kullanıcı stats'ına ekle
                const completedCount = Array.isArray(data) ? data.length : Object.keys(data).length;
                await User.findByIdAndUpdate(userId, {
                    $inc: { 'stats.totalCompletedActivities': completedCount },
                    $set: { 'stats.lastActiveDate': new Date() }
                });
                break;

            case 'settings':
                await User.findByIdAndUpdate(userId, {
                    $set: { settings: data }
                });
                break;

            case 'currentPlan':
                // Mevcut planı kullanıcıya kaydet
                await User.findByIdAndUpdate(userId, {
                    $set: {
                        currentPlan: data,
                        'stats.lastActiveDate': new Date()
                    }
                });
                break;

            default:
                console.warn('Bilinmeyen sync type:', type);
        }

        res.json({
            success: true,
            type,
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('Sync push error:', error);
        res.status(500).json({ error: 'Senkronizasyon kaydetme başarısız' });
    }
});

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/stats", statsRoutes);

/**
 * 📚 API Documentation - Swagger UI
 */
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const swaggerOptions = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'FlowMate API',
            version: '1.0.0',
            description: 'FlowMate - AI Destekli Kişisel Planlayıcı API Dokümantasyonu'
        },
        servers: [
            {
                url: process.env.API_URL || 'http://localhost:4000',
                description: 'Development Server'
            }
        ]
    },
    apis: [
        path.join(__dirname, './routes/*.js'),
        path.join(__dirname, './server.pro.js')
    ]
};

const specs = swaggerJsdoc(swaggerOptions);

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs, {
    explorer: true,
    customCss: '.swagger-ui .topbar { display: none }'
}));

/**
 * GET /api/csrf-token
 * CSRF token döndürür
 */
app.get("/api/csrf-token", getCSRFToken);

/**
 * GET /api/health
 * Sistem sağlık kontrolü
 */
app.get("/api/health", (req, res) => {
    const modelEval = getModelEvaluation();
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        database: dbConnected ? 'mongodb' : 'json-fallback',
        ml_model: {
            accuracy: modelEval?.accuracy,
            classes: modelEval?.classMetrics ? Object.keys(modelEval.classMetrics) : []
        }
    });
});

/**
 * GET /api/model-info
 * ML model bilgisi
 */
app.get("/api/model-info", (req, res) => {
    const evaluation = getModelEvaluation();
    res.json({
        name: 'Naive Bayes Classifier',
        language: 'Türkçe',
        task: 'Ruh Hali Sınıflandırma',
        evaluation
    });
});

// ==========================================
// 🌐 FRONTEND STATIC SERVING (Safari Uyumlu)
// ==========================================
// Production build'i Express üzerinden servis et.
// Bu sayede tek port (4000) üzerinden hem API hem frontend çalışır.
// Safari dahil tüm tarayıcılarda sorunsuz açılır.

const FRONTEND_DIST = path.join(__dirname, '..', 'frontend', 'dist');

if (fs.existsSync(FRONTEND_DIST)) {
    // Static dosyaları servis et (JS, CSS, images vb.)
    app.use(express.static(FRONTEND_DIST));

    // SPA fallback: API rotaları dışındaki tüm GET isteklerini index.html'e yönlendir
    app.get('*', (req, res) => {
        // API isteklerini atla
        if (req.path.startsWith('/api') || req.path.startsWith('/auth') ||
            req.path.startsWith('/ai-plan') || req.path.startsWith('/chat') ||
            req.path.startsWith('/chatbot') || req.path.startsWith('/sentiment')) {
            return res.status(404).json({ error: 'Endpoint bulunamadı' });
        }
        res.sendFile(path.join(FRONTEND_DIST, 'index.html'));
    });

    console.log('🌐 Frontend static serving aktif (Safari uyumlu)');
} else {
    console.log('⚠️ Frontend dist klasörü bulunamadı. Sadece API modu.');
}

// ==========================================
// 🚀 SUNUCU BAŞLATMA
// ==========================================

const PORT = process.env.PORT || 4000;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n✅ FlowMate Backend ${PORT} portunda çalışıyor`);
    console.log(`📊 Veritabanı: ${dbConnected ? 'MongoDB' : 'JSON Fallback'}`);
    console.log(`🌐 CORS: ${process.env.CORS_ORIGIN || 'localhost'}`);
    console.log(`📱 Safari/Tüm Tarayıcılar: http://localhost:${PORT}/\n`);
});
