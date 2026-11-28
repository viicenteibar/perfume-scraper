import { STORES } from '../config/stores.js';
import { searchVtexStore } from '../adapters/vtexAdapter.js';
import { searchParfumerie } from '../adapters/parfumerieAdapter.js';
import { searchRuizYRoca } from '../adapters/ruizYRocaAdapter.js';
import { searchChester } from '../adapters/chesterAdapter.js';

function normalizeText(str = '') {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchesQuery(productName, query) {
  const normalizedName = normalizeText(productName);
  const terms = normalizeText(query).split(' ').filter(Boolean);
  if (terms.length === 0) return true;
  return terms.every((term) => normalizedName.includes(term));
}

function deduplicateProducts(products) {
  const seen = new Map();

  for (const item of products) {
    const key = [
      item.storeId,
      normalizeText(item.name),
      item.volumeMl ?? 'na',
      item.weightGr ?? 'na',
      item.price
    ].join('|');

    if (!seen.has(key)) {
      seen.set(key, item);
    } else {
      // Si el duplicado tiene stock y el anterior no, nos quedamos con el que tiene stock
      const existing = seen.get(key);
      if (!existing.inStock && item.inStock) {
        seen.set(key, item);
      }
    }
  }

  return Array.from(seen.values());
}

export async function searchAllStores(query, options = {}) {
  const { includeOutOfStock = false } = options;

  const tasks = STORES.map(async (store) => {
    const start = Date.now();
    let products = [];

    if (store.type === 'vtex') {
      products = await searchVtexStore(store, query);
    } else if (store.type === 'parfumerie') {
      products = await searchParfumerie(store, query);
    } else if (store.type === 'ruizyroca') {
      products = await searchRuizYRoca(store, query);
    } else if (store.type === 'chester') {
      products = await searchChester(store, query);
    }

    return {
      storeId: store.id,
      storeName: store.name,
      elapsedMs: Date.now() - start,
      rawCount: products.length,
      products
    };
  });

  const settled = await Promise.allSettled(tasks);

  const collected = [];
  const storeStatus = [];

  settled.forEach((res, idx) => {
    const store = STORES[idx];
    if (res.status === 'fulfilled') {
      collected.push(...res.value.products);
      storeStatus.push({
        storeId: store.id,
        storeName: store.name,
        ok: true,
        rawCount: res.value.rawCount,
        elapsedMs: res.value.elapsedMs
      });
    } else {
      storeStatus.push({
        storeId: store.id,
        storeName: store.name,
        ok: false,
        error: res.reason?.message || 'Error desconocido'
      });
    }
  });

  // 1. Filtrar por coincidencia real con lo buscado
  const relevant = collected.filter((item) => matchesQuery(item.name, query));

  // 2. Filtrar stock si no se pidió explícitamente incluir sin stock
  const stocked = includeOutOfStock
    ? relevant
    : relevant.filter((item) => item.inStock);

  // 3. Eliminar duplicados exactos por tienda/nombre/tamaño/precio
  const cleanResults = deduplicateProducts(stocked);

  // 4. Ordenar: en stock primero, luego menor precio, luego mayor descuento
  cleanResults.sort((a, b) => {
    if (a.inStock !== b.inStock) return a.inStock ? -1 : 1;
    if (a.price !== b.price) return a.price - b.price;
    return b.discountPercent - a.discountPercent;
  });

  // Contar cuántos resultados limpios aportó cada tienda
  const cleanCountByStore = cleanResults.reduce((acc, item) => {
    acc[item.storeId] = (acc[item.storeId] || 0) + 1;
    return acc;
  }, {});

  const enrichedStatus = storeStatus.map((st) => ({
    ...st,
    count: cleanCountByStore[st.storeId] || 0
  }));

  return {
    query,
    includeOutOfStock,
    totalResults: cleanResults.length,
    storeStatus: enrichedStatus,
    results: cleanResults
  };
}