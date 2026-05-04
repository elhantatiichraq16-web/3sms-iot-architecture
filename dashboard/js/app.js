// ── Config & Supabase ────────────────────────────────────────────────
const SUPABASE_URL      = 'https://gaohrhmvmggnqvjzfble.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdhb2hyaG12bWdnbnF2anpmYmxlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzYwNzkzNDAsImV4cCI6MjA5MTY1NTM0MH0.rrHlrhJidRewNroPMKJWp2JOlT_nrum2n6-g_3cGKDw';

const { createClient } = supabase;
const db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ── State ────────────────────────────────────────────────────────────
let iotChart      = null;
let refreshTimer  = null;
let currentPage   = 'dashboard';
let realtimeSub   = null;

// ── Helpers ──────────────────────────────────────────────────────────
const $ = id => document.getElementById(id);

function setContent(html) { $('app-content').innerHTML = html; }

function fmt(d) { return new Date(d).toLocaleString('fr-FR', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' }); }

function isIoTNormal(temp, hum) {
  return temp >= 15 && temp <= 25 && hum >= 30 && hum <= 60;
}

function updateSysStatus(temp, hum) {
  const ok = isIoTNormal(temp, hum);
  $('sys-dot').className    = ok ? 'sys-dot' : 'sys-dot alert';
  $('sys-text').textContent = ok ? 'Système OK' : 'ALERTE ACTIVE';
}

function updateIotChart(list) {
  if (!$('chart-iot') || !list.length) return;
  const labels  = list.map((_, i) => 'T-' + (list.length - 1 - i));
  const tempData = list.map(m => m.temperature);
  const humData  = list.map(m => m.humidite);
  if (iotChart) {
    iotChart.data.labels = labels;
    iotChart.data.datasets[0].data = tempData;
    iotChart.data.datasets[1].data = humData;
    iotChart.update();
    return;
  }
  iotChart = new Chart($('chart-iot').getContext('2d'), {
    type: 'line',
    data: { labels, datasets: [
      { label: 'Température (°C)', data: tempData, borderColor: '#ef4444', backgroundColor: 'rgba(239,68,68,.08)', tension: .4, fill: true, pointRadius: 3 },
      { label: 'Humidité (%)',     data: humData,  borderColor: '#3b82f6', backgroundColor: 'rgba(59,130,246,.08)', tension: .4, fill: true, pointRadius: 3 },
    ]},
    options: { responsive: true, plugins: { legend: { labels: { font: { size: 12 } } } }, scales: { x: { ticks: { font: { size: 11 } } }, y: { ticks: { font: { size: 11 } } } } }
  });
}

function statusBadge(statut) {
  const map = { en_attente:'pending', validee:'info', livree:'delivered', annulee:'cancelled' };
  const lbl = { en_attente:'En attente', validee:'Validée', livree:'Livrée', annulee:'Annulée' };
  return `<span class="badge badge-${map[statut]||'pending'}">${lbl[statut]||statut}</span>`;
}

// Clock
setInterval(() => { $('topbar-time').textContent = new Date().toLocaleTimeString('fr-FR'); }, 1000);
$('topbar-time').textContent = new Date().toLocaleTimeString('fr-FR');

// ── Auth ─────────────────────────────────────────────────────────────
async function initAuth() {
  const { data } = await db.auth.getSession();
  if (!data.session) { window.location.replace('login.html'); return; }
  const email = data.session.user.email;
  if ($('user-email')) $('user-email').textContent = email;
}

async function doLogout() {
  await db.auth.signOut();
  window.location.replace('login.html');
}

// ── Connection test ──────────────────────────────────────────────────
async function testConnection() {
  try {
    const { error } = await db.from('stocks').select('id').limit(1);
    if (error) throw error;
    $('conn-dot').className = 'conn-dot ok';
    $('conn-text').textContent = 'Supabase connecté';
  } catch {
    $('conn-dot').className = 'conn-dot err';
    $('conn-text').textContent = 'Hors ligne';
  }
}

// ── Badges nav ───────────────────────────────────────────────────────
async function refreshNavBadges() {
  const [{ data: a }, { data: c }, { data: s }] = await Promise.all([
    db.from('alertes').select('id').eq('traitee', false),
    db.from('commandes').select('id').eq('statut', 'en_attente'),
    db.from('stocks').select('id').in('statut', ['ALERTE', 'CRITIQUE']),
  ]);
  const ba = $('badge-alertes'), bc = $('badge-commandes'), bs = $('badge-stocks');
  if (a?.length) { ba.textContent = a.length; ba.style.display = ''; } else ba.style.display = 'none';
  if (c?.length) { bc.textContent = c.length; bc.style.display = ''; } else bc.style.display = 'none';
  if (s?.length) { bs.textContent = s.length; bs.style.display = ''; } else bs.style.display = 'none';
}

// ── Router ───────────────────────────────────────────────────────────
const PAGE_TITLES = { dashboard:'Dashboard', commandes:'Commandes', iot:'Capteurs IoT', alertes:'Alertes', stocks:'Stocks Auto', boards:'Boards WiFi', settings:'Paramètres' };

function navigate(page) {
  if (!PAGE_TITLES[page]) page = 'dashboard';
  currentPage = page;

  document.querySelectorAll('.nav-item').forEach(n => n.classList.toggle('active', n.dataset.page === page));
  $('page-title').textContent = PAGE_TITLES[page];

  if (refreshTimer) { clearInterval(refreshTimer); refreshTimer = null; }
  if (iotChart)     { iotChart.destroy(); iotChart = null; }
  if (realtimeSub)  { db.removeChannel(realtimeSub); realtimeSub = null; }

  const renderers = { dashboard: renderDashboard, commandes: renderCommandes, iot: renderIoT, alertes: renderAlertes, stocks: renderStocks, boards: renderBoards, settings: renderSettings };
  renderers[page]?.();
}

document.querySelectorAll('.nav-item').forEach(n => n.addEventListener('click', () => navigate(n.dataset.page)));
window.addEventListener('hashchange', () => navigate(location.hash.slice(1)));

// ── MODAL ────────────────────────────────────────────────────────────
function openModal(title, bodyHTML, footerHTML) {
  $('modal-title').textContent = title;
  $('modal-body').innerHTML    = bodyHTML;
  $('modal-footer').innerHTML  = footerHTML || '<button class="btn btn-ghost" onclick="closeModal()">Fermer</button>';
  $('modal-overlay').classList.add('open');
}
function closeModal() { $('modal-overlay').classList.remove('open'); }
$('modal-close').addEventListener('click', closeModal);
$('modal-overlay').addEventListener('click', e => { if (e.target === $('modal-overlay')) closeModal(); });

// ── PAGE: DASHBOARD ──────────────────────────────────────────────────
function sensorCard(Stock, board, sfx) {
  const accents = { A: '#ef4444', B: '#3b82f6', C: '#10b981' };
  const StockKey = Stock.slice(-1);
  const accent  = accents[StockKey] || '#6366f1';
  const bgLight = { A: 'rgba(239,68,68,.06)', B: 'rgba(59,130,246,.06)', C: 'rgba(16,185,129,.06)' };
  const bg = bgLight[StockKey] || 'transparent';
  return `
    <div class="sensor-card" style="border-left:4px solid ${accent}">
      <div class="sensor-card-header" style="background:${bg}">
        <div style="display:flex;align-items:center;gap:10px">
          <div style="width:36px;height:36px;border-radius:10px;background:${accent}22;display:flex;align-items:center;justify-content:center;font-size:1.1rem">📡</div>
          <div>
            <div class="sensor-Stock-label" style="color:${accent}">${Stock}</div>
            <div class="sensor-board-label">${board}</div>
          </div>
        </div>
        <span class="sensor-status-dot" id="sdot${sfx}"></span>
      </div>
      <div class="sensor-metrics">
        <div class="sensor-metric">
          <div class="sensor-metric-icon">🌡️</div>
          <div class="sensor-metric-value temp-color" id="v-temp${sfx}">—</div>
          <div class="sensor-metric-label">Température</div>
        </div>
        <div class="sensor-metric">
          <div class="sensor-metric-icon">💧</div>
          <div class="sensor-metric-value hum-color" id="v-hum${sfx}">—</div>
          <div class="sensor-metric-label">Humidité</div>
        </div>
        <div class="sensor-metric">
          <div class="sensor-metric-icon">🔵</div>
          <div class="sensor-metric-value pres-color" id="v-pres${sfx}">—</div>
          <div class="sensor-metric-label">Pression</div>
        </div>
      </div>
    </div>`;
}

async function renderDashboard() {
  setContent(`
    <div class="dash-kpi-row">
      <div class="kpi-card">
        <div class="kpi-icon" style="background:#fee2e2">⚠️</div>
        <div class="kpi-info"><div class="kpi-value" id="v-alerte">—</div><div class="kpi-label">Produits en alerte</div></div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon" style="background:#e0e7ff">🛒</div>
        <div class="kpi-info"><div class="kpi-value" id="v-cmd">—</div><div class="kpi-label">Commandes en attente</div></div>
      </div>
    </div>
    <div class="sensor-grid">
      ${sensorCard('stock 1', 'Board 1', '')}
      ${sensorCard('stock 2', 'Board 2', '-2')}
      ${sensorCard('stock 3', 'Board 3', '-3')}
    </div>
    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <h2>📦 Stocks Pièces Auto</h2>
          <button class="btn btn-sm btn-ghost" onclick="navigate('stocks')">Gérer →</button>
        </div>
        <div class="table-wrap">
          <table><thead><tr><th>Pièce</th><th>Qté</th><th>Seuil alerte</th><th>Statut</th></tr></thead>
          <tbody id="tbody-stock"></tbody></table>
        </div>
      </div>
      <div class="card">
        <div class="card-header">
          <h2>🌡️ IoT — Toutes Stocks (20 dernières)</h2>
          <button class="btn btn-sm btn-ghost" onclick="navigate('iot')">Détails →</button>
        </div>
        <canvas id="chart-iot"></canvas>
      </div>
    </div>
    <div class="grid-2 mt">
      <div class="card">
        <div class="card-header">
          <h2>🛒 Dernières commandes</h2>
          <button class="btn btn-sm btn-primary" onclick="openAddCommande()">+ Nouvelle</button>
        </div>
        <div class="table-wrap">
          <table><thead><tr><th>Produit</th><th>Qté</th><th>Fournisseur</th><th>Statut</th></tr></thead>
          <tbody id="tbody-dash-cmd"></tbody></table>
        </div>
        <div style="text-align:right;padding:8px 16px 4px">
          <button class="btn btn-sm btn-ghost" onclick="navigate('commandes')">Voir tout →</button>
        </div>
      </div>
      <div class="card">
        <div class="card-header">
          <h2>🚨 Alertes actives</h2>
          <button class="btn btn-sm btn-ghost" onclick="navigate('alertes')">Voir tout →</button>
        </div>
        <div id="dash-alertes"></div>
      </div>
    </div>`);

  await Promise.all([loadDashStock(), loadDashIoT(), loadDashAlertes(), loadDashCmdCount(), loadDashCommandes()]);
  if (currentPage !== 'dashboard') return;

  // Supabase Realtime — mise à jour immédiate à chaque nouvelle mesure IoT
  realtimeSub = db.channel('dashboard-iot')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'mesures_iot' }, payload => {
      if (currentPage !== 'dashboard') return;
      const m = payload.new;
      const bid = m.board_id;
      const sfx = bid === 2 ? '-2' : bid === 3 ? '-3' : '';
      if ($('v-temp' + sfx)) $('v-temp' + sfx).textContent = parseFloat(m.temperature).toFixed(2) + '°C';
      if ($('v-hum'  + sfx)) $('v-hum'  + sfx).textContent = parseFloat(m.humidite).toFixed(1) + '%';
      if ($('v-pres' + sfx)) $('v-pres' + sfx).textContent = m.pression ? parseFloat(m.pression).toFixed(0) + ' hPa' : '—';
      const dot = $('sdot' + sfx);
      if (dot) {
        const alert = m.alerte || !isIoTNormal(m.temperature, m.humidite);
        dot.className = 'sensor-status-dot' + (alert ? ' alert' : '');
      }
      if (sfx === '') updateSysStatus(m.temperature, m.humidite);
      loadDashIoT();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'alertes' }, () => {
      if (currentPage !== 'dashboard') return;
      loadDashAlertes();
      refreshNavBadges();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'stocks' }, () => {
      if (currentPage !== 'dashboard') return;
      loadDashStock();
      refreshNavBadges();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'commandes' }, () => {
      if (currentPage !== 'dashboard') return;
      loadDashCommandes();
      loadDashCmdCount();
      refreshNavBadges();
    })
    .subscribe();

  // Fallback polling toutes les 30s si Realtime indisponible
  refreshTimer = setInterval(() => Promise.all([loadDashStock(), loadDashIoT(), loadDashAlertes(), loadDashCmdCount(), loadDashCommandes()]), 30000);
}

