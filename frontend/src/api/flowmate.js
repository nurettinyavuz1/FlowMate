// 📡 Günlük plan için backend'e istek atan fonksiyon (ML entegrasyonlu)
export async function getPlan(energy, mood) {
  const response = await fetch("http://localhost:4000/ai-plan", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ energy, mood }),
  });

  if (!response.ok) {
    throw new Error("Plan isteği başarısız oldu");
  }

  const data = await response.json();
  return data;
}

// 💬 Chatbot için backend'e istek atan fonksiyon
export async function sendChatMessage(message, mlContext = null) {
  const body = mlContext ? { message, ml_context: mlContext } : { message };

  const response = await fetch("http://localhost:4000/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.reply || "Chat isteği başarısız oldu");
  }

  const data = await response.json();
  return data.reply;
}

// 🤖 Sentiment analizi için backend'e istek atan fonksiyon (ML)
export async function analyzeSentiment(text) {
  const response = await fetch("http://localhost:4000/sentiment", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ text }),
  });

  if (!response.ok) {
    throw new Error("Sentiment analizi başarısız");
  }

  return await response.json();
}
