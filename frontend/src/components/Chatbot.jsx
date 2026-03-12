import React, { useState, useRef, useEffect } from "react";
import { analyzeSentiment, sendChatMessage } from "../api/flowmate";

export default function Chatbot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(() => {
    // localStorage'dan konuşma geçmişi yükle
    try {
      const saved = localStorage.getItem('flowmate-chat-history');
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed.length > 0 ? parsed : [{ from: "bot", text: "Merhaba 👋 Sana nasıl yardımcı olabilirim?" }];
      }
    } catch (e) {
      console.warn('Chat history yükleme hatası:', e);
    }
    return [{ from: "bot", text: "Merhaba 👋 Sana nasıl yardımcı olabilirim?" }];
  });
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const listRef = useRef(null);

  // Konuşma geçmişini localStorage'a kaydet
  useEffect(() => {
    try {
      localStorage.setItem('flowmate-chat-history', JSON.stringify(messages));
    } catch (e) {
      console.warn('Chat history kaydetme hatası:', e);
    }
  }, [messages]);

  // Plan context'ini localStorage'dan al
  const getPlanContext = () => {
    try {
      const planData = localStorage.getItem('flowmate-current-plan');
      if (planData) {
        const parsed = JSON.parse(planData);
        return {
          hasStructured: !!parsed.planStructured,
          sections: parsed.planStructured?.sections || null,
          planText: parsed.plan || null,
          energy: parsed.energy,
          mood: parsed.mood,
          timestamp: parsed.timestamp
        };
      }
    } catch (e) {
      console.warn('Plan context alma hatası:', e);
    }
    return null;
  };

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, open]);

  // Temizleme: markdown, yatay çizgiler ve kutu çizim karakterlerini kaldır
  const cleanText = (text) => {
    if (typeof text !== "string") return String(text);
    let s = text.replace(/\*+/g, "");
    s = s.replace(/#/g, "");
    // Divider regex: ASCII (---) ve Unicode kutu çizim karakterleri (─═━┄┅┈┉)
    const dividerRegex = /^[\u2500-\u257F\u2550-\u256C\-=_~]{2,}$/;
    s = s.split(/\r?\n/)
      .map((ln) => {
        const cleaned = ln.replace(/^\s*(?:[-*]|\d+\.)\s+/, "").trim();
        // Divider satırlarını boş string yap (sonra boşluk olarak render edilecek)
        return dividerRegex.test(cleaned) ? "" : cleaned;
      })
      .join("\n");
    return s;
  };

  const renderMessage = (m) => {
    const text = cleanText(m.text);
    if (!text.includes("\n")) return <span>{text}</span>;
    const parts = text.split(/\n/).map((ln) => ln.trim());
    return (
      <ul style={{ paddingLeft: 0, margin: 0, listStyle: "none" }}>
        {parts.map((ln, idx) => {
          if (!ln) return <li key={idx} style={{ height: 10 }} />;
          return (
            <li key={idx} style={{ fontSize: 13, marginBottom: 6, display: "flex", alignItems: "flex-start" }}>
              <span style={{ width: 8, height: 8, background: "#7c3aed", borderRadius: 8, display: "inline-block", marginRight: 8, marginTop: 6, flexShrink: 0 }} />
              <span style={{ flex: 1 }}>{ln}</span>
            </li>
          );
        })}
      </ul>
    );
  };

  const sendMessage = async () => {
    if (!input.trim()) return;
    const userMessage = input;
    setInput("");
    setMessages((prev) => [...prev, { from: "user", text: userMessage, timestamp: new Date().toISOString() }]);
    setLoading(true);

    try {
      let mlContext = null;
      try {
        const ml = await analyzeSentiment(userMessage);
        mlContext = { mood_category: String(ml.label || "nötr").toLowerCase(), confidence: ml.score || 0, ml_advice: ml.description || "" };
      } catch (e) {
        console.warn("ML analiz başarısız:", e);
      }

      // Plan context'ini ekle
      const planContext = getPlanContext();

      const reply = await sendChatMessage(userMessage, mlContext, planContext).catch(() => "Üzgünüm, şu an cevap veremiyorum.");
      setMessages((prev) => [...prev, { from: "bot", text: reply, ml: mlContext, timestamp: new Date().toISOString() }]);
    } catch (err) {
      console.error(err);
      setMessages((prev) => [...prev, { from: "bot", text: "Bir hata oldu, tekrar dener misin?", timestamp: new Date().toISOString() }]);
    } finally {
      setLoading(false);
    }
  };

  // Konuşma geçmişini temizle
  const clearHistory = () => {
    setMessages([{ from: "bot", text: "Konuşma geçmişi temizlendi. Yeni başlangıç! 🌟" }]);
    try {
      localStorage.removeItem('flowmate-chat-history');
    } catch (e) {
      console.warn('Chat history temizleme hatası:', e);
    }
  };

  // Suggested questions
  const suggestedQuestions = [
    "Bugün enerjim nasıl olmalı?",
    "Stresli bir gün için ne yapmalıyım?",
    "Planımı özetle",
    "Şu an ne yapmalıyım?",
    "Verimliliği nasıl artırabilirim?"
  ];

  const handleSuggestedQuestion = (question) => {
    setInput(question);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  if (!open) {
    return (
      <div className="chatbot-widget">
        <button
          onClick={() => setOpen(true)}
          className="chatbot-toggle-btn"
          style={{
            position: 'fixed',
            bottom: '20px',
            right: '20px',
            width: '60px',
            height: '60px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            border: 'none',
            color: 'white',
            fontSize: '24px',
            cursor: 'pointer',
            boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
            zIndex: 1000
          }}
        >
          💬
        </button>
      </div>
    );
  }

  return (
    <div className="chatbot-container" style={{
      position: 'fixed',
      bottom: '20px',
      right: '20px',
      width: '350px',
      height: '500px',
      background: 'white',
      borderRadius: '12px',
      boxShadow: '0 10px 40px rgba(0,0,0,0.2)',
      zIndex: 1000,
      display: 'flex',
      flexDirection: 'column'
    }}>
      {/* Header */}
      <div style={{
        padding: '15px',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        color: 'white',
        borderRadius: '12px 12px 0 0',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div>
          <h4 style={{ margin: 0, fontSize: '16px' }}>🤖 FlowMate Asistan</h4>
          <p style={{ margin: 0, fontSize: '12px', opacity: 0.9 }}>Size nasıl yardımcı olabilirim?</p>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button
            onClick={clearHistory}
            style={{
              background: 'none',
              border: '1px solid rgba(255,255,255,0.3)',
              color: 'white',
              fontSize: '11px',
              padding: '4px 8px',
              borderRadius: '6px',
              cursor: 'pointer'
            }}
            title="Konuşma geçmişini temizle"
          >
            🗑️ Temizle
          </button>
          <button
            onClick={() => setOpen(false)}
            style={{
              background: 'none',
              border: 'none',
              color: 'white',
              fontSize: '20px',
              cursor: 'pointer'
            }}
          >
            ✕
          </button>
        </div>
      </div>

      {/* Messages */}
      <div
        ref={listRef}
        style={{
          flex: 1,
          padding: '15px',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px'
        }}
      >
        {messages.map((msg, idx) => (
          <div
            key={idx}
            style={{
              maxWidth: '80%',
              padding: '10px',
              borderRadius: '12px',
              background: msg.from === 'user' ? '#667eea' : '#f1f3f4',
              color: msg.from === 'user' ? 'white' : 'black',
              alignSelf: msg.from === 'user' ? 'flex-end' : 'flex-start'
            }}
          >
            {renderMessage(msg)}
          </div>
        ))}
        {loading && (
          <div style={{
            maxWidth: '80%',
            padding: '10px',
            borderRadius: '12px',
            background: '#f1f3f4',
            alignSelf: 'flex-start'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <div className="typing-dots">
                <span>●</span>
                <span>●</span>
                <span>●</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Suggested Questions */}
      {messages.length <= 1 && (
        <div style={{
          padding: '0 15px 10px',
          borderTop: '1px solid #f0f0f0'
        }}>
          <div style={{ fontSize: '12px', color: '#666', marginBottom: '8px' }}>💡 Hızlı sorular:</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {suggestedQuestions.map((q, idx) => (
              <button
                key={idx}
                onClick={() => handleSuggestedQuestion(q)}
                style={{
                  padding: '6px 10px',
                  border: '1px solid #e0e0e0',
                  borderRadius: '15px',
                  background: '#f8f9fa',
                  color: '#495057',
                  fontSize: '11px',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => {
                  e.target.style.background = '#e9ecef';
                  e.target.style.borderColor = '#667eea';
                }}
                onMouseLeave={(e) => {
                  e.target.style.background = '#f8f9fa';
                  e.target.style.borderColor = '#e0e0e0';
                }}
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div style={{
        padding: '15px',
        borderTop: '1px solid #e0e0e0',
        display: 'flex',
        gap: '10px'
      }}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Mesajınızı yazın..."
          disabled={loading}
          style={{
            flex: 1,
            padding: '10px',
            border: '1px solid #ddd',
            borderRadius: '20px',
            outline: 'none'
          }}
        />
        <button
          onClick={sendMessage}
          disabled={loading || !input.trim()}
          style={{
            padding: '10px 15px',
            background: '#667eea',
            color: 'white',
            border: 'none',
            borderRadius: '50%',
            cursor: loading || !input.trim() ? 'not-allowed' : 'pointer',
            opacity: loading || !input.trim() ? 0.5 : 1
          }}
        >
          ➤
        </button>
      </div>

      <style jsx>{`
        @keyframes typing {
          0%, 60%, 100% { opacity: 0.3; }
          30% { opacity: 1; }
        }
        .typing-dots span {
          animation: typing 1.4s infinite;
        }
        .typing-dots span:nth-child(2) {
          animation-delay: 0.2s;
        }
        .typing-dots span:nth-child(3) {
          animation-delay: 0.4s;
        }
      `}</style>
    </div>
  );
}
