const GENDER_OPTIONS = [
  { id: 'all', label: 'Todos' },
  { id: 'hombre', label: 'Hombre' },
  { id: 'mujer', label: 'Mujer' },
  { id: 'unisex', label: 'Unisex' }
];

export function FiltersBar({
  volumes,
  selectedVolume,
  setSelectedVolume,
  selectedGender,
  setSelectedGender,
  stores,
  selectedStore,
  setSelectedStore,
  totalCount,
  filteredCount
}) {
  return (
    <div className="filters-bar">
      <div className="filter-group">
        <span className="filter-label">Género:</span>
        {GENDER_OPTIONS.map((g) => (
          <button
            key={g.id}
            type="button"
            className={selectedGender === g.id ? 'chip active' : 'chip'}
            onClick={() => setSelectedGender(g.id)}
          >
            {g.label}
          </button>
        ))}
      </div>

      <div className="filter-group">
        <span className="filter-label">Volumen:</span>
        <button
          type="button"
          className={selectedVolume === 'all' ? 'chip active' : 'chip'}
          onClick={() => setSelectedVolume('all')}
        >
          Todos
        </button>
        {volumes.map((ml) => (
          <button
            key={ml}
            type="button"
            className={selectedVolume === ml ? 'chip active' : 'chip'}
            onClick={() => setSelectedVolume(ml)}
          >
            {ml} ml
          </button>
        ))}
      </div>

      <div className="filter-group">
        <label htmlFor="store-select" className="filter-label">
          Tienda:
        </label>
        <select
          id="store-select"
          value={selectedStore}
          onChange={(e) => setSelectedStore(e.target.value)}
        >
          <option value="all">Todas las tiendas</option>
          {stores.map((st) => (
            <option key={st.storeId} value={st.storeId}>
              {st.storeName} ({st.count})
            </option>
          ))}
        </select>
      </div>

      <div className="results-counter">
        Mostrando <strong>{filteredCount}</strong> de <strong>{totalCount}</strong>
      </div>
    </div>
  );
}