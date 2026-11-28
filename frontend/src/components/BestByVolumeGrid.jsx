const formatARS = (value) =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0
  }).format(value);

export function BestByVolumeGrid({ items, onSelectVolume }) {
  // Agrupar items en stock por volumeMl
  const byVolume = new Map();

  for (const item of items) {
    if (!item.inStock || !item.volumeMl) continue;
    if (!byVolume.has(item.volumeMl)) {
      byVolume.set(item.volumeMl, []);
    }
    byVolume.get(item.volumeMl).push(item);
  }

  const summaries = Array.from(byVolume.entries())
    .sort(([volA], [volB]) => volA - volB)
    .map(([volumeMl, group]) => {
      // Si hay fragancias que no son accesorios/deo en este tamaño, priorizarlas
      const fragrancesOnly = group.filter((i) => !i.isAccessory);
      const pool = fragrancesOnly.length > 0 ? fragrancesOnly : group;
      // Ya vienen ordenados por precio ascendente, pero aseguramos el mínimo
      const cheapest = pool.reduce((min, curr) => (curr.price < min.price ? curr : min), pool[0]);
      return { volumeMl, cheapest };
    });

  if (summaries.length === 0) return null;

  return (
    <section className="volume-summary-section">
      <div className="volume-summary-header">
        <h3>Mejor precio por tamaño</h3>
        <span>Clic en un tamaño para filtrar</span>
      </div>

      <div className="volume-summary-grid">
        {summaries.map(({ volumeMl, cheapest }) => (
          <div
            key={volumeMl}
            className="volume-card"
            onClick={() => onSelectVolume(volumeMl)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') onSelectVolume(volumeMl);
            }}
          >
            <div className="volume-card-top">
              <span className="vol-tag">{volumeMl} ml</span>
              <span className="store-tag">{cheapest.storeName}</span>
            </div>

            <p className="volume-card-name" title={cheapest.name}>
              {cheapest.name}
            </p>

            <div className="volume-card-prices">
              <strong>{formatARS(cheapest.price)}</strong>
              {cheapest.pricePerMl && (
                <span className="per-ml-badge">{formatARS(cheapest.pricePerMl)}/ml</span>
              )}
            </div>

            <a
              href={cheapest.url}
              target="_blank"
              rel="noopener noreferrer"
              className="volume-card-link"
              onClick={(e) => e.stopPropagation()}
            >
              Ver en tienda ↗
            </a>
          </div>
        ))}
      </div>
    </section>
  );
}