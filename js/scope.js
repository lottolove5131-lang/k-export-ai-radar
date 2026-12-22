export const BROAD = {
  'products-baby-care': { slug: 'baby-skincare-bath-products' },
  'products-beauty-bath': { slug: 'bath-body-brands-overall' },
  'products-beauty-haircare': { slug: 'hair-care-brands-trusted' },
  'products-beauty-moisturizer': { slug: 'face-moisturizers' },
  'products-beauty-skincare': { slug: 'skincare-brands-trusted' },
  'products-beauty-suncare': { slug: 'sunscreens' },
  'products-food-condiments': { slug: 'sauce-condiment-brands' },
  'products-food-energy-drinks': { slug: 'energy-sports-drinks', not: /박카스/ },
  'products-food-frozen': { slug: 'ice-cream-brands' },
  'products-food-instant': { slug: 'instant-noodles-ready-meals' },
  'products-food-snacks': { slug: 'snacks-chips' },
  'products-food-tea': { slug: 'tea-brands', not: /커피|카누|맥심|coffee/i },
  'products-home-appliances-small': { slug: 'small-kitchen-appliances' },
  'products-home-cookware': { slug: 'pots-pans-home-cooking' },
  'products-home-vacuums': { slug: 'vacuum-cleaners-overall' },
  'products-home-water-purifiers': { slug: 'water-filters-home' },
};

export const NARROW = {
  'products-beauty-base-makeup': [['foundations', /쿠션|파운데이션|foundation/i]],
  'products-beauty-cleansing': [
    ['cleansing-balms-oils', /클렌징\s*(밤|오일)|balm|cleansing oil/i],
    ['face-washes', /클렌징\s*(폼|젤)|클렌저|폼클렌|face wash/i],
  ],
  'products-beauty-lip': [['long-lasting-lip-stains', /래스팅\s*틴트/]],
  'products-beauty-masks': [
    ['clay-masks', /클레이\s*(팩|마스크)|clay mask/i],
    ['sheet-masks', /시트\s*마스크|뽑아쓰는\s*마스크|sheet mask/i],
  ],
  'products-beauty-scalp': [
    ['shampoos-thinning-hair', /탈모.*샴푸|샴푸.*탈모/],
    ['scalp-treatments', /두피|스칼프|scalp/i],
  ],
  'products-beauty-serum': [
    ['retinol-products', /레티놀|retinol/i],
    ['hyaluronic-acid-serums', /히알루론산\s*세럼/],
    ['vitamin-c-serums', /비타\s*C|비타민\s*C/i],
  ],
  'products-beauty-toner': [
    ['toner-pads', /패드/],
    ['facial-toners', /토너/],
  ],
  'products-home-air': [['air-purifiers-home-use', /퓨리케어|공기청정/]],
};

export function unnamedSlugs(key, krNames) {
  const names = krNames.filter(Boolean);
  const first = names[0] || '';
  const b = BROAD[key];
  if (b) return !b.not || !names.some((n) => b.not.test(n)) ? [b.slug] : [];
  const out = [];
  for (const [slug, re] of NARROW[key] || []) if (re.test(first)) out.push(slug);
  if (!out.length) for (const [slug, re] of NARROW[key] || []) if (names.some((n) => re.test(n))) out.push(slug);
  return out.slice(0, 1);
}
