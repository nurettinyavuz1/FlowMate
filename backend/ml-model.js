/**
 * FlowMate ML Model - Naive Bayes Tabanlı Ruh Hali Sınıflandırıcı
 * 
 * Bu modül gerçek bir makine öğrenmesi sistemi kullanır:
 * - Naive Bayes sınıflandırıcı ile eğitim
 * - Olasılıksal tahmin ve güven skoru
 * - Model değerlendirme metrikleri
 */

import NaiveBayesClassifier from './naive-bayes-classifier.js';
import trainingData from './training-data.json' with { type: 'json' };

// Global sınıflandırıcı instance
const classifier = new NaiveBayesClassifier();
let modelEvaluation = null;

/**
 * Modeli başlat ve eğit
 */
function initializeModel() {
  console.log('\n========================================');
  console.log('🚀 FlowMate ML Model Başlatılıyor...');
  console.log('========================================\n');

  // Eğitim/test ayrımı (%80 eğitim, %20 test)
  const { trainData, testData } = NaiveBayesClassifier.trainTestSplit(trainingData, 0.2);

  console.log(`📊 Veri bölümü: ${trainData.length} eğitim, ${testData.length} test\n`);

  // Modeli eğit
  const stats = classifier.train(trainData);
  console.log('\n📈 Model İstatistikleri:');
  console.log(JSON.stringify(stats, null, 2));

  // Modeli değerlendir
  modelEvaluation = classifier.evaluate(testData);

  console.log('\n========================================');
  console.log('📊 MODEL DEĞERLENDİRME SONUÇLARI');
  console.log('========================================');
  console.log(`✅ Accuracy (Doğruluk): ${Math.round(modelEvaluation.accuracy * 100)}%`);
  console.log(`📝 Test örnekleri: ${modelEvaluation.totalSamples}`);
  console.log(`✓ Doğru tahmin: ${modelEvaluation.correctPredictions}`);

  console.log('\n📊 Sınıf Bazlı Metrikler:');
  for (const [cls, metrics] of Object.entries(modelEvaluation.classMetrics)) {
    console.log(`  ${cls}: Precision=${metrics.precision}, Recall=${metrics.recall}, F1=${metrics.f1}`);
  }
  console.log('========================================\n');

  return modelEvaluation;
}

// Model başlangıçta eğitiliyor
initializeModel();

/**
 * Ruh halini sınıflandır (Hibrit: Direkt eşleme + Naive Bayes ML)
 * 
 * Kısa UI seçimleri için direkt eşleme, uzun metin için ML kullanır
 */
function classifyMood(text) {
  const lowerText = text.toLowerCase().trim();

  // DİREKT EŞLEME: UI'dan gelen tek kelimelik seçimler için
  // Bu, frontend chip'lerinin doğru sınıflandırılmasını garantiler
  const directMappings = {
    'mutlu': { category: 'mutlu', confidence: 0.95 },
    'uzgun': { category: 'mutsuz', confidence: 0.95 },
    'üzgün': { category: 'mutsuz', confidence: 0.95 },
    'stresli': { category: 'mutsuz', confidence: 0.90 },
    'yorgun': { category: 'mutsuz', confidence: 0.85 },
    'odakli': { category: 'üretken', confidence: 0.95 },
    'odaklı': { category: 'üretken', confidence: 0.95 }
  };

  // Eğer direkt eşleşme varsa, onu kullan
  if (directMappings[lowerText]) {
    const mapping = directMappings[lowerText];
    return {
      category: mapping.category,
      confidence: mapping.confidence,
      probabilities: { [mapping.category]: mapping.confidence },
      matchedWords: [lowerText],
      modelType: 'Direct Mapping + Naive Bayes',
      modelAccuracy: modelEvaluation?.accuracy || null,
      classificationMethod: 'direct'
    };
  }

  // Aksi halde Naive Bayes ML kullan
  const result = classifier.predict(text);

  return {
    category: result.prediction,
    confidence: result.confidence,
    probabilities: result.probabilities,
    matchedWords: result.matchedWords,
    modelType: 'Naive Bayes',
    modelAccuracy: modelEvaluation?.accuracy || null,
    classificationMethod: 'ml'
  };
}

/**
 * Zaman bazlı tavsiye üreteci
 */
function getTimeOfDay() {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'sabah';
  if (hour >= 12 && hour < 17) return 'öğle';
  if (hour >= 17 && hour < 21) return 'akşam';
  return 'gece';
}

/**
 * Ruh haline ve zamana göre tavsiye üret
 */
