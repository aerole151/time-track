export function StatGrid({ items }) {
  return (
    <div className="stat-grid">
      {items.map((item) => (
        <div key={item.label} className="stat">
          <span>{item.label}</span>
          <strong>{item.value}</strong>
        </div>
      ))}
    </div>
  );
}

