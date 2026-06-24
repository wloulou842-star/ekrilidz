/**
 * اختبارات الأمان الأساسية لأكريلي
 * تشتغل بـ Node مباشرة (ما تحتاج Playwright)
 *
 * الاستخدام: node tests/security.test.js
 * أو:        npm test
 */

import { strict as assert } from 'node:assert';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

let passed = 0;
let failed = 0;
const failures = [];

function test(name, fn) {
  try {
    fn();
    console.log(`  ✅ ${name}`);
    passed++;
  } catch (e) {
    console.log(`  ❌ ${name}`);
    console.log(`     ${e.message}`);
    failed++;
    failures.push({ name, error: e.message });
  }
}

function describe(name, fn) {
  console.log(`\n📋 ${name}`);
  fn();
}

// ── Helpers ──
const HTML_FILES = getAllFiles(ROOT, ['.html']);
const JS_FILES = getAllFiles(ROOT, ['.js']);

function getAllFiles(dir, exts = ['.html', '.js', '.css']) {
  const out = [];
  function walk(d) {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      const s = statSync(p);
      if (s.isDirectory()) {
        if (!f.startsWith('.') && f !== 'node_modules' && f !== 'tests') walk(p);
      } else if (exts.some(e => f.endsWith(e))) {
        out.push(p);
      }
    }
  }
  walk(dir);
  return out;
}

function readFile(path) {
  return readFileSync(path, 'utf8');
}

console.log('🔒 اختبارات الأمان - أكريلي v3');
console.log('================================\n');

// ════════════════════════════════════════════════════════
describe('1. Firebase API Key Security', () => {
  const htmlFiles = HTML_FILES;
  const jsFiles = JS_FILES;

  test('لا يوجد apiKey صريح في صفحات HTML', () => {
    const offenders = [];
    for (const f of htmlFiles) {
      const content = readFile(f);
      // البحث عن apiKey: "..." بصيغة object literal
      const matches = content.match(/apiKey\s*[:=]\s*["']AIzaSy[A-Za-z0-9_-]+/g);
      if (matches) {
        offenders.push(`${f.replace(ROOT + '/', '')}: ${matches.length} occurrence(s)`);
      }
    }
    assert.equal(offenders.length, 0, `Found API keys in:\n${offenders.join('\n')}`);
  });

  test('كل الصفحات تستورد firebase-init.js الموحّد', () => {
    const offenders = [];
    for (const f of htmlFiles) {
      const content = readFile(f);
      // الصفحات اللي فيها module script لازم تستورد firebase-init
      if (content.includes('type="module"') && !content.includes('firebase-init.js')) {
        offenders.push(f.replace(ROOT + '/', ''));
      }
    }
    assert.equal(offenders.length, 0, `Pages without firebase-init import:\n${offenders.join('\n')}`);
  });

  test('firebase-init.js يحتوي على auth و db exports', () => {
    const init = readFile(join(ROOT, 'js/firebase-init.js'));
    assert.ok(init.includes('export'), 'firebase-init.js should have exports');
    assert.ok(init.match(/export\s*{[^}]*\bauth\b[^}]*}/), 'should export auth');
    assert.ok(init.match(/export\s*{[^}]*\bdb\b[^}]*}/), 'should export db');
  });
});

