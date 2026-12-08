# 🎬 SCRIPT YOUTUBE — BOUCLIER RÉSEAU : CONDUCTEUR INTÉGRAL DE TOURNAGE (VERSION ULTRA-DÉTAILLÉE)

> **Fichier :** `Script_Youtube_Bouclier_Réseau.md`
> **Application :** Bouclier Réseau v1.1.1 — monitoring & sécurité réseau 100% locale
> **Backend :** FastAPI `http://127.0.0.1:8000` (Swagger : `/docs`, Redoc : `/redoc`)
> **Frontend :** React/TS/Vite `http://127.0.0.1:5173`
> **Enregistrement :** OBS Studio (scènes : Cam+Écran, Plein écran app, Split code/app, Terminal+Nav, Macro)
> **Durée totale estimée : 45 à 55 minutes** (vidéo la plus longue et détaillée possible)
> **Langue :** Français intégral
> **Thème par défaut :** sombre (cyberpunk)
> **Auteur du script :** généré pour Xavier / Brainfeed-1996

---

## 0. FICHE D'IDENTITÉ & PRÉ-VOL (0:00)

### 0.1 Identité de l'application
- **Nom :** Bouclier Réseau (Network Shield)
- **Version :** 1.1.1
- **Licence :** MIT — auteur Xavier / Brainfeed-1996
- **Plateforme :** Windows (admin recommandé), 100% local, aucune donnée envoyée vers un cloud
- **Stack backend :** FastAPI 0.115.6, Uvicorn 0.34.0, Pydantic 2.10.4, psutil 6.1.1, pywin32 308, pyttsx3 2.98, watchdog 6.0.0, aiofiles 24.1.0, websockets 14.1, python-multipart 0.0.20
- **Stack frontend :** React 18, Vite 5, TypeScript 5.2, Tailwind 3.4, React Router 6, @tanstack/react-query 5, zustand 4, Recharts, Framer Motion 11, i18next/react-i18next, axios, react-hot-toast
- **Temps réel :** WebSocket `/api/ws` (broadcasts `snapshot` / `update` / `alert` / `ping` / `pong` / `config`), reconnexion auto avec backoff 2s, origine validée vs CORS (close code 4008 si mismatch)
- **Persistance :** JSON atomique (`atomic_write_json` : fichier temp → replace) dans `data/` (`firewall_rules.json`, `quarantine.json`, `history_db`)
- **Services backend (singletons) :** NetworkMonitor, FirewallManager, QuarantineManager, VoiceAlertService, LoggerService, TrayService
- **Thème :** clair / sombre / système, transition 400ms, CSS variables + ThemeContext
- **i18n :** FR par défaut (1000+ clés), EN fallback, localStorage
- **UX :** curseur custom (CustomCursor), raccourcis (`?`, Ctrl+F, Ctrl+K, Esc), ShortcutsHelp, ErrorBoundary par route, animations Framer Motion, reduced motion (prefers-reduced-motion), responsive mobile (sidebar repliable), skeletons, EmptyState, toast
- **Accessibilité :** ARIA, clavier, reduced motion

### 0.2 Routes frontend (App.tsx)
| Route | Page | Rôle |
|-------|------|------|
| `/` | Dashboard | Vue d'ensemble |
| `/network` | Network | Surveillance connexions |
| `/interfaces` | Interfaces | Interfaces réseau + processus |
| `/firewall` | Firewall | Règles + blocage IP |
| `/quarantine` | Quarantine | Isolation fichiers |
| `/alerts` | Alerts | Alertes temps réel |
| `/reports` | Reports | Génération/export |
| `/settings` | Settings | Configuration |
| `*` | NotFound → redirect `/` | 404 |

