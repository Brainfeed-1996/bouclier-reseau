# Bouclier Réseau (Network Shield)

Bouclier Réseau (« Network Shield ») est une application de **surveillance et de protection réseau** en temps réel pour Windows. Elle inspecte en continu les connexions TCP/UDP actives, les attribue aux processus propriétaires, déclenche des alertes d'anomalie, gère les règles de pare-feu et met en quarantaine les fichiers suspects — le tout diffusé en temps réel vers un tableau de bord interactif React via WebSocket.

> **Auteur :** Xavier — Brainfeed-1996
> **Version :** 1.1.1
> **Plateforme :** Windows 10 (build ≥ 17763) / Windows 11

---

## Démarrage rapide (débutant)

1. Téléchargez le projet depuis GitHub : allez sur https://github.com/Brainfeed-1996/bouclier-reseau, cliquez sur **Code** → **Download ZIP**, puis extrayez l'archive.
2. Installez **Python 3.14+** et **Node.js 18+** (vérifiez avec `python --version` et `node --version`).
3. Option A — script automatique : depuis la racine du projet, dans un PowerShell élevé, lancez `.\scripts\install.ps1`.
4. Option B — manuel :
   - Backend : `cd backend` → `python -m venv .venv` → `.\.venv\Scripts\Activate.ps1` → `pip install -r requirements.txt`
   - Frontend : `cd frontend` → `npm install`
5. Lancez le backend : `uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload` (ou `python -m app.main`).
6. Lancez le frontend dans un second terminal : `npm run dev`.
7. Ouvrez **http://127.0.0.1:5173** dans votre navigateur.

Pour le guide complet pas-à-pas destiné aux débutants, voir docs/GUIDE_DEBUTANT.md.

---

## Table des matières