async function loadDashStock() {
  const { data } = await db.from('stocks').select('*').order('nom_produit');
  if (!data) return;
  const alertes = data.filter(s => s.statut === 'ALERTE' || s.statut === 'CRITIQUE').length;
  $('v-alerte').textContent = alertes;
  $('tbody-stock').innerHTML = data.map(s => {
    const statutCls = s.statut === 'CRITIQUE' ? 'badge-critical' : s.statut === 'ALERTE' ? 'badge-warning' : 'badge-ok';
    return `<tr>
      <td><strong>${s.nom_produit}</strong></td>
      <td>${s.quantite_actuelle}</td>
      <td>${s.seuil_alerte}</td>
      <td><span class="badge ${statutCls}">${s.statut}</span></td>
    </tr>`;
  }).join('');
}

async function loadDashIoT() {
  const [{ data: m1 }, { data: m2 }, { data: m3 }, { data: all }] = await Promise.all([
    db.from('mesures_iot').select('temperature,humidite,pression,alerte,created_at').eq('board_id', 1).order('created_at', { ascending: false }).limit(1),
    db.from('mesures_iot').select('temperature,humidite,pression,alerte,created_at').eq('board_id', 2).order('created_at', { ascending: false }).limit(1),
    db.from('mesures_iot').select('temperature,humidite,pression,alerte,created_at').eq('board_id', 3).order('created_at', { ascending: false }).limit(1),
    db.from('mesures_iot').select('temperature,humidite,created_at').order('created_at', { ascending: false }).limit(20),
  ]);

  const setBoard = (sfx, m) => {
    if (!m?.[0]) return;
    const r = m[0];
    if ($('v-temp' + sfx)) $('v-temp' + sfx).textContent = parseFloat(r.temperature).toFixed(2) + '°C';
    if ($('v-hum'  + sfx)) $('v-hum'  + sfx).textContent = parseFloat(r.humidite).toFixed(1) + '%';
    if ($('v-pres' + sfx)) $('v-pres' + sfx).textContent = r.pression ? parseFloat(r.pression).toFixed(0) + ' hPa' : '—';
    const dot = $('sdot' + sfx);
    if (dot) {
      const alert = r.alerte || !isIoTNormal(r.temperature, r.humidite);
      dot.className = 'sensor-status-dot' + (alert ? ' alert' : '');
    }
  };
  setBoard('',   m1);
  setBoard('-2', m2);
  setBoard('-3', m3);

  if (m1?.[0]) updateSysStatus(m1[0].temperature, m1[0].humidite);

  const list = all ? [...all].reverse() : [];
  updateIotChart(list);
}

