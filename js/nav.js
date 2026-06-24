// nav.js - Navigation helpers (URL params بدل localStorage)

/**
 * ينتقل لصفحة تفاصيل الإعلان مع ID في الـ URL
 * @param {string} listingId
 * @param {string} [returnTo] - الصفحة للرجوع إليها
 */
export function goToListing(listingId, returnTo = null) {
  if (!listingId) {
    console.error('goToListing: missing listingId');
    return;
  }
  // تحقق إن الـ ID شكله صحيح (Firestore IDs = 20 chars alphanumeric)
  if (!/^[A-Za-z0-9_-]{1,30}$/.test(listingId)) {
    console.error('goToListing: invalid listingId format');
    return;
  }
  const url = new URL('./listing-detail.html', window.location.href);
  url.searchParams.set('id', listingId);
  if (returnTo) url.searchParams.set('from', returnTo);
  window.location.href = url.toString();
}

/**
 * يستخرج listingId من URL params (مع fallback لـ localStorage للتوافق)
 * @returns {string|null}
 */
export function getListingIdFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');
  if (id && /^[A-Za-z0-9_-]{1,30}$/.test(id)) return id;
  // fallback: للتوافق مع الإشارات القديمة
  const legacy = localStorage.getItem('listingId');
  if (legacy && /^[A-Za-z0-9_-]{1,30}$/.test(legacy)) return legacy;
  return null;
}

/**
 * تنظيف localStorage القديم (listingId من الإشارات القديمة)
 */
export function cleanupLegacyStorage() {
  localStorage.removeItem('listingId');
  localStorage.removeItem('filterCat');
  localStorage.removeItem('filterCity');
  localStorage.removeItem('editListingId');
  localStorage.removeItem('userId');
  localStorage.removeItem('userEmail');
  localStorage.removeItem('userType');
}

/**
 * ينتقل لصفحة مع الحفاظ على state
 */
export function goTo(page, params = {}) {
  const url = new URL(`./${page}`, window.location.href);
  for (const [k, v] of Object.entries(params)) {
    if (v) url.searchParams.set(k, v);
  }
  window.location.href = url.toString();
}

/**
 * ينتقل للخلف (مع fallback)
 */
export function goBackOr(fallback = 'index.html') {
  if (document.referrer && document.referrer !== window.location.href) {
    history.back();
  } else {
    window.location.href = fallback;
  }
}
