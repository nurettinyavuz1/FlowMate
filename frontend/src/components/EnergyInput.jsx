function EnergyInput({ energy, setEnergy }) {
  const presets = [2, 4, 6, 8, 10];

  return (
    <div className="fm-field">
      <label className="fm-label">Enerji Seviyen</label>

      {/* Slider */}
      <input
        type="range"
        min="1"
        max="10"
        value={energy}
        onChange={(e) => setEnergy(e.target.value)}
        className="fm-input-range"
      />

      <div className="fm-energy-row">
        <span className="fm-energy-value">Seviye: {energy}</span>

        {/* Preset chip buttons */}
        <div className="fm-energy-presets">
          {presets.map((p) => (
            <div
              key={p}
              className={`fm-chip ${Number(energy) === p ? "fm-chip-active" : ""}`}
              onClick={() => setEnergy(p)}
            >
              {p}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default EnergyInput;