async function loadDashCmdCount() {
  const { data } = await db.from('commandes').select('id').eq('statut', 'en_attente');
  if ($('v-cmd')) $('v-cmd').textContent = data?.length ?? 0;
}

async function loadDashCommandes() {
  const { data } = await db.from('commandes')
    .select('*, stocks!stock_id(nom_produit)')
    .order('created_at', { ascending: false })
    .limit(5);
  const tbody = $('tbody-dash-cmd');
  if (!tbody) return;
  if (!data?.length) {
    tbody.innerHTML = '<tr><td colspan="4" class="no-data">Aucune commande</td></tr>';
    return;
  }
  tbody.innerHTML = data.map(c => `<tr>
    <td>${c.stocks?.nom_produit || '—'}</td>
    <td>${c.quantite}</td>
    <td>${c.fournisseur || '—'}</td>
    <td>${statusBadge(c.statut)}</td>
  </tr>`).join('');
}

async function loadDashAlertes() {
  const { data } = await db.from('alertes').select('*').eq('traitee', false).order('created_at', { ascending: false }).limit(5);
  const el = $('dash-alertes');
  if (!el) return;
  if (!data?.length) { el.innerHTML = '<p class="no-data">✅ Aucune alerte active</p>'; return; }
  const icons = { critical: '🚨', warning: '⚠️', info: 'ℹ️' };
  el.innerHTML = data.map(a => `
    <div class="alert-item alert-${a.niveau}">
      <span class="alert-icon">${icons[a.niveau] || '⚠️'}</span>
      <div><div class="alert-msg">${a.message}</div><div class="alert-time">${fmt(a.created_at)}</div></div>
    </div>`).join('');
}

// ── PAGE: PRODUITS ───────────────────────────────────────────────────
async function renderProduits() {
  setContent(`
    <div class="page-header">
      <h2>Gestion des produits</h2>
      <button class="btn btn-primary" onclick="openAddProduit()">+ Ajouter un produit</button>
    </div>
    <div class="card">
      <div class="table-wrap">
        <table>
          <thead><tr><th>Produit</th><th>Référence</th><th>Catégorie</th><th>Stock</th><th>Seuil</th><th>Ventes/j</th><th>Jours rest.</th><th>Statut</th><th>Actions</th></tr></thead>
          <tbody id="tbody-produits"><tr><td colspan="9" class="no-data">Chargement...</td></tr></tbody>
        </table>
      </div>
    </div>`);
  await loadProduits();
}

async function loadProduits() {
  const { data } = await db.from('produits').select('*').order('nom');
  const tbody = $('tbody-produits');
  if (!tbody) return;
  if (!data?.length) { tbody.innerHTML = '<tr><td colspan="9" class="no-data">Aucun produit</td></tr>'; return; }
  tbody.innerHTML = data.map(p => {
    const jours = p.ventes_jour > 0 ? Math.floor(p.stock / p.ventes_jour) + 'j' : '∞';
    return `<tr>
      <td><strong>${p.nom}</strong></td>
      <td>${p.reference || '—'}</td>
      <td>${p.categorie || '—'}</td>
      <td>${p.stock} ${p.unite || ''}</td>
      <td>${p.seuil}</td>
      <td>${p.ventes_jour}</td>
      <td>${jours}</td>
      <td>${stockBadge(p.stock, p.seuil)}</td>
      <td style="display:flex;gap:6px">
        <button class="btn-icon" onclick="openEditProduit('${p.id}')" title="Modifier">✏️</button>
        <button class="btn-icon" onclick="deleteProduit('${p.id}','${p.nom.replace(/'/g,"\\'")}') " title="Supprimer">🗑️</button>
      </td>
    </tr>`;
  }).join('');
}

function produitForm(p = {}) {
  return `
    <div class="form-row">
      <div class="form-group"><label>Nom *</label><input class="form-control" id="f-nom" value="${p.nom||''}" required></div>
      <div class="form-group"><label>Référence</label><input class="form-control" id="f-ref" value="${p.reference||''}"></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Catégorie</label><input class="form-control" id="f-cat" value="${p.categorie||''}"></div>
      <div class="form-group"><label>Unité</label><input class="form-control" id="f-unite" value="${p.unite||'unité'}"></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Stock actuel *</label><input class="form-control" id="f-stock" type="number" value="${p.stock??0}" required></div>
      <div class="form-group"><label>Seuil critique *</label><input class="form-control" id="f-seuil" type="number" value="${p.seuil??10}" required></div>
    </div>
    <div class="form-group"><label>Ventes / jour (moy.)</label><input class="form-control" id="f-ventes" type="number" step="0.1" value="${p.ventes_jour??0}"></div>`;
}

function openAddProduit() {
  openModal('Ajouter un produit', produitForm(), `
    <button class="btn btn-ghost" onclick="closeModal()">Annuler</button>
    <button class="btn btn-primary" onclick="saveProduit()">Enregistrer</button>`);
}

async function openEditProduit(id) {
  const { data } = await db.from('produits').select('*').eq('id', id).single();
  if (!data) return;
  openModal('Modifier le produit', produitForm(data), `
    <button class="btn btn-ghost" onclick="closeModal()">Annuler</button>
    <button class="btn btn-primary" onclick="saveProduit('${id}')">Enregistrer</button>`);
}

