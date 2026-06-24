// placeholder.js - صور SVG inline كـ fallback (لا اعتماد على خدمات خارجية)

const PLACEHOLDER_SVG = (text = 'اكريلي', w = 300, h = 200) => {
  // نص عربي → إنجليزي (fallback)
  const safeText = String(text).replace(/[<>&"']/g, '').slice(0, 20) || 'Ekrili';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0b2a15"/>
      <stop offset="100%" stop-color="#143521"/>
    </linearGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#g)"/>
  <circle cx="${w/2}" cy="${h/2 - 10}" r="30" fill="#28a745" opacity="0.2"/>
  <text x="${w/2}" y="${h/2 + 5}" font-family="Cairo, sans-serif" font-size="18" font-weight="700" fill="#28a745" text-anchor="middle" direction="rtl">${safeText}</text>
  <text x="${w/2}" y="${h/2 + 30}" font-family="Arial, sans-serif" font-size="11" font-weight="900" fill="#d4af37" text-anchor="middle" letter-spacing="3">EKRILI</text>
</svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
};

// Hero placeholder (للـ listing-detail)
const HERO_PLACEHOLDER = (text = 'اكريلي') => PLACEHOLDER_SVG(text, 800, 400);

// Card placeholder
const CARD_PLACEHOLDER = (text = 'اكريلي') => PLACEHOLDER_SVG(text, 300, 200);

export { PLACEHOLDER_SVG, HERO_PLACEHOLDER, CARD_PLACEHOLDER };
