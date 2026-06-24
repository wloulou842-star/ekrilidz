// pwa-register.js - تسجيل Service Worker + Install prompt
// ضيفه قبل </body> في كل الصفحات
// يستخدم DOM API فقط (XSS-safe)

if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('./pwa/sw.js', {
        scope: './'
      });
      console.log('[PWA] Service Worker registered:', reg.scope);

      reg.addEventListener('updatefound', () => {
        const newWorker = reg.installing;
        if (!newWorker) return;

        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            showUpdateBanner();
          }
        });
      });
    } catch (err) {
      console.warn('[PWA] SW registration failed:', err);
    }
  });

  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    showInstallBanner();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    hideInstallBanner();
    console.log('[PWA] App installed');
  });
}

function showInstallBanner() {
  if (document.getElementById('pwa-install-banner')) return;
  if (sessionStorage.getItem('pwa-install-dismissed')) return;

  const banner = document.createElement('div');
  banner.id = 'pwa-install-banner';
  banner.style.cssText = `
    position: fixed;
    bottom: 90px;
    left: 16px;
    right: 16px;
    background: linear-gradient(135deg, #28a745, #1e7e34);
    color: white;
    padding: 12px 16px;
    border-radius: 14px;
    box-shadow: 0 8px 30px rgba(40, 167, 69, 0.4);
    z-index: 10000;
    display: flex;
    align-items: center;
    gap: 10px;
    font-family: 'Cairo', sans-serif;
    font-size: 13px;
    animation: slideUp 0.4s ease-out;
  `;

  // XSS-safe: DOM API فقط
  const icon = document.createElement('i');
  icon.className = 'fa-solid fa-download';
  icon.style.fontSize = '18px';
  banner.appendChild(icon);

  const text = document.createElement('span');
  text.style.flex = '1';
  text.textContent = 'ثبت أكريلي على جهازك للوصول السريع';
  banner.appendChild(text);

  const installBtn = document.createElement('button');
  installBtn.id = 'pwa-install-btn';
  installBtn.textContent = 'تثبيت';
  installBtn.style.cssText = 'background:white;color:#1e7e34;border:none;padding:6px 12px;border-radius:8px;font-weight:700;cursor:pointer;font-family:Cairo,sans-serif;font-size:12px;';
  banner.appendChild(installBtn);

  const closeBtn = document.createElement('button');
  closeBtn.id = 'pwa-install-close';
  closeBtn.textContent = '×';
  closeBtn.style.cssText = 'background:none;border:none;color:white;cursor:pointer;padding:4px 8px;font-size:16px;';
  banner.appendChild(closeBtn);

  document.body.appendChild(banner);

  installBtn.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    try {
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') hideInstallBanner();
    } catch (e) {}
    deferredPrompt = null;
  });
  closeBtn.addEventListener('click', () => {
    hideInstallBanner();
    sessionStorage.setItem('pwa-install-dismissed', '1');
  });
}

function hideInstallBanner() {
  const b = document.getElementById('pwa-install-banner');
  if (b) b.remove();
}

function showUpdateBanner() {
  if (document.getElementById('pwa-update-banner')) return;

  const banner = document.createElement('div');
  banner.id = 'pwa-update-banner';
  banner.style.cssText = `
    position: fixed;
    top: 80px;
    left: 16px;
    right: 16px;
    background: var(--gold, #d4af37);
    color: #040d06;
    padding: 12px 16px;
    border-radius: 12px;
    box-shadow: 0 6px 20px rgba(0,0,0,0.3);
    z-index: 10000;
    display: flex;
    align-items: center;
    gap: 10px;
    font-family: 'Cairo', sans-serif;
    font-size: 13px;
  `;

  // XSS-safe: DOM API
  const icon = document.createElement('i');
  icon.className = 'fa-solid fa-arrows-rotate';
  banner.appendChild(icon);

  const text = document.createElement('span');
  text.style.flex = '1';
  text.textContent = 'تحديث جديد متوفر';
  banner.appendChild(text);

  const updateBtn = document.createElement('button');
  updateBtn.id = 'pwa-update-btn';
  updateBtn.textContent = 'تحديث';
  updateBtn.style.cssText = 'background:#040d06;color:#d4af37;border:none;padding:6px 14px;border-radius:8px;font-weight:700;cursor:pointer;font-family:Cairo,sans-serif;';
  banner.appendChild(updateBtn);

  document.body.appendChild(banner);

  updateBtn.addEventListener('click', () => {
    navigator.serviceWorker.getRegistration().then(reg => {
      reg?.waiting?.postMessage({ type: 'SKIP_WAITING' });
    });
    location.reload();
  });
}

// Online/offline indicator
window.addEventListener('online', () => {
  console.log('[PWA] Online');
  const offline = document.getElementById('pwa-offline-banner');
  if (offline) offline.remove();
});
window.addEventListener('offline', () => {
  if (document.getElementById('pwa-offline-banner')) return;
  const banner = document.createElement('div');
  banner.id = 'pwa-offline-banner';
  banner.style.cssText = `
    position: fixed;
    top: 0; left: 0; right: 0;
    background: #ef4444;
    color: white;
    padding: 8px;
    text-align: center;
    z-index: 10001;
    font-family: 'Cairo', sans-serif;
    font-size: 12px;
    font-weight: 600;
  `;
  // XSS-safe
  const icon = document.createElement('i');
  icon.className = 'fa-solid fa-wifi';
  banner.appendChild(icon);
  banner.appendChild(document.createTextNode(' '));
  banner.appendChild(document.createTextNode('أنت غير متصل بالإنترنت'));
  document.body.appendChild(banner);
});