async function saveProduit(id) {
  const payload = {
    nom: $('f-nom').value.trim(),
    reference: $('f-ref').value.trim() || null,
    categorie: $('f-cat').value.trim() || null,
    unite: $('f-unite').value.trim() || 'unité',
    stock: parseInt($('f-stock').value),
    seuil: parseInt($('f-seuil').value),
    ventes_jour: parseFloat($('f-ventes').value) || 0,
    updated_at: new Date().toISOString(),
  };
  if (!payload.nom) return alert('Le nom est obligatoire.');
  if (id) {
    await db.from('produits').update(payload).eq('id', id);
  } else {
    await db.from('produits').insert(payload);
  }
  closeModal();
  await loadProduits();
  await refreshNavBadges();
}

async function deleteProduit(id, nom) {
  openModal('Confirmer la suppression',
    `<p>Supprimer le produit <strong>${nom}</strong> ? Cette action est irréversible.</p>`,
    `<button class="btn btn-ghost" onclick="closeModal()">Annuler</button>
     <button class="btn btn-danger" onclick="confirmDeleteProduit('${id}')">Supprimer</button>`);
}

async function confirmDeleteProduit(id) {
  await db.from('produits').delete().eq('id', id);
  closeModal();
  await loadProduits();
}

// ── PAGE: COMMANDES ──────────────────────────────────────────────────
async function renderCommandes() {
  setContent(`
    <div class="page-header">
      <h2>Historique des commandes</h2>
      <button class="btn btn-primary" onclick="openAddCommande()">+ Nouvelle commande</button>
    </div>
    <div class="card">
      <div class="table-wrap">
        <table>
          <thead><tr><th>Date commande</th><th>Produit</th><th>Quantité</th><th>Fournisseur</th><th>Réception prévue</th><th>Risque IA</th><th>Statut</th><th>Actions</th></tr></thead>
          <tbody id="tbody-commandes"><tr><td colspan="8" class="no-data">Chargement...</td></tr></tbody>
        </table>
      </div>
    </div>`);
  await loadCommandes();
}

async function loadCommandes() {
  const { data } = await db.from('commandes').select('*').order('created_at', { ascending: false });
  const tbody = $('tbody-commandes');
  if (!tbody) return;
  if (!data?.length) { tbody.innerHTML = '<tr><td colspan="8" class="no-data">Aucune commande</td></tr>'; return; }
  const risqueBadge = r => {
    if (!r) return '—';
    const map = { faible:'ok', moyen:'warning', critique:'critical' };
    return `<span class="badge badge-${map[r]||'pending'}">${r}</span>`;
  };
  tbody.innerHTML = data.map(c => `<tr>
    <td>${fmt(c.created_at)}</td>
    <td>
      ${c.nom_produit || '—'}
      ${c.message_alerte ? `<div style="font-size:.7rem;color:var(--warning);margin-top:2px">⚠️ ${c.message_alerte}</div>` : ''}
    </td>
    <td>${c.quantite}</td>
    <td>${c.fournisseur || '—'}</td>
    <td>${c.date_reception ? fmt(c.date_reception) : '<span style="color:var(--text-muted)">—</span>'}</td>
    <td>${risqueBadge(c.niveau_risque)}</td>
    <td>${statusBadge(c.statut)}</td>
    <td>
      <select class="form-control" style="padding:4px 8px;font-size:.8rem" onchange="updateCommandeStatut('${c.id}', this.value)">
        <option value="en_attente" ${c.statut==='en_attente'?'selected':''}>En attente</option>
        <option value="validee"    ${c.statut==='validee'?'selected':''}>Validée</option>
        <option value="livree"     ${c.statut==='livree'?'selected':''}>Livrée</option>
        <option value="annulee"    ${c.statut==='annulee'?'selected':''}>Annulée</option>
      </select>
    </td>
  </tr>`).join('');
}

async function updateCommandeStatut(id, statut) {
  await db.from('commandes').update({ statut, updated_at: new Date().toISOString() }).eq('id', id);
  await refreshNavBadges();
}

async function openAddCommande() {
  const { data: pieces } = await db.from('stocks').select('id,nom_produit,unite').order('nom_produit');
  const opts = pieces?.map(p => `<option value="${p.id}" data-nom="${p.nom_produit}">${p.nom_produit}${p.unite ? ' ('+p.unite+')' : ''}</option>`).join('') || '';
  openModal('Nouvelle commande', `
    <div class="form-group"><label>Produit *</label>
      <select class="form-control" id="f-produit">
        <option value="">-- choisir un produit --</option>${opts}
      </select>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Quantité *</label><input class="form-control" id="f-qty" type="number" min="1" value="1"></div>
      <div class="form-group"><label>Fournisseur</label><input class="form-control" id="f-fourn" placeholder="Nom du fournisseur"></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Date de réception prévue</label><input class="form-control" id="f-reception" type="date"></div>
    </div>
    <div class="form-group"><label>Message / Note</label><input class="form-control" id="f-message" placeholder="Ex: urgent, rupture de stock..."></div>`,
    `<button class="btn btn-ghost" onclick="closeModal()">Annuler</button>
     <button class="btn btn-primary" onclick="saveCommande()">Enregistrer</button>`);
}

async function saveCommande() {
  const sel           = $('f-produit');
  const stock_id      = sel.value;
  const nom_produit   = sel.options[sel.selectedIndex]?.dataset?.nom || null;
  const quantite      = parseInt($('f-qty').value);
  const fournisseur   = $('f-fourn').value.trim() || null;
  const date_reception= $('f-reception').value || null;
  const message_alerte= $('f-message').value.trim() || null;
  if (!stock_id || !quantite) return alert('Produit et quantité sont obligatoires.');
  await db.from('commandes').insert({
    stock_id: parseInt(stock_id),
    nom_produit,
    quantite,
    fournisseur,
    date_reception,
    message_alerte,
    statut: 'en_attente'
  });
  closeModal();
  await loadCommandes();
  await refreshNavBadges();
}

// ── PAGE: IoT ────────────────────────────────────────────────────────
function iotStockCard(Stock, board, sfx, StockKey) {
  const accents = { A: '#ef4444', B: '#3b82f6', C: '#10b981' };
  const accent  = accents[StockKey] || '#6366f1';
  const bgLight = { A: 'rgba(239,68,68,.06)', B: 'rgba(59,130,246,.06)', C: 'rgba(16,185,129,.06)' };
  const bg = bgLight[StockKey] || 'transparent';
  return `
    <div class="sensor-card" style="border-left:4px solid ${accent}">
      <div class="sensor-card-header" style="background:${bg}">
        <div style="display:flex;align-items:center;gap:10px">
          <div style="width:36px;height:36px;border-radius:10px;background:${accent}22;display:flex;align-items:center;justify-content:center;font-size:1.1rem">📡</div>
          <div>
            <div class="sensor-Stock-label" style="color:${accent}">${Stock}</div>
            <div class="sensor-board-label">${board}</div>
          </div>
        </div>
        <span class="sensor-status-dot" id="iot-dot${sfx}" title="En ligne"></span>
      </div>
      <div class="sensor-metrics">
        <div class="sensor-metric">
          <div class="sensor-metric-icon">🌡️</div>
          <div class="sensor-metric-value temp-color" id="iot-temp${sfx}">—</div>
          <div class="sensor-metric-label">Température</div>
        </div>
        <div class="sensor-metric">
          <div class="sensor-metric-icon">💧</div>
          <div class="sensor-metric-value hum-color" id="iot-hum${sfx}">—</div>
          <div class="sensor-metric-label">Humidité</div>
        </div>
        <div class="sensor-metric">
          <div class="sensor-metric-icon">🔵</div>
          <div class="sensor-metric-value pres-color" id="iot-pres${sfx}">—</div>
          <div class="sensor-metric-label">Pression</div>
        </div>
      </div>
    </div>`;
}

