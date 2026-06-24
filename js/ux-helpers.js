// ux-helpers.js - Toast + Skeleton + Ripple + Confirm modal
// استورد هذا في كل صفحة لتحسين الـ UX

/**
 * Toast notifications (بديل أنيق لـ alert())
 * @param {string} message
 * @param {'success'|'error'|'warn'|'info'} type
 * @param {number} duration ms
 */
export function toast(message, type = 'info', duration = 3000) {
  // إزالة أي toast قديم
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const t = document.createElement('div');
  t.className = `toast ${type}`;

  const icons = {
    success: 'fa-circle-check',
    error: 'fa-circle-exclamation',
    warn: 'fa-triangle-exclamation',
    info: 'fa-circle-info'
  };

  const icon = document.createElement('i');
  icon.className = `fa-solid ${icons[type] || icons.info}`;
  t.appendChild(icon);

  const text = document.createElement('span');
  text.textContent = String(message);
  t.appendChild(text);

  document.body.appendChild(t);

  // trigger reflow ثم show
  requestAnimationFrame(() => t.classList.add('show'));

  setTimeout(() => {
    t.classList.remove('show');
    setTimeout(() => t.remove(), 300);
  }, duration);
}

/**
 * Skeleton card (placeholder أثناء التحميل)
 */
export function skeletonCard() {
  const card = document.createElement('div');
  card.className = 'skeleton-card fade-in';
  const img = document.createElement('div');
  img.className = 'skeleton skeleton-img';
  card.appendChild(img);
  const line1 = document.createElement('div');
  line1.className = 'skeleton skeleton-line';
  card.appendChild(line1);
  const line2 = document.createElement('div');
  line2.className = 'skeleton skeleton-line short';
  card.appendChild(line2);
  return card;
}

/**
 * Confirm dialog (بديل confirm() البشع)
 * @returns {Promise<boolean>}
 */
export function confirmDialog({ title = 'تأكيد', message, confirmText = 'تأكيد', cancelText = 'إلغاء', danger = false } = {}) {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.style.cssText = `
      position: fixed; inset: 0;
      background: rgba(0,0,0,0.7);
      backdrop-filter: blur(5px);
      display: flex; align-items: center; justify-content: center;
      z-index: 100000;
      padding: 20px;
      animation: fadeIn 0.2s;
    `;

    const box = document.createElement('div');
    box.style.cssText = `
      width: 100%; max-width: 360px;
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 24px;
      animation: scaleIn 0.3s var(--ease-spring);
    `;

    if (title) {
      const h = document.createElement('h3');
      h.style.cssText = 'color: #fff; font-size: 18px; margin-bottom: 12px; font-weight: 700;';
      h.textContent = title;
      box.appendChild(h);
    }

    if (message) {
      const p = document.createElement('p');
      p.style.cssText = 'color: rgba(255,255,255,0.7); font-size: 14px; line-height: 1.6; margin-bottom: 20px;';
      p.textContent = message;
      box.appendChild(p);
    }

    const actions = document.createElement('div');
    actions.style.cssText = 'display: flex; gap: 10px;';

    const cancelBtn = document.createElement('button');
    cancelBtn.textContent = cancelText;
    cancelBtn.style.cssText = 'flex: 1; padding: 11px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); color: #fff; border-radius: 10px; font-family: Cairo, sans-serif; font-size: 14px; font-weight: 600; cursor: pointer;';
    cancelBtn.addEventListener('click', () => { overlay.remove(); resolve(false); });

    const confirmBtn = document.createElement('button');
    confirmBtn.textContent = confirmText;
    confirmBtn.style.cssText = `flex: 1; padding: 11px; background: ${danger ? '#ef4444' : 'linear-gradient(135deg, #28a745, #1e7e34)'}; border: none; color: #fff; border-radius: 10px; font-family: Cairo, sans-serif; font-size: 14px; font-weight: 700; cursor: pointer;`;
    confirmBtn.addEventListener('click', () => { overlay.remove(); resolve(true); });

    actions.appendChild(cancelBtn);
    actions.appendChild(confirmBtn);
    box.appendChild(actions);
    overlay.appendChild(box);
    document.body.appendChild(overlay);

    // ESC لإغلاق
    const escHandler = (e) => {
      if (e.key === 'Escape') { overlay.remove(); resolve(false); document.removeEventListener('keydown', escHandler); }
    };
    document.addEventListener('keydown', escHandler);

    // click خارج الـ box
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) { overlay.remove(); resolve(false); }
    });

    confirmBtn.focus();
  });
}

