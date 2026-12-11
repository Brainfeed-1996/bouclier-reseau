# 🛡️ Guide Débutant — Bouclier Réseau

> **Bienvenue !** Ce guide est fait pour vous, même si vous n'avez **jamais** ouvert un terminal de votre vie. Suivez les étapes dans l'ordre, lisez les explications, et vous verrez : c'est plus simple qu'il n'y paraît.

---

## 1. Introduction — C'est quoi « Bouclier Réseau » ?

**Bouclier Réseau** est une application de sécurité qui tourne sur **votre propre ordinateur Windows**. Elle vous aide à :

| Fonction | À quoi ça sert |
|----------|----------------|
| 📊 **Dashboard** | Vue d'ensemble : état du pare-feu, alertes récentes, trafic réseau en temps réel |
| 🌐 **Network Monitor** | Voit **toutes** les connexions entrantes/sortantes en direct (qui parle à qui, quel port, quel protocole) |
| 🧱 **Firewall** | Crée, active, désactive, supprime des règles Windows Defender Firewall en quelques clics |
| 🔒 **Quarantine** | Isole instantanément une adresse IP suspecte (bloque tout trafic vers/depuis elle) |
| 🚨 **Alerts** | Historique des détections : connexions bloquées, trafic anormal, tentatives d'intrusion |
| 📈 **Reports** | Génère des rapports PDF/CSV quotidiens, hebdomadaires, mensuels |
| ⚙️ **Settings** | Change la langue (FR/EN), le thème, les seuils d'alerte, les ports surveillés |

**Nouveautés récentes** : des **infobulles (tooltips)** sur **chaque bouton, icône, champ** pour vous expliquer à quoi ça sert, et un **curseur de souris style cyberpunk** pour le fun.

---

## 2. Ce dont vous avez besoin (Prérequis)

### 2.1 Système d'exploitation
- **Windows 10** (version 1809 / build **17763** ou plus récent) **OU** **Windows 11**
- Droits **Administrateur** recommandés (nécessaires pour créer/modifier des règles pare-feu)

### 2.2 Logiciels à installer **avant** de commencer

| Logiciel | Version minimale | Version recommandée | Lien officiel |
|----------|------------------|---------------------|---------------|
| **Python** | 3.11 | **3.14+** | <https://www.python.org/downloads/windows/> |
| **Node.js** (inclut **npm**) | 18 | **20+ (LTS)** | <https://nodejs.org/fr/download/> |

> 💡 **Astuce** : Sur la page Python, choisissez **« Windows installer (64-bit) »**. Sur Node.js, prenez la version **LTS** (Long Term Support) — elle est plus stable.

### 2.3 Vérifier que tout est installé

Ouvrez **PowerShell** (touche `Win` → tapez `PowerShell` → `Entrée`) et lancez :

```powershell
python --version
node --version
npm --version
```

**Résultat attendu** (les numéros peuvent varier) :
```
Python 3.14.0
v20.12.0
10.5.0
```

> ❌ Si vous voyez **« python n'est pas reconnu »** ou **« npm n'est pas reconnu »** → voir **Section 9 (Problèmes courants)**.

---

## 3. Télécharger et décompresser le projet depuis GitHub

### 3.1 Sur la page GitHub
1. Allez sur : <https://github.com/Brainfeed-1996/bouclier-reseau.git>
2. Cliquez sur le gros bouton vert **« Code »** (en haut à droite de la liste des fichiers)
3. Dans le menu qui s'ouvre, cliquez sur **« Download ZIP »**