let iotChartTab = 1;

async function renderIoT() {
  setContent(`
    <div class="sensor-grid">
      ${iotStockCard('Stock 1', 'Board 1', '',   'A')}
      ${iotStockCard('Stock 2', 'Board 2', '-2', 'B')}
      ${iotStockCard('Stock 3', 'Board 3', '-3', 'C')}
    </div>
    <div class="card" style="margin-bottom:20px">
      <div class="card-header">
        <h2>📈 Historique par Stock </h2>
      </div>
      <div class="tab-bar">
        <button class="tab-btn active" id="tab-1" onclick="switchIoTTab(1)">Stock 1— Board 1</button>
        <button class="tab-btn"        id="tab-2" onclick="switchIoTTab(2)">Stock 2 — Board 2</button>
        <button class="tab-btn"        id="tab-3" onclick="switchIoTTab(3)">Stock 3 — Board 3</button>
      </div>
      <div id="chart-wrap" style="padding:0 4px">
        <canvas id="chart-iot"></canvas>
      </div>
    </div>
    <div class="card">
      <div class="card-header"><h2>📋 Dernières mesures</h2></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Date / Heure</th><th>stock</th><th>Température</th><th>Humidité</th><th>Pression</th><th>Statut</th></tr></thead>
          <tbody id="tbody-iot"><tr><td colspan="6" class="no-data">Chargement...</td></tr></tbody>
        </table>
      </div>
    </div>`);
  iotChartTab = 1;
  await loadIoT();
  if (currentPage !== 'iot') return;

  realtimeSub = db.channel('iot-page')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'mesures_iot' }, () => {
      if (currentPage === 'iot') loadIoT();
    })
    .subscribe();

  refreshTimer = setInterval(loadIoT, 30000);
}

function switchIoTTab(boardId) {
  iotChartTab = boardId;
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  const btn = $('tab-' + boardId);
  if (btn) btn.classList.add('active');
  // Détruire et recréer le canvas pour forcer un nouveau chart propre
  const wrap = $('chart-wrap');
  if (wrap) { wrap.innerHTML = '<canvas id="chart-iot"></canvas>'; }
  if (iotChart) { iotChart.destroy(); iotChart = null; }
  loadIoTChart(boardId);
}

async function loadIoTChart(boardId) {
  const { data } = await db.from('mesures_iot')
    .select('temperature,humidite,created_at')
    .eq('board_id', boardId)
    .order('created_at', { ascending: false })
    .limit(20);
  if (!data?.length) return;
  const list = [...data].reverse();
  updateIotChart(list);
}

async function loadIoT() {
  // Fetch latest reading per board + per-board history for active tab + recent all
  const [{ data: d1 }, { data: d2 }, { data: d3 }, { data: all }] = await Promise.all([
    db.from('mesures_iot').select('*').eq('board_id', 1).order('created_at', { ascending: false }).limit(1),
    db.from('mesures_iot').select('*').eq('board_id', 2).order('created_at', { ascending: false }).limit(1),
    db.from('mesures_iot').select('*').eq('board_id', 3).order('created_at', { ascending: false }).limit(1),
    db.from('mesures_iot').select('*').order('created_at', { ascending: false }).limit(30),
  ]);

  const setBoard = (sfx, m) => {
    if (!m?.[0]) return;
    const r = m[0];
    if ($('iot-temp' + sfx)) $('iot-temp' + sfx).textContent = parseFloat(r.temperature).toFixed(2) + '°C';
    if ($('iot-hum'  + sfx)) $('iot-hum'  + sfx).textContent = parseFloat(r.humidite).toFixed(1) + '%';
    if ($('iot-pres' + sfx)) $('iot-pres' + sfx).textContent = r.pression ? parseFloat(r.pression).toFixed(0) + ' hPa' : '—';
    const dot = $('iot-dot' + sfx);
    if (dot) {
      const isAlert = r.alerte || !isIoTNormal(r.temperature, r.humidite);
      dot.className = 'sensor-status-dot' + (isAlert ? ' alert' : '');
    }
  };
  setBoard('',   d1);
  setBoard('-2', d2);
  setBoard('-3', d3);

  // Chart: fetch dedicated history for the active tab board
  await loadIoTChart(iotChartTab);

  const tbody = $('tbody-iot');
  if (!tbody) return;
  const recent = all || [];
  const StockLabel = id => id === 1 ? 'Stock A' : id === 2 ? 'Stock B' : id === 3 ? 'Stock C' : '—';
  if (!recent.length) { tbody.innerHTML = '<tr><td colspan="6" class="no-data">Aucune mesure IoT</td></tr>'; return; }
  const StockColors = { 1: '#ef4444', 2: '#3b82f6', 3: '#10b981' };
  tbody.innerHTML = recent.map(m => {
    const ok = isIoTNormal(m.temperature, m.humidite);
    const zc = StockColors[m.board_id] || '#6366f1';
    return `<tr>
      <td>${fmt(m.created_at)}</td>
      <td><span style="display:inline-flex;align-items:center;gap:6px">
        <span style="width:8px;height:8px;border-radius:50%;background:${zc};flex-shrink:0"></span>
        ${StockLabel(m.board_id)}
      </span></td>
      <td><strong>${parseFloat(m.temperature).toFixed(2)}°C</strong></td>
      <td>${parseFloat(m.humidite).toFixed(1)}%</td>
      <td>${m.pression ? parseFloat(m.pression).toFixed(0) + ' hPa' : '—'}</td>
      <td>${ok ? '<span class="badge badge-ok">Normal</span>' : '<span class="badge badge-critical">Alerte</span>'}</td>
    </tr>`;
  }).join('');
}

// ── PAGE: ALERTES ────────────────────────────────────────────────────
async function renderAlertes() {
  setContent(`
    <div class="page-header">
      <h2>Gestion des alertes</h2>
      <button class="btn btn-ghost" onclick="loadAlertes()">↻ Rafraîchir</button>
    </div>
    <div class="card">
      <div id="alertes-container"><p class="no-data">Chargement...</p></div>
    </div>`);
  await loadAlertes();
}

