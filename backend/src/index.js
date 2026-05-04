/*
 * Smart Stock & Storage Monitoring System
 * Backend API REST — Node.js / Express
 * Base de données : Supabase (PostgreSQL)
 */

const express    = require('express');
const cors       = require('cors');
const path       = require('path');
const mqtt       = require('mqtt');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Supabase ──────────────────────────────────────────────────────────
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

app.use(cors());
app.use(express.json());

// ── Dashboard statique ────────────────────────────────────────────────
const dashboardPath = path.join(__dirname, '../../dashboard');
app.use(express.static(dashboardPath));
app.get('/', (req, res) => res.sendFile(path.join(dashboardPath, 'login.html')));

// ═══════════════════════════════════════════════════════════════════════
// ROUTES — STOCK
// ═══════════════════════════════════════════════════════════════════════

// GET /api/stock — liste tous les produits
app.get('/api/stock', async (req, res) => {
  const { data, error } = await supabase
    .from('stocks')
    .select('*')
    .order('nom_produit');
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// GET /api/stock/alertes — produits sous seuil d'alerte
app.get('/api/stock/alertes', async (req, res) => {
  const { data, error } = await supabase
    .from('stocks')
    .select('*')
    .in('statut', ['ALERTE', 'CRITIQUE']);
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// POST /api/stock/commande — créer une commande fournisseur
app.post('/api/stock/commande', async (req, res) => {
  const { produit_id, quantite, fournisseur } = req.body;
  const { data, error } = await supabase
    .from('commandes')
    .insert([{ produit_id, quantite, fournisseur, statut: 'en_attente' }])
    .select()
    .single();
  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json(data);
});

// PATCH /api/stock/commande/:id — valider ou annuler une commande
app.patch('/api/stock/commande/:id', async (req, res) => {
  const { statut } = req.body;  // 'validee' | 'annulee'
  const { data, error } = await supabase
    .from('commandes')
    .update({ statut })
    .eq('id', req.params.id)
    .select()
    .single();
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// ═══════════════════════════════════════════════════════════════════════
// ROUTES — IoT
// ═══════════════════════════════════════════════════════════════════════

// POST /api/iot/mesure — reçoit les données ESP32
app.post('/api/iot/mesure', async (req, res) => {
  const { temperature, humidity, pressure, alert } = req.body;

  const { data, error } = await supabase
    .from('mesures_iot')
    .insert([{
      temperature,
      humidite: humidity,
      pression: pressure,
      alerte: alert,
      status: alert ? 'alerte' : 'normal'
    }])
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json(data);
});

// GET /api/iot/mesures — historique des mesures
app.get('/api/iot/mesures', async (req, res) => {
  const limit = parseInt(req.query.limit) || 100;
  const { data, error } = await supabase
    .from('mesures_iot')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// GET /api/iot/alertes — alertes non traitées
app.get('/api/iot/alertes', async (req, res) => {
  const { data, error } = await supabase
    .from('alertes')
    .select('*')
    .eq('traitee', false)
    .order('created_at', { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// PATCH /api/iot/alerte/:id/acquitter — acquitter une alerte
app.patch('/api/iot/alerte/:id/acquitter', async (req, res) => {
  const { data, error } = await supabase
    .from('alertes')
    .update({ traitee: true })
    .eq('id', req.params.id)
    .select()
    .single();
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// ═══════════════════════════════════════════════════════════════════════
// BRIDGE MQTT → SUPABASE
// ═══════════════════════════════════════════════════════════════════════
const MQTT_BROKER = 'mqtts://d9398e59045e40d2b63f3ffe28bf500c.s1.eu.hivemq.cloud:8883';
const MQTT_OPTS   = {
  username:    'sabiressaad',
  password:    'Essaad4121@@',
  clientId:    'backend_bridge_' + Math.random().toString(16).slice(2, 8),
  rejectUnauthorized: false,
};

const mqttClient = mqtt.connect(MQTT_BROKER, MQTT_OPTS);

mqttClient.on('connect', () => {
  console.log('[MQTT] Connecté au broker HiveMQ');
  mqttClient.subscribe('3SMS', err => {
    if (err) console.error('[MQTT] Erreur subscribe:', err.message);
    else     console.log('[MQTT] Abonné au topic 3SMS');
  });
});

mqttClient.on('message', async (topic, message) => {
  let payload;
  try { payload = JSON.parse(message.toString()); }
  catch { return; }

  const { Stock_id, temperature, humidite, pression, alarme, ssid, ip, rssi } = payload;
  if (temperature == null) return;

  // Extraire le board_id depuis Stock_id (ex: "Stock_3" → 3)
  let board_id = null;
  if (Stock_id) {
    const match = String(Stock_id).match(/\d+/);
    if (match) board_id = parseInt(match[0]);
  }

  // Insérer la mesure avec board_id
  const { error: e1 } = await supabase.from('mesures_iot').insert({
    temperature,
    humidite,
    pression,
    alerte: alarme,
    status: alarme ? 'alerte' : 'normal',
    board_id,
  });
  if (e1) { console.error('[MQTT] Erreur insert mesure:', e1.message); return; }

  // Mettre à jour le statut du board (derniere_vue, statut online, WiFi)
  if (board_id) {
    const boardUpdate = {
      statut: 'online',
      derniere_vue: new Date().toISOString(),
    };
    if (ssid !== undefined)  boardUpdate.ssid        = ssid;
    if (ip   !== undefined)  boardUpdate.ip_address  = ip;
    if (rssi !== undefined)  boardUpdate.rssi        = rssi;
    await supabase.from('boards').update(boardUpdate).eq('id', board_id);
  }

  // Créer une alerte si nécessaire
  if (alarme) {
    const niveau  = temperature > 30 || temperature < 10 ? 'critical' : 'warning';
    const msg     = `Board ${board_id} — Température: ${temperature}°C, Humidité: ${humidite}%`;
    await supabase.from('alertes').insert({
      type: 'iot_temperature',
      niveau,
      message: msg,
    });
  }

  console.log(`[MQTT] Board ${board_id}: ${temperature}°C / ${humidite}% / alarme=${alarme}`);
});

mqttClient.on('error',      err  => console.error('[MQTT] Erreur:', err.message));
mqttClient.on('reconnect',  ()   => console.log('[MQTT] Reconnexion...'));
mqttClient.on('offline',    ()   => console.log('[MQTT] Hors ligne'));

// ═══════════════════════════════════════════════════════════════════════
app.listen(PORT, () => {
  console.log(`[API] Serveur démarré sur http://localhost:${PORT}`);
});
