export function SearchHeader({
  query,
  setQuery,
  includeOutOfStock,
  setIncludeOutOfStock,
  onSearch,
  loading
}) {
  const handleSubmit = (e) => {
    e.preventDefault();
    if (query.trim().length >= 2) {
      onSearch();
    }
  };

  return (
    <header className="header">
      <div>
        <h1>Comparador de Perfumerías</h1>
        <p className="subtitle">
          Compara precios en tiempo real entre las cadenas oficiales de Argentina
        </p>
      </div>

      <form className="search-form" onSubmit={handleSubmit}>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ej: sauvage, acqua di gio, bleu de chanel..."
          aria-label="Buscar perfume o producto"
        />
        <button type="submit" disabled={loading || query.trim().length < 2}>
          {loading ? 'Buscando...' : 'Comparar'}
        </button>
      </form>

      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={includeOutOfStock}
          onChange={(e) => setIncludeOutOfStock(e.target.checked)}
        />
        Incluir sin stock
      </label>
    </header>
  );
}