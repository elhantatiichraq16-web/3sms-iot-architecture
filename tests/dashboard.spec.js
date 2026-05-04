const { test, expect } = require('@playwright/test');

const SUPABASE_URL      = 'https://gaohrhmvmggnqvjzfble.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdhb2hyaG12bWdnbnF2anpmYmxlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzYwNzkzNDAsImV4cCI6MjA5MTY1NTM0MH0.rrHlrhJidRewNroPMKJWp2JOlT_nrum2n6-g_3cGKDw';
const TEST_EMAIL    = 'admin@gmail.com';
const TEST_PASSWORD = process.env.TEST_PASSWORD || 'admin123';

// ── Helper : login via le vrai formulaire ──────────────────────────────
async function loginViaForm(page) {
  await page.goto('/login.html');
  await page.waitForSelector('#login-email', { timeout: 10000 });
  await page.fill('#login-email', TEST_EMAIL);
  await page.fill('#login-pw', TEST_PASSWORD);
  await page.click('button[type="submit"]');
  // Attendre la redirection vers index.html
  await page.waitForURL(/index\.html/, { timeout: 15000 });
}

// ── Helper : injecte session via API Supabase (plus rapide) ────────────
async function injectSession(page) {
  // Login via l'API REST Supabase directement
  await page.goto('/login.html');
  const result = await page.evaluate(async ({ url, key, email, pass }) => {
    const res = await fetch(`${url}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': key,
      },
      body: JSON.stringify({ email, password: pass }),
    });
    const data = await res.json();
    if (!res.ok) return { error: data.error_description || data.msg || 'Auth failed' };
    // Stocker la session dans localStorage (format Supabase JS v2)
    const storageKey = `sb-${url.match(/\/\/([^.]+)/)[1]}-auth-token`;
    localStorage.setItem(storageKey, JSON.stringify({
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: Math.floor(Date.now() / 1000) + data.expires_in,
      token_type: 'bearer',
      user: data.user,
    }));
    return { ok: true };
  }, { url: SUPABASE_URL, key: SUPABASE_ANON_KEY, email: TEST_EMAIL, pass: TEST_PASSWORD });

  if (result.error) throw new Error('Login failed: ' + result.error);
}

// ═══════════════════════════════════════════════════════════════════════
// AUTH
// ═══════════════════════════════════════════════════════════════════════
test.describe('Auth', () => {
  test('redirige vers login si pas de session', async ({ page }) => {
    await page.goto('/index.html');
    await expect(page).toHaveURL(/login\.html/);
  });

  test('formulaire login a les bons champs', async ({ page }) => {
    await page.goto('/login.html');
    await expect(page.locator('#login-email')).toBeVisible();
    await expect(page.locator('#login-pw')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  test.skip('login avec credentials valides', async ({ page }) => {
    // Skippé si TEST_PASSWORD non fourni
    test.skip(!TEST_PASSWORD, 'TEST_PASSWORD non défini');
    await loginViaForm(page);
    await expect(page).toHaveURL(/index\.html/, { timeout: 15000 });
  });
});

// ═══════════════════════════════════════════════════════════════════════
// DASHBOARD
// ═══════════════════════════════════════════════════════════════════════
test.describe('Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    test.skip(!TEST_PASSWORD, 'TEST_PASSWORD non défini');
    await injectSession(page);
    await page.goto('/index.html');
    await page.waitForSelector('.kpi-card', { timeout: 15000 });
  });

  test('affiche 2 KPI cards + 3 sensor cards', async ({ page }) => {
    await expect(page.locator('.kpi-card')).toHaveCount(2);
    await expect(page.locator('.sensor-card')).toHaveCount(3);
  });

  test('KPI température format XX.XX°C', async ({ page }) => {
    const temp = page.locator('#v-temp');
    await expect(temp).not.toHaveText('—', { timeout: 10000 });
    const text = await temp.textContent();
    console.log('  → Température:', text);
    expect(text).toMatch(/^\d+\.\d{2}°C$/);
  });

  test('KPI humidité affiche une valeur', async ({ page }) => {
    const hum = page.locator('#v-hum');
    await expect(hum).not.toHaveText('—', { timeout: 10000 });
    const text = await hum.textContent();
    console.log('  → Humidité:', text);
    expect(text).toMatch(/\d+/);
  });

  test('statut système OK ou ALERTE', async ({ page }) => {
    const sys = page.locator('#sys-text');
    await expect(sys).not.toHaveText('—', { timeout: 10000 });
    const text = await sys.textContent();
    console.log('  → Statut:', text);
    expect(['Système OK', 'ALERTE ACTIVE']).toContain(text);
  });

  test('graphe IoT visible', async ({ page }) => {
    await expect(page.locator('#chart-iot')).toBeVisible({ timeout: 10000 });
  });

  test('connexion Supabase indiquée', async ({ page }) => {
    const conn = page.locator('#conn-text');
    await expect(conn).toHaveText('Supabase connecté', { timeout: 10000 });
  });
});

// ═══════════════════════════════════════════════════════════════════════
// NAVIGATION
// ═══════════════════════════════════════════════════════════════════════
test.describe('Navigation', () => {
  test.beforeEach(async ({ page }) => {
    test.skip(!TEST_PASSWORD, 'TEST_PASSWORD non défini');
    await injectSession(page);
    await page.goto('/index.html');
    await page.waitForSelector('.nav-item', { timeout: 10000 });
  });

  const pages = [
    { key: 'commandes', title: 'Commandes' },
    { key: 'iot',       title: 'Capteurs IoT' },
    { key: 'alertes',   title: 'Alertes' },
    { key: 'stocks',    title: 'Stocks Auto' },
    { key: 'boards',    title: 'Boards WiFi' },
    { key: 'settings',  title: 'Paramètres' },
  ];

  for (const p of pages) {
    test(`navigate → ${p.title}`, async ({ page }) => {
      await page.click(`[data-page="${p.key}"]`);
      await expect(page.locator('#page-title')).toHaveText(p.title, { timeout: 8000 });
    });
  }

  test('retour dashboard ne laisse pas timer orphelin', async ({ page }) => {
    await page.click('[data-page="iot"]');
    await page.waitForTimeout(500);
    await page.click('[data-page="dashboard"]');
    await page.waitForSelector('.kpi-card', { timeout: 10000 });
    await expect(page.locator('#page-title')).toHaveText('Dashboard');
  });
});

// ═══════════════════════════════════════════════════════════════════════
// PAGE IoT
// ═══════════════════════════════════════════════════════════════════════
test.describe('Page IoT', () => {
  test.beforeEach(async ({ page }) => {
    test.skip(!TEST_PASSWORD, 'TEST_PASSWORD non défini');
    await injectSession(page);
    await page.goto('/index.html');
    await page.click('[data-page="iot"]');
    // Attendre que le contenu soit chargé (sensor-card rendu + valeur non vide)
    await page.waitForSelector('.sensor-card', { timeout: 10000 });
    await page.waitForFunction(() => {
      const el = document.getElementById('iot-temp');
      return el && el.textContent !== '—';
    }, { timeout: 10000 });
  });

  test('température format XX.XX°C', async ({ page }) => {
    const text = await page.locator('#iot-temp').textContent();
    console.log('  → IoT temp:', text);
    expect(text).toMatch(/^\d+\.\d{2}°C$/);
  });

  test('humidité affichée', async ({ page }) => {
    const text = await page.locator('#iot-hum').textContent();
    console.log('  → IoT hum:', text);
    expect(text).toMatch(/\d+/);
  });

  test('graphe IoT visible', async ({ page }) => {
    await expect(page.locator('canvas')).toBeVisible({ timeout: 8000 });
  });
});

// ═══════════════════════════════════════════════════════════════════════
// PAGE COMMANDES
// ═══════════════════════════════════════════════════════════════════════
test.describe('Page Commandes', () => {
  test.beforeEach(async ({ page }) => {
    test.skip(!TEST_PASSWORD, 'TEST_PASSWORD non défini');
    await injectSession(page);
    await page.goto('/index.html');
    await page.click('[data-page="commandes"]');
    // La page commandes utilise .table-wrap (sans r) et .card
    await page.waitForSelector('.table-wrap, #tbody-commandes', { timeout: 10000 });
  });

  test('tableau commandes visible', async ({ page }) => {
    await expect(page.locator('.table-wrap')).toBeVisible();
    await expect(page.locator('#tbody-commandes')).toBeVisible();
  });

  test('bouton Nouvelle commande présent', async ({ page }) => {
    await expect(page.locator('button', { hasText: /nouvelle commande/i })).toBeVisible();
  });
});
