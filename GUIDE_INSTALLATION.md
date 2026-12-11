# Guide d'installation et de configuration — Bouclier Reseau
## Étapes détaillées pour Windows (débutant)

Ce guide explique pas à pas comment installer, lancer et configurer Bouclier Reseau sur Windows. Suivez l'ordre des étapes.

---

## ÉTAPE 1 — Vérifier les prérequis

1. Ouvrez le menu Démarrer, tapez `cmd`, cliquez sur « Invite de commandes ».
2. Tapez les commandes suivantes et vérifiez les versions :

```
python --version
node --version
npm --version
```

Résultat attendu :
- Python 3.11 ou supérieur (3.14 recommandé)
- Node.js 18 ou supérieur (20+ recommandé)
- npm présent

Si une commande échoue, installez :
- Python : https://www.python.org/downloads/ (cochez « Add python.exe to PATH »)
- Node.js : https://nodejs.org/ (version LTS)

---

## ÉTAPE 2 — Télécharger le projet

1. Allez sur https://github.com/Brainfeed-1996/bouclier-reseau
2. Cliquez sur le bouton vert « Code » puis « Download ZIP ».
3. Extrayez l'archive ZIP dans un dossier simple, par exemple `C:\Bouclier_Reseau`.
4. Évitez les chemins avec des espaces ou des accents.

---

## ÉTAPE 3 — Ouvrir PowerShell en administrateur

1. Menu Démarrer → tapez `PowerShell`.
2. Clic droit sur « Windows PowerShell » → « Exécuter en tant qu'administrateur ».
3. Confirmez l'UAC (Oui).
4. Placez-vous dans le dossier du projet :

```
cd C:\Bouclier_Reseau
```

---

## ÉTAPE 4 — Installation automatique (recommandé)

Dans PowerShell administrateur, lancez :

```
.\scripts\install.ps1
```

Le script :
- vérifie Windows / Python / Node,
- crée l'environnement virtuel backend,
- installe les dépendances backend et frontend,
- compile le frontend,
- enregistre une exception du Pare-feu Windows pour le port 8000,
- crée un raccourci sur le bureau.

Si une erreur apparaît, passez à l'installation manuelle ci-dessous.

---

## ÉTAPE 5 — Installation manuelle (si l'automatique échoue)

### 5.1 Backend

```
cd C:\Bouclier_Reseau\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
.\.venv\Scripts\python.exe .\.venv\Scripts\pywin32_postinstall.py -install
```

### 5.2 Frontend

```
cd C:\Bouclier_Reseau\frontend
npm install
```

---

## ÉTAPE 6 — Lancer l'application

Ouvrez **deux** terminaux PowerShell (administrateur recommandé).

**Terminal 1 — Backend :**

```
cd C:\Bouclier_Reseau\backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Attendez le message : `Uvicorn running on http://127.0.0.1:8000`

**Terminal 2 — Frontend :**

```
cd C:\Bouclier_Reseau\frontend
npm run dev
```

Attendez le message : `Local: http://127.0.0.1:5173/`

**Ouvrez votre navigateur** et allez sur : http://127.0.0.1:5173

Le tableau de bord s'affiche. Le backend est accessible sur http://127.0.0.1:8000/health et la documentation API sur http://127.0.0.1:8000/docs

---

## ÉTAPE 7 — Lancer via les scripts pratiques

Depuis la racine du projet :

```
.\scripts\run_backend.ps1    # backend uniquement
.\scripts\run_frontend.ps1   # frontend uniquement
.\scripts\run.ps1            # les deux ensemble
```

---

## ÉTAPE 8 — Utiliser l'exécutable (.exe) déjà compilé

Si vous avez téléchargé `BouclierReseau.exe` (dans `dist/`) :

1. Clic droit sur `BouclierReseau.exe` → « Exécuter en tant qu'administrateur ».
2. L'application se lance (backend + frontend intégrés).
3. Ouvrez http://127.0.0.1:8000 dans votre navigateur.

Pour reconstruire l'exécutable depuis les sources :

```powershell
.\build_exe.ps1
```

