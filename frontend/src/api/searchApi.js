const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export async function searchPerfumes(query, includeOutOfStock = false) {
  const params = new URLSearchParams({
    q: query.trim(),
    includeOutOfStock: String(includeOutOfStock)
  });

  const response = await fetch(`${API_BASE_URL}/api/search?${params.toString()}`);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Error al consultar las tiendas');
  }

  return data;
}

export async function fetchFeaturedDeals(refresh = false) {
  const params = new URLSearchParams({ refresh: String(refresh) });
  const response = await fetch(`${API_BASE_URL}/api/deals?${params.toString()}`);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Error al cargar ofertas destacadas');
  }

  return data;
}