import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import OpenAI from "openai";
import Sentiment from "sentiment";
import authRoutes from "./authRoutes.js";
import { classifyMood, generateMoodAwareAdvice, getModelEvaluation, getTimeOfDay } from "./ml-model.js";

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());
const sentiment = new Sentiment();

// Türkçe duygu sözlüğü
const turkishLexicon = {
  // Pozitif kelimeler (+1 ile +5 arası)
  "mutlu": 3, "mutluyum": 3, "harika": 4, "süper": 4, "mükemmel": 5,
  "güzel": 2, "iyi": 2, "iyiyim": 2, "sevinçli": 3, "neşeli": 3,
  "heyecanlı": 3, "heyecanlıyım": 3, "muhteşem": 4, "enfes": 4, "şahane": 4,
  "başarılı": 3, "enerjik": 2, "rahat": 2, "rahatım": 2, "huzurlu": 3,
  "seviyorum": 3, "sevindim": 3, "keyifli": 3, "keyifliyim": 3,
  "umutlu": 2, "umutluyum": 2, "olumlu": 2, "pozitif": 2,
  "teşekkür": 2, "teşekkürler": 2, "sağol": 2, "minnettar": 3,
  "harikasın": 4, "süpersin": 4, "efsane": 4, "memnun": 3, "memnunum": 3,

  // Negatif kelimeler (-1 ile -5 arası)
  "mutsuz": -3, "mutsuzum": -3, "kötü": -2, "berbat": -4, "üzgün": -3,
  "üzgünüm": -3, "hüzünlü": -3, "depresif": -4, "yorgun": -2, "yorgunum": -2,
  "stresli": -3, "stresliyim": -3, "sinirli": -3, "sinliryim": -3,
  "endişeli": -2, "endişeliyim": -2, "kaygılı": -2, "kaygılıyım": -2,
  "korkmuş": -3, "korktum": -3, "korkuyorum": -3, "ağlıyorum": -3,
  "sıkıldım": -2, "sıkıcı": -2, "bezgin": -3, "bıktım": -3,
  "umutsuz": -4, "umutsuzum": -4, "çaresiz": -4, "bitkin": -3,
  "nefret": -4, "kızgın": -3, "kızgınım": -3, "öfkeli": -3,
  "hayal kırıklığı": -3, "hayal kırıklığına uğradım": -3,
  "korkutucu": -3, "korkunç": -4, "berbat": -4, "rezalet": -4,
  "fena": -2, "fenayım": -2, "hasta": -2, "hastayım": -2
};

// Türkçe sözlüğü sentiment'e kaydet
sentiment.registerLanguage('tr', { labels: turkishLexicon });

app.use((req, res, next) => {
  console.log(`➡️ ${req.method} ${req.url}`);
  next();
});

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

function validateInputs(energy, mood) {
  if (!energy || !mood) return "Enerji ve ruh hali boş bırakılamaz.";
  const energyNum = Number(energy);
  if (isNaN(energyNum) || energyNum < 1 || energyNum > 10) {
    return "Enerji 1 ile 10 arasında bir sayı olmalıdır.";
  }
  if (typeof mood !== "string" || mood.length < 2) return "Ruh hali en az 2 karakter olmalıdır.";
  return null;
}

app.use("/auth", authRoutes);

app.post("/ai-plan", async (req, res) => {
  try {
    const { energy, mood } = req.body;
    const validationError = validateInputs(energy, mood);
    if (validationError) return res.status(400).json({ error: validationError });

    // ML: Ruh halinin sınıflandırılması (Naive Bayes makine öğrenmesi modeli)
    const moodClassification = classifyMood(mood);
    const adviceResult = generateMoodAwareAdvice(moodClassification.category, Number(energy));

    // DEBUG: Girdileri ve sonuçları logla
    console.log("🔍 DEBUG - Mood girdi:", mood);
    console.log("🔍 DEBUG - ML Sonuç:", JSON.stringify(moodClassification, null, 2));
    console.log("🔍 DEBUG - Zaman:", adviceResult.timeOfDay);

    const prompt = `Kullanıcı günlük plan istiyor. 
Enerji: ${energy}/10
Ruh hali: ${mood}
Ruh hali kategorisi (Naive Bayes ML ile sınıflandırıldı): ${moodClassification.category}
Güven oranı: %${Math.round(moodClassification.confidence * 100)}
Zaman dilimi: ${adviceResult.timeOfDay}
Makine öğrenmesi tavsiyesi: ${adviceResult.advice}

Bunu dikkate alarak özel bir günlük plan oluştur.`;

    const response = await client.responses.create({ model: "gpt-4.1-mini", input: prompt });
    const plan = response.output?.[0]?.content?.[0]?.text || "Bugün için öneri bulunamadı.";
    return res.json({
      plan,
      ml_analysis: {
        mood_category: moodClassification.category,
        confidence: moodClassification.confidence,
        probabilities: moodClassification.probabilities,
        model_type: moodClassification.modelType,
        model_accuracy: moodClassification.modelAccuracy,
        time_of_day: adviceResult.timeOfDay,
        energy_level: adviceResult.energyLevel,
        ml_advice: adviceResult.advice
      }
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ plan: "Şu anda AI yanıt vermiyor." });
  }
});

