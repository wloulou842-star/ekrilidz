// sanitize.js - حماية من XSS
// استخدم esc() لكل نص قادم من المستخدم/Firestore قبل الـ render

const HTML_ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
  '/': '&#x2F;',
  '`': '&#x60;',
  '=': '&#x3D;'
};

function esc(str) {
  if (str === null || str === undefined) return '';
  const s = String(str);
  return s.replace(/[&<>"'`=\/]/g, (ch) => HTML_ESCAPE_MAP[ch]);
}

// يبني عنصر DOM بأمان (بدل innerHTML)
function el(tag, attrs = {}, text = '') {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else if (k === 'onclick') node.onclick = v;
    else if (k.startsWith('data-')) node.setAttribute(k, v);
    else if (k === 'src') node.src = v;
    else if (k === 'alt') node.alt = v;
    else if (k === 'style') node.style.cssText = v;
  }
  if (text) node.textContent = text;
  return node;
}

export { esc, el };
