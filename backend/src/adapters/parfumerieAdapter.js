import { chromium } from 'playwright';
import { normalizeProduct } from '../services/parserUtils.js';

function parseArgPrice(rawText = '') {
  const cleaned = rawText
    .replace(/[^\d.,]/g, '')
    .replace(/\./g, '')
    .replace(',', '.');
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

export async function searchParfumerie(store, query) {
  const searchUrl = `${store.baseUrl}/catalogsearch/result/?q=${encodeURIComponent(query)}`;
  let browser;

  try {
    browser = await chromium.launch({
      headless: true,
      args: ['--disable-blink-features=AutomationControlled', '--no-sandbox']
    });

    const context = await browser.newContext({
      userAgent:
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      viewport: { width: 1280, height: 720 },
      locale: 'es-AR'
    });

    const page = await context.newPage();
    page.setDefaultTimeout(5500);

    await page.route('**/*', (route) => {
      const type = route.request().resourceType();
      if (['image', 'stylesheet', 'font', 'media'].includes(type)) {
        return route.abort();
      }
      return route.continue();
    });

    await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 6000 });
    await page.waitForSelector('.product-item, .products-grid li', { timeout: 3500 }).catch(() => {});

    const rawItems = await page.evaluate(() => {
      const cards = document.querySelectorAll('.product-item, .products-grid li.item');
      return Array.from(cards).map((el) => {
        const link = el.querySelector('a.product-item-link, .product-name a, a[href*=".html"]');
        const img = el.querySelector('img');
        const finalPriceEl = el.querySelector('[data-price-type="finalPrice"]');
        const oldPriceEl = el.querySelector('[data-price-type="oldPrice"]');
        const priceTextEl = el.querySelector('.price-wrapper .price, .price');

        const priceAttr = finalPriceEl?.getAttribute('data-price-amount');
        const oldAttr = oldPriceEl?.getAttribute('data-price-amount');
        const noStock = Boolean(el.querySelector('.stock.unavailable'));

        return {
          name: link?.textContent?.trim() || img?.getAttribute('alt')?.trim() || '',
          url: link?.getAttribute('href') || '',
          image: img?.getAttribute('src') || img?.getAttribute('data-src') || '',
          priceAttr,
          oldAttr,
          priceText: priceTextEl?.textContent?.trim() || '',
          inStock: !noStock
        };
      });
    });

    const results = [];
    for (const item of rawItems) {
      const price = item.priceAttr
        ? parseFloat(item.priceAttr)
        : parseArgPrice(item.priceText);
      const listPrice = item.oldAttr ? parseFloat(item.oldAttr) : price;

      if (item.name && price > 0) {
        results.push(
          normalizeProduct({
            storeId: store.id,
            storeName: store.name,
            name: item.name,
            price,
            listPrice: listPrice > price ? listPrice : price,
            inStock: item.inStock,
            url: item.url,
            image: item.image
          })
        );
      }
    }

    return results;
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
}