/**
 * Ripple effect للأزرار
 */
export function initRipple() {
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn-primary, .btn-login, .btn-register, .btn-submit-all, .btn-gold, .nav-add, .banner-btn');
    if (!btn) return;

    const rect = btn.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const x = e.clientX - rect.left - size / 2;
    const y = e.clientY - rect.top - size / 2;

    const ripple = document.createElement('span');
    ripple.className = 'ripple-effect';
    ripple.style.width = ripple.style.height = size + 'px';
    ripple.style.left = x + 'px';
    ripple.style.top = y + 'px';

    if (!btn.classList.contains('ripple')) btn.classList.add('ripple');
    if (getComputedStyle(btn).position === 'static') btn.style.position = 'relative';
    if (getComputedStyle(btn).overflow !== 'hidden') btn.style.overflow = 'hidden';

    btn.appendChild(ripple);
    setTimeout(() => ripple.remove(), 600);
  });
}

/**
 * Stagger animation للعناصر (مثل listings grid)
 */
export function staggerIn(elements, delay = 50) {
  Array.from(elements).forEach((el, i) => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(20px)';
    setTimeout(() => {
      el.style.transition = 'opacity 0.4s, transform 0.4s';
      el.style.opacity = '1';
      el.style.transform = 'translateY(0)';
    }, i * delay);
  });
}

/**
 * تهيئة كل الـ UX helpers تلقائياً
 * تستبدل window.alert/confirm بـ toast/confirmDialog
 */
export function initUXHelpers() {
  initRipple();

  // استبدال alert/confirm بـ toast/confirmDialog
  if (typeof window !== 'undefined') {
    window.__toast = toast;
    window.__confirmDialog = confirmDialog;

    // Monkey-patch: alert() → toast()
    if (!window.__alertPatched) {
      const origAlert = window.alert;
      window.alert = function(msg) {
        if (msg === undefined || msg === null) return;
        const text = String(msg);
        // تخمين النوع من الإيموجي
        let type = 'info';
        if (text.startsWith('❌') || text.includes('فشل') || text.includes('خطأ')) type = 'error';
        else if (text.startsWith('⚠️') || text.includes('تحذير')) type = 'warn';
        else if (text.startsWith('✅') || text.startsWith('🎉') || text.startsWith('👑')) type = 'success';
        toast(text, type, 4000);
        // أيضاً log للـ debugging
        if (typeof origAlert === 'function' && window.__alertDebug) {
          origAlert.call(window, msg);
        }
      };

      // window.confirm() نخليها كما هي (alert للحذف وما شابه)
      // المستخدم لو يبي styled confirm يستدعي ask() مباشرة

      window.__alertPatched = true;
    }
  }
}

/**
 * بديل لـ alert() — يستدعي الـ toast تلقائياً
 * @param {string} msg
 * @param {'success'|'error'|'warn'|'info'} type
 */
export function notify(msg, type = 'info') {
  if (typeof window !== 'undefined' && window.__toast) {
    window.__toast(msg, type);
  } else {
    // fallback
    console.log(`[${type}] ${msg}`);
  }
}

/**
 * بديل لـ confirm() — Promise<boolean>
 */
export function ask({ title, message, danger, confirmText, cancelText } = {}) {
  if (typeof window !== 'undefined' && window.__confirmDialog) {
    return window.__confirmDialog({ title, message, danger, confirmText, cancelText });
  }
  return Promise.resolve(window.confirm(message || title || 'تأكيد؟'));
}
