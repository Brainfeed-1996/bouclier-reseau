# 🎬 SCRIPT COMPLET YOUTUBE — BOUCLIER RÉSEAU v1.1.1
## Conducteur intégral de tournage — Version extrême, détaillée, longue et complète

> **Application :** Bouclier Réseau (Network Shield) — Surveillance & sécurité réseau 100% locale  
> **Version :** 1.1.1  
> **Auteur :** Xavier / Brainfeed-1996  
> **Licence :** MIT  
> **Backend :** FastAPI 0.115.6 + Uvicorn 0.34.0 — `http://127.0.0.1:8000` (Swagger `/docs`, Redoc `/redoc`)  
> **Frontend :** React 18 + Vite 5 + TypeScript 5.2 + Tailwind 3.4 — `http://127.0.0.1:5173`  
> **Temps réel :** WebSocket `/api/ws` — snapshot / update / alert / ping / pong / config  
> **Enregistrement :** OBS Studio  
> **Durée totale estimée : 75 à 95 minutes** (la plus longue, complète et détaillée possible)  
> **Langue :** Français intégral  
> **Thème par défaut :** sombre (cyberpunk)  
> **Format :** fichier `.md`  

---

## 📋 TABLE DES MATIÈRES

| Section | Titre | Durée estimée |
|---------|-------|---------------|
| 0 | Fiche d'identité & pré-vol | 8 min |
| 1 | Plan narratif & arc émotionnel | 3 min |
| 2 | Introduction mémorable (cold open) | 3 min |
| 3 | Lancement & installation en direct | 6 min |
| 4 | Dashboard — le cœur du bouclier | 8 min |
| 5 | Surveillance réseau (Network Monitor) | 10 min |
| 6 | Interfaces & processus | 6 min |
| 7 | Pare-feu (Firewall) | 10 min |
| 8 | Quarantaine | 10 min |
| 9 | Alertes & notifications | 5 min |
| 10 | Rapports & export | 6 min |
| 11 | Thème, UX & accessibilité | 5 min |
| 12 | Paramètres & configuration live | 6 min |
| 13 | États vides, erreurs & robustesse | 3 min |
| 14 | Zoom technique & coulisses (architecture) | 12 min |
| 15 | Culture ingénierie, réflexions & sociétal | 8 min |
| 16 | Roadmap, améliorations & "carte blanche" | 6 min |
| 17 | Conclusion percutante | 4 min |
| 18 | Aide-mémoire tournage & notes éditeur | 3 min |
| **TOTAL** | | **~122 min (2h02)** |

---

## 0. FICHE D'IDENTITÉ & PRÉ-VOL (0:00-8:00)

### 0.1 Identité de l'application

**Nom :** Bouclier Réseau (Network Shield)  
**Version :** 1.1.1  
**Licence :** MIT — auteur Xavier / Brainfeed-1996  
**Plateforme :** Windows 10 (build ≥ 17763) / Windows 11, 100% local, aucune donnée envoyée vers un cloud, aucun tracking, aucune clé API externe requise  
**Privilèges :** Administrateur recommandé (tables de connexions brutes, règles Pare-feu Windows via `netsh advfirewall`, effacement sécurisé multi-passes)

#### Stack technique backend
- **FastAPI 0.115.6** — framework web async, génération automatique de la documentation OpenAPI/Swagger  
- **Uvicorn 0.34.0** — serveur ASGI  
- **Pydantic 2.10.4** + **pydantic-settings 2.7.0** — validation de données et configuration typée  
- **psutil 6.1.1** + **pywin32 308** — accès système, connexions réseau, processus, Pare-feu  
- **pyttsx3 2.98** — synthèse vocale (TTS) pour les alertes  
- **watchdog 6.0.0** — surveillance de fichiers  
- **websockets 14.1**, **aiofiles 24.1.0**, **python-multipart 0.0.20**  
- **pystray 0.19.5** + **Pillow 10.4.0** — icône barre des tâches (system tray)

#### Stack technique frontend
- **React 18** + **React DOM 18.2** + **React Router 6** — SPA multi-routes  
- **Vite 5** — serveur de développement et build  
- **TypeScript 5.2** — typage statique  
- **Tailwind CSS 3.4** + **PostCSS** + **Autoprefixer** — stylisme utilitaire  
- **@tanstack/react-query 5** — cache serveur, requêtes, invalidation  
- **zustand 4** — état client léger  
- **recharts** — graphiques (aire, camembert, barres)  
- **framer-motion 11** — animations, transitions de page, curseur custom, reveal au scroll  
- **lucide-react** — icônes  
- **i18next 27** / **react-i18next 18** — internationalisation (1000+ clés FR par défaut, EN fallback)  
- **axios** — client HTTP  
- **react-hot-toast** — notifications toast  
- **clsx** + **tailwind-merge** — classes conditionnelles  
- **date-fns** — formatage des dates

#### Communication temps réel
Un seul endpoint WebSocket (`/api/ws`) diffuse les messages `snapshot`, `update`, `alert`, `ping`, `pong`, `config` depuis la boucle `NetworkMonitor` du backend vers le `WebSocketProvider` du frontend. Reconnexion automatique avec back-off de 2 secondes. Validation de l'origine CORS (code 4008 en cas de mismatch).

#### Persistance
Écriture JSON atomique (`atomic_write_json` : fichier temporaire → `os.replace`) dans le dossier `data/` :
- `firewall_rules.json`
- `quarantine.json`
- `history.json`
- `logs/bouclier.log` (rotation 5 Mo × 5 fichiers, format JSON structuré)

#### Services backend (singletons)
1. **NetworkMonitor** — boucle toutes les `monitor_interval` (2,0 s), `psutil.net_connections()`, identification PID → nom/chemin, reverse DNS avec cache TTL (3600 s), échantillonnage bande passante, détection d'anomalie de ports (seuil 50), évaluation de menace rule-based, émission d'alertes, pattern listener pour WebSocket  
2. **FirewallManager** — JSON DB, interaction OS `netsh advfirewall` (Windows uniquement), CRUD de règles, résolution de conflits (même programme / port + direction), blocage IP manuel et auto  
3. **QuarantineManager** — JSON DB, déplacement async via thread pool, suppression sécurisée multi-passes (single-pass, DoD 5220.22-M 3 passes, Gutmann 35 passes), seed automatique de 3 items démo, déduction `threat_type` / `severity` depuis la raison  
4. **VoiceAlertService** — file de priorité (urgent > warning > info) en thread dédié, moteur pyttsx3, rate/volume/voice configurables  
5. **LoggerService** — console (format humain) + fichier JSON rotatif, `JsonFormatter`, changement de niveau dynamique  
6. **TrayService** (optionnel) — icône barre des tâches, menu contextuel, notifications toast Windows, lifecycle dans `lifespan` FastAPI

#### Configuration (env, préfixe `BOUCLIER_`, `.env` optionnel)
Variables : `APP_NAME`, `APP_VERSION`, `API_PREFIX`, `DEBUG`, `HOST`, `PORT`, `RELOAD`, `CORS_ORIGINS`, `DATA_DIR`, `LOG_DIR`, `QUARANTINE_DIR`, `HISTORY_DB`, `MONITOR_INTERVAL`, `HISTORY_LIMIT`, `BANDWIDTH_WINDOW`, `DNS_CACHE_TTL`, `PORT_SCAN_THRESHOLD`, `LOG_LEVEL`, `LOG_MAX_BYTES`, `LOG_BACKUP_COUNT`, `VOICE_ENABLED/RATE/VOLUME/NAME`, `FIREWALL_ENABLED`, `REQUIRE_ADMIN`, `TRAY_ENABLED`, `DASHBOARD_URL`.  
Config runtime lisible/éditable via `GET/PUT /api/config`.  
Frontend (Vite `VITE_`) : `VITE_WS_URL` (défaut `ws://localhost:8000/api/ws`), `VITE_API_URL`.

#### Routes frontend (App.tsx)
| Route | Page | Rôle |
|-------|------|------|
| `/` | Dashboard | Vue d'ensemble, cartes stats, graphiques, flux activité |
| `/network` | Network | Surveillance connexions, 6 onglets (connexions, bande passante, processus, ports, géo, DNS) |
| `/interfaces` | Interfaces | Interfaces réseau + processus système + santé |
| `/firewall` | Firewall | Règles + blocage IP + auto-blocage menaces |
| `/quarantine` | Quarantine | Isolation fichiers, détails, restauration, effacement sécurisé |
| `/alerts` | Alerts | Alertes temps réel, filtres, acquittement, export |
| `/reports` | Reports | Génération/export rapports (JSON/CSV/HTML) |
| `/settings` | Settings | Configuration live, langue, thème, voix |
| `*` | NotFound → redirect `/` | 404 |

#### Modèles de données (backend/app/models)
- **Alert** : id, type, severity (info/warning/critical), message, process_name, timestamp, acknowledged  
- **AppConfig** : monitor_interval, bandwidth_window, port_scan_threshold, dns_cache_ttl, voice/firewall/log settings  
- **BlockedIP** : ip_address, reason, blocked_at, expires_at, is_active, source (manual/auto), direction, rule_id, threat_level, process_name  
- **FirewallRule** : id, name, action (block/allow/monitor), direction (inbound/outbound/both), program_path, protocol (TCP/UDP/ICMP/ANY), port, enabled, created_at  
- **NetworkConnection** : pid, process_name, protocol, local/remote_addr/port, state, direction, bytes_sent/received, threat_level (clean/suspicious/malicious), last_activity  
- **QuarantineItem** : id, original/quarantine_path, file_name, file_hash/sha256, threat_type, threat_name, severity, detected_at, quarantined_at, restored, can_restore, scan_results  
- **ReportConfig** : type, template, format, title, date_range, sections, schedule  
- **ReportSnapshot** : summary (KPIs), charts (multi-types), tables  
- **SystemStats** : bytes_sent/recv, packets_sent/recv, connections, bandwidth_up/down_bps, timestamp

#### Endpoints API (préfixe `/api`)
- Santé : `GET /health`, `GET /system/health` (CPU/mémoire/disque/uptime), `GET /system/processes`, `GET /system/dns-cache`, `GET /stats/interfaces`  
- Connexions : `GET /connections`, `GET /connections/history` (paginé)  
- Firewall : `GET/POST /firewall/rules`, `DELETE /firewall/rules/{rule_id}`, `POST /firewall/block-ip`, `POST /firewall/unblock-ip`, `POST /firewall/auto-block-threats`, `GET /firewall/block-list`, `DELETE /firewall/block-list/{ip}`  
- Quarantaine : `GET /quarantine`, `POST /quarantine/restore`, `DELETE /quarantine/{item_id}` (?secure), `POST /quarantine/scan-file`  
- Alertes : `GET /alerts` (filtres severity/acknowledged/limit), `POST /alerts/acknowledge`, `GET /alerts/history`  
- Stats : `GET /stats`, `GET /stats/bandwidth`, `GET /stats/summary`  
- Config : `GET/PUT /config`  
- Scan : `POST /scan`  
- WebSocket : `WS /ws`  
- Rapports : `POST /reports/generate`, `GET /reports/export`, `GET /reports`, `GET /reports/{report_id}`  
- Settings : `GET /system/settings/export`, `POST /system/settings/import`  
- Docs : `/docs` (Swagger), `/redoc`

