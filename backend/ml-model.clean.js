// Cleaned simple ML model for mood classification (Turkish)
const moodKeywords = {
  mutsuz: ["mutsuz", "kötü", "depresif", "hüzünlü", "üzgün", "berbat"],
  nötr: ["nötr", "normal", "tamam", "fena değil", "hallederim"],
  mutlu: ["mutlu", "iyi", "güzel", "harika", "süper", "mükemmel", "sevinçli", "neşeli", "heyecanlı"]
};

function classifyMood(text) {
  const lowerText = (text || "").toLowerCase();
  let scores = { mutsuz: 0, nötr: 0, mutlu: 0 };

  for (const [category, keywords] of Object.entries(moodKeywords)) {
    for (const keyword of keywords) {
      if (lowerText.includes(keyword)) scores[category] += 1;
    }
  }

  let maxCategory = "nötr";
  let maxScore = scores.nötr;
  for (const [category, score] of Object.entries(scores)) {
    if (score > maxScore) {
      maxScore = score;
      maxCategory = category;
    }
  }

  return {
    category: maxCategory,
    confidence: maxScore / Math.max(1, lowerText.split(/\s+/).length),
    scores
  };
}

function generateMoodAwareAdvice(moodCategory, energy) {
  const adviceMap = {
    mutsuz: { low: "Kendine nazik davran. Hafif yürüyüş veya müzik dinle.", high: "Dışarı çık, arkadaşlarla vakit geçir." },
    nötr: { low: "Dinlenmeyi düşün. Kısa bir meditasyon uygundur.", high: "Yeni bir şeye başlamak için iyi zaman." },
    mutlu: { low: "Hafif hareketle enerjini artır.", high: "Sosyal bir aktivite planla." }
  };
  const energyLevel = energy > 5 ? "high" : "low";
  return adviceMap[moodCategory]?.[energyLevel] || "Kişisel tavsiye almak için bir öneri yapılamıyor.";
}

export { classifyMood, generateMoodAwareAdvice };