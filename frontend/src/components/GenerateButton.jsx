function GenerateButton({ generatePlan, loading }) {
  return (
    <button
      className="fm-button"
      onClick={generatePlan}
      disabled={loading}
    >
      {loading ? "Plan oluşturuluyor..." : "Plan Oluştur"}
    </button>
  );
}

export default GenerateButton;