#### UX & accessibilité
- Thème clair / sombre / système, transition 400ms, CSS variables + ThemeContext  
- i18n FR par défaut (1000+ clés), EN fallback, localStorage  
- Curseur custom (CustomCursor), raccourcis (`?`, Ctrl+F, Ctrl+K, Esc), ShortcutsHelp, ErrorBoundary par route, animations Framer Motion, reduced motion (prefers-reduced-motion), responsive mobile (sidebar repliable), skeletons, EmptyState, toast  
- Accessibilité : ARIA, clavier, reduced motion  
- Tooltips riches (titre, description, raccourci, lien doc) sur tous les éléments interactifs

### 0.2 Checklist pré-vol (5 min avant REC)

- [ ] Backend lancé, logs "startup complete" visibles dans le terminal  
- [ ] Frontend chargé sans erreur console (F12)  
- [ ] Ports 8000 et 5173 libres  
- [ ] Mode sombre actif par défaut  
- [ ] Notifications OS désactivées (mode présentation)  
- [ ] Scènes OBS prêtes et testées  
- [ ] Micro testé, niveau OK, pas de souffle  
- [ ] Test à blanc 2 min effectué  
- [ ] Données de test prêtes : IP `192.168.1.100`, fichier démo en quarantaine (3 items seed : invoice_2026.exe trojan, update_patch.msi suspicious, keygen_setup.bat keylogger)  
- [ ] Navigateur en plein écran, zoom 100%, barre d'onglets masquée  
- [ ] Curseur custom activé (vérifier qu'il s'affiche)  
- [ ] Backend lancé en administrateur (pour firewall/quarantaine/effacement sécurisé)  
- [ ] `http://127.0.0.1:8000/api/health` répond 200  
- [ ] `/api/connections` retourne des connexions (non zéro)  
- [ ] `/api/stats` affiche `bandwidth_up_bps` et `bandwidth_down_bps` non nuls  
- [ ] `/api/stats/bandwidth` retourne des samples avec timestamps valides

### 0.3 Commandes de lancement (à montrer à l'écran)

**Backend (port 8000) :**
```powershell
cd backend
.venv\Scripts\activate
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

**Frontend (port 5173) :**
```powershell
cd frontend
npm run dev
```

**Accès :**
- App : `http://127.0.0.1:5173`
- API : `http://127.0.0.1:8000`
- Swagger : `http://127.0.0.1:8000/docs`
- Health : `http://127.0.0.1:8000/api/health`

### 0.4 Raccourcis clavier à démontrer
- `?` → ouvre ShortcutsHelp  
- `Ctrl+F` → recherche globale  
- `Ctrl+K` → palette de commandes / raccourcis  
- `Esc` → fermer modales/panneaux  
- `Ctrl+E` (page Network) → exporter les données  

### 0.5 Scènes OBS (à préparer)

| Scène | Usage | Composition |
|-------|-------|-------------|
| **Cam+Écran** | Intro / conclusion | Caméra face + écran navigateur Dashboard |
| **Plein écran app** | Démo page par page | Navigateur plein écran uniquement |
| **Split code/app** | Zoom technique | Gauche : éditeur de code (main.py, routes.py, App.tsx) | Droite : app en live |
| **Terminal+Nav** | Lancement & Swagger | Terminal haut (backend/frontend) | Navigateur bas (Swagger / API) |
| **Macro** | Transitions | Plein écran app + zoom sur curseur |

---

## 1. PLAN NARRATIF & ARC ÉMOTIONNEL (8:00-11:00)

**Fil rouge :** Problème (réseau opaque, boîte noire) → Solution (Bouclier Réseau) → Démo complète page par page → Zoom technique coulisses → Réflexions sociétales & ingénierie → Conclusion → Engagement.

**Progression :** Vue d'ensemble → Détails → Coulisses → Culture & ingénierie → Appel à l'engagement.

**Arc émotionnel :**
- Grave / curieux (intro : "votre réseau est une boîte noire")
- Accéléré / enthousiaste (démo rapide des fonctionnalités)
- Posé / pédagogique (chaque page, chaque clic, détail technique)
- Solennel / technique (zoom architecture, coulisses, code)
- Réflexif / sociétal (souveraineté, transhumanisme, IA, géopolitique)
- Chaleureux / engageant (conclusion, like, commentaire, abonnement)

---

## 2. INTRODUCTION MÉMORABLE — COLD OPEN (11:00-14:00)

### Scène 1 — Cold open (11:00-12:30)

**OBS :** Scène Cam+Écran. Navigateur sur Dashboard (déjà chargé), curseur custom cyberpunk sur les cartes stats.

**Actions :**
1. Ouvrir `http://127.0.0.1:5173`
2. Attendre le chargement complet (disparition des skeletons)
3. Déplacer lentement le curseur sur les cartes stats (Total connexions, Bande passante, Alertes, Quarantaine)
4. Regarder la caméra

**Speech (ton grave, posé, regard caméra directe) :**
> "Bonjour et bienvenue. Aujourd'hui, on va parler de quelque chose que vous utilisez toutes les secondes, mais que vous ne voyez jamais : votre réseau. Votre ordinateur, en ce moment même, dialogue avec des dizaines, des centaines de serveurs à travers le monde. Chrome qui appelle Google, Discord qui discute avec ses serveurs, Windows Update qui vérifie des correctifs, votre navigateur qui résout des DNS... C'est une ville qui ne dort jamais, une autoroute invisible où circulent des milliers de paquets par seconde. Et vous ? Vous ne voyez rien. Votre réseau est une boîte noire."
>
> "Sauf qu'aujourd'hui, on va l'ouvrir. On va allumer la lumière. On va voir chaque connexion, chaque processus, chaque octet qui sort et qui entre. Pas avec un nuage marketing quelque part en Virginie ou en Irlande. Pas avec un abonnement mensuel. Non. Ici, tout est local. Tout est sur votre machine. Tout est sous votre contrôle. Bienvenue dans Bouclier Réseau : 100% local, 100% sous votre contrôle. Je vais vous montrer tout, de A à Z, sans rien cacher. Chaque clic. Chaque ligne de code. Chaque décision d'architecture. C'est parti."

**B-roll suggéré :** Zoom léger sur les cartes stats, particules en fond, mouvement de curseur fluide.

**Plan B :** Si le chargement est lent, attendre 3 secondes en silence puis reprendre.

### Scène 2 — Qui suis-je et pourquoi cette vidéo (12:30-14:00)

**OBS :** Cam+Écran, même scène.

**Speech :**
> "Je m'appelle Xavier. Je développe des logiciels, et j'ai construit Bouclier Réseau parce que j'en avais assez de ne pas savoir ce que mon ordinateur faisait dans mon dos. Ce n'est pas un produit commercial. C'est un projet open source, sous licence MIT, fait par une personne, pour reprendre le contrôle de son réseau. Cette vidéo, ce n'est pas une pub de 30 secondes. C'est un tour complet. Une visite guidée de chaque pièce, de chaque tuyau, de chaque boulon. On va passer ensemble plus d'une heure à l'intérieur de l'application. Alors installez-vous confortablement, prenez un café, et ouvrons cette boîte noire."

---

## 3. LANCEMENT & INSTALLATION EN DIRECT (14:00-20:00)

### Scène 3 — Les deux serveurs (14:00-17:00)

**OBS :** Scène Terminal+Nav. Split : terminal en haut (backend + frontend), navigateur en bas.

**Actions détaillées :**
1. Cliquer dans le terminal backend
2. Taper : `cd backend` puis Entrée
3. Taper : `.venv\Scripts\activate` puis Entrée
4. Taper : `python -m uvicorn app.main:app --host 127.0.0.1 --port 8000` puis Entrée
5. Attendre les lignes de logs : "startup complete"
6. Cliquer dans le second terminal
7. Taper : `cd frontend` puis Entrée
8. Taper : `npm run dev` puis Entrée
9. Attendre : "Vite ready in X ms"
10. Ouvrir le navigateur
11. Taper l'URL : `http://127.0.0.1:5173` puis Entrée
12. Attendre le chargement complet du Dashboard
13. Cliquer sur l'onglet du navigateur, ouvrir un nouvel onglet
14. Taper : `http://127.0.0.1:8000/docs` puis Entrée
15. Attendre le chargement de Swagger UI

**Speech (ton pédagogique, explicatif) :**
> "Deux serveurs. Deux ports. Une application. Le backend, c'est FastAPI sur le port 8000. C'est lui qui parle à Windows, qui interroge psutil, qui lit les connexions réseau, qui gère le Pare-feu, qui isole les fichiers en quarantaine. Le frontend, c'est React avec Vite sur le port 5173. C'est l'interface que vous voyez, le tableau de bord, les graphiques, les boutons. Et entre les deux ? Un WebSocket. Un fil en temps réel qui pousse les données dès qu'elles changent. Pas de rafraîchissement manuel. Pas de attente. Tout arrive en direct."
>
> "Regardez ici : `/docs`. FastAPI nous offre la documentation interactive automatiquement. Swagger. Chaque endpoint est listé, documenté, testable depuis le navigateur. `/api/connections`, `/api/firewall/rules`, `/api/quarantine`, `/api/stats`, `/api/ws`. C'est transparent. C'est auditable. Et surtout — retenez ceci — aucune donnée ne quitte votre machine. Pas de cloud. Pas de serveur distant. Votre réseau reste chez vous. Point final."

**Plan B :** Si un port est déjà utilisé, montrer la commande `Get-NetTCPConnection -LocalPort 8000` pour identifier le processus bloquant, puis expliquer comment changer le port via `BOUCLIER_PORT`.

**Détail clic :** Clic gauche sur la barre d'adresse du navigateur, sélectionner tout, taper l'URL, Entrée, attendre l'apparition du Dashboard avec ses skeletons qui se résorbent.

---

## 4. DASHBOARD — LE CŒUR DU BOUCLIER (20:00-28:00)

### Scène 4 — Arrivée sur le Dashboard (20:00-22:00)

**OBS :** Scène Plein écran app. Zoom léger sur les cartes stats.

**Actions détaillées :**
1. Vérifier que nous sommes sur `http://127.0.0.1:5173` (route `/`)
2. Attendre que les skeletons disparaissent et que les données s'affichent
3. Déplacer le curseur sur chaque carte stat l'une après l'autre
4. Cliquer sur le bouton "Analyser maintenant" (Quick Actions)
5. Attendre le toast de confirmation "Analyse initiée"
6. Observer la mise à jour des compteurs (AnimatedCounter)
7. Observer le donut des protocoles (TCP/UDP/ICMP) se remplir
8. Observer le top processus par bande passante
9. Observer le flux d'activité récent en bas

**Speech (ton curieux, émerveillé) :**
> "Nous y sommes. Le Dashboard. C'est le poste de commande. Six cartes de statistiques en temps réel : total des connexions, connexions actives, connexions bloquées, alertes, éléments en quarantaine, blocages actifs. Chaque chiffre est un AnimatedCounter — il compte en direct, avec une animation fluide, pas de saut brutal. Le graphique de bande passante montante et descendante se remplit en direct via WebSocket, toutes les deux secondes côté backend, trente secondes d'historique côté graphique. Le donut montre la répartition TCP, UDP, ICMP. Le top processus affiche qui consomme le plus de bande passante, avec un code couleur : vert pour sûr, orange pour suspect, rouge pour malveillant. Et en bas, le flux d'activité chronologique : qui s'est connecté, quand, et avec quel niveau de menace."

