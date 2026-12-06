# 🗺️ Roadmap Bouclier Réseau

## Vue d'ensemble
- Version actuelle: 1.0.0
- Prochaine version: 1.1.0
- Statut global: 58%

---

## Phase 1: Fondations & Corrections Critiques (100%)

### 1.1 Backend
- [x] 100% Fix `time.monotonic` → `time.time` pour bande passante | Dépendances: Aucune | Cible: 15 déc. 2026
- [x] 100% Fix `psutil.net_connections` via `run_in_executor` + DNS asynchrone | Dépendances: Python 3.10+, psutil | Cible: 15 déc. 2026
- [x] 100% `QuarantineItem` modèle complet (14 champs) | Dépendances: Aucune | Cible: 15 déc. 2026
- [x] 100% 6 nouveaux endpoints API (block-ip, unblock-ip, interfaces, scan-file, alerts/history, system/health) | Dépendances: FastAPI/Starlette | Cible: 20 déc. 2026

### 1.2 Frontend
- [x] 100% Fix bande passante graphique (cache hit bypass) | Dépendances: React Query | Cible: 15 déc. 2026
- [x] 100% Refonte complète mode clair/sombre (CSS light theme propre) | Dépendances: Aucune | Cible: 18 déc. 2026
- [x] 100% Fix `ErrorBoundary` (hook dans class component) | Dépendances: React | Cible: 15 déc. 2026
- [x] 100% Fix Sidebar `key` prop | Dépendances: React | Cible: 15 déc. 2026
- [x] 100% Performance: éliminer fetchs redondants | Dépendances: React Query | Cible: 20 déc. 2026

---

## Phase 2: Core Features (75%)

### 2.1 Surveillance Réseau
- [x] 100% Graphique bande passante temps réel | Dépendances: Phase 1.2 | Cible: 10 janv. 2027
- [x] 100% Tableau des connexions avec filtres | Dépendances: Endpoint interfaces (1.1) | Cible: 10 janv. 2027
- [ ] 50% Résolution DNS inversé asynchrone affichée | Dépendances: 1.1 DNS asynchrone | Cible: 25 janv. 2027
- [ ] 25% Géolocalisation IP (GeoIP) | Dépendances: API GeoIP externe / base locale | Cible: 10 févr. 2027
- [ ] 10% Capture de paquets brute (pcap) | Dépendances: libpcap/WinPcap, droits admin | Cible: 15 mars 2027

### 2.2 Firewall
- [x] 100% Règles de pare-feu CRUD | Dépendances: Backend API | Cible: 15 janv. 2027
- [x] 100% Blocage/déblocage IP | Dépendances: Endpoints block/unblock-ip (1.1) | Cible: 15 janv. 2027
- [ ] 60% Auto-blocage des menaces | Dépendances: 2.2 Blocage IP, Détection menaces | Cible: 10 févr. 2027
- [ ] 30% Liste de blocage persistante | Dépendances: Stockage base de données | Cible: 20 févr. 2027
- [ ] 0% Intégration Windows Firewall natif (netsh) | Dépendances: Droits administrateur, Windows API | Cible: 15 mars 2027

### 2.3 Quarantine
- [x] 100% Liste des fichiers isolés | Dépendances: Modèle QuarantineItem (1.1) | Cible: 15 janv. 2027
- [x] 100% Restauration / suppression | Dépendances: 2.3 Liste fichiers isolés | Cible: 15 janv. 2027
- [x] 100% Effacement sécurisé (DoD, Gutmann) | Dépendances: 2.3 Liste fichiers isolés | Cible: 20 janv. 2027
- [ ] 40% Scan VirusTotal intégré | Dépendances: Clé API VirusTotal, endpoint scan-file (1.1) | Cible: 10 févr. 2027
- [ ] 0% Quarantaine automatique basée sur règles | Dépendances: 2.3 Quarantine, 2.2 Auto-blocage | Cible: 15 mars 2027

---

## Phase 3: Alertes & Notifications (60%)