function generateMoodAwareAdvice(moodCategory, energy) {
  const timeOfDay = getTimeOfDay();

  const adviceMap = {
    mutsuz: {
      sabah: {
        low: "Güne yavaş başla. Hafif bir kahvaltı ve sessiz müzik moralini yükseltebilir.",
        medium: "Sabah yürüyüşü moral için harika. Güneş ışığı al ve derin nefesler yap.",
        high: "Enerjini kullan! Spor veya aktif bir aktivite stresini azaltabilir."
      },
      öğle: {
        low: "Öğlen molası ver. Kısa bir şekerleme veya meditasyon yap.",
        medium: "Dışarı çık, temiz hava al. Bir arkadaşınla öğle yemeği ye.",
        high: "Sosyal aktivite planla. İnsanlarla vakit geçirmek moralini yükseltir."
      },
      akşam: {
        low: "Kendine nazik davran. Sıcak bir duş ve erken yatmayı düşün.",
        medium: "Sevdiğin bir film veya dizi izle. Rahatlatıcı aktiviteler yap.",
        high: "Arkadaşlarla buluş veya hobi aktivitesi yap. Akşam enerjini değerlendir."
      },
      gece: {
        low: "Dinlenme zamanı. Rahatlatıcı müzik dinle ve uyumaya hazırlan.",
        medium: "Günü değerlendir, minnettar olduğun şeyleri düşün. Yarın daha iyi olacak.",
        high: "Geç saatte aktif kalma. Enerjini yarına sakla ve erken uyu."
      }
    },
    nötr: {
      sabah: {
        low: "Kahvaltıyı atlama, güne enerji ile başla.",
        medium: "Günlük rutinini takip et. Belki yeni bir şey deneyebilirsin.",
        high: "Harika bir sabah enerjin var! Önemli işleri bu saatlere planla."
      },
      öğle: {
        low: "Enerjin düşük, hafif bir öğle yemeği ve kısa mola faydalı olur.",
        medium: "Öğleden sonra için bir hedef belirle. Küçük adımlarla ilerle.",
        high: "Üretken saatlerin! Zorlu görevleri şimdi halletmeyi düşün."
      },
      akşam: {
        low: "Günü tamamla ve dinlenmeye başla. Yarın için plan yap.",
        medium: "Akşamı değerlendir. Hobi veya kişisel gelişim için zaman ayır.",
        high: "Akşam enerjini sosyal aktivite veya egzersiz için kullan."
      },
      gece: {
        low: "Uyku zamanı yaklaşıyor. Ekran süresini azalt.",
        medium: "Kitap okuma veya meditasyon zamanı. Zihni dinlendir.",
        high: "Geç saatlere kadar aktif kalma. Uyku kalitesi için sakinleş."
      }
    },
    mutlu: {
      sabah: {
        low: "Güzel bir ruh halin var! Hafif başla ve enerjini koru.",
        medium: "Harika başlangıç! Bu pozitif enerjiyi güne yay.",
        high: "Muhteşem sabah! Büyük hedefler için ideal zaman."
      },
      öğle: {
        low: "Mutluluğu koru. Hafif yemek ve kısa mola ile enerji topla.",
        medium: "Bu güzel ruh halini paylaş. Birileriyle sohbet et.",
        high: "Tam performans zamanı! Yaratıcı ve sosyal aktiviteler için harika."
      },
      akşam: {
        low: "Güzel geçen günü kutla. Kendine ödül ver.",
        medium: "Sevdiklerinle vakit geçir. Mutluluğu paylaş.",
        high: "Sosyal aktivite planla. Bu enerjiyle harika anılar biriktir."
      },
      gece: {
        low: "Güzel bir gün oldu. Minnetle uykuya dal.",
        medium: "Günü değerlendir. Yarın için pozitif planlar yap.",
        high: "Bu enerjiyi yarına taşı. Kaliteli uyku için sakinleşmeye başla."
      }
    },
    üretken: {
      sabah: {
        low: "Odaklanma modundasın ama enerjin düşük. Kahve ve kısa molalarla başla.",
        medium: "Mükemmel odaklanma zamanı! En önemli görevi şimdi tamamla.",
        high: "Altın saatler! Büyük projelere odaklan, dikkat dağıtıcıları kapat."
      },
      öğle: {
        low: "Pomodoro tekniği kullan. 25 dakika çalış, 5 dakika mola.",
        medium: "Verimli devam et. Öğle yemeğini atlamadan çalış.",
        high: "Süper üretkenlik! Zorlu görevleri şimdi bitir."
      },
      akşam: {
        low: "Günlük hedefleri tamamla ve yarına bırakılacakları listele.",
        medium: "Akşam saatlerinde hafif görevlere geç. Ağır işleri yarına bırak.",
        high: "Akşam enerjisi nadir! Değerlendir ama aşırıya kaçma."
      },
      gece: {
        low: "Bugün yeterince üretken oldun. Dinlenme zamanı.",
        medium: "Yarın için hazırlık yap ama çalışmayı bırak.",
        high: "Gece çalışması yerine erken uyu, yarın daha verimli ol."
      }
    }
  };

  let energyLevel = "medium";
  if (energy <= 3) energyLevel = "low";
  else if (energy >= 7) energyLevel = "high";

  const advice = adviceMap[moodCategory]?.[timeOfDay]?.[energyLevel];

  return {
    advice: advice || "Bugün için özel tavsiye: Kendine iyi bak ve dinlen.",
    timeOfDay,
    energyLevel
  };
}

/**
 * Model değerlendirme sonuçlarını getir
 */
function getModelEvaluation() {
  return modelEvaluation;
}

export { classifyMood, generateMoodAwareAdvice, getModelEvaluation, getTimeOfDay };