### 0.3 Modèles de données (backend/app/models)
- **Alert** : `id`, `type`, `severity` (info/warning/critical), `message`, `process_name`, `timestamp`, `acknowledged`
- **AppConfig** : `monitor_interval` (2.0s), `bandwidth_window` (30), `port_scan_threshold` (50), `dns_cache_ttl` (3600), voice/firewall/log settings
- **BlockedIP** : `ip_address`, `reason`, `blocked_at`, `expires_at`, `is_active`, `source` (manual/auto), `direction`, `rule_id`, `threat_level`, `process_name`
- **FirewallRule** : `id`, `name`, `action` (block/allow), `direction` (inbound/outbound/both), `program_path`, `protocol` (TCP/UDP/ICMP/ANY), `port`, `enabled`, `created_at`
- **NetworkConnection** : `pid`, `process_name`, `protocol`, `local/remote_addr/port`, `state`, `direction`, `bytes_sent/received`, `threat_level` (clean/suspicious/malicious), `last_activity`
- **QuarantineItem** : `id`, `original/quarantine_path`, `file_name`, `file_hash`/`sha256`, `threat_type`, `threat_name`, `severity`, `detected_at`, `quarantined_at`, `restored`, `can_restore`, `scan_results`
- **ReportConfig** : `type` (network/security/firewall/quarantine/system), `template`, `format`, `title`, `date_range`, `sections`, `schedule`
- **ReportSnapshot** : `summary` (KPIs), `charts` (multi-types), `tables`
- **SystemStats** : `bytes_sent/recv`, `packets_sent/recv`, `connections`, `bandwidth_up/down_bps`, `timestamp`

### 0.4 Endpoints API (préfixe `/api`)
**Santé & système :** `GET /health`, `GET /system/health` (CPU/mémoire/disque/uptime), `GET /system/processes`, `GET /system/dns-cache`, `GET /stats/interfaces`
**Connexions :** `GET /connections`, `GET /connections/history` (paginé)
**Firewall :** `GET/POST /firewall/rules`, `DELETE /firewall/rules/{rule_id}`, `POST /firewall/block-ip`, `POST /firewall/unblock-ip`, `POST /firewall/auto-block-threats`, `GET /firewall/block-list`, `DELETE /firewall/block-list/{ip}`
**Quarantaine :** `GET /quarantine`, `POST /quarantine/restore`, `DELETE /quarantine/{item_id}` (?secure), `POST /quarantine/scan-file`
**Alertes :** `GET /alerts` (filtres severity/acknowledged/limit), `POST /alerts/acknowledge`, `GET /alerts/history`
**Stats :** `GET /stats`, `GET /stats/bandwidth`, `GET /stats/summary`
**Config :** `GET/PUT /config`
**Scan :** `POST /scan`
**WebSocket :** `WS /ws`
**Rapports :** `POST /reports/generate`, `GET /reports/export`, `GET /reports`, `GET /reports/{report_id}`
**Settings :** `GET /system/settings/export`, `POST /system/settings/import`
**Docs :** `/docs` (Swagger), `/redoc`

### 0.5 Services backend (détail)
1. **NetworkMonitor** (singleton) — boucle toutes les `monitor_interval` (2s), `psutil.net_connections()`, identification PID→nom/chemin, reverse DNS avec cache TTL, échantillonnage bande passante + comptage par connexion, détection anomalies de ports (seuil), évaluation de menace (ports suspects, non-système sur ports privilégiés), émission d'alertes, pattern listener pour WebSocket
2. **FirewallManager** (singleton) — JSON DB, interaction OS `netsh advfirewall` (Windows uniquement), `list_rules/create_rule/delete_rule/block_program/allow_program/block_port/sync_from_os`, résolution de conflits même programme/port+direction
3. **QuarantineManager** (singleton) — JSON DB, `shutil.move` async via thread pool, suppression sécurisée multi-passes, `list_items/quarantine/restore/delete_permanently`, seed auto de 3 items démo au premier lancement, déduction `threat_type`/`severity` depuis la raison
4. **VoiceAlertService** (singleton) — file de priorité (urgent>warning>info) en thread dédié, moteur pyttsx3, rate/volume/voice configurables, `speak`, `announce_alert`
5. **LoggerService** (singleton) — console (humain) + fichier JSON rotatif (`logs/bouclier.log`, 5MB×5), `JsonFormatter`, log structuré des alertes, changement de niveau dynamique, writer de rapports
6. **TrayService** (optionnel, pystray+Pillow) — icône barre des tâches, menu contextuel (Show Dashboard, Scan Now, Pause/Resume Monitoring, Open Firewall, View Quarantine, Settings, Exit), notifications toast Windows, lifecycle dans lifespan FastAPI