**Détail clic :** Clic gauche sur "Analyser maintenant", attendre le toast de confirmation en haut à droite, observer les compteurs se mettre à jour.

**Plan B :** Si le tableau est vide, déclencher un scan manuel via `POST /api/scan` depuis Swagger ou le bouton Refresh.

### Scène 5 — Le hero et l'indicateur de connexion (22:00-24:00)

**OBS :** Même scène, zoom sur le header du Dashboard.

**Actions détaillées :**
1. Cliquer sur l'indicateur de statut (StatusIndicator) : vert si connecté, rouge sinon
2. Cliquer sur le bouton de bascule thème (ThemeToggleButton)
3. Observer le passage sombre → clair → système → sombre (transition 400ms)
4. Cliquer sur l'indicateur d'auto-actualisation (AutoRefreshIndicator)
5. Changer l'intervalle (2s, 5s, 10s, 30s)

**Speech :**
> "En haut, l'indicateur de connexion WebSocket. Vert : le bouclier est en ligne, le flux temps réel est actif. Rouge : déconnecté, le frontend tente de se reconnecter toutes les deux secondes automatiquement. Vous voyez ce petit bouton œil ? C'est le sélecteur de thème. Sombre par défaut — mode cyberpunk. Clair pour le jour. Système pour suivre votre Windows. La transition dure 400 millisecondes, douce, avec les CSS variables qui s'adaptent. Et cet indicateur d'auto-actualisation : vous choisissez à quelle fréquence le Dashboard se rafraîchit. Deux secondes par défaut. C'est rapide. Très rapide. Peut-être trop pour certains, parfait pour d'autres."

### Scène 6 — Les cartes de statistiques en détail (24:00-26:00)

**OBS :** Même scène, survol lent de chaque StatCard.

**Actions détaillées :**
1. Survoler la carte "Total connexions" — afficher l'infobulle riche
2. Survoler la carte "Connexions actives"
3. Survoler la carte "Bande passante montante" — observer le sparkline (mini graphique SVG)
4. Survoler la carte "Bande passante descendante"
5. Survoler la carte "Alertes" — observer le badge pulse si critique
6. Survoler la carte "Quarantaine"

**Speech :**
> "Chaque carte est interactive. Passez la souris, et une infobulle riche apparaît : titre, description, raccourci clavier, lien vers la documentation. C'est l'aide contextuelle partout dans l'application. Le sparkline sous chaque carte montre l'évolution des 60 dernières minutes. Une tendance à la hausse ? Une flèche verte. À la baisse ? Une flèche rouge. Vous voyez d'un coup d'œil si votre réseau s'emballe ou se calme. Et si une alerte critique arrive, le badge pulse. Impossible à manquer."

### Scène 7 — Le flux d'activité et les quick actions (26:00-28:00)

**OBS :** Même scène, scroll vers le bas.

**Actions détaillées :**
1. Scroller vers le flux d'activité récent (ActivityFeed)
2. Cliquer sur la croix (X) pour masquer une alerte du flux
3. Cliquer sur chaque bouton Quick Actions l'un après l'autre :
   - "Analyser maintenant" → navigation / scan
   - "Ouvrir le pare-feu" → navigation `/firewall`
   - "Voir la quarantaine" → navigation `/quarantine`
   - "Paramètres" → navigation `/settings`
4. Observer le toast de succès après chaque action

**Speech :**
> "Le flux d'activité est chronologique. Alertes, connexions, événements système. Vous pouvez masquer une alerte individuellement — elle reste dans l'historique, mais disparaît du flux principal. Et les quick actions : quatre raccourcis. Analyser maintenant relance un scan complet du réseau. Ouvrir le pare-feu vous emmène directement sur la page Firewall. Voir la quarantaine, direction la page Quarantine. Paramètres, pour tout configurer. Chaque bouton a son infobulle, son icône, son retour visuel au clic. C'est pensé pour être utilisé vite, sans chercher."

---

## 5. SURVEILLANCE RÉSEAU — NETWORK MONITOR (28:00-38:00)

### Scène 8 — Accès à la page Network (28:00-29:30)

**OBS :** Scène Plein écran app.

**Actions détaillées :**
1. Cliquer sur le lien "Network" dans la sidebar gauche
2. Attendre la transition de page (framer-motion, opacity + slide, 280ms)
3. Vérifier que l'URL est `http://127.0.0.1:5173/network`
4. Observer le badge "X live" à côté du titre

**Speech (ton accéléré, enthousiaste) :**
> "Page Network. Le moniteur réseau. Toutes les connexions TCP et UDP actives, en direct, attribuées à leur processus propriétaire avec le PID. Chaque ligne est une connexion. Chaque connexion a une histoire : qui l'a ouverte, vers où, sur quel port, dans quel état, et surtout — quel niveau de menace. C'est ici que vous voyez ce que votre ordinateur fait vraiment, en temps réel."

### Scène 9 — Le tableau des connexions et les filtres (29:30-34:00)

**OBS :** Même scène.

**Actions détaillées :**
1. Observer le tableau ConnectionTable avec toutes ses colonnes (processus, PID, local, distant, ports, protocole, état, direction, menace, octets envoyés/reçus, dernière activité)
2. Cliquer dans la barre de recherche textuelle
3. Taper "chrome" — observer le filtrage instantané (processus, chemin, IP locale/distante)
4. Effacer la recherche
5. Cliquer sur le filtre protocole → sélectionner "TCP"
6. Observer le tableau se réduire aux connexions TCP
7. Cliquer sur le filtre état → sélectionner "ESTABLISHED"
8. Cliquer sur le filtre direction → sélectionner "outbound"
9. Cliquer sur le filtre menace → sélectionner "malicious"
10. Sélectionner plusieurs connexions avec les cases à cocher (bulk selection)
11. Cliquer sur l'en-tête d'une colonne pour trier (ex. cliquer sur "Dernière activité")
12. Observer le tri ascendant/descendant

**Speech (ton pédagogique, détail de chaque clic) :**
> "Le tableau est entièrement filtrable. Par texte : nom du processus, chemin d'exécution, IP locale ou distante. Par protocole : TCP, UDP. Par état : ESTABLISHED, LISTEN, TIME_WAIT, et tous les états TCP standards. Par direction : inbound ou outbound. Par niveau de menace : propre, suspect, malveillant. Vous pouvez sélectionner plusieurs connexions à la fois pour des actions en masse. Et chaque en-tête de colonne est cliquable pour trier. Sous le capot, c'est du React Query avec un cache de 30 secondes, plus le WebSocket qui pousse les mises à jour en continu. Le tableau ne se recharge pas — il se met à jour. Ligne par ligne. Connexion par connexion."

**Détail clic :** Clic dans la barre de recherche, taper "chrome", observer le filtrage en temps réel à chaque touche, effacer, cliquer dropdown protocole → TCP, observer, cliquer état → ESTABLISHED, cliquer direction → outbound, cliquer menace → malicious, observer le tableau se vider puis se remplir selon les critères.

**Plan B :** Si le tableau est vide, ouvrir Swagger dans un autre onglet et appeler `POST /api/scan` pour forcer une collecte immédiate.

### Scène 10 — Les onglets : Bande passante, Processus, Ports, Géo, DNS (34:00-38:00)

**OBS :** Même scène.

**Actions détaillées :**
1. Cliquer sur l'onglet "Bandwidth" (icône TrendingUp)
2. Observer le graphique en aire (AreaChartComponent) avec upload/download
3. Observer les cartes d'interfaces réseau (nom, IP, MAC, octets envoyés/reçus, barres de progression)
4. Cliquer sur l'onglet "Processes" (icône Cpu)
5. Observer le top processus avec barres horizontales et code couleur menace
6. Cliquer sur l'onglet "Ports" (icône Target)
7. Observer le tableau d'analyse des ports (port, service, connexions, statut suspect/connu, processus)
8. Noter les ports suspects (4444, 5555, 6666, 7777, 8888, 9999, 1234, 31337, 12345, 54321)
9. Cliquer sur l'onglet "Geography" (icône Globe)
10. Observer la carte du monde stylisée (SVG, continents, cercles de menace par pays)
11. Cliquer sur l'onglet "DNS" (icône Crosshair)
12. Tester le résolveur DNS : taper un hostname, cliquer "Resolve Hostname"
13. Tester le lookup IP : taper une IP, cliquer "Lookup IP"
14. Observer les stats DNS (total requêtes, hostnames uniques, processus uniques, top domaine)

**Speech :**
> "Six onglets, six dimensions du réseau. Bande passante : graphique en aire, upload en bleu, download en vert, avec les pics et les interfaces réseau détaillées. Processus : qui consomme quoi, trié par bande passante, avec le niveau de menace affiché à côté de chaque nom. Ports : analyse détaillée, avec les services connus (SSH sur 22, HTTP sur 80, HTTPS sur 443, DNS sur 53, RDP sur 3389, MySQL sur 3306...) et les ports suspects signalés en rouge. Géographie : une carte du monde stylisée avec les pays de destination et leur niveau de pire menace. Et DNS : un résolveur intégré qui fait le lien entre noms et adresses, avec l'honnêteté de dire 'résolution simulée, pas de bibliothèque DNS externe'. C'est transparent. Vous savez exactement ce que l'application fait, et ce qu'elle ne fait pas encore."

**Détail clic :** Clic sur chaque onglet l'un après l'autre, attendre l'animation de transition, observer le contenu se révéler.

**Humeur :** "Vous voyez ce port 4444 ? C'est classique. Dans le monde du hacking, c'est souvent une porte arrière. Metasploit, par exemple. Bouclier Réseau le marque automatiquement comme suspect. Pas besoin d'être expert en sécurité pour comprendre : rouge = danger, vert = tout va bien."

---

## 6. INTERFACES & PROCESSUS (38:00-44:00)

### Scène 11 — Accès à la page Interfaces (38:00-39:00)

**OBS :** Scène Plein écran app.

**Actions détaillées :**
1. Cliquer sur "Interfaces" dans la sidebar
2. Attendre l'URL `http://127.0.0.1:5173/interfaces`
3. Observer les cartes d'interfaces réseau (Ethernet, Wi-Fi, Bluetooth, Loopback)
4. Scroller vers le bas pour voir ProcessMonitor
5. Observer le tableau des processus (CPU, RAM, connexions actives, threads, statut)

**Speech (ton pédagogique) :**
> "Deux vues complémentaires sur cette page. D'abord, les interfaces réseau : MAC, IPv4, IPv6, octets envoyés/reçus, paquets, état actif ou inactif. Ethernet, Wi-Fi, Bluetooth, la boucle locale — tout y est. Ensuite, le moniteur de processus : CPU, RAM, connexions actives, threads, statut (running, sleeping, zombie), et la menace associée. Vous voyez quel processus utilise quelle interface, et combien il coûte à votre système."

### Scène 12 — Processus, tri, recherche, santé système (39:00-42:00)

**OBS :** Même scène.

**Actions détaillées :**
1. Tester la recherche de processus par nom (taper "chrome" dans le champ de recherche)
2. Trier par colonne en cliquant sur les en-têtes (CPU, RAM, connexions)
3. Cliquer sur "Rafraîchir" (RotateCcw)
4. Observer le HealthMonitor (CPU, mémoire, disque, uptime)
5. Cliquer sur un processus pour voir ses connexions détaillées