async function loadAlertes() {
  const { data } = await db.from('alertes').select('*').order('created_at', { ascending: false });
  const cont = $('alertes-container');
  if (!cont) return;
  if (!data?.length) { cont.innerHTML = '<p class="no-data">✅ Aucune alerte</p>'; return; }
  const icons = { critical: '🚨', warning: '⚠️', info: 'ℹ️' };
  cont.innerHTML = data.map(a => `
    <div class="alert-item alert-${a.niveau}" id="al-${a.id}">
      <span class="alert-icon">${icons[a.niveau] || '⚠️'}</span>
      <div style="flex:1">
        <div class="alert-msg">${a.message}</div>
        <div class="alert-time">${fmt(a.created_at)} · Type: ${a.type}</div>
      </div>
      <div class="alert-actions">
        ${a.traitee
          ? '<span class="badge badge-ok">Résolue</span>'
          : `<button class="btn btn-sm btn-success" onclick="resolveAlerte('${a.id}')">✓ Résoudre</button>`}
      </div>
    </div>`).join('');
  await refreshNavBadges();
}

async function resolveAlerte(id) {
  await db.from('alertes').update({ traitee: true }).eq('id', id);
  const el = $('al-' + id);
  if (el) el.querySelector('.alert-actions').innerHTML = '<span class="badge badge-ok">Résolue</span>';
  await refreshNavBadges();
}

// ── PAGE: STOCKS AUTO ────────────────────────────────────────────────
async function renderStocks() {
  setContent(`
    <div class="kpi-grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:20px">
      <div class="kpi-card">
        <div class="kpi-icon" style="background:#d1fae5">🟢</div>
        <div class="kpi-info"><div class="kpi-value" id="s-ok">—</div><div class="kpi-label">Stocks OK</div></div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon" style="background:#fef3c7">🟡</div>
        <div class="kpi-info"><div class="kpi-value" id="s-alerte">—</div><div class="kpi-label">En alerte</div></div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon" style="background:#fee2e2">🔴</div>
        <div class="kpi-info"><div class="kpi-value" id="s-critique">—</div><div class="kpi-label">Critiques</div></div>
      </div>
    </div>
    <div class="page-header">
      <h2>Gestion des stocks automobiles</h2>
      <button class="btn btn-primary" onclick="openAddStock()">+ Ajouter un stock</button>
    </div>
    <div class="card">
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Produit</th>
              <th>Qté actuelle</th>
              <th>Qté réservée</th>
              <th>Seuil alerte</th>
              <th>Seuil critique</th>
              <th>Min / Max</th>
              <th>Unité</th>
              <th>Dernière MAJ</th>
              <th>Statut</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody id="tbody-stocks"><tr><td colspan="10" class="no-data">Chargement...</td></tr></tbody>
        </table>
      </div>
    </div>`);
  await loadStocks();
}

async function loadStocks() {
  const { data } = await db.from('stocks').select('*').order('statut').order('nom_produit');
  const tbody = $('tbody-stocks');
  if (!tbody) return;

  if (!data?.length) { tbody.innerHTML = '<tr><td colspan="10" class="no-data">Aucun stock enregistré</td></tr>'; return; }

  // KPIs
  const ok       = data.filter(s => s.statut === 'OK').length;
  const alertes  = data.filter(s => s.statut === 'ALERTE').length;
  const critiques = data.filter(s => s.statut === 'CRITIQUE').length;
  if ($('s-ok'))       $('s-ok').textContent      = ok;
  if ($('s-alerte'))   $('s-alerte').textContent   = alertes;
  if ($('s-critique')) $('s-critique').textContent = critiques;

  const statutBadge = s => {
    if (s === 'CRITIQUE') return '<span class="badge badge-critical">🔴 Critique</span>';
    if (s === 'ALERTE')   return '<span class="badge badge-warning">🟡 Alerte</span>';
    return '<span class="badge badge-ok">🟢 OK</span>';
  };

  tbody.innerHTML = data.map(s => `
    <tr>
      <td><strong>${s.nom_produit}</strong></td>
      <td><strong>${s.quantite_actuelle}</strong></td>
      <td>${s.quantite_reservee ?? 0}</td>
      <td>${s.seuil_alerte}</td>
      <td>${s.seuil_critique}</td>
      <td>${s.stock_min} / ${s.stock_max ?? '∞'}</td>
      <td>${s.unite}</td>
      <td>${s.date_mise_a_jour ? fmt(s.date_mise_a_jour) : '—'}</td>
      <td>${statutBadge(s.statut)}</td>
      <td style="display:flex;gap:6px">
        <button class="btn-icon" onclick="openEditStock('${s.id}')" title="Modifier">✏️</button>
        <button class="btn-icon" onclick="deleteStock('${s.id}','${s.nom_produit.replace(/'/g,"\\'")}') " title="Supprimer">🗑️</button>
      </td>
    </tr>`).join('');
}

function stockForm(s = {}) {
  return `
    <div class="form-group"><label>Nom du produit *</label><input class="form-control" id="sf-nom" value="${s.nom_produit||''}"></div>
    <div class="form-row">
      <div class="form-group"><label>Quantité actuelle *</label><input class="form-control" id="sf-qty" type="number" value="${s.quantite_actuelle??0}"></div>
      <div class="form-group"><label>Quantité réservée</label><input class="form-control" id="sf-res" type="number" value="${s.quantite_reservee??0}"></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Seuil alerte</label><input class="form-control" id="sf-salerte" type="number" value="${s.seuil_alerte??0}"></div>
      <div class="form-group"><label>Seuil critique</label><input class="form-control" id="sf-scritique" type="number" value="${s.seuil_critique??0}"></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Stock min</label><input class="form-control" id="sf-min" type="number" value="${s.stock_min??0}"></div>
      <div class="form-group"><label>Stock max</label><input class="form-control" id="sf-max" type="number" value="${s.stock_max||''}"></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Unité</label><input class="form-control" id="sf-unite" value="${s.unite||'pcs'}"></div>
      <div class="form-group"><label>Statut</label>
        <select class="form-control" id="sf-statut">
          <option value="OK"       ${s.statut==='OK'?'selected':''}>🟢 OK</option>
          <option value="ALERTE"   ${s.statut==='ALERTE'?'selected':''}>🟡 ALERTE</option>
          <option value="CRITIQUE" ${s.statut==='CRITIQUE'?'selected':''}>🔴 CRITIQUE</option>
        </select>
      </div>
    </div>`;
}

function openAddStock() {
  openModal('Ajouter un stock', stockForm(), `
    <button class="btn btn-ghost" onclick="closeModal()">Annuler</button>
    <button class="btn btn-primary" onclick="saveStock()">Enregistrer</button>`);
}

async function openEditStock(id) {
  const { data } = await db.from('stocks').select('*').eq('id', id).single();
  if (!data) return;
  openModal('Modifier le stock', stockForm(data), `
    <button class="btn btn-ghost" onclick="closeModal()">Annuler</button>
    <button class="btn btn-primary" onclick="saveStock(${id})">Enregistrer</button>`);
}

