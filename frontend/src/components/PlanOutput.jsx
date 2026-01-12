function PlanOutput({ plan, error, loading, mlAnalysis }) {
  // Hiçbir şey yoksa UI göstermeyelim
  if (!plan && !error && !loading) {
    return null;
  }

  return (
    <section className="fm-output">

      {/* ❗️ Hata mesajı */}
      {error && <p className="fm-error">{error}</p>}

      {/* ⏳ Yükleniyor animasyonu */}
      {loading && !error && (
        <div className="fm-loading">
          <div className="fm-spinner" />
          <p>Senin için mini plan hazırlanıyor...</p>
        </div>
      )}

      {/* 📄 Oluşturulan plan */}
      {!loading && plan && !error && (
        <div className="fm-plan-card">
          <h2 className="fm-plan-title">Bugünkü Mini Planın</h2>

          {/* ML Analiz Sonuçları */}
          {mlAnalysis && (
            <div style={{ 
              padding: "12px", 
              marginBottom: "12px", 
              backgroundColor: "#1a1a2e",
              color: "#ffffff",
              borderRadius: "8px",
              borderLeft: "4px solid #4f46e5"
            }}>
              <p style={{ margin: "0 0 8px 0", fontSize: "12px", color: "#a0aec0" }}>
                🤖 <strong>Makine Öğrenmesi Analizi:</strong>
              </p>
              <p style={{ margin: "0", fontSize: "13px", color: "#ffffff" }}>
                <strong>Ruh Hali Kategorisi:</strong> {mlAnalysis.mood_category} 
                <br />
                <strong>Güven Oranı:</strong> {(mlAnalysis.confidence * 100).toFixed(0)}%
                <br />
                <strong>Tavsiye:</strong> {mlAnalysis.ml_advice}
              </p>
            </div>
          )}

          {/* Plan metnini maddeler halinde göster */}
          {typeof plan === "string" ? (
            (() => {
              const lines = String(plan)
                .split(/\n+/)
                .map((l) => l.trim())
                .filter(Boolean);
              return (
                <ul className="fm-plan-list" style={{ paddingLeft: 18, margin: 0 }}>
                      {lines.map((ln, idx) => {
                        let clean = String(ln).replace(/^\s*(?:#{1,6}\s+|[-*]\s+|\d+\.\s+)/, "");
                        // remove bold markers like **
                        clean = clean.replace(/\*\*/g, "");

                        // split line into text and time segments (e.g., 08:00 or 08:00 - 08:30)
                        const timeRegex = /(\d{1,2}:\d{2}(?:\s*-\s*\d{1,2}:\d{2})?)/g;
                        const parts = [];
                        let lastIndex = 0;
                        let match;
                        while ((match = timeRegex.exec(clean)) !== null) {
                          if (match.index > lastIndex) {
                            parts.push({ text: clean.slice(lastIndex, match.index), isTime: false });
                          }
                          parts.push({ text: match[0], isTime: true });
                          lastIndex = match.index + match[0].length;
                        }
                        if (lastIndex < clean.length) {
                          parts.push({ text: clean.slice(lastIndex), isTime: false });
                        }

                        return (
                          <li key={idx} style={{ marginBottom: 6, whiteSpace: "pre-wrap", fontSize: 14, display: 'flex', alignItems: 'flex-start' }}>
                            <span style={{ width: 10, height: 10, background: '#7c3aed', borderRadius: 10, display: 'inline-block', marginRight: 10, marginTop: 6 }} />
                            <span style={{ flex: 1 }}>
                              {parts.map((p, i) =>
                                p.isTime ? (
                                  <em key={i} style={{ fontStyle: 'italic', fontWeight: 500, marginRight: 4 }}>{p.text}</em>
                                ) : (
                                  <span key={i}>{p.text}</span>
                                )
                              )}
                            </span>
                          </li>
                        );
                      })}
                </ul>
              );
            })()
          ) : (
            <p className="fm-plan-text" style={{ whiteSpace: "pre-wrap" }}>{String(plan)}</p>
          )}
        </div>
      )}
    </section>
  );
}

export default PlanOutput;