### 0.6 Configuration (env, préfixe `BOUCLIER_`, `.env` optionnel)
App : `APP_NAME`, `APP_VERSION`, `API_PREFIX` (`/api`), `DEBUG`, `HOST`, `PORT`, `RELOAD`, `CORS_ORIGINS`, `DATA_DIR`, `LOG_DIR`, `QUARANTINE_DIR`, `HISTORY_DB`, `MONITOR_INTERVAL`, `HISTORY_LIMIT`, `BANDWIDTH_WINDOW`, `DNS_CACHE_TTL`, `PORT_SCAN_THRESHOLD`, `LOG_LEVEL`, `LOG_MAX_BYTES`, `LOG_BACKUP_COUNT`, `VOICE_ENABLED/RATE/VOLUME/NAME`, `FIREWALL_ENABLED`, `REQUIRE_ADMIN`, `TRAY_ENABLED`, `DASHBOARD_URL`. Config runtime lisible/éditable via `GET/PUT /api/config`. Frontend (Vite `VITE_`) : `VITE_WS_URL` (défaut ws://localhost:8000/api/ws), `VITE_API_URL`.

### 0.7 Checklist pré-vol (5 min avant REC)
- [ ] Backend lancé, logs "startup complete" visibles
- [ ] Frontend chargé sans erreur console (F12)
- [ ] Ports 8000 et 5173 libres
- [ ] Mode sombre actif par défaut
- [ ] Notifications OS désactivées (mode présentation)
- [ ] Scènes OBS prêtes et testées
- [ ] Micro testé, niveau OK, pas de souffle
- [ ] Test à blanc 2 min effectué
- [ ] Données de test prêtes : IP `192.168.1.100`, fichier démo en quarantaine (3 items seed)
- [ ] Navigateur en plein écran, zoom 100%, barre d'onglets masquée si possible
- [ ] Curseur custom activé (vérifier qu'il s'affiche)
- [ ] Backend lancé en administrateur (pour firewall/quarantaine/effacement sécurisé)
- [ ] `http://127.0.0.1:8000/api/health` répond 200
- [ ] `/api/connections` retourne des connexions (non zéro)
- [ ] `/api/stats` affiche `bandwidth_up_bps` et `bandwidth_down_bps` non nuls
- [ ] `/api/stats/bandwidth` retourne des samples avec timestamps valides

### 0.8 Commandes de lancement (à montrer à l'écran)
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
**Accès :** App `http://127.0.0.1:5173` | API `http://127.0.0.1:8000` | Swagger `http://127.0.0.1:8000/docs`

### 0.9 Raccourcis clavier à démontrer
- `?` → ouvre ShortcutsHelp
- `Ctrl+F` → recherche globale
- `Ctrl+K` → palette de commandes
- `Esc` → fermer modales/panneaux

---

## 1. PLAN NARRATIF (durée 45-55 min)

Fil rouge : **problème (réseau opaque) → solution (Bouclier Réseau) → démo complète page par page → zoom technique coulisses → conclusion → engagement**.
Progression : vue d'ensemble → détails → coulisses → appel à l'engagement.
Arc émotionnel : grave/curieux (intro) → accéléré/enthousiaste (démo) → posé/pédagogique (technique) → chaleureux (conclusion).

---

## 2. INTRODUCTION MÉMORABLE (0:00-1:30)

**Scène 1 — Cold open**
- OBS : Cam+Écran, navigateur sur Dashboard (déjà chargé), curseur sur cartes stats.
- Actions : ouvrir `http://127.0.0.1:5173`, attendre chargement complet (skeletons disparaissent), curseur lentement sur cartes stats.
- Speech : `[ton grave, posé, regard caméra]` "Votre réseau est une boîte noire. Des centaines de connexions, des dizaines de processus, et vous ne voyez rien. Aujourd'hui, on l'ouvre. Bouclier Réseau : 100% local, 100% sous votre contrôle. Je vous montre tout, de A à Z, sans rien cacher. C'est parti."
- B-roll : zoom léger sur cartes stats, particules en fond.
- Plan B : si chargement lent, attendre 3s en silence puis reprendre.

---

## 3. DÉMO PAS-À-PAS EXHAUSTIVE

### 3.0 Lancement & installation (1:30-4:00) — Scène 1b
- OBS : Terminal+Nav (split terminal haut, app bas) puis Plein écran app.
- Actions : montrer terminal backend lancé (`uvicorn ... startup complete`), puis frontend (`npm run dev`), ouvrir `http://127.0.0.1:5173`, pointer Swagger `http://127.0.0.1:8000/docs`.
- Speech : `[ton pédagogique]` "Deux serveurs : backend FastAPI sur le port 8000, frontend React/Vite sur le 5173. Tout en local. L'API est documentée automatiquement sur `/docs` — on y reviendra. Aucun cloud, aucune donnée qui sort."
- Détail clic : taper l'URL, Entrée, attendre le Dashboard.

### 3.1 Dashboard (4:00-7:30) — Scène 2
- OBS : Plein écran app, zoom léger sur cartes.
- Actions : pointer Total connexions (AnimatedCounter), Connexions actives, Bande passante up/down, Alertes, Quarantaine, Blocages actifs ; attendre remplissage graphique bande passante ; cliquer "Analyser maintenant" ; observer donut protocoles ; observer top processus par bande passante ; observer flux d'activité récent.
- Speech : `[ton curieux]` "Le Dashboard est le cœur. Six cartes de stats en temps réel : total connexions, actives, bloquées, alertes, quarantaine, blocages. Le graphique de bande passante montante/descendante se remplit en direct via WebSocket, toutes les 30s côté historique. Le donut montre la répartition TCP/UDP/ICMP. Le top processus affiche qui consomme le plus, avec code couleur : vert sûr, orange suspect, rouge malveillant. En bas, le flux d'activité chronologique."
- Plan B : si vide, rafraîchir ; si lent, attendre 3s.
- Clic détaillé : clic gauche sur "Analyser maintenant", attendre toast de confirmation, observer mise à jour des compteurs.

### 3.2 Surveillance réseau (7:30-12:00) — Scène 3
- OBS : Plein écran app.
- Actions : cliquer sidebar "Network" (`/network`) ; observer tableau (ConnectionCard/Table) ; tester filtre recherche textuelle (processus/IP) ; filtre protocole (TCP/UDP) ; filtre état (ESTABLISHED/LISTEN) ; filtre direction (inbound/outbound) ; filtre menace (clean/suspicious/malicious) ; sélectionner plusieurs connexions (checkbox) ; ouvrir DropdownMenu par ligne ; afficher colonnes (processus, PID, local, distant, ports, protocole, état, direction, menace, bytes envoyés/reçus, dernière activité).
- Speech : `[accélérer]` "Toutes les connexions live, attribuées à leur processus propriétaire avec PID. Filtrables par texte, protocole, état, direction, niveau de menace. Sélection multiple pour actions en masse. Sous le capot : polling psutil + WebSocket, tableau optimisé. Chaque ligne est interactive."
- Plan B : si tableau vide, déclencher `/scan` manuel.
- Détail clic : cliquer dans la barre de recherche, taper "chrome", observer filtrage ; effacer ; cliquer dropdown protocole → TCP ; observer.

### 3.3 Interfaces & processus (12:00-15:00) — Scène 4
- OBS : Plein écran app.
- Actions : cliquer sidebar "Interfaces" (`/interfaces`) ; observer cartes interfaces (Ethernet, Wi-Fi, Bluetooth, Loopback) avec MAC, IPv4/IPv6, bytes envoyés/reçus, paquets, état ; scroller vers ProcessMonitor ; observer tableau processus (CPU, RAM, connexions actives, threads, statut running/sleeping/zombie, menace) ; tester recherche processus par nom ; trier par colonne (clic en-tête) ; cliquer "Rafraîchir" ; HealthMonitor (CPU/mémoire/disque/uptime).
- Speech : `[ton pédagogique]` "Deux vues complémentaires. Interfaces : MAC, IP v4/v6, I/O, état actif/inactif. Processus : CPU, RAM, connexions, threads, statut, menace associée, recherche et tri. HealthMonitor donne la santé système. Tout en temps réel."
- Plan B : si processus lents à charger, attendre 2s.

### 3.4 Firewall (15:00-19:00) — Scène 5
- OBS : Plein écran app.
- Actions : cliquer sidebar "Firewall" (`/firewall`) ; observer RuleList ; cliquer "Nouvelle règle" ; remplir nom, action (allow/block/monitor), direction (inbound/outbound/both), protocole (TCP/UDP/ICMP/ANY), port, programme cible, profil (domain/private/public/all) ; créer ; observer IPBlocker ; bloquer IP manuellement (`192.168.1.100`, raison) ; cliquer "Auto-bloquer toutes les menaces" ; observer IPBlockList se remplir (raison, date, manuel/auto) ; débloquer une IP individuellement ; débloquer tout ; supprimer une règle.
- Speech : `[poser la voix]` "Pare-feu intelligent. Règles granulaires : action, direction, protocole, port, programme, profil réseau. Blocage d'IP manuel et auto-blocage de toutes les menaces détectées. Liste des IP bloquées avec raison et date. Tout passe par netsh advfirewall côté Windows — admin requis."
- Plan B : si admin manquant, montrer message et expliquer.
- Détail clic : clic sur "Auto-bloquer toutes les menaces", attendre toast, observer nouvelle entrée dans IPBlockList avec source=auto.

### 3.5 Quarantaine (19:00-23:30) — Scène 6
- OBS : Plein écran app.
- Actions : cliquer sidebar "Quarantine" (`/quarantine`) ; observer 3 items démo seedés ; ouvrir détails d'un fichier (nom, extension, icône, chemin original/quarantaine, taille, type de menace virus/trojan/ransomware/spyware, sévérité critique/élevée/moyenne/faible, processus à l'origine, hash SHA256, date détection/quarantaine, connexions liées) ; copier hash SHA256 ; copier chemin ; "Voir sur VirusTotal" ; tester restauration (vers origine) ; restauration vers emplacement personnalisé ; suppression définitive ; effacement sécurisé (single-pass, DoD 5220.22-M, Gutmann) ; importer un fichier par glisser-déposer dans la zone dédiée ; scanner un fichier (`/quarantine/scan-file`).
- Speech : `[ton sérieux]` "La quarantaine : coffre-fort des fichiers suspects. Isolation complète, métadonnées, empreinte SHA256, processus et connexions liés. Restauration vers origine ou emplacement choisi, suppression, effacement sécurisé DoD 5220.22-M ou Gutmann — écrasement physique multi-passes. Import par drag-and-drop et scan à la demande."
- Plan B : si privilèges insuffisants, expliquer.
- Détail clic : clic droit/long sur item → menu ; clic "Effacement sécurisé" → choisir méthode DoD → confirmer → observer progression.

