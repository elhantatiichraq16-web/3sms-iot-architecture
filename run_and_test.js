const https = require('https');
const { WebSocket } = globalThis;

const GRAPH_ID = '513d7796-c8c9-4f3c-a406-1b322bda02ae';
const WEBHOOK_URL = 'https://fusion-ai-api.medifus.dev/webhooks/webhook-b56d6c13-5039-4499-be42-74ea97877099/microservice';

function httpsReq(method, path, body, cookie, ct) {
  return new Promise((resolve, reject) => {
    const h = { Cookie: cookie || '' };
    if (ct) h['Content-Type'] = ct;
    if (body) h['Content-Length'] = Buffer.byteLength(body);
    const req = https.request({ hostname: 'fusion-ai-api.medifus.dev', port: 443, path, method, headers: h }, res => {
      let d = ''; res.on('data', c => d += c);
      res.on('end', () => resolve({ status: res.statusCode, body: d, headers: res.headers }));
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

async function main() {
  // 1. Login
  console.log('1. Login...');
  const login = await httpsReq('POST', '/api/auth/signin',
    JSON.stringify({ email: 'elhantatiichraq16@gmail.com', password: 'Ichraq@2001' }),
    '', 'application/json');
  const cookie = login.headers['set-cookie'].map(c => c.split(';')[0]).join('; ');
  console.log('   OK');

  // 2. Get graph
  console.log('2. Récupération du graph...');
  const gr = await httpsReq('GET', `/api/graphs/${GRAPH_ID}`, null, cookie);
  const graph = JSON.parse(gr.body);
  console.log('   Statut actuel:', graph.status);

  // 3. Socket.IO
  console.log('3. Connexion Socket.IO...');
  const hs = await httpsReq('GET', '/socket.io/?EIO=4&transport=polling', null, cookie);
  const sid = hs.body.match(/"sid":"([^"]+)"/)[1];
  await httpsReq('POST', `/socket.io/?EIO=4&transport=polling&sid=${sid}`, '40', cookie, 'text/plain');
  await httpsReq('GET', `/socket.io/?EIO=4&transport=polling&sid=${sid}`, null, cookie);

  const ws = await new Promise((resolve, reject) => {
    const ws = new WebSocket(`wss://fusion-ai-api.medifus.dev/socket.io/?EIO=4&transport=websocket&sid=${sid}`, { headers: { Cookie: cookie } });
    ws.addEventListener('open', () => ws.send('2probe'));
    ws.addEventListener('message', evt => {
      if (evt.data === '3probe') { ws.send('5'); resolve(ws); }
      if (evt.data === '2') ws.send('3');
    });
    ws.addEventListener('error', reject);
  });
  console.log('   Connecté');

  // 4. S'abonner et attendre status "running"
  console.log('4. Démarrage du workflow, attente status running...');
  ws.send(`42["workflow:subscribe","${GRAPH_ID}"]`);
  ws.send(`42["workflow:run",${JSON.stringify(graph)}]`);

  await new Promise((resolve) => {
    const timeout = setTimeout(() => { console.log('   (timeout, on continue quand même)'); resolve(); }, 15000);
    ws.addEventListener('message', evt => {
      const msg = evt.data.toString();
      if (msg === '2') { ws.send('3'); return; }
      if (msg.startsWith('42')) {
        try {
          const arr = JSON.parse(msg.slice(2));
          if (arr[0] === 'status-update') {
            console.log('   Status:', arr[1].status);
            if (arr[1].status === 'running') { clearTimeout(timeout); resolve(); }
          }
        } catch {}
      }
    });
  });

  // 5. Envoyer les requêtes
  console.log('\n5. Envoi des requêtes...\n');

  const cas = [
    {
      label: 'CAS 1 — Banque (montant 150 000 > 100 000)',
      body: { patient: { id: 'PAT-001', nom: 'Elhantati', prenom: 'Ichraq', age: 28 }, montant: 150000, type_soin: 'chirurgie_cardiaque' }
    },
    {
      label: 'CAS 2 — Health (montant 45 000 <= 100 000)',
      body: { patient: { id: 'PAT-002', nom: 'Benali', prenom: 'Youssef', age: 65 }, montant: 45000, type_soin: 'consultation_specialiste' }
    }
  ];

  for (const c of cas) {
    console.log(`--- ${c.label} ---`);
    const res = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(c.body)
    });
    const txt = await res.text();
    console.log(`HTTP: ${res.status}`);
    try { console.log('Réponse:', JSON.stringify(JSON.parse(txt), null, 2)); }
    catch { console.log('Réponse:', txt); }
    console.log();
    await new Promise(r => setTimeout(r, 5000));
  }

  console.log('Terminé ! Vérifie tes tables Supabase.');
  ws.close();
  process.exit(0);
}

main().catch(console.error);
