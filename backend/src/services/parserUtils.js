export function extractVolumeMl(text = '') {
  const match = text.match(/(\d+(?:[.,]\d+)?)\s*(ml|cc)\b/i);
  return match ? parseFloat(match[1].replace(',', '.')) : null;
}

export function extractWeightGr(text = '') {
  const match = text.match(/(\d+(?:[.,]\d+)?)\s*(gr?|g)\b/i);
  return match ? parseFloat(match[1].replace(',', '.')) : null;
}

export function extractGender(rawText = '') {
  const text = rawText
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (/\b(unisex|sin genero|all gender|genderless)\b/.test(text)) {
    return 'unisex';
  }

  const isMen = /\b(hombre|hombres|masculino|masculinos|caballero|men|man|for men|pour homme|homme|uomo)\b/.test(text);
  const isWomen = /\b(mujer|mujeres|femenino|femeninos|dama|women|woman|for women|for her|pour femme|femme|donna)\b/.test(text);

  if (isMen && isWomen) return 'unisex';
  if (isMen) return 'hombre';
  if (isWomen) return 'mujer';

  return null;
}

export function detectIsAccessory(rawText = '') {
  const text = rawText
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  return /\b(deo|desodorante|deodorant|stick|shower gel|gel de ducha|after shave|aftershave|locion|lotion|crema|moisturizer|balm|balsamo|shampoo|shampoing|serum|cleanser|limpiador|body splash|bruma|mist|galletita|alfajor|snack|chocolate|caramelo|yerba|cafe|te)\b/.test(text);
}

function cleanDuplicateTitle(productName, skuName) {
  const p = (productName || '').trim();
  const s = (skuName || '').trim();
  if (!s || p.toLowerCase() === s.toLowerCase()) return p;
  if (s.toLowerCase().includes(p.toLowerCase())) return s;
  if (p.toLowerCase().includes(s.toLowerCase())) return p;
  return `${p} - ${s}`;
}

export function normalizeProduct({
  storeId,
  storeName,
  name,
  skuName = '',
  extraText = '',
  price,
  listPrice,
  inStock,
  url,
  image
}) {
  const fullName = cleanDuplicateTitle(name, skuName);
  const volumeMl = extractVolumeMl(fullName);
  const weightGr = volumeMl ? null : extractWeightGr(fullName);
  const gender = extractGender(`${fullName} ${url || ''} ${extraText}`);
  const isAccessory = detectIsAccessory(fullName);

  const numericPrice = Number(price);
  const numericListPrice = listPrice ? Number(listPrice) : numericPrice;
  const pricePerMl =
    volumeMl && volumeMl > 0 ? Math.round(numericPrice / volumeMl) : null;

  const discountPercent =
    numericListPrice > numericPrice
      ? Math.round(((numericListPrice - numericPrice) / numericListPrice) * 100)
      : 0;

  return {
    storeId,
    storeName,
    name: fullName,
    volumeMl,
    weightGr,
    gender,
    isAccessory,
    price: numericPrice,
    listPrice: numericListPrice,
    pricePerMl,
    discountPercent,
    inStock: Boolean(inStock),
    url,
    image: image || ''
  };
}