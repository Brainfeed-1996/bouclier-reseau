# 🎬 SCRIPT YOUTUBE ULTRA-DÉTAILLÉ — DÉMO LOCALE BOUCLIER RÉSEAU

> Fichier généré pour tournage OBS Studio. Application locale : Backend FastAPI `http://127.0.0.1:8000` | Frontend React `http://127.0.0.1:5173`.

---

## 1. FICHE D'IDENTITÉ DU PROJET & PRÉ-VOL OBS / LOCAL

### Résumé de l'application
**Bouclier Réseau** est une application locale de sécurité réseau et de monitoring temps réel. Stack : FastAPI (Python) backend + React/TypeScript/Vite frontend, thème cyberpunk clair/sombre, WebSocket pour le temps réel. 100% local, aucune donnée envoyée à l'extérieur.

### Pages / routes principales (déduites du code)
- `/` Dashboard
- `/network` Surveillance réseau
- `/firewall` Firewall & blocage IP
- `/quarantine` Quarantaine
- `/alerts` Alertes
- `/reports` Rapports & export
- `/interfaces` Interfaces système
- `/settings` Paramètres
- `/processes` Processus (via ProcessMonitor)
- `*` NotFound

### Checklist pré-vol OBS
- [ ] Backend lancé sur `127.0.0.1:8000` (logs OK, "startup complete")
- [ ] Frontend lancé sur `127.0.0.1:5173`
- [ ] Vérifier `/api/connections`, `/api/stats`, `/api/stats/bandwidth`
- [ ] Mode sombre par défaut actif
- [ ] Notifications OS désactivées, onglets inutiles fermés
- [ ] Scènes OBS préparées : Cam+Écran, Plein écran app, Split code/app, Terminal+Nav
- [ ] Micro testé, niveau audio OK
- [ ] Test à blanc de 2 min

---

## 2. PLAN DE SCÈNES & ARCHITECTURE NARRATIVE

Fil rouge : problème (réseau opaque) → solution (Bouclier Réseau local) → démo complète → zoom technique → conclusion. Progression : vue d'ensemble → détails → coulisses → appel à l'engagement.

---

## 3. INTRODUCTION MÉMORABLE

**[00:00 - 01:15] — Scène 1 : Cold open**
- OBS : Scène Caméra+Écran, plein écran navigateur sur Dashboard.
- Actions : ouvrir `http://127.0.0.1:5173`, laisser le Dashboard se charger, curseur centré sur les cartes stats.
- Speech : `[ton grave, posé]` "Votre réseau est une boîte noire. Aujourd'hui, on l'ouvre. Bienvenue dans Bouclier Réseau, entièrement local, entièrement sous votre contrôle."

---

## 4. DÉMONSTRATION PAS-À-PAS EXHAUSTIVE

### Scène 2 — Dashboard (01:15 - 03:30)
- OBS : Plein écran app, zoom léger sur cartes.
- Actions : pointer Total connexions, Connexions actives, Bande passante, Alertes, Quarantaine ; attendre remplissage graphique ; cliquer "Analyser maintenant".
- Speech : `[ton curieux]` "Le Dashboard est le cœur : connexions actives, bande passante montante/descendante en temps réel via WebSocket, alertes et quarantaine d'un coup d'œil."
- Plan B : si graphique vide, rafraîchir ; si lenteur, attendre 3s.

### Scène 3 — Surveillance réseau (03:30 - 06:00)
- OBS : Plein écran app.
- Actions : aller `/network`, tester filtres protocole/état/menace/recherche, sélectionner plusieurs connexions.
- Speech : `[accélérer légèrement]` "Ici toutes les connexions live, filtrables, sélectionnables. Sous le capot : polling + WebSocket."
- Plan B : si liste vide, vérifier backend.

### Scène 4 — Firewall (06:00 - 08:30)
- Actions : `/firewall`, créer règle de blocage, bloquer une IP manuellement, "Auto-bloquer toutes les menaces", observer liste.
- Speech : `[poser la voix]` "Pare-feu intelligent : manuel + auto-blocage des menaces détectées."

### Scène 5 — Quarantaine (08:30 - 10:30)
- Actions : `/quarantine`, ouvrir détails fichier (hash SHA256, processus, connexions liées), tester "Effacement sécurisé" DoD.
- Speech : `[ton sérieux]` "Isolation complète, restauration, suppression, effacement sécurisé DoD 5220.22-M / Gutmann."

### Scène 6 — Alertes (10:30 - 11:30)
- Actions : `/alerts`, observer notifications temps réel, toasts.
- Speech : "Alertes en temps réel poussées par WebSocket."

### Scène 7 — Rapports & export (11:30 - 12:30)
- Actions : `/reports`, générer rapport sécurité, télécharger JSON/CSV/HTML.
- Speech : "Rapports exportables multi-formats."

### Scène 8 — Processus & interfaces (12:30 - 13:30)
- Actions : `/interfaces`, ProcessMonitor, HealthMonitor.
- Speech : "Surveillance processus et interfaces système."

### Scène 9 — Thème clair/sombre & UX (13:30 - 14:30)
- Actions : basculer Sombre → Clair → Système → Sombre via bouton thème.
- Speech : `[sourire]` "Thème dual avec transition animée."

### Scène 10 — Paramètres (14:30 - 15:00)
- Actions : `/settings`, volume voix, apparence, contraste, debug, outils dev.
- Speech : "Paramètres fins, voix, apparence, debug."

---

## 5. ZOOM TECHNIQUE & COULISSES

- Architecture : FastAPI backend (uvicorn) + React/Vite frontend, WebSocket temps réel.
- Bande passante réelle via psutil/monitoring réseau.
- Quarantaine : hash SHA256, métadonnées, effacement sécurisé.
- Thème : contexte React, transition CSS.
- 100% local, pas de cloud.

---

## 6. CONCLUSION PERCUTANTE

**[15:00 - 16:00]**
- Speech : `[ton chaleureux]` "Bouclier Réseau : votre réseau, vos données, votre machine. Merci, likez, commentez vos idées. À très vite."

---

## 7. AIDE-MÉMOIRE RAPIDE DE TOURNAGE

- Clics clés : Analyser maintenant, filtres network, auto-bloquer, effacement sécurisé, export, bascule thème.
- Données test : IP `192.168.1.100`, fichier démo quarantaine.
- Vigilance : ports 8000/5173 libres, backend admin pour firewall/quarantaine.