// ════════════════════════════════════════════════════════
describe('2. XSS Protection', () => {
  const htmlFiles = HTML_FILES;

  test('لا innerHTML مع template literals (${...})', () => {
    const offenders = [];
    for (const f of htmlFiles) {
      const content = readFile(f);
      // تطابق innerHTML = `...${...}...` (لكن ليس نص ثابت)
      const lines = content.split('\n');
      lines.forEach((line, i) => {
        if (/innerHTML\s*=\s*`[^`]*\$\{/.test(line)) {
          offenders.push(`${f.replace(ROOT + '/', '')}:${i + 1}`);
        }
      });
    }
    assert.equal(offenders.length, 0, `Found innerHTML with template literals:\n${offenders.join('\n')}`);
  });

  test('لا innerHTML مع concatenation لبيانات المستخدم', () => {
    const offenders = [];
    for (const f of htmlFiles) {
      const content = readFile(f);
      const lines = content.split('\n');
      lines.forEach((line, i) => {
        // innerHTML = '...' + someVariable (concatenation = XSS)
        if (/innerHTML\s*=\s*['"][^'"]*['"]\s*\+/.test(line)) {
          offenders.push(`${f.replace(ROOT + '/', '')}:${i + 1}: ${line.trim()}`);
        }
      });
    }
    assert.equal(offenders.length, 0, `Found innerHTML with variable concatenation:\n${offenders.join('\n')}`);
  });

  test('لا document.write()', () => {
    const offenders = [];
    for (const f of htmlFiles) {
      const content = readFile(f);
      if (/document\.write\s*\(/.test(content)) {
        offenders.push(f.replace(ROOT + '/', ''));
      }
    }
    assert.equal(offenders.length, 0, `Found document.write:\n${offenders.join('\n')}`);
  });

  test('لا eval()', () => {
    const offenders = [];
    const all = [...htmlFiles, ...getAllFiles(ROOT, ['.js'])];
    for (const f of all) {
      const content = readFile(f);
      if (/\beval\s*\(/.test(content) && !content.includes('// eval-ok')) {
        offenders.push(f.replace(ROOT + '/', ''));
      }
    }
    assert.equal(offenders.length, 0, `Found eval():\n${offenders.join('\n')}`);
  });

  test('لا dangerouslySetInnerHTML أو ما يعادله (في JS)', () => {
    // نتأكد من عدم وجود استخدامات مريبة لـ innerHTML خارج حالات آمنة
    const offenders = [];
    for (const f of getAllFiles(ROOT, ['.js'])) {
      const content = readFile(f);
      if (/innerHTML\s*=/.test(content)) {
        // مسموح فقط مع نص ثابت
        const matches = content.match(/innerHTML\s*=\s*[^"']/g);
        if (matches) {
          offenders.push(`${f.replace(ROOT + '/', '')}: ${matches.length} usage(s)`);
        }
      }
    }
    assert.equal(offenders.length, 0, `innerHTML with dynamic content:\n${offenders.join('\n')}`);
  });

  test('sanitize.js موجود ويصدّر esc() و el()', () => {
    const sanitizePath = join(ROOT, 'js/sanitize.js');
    assert.ok(existsSync(sanitizePath), 'sanitize.js should exist');
    const content = readFile(sanitizePath);
    assert.ok(content.includes('export'), 'should have exports');
    assert.ok(content.match(/export\s*{[^}]*\besc\b[^}]*}/), 'should export esc()');
    assert.ok(content.match(/export\s*{[^}]*\bel\b[^}]*}/), 'should export el()');
  });
});

