// firebase-init.js - ملف التهيئة الموحّد
// يُستورد في كل الصفحات بدل تكرار config

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-storage.js";
import { initializeAppCheck, ReCaptchaV3Provider } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app-check.js";

const firebaseConfig = {
  apiKey: "AIzaSyDXp0NC0dV0QHFzWwovlEczI44wlJUEdSw",
  authDomain: "ekrilidz-af404.firebaseapp.com",
  projectId: "ekrilidz-af404",
  storageBucket: "ekrilidz-af404.firebasestorage.app",
  messagingSenderId: "945902801388",
  appId: "1:945902801388:web:5a79223f369ee0544df0c9"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

// ── App Check (حماية من bots) ──
// فعّل reCAPTCHA v3 في Firebase Console → App Check
// وسجّل المفتاح هنا
let appCheck = null;
try {
  appCheck = initializeAppCheck(app, {
    provider: new ReCaptchaV3Provider('YOUR_RECAPTCHA_SITE_KEY_HERE'),
    isTokenAutoRefreshEnabled: true
  });
} catch (e) {
  console.warn('App Check failed to initialize:', e);
}

// ── Helper: حارس المسارات (Auth guard) ──
function requireAuth(redirectTo = 'login.html') {
  return new Promise((resolve) => {
    onAuthStateChanged(auth, (user) => {
      if (!user) {
        window.location.href = redirectTo;
        return;
      }
      resolve(user);
    });
  });
}

// ── Helper: تسجيل الخروج الموحّد ──
async function logout(redirectTo = 'index.html') {
  try { await signOut(auth); } catch (e) {}
  localStorage.clear();
  window.location.href = redirectTo;
}

export { app, auth, db, storage, appCheck, requireAuth, logout };
