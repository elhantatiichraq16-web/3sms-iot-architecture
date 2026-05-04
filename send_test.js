// Envoie la requête sans attendre la réponse complète (fire & forget)
const https = require('https');
const { WebSocket } = globalThis;

const GRAPH_ID = '513d7796-c8c9-4f3c-a406-1b322bda02ae';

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
  // Login
  const login = await httpsReq('POST', '/api/auth/signin',
    JSON.stringify({ email: 'elhantatiichraq16@gmail.com', password: 'Ichraq@2001' }), '', 'application/json');
  const cookie = login.headers['set-cookie'].map(c => c.split(';')[0]).join('; ');

  // Get fresh graph
  const gr = await httpsReq('GET', `/api/graphs/${GRAPH_ID}`, null, cookie);
  const graph = JSON.parse(gr.body);

  // Socket.IO — restart workflow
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

  // Stop then restart to load new graph
  ws.send(`42["workflow:stop","${GRAPH_ID}"]`);
  await new Promise(r => setTimeout(r, 2000));
  ws.send(`42["workflow:subscribe","${GRAPH_ID}"]`);
  ws.send(`42["workflow:run",${JSON.stringify(graph)}]`);

  // Wait for running status
  await new Promise(resolve => {
    const t = setTimeout(resolve, 8000);
    ws.addEventListener('message', evt => {
      if (evt.data === '2') ws.send('3');
      if (evt.data.startsWith('42')) {
        try {
          const arr = JSON.parse(evt.data.slice(2));
          if (arr[0] === 'status-update') {
            console.log('Status:', arr[1].status);
            if (arr[1].status === 'running') { clearTimeout(t); resolve(); }
          }
        } catch {}
      }
    });
  });

  console.log('Workflow running. Envoi des requêtes (fire & forget)...\n');

  const cas = [
    { label: 'CAS 1 — Banque (150 000)',  body: { patient: { id: 'PAT-001', nom: 'Elhantati', prenom: 'Ichraq', age: 28 }, montant: 150000, type_soin: 'chirurgie_cardiaque' } },
    { label: 'CAS 2 — Health (45 000)',   body: { patient: { id: 'PAT-002', nom: 'Benali',    prenom: 'Youssef', age: 65 }, montant: 45000,  type_soin: 'consultation_specialiste' } },
  ];

  for (const c of cas) {
    console.log(`Envoi: ${c.label}`);
    // Fire & forget — on ne attend pas la réponse
    httpsReq('POST',
      '/webhooks/webhook-b56d6c13-5039-4499-be42-74ea97877099/microservice',
      JSON.stringify(c.body), cookie, 'application/json'
    ).then(r => console.log(`  → HTTP ${r.status}: ${r.body.slice(0,80)}`))
     .catch(e => console.log(`  → Timeout/Erreur (normal si agents lents): ${e.message}`));

    await new Promise(r => setTimeout(r, 1000));
  }

  console.log('\nRequêtes envoyées. Le workflow tourne en arrière-plan.');
  console.log('Attends 60 secondes puis vérifie tes tables Supabase.\n');

  // Keep alive 30s pour voir les logs
  console.log('Logs en temps réel:');
  ws.addEventListener('message', evt => {
    if (evt.data === '2') { ws.send('3'); return; }
    if (evt.data.startsWith('42')) {
      try {
        const arr = JSON.parse(evt.data.slice(2));
        if (arr[0] === 'executions' && arr[1]) {
          const e = arr[1];
          const node = graph.nodes?.find(n => n.id === e.nodeId);
          const label = node ? node.data.label : e.nodeId.slice(0,12);
          if (e.outputId !== 'running') {
            console.log(`  [${e.outputId.toUpperCase()}] ${label}`, e.data ? JSON.stringify(e.data).slice(0,100) : '');
          }
        }
      } catch {}
    }
  });

  await new Promise(r => setTimeout(r, 30000));
  ws.close();
  process.exit(0);
}

main().catch(console.error);
