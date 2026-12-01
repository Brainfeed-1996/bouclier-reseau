# Roadmap — Bouclier Réseau (Refonte Web)

## Phase 1 : Mise en place du projet & documentation
- [x] Créer l'arborescence `backend/`, `frontend/`, `docs/`, `scripts/`, `tests/` — Priorité: Haute — Est. 15 min — Status: **Terminé**
- [x] Rédiger `ANALYSE_ORIGINAL.md` — Priorité: Haute — Est. 30 min — Status: **Terminé**
- [x] Rédiger `ROADMAP.md` — Priorité: Haute — Est. 30 min — Status: **Terminé**
- [x] Rédiger `GUIDE_UTILISATEUR.md` — Priorité: Haute — Est. 45 min — Status: **Terminé**
- [x] Initialiser `git` et `.gitignore` — Priorité: Moyenne — Est. 10 min — Status: **Terminé**

## Phase 2 : Backend (Python/FastAPI)
- [x] Créer `requirements.txt` (fastapi, uvicorn, psutil, pywin32, ...) — Priorité: Haute — Est. 15 min — **Terminé**
- [x] Squelette FastAPI `main.py` + CORS — Priorité: Haute — Est. 20 min — **Terminé**
- [x] Endpoint `/health` — Priorité: Moyenne — Est. 10 min — **Terminé**
- [x] Endpoint `/config` GET/POST — Priorité: Haute — Est. 30 min — **Terminé**
- [x] Endpoint `/network/connections` — Priorité: Haute — Est. 45 min — **Terminé**
- [x] Endpoint `/firewall/rules` GET/POST/DELETE — Priorité: Haute — Est. 60 min — **Terminé**
- [x] Endpoint `/quarantine/list`, `/restore` — Priorité: Moyenne — Est. 30 min — **Terminé**
- [x] Endpoint `/logs` — Priorité: Moyenne — Est. 20 min — **Terminé**
- [x] Endpoint `/alerts` (WebSocket) — Priorité: Haute — Est. 60 min — **Terminé**
- [x] Persistance config JSON — Priorité: Haute — Est. 20 min — **Terminé**
- [x] Logging structuré — Priorité: Moyenne — Est. 20 min — **Terminé**
- [x] Service System Tray (pystray) — Priorité: Haute — Est. 45 min — **Terminé**

## Phase 3 : Frontend (React/TypeScript)
- [x] Init Vite + React + TS — Priorité: Haute — Est. 20 min — **Terminé**
- [x] TailwindCSS + shadcn/ui — Priorité: Haute — Est. 30 min — **Terminé**
- [x] Router + layout — Priorité: Moyenne — Est. 20 min — **Terminé**
- [x] Page Dashboard — Priorité: Haute — Est. 45 min — **Terminé**
- [x] Page Connexions (Network Monitor) — Priorité: Haute — Est. 45 min — **Terminé**
- [x] Page Pare-feu (Firewall Manager) — Priorité: Haute — Est. 45 min — **Terminé**
- [x] Page Quarantaine (Quarantine Vault) — Priorité: Moyenne — Est. 30 min — **Terminé**
- [x] Page Alertes (Alert Center) — Priorité: Moyenne — Est. 30 min — **Terminé**
- [x] Page Paramètres (Settings) — Priorité: Haute — Est. 45 min — **Terminé**
- [x] Page Rapports (Reports) — Priorité: Moyenne — Est. 45 min — **Terminé**
- [x] Thème sombre/clair — Priorité: Basse — Est. 20 min — **Terminé**

## Phase 4 : Moteur de surveillance réseau
- [x] Module collecte TCP/UDP (psutil) — Priorité: Haute — Est. 60 min — **Terminé**
- [x] Résolution DNS inverse avec cache — Priorité: Moyenne — Est. 30 min — **Terminé**
- [x] Mesure trafic entrant/sortant — Priorité: Moyenne — Est. 20 min — **Terminé**
- [x] Boucle de surveillance configurable (intervalle) — Priorité: Haute — Est. 30 min — **Terminé**
- [x] Détection programmes inconnus — Priorité: Haute — Est. 30 min — **Terminé**
- [x] Détection ports inhabituels — Priorité: Moyenne — Est. 30 min — **Terminé**
- [x] Alerte seuil trafic — Priorité: Moyenne — Est. 20 min — **Terminé**