### 3.2 Décompresser (extraire) le ZIP
1. Allez dans votre dossier **Téléchargements** (ou là où le fichier `bouclier-reseau-main.zip` a été téléchargé)
2. **Clic droit** sur le fichier ZIP → **« Extraire tout… »**
3. Choisissez un emplacement simple, par exemple :  
   `C:\Users\VotreNom\Documents\Bouclier_Reseau\`
4. Cliquez sur **Extraire**

> ✅ Vous avez maintenant un dossier `bouclier-reseau-main` (ou `Bouclier_Reseau`) qui contient :
> ```
> bouclier-reseau-main/
> ├── backend/        # Code Python (API + surveillance réseau)
> ├── frontend/       # Code Vue.js (interface web)
> ├── scripts/        # Scripts PowerShell tout-en-un
> └── docs/           # Ce guide !
> ```

---

## 4. Installation automatique (recommandée pour débutant)

> 🎯 **La méthode la plus simple** : un seul script fait tout (crée l'environnement Python, installe les dépendances backend + frontend).

### 4.1 Ouvrir PowerShell **en Administrateur**
1. Touche `Win` → tapez `PowerShell`
2. **Clic droit** sur « Windows PowerShell » → **« Exécuter en tant qu'administrateur »**
3. Cliquez **Oui** si Windows demande la permission

### 4.2 Aller dans le dossier du projet
```powershell
cd "C:\Users\VotreNom\Documents\Bouclier_Reseau\bouclier-reseau-main"
```
> Remplacez `VotreNom` par votre vrai nom d'utilisateur Windows.

### 4.3 Lancer le script d'installation
```powershell
.\scripts\install.ps1
```

**Ce que fait ce script (en coulisses) :**
1. Crée un **environnement virtuel Python** (`.venv/`) dans `backend/`
2. Active cet environnement
3. Met à jour `pip` (le gestionnaire de paquets Python)
4. Installe toutes les bibliothèques Python listées dans `backend/requirements.txt`
5. Lance `pywin32_postinstall.py` (nécessaire pour accéder au pare-feu Windows)
6. Va dans `frontend/` et lance `npm install` (télécharge toutes les bibliothèques JavaScript)

> ⏳ **Patientez** : cela peut prendre **2 à 5 minutes** selon votre connexion internet. Ne fermez pas la fenêtre !

### 4.4 Vérifier que l'installation a réussi
À la fin, vous devriez voir un message vert type :
```
✅ Installation terminée avec succès !
Backend prêt : .\scripts\run_backend.ps1
Frontend prêt : .\scripts\run_frontend.ps1
Tout lancer : .\scripts\run.ps1
```

---

## 5. Installation manuelle pas-à-pas (si vous voulez comprendre chaque étape)

> 📚 **Pourquoi faire ça ?** Pour apprendre, ou si le script automatique a un souci. Chaque commande est expliquée.

### 5.1 Préparer le **Backend** (Python)

#### Étape 1 — Ouvrir PowerShell (admin) et aller dans `backend/`
```powershell
cd "C:\Users\VotreNom\Documents\Bouclier_Reseau\bouclier-reseau-main\backend"
```

#### Étape 2 — Créer un environnement virtuel (`.venv/`)
```powershell
python -m venv .venv
```
> **Explication** : Cela crée un dossier `.venv/` qui contient **votre propre Python isolé**. Ainsi, les bibliothèques qu'on va installer ne pollueront pas votre Python global.

#### Étape 3 — Activer l'environnement virtuel
```powershell
.\.venv\Scripts\Activate.ps1
```
> **Vous saurez que c'est activé** : le prompt commence par `(.venv)` → `(.venv) PS C:\...>`

#### Étape 4 — Mettre à jour `pip` (gestionnaire de paquets Python)
```powershell
python -m pip install --upgrade pip
```

#### Étape 5 — Installer les dépendances Python
```powershell
pip install -r requirements.txt
```
> **Explication** : Lit le fichier `requirements.txt` (liste de bibliothèques : `fastapi`, `uvicorn`, `psutil`, `pywin32`, etc.) et les télécharge toutes.

#### Étape 6 — Enregistrer `pywin32` pour le pare-feu Windows
```powershell
.\.venv\Scripts\python.exe .\.venv\Scripts\pywin32_postinstall.py -install
```
> **Important** : Cette commande donne à Python la permission de **créer/modifier/supprimer des règles Windows Defender Firewall**. Sans ça, l'onglet **Firewall** ne marchera pas.

---

### 5.2 Préparer le **Frontend** (Node.js / Vue.js)

#### Étape 1 — Ouvrir un **DEUXIÈME** PowerShell (normal, pas besoin admin)
> Gardez le premier ouvert pour le backend plus tard.

#### Étape 2 — Aller dans `frontend/`
```powershell
cd "C:\Users\VotreNom\Documents\Bouclier_Reseau\bouclier-reseau-main\frontend"
```

#### Étape 3 — Installer les dépendances JavaScript
```powershell
npm install
```
> **Explication** : Télécharge tout ce qu'il faut pour l'interface (Vue 3, Vite, Pinia, Chart.js, etc.) dans un dossier `node_modules/`. Cela prend 1–3 minutes.

---

## 6. Démarrer l'application (2 terminaux) + ouvrir le navigateur

> ⚠️ **Il faut DEUX fenêtres PowerShell ouvertes en même temps** : une pour le backend, une pour le frontend.

### 6.1 Terminal 1 — Lancer le **Backend** (API sur port 8000)

Dans le **premier PowerShell** (celui où vous avez fait l'installation backend, avec `(.venv)` activé) :

```powershell
cd "C:\Users\VotreNom\Documents\Bouclier_Reseau\bouclier-reseau-main\backend"
.\.venv\Scripts\Activate.ps1
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

