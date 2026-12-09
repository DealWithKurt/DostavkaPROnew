export default function StatCard({ icon, label, value, hint, tone = 'blue', loading = false }) {
  return (
    <div className={`stat-card stat-card--${tone}`}>
      <div className="stat-card__top">
        <span className="stat-card__icon">{icon}</span>
        {hint && <span className="stat-card__hint">{hint}</span>}
      </div>
      <strong className="stat-card__value">
        {loading ? <span className="skeleton skeleton--value" /> : value}
      </strong>
      <span className="stat-card__label">{label}</span>
    </div>
  );
}
