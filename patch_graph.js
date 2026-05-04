const fs = require('fs');
const g = JSON.parse(fs.readFileSync('C:/Users/LENOVO/Desktop/proj/microservice_graph.json'));

const SUPA_URL = 'https://udccmyqwahzjuxsfchuf.supabase.co';
const SUPA_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVkY2NteXF3YWh6anV4c2ZjaHVmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU3OTk1NzMsImV4cCI6MjA5MTM3NTU3M30.-KNGzi6m2WcaN7Xt79GyPoYnKpsii0Q_JuhgVJOVGDQ';

function makeHeaders() {
  return `{ 'Content-Type': 'application/json', 'apikey': '${SUPA_KEY}', 'Authorization': 'Bearer ${SUPA_KEY}', 'Prefer': 'return=minimal' }`;
}

function makeNode(id, label, x, y, code) {
  return {
    id, position: { x, y }, width: 64, height: 64, selected: false,
    type: 'action',
    data: {
      description: label, showRunningStatus: true, _morphing: false,
      name: 'function', label,
      inputs: { input: { label: 'Input' } },
      outputs: { success: { label: 'Success', isConnectable: null }, error: { label: 'Error', isConnectable: null } },
      parameters: { code }, defaultOutput: null
    },
    inputs: null, outputs: null
  };
}

const h = makeHeaders();

const savePatientBanqueCode = [
  "const h = " + h + ";",
  "await fetch('" + SUPA_URL + "/rest/v1/patients', {",
  "  method: 'POST',",
  "  headers: { ...h, 'Prefer': 'return=minimal,resolution=merge-duplicates', 'on-conflict': 'patient_id' },",
  "  body: JSON.stringify({ patient_id: input.patient_id, nom: input.nom, prenom: input.prenom, age: input.age })",
  "});",
  "await fetch('" + SUPA_URL + "/rest/v1/demandes', {",
  "  method: 'POST', headers: h,",
  "  body: JSON.stringify({ patient_id: input.patient_id, montant: input.montant, type_soin: input.type_soin, route: 'banque' })",
  "});",
  "return input;"
].join('\n');

const savePatientHealthCode = [
  "const h = " + h + ";",
  "await fetch('" + SUPA_URL + "/rest/v1/patients', {",
  "  method: 'POST',",
  "  headers: { ...h, 'Prefer': 'return=minimal,resolution=merge-duplicates', 'on-conflict': 'patient_id' },",
  "  body: JSON.stringify({ patient_id: input.patient_id, nom: input.nom, prenom: input.prenom, age: input.age })",
  "});",
  "await fetch('" + SUPA_URL + "/rest/v1/demandes', {",
  "  method: 'POST', headers: h,",
  "  body: JSON.stringify({ patient_id: input.patient_id, montant: input.montant, type_soin: input.type_soin, route: 'health' })",
  "});",
  "return input;"
].join('\n');

const saveDecisionCode = [
  "const h = " + h + ";",
  "await fetch('" + SUPA_URL + "/rest/v1/decisions_bancaires', {",
  "  method: 'POST', headers: h,",
  "  body: JSON.stringify({",
  "    decision:   input.decision,",
  "    taux:       input.taux,",
  "    duree_mois: input.duree_mois,",
  "    mensualite: input.mensualite,",
  "    motif:      input.motif",
  "  })",
  "});",
  "return input;"
].join('\n');

const saveFactureCode = [
  "const h = " + h + ";",
  "const cf = input.confirmation_facture || {};",
  "const rm = input.resume_medical || {};",
  "await fetch('" + SUPA_URL + "/rest/v1/factures', {",
  "  method: 'POST', headers: h,",
  "  body: JSON.stringify({",
  "    patient_id:         rm.patient && rm.patient.id,",
  "    montant_initial:    cf.montant_initial,",
  "    reduction_senior:   cf.reduction_senior,",
  "    montant_final:      cf.montant_final,",
  "    part_remboursee:    cf.part_remboursee_70_pourcent,",
  "    part_patient:       cf.part_patient_30_pourcent,",
  "    statut_paiement:    cf.statut_paiement,",
  "    reference_virement: cf.reference_virement",
  "  })",
  "});",
  "return input;"
].join('\n');