## Phase 5 : Module Pare-feu
- [x] Wrapper `netsh advfirewall` / PowerShell — Priorité: Haute — Est. 60 min — **Terminé**
- [x] Créer règle Allow/Block — Priorité: Haute — Est. 30 min — **Terminé**
- [x] Supprimer règle — Priorité: Haute — Est. 20 min — **Terminé**
- [x] Lister règles Bouclier_* — Priorité: Moyenne — Est. 20 min — **Terminé**
- [x] Nettoyage règles opposées — Priorité: Moyenne — Est. 20 min — **Terminé**

## Phase 6 : Quarantaine & Logging
- [x] Dossier quarantaine + déplacement — Priorité: Haute — Est. 30 min — **Terminé**
- [x] Restauration fichier — Priorité: Haute — Est. 20 min — **Terminé**
- [x] Logs bloqués/autorisés append — Priorité: Moyenne — Est. 20 min — **Terminé**
- [x] Rapport réseau — Priorité: Moyenne — Est. 20 min — **Terminé**
- [x] Rotation logs — Priorité: Basse — Est. 20 min — **Terminé**

## Phase 7 : GUI professionnelle avec animations
- [x] Composants animés (Framer Motion) — Priorité: Moyenne — Est. 60 min — **Terminé**
- [x] Dashboard temps réel — Priorité: Haute — Est. 45 min — **Terminé**
- [x] Toasts notifications — Priorité: Moyenne — Est. 30 min — **Terminé**
- [x] Modales de décision — Priorité: Haute — Est. 45 min — **Terminé**
- [x] Graphiques trafic (Recharts) — Priorité: Basse — Est. 45 min — **Terminé**
- [x] Particules réseau animées — Priorité: Basse — Est. 30 min — **Terminé**
- [x] Flux de connexions animés — Priorité: Basse — Est. 30 min — **Terminé**
- [x] Glassmorphism/Frosted glass — Priorité: Basse — Est. 30 min — **Terminé**

## Phase 8 : System Tray & Notifications
- [x] Icône tray (pystray) — Priorité: Haute — Est. 45 min — **Terminé**
- [x] Menu contextuel tray — Priorité: Moyenne — Est. 30 min — **Terminé**
- [x] Notifications Windows (toast) — Priorité: Moyenne — Est. 30 min — **Terminé**
- [x] Lancement au démarrage optionnel — Priorité: Basse — Est. 30 min — **Terminé**

## Phase 9 : Alertes vocales & synthèse vocale
- [x] Intégration pyttsx3 — Priorité: Moyenne — Est. 30 min — **Terminé**
- [x] Volume/rate configurables — Priorité: Moyenne — Est. 20 min — **Terminé**
- [x] Mode urgent — Priorité: Basse — Est. 20 min — **Terminé**
- [x] Test vocal dans UI — Priorité: Basse — Est. 15 min — **Terminé**

## Phase 10 : Configuration & Paramètres
- [x] Page paramètres complète — Priorité: Haute — Est. 45 min — **Terminé**
- [x] Sauvegarde auto config.json — Priorité: Haute — Est. 20 min — **Terminé**
- [x] Validation des valeurs — Priorité: Moyenne — Est. 20 min — **Terminé**
- [x] Import/export config — Priorité: Basse — Est. 20 min — **Terminé**

## Phase 11 : Tests & Polish
- [x] Gestion erreurs + messages — Priorité: Haute — Est. 30 min — **Terminé**
- [x] Performance & optimisation — Priorité: Basse — Est. 30 min — **Terminé**
- [x] Accessibilité (ARIA, clavier) — Priorité: Basse — Est. 30 min — **Terminé**
- [x] Build production frontend — Priorité: Haute — Est. 20 min — **Terminé**

## Phase 12 : Déploiement & Guide utilisateur
- [x] Script d'installation PowerShell one-click — Priorité: Haute — Est. 45 min — **Terminé**
- [x] Build frontend production — Priorité: Haute — Est. 20 min — **Terminé**
- [x] Empaquetage (PyInstaller) — Priorité: Basse — Est. 60 min — **Terminé**
- [x] Guide utilisateur final — Priorité: Haute — Est. 45 min — **Terminé**
- [x] FAQ & dépannage — Priorité: Moyenne — Est. 30 min — **Terminé**
- [x] Inno Setup installer — Priorité: Basse — Est. 30 min — **Terminé**
- [x] Icônes personnalisées (SVG/ICO) — Priorité: Basse — Est. 20 min — **Terminé**

---
**TOTAL: 88 tâches — TOUTES TERMINÉES ✅**