### 3.1 Alertes
- [x] 100% Alertes en temps réel via WebSocket | Dépendances: Serveur WebSocket backend | Cible: 20 janv. 2027
- [x] 100% Acquittement / rejet d'alertes | Dépendances: 3.1 Alertes WebSocket | Cible: 20 janv. 2027
- [ ] 70% Notifications desktop (API Notification) | Dépendances: Navigateur, permission utilisateur | Cible: 5 févr. 2027
- [ ] 50% Sons de notification | Dépendances: 3.1 Alertes | Cible: 10 févr. 2027
- [ ] 30% Auto-acquittement configurable | Dépendances: 3.1 Acquittement, Phase 5.1 | Cible: 20 févr. 2027

### 3.2 Centre de notifications
- [x] 100% Panneau déroulant des notifications | Dépendances: 3.1 Alertes | Cible: 25 janv. 2027
- [ ] 40% Badge compteur non lues | Dépendances: 3.2 Panneau notifications | Cible: 5 févr. 2027
- [ ] 20% Filtres par sévérité | Dépendances: 3.2 Panneau notifications | Cible: 10 févr. 2027
- [ ] 0% Export des alertes | Dépendances: 4.1 Export CSV/JSON/HTML | Cible: 15 mars 2027

---

## Phase 4: Rapports & Analyse (40%)

### 4.1 Rapports
- [x] 100% Génération de rapport (backend) | Dépendances: Données surveillance/firewall | Cible: 25 janv. 2027
- [x] 100% Export CSV/JSON/HTML (backend) | Dépendances: 4.1 Génération rapport | Cible: 25 janv. 2027
- [ ] 60% Interface de génération rapport (frontend) | Dépendances: 4.1 Génération rapport backend | Cible: 10 févr. 2027
- [ ] 30% Planification de rapports automatiques | Dépendances: 4.1 Interface rapport, Cron backend | Cible: 20 févr. 2027
- [ ] 10% Export PDF avec mise en page | Dépendances: Bibliothèque PDF (reportlab/weasyprint) | Cible: 15 mars 2027

### 4.2 Analyse
- [ ] 50% Graphiques de trafic par interface | Dépendances: 2.1 Graphique bande passante | Cible: 10 févr. 2027
- [ ] 30% Top processus par bande passante | Dépendances: psutil processus, 2.1 Surveillance | Cible: 20 févr. 2027
- [ ] 20% Détection d'anomalies de ports | Dépendances: 2.1 Tableau connexions | Cible: 5 mars 2027
- [ ] 0% IA/ML détection d'intrusion | Dépendances: Données historiques, librairie ML | Cible: 15 avril 2027

---

## Phase 5: Configuration & Paramètres (55%)

### 5.1 Général
- [x] 100% Thème clair/sombre | Dépendances: 1.2 Refonte thème | Cible: 15 janv. 2027
- [x] 100% Langue (FR/EN) | Dépendances: i18n | Cible: 15 janv. 2027
- [x] 100% Intervalle de rafraîchissement | Dépendances: 1.2 Performance fetchs | Cible: 20 janv. 2027
- [ ] 70% Import/export configuration | Dépendances: Stockage config | Cible: 10 févr. 2027
- [ ] 40% Sauvegarde automatique | Dépendances: 5.1 Import/export config | Cible: 20 févr. 2027

### 5.2 Sécurité
- [ ] 60% Seuil d'alerte configurable | Dépendances: Phase 3 Alertes | Cible: 10 févr. 2027
- [ ] 30% Listes de blocage/autorisation | Dépendances: 2.2 Firewall règles | Cible: 20 févr. 2027
- [ ] 10% Authentification (mot de passe, 2FA) | Dépendances: Backend sécurité, base utilisateurs | Cible: 15 mars 2027

---

## Phase 6: Performance & UX (45%)

### 6.1 Performance
- [x] 100% React Query pour cache API | Dépendances: Aucune | Cible: 20 janv. 2027
- [x] 100% Mémoisation composants | Dépendances: React | Cible: 20 janv. 2027
- [ ] 50% Virtual scrolling grands tableaux | Dépendances: 2.1 Tableau connexions | Cible: 15 févr. 2027
- [ ] 30% Code splitting (chargement paresseux des pages) | Dépendances: React Router | Cible: 20 févr. 2027
- [ ] 10% Service Worker (PWA) | Dépendances: Build frontend | Cible: 15 mars 2027