1. [Présentation du projet](#1-présentation-du-projet)
2. [Architecture](#2-architecture)
3. [Prérequis](#3-prérequis)
4. [Installation](#4-installation)
5. [Exécution de l'application](#5-exécution-de-lapplication)
6. [Configuration](#6-configuration)
7. [Fonctionnalités](#7-fonctionnalités)
8. [Internationalisation](#8-internationalisation)
9. [Accessibilité](#9-accessibilité)
10. [Design visuel et motion](#10-design-visuel-et-motion)
11. [API WebSocket](#11-api-websocket)
12. [Dépannage](#12-dépannage)
13. [Développement](#13-développement)
14. [Licence](#14-licence)

---

## 1. Présentation du projet

Bouclier Réseau est une console de sécurité orientée bureau qui combine un backend Python **FastAPI** (inspection et contrôle réseau au niveau système) avec un frontend **React + TypeScript** (visualisation et interaction). Elle est conçue pour fonctionner localement sur un poste Windows, idéalement avec des privilèges administrateur afin de lire les tables de connexions brutes, créer des règles du Pare-feu Windows et gérer le magasin de quarantaine.

Responsabilités principales :

- **Collecter** les connexions réseau actives et l'attribution par processus (`psutil` + tables Windows API brutes optionnelles).
- **Analyser** la bande passante, l'historique des connexions et les anomalies de scan de ports.
- **Protéger** en créant/supprimant des règles de pare-feu et en mettant en quarantaine les menaces.
- **Alerter** via des notifications intégrées et la synthèse vocale (TTS) optionnelle.
- **Présenter** tout cela dans un tableau de bord temps réel avec graphiques et rapports.

---

## 2. Architecture

```
Bouclier_Reseau/
├── backend/                 # Backend FastAPI (Python 3.14)
│   ├── app/
│   │   ├── main.py          # Fabrique d'application, durée de vie, middleware CORS personnalisé
│   │   ├── api/             # Routes REST + WebSocket (routes.py)
│   │   ├── core/            # Paramètres (config.py), aides de sécurité
│   │   ├── models/          # Modèles Pydantic (alert, firewall, connection, …)
│   │   ├── services/        # network_monitor, firewall_manager, quarantine,
│   │   │                    #   voice_alerts, tray_service, logger_service
│   │   └── utils/           # Aides
│   ├── requirements.txt     # Dépendances backend épinglées
│   └── .venv/               # Environnement virtuel (créé lors de l'installation)
├── frontend/                # React 18 + Vite + TypeScript + Tailwind
│   ├── src/
│   │   ├── pages/           # Dashboard, Network, Firewall, Quarantine,
│   │   │                    #   Alerts, Reports, Settings
│   │   ├── components/      # Kit UI + widgets réseau/pare-feu
│   │   │   └── ui/          # CustomCursor, HelpTooltip, LanguageSwitcher,
│   │   │                    #   ParticleNetwork, PageLoader, Reveal,
│   │   │                    #   AnimatedCounter, Skeleton, Sidebar, …
│   │   ├── context/         # Fournisseurs App, Theme, WebSocket, Help
│   │   ├── hooks/           # Données + WebSocket + i18n + voix + scroll-reveal
│   │   ├── i18n/            # Ressources fr.json (par défaut) / en.json
│   │   ├── styles/          # globals.css, tailwind.css, animations.css
│   │   └── utils/           # Client API, constantes, formateurs
│   ├── vite.config.ts       # Serveur de dev + proxy /api
│   └── package.json
├── assets/                  # Icônes, manifeste, version
├── docs/                    # Guide utilisateur, feuille de route, analyse
├── scripts/                 # Aides PowerShell install / run / build
├── tests/                   # Suite de tests
├── build_exe.ps1            # Build PyInstaller one-file (Windows)
└── pyproject.toml           # Packaging Python + config PyInstaller
```

### Pile backend

- **FastAPI 0.115.6** + **Uvicorn 0.34.0** (serveur ASGI)
- **Pydantic 2.14.4** + **pydantic-settings 2.7.0** (validation et config)
- **psutil 6.1.1** + **pywin32 308** (accès système / connexions / pare-feu)
- **pyttsx3 2.98** (alertes vocales), **watchdog 6.0.0** (surveillance de fichiers)
- **websockets 14.1**, **aiofiles 24.1.0**, **python-multipart 0.0.20**

### Pile frontend

- **React 18.2**, **React DOM 18.2**, **React Router 6**
- **Vite 5**, **TypeScript 5.2**
- **Tailwind CSS 3.4**, **PostCSS**, **Autoprefixer**
- **@tanstack/react-query 5** (état serveur), **zustand 4** (état client)
- **recharts** (graphiques), **framer-motion 11** (animation et transitions), **lucide-react** (icônes)
- **i18next 27 / react-i18next 18** (traductions), **axios** (HTTP), **react-hot-toast**
- **clsx** + **tailwind-merge** (classes conditionnelles), **date-fns** (formatage des dates)

### Communication temps réel

Un seul endpoint WebSocket (`/api/ws`) diffuse les messages `snapshot`, `update` et `alert` depuis la boucle d'arrière-plan `NetworkMonitor` du backend vers le `WebSocketProvider` du frontend, qui normalise les charges utiles dans le store de l'application. Le frontend se reconnecte de façon transparente (back-off de 2 s) si la socket tombe.

---

## 3. Prérequis

| Composant | Exigence |
|-----------|----------|
| Système d'exploitation | Windows 10 (build ≥ 17763) ou Windows 11 |
| Python | **3.14+** (3.14.6 recommandé ; 3.11+ minimum) |
| Node.js | **18+** (20+ recommandé) |
| Gestionnaire de paquets | **npm** (fourni avec Node.js) ou **pnpm** |
| Privilèges | **Administrateur** recommandé (règles de pare-feu, tables brutes, raccourcis) |

Vérifiez votre chaîne d'outils :

```powershell
python --version      # Python 3.14.x
node --version        # v18+ / v20+
npm --version
```

---

## 4. Installation

### 4.1 Installateur en un clic (recommandé)

Depuis un prompt PowerShell **élevé** à la racine du projet :

```powershell
.\scripts\install.ps1
```

Le script vérifie les versions de Windows/Python/Node, crée l'environnement virtuel backend, installe les dépendances backend et frontend (dont **framer-motion**, **i18next**, **react-i18next**), compile le frontend, enregistre une exception du Pare-feu Windows pour le port 8000 et crée un raccourci bureau.

### 4.2 Installation manuelle — Backend

```powershell
cd backend

# Créer et activer un environnement virtuel
python -m venv .venv
.\.venv\Scripts\Activate.ps1

# Mettre à jour pip, puis installer les dépendances épinglées
python -m pip install --upgrade pip
pip install -r requirements.txt
```

`requirements.txt` épingle la pile, dont **pydantic 2.10.4** et **pywin32 308**. Après l'installation de `pywin32`, exécutez son étape post-installation afin que les modules `win32*` se chargent correctement :

```powershell
.\.venv\Scripts\python.exe .\.venv\Scripts\pywin32_postinstall.py -install
```

### 4.3 Installation manuelle — Frontend

```powershell
cd frontend

# npm
npm install

# ou pnpm
pnpm install
```

`npm install` tire la pile UI complète, dont **framer-motion** (animation, transitions, curseur personnalisé, compteurs), **i18next** + **react-i18next** (traductions), **recharts**, **@tanstack/react-query**, **zustand** et **react-hot-toast**.

### 4.4 Configurer le proxy de dev Vite

`frontend/vite.config.ts` proxifie déjà `/api` vers le backend :

```ts
server: {
  host: '127.0.0.1',
  port: 5173,
  proxy: {
    '/api': { target: 'http://127.0.0.1:8000', changeOrigin: true },
  },
}
```

Si votre backend tourne sur un hôte/port différent, mettez à jour `target` en conséquence (et gardez-le synchronisé avec `BOUCLIER_PORT` / `BOUCLIER_CORS_ORIGINS`).

---

## 5. Exécution de l'application

Démarrez le **backend** (depuis `backend/`, venv activé) :

```powershell
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
# ou simplement :
python -m app.main
```

Démarrez le **frontend** (depuis `frontend/`, dans un second terminal) :

```powershell
npm run dev
```

Ouvrez le tableau de bord à **http://127.0.0.1:5173**. Le contrôle de santé du backend est disponible à **http://127.0.0.1:8000/health** ou **http://127.0.0.1:8000/api/health** ; la racine **http://127.0.0.1:8000/** renvoie un JSON (`status`, `version`, `docs`, `health`) et la documentation interactive de l'API est à **http://127.0.0.1:8000/docs**.

Scripts pratiques :

```powershell
.\scripts\run_backend.ps1     # backend uniquement
.\scripts\run_frontend.ps1    # frontend uniquement
.\scripts\run.ps1             # les deux ensemble
```

---

## 6. Configuration

Le backend se configure via des **variables d'environnement** (préfixe `BOUCLIER_`) ou un fichier `.env` placé dans `backend/` (voir `app/core/config.py`). Tous les paramètres sont optionnels avec des valeurs par défaut sensées.

| Variable | Défaut | Description |
|----------|--------|-------------|
| `BOUCLIER_APP_NAME` | `Bouclier Reseau` | Nom de l'application |
| `BOUCLIER_APP_VERSION` | `1.1.0` | Version de l'application |
| `BOUCLIER_API_PREFIX` | `/api` | Préfixe des routes REST/WebSocket |
| `BOUCLIER_DEBUG` | `true` | Mode débogage (désactive la barre) |
| `BOUCLIER_HOST` | `127.0.0.1` | Hôte d'écoute |
| `BOUCLIER_PORT` | `8000` | Port d'écoute |
| `BOUCLIER_RELOAD` | `false` | Rechargement automatique Uvicorn |
| `BOUCLIER_CORS_ORIGINS` | `localhost:3000,5173` | Origines autorisées (liste JSON) |
| `BOUCLIER_DATA_DIR` | `backend/data` | Répertoire de données |
| `BOUCLIER_LOG_DIR` | `backend/logs` | Répertoire de journaux |
| `BOUCLIER_QUARANTINE_DIR` | `backend/quarantine` | Magasin de quarantaine |
| `BOUCLIER_HISTORY_DB` | `backend/data/history.json` | Base de données d'historique |
| `BOUCLIER_MONITOR_INTERVAL` | `2.0` | Secondes entre les scans |
| `BOUCLIER_HISTORY_LIMIT` | `5000` | Instantanés conservés |
| `BOUCLIER_BANDWIDTH_WINDOW` | `30` | Échantillons de bande passante |
| `BOUCLIER_DNS_CACHE_TTL` | `3600` | TTL du cache DNS (s) |
| `BOUCLIER_PORT_SCAN_THRESHOLD` | `50` | Nouveaux ports avant alerte d'anomalie |
| `BOUCLIER_LOG_LEVEL` | `INFO` | Niveau de journalisation |
| `BOUCLIER_LOG_MAX_BYTES` | `5242880` | Taille de rotation des journaux |
| `BOUCLIER_LOG_BACKUP_COUNT` | `5` | Fichiers de journaux rotatés |
| `BOUCLIER_VOICE_ENABLED` | `true` | Activer les alertes TTS |
| `BOUCLIER_VOICE_RATE` | `160` | Mots par minute du TTS |
| `BOUCLIER_VOICE_VOLUME` | `1.0` | Volume du TTS (0–1) |
| `BOUCLIER_VOICE_NAME` | _(défaut système)_ | Nom de la voix TTS |
| `BOUCLIER_FIREWALL_ENABLED` | `true` | Activer la gestion du pare-feu |
| `BOUCLIER_REQUIRE_ADMIN` | `true` | Exiger l'admin pour les opérations privilégiées |
| `BOUCLIER_TRAY_ENABLED` | `true` | Intégration à la barre système |
| `BOUCLIER_DASHBOARD_URL` | `http://127.0.0.1:5173` | URL du tableau de bord ouverte depuis la barre |

Variables frontend (Vite, préfixe `VITE_`, ex. dans `frontend/.env`) :

| Variable | Défaut | Description |
|----------|--------|-------------|
| `VITE_WS_URL` | `ws://localhost:8000/api/ws` | Endpoint WebSocket |
| `VITE_API_URL` | _(utilise le proxy)_ | Surchage de l'URL de base REST |

Exemple de `backend/.env` :

```dotenv
BOUCLIER_DEBUG=false
BOUCLIER_PORT=8000
BOUCLIER_LOG_LEVEL=INFO
BOUCLIER_MONITOR_INTERVAL=2.0
BOUCLIER_VOICE_ENABLED=true
```

La configuration à l'exécution peut aussi être lue/mise à jour en direct via `GET /api/config` et `PUT /api/config`.

---

## 7. Fonctionnalités

| Domaine | Description |
|---------|-------------|
| **Tableau de bord** | Statistiques en un coup d'œil, graphiques de bande passante/connexions en direct, alertes récentes ; sélecteur d'intervalle d'auto-actualisation (2s/5s/10s/30s) dans la bannière. |
| **Moniteur réseau** | Table de connexions en direct avec attribution de processus, état, direction, résolution DNS ; cartes et graphiques par connexion ; déclenchement manuel d'un scan ; colonnes triables. |
| **Géographie** | Carte mondiale interactive : pays réels colorés par niveau de menace, marqueurs géolocalisés par volume de connexions ; résolution pays hors ligne via GeoIP DB-IP lite (`backend/data/geo/dbip-country-lite.mmdb`). |
| **Pare-feu** | Lister, créer, modifier et supprimer des règles de pare-feu (action, direction, protocole, port, chemin du programme) ; compteur de déclenchements par règle (`hitCount`). |
| **Quarantaine** | Lister les éléments mis en quarantaine, restaurer ou supprimer définitivement (suppression sécurisée optionnelle) ; import par glisser-déposer ; panneau de détail avec SHA256, contexte processus et réseau. |
| **Alertes** | Flux d'alertes avec filtres de gravité/accusé et accusé de réception ; annonces vocales optionnelles. |
| **Rapports** | Instantanés historiques de connexions et rapports de bande passante. |
| **Paramètres** | Configuration modifiable en direct (intervalle de surveillance, voix, pare-feu, journalisation, CORS, langue). |
| **Internationalisation** | Interface entièrement en français (par défaut, 1681 clés par langue ; audit complet : 0 clé manquante FR/EN) + anglais avec sélecteur de langue dans la barre latérale ; changement à l'exécution persisté. |
| **Aide et infobulles** | Infobulles d'aide contextuelles et accessibles avec contenu riche (titre, description, raccourci, lien de documentation), activables globalement. |
| **Curseur personnalisé** | Curseur de bureau lissé par ressort avec états `default` / `hover` / `click` / `text` ; désactivé automatiquement sur les appareils tactiles. |
| **Animations** | Transitions de page, révélation au défilement, compteurs animés, chargeurs squelette, arrière-plan de particules, micro-interactions. |
| **Accessibilité** | Respecte `prefers-reduced-motion` ; rôles/étiquettes ARIA, navigation au clavier, chargeurs réservés aux lecteurs d'écran. |
| **Barre système** | Icône dans la barre (hors débogage) avec actions tableau de bord, scan immédiat, bascule de la surveillance, pare-feu, quarantaine et paramètres. |
| **Thème** | Mode sombre uniquement (design glassmorphique), sans bascule clair/sombre. |

Endpoints REST (tous sous `/api`) : `GET /connections`, `GET /connections/history`, `GET|POST /firewall/rules`, `PUT|DELETE /firewall/rules/{id}`, `POST /firewall/block-ip`, `POST /firewall/unblock-ip`, `POST /firewall/auto-block-threats`, `GET /firewall/block-list`, `DELETE /firewall/block-list/{ip}`, `GET /quarantine`, `POST /quarantine/restore`, `POST /quarantine/secure-delete`, `POST /quarantine/scan-file`, `DELETE /quarantine/{id}`, `GET /alerts`, `GET /alerts/history`, `POST /alerts/acknowledge`, `GET /stats`, `GET /stats/bandwidth`, `GET /stats/summary`, `GET /stats/interfaces`, `GET|PUT /config`, `POST /scan`, `GET /system/health`, `GET /system/processes`, `GET /system/dns-cache`, `POST /reports/generate`, `GET /reports`, `GET /reports/export`, `GET|POST /system/settings/export|import`. Santé : `GET /health` et `GET /api/health` ; racine : `GET /`.

---

## 8. Internationalisation

L'interface est entièrement internationalisée avec **i18next** + **react-i18next**.

- Langue par défaut : **français (`fr`)** — **1681 clés** (`frontend/src/i18n/resources/fr.json`) ; audit complet : **0 clé manquante FR/EN** (1167 clés littérales utilisées, namespaces normalisés).
- Langue de repli : **anglais (`en`)** (`frontend/src/i18n/resources/en.json`).
- Initialisation : `frontend/src/i18n/index.ts` (lit `localStorage.language`, par défaut `fr`).
- **Sélecteur de langue** : `frontend/src/components/ui/LanguageSwitcher.tsx`, intégré dans la **barre latérale** (grille de drapeaux 🇬🇧 / 🇫🇷, `aria-pressed`, animé). Le choix persiste dans `localStorage`.
- Toutes les pages, la navigation, les paramètres, les infobulles et le contenu d'aide résolvent leurs chaînes via `t()`.

Pour ajouter une langue :

1. Copiez `frontend/src/i18n/resources/fr.json` en `<lang>.json` et traduisez toutes les valeurs.
2. Enregistrez la ressource dans `frontend/src/i18n/index.ts` (ajoutez-la à la map `resources`).
3. Ajoutez la langue au tableau `LANGS` dans `LanguageSwitcher.tsx`.
4. Mettez à jour cette section.

---

## 9. Accessibilité

Bouclier Réseau vise un comportement conscient des WCAG dans toute l'interface :

- **Mouvement réduit** : une règle globale `@media (prefers-reduced-motion: reduce)` désactive/raccourcit les animations et transitions CSS, et le mouvement piloté par JS (transitions de page, arrière-plan de particules, révélation au défilement, compteurs animés) vérifie `prefers-reduced-motion` et affiche un état statique/immédiat.
- **Clavier et focus** : les éléments interactifs sont atteignables au clavier avec un focus visible ; le curseur personnalisé n'interfère jamais avec les anneaux de focus.
- **ARIA** : la navigation utilise `role`/`aria-current`, le sélecteur de langue et la bascule de thème exposent `aria-pressed`, les infobulles câblent `aria-describedby`, et les squelettes de chargement utilisent `role="status"` / `aria-live` / `aria-busy`.
- **Lecteurs d'écran** : les canevas décoratifs sont `aria-hidden`, et les chargeurs incluent du texte de statut réservé aux lecteurs d'écran.

---

## 10. Design visuel et motion

L'interface est une console de sécurité sombre et glassmorphique avec un système de motion en couches (tout le mouvement respecte les préférences de mouvement réduit) :

- **Arrière-plan de particules** — canevas `ParticleNetwork` avec rendu conscient du DPR, recherche de voisins par grille spatiale, sprites de lueur hors écran et mise en pause selon la visibilité de l'onglet.
- **Transitions de page** — les changements de route s'estompent/glissent/floutent via `AnimatePresence`.
- **Animations de défilement** — `Reveal` + `useScrollReveal` (IntersectionObserver) font apparaître le contenu lorsqu'il entre dans le viewport.
- **Compteurs animés** — `AnimatedCounter` fait monter les nombres avec `requestAnimationFrame`.
- **Chargeurs squelette** — primitives `Skeleton` et variantes de mise en page `PageLoader` (tableau de bord / tableau / graphiques / liste / formulaire) minimisent le décalage de mise en page.
- **Glassmorphism** — les utilitaires `glass`, `glass-strong`, `glass-card` superposent flou d'arrière-plan, remplissages translucides et bordures subtiles.
- **Curseur personnalisé** — anneau + point à ressort `CustomCursor` avec états contextuels.
- **Micro-interactions** — transitions au survol/actif/focus, délais en cascade, impulsions de statut, retour lumineux/secousse et flux réseau animés.
- **Aides au survol** — infobulles riches (titre, description, raccourci, lien de documentation) sur toute l'application, activables globalement.
- **Curseur souris cyberpunk sci-fi** — réticule rotatif, halo et traînée de particules.

---

## 11. API WebSocket

**Endpoint :** `ws://<host>:8000/api/ws` (par défaut `ws://127.0.0.1:8000/api/ws` ; le frontend convertit `localhost` en `127.0.0.1`).

Le serveur valide l'en-tête `Origin` par rapport aux origines CORS configurées (`localhost:5173`, `127.0.0.1:5173`, `localhost:3000`, `127.0.0.1:3000`) et ferme avec le code `4008` en cas d'inadéquation. À la connexion, il envoie immédiatement un instantané initial, puis diffuse des mises à jour à chaque tick du moniteur.

### Types de messages

| Type | Direction | Charge utile | Description |
|------|-----------|--------------|-------------|
| `snapshot` | serveur → client | `{ connections: NetworkConnection[] }` | Liste complète initiale des connexions envoyée à la connexion. |
| `update` | serveur → client | `{ connections: NetworkConnection[], stats: SystemStats }` | Rafraîchissement périodique depuis la boucle du moniteur. |
| `alert` | serveur → client | `{ alert: Alert }` | Alerte d'anomalie/menace (ex. anomalie de port). |
| `ping` / `pong` | client ↔ serveur | `{ timestamp }` | Keep-alive / battement de cœur. |
| `config` | serveur → client | `{ payload: AppConfig }` | Notification de changement de configuration. |

Le frontend envoie un `ping` toutes les 25 s et attend un `pong` sous 10 s ; le backend répond `pong` à tout `ping` client (keep-alive). Sans réponse, le frontend ferme la socket (code 4000) et se reconnecte automatiquement avec backoff.

Exemple de client (navigateur) :

```js
const ws = new WebSocket('ws://localhost:8000/api/ws')
ws.onmessage = (e) => {
  const msg = JSON.parse(e.data)
  if (msg.type === 'update') console.log(msg.connections, msg.stats)
  if (msg.type === 'alert') console.warn(msg.alert)
}
```

---

## 12. Dépannage

**La connexion WebSocket échoue / se ferme avec 4008**
L'`Origin` doit correspondre à une origine autorisée. Assurez-vous que le frontend tourne sur `localhost:5173` (ou ajoutez votre origine à `BOUCLIER_CORS_ORIGINS` et à la liste autorisée dans `routes.py`). Vérifiez que `VITE_WS_URL` pointe vers le bon hôte et que le backend est démarré.

**Port déjà utilisé (8000 ou 5173)**
Changez le port du backend avec `BOUCLIER_PORT` (et mettez à jour la cible du proxy Vite / `VITE_WS_URL`), ou libérez le port :

```powershell
Get-NetTCPConnection -LocalPort 8000 | Select-Object OwningProcess
Stop-Process -Id <pid>
```

**Erreurs d'import ou de build `pydantic-core` / `pydantic`**
Confirmez que la version épinglée est installée dans le venv :

```powershell
.\.venv\Scripts\python.exe -c "import pydantic; print(pydantic.VERSION)"
```

Si une wheel manque pour votre build Python, recréez le venv avec un Python correspondant (3.14 recommandé) et réinstallez. Évitez de mélanger les paquets globaux et ceux du venv.

**`pywin32` / `win32api` ImportError**
Exécutez l'étape post-installation :

```powershell
.\.venv\Scripts\python.exe .\.venv\Scripts\pywin32_postinstall.py -install
```

**Accès refusé en lecture des connexions / règles de pare-feu**
Lancez le backend (et l'installateur) **en tant qu'Administrateur** ; `psutil` et la gestion du pare-feu nécessitent l'élévation.

**Le frontend n'affiche aucune donnée**
Confirmez que `/health` du backend répond, que le proxy Vite cible le bon port et que le WebSocket est connecté (voir les journaux de la console du navigateur depuis `WebSocketProvider`).

**Le changement de langue ne persiste pas / l'interface reste en anglais**
L'application est par défaut en **français**. Utilisez le **sélecteur de langue dans la barre latérale** pour changer de langue ; le choix est stocké sous `localStorage.language`. Effacez cette clé (ou utilisez une fenêtre privée) pour revenir au défaut français.

**Les animations ou le curseur semblent incorrects / indésirables**
L'application honore `prefers-reduced-motion` (activez « Réduire le mouvement » dans les paramètres Windows pour désactiver les animations). Le curseur personnalisé est automatiquement désactivé sur les appareils tactiles / pointeurs grossiers. Les infobulles d'aide peuvent être basculées depuis les paramètres d'aide (persistés dans `localStorage.helpEnabled`).

---

## 13. Développement

### Backend

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload        # exécution avec rechargement à chaud
pytest                               # exécuter les tests
ruff check .                         # lint
black --check .                      # vérification du formatage
mypy app                             # vérification de types
```

### Frontend

```powershell
cd frontend
npm run dev        # serveur de dev
npm run build      # build de production tsc + vite (sortie dist/)
npm run preview    # aperçu du build de production
npm run lint       # eslint (max-warnings 0)
npm run format     # prettier
```

### Construire un exécutable Windows autonome

```powershell
.\build_exe.ps1
```

Cela utilise PyInstaller (config dans `pyproject.toml` / `bouclier.spec`) pour produire un exécutable GUI one-file (`dist\BouclierReseau.exe`, ~32 Mo, sans console, icône de barre système) regroupant le backend, le `frontend/dist` compilé et la base GeoIP (`dbip-country-lite.mmdb`). L'exécutable sert lui-même l'interface web sur **http://127.0.0.1:8000** — aucun serveur Vite requis ; l'action « Tableau de bord » de la barre système ouvre cette URL. Les données modifiables (règles firewall, historique, quarantaine, journaux) sont stockées dans les dossiers `data/`, `logs/` et `quarantine/` **à côté de l'exe**. Si Inno Setup (`ISCC`) est présent, un installeur `BouclierReseau-Setup-<version>.exe` est aussi produit à la racine du projet.

---

## 14. Licence

Publié sous la **licence MIT**.

```
MIT License

Copyright (c) 2026 Brainfeed-1996

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
