# 3SMS — Smart Stock & Storage Monitoring System

Plateforme de surveillance IoT temps réel pour entrepôts et Stocks de stockage. 3 capteurs ESP32/BME280 mesurent température, humidité et pression en continu ; les données sont transmises via MQTT, stockées dans Supabase et affichées sur un dashboard web avec alertes automatiques.

---

## Stack technique

| Couche | Technologie |
|---|---|
| Embarqué | ESP32 + BME280, PlatformIO, Arduino, PubSubClient, WiFiManager |
| Transport | MQTT over TLS — HiveMQ Cloud (topic `3SMS`) |
| Backend | Node.js 18, Express 4, MQTT.js, Supabase JS v2 |
| Base de données | Supabase (PostgreSQL) + Realtime WebSocket |
| Frontend | HTML/CSS/JS vanilla, Chart.js 4, Supabase JS v2 CDN |
| Tests | Playwright 1.59 (20 tests E2E) |

---

## Structure du projet

```
.
├── backend/
│   ├── src/index.js        # Serveur Express + bridge MQTT→Supabase
│   ├── .env                # Variables d'environnement (non committé)
│   └── .env.example        # Modèle de configuration
├── dashboard/
│   ├── index.html          # SPA shell
│   ├── login.html          # Auth Supabase
│   ├── css/style.css       # Design system (dark theme)
│   └── js/app.js           # Router, pages, Realtime
├── firmware/               # Projet PlatformIO (répertoire séparé)
│   └── src/main.cpp        # Firmware ESP32
├── tests/
│   └── dashboard.spec.js   # Tests Playwright E2E
├── docs/
│   └── guide.html          # Documentation complète (ouvrir dans un navigateur)
├── playwright.config.js
└── package.json
```

---

## Prérequis

- **Node.js** 18+ et **npm** 9+
- **PlatformIO** (extension VS Code) pour le firmware ESP32
- Un projet **Supabase** avec les tables `mesures_iot`, `boards`, `stocks`, `commandes`, `alertes`

---

## Installation et démarrage

### 1. Cloner et configurer

```bash
# Installer les dépendances backend
cd backend
npm install
cp .env.example .env
# Remplir SUPABASE_URL et SUPABASE_ANON_KEY dans .env
```

### 2. Démarrer le serveur

```bash
cd backend
node src/index.js
# Sortie attendue :
# [API] Serveur démarré sur http://localhost:3000
# [MQTT] Connecté au broker HiveMQ
# [MQTT] Abonné au topic 3SMS
```

### 3. Ouvrir le dashboard

```
http://localhost:3000
Login : admin@gmail.com / admin123
```

### 4. Flasher un ESP32 (PlatformIO)

Ouvrir le dossier `firmware/` dans VS Code avec PlatformIO, modifier le `Stock_id` dans `src/main.cpp` selon le board à flasher (`"Stock_1"`, `"Stock_2"` ou `"Stock_3"`), puis cliquer sur **Upload**.

---

## Tests

```bash
# Depuis la racine du projet
npm install
npx playwright install chromium   # une seule fois

npm test                           # tous les tests (headless)
npm run test:headed                # avec navigateur visible
npm run test:report                # rapport HTML interactif
```

Les tests nécessitent le backend démarré sur `localhost:3000` et la variable d'environnement `TEST_PASSWORD=admin123`.

---

## Variables d'environnement

Fichier `backend/.env` (voir `.env.example`) :

```env
SUPABASE_URL=https://<ref>.supabase.co
SUPABASE_ANON_KEY=eyJhbGci...
PORT=3000
```

---

## Contribuer

1. Créer une branche depuis `main` : `git checkout -b feat/ma-fonctionnalite`
2. Faire les modifications et vérifier que les 20 tests passent : `npm test`
3. Ouvrir une Pull Request avec une description claire du changement

### Conventions

- **Backend** : fonctions async/await, pas de callbacks imbriqués, erreurs retournées via `res.status(500).json({ error })`
- **Frontend** : pas de framework — vanilla JS, fonctions `render*()` par page, `setContent()` pour injecter le HTML
- **Firmware** : modifier uniquement `src/main.cpp`, ne pas toucher aux fichiers dans `.pio/`
- **Tests** : tout nouveau composant HTML doit avoir un sélecteur stable (`id` ou classe sémantique) pour les tests Playwright

---

## Documentation

La documentation complète (architecture, schéma DB, API REST, guide firmware) est disponible dans [`docs/guide.html`](docs/guide.html) — ouvrir dans un navigateur ou imprimer en PDF.