### 6.2 UX
- [x] 100% Animations framer-motion | Dépendances: Aucune | Cible: 25 janv. 2027
- [x] 100% États de chargement (skeletons) | Dépendances: Aucune | Cible: 25 janv. 2027
- [x] 100% États vides (empty states) | Dépendances: Aucune | Cible: 25 janv. 2027
- [ ] 60% Responsive mobile complet | Dépendances: CSS existant | Cible: 10 févr. 2027
- [ ] 40% Accessibilité (ARIA, clavier) | Dépendances: Composants UI | Cible: 20 févr. 2027
- [ ] 20% Mode compact | Dépendances: Thème UI | Cible: 5 mars 2027

---

## Phase 7: Déploiement & Package (30%)

### 7.1 Build
- [x] 100% PyInstaller exécutable Windows | Dépendances: Python, PyInstaller | Cible: 30 janv. 2027
- [ ] 60% Code signature (certificat) | Dépendances: Certificat code signing | Cible: 15 févr. 2027
- [ ] 30% Installateur MSI | Dépendances: 7.1 PyInstaller, WiX/Inno Setup | Cible: 10 mars 2027
- [ ] 10% Mise à jour automatique | Dépendances: 7.1 Installateur, serveur de mise à jour | Cible: 15 avril 2027

### 7.2 Infrastructure
- [ ] 40% Docker container | Dépendances: Dockerfile, docker-compose | Cible: 20 févr. 2027
- [ ] 20% Configuration système (service Windows) | Dépendances: NSSM / Windows Service | Cible: 10 mars 2027
- [ ] 10% Monitoring distant | Dépendances: API distante, authentification | Cible: 15 avril 2027

---

## Fonctionnalités "Carte Blanche" (Idées créatives)

- [ ] 0% Tableau de bord 3D WebGL (topologie réseau) | Dépendances: Three.js / WebGL | Cible: Non planifié
- [ ] 0% Mode "Hacker" avec effets Matrix/terminal | Dépendances: CSS animations | Cible: Non planifié
- [ ] 0% Assistant IA intégré (chatbot sécurité) | Dépendances: LLM API / modèle local | Cible: Non planifié
- [ ] 0% Mode jeu (gamification: points pour menaces bloquées) | Dépendances: 2.2 Firewall, base utilisateurs | Cible: Non planifié
- [ ] 0% Partage de rapports collaboratif | Dépendances: 4.1 Rapports, authentification | Cible: Non planifié
- [ ] 0% Intégration SIEM (Splunk, ELK) | Dépendances: Webhooks, API SIEM | Cible: Non planifié
- [ ] 0% API REST publique avec clés API | Dépendances: Authentification (5.2) | Cible: Non planifié
- [ ] 0% Webhook pour alertes externes | Dépendances: 3.1 Alertes | Cible: Non planifié
- [ ] 0% Mode kiosk (affichage mural SOC) | Dépendances: Interface plein écran | Cible: Non planifié
- [ ] 0% Export vers format STIX/TAXII | Dépendances: 4.1 Rapports, bibliothèques STIX | Cible: Non planifié

---

## Métriques de succès

| Métrique | Objectif | Statut |
|----------|----------|--------|
| Temps de chargement initial | < 2s | En cours |
| Frais de rafraîchissement données | < 1s | En cours |
| Uptime backend | 99.9% | En cours |
| Taux de détection menaces | > 95% | En cours |
| Satisfaction utilisateur | > 4/5 | À mesurer |

---

## Dépendances transverses (résumé)

1. **Phase 1 (Fondations)** est bloquante pour toutes les phases suivantes.
2. **Phase 2.1** dépend de **Phase 1.1** (endpoints API) et **Phase 1.2** (frontend).
3. **Phase 2.2** dépend de **Phase 2.1** et **Phase 1.1**.
4. **Phase 2.3** dépend de **Phase 1.1** (modèle QuarantineItem).
5. **Phase 3** dépend de **Phase 2** (données menaces/alertes).
6. **Phase 4** dépend de **Phase 2** et **Phase 3** (données à rapporter).
7. **Phase 5** dépend de **Phase 1** et **Phase 3** (seuils d'alerte).
8. **Phase 6** dépend de **Phase 1.2** et **Phase 2** (composants à optimiser).
9. **Phase 7** dépend de **Phase 6** (build final stabilisé).
10. **Phase 5.2 (Authentification)** est bloquante pour API publique, SIEM, et partage collaboratif.