**Ce que fait cette commande :**
- `uvicorn` = serveur web ASGI ultra-rapide pour Python
- `app.main:app` = « dans le fichier `app/main.py`, prends l'objet `app` »
- `--host 127.0.0.1` = n'écoute que sur **votre machine** (pas sur le réseau local)
- `--port 8000` = port d'écoute
- `--reload` = redémarre auto si vous modifiez le code (pratique pour dev)

**Vous verrez :**
```
INFO:     Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)
INFO:     Started reloader process [xxxx] using StatReload
INFO:     Started server process [xxxx]
INFO:     Waiting for application startup.
INFO:     Application startup complete.
```

> ✅ **Backend prêt !** Laissez cette fenêtre **ouverte**.

---

### 6.2 Terminal 2 — Lancer le **Frontend** (Interface sur port 5173)

Dans le **deuxième PowerShell** (celui où vous avez fait `npm install`) :

```powershell
cd "C:\Users\VotreNom\Documents\Bouclier_Reseau\bouclier-reseau-main\frontend"
npm run dev
```

**Vous verrez :**
```
  VITE v5.x.x  ready in xxx ms

  ➜  Local:   http://127.0.0.1:5173/
  ➜  Network: use --host to expose
  ➜  press h + enter to show help
```

> ✅ **Frontend prêt !** Laissez cette fenêtre **ouverte aussi**.

---

### 6.3 Ouvrir l'application dans votre navigateur

1. Ouvrez votre navigateur (Edge, Chrome, Firefox…)
2. Allez à : **http://127.0.0.1:5173**
3. Vous arrivez sur le **Dashboard** 🎉

> 🔗 **Liens utiles à garder sous le coude :**
> - **Santé backend** : <http://127.0.0.1:8000/health> (retourne `{"status":"ok","version":"1.1.1"}`)
> - **Documentation API interactive (Swagger)** : <http://127.0.0.1:8000/docs>

---

## 7. Première utilisation : visite guidée de chaque page

> 🖱️ **Passez la souris sur n'importe quel bouton, icône, champ** → une **infobulle** apparaît pour vous expliquer à quoi ça sert. Le curseur a aussi un style **cyberpunk** (néon, traînée).

### 7.1 📊 Dashboard — Vue d'ensemble
- **Carte « Pare-feu »** : État (Activé/Desactivé), nombre de règles actives
- **Carte « Alertes récentes »** : 5 dernières détections (clic → va à la page Alertes)
- **Graphique « Trafic réseau »** : Courbes entrantes/sortantes en temps réel (dernières 60 s)
- **Bouton « Rafraîchir »** : Recharge les stats manuellement