async function saveStock(id) {
  const nom = $('sf-nom').value.trim();
  if (!nom) return alert('Le nom du produit est obligatoire.');
  const qty = parseInt($('sf-qty').value) || 0;
  const salerte   = parseInt($('sf-salerte').value)   || 0;
  const scritique = parseInt($('sf-scritique').value) || 0;

  // Auto-calcul statut
  let statut = $('sf-statut').value;
  if (qty <= scritique)  statut = 'CRITIQUE';
  else if (qty <= salerte) statut = 'ALERTE';
  else statut = 'OK';

  const payload = {
    nom_produit:        nom,
    quantite_actuelle:  qty,
    quantite_reservee:  parseInt($('sf-res').value)  || 0,
    seuil_alerte:       salerte,
    seuil_critique:     scritique,
    stock_min:          parseInt($('sf-min').value)  || 0,
    stock_max:          parseInt($('sf-max').value)  || null,
    unite:              $('sf-unite').value || 'pcs',
    statut,
  };

  if (id) {
    await db.from('stocks').update(payload).eq('id', id);
  } else {
    await db.from('stocks').insert(payload);
  }
  closeModal();
  await loadStocks();
  await refreshNavBadges();
}

async function deleteStock(id, nom) {
  openModal('Confirmer la suppression',
    `<p>Supprimer le stock <strong>${nom}</strong> ? Cette action est irréversible.</p>`,
    `<button class="btn btn-ghost" onclick="closeModal()">Annuler</button>
     <button class="btn btn-danger" onclick="confirmDeleteStock(${id})">Supprimer</button>`);
}

async function confirmDeleteStock(id) {
  await db.from('stocks').delete().eq('id', id);
  closeModal();
  await loadStocks();
  await refreshNavBadges();
}

// ── PAGE: BOARDS WiFi ────────────────────────────────────────────────
async function renderBoards() {
  setContent(`
    <div class="page-header">
      <h2>État des Boards ESP32</h2>
      <div style="display:flex;align-items:center;gap:10px">
        <span id="boards-live-dot" style="width:8px;height:8px;border-radius:50%;background:#22c55e;box-shadow:0 0 6px #22c55e;display:inline-block"></span>
        <span style="font-size:.78rem;color:#22c55e;font-weight:600">Temps réel</span>
        <button class="btn btn-ghost" onclick="loadBoards()">↻ Rafraîchir</button>
      </div>
    </div>
    <div id="boards-summary" style="display:flex;gap:12px;margin-bottom:20px;flex-wrap:wrap"></div>
    <div id="boards-grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:20px">
      <div class="no-data">Chargement...</div>
    </div>`);
  await loadBoards();

  // Realtime — mise à jour immédiate dès qu'un board change
  realtimeSub = db.channel('boards-realtime')
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'boards' }, () => {
      if (currentPage === 'boards') loadBoards();
    })
    .subscribe();
}

// Retourne "il y a X" ou "hors ligne depuis X"
function timeAgo(dateStr) {
  if (!dateStr) return 'Jamais';
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (diff < 60)  return `il y a ${diff}s`;
  if (diff < 3600) return `il y a ${Math.floor(diff/60)} min`;
  if (diff < 86400) return `il y a ${Math.floor(diff/3600)}h`;
  return `il y a ${Math.floor(diff/86400)}j`;
}

// Icône barres WiFi SVG (4 barres colorées selon niveau)
function wifiBars(rssiVal) {
  if (!rssiVal) return '<svg width="18" height="14" viewBox="0 0 18 14"><text y="13" font-size="11" fill="#94a3b8">—</text></svg>';
  const pct    = Math.max(0, Math.min(100, (rssiVal + 100) * 2));
  const level  = pct > 75 ? 4 : pct > 50 ? 3 : pct > 25 ? 2 : 1;
  const color  = pct > 60 ? '#10b981' : pct > 30 ? '#f59e0b' : '#ef4444';
  const dim    = '#e2e8f0';
  const bars   = [
    { x:0,  y:10, h:4 },
    { x:5,  y:7,  h:7 },
    { x:10, y:4,  h:10 },
    { x:15, y:1,  h:13 },
  ];
  const svg = bars.map((b, i) =>
    `<rect x="${b.x}" y="${b.y}" width="3" height="${b.h}" rx="1" fill="${i < level ? color : dim}"/>`
  ).join('');
  return `<svg width="18" height="14" viewBox="0 0 18 14">${svg}</svg>`;
}

function boardCard(b) {
  const isOnline   = b.statut === 'online';
  const dotHex     = isOnline ? '#22c55e' : '#ef4444';
  const cardBorder = isOnline ? 'rgba(16,185,129,0.35)' : 'rgba(239,68,68,0.25)';
  const cardBg     = isOnline ? '' : 'background:rgba(239,68,68,0.03);';
  const rssiVal    = b.rssi ?? null;
  const rssiBar    = rssiVal ? Math.max(0, Math.min(100, (rssiVal + 100) * 2)) : 0;
  const rssiColor  = rssiBar > 60 ? '#10b981' : rssiBar > 30 ? '#f59e0b' : '#ef4444';
  const lastSeen   = timeAgo(b.derniere_vue);

  let signalLabel = '';
  if (rssiVal) {
    if (rssiVal >= -50)      signalLabel = 'Excellent';
    else if (rssiVal >= -65) signalLabel = 'Bon';
    else if (rssiVal >= -75) signalLabel = 'Faible';
    else                     signalLabel = 'Très faible';
  }

  const offlineBanner = !isOnline ? `
    <div style="margin-bottom:14px;padding:8px 12px;background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.2);border-radius:8px;font-size:.78rem;color:#ef4444;display:flex;align-items:center;gap:7px">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>
      Hors ligne — dernière connexion ${lastSeen}
    </div>` : '';

  const ipRow = b.ip_address
    ? `<button onclick="navigator.clipboard.writeText('${b.ip_address}').then(()=>this.textContent='✓ Copié!').catch(()=>{});setTimeout(()=>this.textContent='📋 Copier',1500)" style="font-size:.7rem;padding:2px 8px;border:1px solid var(--border);border-radius:6px;background:transparent;color:var(--text-muted);cursor:pointer">📋 Copier</button>`
    : '';

  return `
  <div class="card" style="border:1px solid ${cardBorder};${cardBg}position:relative;overflow:hidden;padding:20px">
    <div style="position:absolute;top:0;left:0;right:0;height:3px;background:${dotHex}"></div>

    <div style="display:flex;align-items:center;gap:14px;margin-bottom:16px">
      <div style="width:50px;height:50px;border-radius:12px;background:${isOnline?'var(--primary-light)':'var(--danger-light)'};display:flex;align-items:center;justify-content:center;font-size:1.5rem;flex-shrink:0">📡</div>
      <div style="flex:1;min-width:0">
        <div style="font-weight:700;font-size:.97rem;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${b.nom}</div>
        <div style="display:flex;align-items:center;gap:6px;margin-top:5px">
          <span style="width:8px;height:8px;border-radius:50%;background:${dotHex};display:inline-block;flex-shrink:0;${isOnline?'animation:pulse-board .9s ease-in-out infinite alternate':''}"></span>
          <span style="font-size:.75rem;color:${dotHex};font-weight:700;letter-spacing:.03em">${isOnline ? 'EN LIGNE' : 'HORS LIGNE'}</span>
          ${isOnline ? `<span style="font-size:.7rem;color:var(--text-muted);margin-left:2px">${lastSeen}</span>` : ''}
        </div>
      </div>
    </div>

    ${offlineBanner}

    <div style="display:grid;gap:8px;font-size:.83rem">
      <div style="display:flex;justify-content:space-between;align-items:center;padding:9px 12px;background:var(--bg);border-radius:8px;border:1px solid var(--border)">
        <span style="color:var(--text-muted);display:flex;align-items:center;gap:6px">${wifiBars(rssiVal)} Réseau WiFi</span>
        <strong style="color:var(--text)">${b.ssid || '—'}</strong>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;padding:9px 12px;background:var(--bg);border-radius:8px;border:1px solid var(--border)">
        <span style="color:var(--text-muted)">🌐 Adresse IP</span>
        <span style="display:flex;align-items:center;gap:8px">
          <strong style="color:var(--info)">${b.ip_address || '—'}</strong>
          ${ipRow}
        </span>
      </div>
      <div style="padding:9px 12px;background:var(--bg);border-radius:8px;border:1px solid var(--border)">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
          <span style="color:var(--text-muted)">📊 Signal RSSI</span>
          <span style="display:flex;align-items:center;gap:6px">
            <strong style="color:${rssiColor}">${rssiVal ? rssiVal + ' dBm' : '—'}</strong>
            ${signalLabel ? `<span style="font-size:.7rem;font-weight:600;color:${rssiColor};background:${rssiColor}18;padding:1px 7px;border-radius:100px">${signalLabel}</span>` : ''}
          </span>
        </div>
        <div style="height:5px;background:var(--border);border-radius:4px">
          <div style="height:5px;width:${rssiBar}%;background:${rssiColor};border-radius:4px;transition:width .6s ease"></div>
        </div>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;padding:9px 12px;background:var(--bg);border-radius:8px;border:1px solid var(--border)">
        <span style="color:var(--text-muted)">⚙️ Firmware</span>
        <span style="color:var(--text-muted)">v${b.firmware_ver || '1.0.0'}</span>
      </div>
    </div>
  </div>`;
}

