import { useState, useEffect } from "react";
import EnergyInput from "./components/EnergyInput";
import MoodInput from "./components/MoodInput";
import GenerateButton from "./components/GenerateButton";
import PlanOutput from "./components/PlanOutput";
import { getPlan } from "./api/flowmate";
import Chatbot from "./components/Chatbot.clean"; // ← using cleaned chat component

export default function App() {
  const [theme, setTheme] = useState("light");

  useEffect(() => {
    const saved = localStorage.getItem("flowmate-theme");
    if (saved) setTheme(saved);
  }, []);

  useEffect(() => {
    document.body.classList.remove("light-mode", "dark-mode");
    document.body.classList.add(`${theme}-mode`);
    localStorage.setItem("flowmate-theme", theme);
  }, [theme]);

  const toggleTheme = () => setTheme((p) => (p === "light" ? "dark" : "light"));

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("flowmate-token");
    const savedEmail = localStorage.getItem("flowmate-email");
    if (token) {
      setIsLoggedIn(true);
      if (savedEmail) setEmail(savedEmail);
    }
  }, []);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    try {
      const apiBase = import.meta.env.VITE_API_URL || "http://localhost:4000";
      const endpoint = authMode === "login" ? "/auth/login" : "/auth/register";
      const res = await fetch(apiBase + endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAuthError(data.error || data.message || "İşlem başarısız.");
        return;
      }
      if (data.token) localStorage.setItem("flowmate-token", data.token);
      localStorage.setItem("flowmate-email", email);
      setIsLoggedIn(true);
    } catch (err) {
      console.error("Auth request error:", err);
      const msg = err?.message ? `Sunucuya bağlanırken bir hata oluştu: ${err.message}` : "Sunucuya bağlanırken bir hata oluştu.";
      setAuthError(msg);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("flowmate-token");
    localStorage.removeItem("flowmate-email");
    localStorage.removeItem("flowmate-saved-plan");
    setIsLoggedIn(false);
  };

  const [energy, setEnergy] = useState("");
  const [mood, setMood] = useState("");
  const [plan, setPlan] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mlAnalysis, setMlAnalysis] = useState(null);

  const [savedPlan, setSavedPlan] = useState("");
  useEffect(() => {
    const s = localStorage.getItem("flowmate-saved-plan");
    if (s) setSavedPlan(s);
  }, []);

  const saveTodayPlan = () => {
    if (!plan) return;
    localStorage.setItem("flowmate-saved-plan", plan);
    setSavedPlan(plan);
  };

  const deleteSavedPlan = () => {
    localStorage.removeItem("flowmate-saved-plan");
    setSavedPlan("");
  };

  const handleGeneratePlan = async () => {
    if (!energy || !mood) {
      setError("Lütfen enerji seviyeni ve ruh halini gir.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const result = await getPlan(energy, mood);
      setPlan(result.plan || result);
      setMlAnalysis(result.ml_analysis || null);
    } catch (err) {
      console.error("Plan hatası:", err);
      setError("Plan oluşturulurken hata oluştu.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fm-root">
      <div className="fm-card">
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
          <button onClick={toggleTheme} style={{ padding: "6px 10px", borderRadius: 999, border: "1px solid var(--fm-accent)", background: "var(--fm-card)", color: "var(--fm-text)" }}>
            {theme === "light" ? "🌙 Dark Mode" : "☀️ Light Mode"}
          </button>
          {isLoggedIn && (
            <button onClick={handleLogout} style={{ padding: "6px 10px", borderRadius: 999 }}>
              Çıkış Yap
            </button>
          )}
        </div>

        <header className="fm-header">
          <h1 className="fm-title">FlowMate</h1>
          <p className="fm-subtitle">{isLoggedIn ? "Bugün ne yapmalıyım?" : "Devam etmek için giriş yap veya kayıt ol."}</p>
        </header>

        {!isLoggedIn ? (
          <>
            <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
              <button onClick={() => setAuthMode("login")} style={{ flex: 1 }}>Giriş Yap</button>
              <button onClick={() => setAuthMode("register")} style={{ flex: 1 }}>Kayıt Ol</button>
            </div>
            {authError && <p className="fm-error">{authError}</p>}
            <form className="fm-form" onSubmit={handleAuthSubmit}>
              <div className="fm-field">
                <label className="fm-label">E-posta</label>
                <input className="fm-input" type="email" value={email} onChange={(e)=>setEmail(e.target.value)} required placeholder="ornek@mail.com" />
              </div>
              <div className="fm-field">
                <label className="fm-label">Şifre</label>
                <input className="fm-input" type="password" value={password} onChange={(e)=>setPassword(e.target.value)} required placeholder="En az 6 karakter" />
              </div>
              <button className="fm-button" type="submit" disabled={authLoading}>{authLoading ? (authMode==="login"?"Giriş yapılıyor...":"Kayıt yapılıyor...") : (authMode==="login"?"Giriş Yap":"Kayıt Ol")}</button>
            </form>
          </>
        ) : (
          <>
            <section className="fm-form">
              <EnergyInput energy={energy} setEnergy={setEnergy} />
              <MoodInput mood={mood} setMood={setMood} />
              <GenerateButton generatePlan={handleGeneratePlan} loading={loading} />
            </section>
            <PlanOutput plan={plan} error={error} loading={loading} mlAnalysis={mlAnalysis} />
            {plan && <button onClick={saveTodayPlan}>📅 Bugünün Planını Kaydet</button>}
            {savedPlan && (
              <div style={{ marginTop: 20 }}>
                <h3>📦 Kaydedilmiş Plan</h3>
                <div>
                  {String(savedPlan).split(/\n+/).map((ln,i)=>{
                    const clean = String(ln).replace(/^\s*(?:#{1,6}\s+|[-*]\s+|\d+\.\s+)/,"").replace(/\*\*/g,"");
                    const timeRegex = /(\d{1,2}:\d{2}(?:\s*-\s*\d{1,2}:\d{2})?)/g;
                    const parts = [];
                    let lastIndex = 0; let match;
                    while((match=timeRegex.exec(clean))!==null){
                      if(match.index>lastIndex) parts.push({text:clean.slice(lastIndex,match.index),isTime:false});
                      parts.push({text:match[0],isTime:true});
                      lastIndex = match.index+match[0].length;
                    }
                    if(lastIndex<clean.length) parts.push({text:clean.slice(lastIndex),isTime:false});
                    return (<div key={i} style={{marginBottom:8}}><span style={{display:'inline-block',width:8,height:8,background:'#7c3aed',borderRadius:8,marginRight:10}}/> <span>{parts.map((p,j)=>p.isTime?(<em key={j} style={{fontStyle:'italic'}}>{p.text}</em>):(<span key={j}>{p.text}</span>))}</span></div>)
                  })}
                </div>
                <button onClick={deleteSavedPlan}>🗑 Kaydedilmiş Planı Sil</button>
              </div>
            )}
            <Chatbot />
          </>
        )}
      </div>
    </div>
  );
}
