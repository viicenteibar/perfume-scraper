import axios from 'axios';
import { normalizeProduct } from '../services/parserUtils.js';

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
  'Accept': 'application/json'
};

export async function searchChester(store, query) {
  const url = `${store.baseUrl}/search/suggest.json?q=${encodeURIComponent(query)}&resources[type]=product&resources[limit]=15`;
  const { data } = await axios.get(url, { headers: HEADERS, timeout: 8000 });

  const products = data?.resources?.results?.products || [];
  const results = [];

  for (const item of products) {
    // En Shopify suggest.json el precio suele venir como string (ej: "185000.00")
    const price = parseFloat(item.price);
    const listPrice = item.compare_at_price_max ? parseFloat(item.compare_at_price_max) : price;

    if (!item.title || !price || price <= 0) continue;

    results.push(
      normalizeProduct({
        storeId: store.id,
        storeName: store.name,
        name: item.title,
        price,
        listPrice: listPrice > price ? listPrice : price,
        inStock: item.available !== false,
        url: item.url?.startsWith('http') ? item.url : `${store.baseUrl}${item.url}`,
        image: item.image || item.featured_image?.url || ''
      })
    );
  }

  return results;
}