**Speech :**
> "Recherche par nom de processus. Tri par colonne — cliquez sur l'en-tête, ça bascule ascendant/descendant. Le bouton Rafraîchir recharge tout depuis le backend. Et le HealthMonitor vous donne la santé de votre machine : utilisation CPU, mémoire vive, disque, temps de fonctionnement. C'est le contexte. Parce qu'une connexion suspecte, c'est important. Mais savoir quel processus la lance, et combien de CPU il mange, c'est encore plus important."

### Scène 13 — Détails d'un processus (42:00-44:00)

**OBS :** Même scène, zoom sur le détail d'une connexion.

**Actions détaillées :**
1. Cliquer sur une ligne du tableau processus
2. Ouvrir le panneau/drawer de détail (ConnectionCard)
3. Observer toutes les métadonnées de la connexion sélectionnée
4. Fermer le panneau avec Esc

**Speech :**
> "Un clic sur une connexion ouvre son détail complet. PID, nom du processus, chemin d'exécution, ports locaux et distants, protocole, état, direction, menace, octets échangés, dernière activité. Tout est là. Vous pouvez copier l'adresse IP, le hash, le chemin. C'est le niveau de détail qu'un administrateur réseau attend, rendu accessible à tout le monde."

---

## 7. PARE-FEU — FIREWALL (44:00-54:00)

### Scène 14 — Accès à la page Firewall (44:00-45:00)

**OBS :** Scène Plein écran app.

**Actions détaillées :**
1. Cliquer sur "Firewall" dans la sidebar
2. Attendre l'URL `http://127.0.0.1:5173/firewall`
3. Observer les cartes de stats (total règles, autorisé, bloqué, activé)
4. Observer le tableau des règles avec filtres (action, direction, programme, port)

**Speech (ton posé, solennel) :**
> "Le pare-feu. C'est ici que vous décidez qui entre et qui sort. Pas de magie, pas de boîte noire. Vous créez une règle, elle est appliquée au Pare-feu Windows via `netsh advfirewall`. Chaque règle a un nom, une action (autoriser, bloquer, surveiller), une direction (entrant, sortant, les deux), un protocole (TCP, UDP, ICMP, n'importe lequel), un port, un programme cible, et un profil réseau (domaine, privé, public, tous). Et tout est persistant dans une base JSON atomique. Même si vous redémarrez, vos règles restent."

### Scène 15 — Les règles existantes et les filtres (45:00-48:00)

**OBS :** Même scène.

**Actions détaillées :**
1. Observer le tableau RuleList avec toutes ses colonnes
2. Tester le filtre par action (allow/block/monitor)
3. Tester le filtre par direction (inbound/outbound/both)
4. Tester le filtre par programme (taper "chrome" dans le champ)
5. Tester le filtre par port (taper "443")
6. Cliquer sur l'interrupteur (Switch) d'une règle pour l'activer/désactiver
7. Observer le badge de conflit (AlertTriangle) si une règle entre en conflit
8. Cliquer sur le badge de conflit pour ouvrir le résolveur

**Speech :**
> "Filtrez par action : autoriser laisse passer, bloquer refuse, surveiller observe sans bloquer. Par direction : entrant, sortant, ou les deux. Par programme : trouvez toutes les règles de Chrome d'un coup. Par port : toutes les règles sur le 443. Chaque règle peut être activée ou désactivée d'un clic, sans la supprimer. Et si deux règles entrent en conflit — même programme, même port, même direction — Bouclier Réseau le détecte, vous alerte avec un badge jaune, et vous propose de les résoudre. Vous gardez le contrôle. L'application ne décide pas à votre place."

**Détail clic :** Clic sur le Switch d'une règle, observer le passage activé/désactivé, cliquer sur le badge de conflit, observer le panneau de résolution s'ouvrir.

### Scène 16 — Créer une règle avec l'assistant (6 étapes) (48:00-51:00)

**OBS :** Même scène.

**Actions détaillées :**
1. Cliquer sur le bouton "Nouvelle règle" (Plus)
2. Ouvrir l'assistant de création (wizard, 6 étapes)
3. Étape 1 : Nom de la règle (taper "Règle démo YouTube")
4. Étape 2 : Programme cible — sélectionner dans la liste (ex. chrome.exe) ou coller un chemin
5. Étape 3 : Action (allow/block/monitor) — sélectionner "block"
6. Étape 4 : Protocole et port (TCP, 80,443) — valider le format avec le regex PORT_REGEX
7. Étape 5 : Profil réseau (domain/private/public/all) — sélectionner "all"
8. Étape 6 : Récapitulatif — vérifier tous les champs
9. Cliquer sur "Créer la règle"
10. Attendre l'appel API `POST /api/firewall/rules`
11. Observer la nouvelle règle apparaître dans le tableau
12. Observer le toast de succès "Règle créée"

**Speech :**
> "L'assistant de création vous guide en six étapes. Un, le nom. Deux, le programme — vous choisissez dans une liste de processus connus ou vous indiquez le chemin de l'exécutable. Trois, l'action : autoriser, bloquer, ou simplement surveiller. Quatre, le protocole et le port — TCP, UDP, ICMP, ou n'importe lequel, avec un port précis ou une plage. Cinq, le profil réseau : domaine, privé, public, ou tous. Six, le récapitulatif. Vous vérifiez tout avant de valider. Puis vous cliquez sur Créer. L'application appelle l'API, crée la règle dans sa base JSON, et l'applique immédiatement au Pare-feu Windows via netsh. La règle apparaît dans le tableau. C'est fait. Votre programme est maintenant bloqué, ou autorisé, selon votre choix."

**Détail clic :** Clic sur "Nouvelle règle", remplir chaque champ de l'assistant étape par étape, cliquer "Suivant" à chaque étape, cliquer "Créer" à l'étape 6, attendre le toast.

**Plan B :** Si l'utilisateur n'a pas les droits administrateur, montrer le message d'erreur et expliquer que `netsh` nécessite l'élévation de privilèges.

### Scène 17 — Modification et suppression de règle (51:00-52:30)

**OBS :** Même scène.

**Actions détaillées :**
1. Cliquer sur l'icône crayon (Edit) d'une règle existante
2. Modifier un champ dans l'assistant (ex. changer l'action de block à allow)
3. Cliquer sur "Mettre à jour"
4. Observer la mise à jour dans le tableau
5. Cliquer sur l'icône corbeille (Trash2) d'une règle
6. Confirmer la suppression dans la boîte de dialogue (window.confirm)
7. Observer la règle disparaître

**Speech :**
> "Vous pouvez modifier n'importe quelle règle existante. Cliquez sur l'icône crayon, l'assistant s'ouvre pré-rempli avec les valeurs actuelles, vous changez ce que vous voulez, vous mettez à jour. Et pour supprimer, l'icône corbeille. Une boîte de confirmation s'affiche — parce qu'on ne supprime pas une règle par accident. Une fois confirmée, la règle est retirée du Pare-feu Windows et de la base locale. Elle n'existe plus."

### Scène 18 — Blocage IP manuel et auto-blocage des menaces (52:30-54:00)

**OBS :** Même scène.

