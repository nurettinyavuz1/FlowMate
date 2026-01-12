import React, { useState, useRef, useEffect } from "react";
import { analyzeSentiment, sendChatMessage } from "../api/flowmate";

export default function Chatbot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { from: "bot", text: "Merhaba 👋 Sana nasıl yardımcı olabilirim?" },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const listRef = useRef(null);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, open]);

  // Temizleme: tüm '*' karakterlerini ve markdown list/hash işaretlerini kaldır
  const cleanText = (text) => {
    if (typeof text !== "string") return String(text);
    let s = text.replace(/\*+/g, "");
    s = s.replace(/#/g, "");
    // Satır başlarındaki liste işaretlerini ve numaraları temizle
    s = s.split(/\r?\n/).map((ln) => ln.replace(/^\s*(?:[-*]|\d+\.)\s+/, "").trim()).join("\n");
    return s;
  };

  const renderMessage = (m) => {
    const text = cleanText(m.text);
    if (!text.includes("\n")) return <span>{text}</span>;
    const parts = text.split(/\n+/).map((ln) => ln.trim()).filter(Boolean);
    return (
      <ul style={{ paddingLeft: 0, margin: 0 }}>
        {parts.map((ln, idx) => (
          <li key={idx} style={{ fontSize: 13, marginBottom: 6, display: "flex", alignItems: "flex-start" }}>
            <span style={{ width: 8, height: 8, background: "#7c3aed", borderRadius: 8, display: "inline-block", marginRight: 8, marginTop: 6 }} />
            <span style={{ flex: 1 }}>{ln}</span>
          </li>
        ))}
      </ul>
    );
  };

  const sendMessage = async () => {
    if (!input.trim()) return;
    const userMessage = input;
    setInput("");
    setMessages((prev) => [...prev, { from: "user", text: userMessage }]);
    setLoading(true);

    try {
      let mlContext = null;
      try {
        const ml = await analyzeSentiment(userMessage);
        mlContext = { mood_category: String(ml.label || "nötr").toLowerCase(), confidence: ml.score || 0, ml_advice: ml.description || "" };
      } catch (e) {
        console.warn("ML analiz başarısız:", e);
      }

      const reply = await sendChatMessage(userMessage, mlContext).catch(() => "Üzgünüm, şu an cevap veremiyorum.");
      setMessages((prev) => [...prev, { from: "bot", text: reply, ml: mlContext }]);
    } catch (err) {
      console.error(err);
      setMessages((prev) => [...prev, { from: "bot", text: "Bir hata oldu, tekrar dener misin?" }]);
    } finally {
      setLoading(false);
    }
  };
                <span
                  style={{
                    display: "inline-block",
                    padding: "6px 10px",
                    borderRadius: 12,
                    background:
                      m.from === "user"
                        ? "var(--fm-accent)"
                        : "rgba(180,180,220,0.3)",
                    color: m.from === "user" ? "#fff" : "var(--fm-text)",
                    maxWidth: 220,
                    display: 'inline-block'
                  }}
                >
                  {/* Temizleme fonksiyonu: baştaki markdown işaretlerini ve tüm '*' / '#' leri temizle */}
                  {(() => {
                    const renderText = (text) => {
                      if (typeof text !== 'string') return String(text);
                      // Normalize line endings
                      const normalized = text.replace(/\r\n/g, '\n');
                      if (!normalized.includes('\n')) {
                        // tek satır: temizle tüm '*' ve '#' ve baştaki numaraları
                        let single = normalized.replace(/\*\*/g, '');
                        single = single.replace(/\*/g, '');
                        single = single.replace(/#/g, '');
                        single = single.replace(/^\s*(?:[-*]|\d+\.)\s+/, '');
                        return single;
                      }

                      // Çok satırlı: her satırı temizle ve özel madde ile göster
                      const parts = normalized.split(/\n+/).map((ln) => ln.trim()).filter(Boolean);
                      return (
                        <ul style={{ paddingLeft: 0, margin: 0 }}>
                          {parts.map((ln, idx) => {
                            let clean = ln.replace(/\*\*/g, '');
                            clean = clean.replace(/\*/g, '');
                            clean = clean.replace(/#/g, '');
                        return (
                          <>
                            {/* Floating chat button */}
                            <div style={{ position: "fixed", right: 20, bottom: 20, zIndex: 1000 }}>
                              <button
                                onClick={() => setOpen((o) => !o)}
                                style={{
                                  width: 56,
                                  height: 56,
                                  borderRadius: 28,
                                  background: "var(--fm-accent)",
                                  color: "#fff",
                                  border: "none",
                                  boxShadow: "0 6px 18px rgba(0,0,0,0.12)",
                                  cursor: "pointer",
                                  fontSize: 20,
                                }}
                                title="Sohbet"
                              >
                                💬
                              </button>

                              {open && (
                                <div style={{ width: 320, marginTop: 12, background: "var(--fm-card)", border: "1px solid var(--fm-accent)", borderRadius: 12, padding: 12 }}>
                                  <div style={{ fontWeight: 600, marginBottom: 8 }}>FlowMate Sohbet</div>
                                  <div ref={listRef} style={{ maxHeight: 280, overflowY: "auto", fontSize: 13 }}>
                                    {messages.map((m, i) => (
                                      <div key={i} style={{ textAlign: m.from === "user" ? "right" : "left", marginBottom: 8 }}>
                                        <div style={{ display: "inline-block", padding: "6px 10px", borderRadius: 12, background: m.from === "user" ? "var(--fm-accent)" : "rgba(180,180,220,0.12)", color: m.from === "user" ? "#fff" : "var(--fm-text)", maxWidth: 240 }}>
                                          {renderMessage(m)}
                                        </div>
                                        {m.from === "bot" && m.ml && (
                                          <div style={{ fontSize: 11, color: "#9ca3af", marginTop: 4 }}>
                                            🤖 {m.ml.mood_category} · Güven: {Math.round((m.ml.confidence || 0) * 100)}%
                                          </div>
                                        )}
                                      </div>
                                    ))}
                                    {loading && <div style={{ marginTop: 6 }}>Yazıyor...</div>}
                                  </div>

                                  <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                                    <input
                                      value={input}
                                      onChange={(e) => setInput(e.target.value)}
                                      placeholder="Bir şey sor..."
                                      style={{ flex: 1, padding: 8, borderRadius: 8, border: "1px solid rgba(150,150,200,0.5)" }}
                                      onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                                    />
                                    <button onClick={sendMessage} style={{ padding: "8px 12px", borderRadius: 8, border: "none", background: "var(--fm-accent)", color: "#fff" }}>
                                      Gönder
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          </>
                        );
                      }
                    m.text
                  )}
                </span>
                {/* Eğer bot mesajı ML bağlamı içeriyorsa küçük bir etiket göster */}
                {m.from === 'bot' && m.ml && (
                  <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 4 }}>
                    🤖 {m.ml.mood_category} · Güven: {(m.ml.confidence * 100).toFixed(0)}%
                  </div>
                )}
              </div>
            ))}
            {loading && <p>Yazıyor...</p>}
          </div>

          <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Bir şey sor..."
              style={{
                flex: 1,
                padding: 6,
                borderRadius: 8,
                border: "1px solid rgba(150,150,200,0.5)",
              }}
              onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            />
            <button
              onClick={sendMessage}
              style={{
                padding: "6px 10px",
                borderRadius: 8,
                border: "none",
                background: "var(--fm-accent)",
                color: "#fff",
              }}
            >
              ➤
            </button>
          </div>
        </div>
      )}
    </>
  );
}
