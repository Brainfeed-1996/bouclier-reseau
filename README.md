# Bouclier Réseau

Application de surveillance et de protection réseau en temps réel.  
**Olivier Robert-Duboille** — tous droits réservés.

## Description

Bouclier Réseau est une application complète de monitoring réseau et de sécurité, composée :

- d'un **backend Python** (FastAPI) assurant la collecte des connexions, la gestion du pare-feu, la mise en quarantaine, les alertes vocales et la journalisation ;
- d'un **frontend React/TypeScript** (Vite + Tailwind) offrant un tableau de bord interactif, des graphiques en temps réel, la gestion des règles de pare-feu et des rapports.

## Fonctionnalités

- Surveillance des connexions réseau en temps réel (WebSocket)
- Tableau de bord avec statistiques et graphiques
- Gestion des règles de pare-feu
- Mise en quarantaine des menaces
- Alertes et notifications vocales
- Historique des alertes et rapports
- Thème clair/sombre

## Architecture

```
Bouclier_Reseau/
├── backend/          # API FastAPI
│   ├── app/
│   │   ├── api/      # Routes
│   │   ├── core/     # Config & sécurité
│   │   ├── models/   # Modèles de données
│   │   ├── services/ # Services métier
│   │   └── utils/    # Utilitaires
├── frontend/         # Application React (Vite)
├── assets/           # Icônes et manifeste
├── docs/             # Documentation
└── build_exe.ps1     # Script de build Windows
```

## Prérequis

- Python 3.11+
- Node.js 18+
- Windows (pour le build .exe)

## Installation

### Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Build (Windows)

```powershell
.\build_exe.ps1
```

## Licence

Propriétaire — Copyright © 2026 Olivier Robert-Duboille. Tous droits réservés.  
Voir le fichier [LICENSE](LICENSE).