**Actions détaillées :**
1. Cliquer sur le bouton "Bloquer IP" (dans la barre d'actions)
2. Taper l'IP `192.168.1.100`
3. Ajouter une raison (ex. "Test démo YouTube")
4. Cliquer sur "Bloquer"
5. Observer la nouvelle entrée dans la liste des IP bloquées (source = manuel)
6. Cliquer sur "Auto-bloquer toutes les menaces"
7. Confirmer dans la boîte de dialogue
8. Attendre l'appel `POST /api/firewall/auto-block-threats`
9. Observer les nouvelles règles apparaître (source = auto)
10. Cliquer sur "Débloquer" pour une IP individuelle
11. Cliquer sur "Débloquer tout" pour vider la liste

**Speech :**
> "Vous pouvez bloquer une adresse IP manuellement. Tapez l'IP, donnez une raison, validez. Bouclier Réseau crée une règle de blocage pour cette IP. Et l'auto-blocage : l'application scanne toutes les connexions actives, identifie celles avec un niveau de menace malveillant ou suspect, et crée des règles de blocage pour leurs IP distantes. En un clic, vous isoler toutes les menaces détectées. Chaque IP bloquée apparaît dans la liste avec sa raison, sa date, et sa source : manuelle ou automatique. Et vous pouvez débloquer une IP individuellement, ou tout débloquer d'un coup. C'est votre réseau. Vous décidez qui reste, et qui part."

**Détail clic :** Clic sur "Bloquer IP", taper `192.168.1.100`, cliquer "Bloquer", observer l'entrée apparaître avec source=manuel, cliquer "Auto-bloquer toutes les menaces", confirmer, observer les entrées source=auto apparaître, cliquer sur le bouton débloquer d'une IP, observer la suppression.

---

## 8. QUARANTAINE (54:00-64:00)

### Scène 19 — Accès à la page Quarantine (54:00-55:00)

**OBS :** Scène Plein écran app.

**Actions détaillées :**
1. Cliquer sur "Quarantine" dans la sidebar
2. Attendre l'URL `http://127.0.0.1:5173/quarantine`
3. Observer les 3 items démo seedés automatiquement (invoice_2026.exe trojan, update_patch.msi suspicious, keygen_setup.bat keylogger)
4. Observer les cartes de stats (total, taille totale, cette semaine, ce mois)

**Speech (ton sérieux, solennel) :**
> "La quarantaine. Le coffre-fort de Bouclier Réseau. Quand un fichier est suspect, il n'est pas simplement supprimé — il est isolé. Déplacé dans un dossier sécurisé, hors de portée des processus malveillants. Avec tous ses métadonnées : nom, chemin original, chemin de quarantaine, taille, empreinte SHA256, type de menace, sévérité, processus à l'origine, connexions liées au moment de la détection. Trois fichiers démo sont déjà là pour vous montrer : un exécutable facture classé Trojan, un installateur classé Suspicious, et un keygen classé Keylogger. Chacun avec son hash, son niveau de gravité, et ses résultats d'analyse simulés (Windows Defender et ClamAV)."

### Scène 20 — Détails d'un fichier en quarantaine (55:00-58:00)

**OBS :** Même scène.

**Actions détaillées :**
1. Cliquer sur l'icône œil (Eye) d'un item pour ouvrir le DetailPanel
2. Observer toutes les métadonnées (chemin complet, emplacement original, taille, SHA256, dates de détection et quarantaine, menace, processus, moteur, version, restaurable, faux positif, signature)
3. Cliquer sur le bouton "Copier le SHA256"
4. Cliquer sur "VirusTotal" — observer l'ouverture de l'onglet navigateur vers `https://www.virustotal.com/gui/file/<hash>`
5. Observer la section "Activité réseau au moment de la quarantaine" (tableau des connexions du processus)
6. Observer la section "Règles de pare-feu créées" (liées à l'item)
7. Fermer le panneau avec le bouton X

**Speech :**
> "Ouvrez le détail d'un fichier, et vous voyez tout. L'empreinte SHA256 — l'ADN numérique du fichier. Vous pouvez le copier, le vérifier sur VirusTotal pour voir ce que les moteurs antivirus externes en pensent. Vous voyez le processus qui l'a déclenché, son PID, les connexions réseau actives au moment précis de la mise en quarantaine, et les règles de pare-feu qui ont été créées à cause de lui. C'est une enquête complète, dans un seul panneau. Rien n'est caché."

**Détail clic :** Clic sur l'icône œil, observer le panneau de détail s'ouvrir par la droite (slide-in), cliquer sur le bouton copie SHA256, observer le toast "SHA256 copié", cliquer sur VirusTotal, observer l'onglet s'ouvrir, fermer le panneau avec X.

### Scène 21 — Actions sur un fichier : restaurer, supprimer, effacer sécurisé (58:00-61:00)

**OBS :** Même scène.

**Actions détaillées :**
1. Cliquer sur le bouton "Restaurer" d'un item
2. Confirmer dans la modal (RestoreConfirm) — option "Emplacement personnalisé"
3. Observer le fichier revenir (ou le message d'erreur si privilèges insuffisants)
4. Cliquer sur "Supprimer définitivement" (Trash2)
5. Confirmer la suppression irréversible
6. Cliquer sur "Effacement sécurisé" (Secure delete / Wipe)
7. Choisir la méthode : Single pass (zéros), DoD 5220.22-M (3 passes), Gutmann (35 passes)
8. Confirmer l'effacement sécurisé
9. Observer l'item disparaître de la liste

**Speech :**
> "Trois sorts pour un fichier en quarantaine. La restauration : le fichier retourne à son emplacement d'origine, ou à un emplacement personnalisé que vous choisissez. La suppression définitive : le fichier est retiré de la quarantaine et effacé. Irréversible. Et l'effacement sécurisé : ce n'est pas une simple suppression. Le fichier est physiquement écrasé sur le disque avant d'être retiré. Une passe avec des zéros. Trois passes selon le standard DoD 5220.22-M du département de la défense américain. Ou trente-cinq passes selon la méthode Gutmann, la plus paranoïaque qui soit. Après un effacement Gutmann, même un laboratoire de forensic ne récupère rien. C'est du sérieux. C'est de l'ingénierie de destruction de données."

**Détail clic :** Clic sur "Effacement sécurisé", choisir "DoD 5220.22-M (3 passes)", confirmer, observer la progression, observer l'item disparaître.

### Scène 22 — Import par glisser-déposer et scan de fichier (61:00-63:00)

**OBS :** Même scène.

**Actions détaillées :**
1. Ouvrir l'explorateur Windows à côté (ou montrer la zone de drop)
2. Glisser un fichier dans la zone d'import de la quarantaine
3. Observer la bannière de drop global apparaître ("Drop files to quarantine them")
4. Cliquer sur "Importer un fichier" dans le menu plus
5. Sélectionner un fichier .exe ou .msi de test
6. Cliquer sur "Scanner un fichier" (`/quarantine/scan-file`)
7. Taper un chemin de fichier
8. Observer le résultat : SHA256, menace (vrai/faux), taille

**Speech :**
> "Vous n'êtes pas obligé d'attendre qu'un fichier soit détecté. Vous pouvez l'importer vous-même. Glissez-déposez un fichier dans la zone dédiée, ou cliquez pour parcourir. Bouclier Réseau calcule son empreinte SHA256, et vous pouvez le scanner à la demande via l'endpoint `/quarantine/scan-file`. L'application vous dit si le fichier est connu comme menace, quelle est sa taille, son hash. C'est votre laboratoire d'analyse personnel. Vous amenez le fichier, Bouclier Réseau l'ausculte."

**Détail clic :** Glisser un fichier dans la zone de drop, observer la bannière, cliquer sur le bouton importer, sélectionner un fichier, observer l'import, cliquer sur "Scanner un fichier", taper un chemin, observer le résultat JSON.

### Scène 23 — Paramètres de la quarantaine (63:00-64:00)

**OBS :** Même scène.

**Actions détaillées :**
1. Cliquer sur le bouton "Paramètres" (SettingsPanel)
2. Modifier "Quarantaine automatique" (Switch)
3. Modifier "Taille max de quarantaine (GB)"
4. Modifier "Âge max de quarantaine (jours)"
5. Choisir la "Méthode d'effacement sécurisé" (single-pass / dod-5220 / gutmann)
6. Activer/désactiver les notifications
7. Cliquer sur "Enregistrer"

**Speech :**
> "La quarantaine est configurable. Quarantaine automatique : les menaces sont isolées sans votre intervention, ou vous examinez chaque menace avant. Taille maximale : combien de gigaoctets la quarantaine peut ocupar. Âge maximal : après combien de jours les fichiers sont considérés comme obsolètes. Et la méthode d'effacement sécurisé par défaut. Tout est sauvegardé en live via l'API de configuration. Vous changez un paramètre, c'est pris en compte immédiatement. Pas de redémarrage."

---

## 9. ALERTES & NOTIFICATIONS (64:00-69:00)

### Scène 24 — Accès à la page Alerts (64:00-65:00)

**OBS :** Scène Plein écran app.

**Actions détaillées :**
1. Cliquer sur "Alerts" dans la sidebar
2. Attendre l'URL `http://127.0.0.1:5173/alerts`
3. Observer la liste des alertes (6 alertes démo seedées)
4. Observer les filtres par sévérité (info bleu, warning orange, critical rouge)

**Speech (ton sérieux mais accessible) :**
> "Les alertes. C'est le système nerveux de Bouclier Réseau. Quand quelque chose d'anormal se produit — un scan de ports, une connexion malveillante, une mise en quarantaine — une alerte est créée. Six types : Connexion, Firewall, Quarantine, Système, Réseau, Menace. Et trois sévérités : Info (bleu), Warning (orange), Critical (rouge). Six alertes démo sont déjà présentes pour vous montrer le rendu. Chaque alerte a un type, un message, un processus source, un horodatage, et un état d'acquittement."

### Scène 25 — Filtres, acquittement, export (65:00-67:00)

**OBS :** Même scène.

**Actions détaillées :**
1. Filtrer par sévérité "critical" — observer seulement les alertes rouges
2. Filtrer par sévérité "warning" — observer les orange
3. Filtrer par sévérité "info" — observer les bleues
4. Cliquer sur "Acquitter" une alerte individuelle
5. Cliquer sur "Acquitter tout" pour marquer toutes comme lues
6. Cliquer sur "Rejeter" une alerte
7. Cliquer sur "Exporter CSV" ou "Exporter JSON"
8. Observer le téléchargement du fichier

**Speech :**
> "Filtrez par sévérité pour ne voir que ce qui compte. Acquittez une alerte individuellement pour dire 'j'ai vu, c'est géré'. Ou acquittez tout d'un coup pour faire le ménage. Rejetez une alerte si c'était une fausse alerte. Et exportez : CSV pour ouvrir dans Excel, JSON pour un traitement programmatique. Toutes les alertes sont horodatées, classées, et conservées dans l'historique. Rien n'est perdu."

**Détail clic :** Clic sur le filtre sévérité → critical, observer le filtrage, cliquer sur le bouton acquitter d'une alerte, observer le changement d'état, cliquer sur "Acquitter tout", observer toutes les alertes marquées, cliquer sur exporter CSV, observer le téléchargement.

### Scène 26 — Notifications desktop et TTS (67:00-69:00)

**OBS :** Même scène, puis basculer sur une alerte critique arrivant via WebSocket.

**Actions détaillées :**
1. Déclencher une alerte critique (via Swagger `POST` ou en créant une connexion suspecte)
2. Observer le toast en haut à droite (react-hot-toast)
3. Observer la notification desktop Windows (si permission accordée)
4. Entendre l'annonce vocale si le TTS est activé (VoiceAlertService)
5. Cliquer sur la permission de notification si demandée

**Speech :**
> "Quand une alerte critique arrive, elle ne reste pas cachée dans une page. Un toast apparaît en haut à droite de votre écran. Une notification desktop Windows s'affiche, si vous avez accordé la permission. Et si la synthèse vocale est activée — le VoiceAlertService, avec sa file de priorité (urgent d'abord, puis warning, puis info) — une voix vous annonce l'alerte. 'Connexion malveillante bloquée vers 185.220.101.4, port 443. Processus svchost.exe.' Vous n'avez pas besoin de regarder l'écran en permanence. Le bouclier vous parle."

**Humeur :** "Imaginez : vous êtes en train de regarder un film, et soudain, une voix dans vos haut-parleurs vous dit 'Alerte critique : clé USB inconnue détectée'. C'est un peu comme Jarvis, mais pour votre réseau. En moins britannique. En plus local."

---

## 10. RAPPORTS & EXPORT (69:00-75:00)

### Scène 27 — Accès à la page Reports (69:00-70:00)

**OBS :** Scène Plein écran app.

**Actions détaillées :**
1. Cliquer sur "Reports" dans la sidebar
2. Attendre l'URL `http://127.0.0.1:5173/reports`
3. Observer l'interface de génération de rapport

**Speech (ton professionnel) :**
> "Les rapports. Parce que parfois, vous avez besoin d'un document. Pour un audit, pour un client, pour vous-même, ou pour prouver à votre direction que oui, votre réseau est surveillé. Bouclier Réseau génère des rapports multi-types et multi-formats."

### Scène 28 — Génération de rapport par type (70:00-73:00)

**OBS :** Même scène.

**Actions détaillées :**
1. Choisir le type de rapport (network / security / firewall / quarantine / system)
2. Choisir le template
3. Choisir le format (JSON / CSV / HTML / PDF)
4. Définir la plage de dates (date_range from/to)
5. Sélectionner les sections à inclure
6. Cliquer sur "Générer"
7. Attendre l'appel `POST /api/reports/generate`
8. Observer le ReportSnapshot apparaître (summary KPIs, charts, tables)
9. Cliquer sur "Télécharger" dans le format choisi
10. Observer le fichier se télécharger (Blob, URL.createObjectURL)
11. Consulter l'historique des rapports générés
12. Cliquer sur un rapport précédent pour le réafficher

**Speech :**
> "Cinq types de rapports. Réseau : connexions, protocoles, top processus. Sécurité : alertes par gravité, chronologie, détails. Firewall : règles par action, hits, tableau des règles. Quarantaine : menaces par gravité, détections, fichiers isolés. Système : CPU, mémoire, disque, interfaces. Pour chaque rapport, vous choisissez le template, le format — JSON pour les développeurs, CSV pour Excel, HTML pour la lecture dans le navigateur, PDF via impression — et la plage de dates. Le backend construit un instantané complet : résumé avec KPIs, graphiques, tableaux. Vous générez, vous téléchargez, vous archivez. Et tous les rapports sont conservés dans l'historique. Vous pouvez revenir sur n'importe lequel plus tard."

**Détail clic :** Sélectionner type "sécurité", format "JSON", cliquer "Générer", attendre, cliquer "Télécharger JSON", observer le téléchargement, aller dans l'historique, cliquer sur un rapport précédent.

### Scène 29 — Export de configuration (73:00-75:00)

**OBS :** Même scène, puis basculer sur Settings ou montrer l'endpoint.

**Actions détaillées :**
1. Cliquer sur "Exporter la configuration" (GET /system/settings/export)
2. Observer le fichier JSON de configuration se télécharger
3. Montrer le contenu du fichier (monitor_interval, voice_enabled, firewall_enabled, log_level, etc.)
4. Cliquer sur "Importer la configuration" (POST /system/settings/import)
5. Sélectionner un fichier JSON de config
6. Cliquer sur "Importer"
7. Observer la configuration se mettre à jour en live

**Speech :**
> "Et cerise sur le gâteau : vous pouvez exporter toute votre configuration. Monitor interval, voix, pare-feu, niveau de log, origines CORS — tout tient dans un fichier JSON. Vous le sauvegardez, vous le déplacez sur un autre ordinateur, vous l'importez. Et Bouclier Réseau se reconfigure instantanément. C'est la portabilité de votre sécurité. Votre bouclier, votre configuration, vos règles, partout où vous allez."

---

## 11. THÈME, UX & ACCESSIBILITÉ (75:00-80:00)

### Scène 30 — Basculement de thème (75:00-77:00)

**OBS :** Scène Plein écran app, zoom sur le bouton thème.

**Actions détaillées :**
1. Cliquer sur le bouton thème (œil ouvert/fermé)
2. Observer le passage sombre → clair (transition 400ms, classe theme-transition)
3. Observer l'adaptation de toutes les cartes, graphiques, boutons, tableaux
4. Cliquer à nouveau → système
5. Observer l'adaptation selon les préférences Windows
6. Cliquer à nouveau → sombre
7. Ouvrir les raccourcis avec `?` (ShortcutsHelp)
8. Observer le panneau d'aide s'afficher
9. Tester Ctrl+F (recherche globale)
10. Tester Ctrl+K (palette de commandes)
11. Tester Esc (fermer)
12. Réduire la fenêtre pour voir la sidebar repliable (responsive mobile < 768px)
13. Observer le curseur custom (CustomCursor) se déplacer
14. Observer les skeletons au chargement d'une page
15. Observer l'EmptyState sur une route vide
16. Naviguer vers une route inconnue (`/zzz`) → redirect automatique vers `/`

**Speech (ton souriant, léger) :**
> "Le thème. Sombre par défaut, parce que c'est un outil de sécurité, et que le noir, c'est classe. Mais vous avez le choix : clair pour travailler de jour, système pour suivre votre Windows. La transition dure 400 millisecondes, douce, avec les variables CSS qui s'adaptent partout. Et les raccourcis clavier : point d'interrogation pour l'aide, Ctrl+F pour chercher, Ctrl+K pour les commandes, Échapper pour fermer. Le curseur est custom — un réticule cyberpunk qui suit votre souris sans consommer de CPU, grâce à un simple élément DOM déplacé en translate3d, composé par le GPU. L'application est responsive : sur un petit écran, la sidebar se replie. Les états sont gérés : chargement avec skeletons, état vide avec un message clair, erreur avec ErrorBoundary — si une page casse, le reste de l'application tient debout. Et si vous tapez une adresse qui n'existe pas, vous êtes redirigé automatiquement vers l'accueil. Aucune impasse."

**Détail clic :** Clic sur le bouton thème, observer la transition, cliquer `?`, observer le ShortcutsHelp, cliquer dans la barre de recherche pour tester Ctrl+F, appuyer sur Esc pour fermer, redimensionner la fenêtre pour voir la sidebar se replier, taper `/zzz` dans la barre d'adresse, observer la redirection.

### Scène 31 — Accessibilité et reduced motion (77:00-79:00)

**OBS :** Même scène.

**Actions détaillées :**
1. Ouvrir les paramètres Windows "Réduire le mouvement"
2. Activer l'option
3. Revenir sur Bouclier Réseau
4. Observer que les animations sont désactivées/raccourcies
5. Naviguer au clavier uniquement (Tab, Entrée, Échapper)
6. Observer le focus visible sur les éléments interactifs
7. Observer les roles ARIA sur la navigation et le sélecteur de langue

**Speech :**
> "L'accessibilité n'est pas un après-coup. Bouclier Réseau respecte `prefers-reduced-motion` : si vous avez demandé à Windows de réduire les animations, elles disparaissent ou s'accélèrent. Vous pouvez naviguer entièrement au clavier, avec un focus visible sur chaque élément interactif. Les rôles ARIA sont présents sur la navigation, le sélecteur de langue, le basculeur de thème. Les infobulles utilisent `aria-describedby`. Les chargeurs de squelette ont du texte réservé aux lecteurs d'écran. Un outil de sécurité doit être utilisable par tout le monde. Point."

### Scène 32 — i18n et changement de langue (79:00-80:00)

**OBS :** Même scène, zoom sur le sélecteur de langue dans la sidebar.

**Actions détaillées :**
1. Cliquer sur le sélecteur de langue (drapeaux 🇬🇧 / 🇫🇷)
2. Passer de FR à EN
3. Observer toute l'interface basculer en anglais à la volée
4. Repasser en FR
5. Observer le choix persister dans localStorage

**Speech :**
> "L'application parle français par défaut — plus de mille clés traduites. Mais l'anglais est disponible en fallback. Un clic sur le sélecteur de langue dans la sidebar, et toute l'interface bascule à la volée. Le choix est mémorisé dans votre navigateur. Vous voulez ajouter une langue ? Copiez le fichier fr.json, traduisez, enregistrez-le dans le map de ressources, ajoutez-le au sélecteur. C'est ouvert. C'est extensible."

---

## 12. PARAMÈTRES & CONFIGURATION LIVE (80:00-86:00)

### Scène 33 — Accès à la page Settings (80:00-81:00)

**OBS :** Scène Plein écran app.

**Actions détaillées :**
1. Cliquer sur "Settings" dans la sidebar
2. Attendre l'URL `http://127.0.0.1:5173/settings`
3. Observer les onglets (général, réseau, pare-feu, quarantaine, voix, apparence, journalisation, outils dev)

**Speech (ton pédagogique) :**
> "Les paramètres. Le centre de contrôle de Bouclier Réseau. Tout ce que vous pouvez régler, en live, sans redémarrer l'application. L'intervalle de monitoring, la voix de synthèse, l'apparence, le contraste, le debug, les outils développeur, la langue. Chaque changement est envoyé au backend via `PUT /api/config`, et pris en compte immédiatement."

### Scène 34 — Modification des paramètres en direct (81:00-84:00)

**OBS :** Même scène.

**Actions détaillées :**
1. Modifier l'intervalle de monitoring (2.0s → 5.0s → 10.0s)
2. Modifier le volume et le taux de la voix TTS
3. Changer le nom de la voix
4. Modifier l'apparence (thème, accent, animations compact mode)
5. Activer/désactiver le mode debug
6. Activer/désactiver les outils développeur
7. Cliquer sur "Sauvegarder"
8. Observer la mise à jour live via la notification WebSocket `config`
9. Vérifier que les valeurs ont changé dans le backend (GET /api/config)

**Speech :**
> "L'intervalle de monitoring détermine à quelle fréquence Bouclier Réseau scanne vos connexions. Deux secondes par défaut. Vous pouvez le passer à cinq, dix, trente secondes — selon que vous voulez de la réactivité ou de la discrétion. La voix TTS : taux, volume, nom de voix. Vous pouvez faire parler le bouclier plus vite, plus doucement, avec une voix différente. L'apparence : thème, couleur d'accent, animations activées ou non, mode compact. Le mode debug pour voir les logs détaillés. Les outils développeur pour les curieux. Chaque modification est appliquée en direct. Vous changez l'intervalle, et le prochain scan utilise déjà la nouvelle valeur. Pas de redémarrage. Pas d'attente."

**Détail clic :** Clic sur le champ intervalle, taper une nouvelle valeur, valider, observer le changement, cliquer sur sauvegarder, observer la notification de configuration reçue via WebSocket.

### Scène 35 — Import/export de configuration (84:00-86:00)

**OBS :** Même scène.

**Actions détaillées :**
1. Cliquer sur "Exporter la configuration"
2. Observer le téléchargement du fichier JSON
3. Ouvrir le fichier dans un éditeur de texte (Notepad) pour montrer le contenu
4. Modifier une valeur dans le fichier
5. Cliquer sur "Importer la configuration"
6. Sélectionner le fichier modifié
7. Cliquer sur "Importer" (avec merge = true)
8. Observer les valeurs se mettre à jour

**Speech :**
> "Exportez votre configuration complète en un fichier JSON. Ouvrez-le dans le bloc-notes. Modifiez une valeur. Ré-importez. Bouclier Réseau fusionne ou remplace selon votre choix. C'est votre sécurité, sous forme de fichier. Vous pouvez la versionner avec Git, la partager entre vos machines, la sauvegarder dans un coffre. La configuration n'est pas prisonnière de l'application. Elle est à vous."

---

## 13. ÉTATS VIDES, ERREURS & ROBUSTESSE (86:00-89:00)

### Scène 36 — États vides et erreurs (86:00-88:00)

**OBS :** Scène Plein écran app.

**Actions détaillées :**
1. Naviguer vers `http://127.0.0.1:5173/zzz` (route inconnue)
2. Observer la redirection automatique vers `/`
3. Provoquer une erreur (optionnel, via console ou manipulation)
4. Observer l'ErrorBoundary intercepter l'erreur
5. Observer l'Etat vide (EmptyState) sur une page sans données
6. Observer les skeletons de chargement sur une page qui se recharge

**Speech (ton rassurant) :**
> "Les erreurs arrivent. C'est inévitable en logiciel. Mais Bouclier Réseau les gère avec élégance. Une route inconnue ? Redirection automatique vers l'accueil. Une page qui plante ? ErrorBoundary intercepte l'erreur, isole le composant défaillant, et le reste de l'application continue de fonctionner. Vous ne voyez pas un écran blanc. Vous voyez un message clair, un état vide avec une explication, ou des skeletons pendant le chargement. L'application est conçue pour ne jamais vous laisser bloqué."

### Scène 37 — Robustesse du backend (88:00-89:00)

**OBS :** Scène Terminal+Nav (afficher les logs backend).

**Actions détaillées :**
1. Montrer les logs JSON rotatifs dans `logs/bouclier.log`
2. Montrer le changement de niveau de log dynamique (set_level)
3. Expliquer la gestion d'exceptions (try/except, defensive programming)

**Speech :**
> "Du côté backend, tout est journalisé. Des logs structurés en JSON, avec rotation : cinq fichiers de cinq Mo chacun. Vous pouvez changer le niveau de log à chaud, de INFO à DEBUG, sans redémarrer. Le code est écrit de façon défensive : try/except partout, timeouts sur les scans, fallback si psutil refuse l'accès, isolations d'écouteurs pour qu'un WebSocket défaillant ne fasse pas tomber tout le serveur. C'est de l'ingénierie de production, même si c'est un projet local."

---

## 14. ZOOM TECHNIQUE & COULISSES (ARCHITECTURE) (89:00-101:00)

### Scène 38 — Architecture globale (89:00-92:00)

**OBS :** Scène Split code/app (gauche : éditeur de code, droite : app en live).

**Fichiers à afficher :**
- `backend/app/main.py` (fabrique d'application, lifespan, middleware CORS)
- `backend/app/api/routes.py` (tous les endpoints)
- `backend/app/core/config.py` (Settings avec pydantic-settings)
- `backend/app/services/network_monitor.py` (boucle de monitoring)
- `backend/app/services/firewall_manager.py` (netsh advfirewall)
- `backend/app/services/quarantine_manager.py` (isolations, effacement sécurisé)
- `backend/app/services/voice_alerts.py` (TTS priority queue)
- `backend/app/services/logger_service.py` (logs JSON rotatifs)
- `frontend/src/App.tsx` (routes, layout, AnimatePresence)
- `frontend/src/context/AppContext.tsx` (réducteur d'état, 60+ actions)
- `frontend/src/context/WebSocketContext.tsx` (connexion temps réel, reconnexion)
- `frontend/src/context/ThemeContext.tsx` (thème clair/sombre/système)

**Speech (ton posé, pédagogique, technique) :**
> "Maintenant, les coulisses. L'architecture en une phrase : un backend FastAPI en Python qui parle à Windows, un frontend React en TypeScript qui affiche, et un WebSocket qui les relie en temps réel. Le backend démarre avec un lifespan qui lance le moniteur réseau, le service vocal, le logger, etoptionnellement l'icône de barre des tâches. Le moniteur tourne en boucle asynchrone, toutes les deux secondes, interroge psutil, résout les DNS en arrière-plan sans bloquer, détecte les anomalies de ports, et diffuse des mises à jour à tous les clients WebSocket connectés. Le frontend reçoit ces poussées, met à jour son état via un réducteur Redux-like, et réaffiche les composants concernés. Chaque page est isolée par un ErrorBoundary. C'est modulaire, c'est testable, c'est compréhensible."

**Détail clic :** Clic sur chaque fichier dans l'éditeur, scroller pour montrer les fonctions clés, pointer sur `lifespan`, `_scan_once`, `create_rule`, `quarantine`, `_secure_delete`, `speak`, `announce_alert`.

### Scène 39 — Réseau : psutil, DNS, bande passante, menace (92:00-95:00)

**OBS :** Même scène, focus sur `network_monitor.py`.

**Actions détaillées :**
1. Montrer la fonction `_collect_connections` (psutil.net_connections)
2. Expliquer l'identification PID → nom/chemin de processus
3. Montrer le cache DNS avec TTL (`_dns_cache`, `_dns_resolver` en tâche async séparée)
4. Montrer l'échantillonnage bande passante (`_collect_stats`, `net_io_counters`, calcul des bps)
5. Montrer la détection d'anomalie de ports (`_check_port_anomaly`, seuil 50)
6. Montrer l'évaluation de menace (`_assess_threat`, ports suspects, ports privilégiés < 1024)

**Speech :**
> "Le cœur technique, c'est le NetworkMonitor. Il utilise psutil pour lister toutes les connexions TCP et UDP actives. Pour chaque connexion, il identifie le processus propriétaire par son PID, récupère son nom et son chemin d'exécution. Le reverse DNS est fait de manière asynchrone, dans une tâche séparée, pour ne jamais bloquer le scan principal — avec un cache TTL d'une heure. La bande passante est échantillonnée à chaque scan : on compare les compteurs d'octets de psutil entre deux instants, on calcule les octets par seconde en upload et download. Et la détection de menace est rule-based : si un processus contacte plus de cinquante ports distincts, c'est une anomalie de scan. Si un processus non-système utilise un port privilégié sous 1024, c'est suspect. Si un port classique des chevaux de Troie est utilisé — 4444, 5555, 31337, 12345 — c'est marqué malveillant. Ce n'est pas de l'IA. C'est de la logique. Transparente. Auditable. Vous pouvez lire le code et comprendre exactement pourquoi une connexion est classée rouge."

**Référence technique :** "psutil.net_connections(kind='inet'), socket.gethostbyaddr avec timeout 3s, time.monotonic pour le cache, asyncio.wait_for avec timeout 10s pour éviter les blocages."

### Scène 40 — Pare-feu : netsh, conflits, persistance (95:00-97:00)

**OBS :** Même scène, focus sur `firewall_manager.py`.

**Actions détaillées :**
1. Montrer `_build_netsh_args` (construction de la commande netsh advfirewall)
2. Montrer `_apply_to_os` et `_remove_from_os` (appel subprocess)
3. Montrer `_find_conflict` (résolution de conflits même programme/port+direction)
4. Montrer `_save` / `_load` (atomic_write_json, lecture JSON)
5. Montrer `block_program`, `allow_program`, `block_port` (méthodes de convenance)

**Speech :**
> "Le pare-feu parle à Windows via `netsh advfirewall`. Quand vous créez une règle dans Bouclier Réseau, l'application construit une commande netsh avec le nom de la règle préfixé 'Bouclier-', la direction, l'action, le programme, le protocole, le port, et l'activation. Elle l'exécute, puis sauvegarde la règle dans `firewall_rules.json` avec écriture atomique — fichier temporaire puis remplacement, pour ne jamais corrompre la base si le système coupe en plein écriture. Et si vous créez une règle qui entre en conflit avec une existante — même programme, même port, même direction — Bouclier Réseau le détecte, supprime l'ancienne du Pare-feu Windows, et met la nouvelle à la place. Pas de doublons. Pas de contradictions. Une seule vérité."

### Scène 41 — Quarantaine : SHA256, effacement sécurisé, DoD et Gutmann (97:00-99:00)

**OBS :** Même scène, focus sur `quarantine_manager.py`.

**Actions détaillées :**
1. Montrer `file_sha256` (calcul de l'empreinte)
2. Montrer `shutil.move` (déplacement vers le dossier de quarantaine)
3. Montrer `_secure_delete` avec les passes (écriture aléatoire, flush, fsync, suppression)
4. Expliquer les méthodes : single-pass, DoD 5220.22-M (3 passes), Gutmann (35 passes)
5. Montrer le seed automatique des 3 items démo

**Speech :**
> "La quarantaine isole les fichiers suspects en les déplaçant dans un dossier dédié, avec leur empreinte SHA256 calculée avant le déplacement. Pour la suppression, vous avez le choix. Une suppression classique, rapide, mais récupérable par des outils de forensic. Ou un effacement sécurisé : le fichier est écrasé octet par octet avec des données aléatoires, une passe, trois passes selon le standard militaire DoD 5220.22-M, ou trente-cinq passes selon Gutmann — la méthode la plus paranoïaque qui soit. Après Gutmann, même un laboratoire avec un microscope électronique ne récupère rien. C'est de la destruction de données physique, pas logique. Et chaque fichier en quarantaine garde toute son histoire : qui l'a détecté, quand, quel processus l'a lancé, quelles connexions étaient actives. C'est un dossier d'enquête complet."

### Scène 42 — Voice, Logger, Tray (99:00-100:00)

**OBS :** Même scène, focus sur `voice_alerts.py` et `logger_service.py`.

**Actions détaillées :**
1. Montrer la `PriorityQueue` du service vocal (urgent=0, warning=1, info=2)
2. Montrer le thread worker avec `pyttsx3`
3. Montrer le `JsonFormatter` du logger (une ligne JSON par log)
4. Montrer le `RotatingFileHandler` (5 Mo × 5 fichiers)
5. Montrer `set_level` (changement de niveau à chaud)
6. Montrer `TrayService` (pystray, icône, menu contextuel)

**Speech :**
> "Le service vocal utilise une file de priorité. Les alertes critiques passent avant les avertissements, qui passent avant les informations. Un thread dédié fait parler pyttsx3 sans jamais bloquer l'événement loop de FastAPI. Le logger écrit en console pour le développeur, et en fichier JSON rotatif pour l'audit — cinq fichiers de cinq Mo, rotation automatique. Vous pouvez changer le niveau de log à chaud, de INFO à DEBUG, pour voir exactement ce que fait chaque service. Et l'icône de barre des tâches : pystray, avec un menu contextuel — ouvrir le tableau de bord, lancer un scan, mettre en pause la surveillance, ouvrir le Pare-feu Windows, voir la quarantaine, les paramètres, quitter. Votre bouclier vit dans la barre des tâches, même quand vous ne regardez pas la fenêtre."

### Scène 43 — Frontend : React Query, zustand, framer-motion, i18n (100:00-101:00)

**OBS :** Même scène, focus sur le frontend.

**Actions détaillées :**
1. Montrer `AppContext.tsx` (réducteur avec 60+ actions d'état)
2. Montrer `WebSocketContext.tsx` (connexion, reconnexion 2s, conversion backend→frontend)
3. Montrer `ThemeContext.tsx` (localStorage, matchMedia, transition 400ms)
4. Montrer `i18n/index.ts` (fr.json 1000+ clés, EN fallback)
5. Montrer les composants UI (CustomCursor, Skeleton, Reveal, AnimatedCounter, ParticleNetwork)

**Speech :**
> "Côté frontend, React Query gère le cache des requêtes HTTP avec 30 secondes de fraîcheur. Zustand garde l'état client léger. Framer-motion anime chaque transition de page, chaque apparition de carte, chaque courbe de graphique. Le curseur custom suit la souris avec translate3d, composé par le GPU, zéro re-render React par frame. i18next gère plus de mille traductions en français, anglais en fallback, tout dans localStorage. C'est une pile moderne, typée, réactive. Et tout est open source. Vous pouvez tout lire, tout modifier, tout améliorer."

---

## 15. CULTURE INGÉNIERIE, RÉFLEXIONS & SOCIÉTAL (101:00-109:00)

### Scène 44 — Pourquoi le local est une position politique (101:00-104:00)

**OBS :** Scène Cam+Écran, Dashboard en fond.

**Speech (ton réfléchi, engagé) :**
> "Laissez-moi sortir un instant du code pour parler de quelque chose de plus grand. Pourquoi faire un outil 100% local, en 2026 ? Parce que le cloud, c'est pratique, mais c'est aussi une dépendance. Vos données réseau, qui les voit ? Où sont-elles stockées ? Sous quelle juridiction ? Aux États-Unis, sous le Cloud Act ? En Irlande ? Sous quelles lois ? Bouclier Réseau répond autrement : vos données ne sortent pas de votre machine. Aucun serveur distant. Aucun abonnement. Aucun tracking. C'est de la souveraineté numérique, à l'échelle d'un seul ordinateur."
>
> "Et si on élargit ? L'Europe parle de souveraineté numérique. De cloud européen. De réduire la dépendance aux géants américains et chinois. C'est un débat de géopolitique. Mais la souveraineté commence localement. Sur votre poste. Si vous ne contrôlez pas ce qui entre et sort de votre ordinateur, vous ne contrôlez rien. Bouclier Réseau est une brique de cette souveraineté. Une brique modeste, open source, mais réelle. Vous êtes l'administrateur de votre propre réseau. Pas une multinationale. Pas un État. Vous."

**Références :** Cloud Act, souveraineté numérique européenne, RGPD, dépendance aux GAFAM, infrastructure critique.

### Scène 45 — Transhumanisme, IA et robotique (104:00-107:00)

**OBS :** Même scène, puis basculer sur la page Network pour montrer les connexions vers des services IA.

**Speech :**
> "On parle beaucoup d'intelligence artificielle aujourd'hui. De modèles de langage, de robots, de transhumanisme — l'idée d'augmenter l'humain par la technologie. Mais une IA, ça a besoin de données. Ça a besoin de réseau. Ça appelle des serveurs, ça télécharge des mises à jour, ça envoie des requêtes. Si vous construisez un implant neuronal, un exosquelette, un assistant personnel connecté, vous créez des connexions réseau. Et chaque connexion est une porte d'entrée potentielle."
>
> "Bouclier Réseau n'est pas un outil d'IA. Mais c'est un outil pour l'ère de l'IA. Quand votre ordinateur parle à un modèle de langage, quand votre robot aspirateur cartographie votre salon et envoie les données quelque part, quand votre voiture connectée appelle son constructeur — vous voulez le savoir. Vous voulez voir chaque paquet, chaque processus, chaque destination. Le transhumanisme sans transparence, c'est de la science-fiction dystopique. Avec des outils comme celui-ci, vous gardez l'œil sur ce que la technologie fait de vous, et avec vous. Pas contre vous. Vous êtes le sujet, pas l'objet."

**Références :** IA générative, LLM, objets connectés (IoT), transhumanisme, exosquelettes, implants, vie privée, éthique de l'IA.

### Scène 46 — Culture ingénierie et capacité d'analyse (107:00-109:00)

**OBS :** Scène Split code/app.

**Speech :**
> "Derrière cette application, il y a des choix. Utiliser FastAPI plutôt que Django, pour l'asynchrone et la documentation automatique. Choisir React Query pour le cache, zustand pour l'état léger, framer-motion pour le mouvement. Écrire des logs structurés en JSON. Utiliser l'écriture atomique pour ne jamais corrompre les données. Gérer les erreurs avec des ErrorBoundary. Respecter l'accessibilité. Chaque choix est une décision d'ingénierie. Un compromis entre performance, lisibilité, maintenabilité, et sécurité."
>
> "Je ne suis pas une entreprise. Je suis un développeur. Et cette application est la preuve qu'une seule personne, avec du temps, de la rigueur et de la curiosité, peut construire un outil de sécurité complet. Du backend au frontend, du Pare-feu Windows à l'interface utilisateur, de la synthèse vocale à l'effacement sécurisé Gutmann. Tout est là. Tout est documenté. Tout est ouvert. C'est ma culture d'ingénieur : comprendre chaque couche, expliquer chaque décision, et partager le code pour que d'autres puissent l'améliorer."

---

## 16. ROADMAP, AMÉLIORATIONS & "CARTE BLANCHE" (109:00-115:00)

### Scène 47 — État de la roadmap (109:00-111:00)

**OBS :** Scène Plein écran, montrer le fichier ROADMAP.md ou l'afficher à l'écran.

**Actions détaillées :**
1. Ouvrir le fichier `ROADMAP.md` dans un éditeur de texte
2. Montrer les phases 1 à 7 avec leurs pourcentages
3. Expliquer le statut global (58%)
4. Montrer les dépendances transverses entre phases

**Speech :**
> "Où en est-on ? La roadmap est à 58%. La phase 1, les fondations, est à 100%. La phase 2, les fonctionnalités cœur, est à 75%. La phase 3, alertes et notifications, à 60%. La phase 4, rapports, à 40%. La phase 5, configuration, à 55%. La phase 6, performance et UX, à 45%. La phase 7, déploiement et packaging, à 30%. Chaque phase dépend de la précédente. L'authentification, par exemple, est bloquante pour l'API publique, l'intégration SIEM, et le partage collaboratif. C'est une chaîne. On construit solide, étape par étape."

### Scène 48 — Améliorations possibles et fonctionnalités futures (111:00-114:00)

**OBS :** Même scène.

**Speech :**
> "Qu'est-ce qui vient ensuite ? La géolocalisation IP avec une base GeoIP locale, pour savoir vraiment d'où viennent les connexions. La capture de paquets brute avec WinPcap, pour voir le contenu des paquets, pas juste les métadonnées. La détection d'intrusion par IA/ML, pour repérer des comportements anormaux sans règle prédéfinie. L'authentification avec mot de passe et 2FA, pour protéger l'accès à Bouclier Réseau lui-même. Un installateur MSI, une signature de code, une mise à jour automatique. Un conteneur Docker. Un service Windows pour tourner en arrière-plan. Un mode kiosk pour un mur de contrôle SOC. L'export STIX/TAXII pour partager les menaces avec d'autres outils de sécurité."
>
> "Et puis, il y a la 'carte blanche' — des idées créatives, non planifiées, mais excitantes. Un tableau de bord 3D en WebGL avec une topologie réseau en temps réel. Un mode 'hacker' avec des effets Matrix. Un assistant IA intégré, un chatbot de sécurité qui répond à vos questions sur vos connexions. Un mode jeu avec gamification — des points pour chaque menace bloquée. Un mode nuit cyberpunk encore plus poussé. L'imagination est la seule limite."

### Scène 49 — Applications possibles et utiles (114:00-115:00)

**OBS :** Cam+Écran.

**Speech :**
> "À quoi ça sert, concrètement ? À un particulier qui veut savoir si son ordinateur appelle des serveurs inconnus la nuit. À un freelance qui veut protéger son machine de travail. À une petite entreprise qui veut surveiller son réseau sans budget pour un SIEM coûteux. À un étudiant en cybersécurité qui veut apprendre comment le réseau fonctionne. À un administrateur système qui veut un outil léger et open source. À un journaliste qui veut vérifier si son ordinateur communique avec des serveurs étrangers. À un militant qui veut protéger ses communications. Bouclier Réseau est un couteau suisse du réseau local. Simple, puissant, gratuit, et ouvert."

---

## 17. CONCLUSION PERCUTANTE (115:00-119:00)

### Scène 50 — Récapitulatif et appel à l'engagement (115:00-118:00)

**OBS :** Scène Cam+Écran, Dashboard en fond, curseur sur le logo.

**Speech (ton chaleureux, sourire, regard caméra) :**
> "Nous avons fait le tour. Du lancement à la conclusion. Du Dashboard au Pare-feu, de la Quarantaine aux Rapports, des coulisses techniques aux réflexions sur la société et l'IA. Bouclier Réseau, c'est votre réseau, vos données, votre machine. 100% local. 100% sous votre contrôle. Open source, licence MIT, fait par une personne, pour toutes les personnes qui veulent reprendre le pouvoir sur leur ordinateur."
>
> "Si cette vidéo vous a plu, likez-la. Dites-moi en commentaire quelle fonctionnalité vous voulez voir ensuite. Abonnez-vous pour ne pas rater la suite. Le code est sur GitHub, le lien est en description. Clonez-le, testez-le, améliorez-le, faites des pull requests. C'est votre bouclier aussi. Merci d'avoir regardé. À très vite pour la prochaine vidéo."

**B-roll suggéré :** Logo Bouclier Réseau, URL GitHub, bouton s'abonner, icône like, zone commentaires.

### Scène 51 — Outro technique (118:00-119:00)

**OBS :** Écran noir avec texte.

**Texte à l'écran :**
- Bouclier Réseau v1.1.1
- Xavier / Brainfeed-1996
- Licence MIT
- GitHub : https://github.com/Brainfeed-1996/bouclier-reseau
- Backend : http://127.0.0.1:8000/docs
- Frontend : http://127.0.0.1:5173

**Speech (voix off, calme) :**
> "Bouclier Réseau. Votre réseau. Votre bouclier. Local. Ouvert. À vous."

---

## 18. AIDE-MÉMOIRE RAPIDE (POUR LE TOURNAGE)

### Clics clés à ne pas oublier
1. "Analyser maintenant" (Dashboard)  
2. Filtres Network (recherche, protocole, état, direction, menace)  
3. Tri par colonne sur le tableau des connexions  
4. Création de règle Firewall (6 étapes assistant)  
5. Blocage IP manuel `192.168.1.100`  
6. Auto-bloquer toutes les menaces  
7. Restauration quarantaine (origin + custom)  
8. Effacement sécurisé DoD 5220.22-M  
9. Import glisser-déposer quarantaine  
10. Scan fichier `/quarantine/scan-file`  
11. Acquitter / rejeter / exporter alertes  
12. Génération rapport JSON/CSV/HTML  
13. Bascule thème sombre/clair/système  
14. Raccourcis `?`, Ctrl+F, Ctrl+K, Esc  
15. Changement de langue FR/EN  
16. Export/import configuration  
17. Redirection route inconnue `/zzz` → `/`

### Données de test
- IP de test : `192.168.1.100`
- 3 items démo en quarantaine : invoice_2026.exe (trojan, critical), update_patch.msi (suspicious, medium), keygen_setup.bat (keylogger, low)
- 6 alertes démo seedées (threat critical, network warning, firewall warning, quarantine critical, connection info, system info)
- Processus visibles : chrome.exe, firefox.exe, msedge.exe, outlook.exe, steam.exe, discord.exe, spotify.exe, code.exe, python.exe, node.exe, slack.exe, dns.exe

### Vigilance technique
- Ports 8000 et 5173 libres  
- Backend lancé en administrateur (nécessaire pour firewall, quarantaine, effacement sécurisé, psutil raw)  
- Permission notifications desktop si demandée  
- Mode présentation Windows (notifications OS désactivées)  
- `http://127.0.0.1:8000/api/health` répond 200 avant de commencer  
- WebSocket connecté (pas de code 4008 — origine localhost:5173 autorisée)

### Scènes OBS
- **Cam+Écran** : intro, conclusion, réflexions sociétales  
- **Plein écran app** : démo page par page  
- **Split code/app** : zoom technique, architecture  
- **Terminal+Nav** : lancement, Swagger, logs backend  
- **Macro** : transitions, zoom curseur

### Notes pour l'éditeur
- **B-roll :** captures de chaque page, mouvements souris sur filtres, bascule thème, terminal, Swagger, logs  
- **Musique :** tech/cyberpunk discrète en fond (-18 dB)  
- **Effets sonores :** bip pour alertes, clic pour interactions, whoosh pour transitions  
- **Sous-titres :** termes techniques en français avec équivalents anglais entre parenthèses  
- **Chapitres YouTube :** utiliser les timestamps de la table des matières  
- **Miniature :** logo bouclier + "100% local" + "FastAPI + React" + "2 heures de démonstration complète"

---

## 📊 ESTIMATIONS DE DURÉE — DÉTAIL

| Segment | Heure début | Heure fin | Durée |
|---------|-------------|-----------|-------|
| 0. Fiche d'identité & pré-vol | 0:00 | 8:00 | 8 min |
| 1. Plan narratif | 8:00 | 11:00 | 3 min |
| 2. Introduction cold open | 11:00 | 14:00 | 3 min |
| 3. Lancement & installation | 14:00 | 20:00 | 6 min |
| 4. Dashboard | 20:00 | 28:00 | 8 min |
| 5. Surveillance réseau | 28:00 | 38:00 | 10 min |
| 6. Interfaces & processus | 38:00 | 44:00 | 6 min |
| 7. Pare-feu | 44:00 | 54:00 | 10 min |
| 8. Quarantaine | 54:00 | 64:00 | 10 min |
| 9. Alertes & notifications | 64:00 | 69:00 | 5 min |
| 10. Rapports & export | 69:00 | 75:00 | 6 min |
| 11. Thème, UX & accessibilité | 75:00 | 80:00 | 5 min |
| 12. Paramètres & config live | 80:00 | 86:00 | 6 min |
| 13. États vides & robustesse | 86:00 | 89:00 | 3 min |
| 14. Zoom technique & coulisses | 89:00 | 101:00 | 12 min |
| 15. Culture ingénierie & sociétal | 101:00 | 109:00 | 8 min |
| 16. Roadmap & carte blanche | 109:00 | 115:00 | 6 min |
| 17. Conclusion | 115:00 | 119:00 | 4 min |
| 18. Aide-mémoire (non filmé) | — | — | — |
| **TOTAL ESTIMÉ** | **0:00** | **~119:00** | **~2 heures** |

Avec les retakes, les temps de chargement, les explications improvisées et les B-roll, prévoyez **2h30 à 3h de contenu brut** pour un montage final d'environ **2h00 à 2h15**.

---

## 🎬 FIN DU SCRIPT

*Fichier : `script_complet.md` — Bouclier Réseau v1.1.1 — Script YouTube ultra-détaillé en français — Durée cible : ~2 heures — Pour Xavier / Brainfeed-1996*

> "Votre réseau est une boîte noire. Aujourd'hui, on l'ouvre."