### 3.6 Alertes (23:30-26:00) — Scène 7
- OBS : Plein écran app.
- Actions : cliquer sidebar "Alerts" (`/alerts`) ; observer liste classée par type (Connexion, Firewall, Quarantine, Système, Réseau, Menace) ; filtrer par sévérité (info bleu / warning orange / critical rouge) ; acquitter une alerte ; rejeter ; "Acquitter tout" ; exporter CSV/JSON ; déclencher une alerte (nouvelle connexion suspecte) pour voir toast en haut à droite + notification desktop ; permission desktop si demandée.
- Speech : "Alertes poussées par WebSocket en temps réel. Types et sévérités. Acquittement individuel ou global, rejet, export CSV/JSON. Toasts et notifications desktop pour les critiques. Le VoiceAlertService peut annoncer les alertes par synthèse vocale."
- Plan B : si aucune alerte, créer une règle firewall pour en générer une.

### 3.7 Rapports & export (26:00-28:30) — Scène 8
- OBS : Plein écran app.
- Actions : cliquer sidebar "Reports" (`/reports`) ; choisir type (sécurité, trafic, menaces) ; générer ; observer ReportSnapshot (summary KPIs, charts, tables) ; télécharger JSON/CSV/HTML ; consulter historique ; exporter settings (`/system/settings/export`).
- Speech : "Rapports multi-types et multi-formats. JSON pour le programmatique, CSV pour Excel, HTML pour lecture navigateur. Horodatés, conservés dans l'historique. Export complet de la configuration possible."
- Plan B : si génération lente, attendre 3s.

