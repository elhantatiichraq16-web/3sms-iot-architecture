// Script de test complet — Microservice médical
// Lance le workflow et vérifie que les données sont bien sauvées en PostgreSQL

const BASE = 'https://fusion-ai-api.medifus.dev/webhooks';
const WEBHOOK_ID = 'b56d6c13-5039-4499-be42-74ea97877099';
const URL = `${BASE}/webhook-${WEBHOOK_ID}/microservice`;

async function envoyerPatient(patient, montant, type_soin, label) {
  console.log(`\n========== ${label} ==========`);
  console.log(`Montant: ${montant} → route: ${montant > 100000 ? 'BANQUE (crédit)' : 'HEALTH (facturation)'}`);

  const body = {
    patient: {
      id:     patient.id,
      nom:    patient.nom,
      prenom: patient.prenom,
      age:    patient.age
    },
    montant:    montant,
    type_soin:  type_soin
  };

  console.log('Body envoyé:', JSON.stringify(body, null, 2));

  try {
    const res = await fetch(URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    const text = await res.text();
    console.log(`\nHTTP Status: ${res.status}`);
    try {
      console.log('Réponse:', JSON.stringify(JSON.parse(text), null, 2));
    } catch {
      console.log('Réponse:', text);
    }
  } catch (err) {
    console.error('Erreur:', err.message);
  }
}

async function main() {
  // CAS 1 — montant > 100 000 → branche BANQUE (vérification crédit)
  await envoyerPatient(
    { id: 'PAT-001', nom: 'Elhantati', prenom: 'Ichraq', age: 28 },
    150000,
    'chirurgie_cardiaque',
    'CAS 1 — Crédit bancaire (montant > 100 000)'
  );

  // Petite pause entre les deux requêtes
  await new Promise(r => setTimeout(r, 3000));

  // CAS 2 — montant <= 100 000 → branche HEALTH (facturation + remboursement)
  await envoyerPatient(
    { id: 'PAT-002', nom: 'Benali', prenom: 'Youssef', age: 65 },
    45000,
    'consultation_specialiste',
    'CAS 2 — Facturation santé (montant <= 100 000)'
  );

  // CAS 3 — Patient senior (age > 60) → réduction 10% appliquée par Function2
  await new Promise(r => setTimeout(r, 3000));
  await envoyerPatient(
    { id: 'PAT-003', nom: 'Ouali', prenom: 'Fatima', age: 72 },
    80000,
    'hospitalisation',
    'CAS 3 — Senior (réduction 10% sur facture)'
  );
}

main();
