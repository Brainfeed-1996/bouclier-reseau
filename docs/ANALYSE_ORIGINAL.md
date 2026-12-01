# Analyse du Script Original `Bouclier_Surveillance_Reseau.txt`

## Langage

PowerShell 5.1+ (script `.txt` exécuté via `powershell.exe`).

## Objectif général

Outil de **surveillance réseau** + **gestion du Pare-feu Windows** + **quarantaine**. Surveille les connexions TCP/UDP actives, détecte les programmes inconnus et les ports inhabituels, demande à l'utilisateur de bloquer/autoriser, et applique les règles via le Pare-feu Windows. Fournit une interface graphique WinForms à onglets, une icône de zone de notification et des alertes vocales.

## Composants clés

### 1. Auto-élévation administrateur + masquage console
- Vérifie `WindowsPrincipal.IsInRole(Administrator)`.
- Si non admin : relance via `Start-Process powershell.exe ... -Verb RunAs -WindowStyle Hidden` puis quitte.
- Masque la fenêtre console via P/Invoke `user32.ShowWindow(..., 0)`.

### 2. Synthèse vocale
- `System.Speech.Synthesis.SpeechSynthesizer` avec volume/rate configurables.
- Fonction `Parler` avec mode urgent (volume +20, rate 0, préfixe "Attention.").

### 3. Règles Pare-feu Windows
- `Ajouter-ReglePareFeu` : crée des règles `New-NetFirewallRule` (Allow/Block), directions Inbound/Outbound/Both, protocole/port optionnels, nettoie les règles opposées.
- `Executer-BlocageComplet` : arrête le processus, ajoute règle Block, déplace l'exe en quarantaine si activé.

### 4. Interface graphique (WinForms, 3 onglets)
- Onglet "Bloqués / Quarantaine" : ListBox des règles `Bouclier_Blocage_*` + fichiers quarantaine, bouton débloquer/restaurer.
- Onglet "Autorisés (Pare-feu)" : règles `Bouclier_Autorise_*` + session, bouton révoquer.
- Onglet "Configuration & Modules" : direction pare-feu, quarantaine, UDP, ports, intervalle, seuil trafic, volume voix.

### 5. Cycle de surveillance réseau
- `Executer-CycleSurveillance` : mesure trafic entrant/sortant, collecte TCP (Established/Listen) + UDP endpoints, pour chaque processus :
  - Contrôle 1 : programme inconnu → boîte de dialogue bloquer/autoriser.
  - Contrôle 2 : port inhabituel → boîte de dialogue.
  - Alerte si trafic sortant > seuil (Mo).
- Rapport écrit dans `Rapport_Reseau.txt`, logs bloqués/autorisés.

### 6. Icône zone de notification
- `NotifyIcon` avec menu contextuel (Gestionnaire, Scan maintenant, Quitter), double-clic ouvre le gestionnaire.
- `Timer` déclenche le cycle à intervalle configurable.

### 7. Inventaire initial
- Parcourt dossiers ProgramFiles, System32, etc. pour pré-remplir la liste des programmes autorisés.
- Charge les programmes déjà autorisés dans le pare-feu depuis les règles existantes.

## Pourquoi ça ne marche pas pour un non-technicien

- **Droits admin requis** : auto-élévation UAC, peut effrayer/bloquer.
- **Politique d'exécution PowerShell** : `.txt` non exécutable directement, besoin de `ExecutionPolicy Bypass`.
- **Fenêtre console masquée** : utilisateur ne voit rien au lancement.
- **Dépendance .NET/WinForms/Speech** : présents sur Windows mais versions variables.
- **Pas d'installateur**, pas de raccourci simple, pas de guide.
- **Modifications destructives** : déplacement d'exécutables en quarantaine, règles pare-feu.

## Dépendances / prérequis

- Windows 10/11.
- PowerShell 5.1+.
- .NET Framework (System.Speech, System.Windows.Forms, System.Drawing).
- Droits administrateur.
- Accès réseau pour DNS reverse lookup.
- Modules PowerShell : `NetTCPIP`, `NetSecurity` (intégré).

## Fichiers générés

- `~/Desktop/Surveillance_Reseau_Logs/` : config.json, Rapport_Reseau.txt, Applications_Bloquees.txt, Applications_Autorisees.txt
- `~/Desktop/Quarantaine_Reseau/` : fichiers `.quarantaine`
- Raccourcis bureau : "Applications Bloquees.lnk", "Applications Autorisees.lnk"