### 3.8 Thème & UX (28:30-31:30) — Scène 9
- OBS : Plein écran app, zoom sur bouton thème.
- Actions : basculer Sombre → Clair → Système → Sombre via bouton thème (transition 400ms) ; observer adaptation cartes/graphiques/boutons/tableaux ; tester raccourci `?` (ShortcutsHelp) ; Ctrl+F (recherche globale) ; Ctrl+K (palette) ; Esc (fermer) ; réduire fenêtre pour voir sidebar repliable (responsive mobile) ; observer curseur custom ; observer skeletons au chargement ; observer EmptyState sur route vide ; naviguer route inconnue → redirect `/`.
- Speech : `[sourire]` "Thème dual avec transition animée, trois modes dont système. Raccourcis clavier, curseur custom, reduced motion respecté, responsive mobile. États vides, chargement, erreur et confirmation gérés. ErrorBoundary par route : si une page casse, le reste tient."
- Plan B : si raccourci ne répond pas, cliquer l'icône aide.

### 3.9 Paramètres (31:30-34:00) — Scène 10
- OBS : Plein écran app.
- Actions : cliquer sidebar "Settings" (`/settings`) ; modifier intervalle monitoring ; volume/rate/nom voix ; apparence ; contraste ; debug ; outils dev ; sauvegarder ; observer mise à jour live via `/config` ; importer config (`/system/settings/import`) ; changer langue EN/FR via LanguageSwitcher.
- Speech : "Paramètres fins : monitoring, voix (TTS), apparence, contraste, debug, outils développeur. Mise à jour live sans redémarrage. Import/export de config. i18n FR/EN."
- Plan B : si erreur de sauvegarde, montrer toast d'erreur.