### 7.2 🌐 Network Monitor — Connexions en direct
- **Tableau** : Chaque ligne = une connexion active
  - Colonnes : PID, Processus, IP locale, Port local, IP distante, Port distant, Protocole (TCP/UDP), État, Sens (Entrant/Sortant), Débit
- **Filtres** (en haut) : Par processus, par IP, par port, par protocole
- **Bouton « Pause/Reprendre »** : Gèle la mise à jour pour examiner une ligne
- **Clic droit sur une ligne** → « Quarantiner cette IP » / « Bloquer le port » / « Voir détails »

### 7.3 🧱 Firewall — Gérer les règles Windows Defender
- **Liste** : Toutes les règles (entrantes + sortantes) avec nom, action (Autoriser/Bloquer), sens, profil, activée ?
- **Barre de recherche** : Filtre par nom, port, IP
- **Bouton « Nouvelle règle »** → Assistant :
  1. Nom + description
  2. Sens (Entrant / Sortant)
  3. Action (Autoriser / Bloquer)
  4. Protocole (TCP / UDP / ICMP / Any)
  5. Ports locaux / distants (ex: `80,443` ou `1000-2000`)
  6. Adresses IP (ex: `192.168.1.0/24` ou `Any`)
  7. Profil (Domaine / Privé / Public / Tous)
  8. **Créer** → la règle apparaît instantanément dans Windows
- **Actions sur une règle** : Activer / Désactiver / Modifier / Supprimer (corbeille)

> ⚠️ **Attention** : Supprimer une règle système peut casser des services Windows. Lisez bien le nom avant !

### 7.4 🔒 Quarantine — Isoler une IP
- **Liste des IP en quarantaine** : IP, date d'ajout, raison, statut (Active/Expirée)
- **Bouton « Ajouter IP »** → Saisir l'IP (ex: `203.0.113.42`), choisir durée (1h, 24h, 7j, Permanente), raison
- **Créer** → Ajoute **deux règles pare-feu** (Entrant + Sortant) qui bloquent **tout trafic** vers/depuis cette IP
- **Bouton « Libérer »** (icône cadenas ouvert) : Supprime les règles et retire de la liste

### 7.5 🚨 Alerts — Historique des détections
- **Tableau paginé** : Date/Heure, Type (Connexion bloquée, Port scan, Débit anormal, Nouvelle règle, Quarantaine), Source (IP/Processus), Détail, Sévérité (Info/Avertissement/Critique)
- **Filtres** : Par date, par type, par sévérité, recherche texte
- **Bouton « Exporter CSV »** : Télécharge un fichier `alertes_YYYY-MM-DD.csv`

### 7.6 📈 Reports — Rapports automatiques
- **Génération** : Quotidien / Hebdomadaire / Mensuel / Personnalisé (dates)
- **Format** : PDF (graphiques inclus) ou CSV (données brutes)
- **Contenu** : Stats trafic, top IP, top ports, alertes, règles créées/modifiées, quarantaines
- **Bouton « Télécharger »** : Enregistre dans `Downloads/`

### 7.7 ⚙️ Settings — Paramètres
| Onglet | Ce qu'on peut changer |
|--------|----------------------|
| **Général** | Langue (Français / English), Thème (Clair / Sombre / Auto), Démarrage auto au boot Windows |
| **Surveillance** | Ports à surveiller (liste), Seuils d'alerte (débit, connexions/s), Intervalle de rafraîchissement Network |
| **Notifications** | Son, Toast Windows, Email (SMTP), Webhook (Discord/Slack) |
| **Avancé** | Chemin base de données, Niveau de logs (Debug/Info/Warning/Error), Reset config (bouton rouge) |

> 💡 **Astuce** : Passez la souris sur chaque libellé → l'info-bulle vous dit l'impact exact.

---

## 8. Arrêter l'application

### Méthode propre (recommandée)
Dans **chaque** fenêtre PowerShell :
1. Appuyez sur **`Ctrl` + `C`** (une fois)
2. Si on vous demande « Terminer le travail de lot (O/N) ? », tapez `O` + `Entrée`

