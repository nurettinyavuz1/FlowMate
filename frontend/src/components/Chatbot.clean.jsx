import React, { useState, useRef, useEffect } from "react";
import { analyzeSentiment, sendChatMessage } from "../api/flowmate";

export default function Chatbot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('flowmate-chat-history') || '[]');
      return saved.length ? saved : [{ from: "bot", text: "Merhaba 👋 Sana nasıl yardımcı olabilirim?" }];
    } catch {
      return [{ from: "bot", text: "Merhaba 👋 Sana nasıl yardımcı olabilirim?" }];
    }
  });
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const listRef = useRef(null);
  const [suggested, setSuggested] = useState([
    "Enerjim 6, mutluyum. Plan öner",
    "Enerjim 3, yorgunum. Hafif plan ver",
    "Akşam için 19:00–22:00 odak planı"
  ]);

  const PlanCard = ({ structured, ml }) => {
    const accent = "var(--fm-accent)";
    const baseBg = "rgba(15,16,30,0.6)";
    const glass = "rgba(255,255,255,0.06)";
    const border = "1px solid rgba(140,140,200,0.28)";
    const chip = { padding: "3px 8px", borderRadius: 8, background: "rgba(255,255,255,0.08)", border: "1px solid rgba(140,140,200,0.28)", fontSize: 11 };
    const priorityColor = (p) => p === "high" ? "#ef4444" : p === "medium" ? "#f59e0b" : "#10b981";
    const catColor = (c) => c === "productivity" ? "#7c3aed" : c === "wellbeing" ? "#0ea5e9" : "#64748b";
    const totalActs = (structured.sections || []).reduce((s, sec) => s + (sec.activities?.length || 0), 0);
    const firstActivity = structured.sections?.[0]?.activities?.[0] || null;
    const openPlan = () => {
      try { window.dispatchEvent(new CustomEvent('flowmate-open-plan', { detail: { planStructured: structured } })); } catch (e) { console.debug(e); }
    };
    const startPomodoro = () => {
      try { window.dispatchEvent(new CustomEvent('flowmate-start-pomodoro', { detail: { activity: firstActivity } })); } catch (e) { console.debug(e); }
    };
    const SectionHeader = ({ sec }) => (
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10, borderBottom: "1px dashed rgba(140,140,200,0.25)", paddingBottom: 6 }}>
        <span style={{ fontSize: 16 }}>{sec.emoji || "📂"}</span>
        <span style={{ fontWeight: 700 }}>{sec.title}</span>
      </div>
    );
    const Activity = ({ a }) => {
      const tasks = Array.isArray(a.howTo) ? a.howTo.slice(0, 4) : [];
      const left = priorityColor(a.priority);
      return (
        <div style={{ border: border, borderLeft: `3px solid ${left}`, borderRadius: 12, padding: 10, marginBottom: 10, background: glass, boxShadow: "0 6px 18px rgba(0,0,0,0.18)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
            <span style={{ ...chip, background: "rgba(124,58,237,0.16)", border: "1px solid rgba(124,58,237,0.35)", color: "#fff" }}>{a.time || "--:--"}</span>
            <span style={{ fontSize: 18 }}>{a.emoji || "🗓️"}</span>
            <span style={{ fontWeight: 700 }}>{a.title}</span>
            <div style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
              {a.priority && <span style={{ ...chip, color: left, borderColor: left, background: "rgba(255,255,255,0.06)" }}>{a.priority}</span>}
              {a.category && <span style={{ ...chip, color: catColor(a.category), borderColor: catColor(a.category) }}>{a.category}</span>}
            </div>
          </div>
          {a.description && <div style={{ fontSize: 12, color: "#cbd5e1", marginBottom: 8 }}>{a.description}</div>}
          {tasks.length > 0 && (
            <div style={{ marginBottom: 8 }}>
              <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: 0.2 }}>Görevler</div>
              <ul style={{ margin: 6, marginLeft: 16, paddingLeft: 0, fontSize: 12, color: "#e5e7eb", listStyle: "disc" }}>
                {tasks.map((t, i) => (<li key={i}>{t}</li>))}
              </ul>
            </div>
          )}
          {a.expectedOutcome && <div style={{ fontSize: 12, color: "#94a3b8", fontStyle: "italic" }}>Beklenen: {a.expectedOutcome}</div>}
        </div>
      );
    };
    return (
      <div style={{ display: "inline-block", width: 320, maxWidth: 320, background: baseBg, border: border, borderRadius: 16, overflow: "hidden", backdropFilter: "blur(8px)", boxShadow: "0 12px 28px rgba(0,0,0,0.35)", transform: "translateZ(0)" }}>
        <div style={{ background: `linear-gradient(120deg, ${accent}, #8b5cf6 60%, #22d3ee)`, color: "#fff", padding: "12px 14px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ fontWeight: 800, letterSpacing: 0.2 }}>Günlük Plan</div>
            <div style={{ fontSize: 12, opacity: 0.95, display: "flex", gap: 8 }}>
              <span style={{ ...chip, background: "rgba(255,255,255,0.12)", borderColor: "rgba(255,255,255,0.35)", color: "#fff" }}>{ml?.mood_category || "nötr"}</span>
              <span style={{ ...chip, background: "rgba(255,255,255,0.12)", borderColor: "rgba(255,255,255,0.35)", color: "#fff" }}>Aktivite {totalActs}</span>
              <span style={{ ...chip, background: "rgba(255,255,255,0.12)", borderColor: "rgba(255,255,255,0.35)", color: "#fff" }}>Güven %{Math.round((ml?.confidence || 0) * 100)}</span>
            </div>
          </div>
        </div>
        <div style={{ padding: 12 }}>
          {(structured.sections || []).map((sec, idx) => (
            <div key={idx} style={{ marginBottom: 12 }}>
              <SectionHeader sec={sec} />
              {(sec.activities || []).map((a, i) => <Activity a={a} key={i} />)}
            </div>
          ))}
        </div>
        <div style={{ display: "flex", gap: 8, padding: 12, borderTop: border, background: "rgba(255,255,255,0.03)" }}>
          <button onClick={openPlan} style={{ flex: 1, padding: "8px 10px", borderRadius: 10, border: "1px solid rgba(124,58,237,0.45)", background: "rgba(124,58,237,0.18)", color: "#fff", cursor: "pointer" }}>
            Planı Aç
          </button>
          <button onClick={startPomodoro} style={{ flex: 1, padding: "8px 10px", borderRadius: 10, border: "1px solid rgba(34,211,238,0.45)", background: "rgba(34,211,238,0.18)", color: "#fff", cursor: "pointer" }}>
            Pomodoro Başlat
          </button>
        </div>
      </div>
    );
  };

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
    try {
      localStorage.setItem('flowmate-chat-history', JSON.stringify(messages.slice(-60)));
    } catch (e) { console.debug(e); }
  }, [messages, open]);

  const send = async () => {
    if (!input.trim()) return;
    const userMsg = input;
    setInput("");
    setMessages((prev) => [...prev, { from: "user", text: userMsg }]);
    setLoading(true);
    try {
      // Sentiment + ML
      let mlContext = null;
      try {
        const ml = await analyzeSentiment(userMsg);
        mlContext = {
          mood_category: String(ml.ml_category || ml.label || "nötr").toLowerCase(),
          confidence: ml.ml_confidence || ml.score || 0,
          ml_advice: ml.description || ""
        };
      } catch (e) { console.debug(e); }
      // Plan context
      try {
        const cur = JSON.parse(localStorage.getItem('flowmate-current-plan') || '{}');
        if (cur?.energy) {
          mlContext = { ...(mlContext || {}), energy: cur.energy, mood_text: cur.mood || '', has_plan: !!cur.planStructured };
        }
      } catch (e) { console.debug(e); }
      const res = await sendChatMessage(userMsg, mlContext);
      const replyText = typeof res === 'string' ? res : (res.reply || 'Plan oluşturuldu.');
      setMessages((prev) => [...prev, { from: "bot", text: replyText, ml: mlContext }]);

      // Eğer plan üretildiyse, PlanCreator'a aktar ve sohbet içinde bilgi göster
      const gp = (typeof res === 'object' ? res.generated_plan : null) || null;
      if (gp && (gp.plan_structured || gp.plan_structured_en)) {
        const lang = (localStorage.getItem('flowmate-language') || 'tr').split('-')[0];
        const preferEn = lang === 'en';
        const structured = preferEn ? (gp.plan_structured_en || gp.plan_structured) : (gp.plan_structured || gp.plan_structured_en);
        if (structured) {
          // PlanCreator’a event ile ilet
          try {
            window.dispatchEvent(new CustomEvent('flowmate-plan-updated', { detail: { planStructured: structured } }));
          } catch (e) { console.debug(e); }
          // LocalStorage’a kaydet
          try {
            localStorage.setItem('flowmate-current-plan', JSON.stringify({
              planStructured: structured,
              energy: gp.energy,
              mood: gp.mood,
              mlAnalysis: gp.ml_analysis || null,
              timestamp: new Date().toISOString()
            }));
          } catch (e) { console.debug(e); }
          // Sohbete plan kartı ve bilgi mesajı ekle
          const totalActs = (structured.sections || []).reduce((s, sec) => s + (sec.activities?.length || 0), 0);
          setMessages((prev) => [
            ...prev,
            { from: "bot", text: `📋 Plan oluşturuldu! Toplam ${totalActs} aktivite hazır.`, ml: null },
            { from: "bot", planStructured: structured, ml: gp.ml_analysis || mlContext }
          ]);
          setSuggested([
            "Bu planı Pomodoro ile uygula",
            "Enerjim düştü, güncelle",
            "Akşam yemeğinden sonra odak"
          ]);
        }
      }
    } catch {
      setMessages((prev) => [...prev, { from: "bot", text: "Bir hata oldu, tekrar dener misin?" }]);
    } finally {
      setLoading(false);
    }
  };

  const renderText = (text) => {
    const s = String(text).replace(/\r\n/g, "\n").trim();
    const dividerRegex = /^[\u2500-\u257F\u2550-\u256C\-=_~*]{2,}$/;
    const parts = s.split(/\n/)
      .map((ln) => ln.trim())
      .map((ln) => dividerRegex.test(ln) ? "" : ln.replace(/\*+/g, "").replace(/#/g, ""));
    const nonEmpty = parts.filter(Boolean);
    if (nonEmpty.length <= 1) return <span>{nonEmpty[0] || ""}</span>;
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

  const clearHistory = () => {
    setMessages([{ from: "bot", text: "Merhaba 👋 Sana nasıl yardımcı olabilirim?" }]);
    try { localStorage.removeItem('flowmate-chat-history'); } catch { void 0; }
  };

  return (
    <>
      {/* Toggle Button */}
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
            fontSize: 20
          }}
          title="Sohbet"
        >
          💬
        </button>

        {open && (
          <div style={{ width: 340, marginTop: 12, background: "var(--fm-card)", border: "1px solid var(--fm-accent)", borderRadius: 12, padding: 12 }}>
            <div style={{ fontWeight: 600, marginBottom: 8 }}>FlowMate Sohbet</div>
            <div ref={listRef} style={{ maxHeight: 300, overflowY: "auto", fontSize: 13 }}>
              {messages.map((m, i) => (
                <div key={i} style={{ textAlign: m.from === "user" ? "right" : "left", marginBottom: 8 }}>
                  {m.planStructured ? (
                    <PlanCard structured={m.planStructured} ml={m.ml} />
                  ) : (
                    <div style={{ display: "inline-block", padding: "6px 10px", borderRadius: 12, background: m.from === "user" ? "var(--fm-accent)" : "rgba(180,180,220,0.12)", color: m.from === "user" ? "#fff" : "var(--fm-text)", maxWidth: 260 }}>
                      {renderText(m.text)}
                    </div>
                  )}
                  {m.from === "bot" && m.ml && (
                    <div style={{ fontSize: 11, color: "#9ca3af", marginTop: 4 }}>
                      🤖 {m.ml.mood_category} · Güven: {Math.round((m.ml.confidence || 0) * 100)}%
                    </div>
                  )}
                </div>
              ))}
              {loading && <div style={{ marginTop: 6 }}>
                <span style={{ display: "inline-block", width: 8, height: 8, background: "var(--fm-accent)", borderRadius: 8, marginRight: 4, animation: "fm-dot 1s infinite" }} />
                <span style={{ display: "inline-block", width: 8, height: 8, background: "var(--fm-accent)", borderRadius: 8, marginRight: 4, animation: "fm-dot 1s infinite 0.15s" }} />
                <span style={{ display: "inline-block", width: 8, height: 8, background: "var(--fm-accent)", borderRadius: 8, animation: "fm-dot 1s infinite 0.3s" }} />
              </div>}
            </div>

            <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Bir şey sor..."
                style={{ flex: 1, padding: 8, borderRadius: 8, border: "1px solid rgba(150,150,200,0.5)" }}
                onKeyDown={(e) => e.key === "Enter" && send()}
              />
              <button onClick={send} style={{ padding: "8px 12px", borderRadius: 8, border: "none", background: "var(--fm-accent)", color: "#fff" }}>
                Gönder
              </button>
              <button onClick={clearHistory} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid rgba(150,150,200,0.5)", background: "transparent", color: "var(--fm-text)" }}>
                Temizle
              </button>
            </div>
            {suggested && suggested.length > 0 && (
              <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
                {suggested.map((sug, idx) => (
                  <button
                    key={idx}
                    onClick={() => { setInput(sug); setTimeout(send, 0); }}
                    style={{ padding: "6px 8px", borderRadius: 999, border: "1px solid rgba(150,150,200,0.5)", background: "rgba(180,180,220,0.08)", fontSize: 11, cursor: "pointer" }}
                  >
                    {sug}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
