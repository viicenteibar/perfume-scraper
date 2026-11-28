import axios from 'axios';
import { normalizeProduct } from '../services/parserUtils.js';

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
  'Accept': 'application/json'
};

export async function searchVtexStore(store, query) {
  const encodedQuery = encodeURIComponent(query);

  // 1. Intento vía Legacy Search API
  try {
    const legacyUrl = `${store.baseUrl}/api/catalog_system/pub/products/search?ft=${encodedQuery}&_from=0&_to=14`;
    const { data } = await axios.get(legacyUrl, { headers: HEADERS, timeout: 8000 });

    if (Array.isArray(data) && data.length > 0) {
      return parseLegacyVtex(store, data);
    }
  } catch (_) {
    // Si falla (403/404/timeout), probamos Intelligent Search
  }

  // 2. Fallback vía VTEX IO Intelligent Search
  const ioUrl = `${store.baseUrl}/api/io/_v/api/intelligent-search/product_search/?query=${encodedQuery}&count=15`;
  const { data } = await axios.get(ioUrl, { headers: HEADERS, timeout: 8000 });

  if (data?.products && Array.isArray(data.products)) {
    return parseLegacyVtex(store, data.products);
  }

  // 3. Fallback leyendo __STATE__ de VTEX IO (usado por Pigmento)
  try {
    const stateUrl = `${store.baseUrl}/${encodedQuery}?_q=${encodedQuery}&map=ft`;
    const { data: html } = await axios.get(stateUrl, {
      headers: { ...HEADERS, Accept: 'text/html' },
      timeout: 9000
    });

    const stateMatch = html.match(/__STATE__\s*=\s*({.+?})\s*<\/script>/s);
    if (stateMatch) {
      const state = JSON.parse(stateMatch[1]);
      return parseVtexState(store, state);
    }
  } catch (_) {
    // Si tampoco tiene __STATE__, devuelve vacío
  }

  return [];
}

function parseLegacyVtex(store, products) {
  const results = [];

  for (const product of products) {
    const productName = product.productName || '';
    const productUrl = product.link?.startsWith('http')
      ? product.link
      : `${store.baseUrl}${product.link || `/${product.linkText}/p`}`;

    const categoriesText = Array.isArray(product.categories)
      ? product.categories.join(' ')
      : '';
    const genderSpec = Array.isArray(product['Género'])
      ? product['Género'].join(' ')
      : Array.isArray(product['Genero'])
      ? product['Genero'].join(' ')
      : '';
    const extraText = `${categoriesText} ${genderSpec}`.trim();

    if (!Array.isArray(product.items)) continue;

    for (const item of product.items) {
      const seller = item.sellers?.[0];
      const offer = seller?.commertialOffer;

      if (!offer || !offer.Price || offer.Price <= 0) continue;

      results.push(
        normalizeProduct({
          storeId: store.id,
          storeName: store.name,
          name: productName,
          skuName: item.name || '',
          extraText,
          price: offer.Price,
          listPrice: offer.ListPrice,
          inStock: offer.AvailableQuantity > 0,
          url: productUrl,
          image: item.images?.[0]?.imageUrl || ''
        })
      );
    }
  }

  return results;
}

function parseVtexState(store, state) {
  const results = [];
  const entries = Object.entries(state);

  // En __STATE__, los SKUs tienen claves tipo "Product:123.items.0" y las ofertas "...commertialOffer"
  const productKeys = entries.filter(([key, val]) => val?.__typename === 'Product' && val?.productName);

  for (const [prodKey, prod] of productKeys) {
    const productUrl = prod.link?.startsWith('http')
      ? prod.link
      : `${store.baseUrl}${prod.link || `/${prod.linkText}/p`}`;

    // Buscar items asociados a este producto en el diccionario __STATE__
    const itemEntries = entries.filter(
      ([k, v]) => k.startsWith(`${prodKey}.items.`) && v?.__typename === 'SKU'
    );

    for (const [itemKey, item] of itemEntries) {
      const offer = state[`${itemKey}.sellers.0.commertialOffer`];
      if (!offer || !offer.Price || offer.Price <= 0) continue;

      const firstImgRef = item.images?.[0]?.id;
      const image = firstImgRef && state[firstImgRef]?.imageUrl ? state[firstImgRef].imageUrl : '';

      results.push(
        normalizeProduct({
          storeId: store.id,
          storeName: store.name,
          name: prod.productName,
          skuName: item.name || '',
          price: offer.Price,
          listPrice: offer.ListPrice || offer.Price,
          inStock: offer.AvailableQuantity > 0,
          url: productUrl,
          image
        })
      );
    }
  }

  return results;
}