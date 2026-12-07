# 🎬 GUIDE DE DÉMONSTRATION - Bouclier Réseau v1.0.0

Guide rapide pour présenter l'application en local lors d'une démonstration (vidéo YouTube, réunion, etc.).

## 🚀 LANCEMENT RAPIDE

### Backend (port 8000)
```powershell
cd backend
.venv\Scripts\activate
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

### Frontend (port 5173)
```powershell
cd frontend
npm run dev
```

### Accès
- **Application** : http://127.0.0.1:5173
- **API Backend** : http://127.0.0.1:8000
- **Documentation API** : http://127.0.0.1:8000/docs

---

## 📋 SCÉNARIO DE DÉMO (10 minutes)

### 1. Accueil et Dashboard (2 min)
- Ouvrir http://127.0.0.1:5173
- Observer les cartes de stats (connexions, bande passante, alertes, quarantaine)
- Regarder le graphique de bande passante se remplir en temps réel
- Clic sur "Analyser maintenant" pour forcer un rafraîchissement

### 2. Surveillance Réseau (2 min)
- Aller sur l'onglet "Network"
- Observer le tableau des connexions actives
- Tester les filtres (protocole, état, menace, recherche)
- Sélectionner plusieurs connexions

### 3. Firewall et Blocage IP (2 min)
- Aller sur l'onglet "Firewall"
- Créer une nouvelle règle de blocage
- Tester le blocage d'une IP manuellement
- Clic sur "Auto-bloquer toutes les menaces"
- Observer la liste des IP bloquées se remplir

### 4. Quarantine (2 min)
- Aller sur l'onglet "Quarantine"
- Voir les fichiers isolés (3 éléments de démo)
- Ouvrir les détails d'un fichier (hash SHA256, processus, connexions liées)
- Tester "Effacement sécurisé" (DoD 5220.22-M)

### 5. Thème Clair/Sombre (1 min)
- Clic sur le bouton de thème dans le Dashboard ou la Sidebar
- Basculer : Sombre → Clair → Système → Sombre
- Observer la transition fluide de toutes les couleurs

### 6. Rapports et Notifications (1 min)
- Aller sur "Reports"
- Générer un rapport de sécurité
- Télécharger en JSON/CSV/HTML
- Observer les toasts de notification en haut à droite

---

## ✅ CHECKLIST DE VÉRIFICATION

Avant de démarrer la démo, vérifier que :

- [ ] Le backend répond sur http://127.0.0.1:8000/api/health
- [ ] `/api/connections` retourne des connexions (non zéro)
- [ ] `/api/stats` affiche un `bandwidth_up_bps` et `bandwidth_down_bps` non nuls
- [ ] `/api/stats/bandwidth` retourne des samples avec des timestamps valides
- [ ] Le frontend se charge sans erreur dans la console navigateur
- [ ] Le thème sombre est le thème par défaut
- [ ] Les 3 pages principales sont accessibles : Dashboard, Network, Quarantine

---

## 🎯 POINTS FORTS À METTRE EN AVANT

1. **Bande passante réelle** : le graphique affiche des données réelles en temps réel
2. **Connexions live** : 1000+ connexions détectées sur une machine typique
3. **Quarantine complète** : restauration, suppression, effacement sécurisé (DoD, Gutmann)
4. **Firewall intelligent** : blocage manuel et auto-blocage des menaces
5. **Thème dual** : clair et sombre avec transition animée
6. **100% local** : aucun envoi de données vers des serveurs externes
7. **API complète** : tous les endpoints documentés sur /docs