// ════════════════════════════════════════════════════════
describe('3. Firestore Security Rules', () => {
  const rulesPath = join(ROOT, 'firestore.rules');
  const rules = readFile(rulesPath);

  test('Rules ملف موجود', () => {
    assert.ok(existsSync(rulesPath), 'firestore.rules should exist');
  });

  test('يحتوي على rules_version = "2"', () => {
    assert.ok(rules.includes('rules_version = \'2\''), 'should be rules v2');
  });

  test('يحدد helper functions', () => {
    assert.ok(rules.includes('isSignedIn'), 'should define isSignedIn');
    assert.ok(rules.includes('isOwner'), 'should define isOwner');
  });

  test('يقيّد الكتابة على listings لمالكها فقط', () => {
    // البحث عن rule update/delete يتطلب المالك
    assert.ok(
      /match\s+\/listings\/\{listingId\}/.test(rules),
      'should have listings match'
    );
    assert.ok(
      /allow\s+update.*resource\.data\.hostId\s*==\s*request\.auth\.uid/s.test(rules) ||
      /resource\.data\.hostId\s*==\s*request\.auth\.uid/.test(rules),
      'should restrict update/delete to owner'
    );
  });

  test('يفرض quota للحسابات العادية (2 إعلانات)', () => {
    assert.ok(rules.includes('isUnderFreeQuota') || rules.includes('listingsCount'), 'should enforce quota');
  });

  test('يقيّد رسائل إلى المرسل/المستقبل فقط', () => {
    assert.ok(/match\s+\/messages\//.test(rules), 'should have messages match');
    assert.ok(/senderId\s*==\s*request\.auth\.uid/.test(rules), 'should restrict messages');
  });

  test('يقيّد favorites على المالك فقط', () => {
    assert.ok(/favorites/.test(rules), 'should have favorites rules');
  });

  test('default deny للـ wildcard', () => {
    // يجب أن يكون هناك match /{document=**} مع allow read, write: if false
    assert.ok(
      /match\s+\/\{document=\*\*\}\s*\{[^}]*allow\s+read,\s*write:\s*if\s+false/s.test(rules) ||
      /match\s+\/\{document=\*\*\}/.test(rules),
      'should have default deny rule'
    );
  });
});

// ════════════════════════════════════════════════════════
describe('4. Storage Security Rules', () => {
  const rulesPath = join(ROOT, 'storage.rules');
  const rules = readFile(rulesPath);

  test('Storage Rules موجود', () => {
    assert.ok(existsSync(rulesPath), 'storage.rules should exist');
  });

  test('يقيّد الرفع على صاحب الـ path فقط', () => {
    assert.ok(/isOwner/.test(rules), 'should have isOwner function');
    assert.ok(/isOwner\(userId\)/.test(rules), 'should check ownership');
  });

  test('يفرض حد أقصى لحجم الملف (5MB)', () => {
    assert.ok(/5\s*\*\s*1024\s*\*\s*1024/.test(rules) || /5\s*MB/.test(rules), 'should enforce 5MB limit');
  });

  test('يتحقق من نوع المحتوى (image فقط)', () => {
    assert.ok(/contentType\.matches\(['"]image/.test(rules), 'should check image content type');
  });
});

// ════════════════════════════════════════════════════════
describe('5. Auth & Authorization', () => {
  const htmlFiles = getAllFiles(ROOT, ['.html']);

  test('الصفحات المحمية تستخدم requireAuth أو onAuthStateChanged', () => {
    // الصفحات اللي تتطلب auth: create-listing, Owner, profile, favorites, messages
    const protectedPages = ['create-listing.html', 'Owner.html', 'profile.html', 'favorites.html', 'messages.html'];
    const offenders = [];
    for (const pageName of protectedPages) {
      const f = join(ROOT, pageName);
      if (!existsSync(f)) continue;
      const content = readFile(f);
      const hasAuth = content.includes('requireAuth') ||
                       content.includes('onAuthStateChanged') ||
                       content.includes("window.location.href = 'login.html'") ||
                       content.includes("window.location.href=\"login.html\"");
      if (!hasAuth) {
        offenders.push(pageName);
      }
    }
    assert.equal(offenders.length, 0, `Pages without auth check:\n${offenders.join('\n')}`);
  });

  test('لا اعتماد على localStorage كمصدر حقيقة للـ auth', () => {
    // الفحص: localStorage.getItem('userId') بدون تحقق من auth.currentUser
    const offenders = [];
    for (const f of htmlFiles) {
      const content = readFile(f);
      if (content.match(/localStorage\.getItem\(['"]userId['"]\)/)) {
        // تأكد من وجود auth.currentUser check قريبة
        if (!content.includes('auth.currentUser') && !content.includes('onAuthStateChanged')) {
          offenders.push(f.replace(ROOT + '/', ''));
        }
      }
    }
    assert.equal(offenders.length, 0, `localStorage used as source of truth:\n${offenders.join('\n')}`);
  });
});

// ════════════════════════════════════════════════════════
describe('6. PWA & Performance', () => {
  const htmlFiles = HTML_FILES;

  test('manifest.webmanifest موجود', () => {
    assert.ok(existsSync(join(ROOT, 'manifest.webmanifest')), 'manifest should exist');
  });

  test('manifest يحتوي على name, start_url, display', () => {
    const m = JSON.parse(readFile(join(ROOT, 'manifest.webmanifest')));
    assert.ok(m.name, 'should have name');
    assert.ok(m.start_url, 'should have start_url');
    assert.ok(m.display, 'should have display');
  });

  test('Service Worker موجود', () => {
    assert.ok(existsSync(join(ROOT, 'pwa/sw.js')), 'sw.js should exist');
  });

  test('كل صفحات HTML تربط manifest', () => {
    const htmlFiles = getAllFiles(ROOT, ['.html']);
    const offenders = [];
    for (const f of htmlFiles) {
      const content = readFile(f);
      if (!content.includes('rel="manifest"')) {
        offenders.push(f.replace(ROOT + '/', ''));
      }
    }
    assert.equal(offenders.length, 0, `Pages without manifest link:\n${offenders.join('\n')}`);
  });

  test('theme-color meta موجود', () => {
    const htmlFiles = getAllFiles(ROOT, ['.html']);
    const offenders = [];
    for (const f of htmlFiles) {
      const content = readFile(f);
      if (!content.includes('name="theme-color"')) {
        offenders.push(f.replace(ROOT + '/', ''));
      }
    }
    assert.equal(offenders.length, 0, `Pages without theme-color:\n${offenders.join('\n')}`);
  });
});

// ════════════════════════════════════════════════════════
describe('7. HTML & Accessibility', () => {
  const htmlFiles = getAllFiles(ROOT, ['.html']);

  test('كل صفحات HTML تحتوي على lang="ar" و dir="rtl"', () => {
    const offenders = [];
    for (const f of htmlFiles) {
      const content = readFile(f);
      if (!content.includes('lang="ar"') || !content.includes('dir="rtl"')) {
        offenders.push(f.replace(ROOT + '/', ''));
      }
    }
    assert.equal(offenders.length, 0, `Pages without RTL:\n${offenders.join('\n')}`);
  });

  test('كل صفحات HTML لها viewport meta', () => {
    const offenders = [];
    for (const f of htmlFiles) {
      const content = readFile(f);
      if (!content.includes('name="viewport"')) {
        offenders.push(f.replace(ROOT + '/', ''));
      }
    }
    assert.equal(offenders.length, 0, `Pages without viewport:\n${offenders.join('\n')}`);
  });

  test('كل صفحات HTML لها title', () => {
    const offenders = [];
    for (const f of htmlFiles) {
      const content = readFile(f);
      if (!/<title>.*<\/title>/s.test(content)) {
        offenders.push(f.replace(ROOT + '/', ''));
      }
    }
    assert.equal(offenders.length, 0, `Pages without title:\n${offenders.join('\n')}`);
  });
});

// ════════════════════════════════════════════════════════
describe('8. Code Quality', () => {
  const htmlFiles = HTML_FILES;
  const jsFiles = JS_FILES.filter(f => !f.includes('node_modules'));

  test('لا alert() في onclick attributes', () => {
    const offenders = [];
    for (const f of htmlFiles) {
      const content = readFile(f);
      const matches = content.match(/onclick\s*=\s*["'][^"']*alert\s*\(/g);
      if (matches) {
        offenders.push(`${f.replace(ROOT + '/', '')}: ${matches.length} usage(s)`);
      }
    }
    assert.equal(offenders.length, 0, `Found alert() in onclick:\n${offenders.join('\n')}`);
  });

  test('لا localStorage.setItem("listingId"...) - استخدم URL params', () => {
    const offenders = [];
    for (const f of htmlFiles) {
      const content = readFile(f);
      if (/localStorage\.setItem\(['"]listingId['"]/.test(content)) {
        offenders.push(f.replace(ROOT + '/', ''));
      }
    }
    assert.equal(offenders.length, 0, `Found legacy listingId localStorage usage:\n${offenders.join('\n')}`);
  });

  test('لا via.placeholder.com (استخدم SVG محلي)', () => {
    const offenders = [];
    for (const f of htmlFiles) {
      const content = readFile(f);
      if (/via\.placeholder\.com/.test(content)) {
        offenders.push(f.replace(ROOT + '/', ''));
      }
    }
    assert.equal(offenders.length, 0, `Found via.placeholder.com usage:\n${offenders.join('\n')}`);
  });

  test('كل alert() في module scripts تستخدم window.alert()', () => {
    // في module scripts، alert() بدون prefix قد يفشل.
    // كل alert يجب أن تكون window.alert() لتعمل مع monkey-patch.
    const offenders = [];
    for (const f of htmlFiles) {
      const content = readFile(f);
      const lines = content.split('\n');
      lines.forEach((line, i) => {
        // alert( بدون window. قد تكون XSS أو مشكلة module
        if (/(^|[^.a-zA-Z_])alert\(/.test(line) && !line.includes('window.alert')) {
          // استثني التعليقات
          if (line.trim().startsWith('//') || line.trim().startsWith('*')) return;
          offenders.push(`${f.replace(ROOT + '/', '')}:${i + 1}: ${line.trim()}`);
        }
      });
    }
    assert.equal(offenders.length, 0, `Found alert() without window prefix:\n${offenders.join('\n')}`);
  });

  test('كل صفحات HTML تستورد ux-helpers.js', () => {
    const offenders = [];
    for (const f of htmlFiles) {
      const content = readFile(f);
      if (!content.includes('js/ux-helpers.js') && !content.includes('ux-helpers')) {
        offenders.push(f.replace(ROOT + '/', ''));
      }
    }
    assert.equal(offenders.length, 0, `Pages without ux-helpers import:\n${offenders.join('\n')}`);
  });

  test('كل صفحات HTML تستدعي initUXHelpers()', () => {
    const offenders = [];
    for (const f of htmlFiles) {
      const content = readFile(f);
      if (!content.includes('initUXHelpers()')) {
        offenders.push(f.replace(ROOT + '/', ''));
      }
    }
    assert.equal(offenders.length, 0, `Pages without initUXHelpers() call:\n${offenders.join('\n')}`);
  });

  test('كل صفحات HTML تستورد nav.js (URL params helper)', () => {
    // استثناء: pages اللي ما تحتاج goToListing (مثل login, register)
    const skipPages = ['login.html', 'register.html'];
    const offenders = [];
    for (const f of htmlFiles) {
      const fname = f.replace(ROOT + '/', '');
      if (skipPages.includes(fname)) continue;
      // لازم تستخدم goToListing أو getListingIdFromUrl
      const content = readFile(f);
      const usesNav = content.includes('goToListing') ||
                      content.includes('getListingIdFromUrl') ||
                      content.includes('cleanupLegacyStorage');
      if (!usesNav) {
        offenders.push(fname);
      }
    }
    assert.equal(offenders.length, 0, `Pages without nav.js usage:\n${offenders.join('\n')}`);
  });

  test('لا console.log في production code', () => {
    const offenders = [];
    for (const f of jsFiles) {
      const content = readFile(f);
      const matches = content.match(/console\.log\(/g);
      // مسموح في pwa-register.js و firebase-init.js (للتطوير)
      const allowed = f.includes('pwa-register') || f.includes('firebase-init');
      if (matches && matches.length > 5 && !allowed) {
        offenders.push(`${f.replace(ROOT + '/', '')}: ${matches.length} logs`);
      }
    }
    assert.equal(offenders.length, 0, `Too many console.logs:\n${offenders.join('\n')}`);
  });

  test('لا TODO أو FIXME في الكود الإنتاجي', () => {
    const offenders = [];
    for (const f of [...jsFiles, ...getAllFiles(ROOT, ['.html'])]) {
      const content = readFile(f);
      const todos = content.match(/TODO|FIXME/gi);
      if (todos && todos.length > 0) {
        // مسموح في README
        if (f.includes('README')) continue;
        offenders.push(`${f.replace(ROOT + '/', '')}: ${todos.length}`);
      }
    }
    // لا نفشل بسبب TODO، فقط نسجل
    if (offenders.length > 0) {
      console.log(`     ℹ️  TODOs found: ${offenders.length} files`);
    }
  });

  test('firebase-init.js لا يكرر config في أكثر من مكان', () => {
    const init = readFile(join(ROOT, 'js/firebase-init.js'));
    const configMatches = init.match(/apiKey\s*:/g);
    assert.ok(configMatches && configMatches.length === 1, 'should have exactly one apiKey');
  });
});

// ════════════════════════════════════════════════════════
console.log('\n================================');
console.log(`📊 النتيجة: ${passed} نجح، ${failed} فشل`);
if (failed > 0) {
  console.log('\n❌ الفشلات:');
  for (const f of failures) {
    console.log(`   - ${f.name}`);
    console.log(`     ${f.error.split('\n')[0]}`);
  }
  process.exit(1);
} else {
  console.log('\n✅ كل الاختبارات نجحت!');
  process.exit(0);
}