app.post("/chat", async (req, res) => {
  try {
    const { message, ml_context } = req.body;
    if (!message || message.trim().length < 1) return res.status(400).json({ error: "Mesaj boş olamaz." });

    // Eğer frontend ML bağlamı gönderirse, OpenAI prompt'una ekle
    let mlNote = "";
    if (ml_context) {
      const { mood_category, confidence, ml_advice } = ml_context;
      mlNote = `\n
ML Analizi:\n- Kategori: ${mood_category}\n- Güven: ${confidence}\n- Tavsiye: ${ml_advice}\n`;
    }

    const prompt = `Sen FlowMate'in sohbet asistanısın. Kullanıcının mesajı: "${message}" ${mlNote}`;
    const response = await client.responses.create({ model: "gpt-4.1-mini", input: prompt });
    const reply = response.output?.[0]?.content?.[0]?.text || "Şu an cevap veremedim.";
    return res.json({ reply });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ reply: "Hata" });
  }
});

app.post("/sentiment", async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || text.trim().length < 1) return res.status(400).json({ error: "Metin boş olamaz." });

    // Türkçe sözlükle analiz et
    const result = sentiment.analyze(text, { language: 'tr' });
    const score = result.score;
    const comparative = result.comparative;

    // Kelime bazlı eşleşme sayısı
    const matchedWords = result.positive.length + result.negative.length;
    const totalWords = text.split(/\s+/).filter(w => w.length > 1).length;

    // GÜÇLÜ KELİMELERE GÖRE DİNAMİK GÜVEN HESAPLAMASI
    const strongWords = ["harika", "mükemmel", "muhteşem", "süper", "berbat", "korkunç", "depresif", "efsane"];
    const mediumWords = ["mutlu", "iyi", "güzel", "kötü", "üzgün", "heyecanlı", "keyifli"];

    // Eşleşen kelimelerin gücünü hesapla
    let wordStrength = 0.65; // varsayılan minimum
    const allMatchedWords = [...result.positive, ...result.negative].map(w => w.toLowerCase());

    for (const word of allMatchedWords) {
      if (strongWords.some(sw => word.includes(sw))) {
        wordStrength = Math.max(wordStrength, 0.90);
      } else if (mediumWords.some(mw => word.includes(mw))) {
        wordStrength = Math.max(wordStrength, 0.80);
      }
    }

    // Güven hesaplaması
    let confidence = 0;
    if (matchedWords > 0) {
      // Kelime gücü ağırlıklı güven - eşleşme varsa minimum %65
      const intensityBonus = Math.min(0.1, Math.abs(score) / 20); // yüksek skor = bonus
      confidence = Math.min(0.95, wordStrength + intensityBonus);
    }

    let sentimentLabel = "Nötr";
    if (score > 0) sentimentLabel = "Olumlu";
    else if (score < 0) sentimentLabel = "Olumsuz";

    return res.json({
      score,
      comparative,
      label: sentimentLabel,
      confidence: Math.round(confidence * 100) / 100,
      matchedWords,
      description: `Metin duygusu: ${sentimentLabel} (skor: ${score}, güven: %${Math.round(confidence * 100)})`
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Sentiment analizi başarısız" });
  }
});

app.post("/chatbot", async (req, res) => {
  try {
    const { message } = req.body;
    if (!message || message.trim().length < 1) return res.status(400).json({ error: "Mesaj boş olamaz." });
    const prompt = `Sen FlowMate uygulamasının yardımcı chatbotusun. Kullanıcının sorusu: "${message}"`;
    const response = await client.responses.create({ model: "gpt-4.1-mini", input: prompt });
    const reply = response.output?.[0]?.content?.[0]?.text || "Şu an cevap veremedim.";
    return res.json({ reply });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ reply: "Hata" });
  }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, '0.0.0.0', () => console.log(`✅ FlowMate backend ${PORT} portunda çalışıyor`));