### 3.10 États vides/erreurs (34:00-35:30) — Scène 11
- OBS : Plein écran app.
- Actions : naviguer `http://127.0.0.1:5173/zzz` → redirect `/` ; provoquer erreur (optionnel) → ErrorBoundary ; observer EmptyState, Skeleton.
- Speech : "Gestion robuste des états : vide, chargement, erreur, confirmation. Redirection automatique des routes inconnues."

---

## 4. ZOOM TECHNIQUE & COULISSES (35:30-46:00)

- OBS : Split code/app (gauche code, droite app) puis Terminal+Nav.
- Architecture : backend FastAPI/uvicorn, frontend React/Vite, WebSocket temps réel, i18n.
- Bande passante réelle via psutil (échantillonnage + historique 30s).
- Quarantaine : hash SHA256, métadonnées JSON, effacement sécurisé multi-passes.
- Firewall : netsh advfirewall, règles JSON atomiques, résolution de conflits.
- Thème : ThemeContext + CSS variables, transition 400ms.
- Robustesse : ErrorBoundary par route, reduced motion, responsive, raccourcis, i18n.
- 100% local, pas de cloud, données chez vous.
- Services singletons, listener pattern pour WebSocket, async + thread pool pour ops bloquantes.
- Logging structuré JSON rotatif.
- Tray service (optionnel) avec menu contextuel et notifications Windows.
- TTS (pyttsx3) file de priorité.
- DNS cache TTL, détection anomalies de ports (seuil).
- Évaluation de menace rule-based (ports suspects, non-système sur ports privilégiés).
- Build : PyInstaller one-file (bouclier.spec), scripts install.ps1/build_exe.ps1.
- Roadmap : phases 1-7 (~58% complété), idées "Carte Blanche".
- Montrer Swagger `/docs` : tester `GET /api/health`, `GET /api/stats`, `POST /api/scan`.
- Montrer code : `backend/app/main.py` (lifespan), `backend/app/api/routes.py`, `frontend/src/App.tsx`.
- Speech : `[ton posé, pédagogique]` "Maintenant les coulisses. Tout est local. Le backend interroge psutil, netsh, le système de fichiers. Le frontend reçoit via WebSocket. Pas de magie, pas de cloud. Voici comment c'est câblé."

