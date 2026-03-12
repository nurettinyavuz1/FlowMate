import { motion } from 'framer-motion';
import './PlanOutput.css';

/**
 * Profesyonel Plan Çıktısı Bileşeni
 */
function PlanOutput({ plan, error, loading, mlAnalysis }) {
  // Hiçbir şey yoksa UI göstermeyelim
  if (!plan && !error && !loading) {
    return null;
  }

  // Plan metnini parse et
  const parsePlan = (planText) => {
    if (!planText) return { sections: [], lines: [] };

    const lines = String(planText).split('\n');
    const sections = [];
    let currentSection = null;

    lines.forEach((line, idx) => {
      const trimmed = line.trim();
      if (!trimmed) return;

      // Başlık satırları (═ ile ayrılan bölümler)
      if (trimmed.includes('═══')) {
        if (currentSection) {
          sections.push(currentSection);
        }
        currentSection = null;
        return;
      }

      // Emoji başlıkları (🎯, 📋, 💡 vb.)
      const emojiHeaderMatch = trimmed.match(/^(🎯|📋|💡|⚠️|🧠|✨|😊|🌈|⚖️|🚀)\s*(.+)/);
      if (emojiHeaderMatch && !trimmed.includes('│')) {
        if (currentSection) sections.push(currentSection);
        currentSection = {
          emoji: emojiHeaderMatch[1],
          title: emojiHeaderMatch[2],
          items: [],
          type: 'header'
        };
        return;
      }

      // Ana başlık (📅 ile başlayan)
      if (trimmed.startsWith('📅') && idx < 3) {
        sections.push({ type: 'date', text: trimmed });
        return;
      }

      // Program satırları (saat içerenler)
      const scheduleMatch = trimmed.match(/^\s*(\d{2}:\d{2})\s*│\s*(.+)/);
      if (scheduleMatch) {
        if (!currentSection || currentSection.type !== 'schedule') {
          if (currentSection) sections.push(currentSection);
          currentSection = { type: 'schedule', title: 'DETAYLI PROGRAM', emoji: '📋', items: [] };
        }
        currentSection.items.push({ time: scheduleMatch[1], activity: scheduleMatch[2] });
        return;
      }

      // Numaralı maddeler
      const numberedMatch = trimmed.match(/^\s*(\d+)\.\s*(.+)/);
      if (numberedMatch && currentSection) {
        currentSection.items.push({ number: numberedMatch[1], text: numberedMatch[2] });
        return;
      }

      // Normal satırlar
      if (currentSection) {
        currentSection.items.push({ text: trimmed.replace(/^\s*/, '') });
      }
    });

    if (currentSection) sections.push(currentSection);
    return { sections };
  };

  const { sections } = parsePlan(plan);

  return (
    <section className="plan-output-container">
      {/* Hata mesajı */}
      {error && (
        <motion.div
          className="plan-error"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <span className="error-icon">⚠️</span>
          <span>{error}</span>
        </motion.div>
      )}

      {/* Yükleniyor */}
      {loading && !error && (
        <motion.div
          className="plan-loading"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <div className="loading-pulse">
            <div className="pulse-ring"></div>
            <div className="pulse-core">🧠</div>
          </div>
          <div className="loading-text">
            <p className="loading-title">Planın hazırlanıyor</p>
            <p className="loading-subtitle">ML analizi ve kişiselleştirme yapılıyor...</p>
          </div>
        </motion.div>
      )}

      {/* Plan Çıktısı */}
      {!loading && plan && !error && (
        <motion.div
          className="plan-result"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          {/* ML Analiz Kartı */}
          {mlAnalysis && (
            <div className="ml-analysis-card">
              <div className="ml-header">
                <span className="ml-icon">🤖</span>
                <span className="ml-title">Makine Öğrenmesi Analizi</span>
              </div>
              <div className="ml-stats">
                <div className="ml-stat">
                  <span className="stat-label">Ruh Hali</span>
                  <span className="stat-value mood">{mlAnalysis.mood_category}</span>
                </div>
                <div className="ml-stat">
                  <span className="stat-label">Güven</span>
                  <span className="stat-value confidence">{Math.round(mlAnalysis.confidence * 100)}%</span>
                </div>
                <div className="ml-stat">
                  <span className="stat-label">Yoğunluk</span>
                  <span className="stat-value">{mlAnalysis.time_of_day || 'Optimal'}</span>
                </div>
              </div>
              <div className="ml-advice">
                <span className="advice-icon">💡</span>
                <span>{mlAnalysis.ml_advice}</span>
              </div>
            </div>
          )}

          {/* Plan Bölümleri */}
          <div className="plan-sections">
            {sections.map((section, idx) => {
              if (section.type === 'date') {
                return (
                  <div key={idx} className="plan-date-header">
                    <span>{section.text}</span>
                  </div>
                );
              }

              if (section.type === 'schedule') {
                return (
                  <div key={idx} className="plan-section schedule-section">
                    <h3 className="section-title">
                      <span className="section-emoji">📋</span>
                      Detaylı Program
                    </h3>
                    <div className="schedule-list">
                      {section.items.map((item, i) => (
                        <div key={i} className="schedule-item">
                          <span className="schedule-time">{item.time}</span>
                          <span className="schedule-divider">│</span>
                          <span className="schedule-activity">{item.activity}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              }

              if (section.type === 'header' && section.items.length > 0) {
                return (
                  <div key={idx} className="plan-section">
                    <h3 className="section-title">
                      {section.emoji && <span className="section-emoji">{section.emoji}</span>}
                      {section.title}
                    </h3>
                    <ul className="section-items">
                      {section.items.map((item, i) => (
                        <li key={i} className="section-item">
                          {item.number && <span className="item-number">{item.number}.</span>}
                          <span className="item-text">{item.text}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              }

              return null;
            })}
          </div>
        </motion.div>
      )}
    </section>
  );
}

export default PlanOutput;
