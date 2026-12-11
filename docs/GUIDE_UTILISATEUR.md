# Guide Utilisateur — Bouclier Réseau

## 1. Prérequis
- Windows 10 ou 11.
- Python 3.14+ installé (cocher "Add Python to PATH").
- Node.js 18+ (pour le frontend).
- Droits administrateur sur le PC.

## 2. Installation pas à pas
1. Télécharger le dossier `Bouclier_Reseau`.
2. Ouvrir PowerShell en tant qu'administrateur.
3. Se placer dans le dossier : `cd "C:\...\Bouclier_Reseau"`.
4. Backend : `cd backend; pip install -r requirements.txt`.
5. Frontend : `cd frontend; npm install`.
6. Lancer : `.\scripts\run.ps1`.

## 3. Lancement en un clic
- Double-cliquer sur `scripts\run.ps1` (ou raccourci bureau).
- Une fenêtre PowerShell s'ouvre brièvement, puis l'application web s'ouvre dans le navigateur.
- L'icône apparaît dans la zone de notification.

## 4. Utilisation
- **Dashboard** : vue d'ensemble trafic et statut, carte géographique mondiale des connexions.
- **Connexions** : liste TCP/UDP actives, résolution DNS.
- **Pare-feu** : règles Bouclier, bloquer/autoriser, compteur de hits par règle.
- **Quarantaine** : fichiers mis en quarantaine, restauration.
- **Logs** : historique.
- **Paramètres** : intervalle, seuil, volume voix, direction pare-feu, modules.
- Lors d'une détection d'inconnu, une boîte de dialogue demande Bloquer/Autoriser.

## 5. Dépannage
- "Accès refusé" : relancer en administrateur.
- "Python non reconnu" : réinstaller Python avec PATH.
- Port déjà utilisé : changer dans config.
- Pare-feu ne s'applique pas : vérifier service Windows Defender Firewall actif.
- Voix muette : vérifier volume > 0 dans Paramètres.

## 6. FAQ
- **Q : Ça ralentit le PC ?** R : Non, surveillance légère toutes les X minutes.
- **Q : Puis-je annuler un blocage ?** R : Oui, via l'onglet Pare-feu ou Quarantaine.
- **Q : Les données sont-elles envoyées ?** R : Non, tout est local.
- **Q : Fonctionne hors ligne ?** R : Oui, sauf résolution DNS.
