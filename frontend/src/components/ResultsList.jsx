const formatARS = (value) =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0
  }).format(value);

export function ResultsList({ items, bestUrl }) {
  if (!items.length) {
    return (
      <div className="empty-state">
        No hay productos que coincidan con los filtros seleccionados.
      </div>
    );
  }

  return (
    <div className="results-list">
      {items.map((item, idx) => {
        const isCheapest = idx === 0 && item.inStock && item.url === bestUrl;
        return (
          <article
            key={`${item.storeId}-${item.url}-${item.name}-${idx}`}
            className={`result-card ${isCheapest ? 'is-cheapest' : ''} ${
              !item.inStock ? 'out-of-stock' : ''
            }`}
          >
            {item.image && (
              <img src={item.image} alt={item.name} className="result-img" loading="lazy" />
            )}

            <div className="result-body">
              <div className="result-top">
                <span className="store-tag">{item.storeName}</span>
                {item.volumeMl && <span className="vol-tag">{item.volumeMl} ml</span>}
                {item.gender && (
                  <span className="vol-tag" style={{ textTransform: 'capitalize' }}>
                    {item.gender}
                  </span>
                )}
                {item.pricePerMl && (
                  <span className="per-ml-badge">{formatARS(item.pricePerMl)}/ml</span>
                )}
                {!item.inStock && <span className="stock-tag">Sin stock</span>}
              </div>

              <h3 className="result-title">{item.name}</h3>

              <div className="result-prices">
                <span className="price-main">{formatARS(item.price)}</span>
                {item.discountPercent > 0 && (
                  <>
                    <span className="price-old">{formatARS(item.listPrice)}</span>
                    <span className="discount-pill">-{item.discountPercent}%</span>
                  </>
                )}
              </div>
            </div>

            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary"
            >
              Ver oferta ↗
            </a>
          </article>
        );
      })}
    </div>
  );
}