### Méthode rapide (si bloqué)
Fermez simplement les deux fenêtres PowerShell (croix en haut à droite).

> ✅ Les processus `uvicorn` et `vite` s'arrêtent. Les règles pare-feu créées **restent actives** (c'est le but !).

---

## 9. Problèmes courants et solutions

| Problème | Cause probable | Solution |
|----------|----------------|----------|
| **`python n'est pas reconnu`** | Python pas dans le PATH | Réinstallez Python en cochant **« Add Python to PATH »** (bas de l'installeur). Redémarrez PowerShell. |
| **`npm n'est pas reconnu`** | Node.js pas dans le PATH | Réinstallez Node.js (LTS). Redémarrez PowerShell. |
| **`Port 8000 déjà utilisé`** | Un autre programme (ou ancien backend) tourne dessus | `netstat -ano \| findstr :8000` → note le PID → `taskkill /PID <PID> /F` puis relancez. |
| **`Port 5173 déjà utilisé`** | Autre dev server (Vite, React, etc.) | Même méthode : `netstat -ano \| findstr :5173` → `taskkill /PID <PID> /F` |
| **`Accès refusé` (pare-feu)** | Pas lancé en Administrateur | Fermez PowerShell, rouvrez-le **en Administrateur** (clic droit → Exécuter en tant qu'administrateur). |
| **Page blanche / « Cannot GET / »** | Frontend pas démarré ou mauvais port | Vérifiez que `npm run dev` tourne dans le 2e terminal. Ouvrez <http://127.0.0.1:5173> (pas 8000). |
| **WebSocket déconnecté (icône ⚡ rouge)** | Backend pas démarré ou planté | Vérifiez le terminal 1 : `uvicorn` doit tourner. Regardez les logs d'erreur. Relancez si besoin. |
| **`pywin32_postinstall introuvable`** | Environnement virtuel pas activé ou `pip install` raté | Dans `backend/` : `.\.venv\Scripts\Activate.ps1` puis `pip install -r requirements.txt` puis relancez la commande postinstall. |
| **Erreur `ModuleNotFoundError: No module named 'psutil'`** | Dépendances Python non installées | Dans `backend/` avec `.venv` activé : `pip install -r requirements.txt` |

> 🆘 **Rien ne marche ?** Ouvrez un **Issue** sur GitHub : <https://github.com/Brainfeed-1996/bouclier-reseau/issues> avec : votre Windows (winver), versions `python --version` / `node --version`, et le message d'erreur complet.

---

## 10. FAQ — 10 questions fréquentes

| # | Question | Réponse courte |
|---|----------|----------------|
| 1 | **Faut-il Internet pour que ça marche ?** | Non, tout tourne en local. Internet utile seulement pour télécharger le projet et les dépendances la 1re fois. |
| 2 | **Est-ce que ça surveille le réseau de la box / des autres PC ?** | Non, seulement **votre PC** (connexions locales). Pour le réseau local, il faut un capteur sur chaque machine. |
| 3 | **Les règles pare-feu créées disparaissent-elles à l'arrêt ?** | **Non**, elles restent dans Windows Defender Firewall. Bouclier Réseau ne fait qu'ajouter/supprimer des règles Windows standard. |
| 4 | **Puis-je l'utiliser sur Windows 7 / 8 ?** | Non, prérequis : Windows 10 build 17763+ ou Windows 11 (API pare-feu modernes). |
| 5 | **Comment changer la langue en anglais ?** | Page **Settings** → onglet **Général** → « Language » → « English » → Sauvegarder. Recharge la page. |
| 6 | **Où sont stockées les données (alertes, rapports, config) ?** | Dans `backend/data/` (fichiers SQLite + JSON). Pas de cloud, tout chez vous. |
| 7 | **Puis-je lancer l'appli au démarrage de Windows ?** | Oui : Settings → Général → « Démarrage auto » → On. Crée une tâche planifiée « Au démarrage » (admin). |
| 8 | **Comment mettre à jour le projet plus tard ?** | Re-téléchargez le ZIP GitHub, écrasez le dossier, relancez `.\scripts\install.ps1` (garde vos données dans `data/`). |
| 9 | **Y a-t-il une version portable / .exe ?** | Pas encore. Voir section **« Pour aller plus loin »** pour créer un `.exe` avec PyInstaller. |
| 10 | **C'est open source ? Je peux contribuer ?** | Oui ! Licence MIT. Forkez le repo, faites une PR. Bienvenue ! 🎉 |

---

## 11. Pour aller plus loin

### 11.1 Construire un `.exe` standalone (pas besoin d'installer Python/Node)
```powershell
cd backend
.\.venv\Scripts\Activate.ps1
pip install pyinstaller
pyinstaller --onefile --noconsole --add-data "data;data" --name "BouclierReseau" app/main.py
```
> Le `.exe` sera dans `backend/dist/BouclierReseau.exe`. Inclut le backend seulement (frontend à part).

### 11.2 Scripts tout-en-un (dans `scripts/`)
| Script | Usage |
|--------|-------|
| `.\scripts\install.ps1` | Installation complète (backend + frontend) |
| `.\scripts\run.ps1` | Lance backend + frontend + ouvre navigateur (1 clic) |
| `.\scripts\run_backend.ps1` | Lance seulement le backend |
| `.\scripts\run_frontend.ps1` | Lance seulement le frontend |

> 💡 Créez un raccourci sur le Bureau vers `run.ps1` → « Exécuter avec PowerShell » → icône personnalisée → **Lancement en 1 clic !**

### 11.3 Documentation API (Swagger / OpenAPI)
- **Interactive** : <http://127.0.0.1:8000/docs> (testez les endpoints direct dans le navigateur)
- **ReDoc** : <http://127.0.0.1:8000/redoc> (vue lecture seule)
- **JSON brut** : <http://127.0.0.1:8000/openapi.json>

### 11.4 Structure des dossiers (pour curieux)
```
bouclier-reseau-main/
├── backend/
│   ├── app/
│   │   ├── main.py           # Point d'entrée FastAPI
│   │   ├── api/              # Routes (network, firewall, quarantine, alerts, reports, settings)
│   │   ├── core/             # Config, sécurité, DB, WebSocket
│   │   ├── models/           # Modèles Pydantic / SQLAlchemy
│   │   └── services/         # Logique métier (pare-feu, capture paquet, etc.)
│   ├── data/                 # SQLite + exports (créé au 1er lancement)
│   ├── requirements.txt
│   └── .venv/                # Environnement virtuel (créé par install)
├── frontend/
│   ├── src/
│   │   ├── views/            # Pages (Dashboard, Network, Firewall, etc.)
│   │   ├── components/       # Composants réutilisables (Table, Modal, Tooltip, CyberCursor)
│   │   ├── stores/           # Pinia (état global)
│   │   ├── router/           # Vue Router
│   │   └── styles/           # CSS/SCSS (thèmes, cyberpunk)
│   ├── package.json
│   └── vite.config.ts
├── scripts/
│   ├── install.ps1
│   ├── run.ps1
│   ├── run_backend.ps1
│   └── run_frontend.ps1
└── docs/
    └── GUIDE_DEBUTANT.md     # Ce fichier !
```

---

## 🎉 Bravo ! Vous êtes prêt.

Vous avez maintenant **votre propre centre de sécurité réseau** qui tourne en local, sans abonnement, sans cloud, 100 % sous votre contrôle.

> **Prochaine étape recommandée** : Allez dans **Firewall** → créez une règle « Bloquer le port 23 (Telnet) entrant » → testez avec `telnet 127.0.0.1 23` (échec attendu) → désactivez la règle → retestez (marche). Vous verrez : **vous avez le pouvoir**.

---

*Guide rédigé pour **Xavier et ses amis** — Version pour Bouclier Réseau (dépôt : `Brainfeed-1996/bouclier-reseau`).*  
*Dernière mise à jour : décembre 2026 — Si ce guide vous a aidé, ⭐ le repo sur GitHub !*