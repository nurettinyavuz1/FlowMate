function MoodInput({ mood, setMood }) {
  const moods = [
    { key: "mutlu", label: "🙂 Mutlu" },
    { key: "yorgun", label: "😴 Yorgun" },
    { key: "stresli", label: "😰 Stresli" },
    { key: "odakli", label: "😎 Odaklı" },
    { key: "uzgun", label: "😢 Üzgün" },
  ];

  return (
    <div className="fm-field">
      <label className="fm-label">Ruh Halin</label>

      <div className="fm-mood-presets">
        {moods.map(({ key, label }) => (
          <div
            key={key}
            className={`fm-chip ${mood === key ? "fm-chip-active" : ""}`}
            onClick={() => setMood(key)}
          >
            {label}
          </div>
        ))}
      </div>
    </div>
  );
}

export default MoodInput;
