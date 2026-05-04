const https = require('https');
const fs = require('fs');

function req(method, path, body, cookie, ct) {
  return new Promise((resolve, reject) => {
    const h = { Cookie: cookie || '' };
    if (ct) h['Content-Type'] = ct;
    if (body) h['Content-Length'] = Buffer.byteLength(body);
    const r = https.request({ hostname: 'fusion-ai-api.medifus.dev', port: 443, path, method, headers: h }, res => {
      let d = ''; res.on('data', c => d += c);
      res.on('end', () => resolve({ status: res.statusCode, body: d, headers: res.headers }));
    });
    r.on('error', reject); if (body) r.write(body); r.end();
  });
}

async function main() {
  // Login
  const login = await req('POST', '/api/auth/signin',
    JSON.stringify({ email: 'elhantatiichraq16@gmail.com', password: 'Ichraq@2001' }), '', 'application/json');
  const cookie = login.headers['set-cookie'].map(c => c.split(';')[0]).join('; ');

  // Read the exported JSON
  const raw = JSON.parse(fs.readFileSync('C:/Users/LENOVO/Downloads/verificationdoner-2026-04-22T14_46_52.173Z.json'));
  const source = raw[0];

  // Fix SQL queries — wrong template variables
  // Correct: use input.body.xxx syntax
  source.nodes.forEach(n => {
    if (n.data.name === 'postgres action') {
      if (n.data.label === 'Postgres Action') {
        // Valid name case
        n.data.parameters.executeQueryParams.query =
          `INSERT INTO customer("customer_name","price","customer_email") VALUES ('{{input.body.customer_name}}','{{input.body.price}}','{{input.body.customer_email}}')`;
      }
      if (n.data.label === 'Postgres Action1') {
        // Invalid name case — use Client_Inconnu
        n.data.parameters.executeQueryParams.query =
          `INSERT INTO customer("customer_name","price","customer_email") VALUES ('Client_Inconnu','{{input.body.price}}','{{input.body.customer_email}}')`;
      }
    }
  });

  // Rename nodes
  const names = {
    'hwo5h3aas779rakvsr3doacq': 'Entrée (/verifier)',
    'aec6t8fij5ps79c0770c6xj1': 'Validation: Prix et Email',
    'cl78ind4e9fwbyqpwrggk8f5': 'Erreur: Données Invalides',
    'yayyqsrh9pvhuscvihm4ixxd': 'Validation: Nom Client',
    'qugje6fnsgvelfbc63y383yn': 'DB Insert (Nom Inconnu)',
    'pm7bgdh8dz2ebjib0eieycon': 'DB Insert (Nom Valide)',
    'aezf5sxkbwmeapnan9csf9ah': 'Log Nom Manquant',
    'e2n891mghid6z3nsqeat8fgr': 'Log Données Invalides',
    'bm7v9ji6xl71pg1mvmrifsce': 'Log Insert Nom Inconnu',
    'n8a4095qfcjx4e8zddvk6cna': 'Log Insert Succès',
    'h3d1kgq16r1usd7qftshl0jg': 'Log Requête Entrante',
  };
  source.nodes.forEach(n => { if (names[n.id]) n.data.label = names[n.id]; });

  // Strip read-only fields
  const { _id, userId, id, status, createdAt, updatedAt, previousStatus, ...payload } = source;

  // Try to PATCH existing graph first, else POST new
  const patch = await req('PATCH', `/api/graphs/0b18e18c-774a-4094-bd76-916de71c0c14`,
    JSON.stringify(payload), cookie, 'application/json');

  if (patch.status === 200) {
    console.log('Graph mis à jour (PATCH 200)');
    console.log('URL:', 'https://fusion-ai.medifus.dev/automation/0b18e18c-774a-4094-bd76-916de71c0c14');
  } else {
    console.log('PATCH échoué:', patch.status, '— Création d\'un nouveau graph...');
    payload.name = 'verificationdoner';
    const post = await req('POST', '/api/graphs', JSON.stringify(payload), cookie, 'application/json');
    const created = JSON.parse(post.body);
    console.log('Graph créé:', post.status);
    console.log('ID:', created.id);
    console.log('URL:', 'https://fusion-ai.medifus.dev/automation/' + created.id);
    fs.writeFileSync('C:/Users/LENOVO/Desktop/proj/verif_new_id.txt', created.id || '');
  }
}

main().catch(console.error);