Artefact : `dist\BouclierReseau.exe` (one-file, ~32 Mo). Il sert lui-même l'interface web sur `http://127.0.0.1:8000` (frontend/dist embarqué) et stocke les données (règles firewall, historique, quarantaine) dans `data\` à côté de l'exe (mode frozen).

---

## ÉTAPE 9 — Configuration

### 9.1 Backend (.env)

Créez un fichier `backend/.env` (optionnel) pour personnaliser :

```
BOUCLIER_DEBUG=false
BOUCLIER_PORT=8000
BOUCLIER_LOG_LEVEL=INFO
BOUCLIER_MONITOR_INTERVAL=2.0
BOUCLIER_VOICE_ENABLED=true
```

Variables principales :
- `BOUCLIER_PORT` : port du backend (défaut 8000)
- `BOUCLIER_HOST` : hôte (défaut 127.0.0.1)
- `BOUCLIER_DEBUG` : mode débogage (défaut true)
- `BOUCLIER_LOG_LEVEL` : niveau de journalisation (INFO)
- `BOUCLIER_VOICE_ENABLED` : alertes vocales (true)
- `BOUCLIER_FIREWALL_ENABLED` : gestion du pare-feu (true)
- `BOUCLIER_REQUIRE_ADMIN` : exiger l'admin (true)

### 9.2 Frontend (.env)

Dans `frontend/.env` (optionnel) :

```
VITE_WS_URL=ws://127.0.0.1:8000/api/ws
VITE_API_URL=
```

### 9.3 Configuration en direct

Dans l'application, page « Paramètres », modifiez :
- Général : auto-démarrage, intervalle de scan, seuil de trafic, langue.
- Réseau : surveillance UDP, résolution DNS, ports connus, rétention.
- Pare-feu : action par défaut, afficher les règles système.
- Quarantaine : auto-quarantaine, taille/âge max, suppression sécurisée, notification.
- Voix : activation, volume, vitesse, types d'annonces.
- Apparence : thème, couleur d'accent, animations, mode compact, contraste élevé.
- Avancé : niveau de journalisation, export/import de configuration, mode débogage, outils développeur.

Cliquez sur « Enregistrer » pour appliquer. L'indicateur « modifications non sauvegardées » s'affiche tant que vous n'avez pas enregistré.

---

## ÉTAPE 10 — Changer la langue

1. Dans la barre latérale (à gauche), trouvez le sélecteur de langue.
2. Cliquez sur le drapeau français ou anglais.
3. Le choix est mémorisé (localStorage) et persiste après rafraîchissement.

---

## ÉTAPE 11 — Résolution des problèmes courants

**La connexion WebSocket échoue (code 4008)**
- Vérifiez que le frontend tourne sur localhost:5173.
- Ajoutez votre origine à `BOUCLIER_CORS_ORIGINS` si nécessaire.

**Port déjà utilisé (8000 ou 5173)**
```
Get-NetTCPConnection -LocalPort 8000 | Select-Object OwningProcess
Stop-Process -Id <pid>
```

**Erreurs d'import pydantic/pywin32**
```
.\.venv\Scripts\python.exe -c "import pydantic; print(pydantic.VERSION)"
.\.venv\Scripts\python.exe .\.venv\Scripts\pywin32_postinstall.py -install
```

**Accès refusé (connexions / pare-feu)**
- Lancez le backend en tant qu'Administrateur.

**Le frontend n'affiche aucune donnée**
- Vérifiez que `/health` du backend répond : http://127.0.0.1:8000/health
- Vérifiez la console du navigateur (F12).

---

## ÉTAPE 12 — Désinstallation

1. Supprimez le dossier du projet.
2. Supprimez le raccourci bureau (si créé).
3. Optionnel : supprimez l'exception pare-feu (Panneau de configuration → Pare-feu Windows → Paramètres avancés).

---

## Récapitulatif des commandes

```
# Installation
cd C:\Bouclier_Reseau
.\scripts\install.ps1

# Lancement manuel
cd C:\Bouclier_Reseau\backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload

# Dans un second terminal
cd C:\Bouclier_Reseau\frontend
npm run dev

# Ouvrir
http://127.0.0.1:5173
```

Fin du guide.