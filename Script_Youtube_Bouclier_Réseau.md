# 🎬 SCRIPT YOUTUBE BOUCLIER RÉSEAU — CONDUCTEUR INTÉGRAL DE TOURNAGE

> Fichier : `Script_Youtube_Bouclier_Réseau.md` — Durée totale estimée : **28 à 35 minutes**. Enregistrement OBS Studio. Application lancée en local : Backend FastAPI `http://127.0.0.1:8000` | Frontend React `http://127.0.0.1:5173`.

---

## 0. FICHE D'IDENTITÉ & PRÉ-VOL (0:00)

### Présentation
Bouclier Réseau : application locale de sécurité réseau et monitoring temps réel. Stack FastAPI + React/TypeScript/Vite. Thème cyberpunk clair/sombre. WebSocket temps réel. i18n. Raccourcis clavier (`?`, Ctrl+F, Ctrl+K, Esc). Curseur custom. ErrorBoundary par route. Animations Framer Motion + reduced motion. 100% local, aucune donnée externe.

### Routes (App.tsx)
`/` Dashboard, `/network`, `/interfaces`, `/firewall`, `/quarantine`, `/alerts`, `/reports`, `/settings`, `*` → redirect `/`.

### Checklist pré-vol (5 min avant REC)
- [ ] Backend lancé, logs "startup complete"
- [ ] Frontend chargé sans erreur console
- [ ] Ports 8000/5173 libres
- [ ] Mode sombre par défaut
- [ ] Notifications OS désactivées
- [ ] Scènes OBS prêtes : Cam+Écran, Plein écran app, Split code/app, Terminal+Nav
- [ ] Micro testé, niveau OK
- [ ] Test à blanc 2 min
- [ ] Données de test prêtes (IP 192.168.1.100, fichier démo quarantaine)

---

## 1. PLAN NARRATIF (durée 28-35 min)

Fil rouge : problème (réseau opaque) → solution (Bouclier Réseau) → démo complète → zoom technique → conclusion → engagement. Progression : vue d'ensemble → détails → coulisses → appel à l'engagement.

---

## 2. INTRODUCTION MÉMORABLE (0:00-1:30)

**Scène 1 — Cold open**
- OBS : Cam+Écran, navigateur Dashboard.
- Actions : ouvrir `http://127.0.0.1:5173`, attendre chargement, curseur sur cartes stats.
- Speech : `[ton grave, posé]` "Votre réseau est une boîte noire. Aujourd'hui on l'ouvre. Bouclier Réseau, 100% local, 100% sous votre contrôle. Voici tout ce qu'il sait faire, de A à Z, sans rien cacher."

---

## 3. DÉMO PAS-À-PAS EXHAUSTIVE

### 3.1 Dashboard (1:30-4:00)
- OBS : Plein écran app, zoom léger.
- Actions : pointer Total connexions, Connexions actives, Bande passante up/down, Alertes, Quarantaine ; attendre remplissage graphique ; cliquer "Analyser maintenant".
- Speech : `[ton curieux]` "Le Dashboard est le cœur : connexions actives, bande passante montante/descendante en temps réel via WebSocket, alertes et quarantaine d'un coup d'œil. Le graphique se remplit en direct."
- Plan B : si vide, rafraîchir ; si lent, attendre 3s.

### 3.2 Surveillance réseau (4:00-7:00)
- Actions : `/network`, tester filtres protocole/état/menace/recherche, sélectionner plusieurs connexions, observer ConnectionCard/Table, DropdownMenu.
- Speech : `[accélérer]` "Toutes les connexions live, filtrables, sélectionnables. Sous le capot : polling + WebSocket, tableau virtualisé."

### 3.3 Firewall (7:00-9:30)
- Actions : `/firewall`, créer règle, bloquer IP manuellement, "Auto-bloquer toutes les menaces", observer IPBlockList/RuleList.
- Speech : `[poser la voix]` "Pare-feu intelligent : manuel + auto-blocage des menaces détectées."

### 3.4 Quarantaine (9:30-12:00)
- Actions : `/quarantine`, ouvrir détails fichier (hash SHA256, processus, connexions liées), tester "Effacement sécurisé" DoD, restauration, suppression.
- Speech : `[ton sérieux]` "Isolation complète, restauration, suppression, effacement sécurisé DoD 5220.22-M / Gutmann."

### 3.5 Alertes (12:00-13:30)
- Actions : `/alerts`, observer notifications temps réel et toasts, demander permission desktop.
- Speech : "Alertes poussées par WebSocket, notifications desktop."

### 3.6 Rapports & export (13:30-15:00)
- Actions : `/reports`, générer rapport sécurité, télécharger JSON/CSV/HTML.
- Speech : "Rapports exportables multi-formats."

### 3.7 Interfaces & processus (15:00-16:30)
- Actions : `/interfaces`, ProcessMonitor, HealthMonitor, observer états.
- Speech : "Surveillance processus et interfaces système."

### 3.8 Thème & UX (16:30-18:00)
- Actions : basculer Sombre → Clair → Système → Sombre via bouton thème ; tester raccourci `?` ; Ctrl+F/Ctrl+K ; mobile sidebar.
- Speech : `[sourire]` "Thème dual avec transition animée, raccourcis clavier, curseur custom, reduced motion respecté, responsive mobile."

### 3.9 Paramètres (18:00-19:30)
- Actions : `/settings`, volume voix, apparence, contraste, debug, outils dev.
- Speech : "Paramètres fins : voix, apparence, contraste, debug, outils développeur."

### 3.10 États vides/erreurs (19:30-20:30)
- Actions : naviguer sur route inconnue `*` → redirect `/` ; tester ErrorBoundary ; états vides (EmptyState, Skeleton).
- Speech : "Gestion des états vides, chargement, erreur et confirmation."

---

## 4. ZOOM TECHNIQUE & COULISSES (20:30-25:00)

- Architecture : FastAPI/uvicorn backend, React/Vite frontend, WebSocket temps réel, i18n.
- Bande passante réelle via monitoring système (psutil).
- Quarantaine : hash SHA256, métadonnées, effacement sécurisé.
- Thème : ThemeContext + CSS variables, transition.
- Robustesse : ErrorBoundary par route, reduced motion, mobile responsive, raccourcis.
- 100% local, pas de cloud, données chez vous.

---

## 5. CONCLUSION PERCUTANTE (25:00-27:00)

- Speech : `[ton chaleureux]` "Bouclier Réseau : votre réseau, vos données, votre machine. Projet terminé, lancé en local, prêt à évoluer. Merci, likez, commentez vos idées, abonnez-vous. À très vite."

---

## 6. AIDE-MÉMOIRE RAPIDE

- Clics clés : Analyser maintenant, filtres network, auto-bloquer, effacement sécurisé, export, bascule thème, `?`, Ctrl+F, Ctrl+K.
- Données test : IP `192.168.1.100`, fichier démo quarantaine.
- Vigilance : ports 8000/5173 libres, backend admin pour firewall/quarantaine, permission notifications desktop.

---

## 7. ESTIMATIONS DE DURÉE

- Intro : 1:30
- Dashboard : 2:30
- Network : 3:00
- Firewall : 2:30
- Quarantine : 2:30
- Alerts : 1:30
- Reports : 1:30
- Interfaces : 1:30
- Theme/UX : 1:30
- Settings : 1:30
- États : 1:00
- Zoom technique : 4:30
- Conclusion : 2:00
- **Total : ~28-35 min**

---