async function loadBoards() {
  const { data, error } = await db.from('boards').select('*').order('id');
  const grid = $('boards-grid');
  if (!grid) return;
  if (error) { grid.innerHTML = `<p class="no-data">Erreur : ${error.message}</p>`; return; }
  if (!data?.length) { grid.innerHTML = '<p class="no-data">Aucun board trouvé</p>'; return; }

  // Barre récap
  const total   = data.length;
  const online  = data.filter(b => b.statut === 'online').length;
  const offline = total - online;
  const summary = $('boards-summary');
  if (summary) {
    summary.innerHTML = [
      { label: 'Total',     val: total,   color: '#6366f1', bg: '#eef2ff' },
      { label: 'En ligne',  val: online,  color: '#10b981', bg: '#d1fae5' },
      { label: 'Hors ligne',val: offline, color: offline > 0 ? '#ef4444' : '#94a3b8', bg: offline > 0 ? '#fee2e2' : '#f1f5f9' },
    ].map(s => `
      <div style="display:flex;align-items:center;gap:10px;padding:10px 18px;background:${s.bg};border-radius:10px;border:1px solid ${s.color}22">
        <span style="font-size:1.4rem;font-weight:800;color:${s.color}">${s.val}</span>
        <span style="font-size:.78rem;color:${s.color};font-weight:600">${s.label}</span>
      </div>`).join('');
  }

  // Trier : online en premier
  const sorted = [...data].sort((a, b) => (b.statut === 'online') - (a.statut === 'online'));
  grid.innerHTML = sorted.map(boardCard).join('');
}

// ── PAGE: SETTINGS ───────────────────────────────────────────────────
async function renderSettings() {
  setContent(`
    <div class="card">
      <div class="settings-section">
        <h3>Seuils d'alerte par produit</h3>
        <div id="seuils-list"><p class="no-data">Chargement...</p></div>
        <div style="margin-top:20px;text-align:right">
          <button class="btn btn-primary" onclick="saveSeuils()">💾 Enregistrer les seuils</button>
        </div>
      </div>
      <div class="settings-section">
        <h3>Seuils IoT</h3>
        <div class="settings-row">
          <div><div class="settings-label">Température max (°C)</div><div class="settings-sub">Alerte déclenchée au-dessus de cette valeur</div></div>
          <input class="form-control settings-input" id="iot-temp-max" type="number" value="25">
        </div>
        <div class="settings-row">
          <div><div class="settings-label">Température min (°C)</div></div>
          <input class="form-control settings-input" id="iot-temp-min" type="number" value="15">
        </div>
        <div class="settings-row">
          <div><div class="settings-label">Humidité max (%)</div></div>
          <input class="form-control settings-input" id="iot-hum-max" type="number" value="60">
        </div>
        <div class="settings-row">
          <div><div class="settings-label">Humidité min (%)</div></div>
          <input class="form-control settings-input" id="iot-hum-min" type="number" value="30">
        </div>
      </div>
    </div>`);
  await loadSeuils();
}

async function loadSeuils() {
  const { data } = await db.from('stocks').select('id,nom_produit,seuil_alerte,seuil_critique,quantite_actuelle').order('nom_produit');
  const cont = $('seuils-list');
  if (!cont || !data) return;
  cont.innerHTML = data.map(p => `
    <div class="settings-row">
      <div>
        <div class="settings-label">${p.nom_produit}</div>
        <div class="settings-sub">Stock actuel : ${p.quantite_actuelle} — Seuil critique : ${p.seuil_critique}</div>
      </div>
      <input class="form-control settings-input" type="number" id="seuil-${p.id}" value="${p.seuil_alerte}" min="0">
    </div>`).join('');
}

async function saveSeuils() {
  const { data } = await db.from('stocks').select('id,seuil_critique,quantite_actuelle');
  if (!data) return;
  const updates = data.map(p => {
    const input = $('seuil-' + p.id);
    if (!input) return null;
    const seuil_alerte = parseInt(input.value);
    // Recalcul du statut
    let statut = 'OK';
    if (p.quantite_actuelle <= p.seuil_critique) statut = 'CRITIQUE';
    else if (p.quantite_actuelle <= seuil_alerte) statut = 'ALERTE';
    return db.from('stocks').update({ seuil_alerte, statut }).eq('id', p.id);
  }).filter(Boolean);
  await Promise.all(updates);
  alert('✅ Seuils mis à jour !');
  await refreshNavBadges();
}

// ── Init ─────────────────────────────────────────────────────────────
(async function init() {
  await initAuth();
  await testConnection();
  await refreshNavBadges();
  const page = location.hash.slice(1) || 'dashboard';
  navigate(page);
  setInterval(refreshNavBadges, 30000);
})();
