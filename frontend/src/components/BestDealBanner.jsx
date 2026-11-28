const formatARS = (value) =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0
  }).format(value);

export function BestDealBanner({ bestItem, selectedVolume }) {
  if (!bestItem) return null;

  return (
    <section className="best-deal">
      <div className="best-deal-badge">
        Más barato {selectedVolume !== 'all' ? `en ${selectedVolume} ml` : 'encontrado'}
      </div>

      <div className="best-deal-content">
        {bestItem.image && (
          <img src={bestItem.image} alt={bestItem.name} className="best-deal-img" />
        )}

        <div className="best-deal-info">
          <div className="result-top">
            <span className="store-tag">{bestItem.storeName}</span>
            {bestItem.volumeMl && <span className="vol-tag">{bestItem.volumeMl} ml</span>}
            {bestItem.pricePerMl && (
              <span className="per-ml-badge">{formatARS(bestItem.pricePerMl)}/ml</span>
            )}
          </div>
          <h2>{bestItem.name}</h2>
          <div className="price-line">
            <strong className="price-main">{formatARS(bestItem.price)}</strong>
            {bestItem.discountPercent > 0 && (
              <>
                <span className="price-old">{formatARS(bestItem.listPrice)}</span>
                <span className="discount-pill">-{bestItem.discountPercent}%</span>
              </>
            )}
          </div>
        </div>

        <a
          href={bestItem.url}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-buy"
        >
          Ir a la tienda ↗
        </a>
      </div>
    </section>
  );
}