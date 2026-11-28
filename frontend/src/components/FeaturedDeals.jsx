import { useMemo, useState } from 'react';

const formatARS = (value) =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0
  }).format(value);

const QUICK_SEARCHES = [
  'Calvin Klein',
  'Antonio Banderas',
  'Versace',
  'Nautica',
  '212',
  'Invictus',
  'Acqua di Giò',
  'Sauvage'
];

const GENDER_TABS = [
  { id: 'all', label: 'Todos' },
  { id: 'hombre', label: 'Hombre' },
  { id: 'mujer', label: 'Mujer' },
  { id: 'unisex', label: 'Unisex' }
];

function extractSearchTerm(fullName = '') {
  return fullName
    .replace(/\b\d+(?:[.,]\d+)?\s*(ml|cc)\b/gi, '')
    .replace(/\b(eau de parfum|eau de toilette|parfum|edt|edp|elixir|cologne|refillable|set)\b/gi, '')
    .replace(/[-–]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .slice(0, 3)
    .join(' ');
}

export function FeaturedDeals({ deals, loading, onQuickSearch, onRefresh }) {
  const [selectedGender, setSelectedGender] = useState('all');

  const countsByGender = useMemo(() => {
    const counts = { all: deals.length, hombre: 0, mujer: 0, unisex: 0 };
    for (const item of deals) {
      if (item.gender && counts[item.gender] !== undefined) {
        counts[item.gender] += 1;
      }
    }
    return counts;
  }, [deals]);

  const visibleDeals = useMemo(() => {
    const filtered =
      selectedGender === 'all'
        ? deals
        : deals.filter((item) => item.gender === selectedGender);
    return filtered.slice(0, 12);
  }, [deals, selectedGender]);

  return (
    <section className="featured-section">
      <div className="quick-searches">
        <span className="filter-label">Búsquedas rápidas:</span>
        {QUICK_SEARCHES.map((term) => (
          <button
            key={term}
            type="button"
            className="chip"
            onClick={() => onQuickSearch(term)}
          >
            {term}
          </button>
        ))}
      </div>

      <div className="featured-header">
        <div>
          <h2>Oportunidades y ofertas destacadas</h2>
          <p>Fragancias en stock con buena relación precio/ml y descuento real</p>
        </div>
        <button
          type="button"
          className="btn-secondary"
          onClick={onRefresh}
          disabled={loading}
        >
          {loading ? 'Actualizando...' : '↻ Actualizar'}
        </button>
      </div>

      <div className="quick-searches" style={{ marginBottom: '1rem' }}>
        <span className="filter-label">Filtrar ofertas:</span>
        {GENDER_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={selectedGender === tab.id ? 'chip active' : 'chip'}
            onClick={() => setSelectedGender(tab.id)}
          >
            {tab.label} ({countsByGender[tab.id]})
          </button>
        ))}
      </div>

      {loading && deals.length === 0 ? (
        <div className="empty-state">Buscando las mejores ofertas en las tiendas...</div>
      ) : visibleDeals.length === 0 ? (
        <div className="empty-state">
          No hay ofertas destacadas para esta categoría en este momento.
        </div>
      ) : (
        <div className="deals-grid">
          {visibleDeals.map((item, idx) => (
            <article key={`${item.storeId}-${item.url}-${idx}`} className="deal-card">
              <div className="deal-card-top">
                <span className="store-tag">{item.storeName}</span>
                <span className="discount-pill">-{item.discountPercent}%</span>
              </div>

              <div className="deal-card-media">
                {item.image && (
                  <img src={item.image} alt={item.name} loading="lazy" />
                )}
              </div>

              <div className="deal-card-tags">
                {item.volumeMl && <span className="vol-tag">{item.volumeMl} ml</span>}
                {item.gender && (
                  <span className="vol-tag" style={{ textTransform: 'capitalize' }}>
                    {item.gender}
                  </span>
                )}
                {item.pricePerMl && (
                  <span className="per-ml-badge">{formatARS(item.pricePerMl)}/ml</span>
                )}
              </div>

              <h3 className="deal-card-title" title={item.name}>
                {item.name}
              </h3>

              <div className="deal-card-prices">
                <strong className="price-main">{formatARS(item.price)}</strong>
                {item.listPrice > item.price && (
                  <span className="price-old">{formatARS(item.listPrice)}</span>
                )}
              </div>

              <div className="deal-card-actions">
                <button
                  type="button"
                  className="btn-compare-mini"
                  onClick={() => onQuickSearch(extractSearchTerm(item.name))}
                >
                  Comparar
                </button>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-buy-mini"
                >
                  Ir a tienda ↗
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}