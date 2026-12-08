# 🎬 SCRIPT YOUTUBE ULTRA-DÉTAILLÉ — DÉMO LOCALE BOUCLIER RÉSEAU (VERSION LONGUE)

> Application locale : Backend FastAPI `http://127.0.0.1:8000` | Frontend React `http://127.0.0.1:5173`. Enregistrement OBS Studio.

---

## 1. FICHE D'IDENTITÉ & PRÉ-VOL

**Bouclier Réseau** : monitoring et sécurité réseau 100% local. FastAPI + React/TS/Vite, thème cyberpunk clair/sombre, WebSocket temps réel, i18n, raccourcis clavier (`?`, Ctrl+F, Ctrl+K, Esc), curseur custom, ErrorBoundary, animations Framer Motion, reduced motion.

Routes : `/` Dashboard, `/network`, `/interfaces`, `/firewall`, `/quarantine`, `/alerts`, `/reports`, `/settings`, `*` → redirect `/`.

Checklist pré-vol : backend logs "startup complete", frontend chargé, ports libres, mode sombre par défaut, notifications OS off, scènes OBS (Cam+Écran, Plein écran app, Split code/app, Terminal+Nav), test micro, test à blanc 2min.

---

## 2. PLAN NARRATIF

Fil rouge : réseau opaque → Bouclier Réseau → démo complète → zoom technique → conclusion → engagement.

---

## 3. INTRODUCTION

**[00:00-01:30] Scène 1 — Cold open**
- OBS : Cam+Écran, navigateur sur Dashboard.
- Actions : ouvrir `http://127.0.0.1:5173`, attendre chargement, curseur sur cartes stats.
- Speech : `[ton grave, posé]` "Votre réseau est une boîte noire. Aujourd'hui on l'ouvre. Bouclier Réseau, 100% local, 100% sous votre contrôle. Voici tout ce qu'il sait faire."

---

## 4. DÉMO PAS-À-PAS

### [01:30-03:30] Scène 2 — Dashboard
- OBS : Plein écran app, zoom léger.
- Actions : pointer Total connexions, Connexions actives, Bande passante up/down, Alertes, Quarantaine ; attendre remplissage graphique ; cliquer "Analyser maintenant".
- Speech : `[ton curieux]` "Le Dashboard est le cœur : connexions actives, bande passante montante/descendante en temps réel via WebSocket, alertes et quarantaine d'un coup d'œil. Le graphique se remplit en direct."
- Plan B : si vide, rafraîchir ; si lent, attendre 3s.

### [03:30-06:00] Scène 3 — Surveillance réseau
- Actions : `/network`, tester filtres protocole/état/menace/recherche, sélectionner plusieurs connexions, observer ConnectionCard/Table.
- Speech : `[accélérer]` "Toutes les connexions live, filtrables, sélectionnables. Sous le capot : polling + WebSocket, tableau virtualisé."

### [06:00-08:30] Scène 4 — Firewall
- Actions : `/firewall`, créer règle, bloquer IP manuellement, "Auto-bloquer toutes les menaces", observer IPBlockList.
- Speech : `[poser la voix]` "Pare-feu intelligent : manuel + auto-blocage des menaces détectées. IPBlocker et RuleList."

### [08:30-10:30] Scène 5 — Quarantaine
- Actions : `/quarantine`, ouvrir détails fichier (hash SHA256, processus, connexions liées), tester "Effacement sécurisé" DoD, restauration.
- Speech : `[ton sérieux]` "Isolation complète, restauration, suppression, effacement sécurisé DoD 5220.22-M / Gutmann."

### [10:30-11:30] Scène 6 — Alertes
- Actions : `/alerts`, observer notifications temps réel et toasts, demander permission desktop.
- Speech : "Alertes poussées par WebSocket, notifications desktop."

### [11:30-12:30] Scène 7 — Rapports & export
- Actions : `/reports`, générer rapport sécurité, télécharger JSON/CSV/HTML.
- Speech : "Rapports exportables multi-formats."

### [12:30-13:30] Scène 8 — Interfaces & processus
- Actions : `/interfaces`, ProcessMonitor, HealthMonitor, observer états.
- Speech : "Surveillance processus et interfaces système."

### [13:30-14:30] Scène 9 — Thème & UX
- Actions : basculer Sombre → Clair → Système → Sombre via bouton thème ; tester raccourci `?` pour ShortcutsHelp ; Ctrl+F/Ctrl+K.
- Speech : `[sourire]` "Thème dual avec transition animée, raccourcis clavier, curseur custom, reduced motion respecté."

### [14:30-15:30] Scène 10 — Paramètres
- Actions : `/settings`, volume voix, apparence, contraste, debug, outils dev.
- Speech : "Paramètres fins : voix, apparence, contraste, debug, outils développeur."

---

## 5. ZOOM TECHNIQUE & COULISSES

- Architecture : FastAPI/uvicorn backend, React/Vite frontend, WebSocket temps réel, i18n.
- Bande passante réelle via monitoring système.
- Quarantaine : hash SHA256, métadonnées, effacement sécurisé.
- Thème : ThemeContext + CSS variables, transition.
- Robustesse : ErrorBoundary par route, reduced motion, mobile responsive.
- 100% local, pas de cloud.

---

## 6. CONCLUSION

**[15:30-16:30]**
- Speech : `[ton chaleureux]` "Bouclier Réseau : votre réseau, vos données, votre machine. Projet terminé, lancé en local, prêt à évoluer. Merci, likez, commentez vos idées, abonnez-vous. À très vite."

---

## 7. AIDE-MÉMOIRE

Clics clés : Analyser maintenant, filtres network, auto-bloquer, effacement sécurisé, export, bascule thème, `?`.
Données test : IP `192.168.1.100`, fichier démo quarantaine.
Vigilance : ports 8000/5173 libres, backend admin pour firewall/quarantaine, permission notifications desktop.
