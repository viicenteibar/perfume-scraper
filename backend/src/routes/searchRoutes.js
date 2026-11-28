import { Router } from 'express';
import { searchAllStores } from '../services/searchService.js';

const router = Router();

const FEATURED_QUERIES = [
  'calvin klein',
  'antonio banderas',
  'nautica',
  'versace',
  'benetton',
  'halloween',
  'davidoff',
  '212',
  'invictus',
  'acqua di gio'
];

let dealsCache = {
  timestamp: 0,
  items: []
};
const DEALS_TTL_MS = 20 * 60 * 1000; // 20 minutos

function normalizeDedupeKey(name = '') {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 22);
}

router.get('/search', async (req, res) => {
  const { q, includeOutOfStock } = req.query;

  if (!q || q.trim().length < 2) {
    return res.status(400).json({ error: 'Ingresá al menos 2 caracteres en el parámetro q' });
  }

  try {
    const data = await searchAllStores(q.trim(), {
      includeOutOfStock: includeOutOfStock === 'true'
    });
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'Error interno al buscar productos', details: error.message });
  }
});

router.get('/deals', async (req, res) => {
  const forceRefresh = req.query.refresh === 'true';
  const maxPrice = Number(req.query.maxPrice) || 160000;
  const now = Date.now();

  if (!forceRefresh && dealsCache.items.length > 0 && now - dealsCache.timestamp < DEALS_TTL_MS) {
    const filtered = dealsCache.items.filter((i) => i.price <= maxPrice);
    return res.json({
      cached: true,
      updatedAt: dealsCache.timestamp,
      deals: filtered
    });
  }

  try {
    const responses = await Promise.allSettled(
      FEATURED_QUERIES.map((term) => searchAllStores(term, { includeOutOfStock: false }))
    );

    const candidates = [];

    for (const r of responses) {
      if (r.status !== 'fulfilled') continue;
      for (const item of r.value.results || []) {
        if (
          !item.inStock ||
          item.isAccessory ||
          !item.volumeMl ||
          item.volumeMl < 30 ||
          item.discountPercent < 15
        ) {
          continue;
        }
        candidates.push(item);
      }
    }

    candidates.sort((a, b) => {
      const scoreA = (a.pricePerMl || 9999) * (1 - a.discountPercent / 200);
      const scoreB = (b.pricePerMl || 9999) * (1 - b.discountPercent / 200);
      return scoreA - scoreB;
    });

    const seenProducts = new Set();
    const uniqueDeals = [];

    for (const item of candidates) {
      const key = `${normalizeDedupeKey(item.name)}-${item.volumeMl}`;
      if (seenProducts.has(key)) continue;
      seenProducts.add(key);
      uniqueDeals.push(item);
    }

    dealsCache = { timestamp: now, items: uniqueDeals };

    res.json({
      cached: false,
      updatedAt: now,
      deals: uniqueDeals.filter((i) => i.price <= maxPrice)
    });
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener ofertas destacadas', details: error.message });
  }
});

export default router;