---

## 5. CONCLUSION PERCUTANTE (46:00-49:00)

- OBS : Cam+Écran, Dashboard en fond.
- Speech : `[ton chaleureux, sourire]` "Bouclier Réseau : votre réseau, vos données, votre machine. Projet terminé, lancé en local, prêt à évoluer. Si cette vidéo vous a plu, likez, commentez vos idées, abonnez-vous. Le code est open source sur GitHub, lien en description. À très vite pour la suite."
- B-roll : logo, URL GitHub, bouton s'abonner.

---

## 6. AIDE-MÉMOIRE RAPIDE (pour le tournage)

- **Clics clés :** Analyser maintenant, filtres network (recherche/protocole/état/direction/menace), auto-bloquer, effacement sécurisé, export, bascule thème, `?`, Ctrl+F, Ctrl+K, Esc, drag-and-drop quarantaine.
- **Données test :** IP `192.168.1.100`, 3 items démo quarantaine, processus chrome/firefox.
- **Vigilance :** ports 8000/5173 libres, backend en admin pour firewall/quarantaine/effacement sécurisé, permission notifications desktop, mode présentation (notifications OS off).
- **Scènes OBS :** Cam+Écran (intro/conclu), Plein écran app (démo), Split code/app (technique), Terminal+Nav (lancement/Swagger).

---

## 7. ESTIMATIONS DE DURÉE (détail)

| Segment | Durée |
|---------|-------|
| Intro cold open | 1:30 |
| Lancement & install | 2:30 |
| Dashboard | 3:30 |
| Surveillance réseau | 4:30 |
| Interfaces & processus | 3:00 |
| Firewall | 4:00 |
| Quarantaine | 4:30 |
| Alertes | 2:30 |
| Rapports & export | 2:30 |
| Thème & UX | 3:00 |
| Paramètres | 2:30 |
| États vides/erreurs | 1:30 |
| Zoom technique | 10:30 |
| Conclusion | 3:00 |
| **TOTAL** | **~49-55 min** |

---

## 8. NOTES POUR L'ÉDITEUR

- **B-roll suggéré :** captures de chaque page, mouvements souris sur filtres, basculement thème, terminal, Swagger.
- **Musique :** tech/cyberpunk discrète en fond (niveau -18dB).
- **Effets sonores :** bip pour alertes, clic pour interactions, whoosh pour transitions.
- **Sous-titres :** inclure tous les termes techniques en français avec équivalents anglais entre parenthèses.
- **Chapitres YouTube :** utiliser les timestamps ci-dessus comme chapitres (intro, démo, technique, conclusion).
- **Miniature :** logo bouclier + "100% local" + "FastAPI + React".

---

## 9. LIENS

- **GitHub :** https://github.com/Brainfeed-1996/bouclier-reseau
- **Backend API :** http://127.0.0.1:8000/docs (Swagger)
- **Redoc :** http://127.0.0.1:8000/redoc
- **Frontend :** http://127.0.0.1:5173
- **Health :** http://127.0.0.1:8000/api/health

---

*Fin du conducteur — Script_Youtube_Bouclier_Réseau.md — durée cible 49-55 minutes.*