const newNodes = [
  makeNode('db-save-banque-patient', 'DB Save Patient (Banque)', 1150, 101, savePatientBanqueCode),
  makeNode('db-save-health-patient', 'DB Save Patient (Health)', 1150, 252, savePatientHealthCode),
  makeNode('db-save-decision-bancaire', 'DB Save Décision Bancaire', 1220, 448, saveDecisionCode),
  makeNode('db-save-facture', 'DB Save Facture', 1280, 789, saveFactureCode),
];

const newConnections = [
  { type:'directed', id:'edge-f5-dbbanque', data:{isAnimated:false}, source:'ba65d63e-854d-4aef-af52-4665fd77dd91', target:'db-save-banque-patient', sourceHandle:'success', targetHandle:'input' },
  { type:'directed', id:'edge-dbbanque-http', data:{isAnimated:false}, source:'db-save-banque-patient', target:'25330e89-c89a-4be5-bf2c-b3621ce5e58c', sourceHandle:'success', targetHandle:'input' },
  { type:'directed', id:'edge-f4-dbhealth', data:{isAnimated:false}, source:'df9c7103-9746-4dc5-b368-36e88b197bd7', target:'db-save-health-patient', sourceHandle:'success', targetHandle:'input' },
  { type:'directed', id:'edge-dbhealth-http1', data:{isAnimated:false}, source:'db-save-health-patient', target:'cde172a7-5333-4b14-8767-31f26db3c901', sourceHandle:'success', targetHandle:'input' },
  { type:'directed', id:'edge-f1-dbdecision', data:{isAnimated:false}, source:'971f6faf-29e7-4898-83e7-ee1b0dc76735', target:'db-save-decision-bancaire', sourceHandle:'success', targetHandle:'input' },
  { type:'directed', id:'edge-dbdecision-respond1', data:{isAnimated:false}, source:'db-save-decision-bancaire', target:'d827df7b-cc34-4556-aa6e-8824180a112f', sourceHandle:'success', targetHandle:'input' },
  { type:'directed', id:'edge-f3-dbfacture', data:{isAnimated:false}, source:'acf27ced-0321-4179-bbe7-4e7838b5119f', target:'db-save-facture', sourceHandle:'success', targetHandle:'input' },
  { type:'directed', id:'edge-dbfacture-respond', data:{isAnimated:false}, source:'db-save-facture', target:'fc62cccc-6d8e-4fde-9e0c-a674a3ad8e0e', sourceHandle:'success', targetHandle:'input' },
];

const toRemove = [
  'xy-edge__zwq46cr312fsuzr2m3bazxklsuccess-wlw74bpfois9arpmiae4kjmqinput',
  'xy-edge__jps26mpszgg4fzq9q8zd63rtsuccess-v78dt6h9rr266p5z6xx5zt55input',
  'xy-edge__mi6tglr6mv0baew3whf4jqi7success-hrjn3iy2333l6cul6ds1uv13input',
  'xy-edge__ukygalhcahtdottwrydt8scfsuccess-kwi6418lzawd1oetm60zfkf1input',
];

g.nodes.push(...newNodes);
g.connections = g.connections.filter(c => !toRemove.includes(c.id));
g.connections.push(...newConnections);

const { _id, userId, id, status, createdAt, updatedAt, previousStatus, ...payload } = g;

fs.writeFileSync('C:/Users/LENOVO/Desktop/proj/microservice_patched.json', JSON.stringify(payload, null, 2));
console.log('Done! Nodes:', g.nodes.length, 'Connections:', g.connections.length);
