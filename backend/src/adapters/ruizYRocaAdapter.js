import axios from 'axios';
import * as cheerio from 'cheerio';
import { normalizeProduct } from '../services/parserUtils.js';

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml'
};

function parseArgPrice(rawText = '') {
  // Convierte "$ 245.900,00" o "$245.900" a número JS 245900
  const cleaned = rawText
    .replace(/[^\d.,]/g, '')
    .replace(/\./g, '')
    .replace(',', '.');
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

export async function searchRuizYRoca(store, query) {
  const url = `${store.baseUrl}/search/?q=${encodeURIComponent(query)}`;
  const { data: html } = await axios.get(url, { headers: HEADERS, timeout: 10000 });
  const $ = cheerio.load(html);
  const results = [];

  $('.js-item-product').each((_, el) => {
    const $item = $(el);
    const linkEl = $item.find('a.item-link, a[href*="/productos/"]').first();
    const name =
      $item.find('.js-item-name').text().trim() ||
      linkEl.attr('title')?.trim() ||
      '';
    const href = linkEl.attr('href') || '';
    const productUrl = href.startsWith('http') ? href : `${store.baseUrl}${href}`;

    const imgEl = $item.find('img').first();
    const image = imgEl.attr('data-srcset')?.split(' ')[0] || imgEl.attr('src') || '';

    const priceText = $item.find('.js-price-display').first().text();
    const compareText = $item.find('.js-compare-price-display').first().text();

    const price = parseArgPrice(priceText);
    const listPrice = parseArgPrice(compareText) || price;

    const outOfStock =
      $item.find('.js-stock-label-no-stock, .label-no-stock').length > 0 ||
      $item.text().toLowerCase().includes('sin stock');

    if (name && price > 0) {
      results.push(
        normalizeProduct({
          storeId: store.id,
          storeName: store.name,
          name,
          price,
          listPrice: listPrice > price ? listPrice : price,
          inStock: !outOfStock,
          url: productUrl,
          image: image.startsWith('//') ? `https:${image}` : image
        })
      );
    }
  });

  return results;
}