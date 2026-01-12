import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import OpenAI from "openai";
import Sentiment from "sentiment";
import authRoutes from "./authRoutes.fixed.js";
import { classifyMood, generateMoodAwareAdvice } from "./ml-model.clean.js";

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());
const sentiment = new Sentiment();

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

    // ML: Ruh halinin sınıflandırılması (yerel makine öğrenmesi modeli)
    const moodClassification = classifyMood(mood);
    const mlAdvice = generateMoodAwareAdvice(moodClassification.category, Number(energy));

    const prompt = `Kullanıcı günlük plan istiyor. 
Enerji: ${energy}/10
Ruh hali: ${mood}
Ruh hali kategorisi (ML tarafından sınıflandırıldı): ${moodClassification.category}
Makine öğrenmesi tavsiyesi: ${mlAdvice}

Bunu dikkate alarak özel bir günlük plan oluştur.`;
    
    const response = await client.responses.create({ model: "gpt-4.1-mini", input: prompt });
    const plan = response.output?.[0]?.content?.[0]?.text || "Bugün için öneri bulunamadı.";
    return res.json({ 
      plan,
      ml_analysis: {
        mood_category: moodClassification.category,
        confidence: moodClassification.confidence,
        ml_advice: mlAdvice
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
    
    const result = sentiment.analyze(text);
    const score = result.score;
    const comparative = result.comparative;
    
    let sentimentLabel = "Nötr";
    if (score > 0) sentimentLabel = "Olumlu";
    else if (score < 0) sentimentLabel = "Olumsuz";
    
    return res.json({ 
      score, 
      comparative, 
      label: sentimentLabel,
      description: `Metin duygusu: ${sentimentLabel} (skor: ${score})`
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
app.listen(PORT, '0.0.0.0', () => console.log(`✅ FlowMate backend ${PORT} portunda çalışıyor (0.0.0.0)`));
