# 🎤 SPEECH YOUTUBE - Présentation de Bouclier Réseau v1.0.0
**Langue :** Français  
**Durée estimée :** 12-15 minutes  
**Type de vidéo :** Présentation complète d'une application de sécurité réseau  
**Application lancée en local :** Backend FastAPI sur `http://127.0.0.1:8000` | Frontend React sur `http://127.0.0.1:5173`

---

## 📋 TABLE DES MATIÈRES

1. [Introduction](#1-introduction) (0:00-1:30)
2. [Installation et lancement](#2-installation-et-lancement) (1:30-3:00)
3. [Dashboard - Vue d'ensemble](#3-dashboard-vue-densemble) (3:00-5:00)
4. [Surveillance réseau en temps réel](#4-surveillance-reseau-en-temps-reel) (5:00-7:00)
5. [Firewall et blocage IP](#5-firewall-et-blocage-ip) (7:00-9:00)
6. [Quarantine et isolation des menaces](#6-quarantine-et-isolation-des-menaces) (9:00-10:30)
7. [Alertes et notifications temps réel](#7-alertes-et-notifications-temps-reel) (10:30-11:30)
8. [Rapports et export](#8-rapports-et-export) (11:30-12:30)
9. [Processus et interfaces système](#9-processus-et-interfaces-systeme) (12:30-13:30)
10. [Thème clair/sombre et UX](#10-theme-clair-sombre-et-ux) (13:30-14:30)
11. [Conclusion](#11-conclusion) (14:30-15:00)

---

## 1. INTRODUCTION (0:00 - 1:30)

*(À l'écran : Logo Bouclier Réseau, écran d'accueil de l'application)*

**Bonjour à tous et bienvenue sur cette chaîne !**

Aujourd'hui, je vous présente **Bouclier Réseau**, une application complète de sécurité réseau et de monitoring, développée en local avec une stack moderne : **FastAPI** pour le backend, **React + TypeScript + Vite** pour le frontend, et une interface cyberpunk sombre et élégante.

Bouclier Réseau, c'est un outil tout-en-un qui vous permet de :
- Surveiller toutes vos connexions réseau en temps réel
- Visualiser votre bande passante montante et descendante
- Gérer un pare-feu avec blocage d'IP
- Isoler des fichiers suspects en quarantaine
- Recevoir des alertes en temps réel
- Générer des rapports de sécurité
- Surveiller vos processus et interfaces système

L'application est conçue pour être lancée **entièrement en local** sur votre machine, sans dépendre de services cloud externes. Vos données restent chez vous.

*(À l'écran : Démonstration rapide - navigation entre les pages principales)*

---

## 2. INSTALLATION ET LANCEMENT (1:30 - 3:00)

*(À l'écran : Terminal, dossier du projet, commandes d'installation)*

Commençons par l'installation. Bouclier Réseau se compose de deux parties :

**Le backend**, écrit en Python avec FastAPI. Pour le lancer :
1. Activez l'environnement virtuel Python
2. Installez les dépendances avec `pip install -r requirements.txt`
3. Lancez le serveur avec `uvicorn app.main:app --host 127.0.0.1 --port 8000`

Le backend expose une API REST complète et un WebSocket pour les mises à jour en temps réel.

**Le frontend**, écrit en React et TypeScript avec Vite. Pour le lancer :
1. Installez les dépendances avec `npm install`
2. Lancez le serveur de développement avec `npm run dev`
3. L'application est accessible sur `http://127.0.0.1:5173`

*(À l'écran : Les deux serveurs qui tournent, ouverture du navigateur sur l'URL du frontend)*

Une fois les deux serveurs lancés, vous arrivez sur le **Dashboard**, la page d'accueil de l'application.

---

## 3. DASHBOARD - VUE D'ENSEMBLE (3:00 - 5:00)

*(À l'écran : Page Dashboard avec toutes ses cartes et graphiques)*

Le Dashboard est le cœur de l'application. Il vous donne une vue d'ensemble immédiate de l'état de votre réseau.

**Les cartes de statistiques** affichent en temps réel :
- **Total des connexions** : le nombre de connexions actives sur votre machine
- **Connexions actives** : uniquement les connexions ESTABLISHED
- **Connexions bloquées** : les connexions marquées comme malveillantes
- **Alertes actives** : le nombre d'alertes non acquittées
- **Éléments en quarantaine** : les fichiers isolés
- **Blocages actifs** : les IP actuellement bloquées par le firewall

Vous pouvez cliquer sur chaque carte pour voir plus de détails.

**Le graphique de bande passante** affiche l'utilisation montante et descendante en temps réel. Les données sont récupérées via l'API backend et s'actualisent automatiquement toutes les 30 secondes. Vous voyez immédiatement si votre réseau est sollicité ou non.

**Le donut de répartition par protocole** montre la proportion de connexions TCP, UDP et ICMP.

**Le top des processus par bande passante** vous montre quels programmes consomment le plus de bande passante, avec un code couleur selon leur niveau de menace (vert = sûr, orange = suspect, rouge = malveillant).

**Le flux d'activité récent** affiche chronologiquement les alertes, les connexions suspectes et les événements système.

*(À l'écran : Démonstration - clic sur les cartes, observation des mises à jour en temps réel)*

---

## 4. SURVEILLANCE RÉSEAU EN TEMPS RÉEL (5:00 - 7:00)

*(À l'écran : Page Network avec tableau des connexions)*

Passons maintenant à la page **Network**, qui est le centre de surveillance détaillé de vos connexions réseau.

Ici, vous voyez **toutes les connexions actives** de votre machine avec pour chacune :
- Le processus propriétaire (nom et PID)
- L'adresse locale et distante
- Les ports locaux et distants
- Le protocole (TCP ou UDP)
- L'état de la connexion (ESTABLISHED, LISTEN, etc.)
- La direction (inbound ou outbound)
- Le niveau de menace (sûr, suspect, malveillant)
- Les octets envoyés et reçus

Vous pouvez filtrer les connexions par :
- **Recherche textuelle** sur le nom du processus ou les adresses IP
- **Protocole** (TCP, UDP, etc.)
- **État** de la connexion
- **Direction** (entrant ou sortant)
- **Niveau de menace**

Chaque ligne du tableau est interactive et vous pouvez sélectionner plusieurs connexions pour des actions en masse.

*(À l'écran : Démonstration - filtres en action, sélection de connexions)*

---

## 5. FIREWALL ET BLOCAGE IP (7:00 - 9:00)

*(À l'écran : Page Firewall avec règles et blocage IP)*

La page **Firewall** vous permet de gérer la sécurité de votre réseau de manière proactive.

**Règles de pare-feu** :
Vous pouvez créer des règles pour autoriser, bloquer ou simplement surveiller le trafic. Chaque règle spécifie :
- Un nom descriptif
- L'action (allow, block, monitor)
- La direction (inbound, outbound, both)
- Le protocole (TCP, UDP, ICMP, ANY)
- Les ports et adresses concernés
- Le programme cible
- Le profil réseau (domain, private, public, all)

**Blocage d'IP** :
Une fonctionnalité clé est le blocage d'adresses IP spécifiques. Vous pouvez :
- Ajouter une IP à la liste de blocage manuellement
- Utiliser le bouton **"Auto-bloquer toutes les menaces"** pour bloquer automatiquement toutes les IP marquées comme malveillantes
- Débloquer une IP individuellement
- Débloquer toutes les IP d'un coup

La liste des IP bloquées s'affiche avec la raison du blocage, la date et si le blocage est manuel ou automatique.

*(À l'écran : Démonstration - création d'une règle, blocage d'une IP, auto-blocage)*

---

## 6. QUARANTINE ET ISOLATION DES MENACES (9:00 - 10:30)

*(À l'écran : Page Quarantine avec liste de fichiers isolés)*

La page **Quarantine** est votre coffre-fort pour les fichiers suspects. Lorsqu'une menace est détectée, elle peut être isolée ici pour empêcher tout dommage.

Pour chaque élément en quarantaine, vous voyez :
- Le nom du fichier et son extension (avec icône correspondante)
- Le chemin d'origine et le chemin de quarantaine
- La taille du fichier
- Le type de menace (virus, trojan, ransomware, spyware, etc.)
- La sévérité (critique, élevée, moyenne, faible)
- Le processus à l'origine de la détection
- L'empreinte SHA256 du fichier
- La date de détection et de mise en quarantaine

**Actions disponibles sur chaque élément** :
- **Restaurer** : remet le fichier à son emplacement d'origine (nécessite des privilèges administrateur)
- **Restauration vers un emplacement personnalisé** : choisissez où remettre le fichier
- **Supprimer définitivement** : efface le fichier de la quarantaine
- **Effacement sécurisé** : écrase physiquement les données du fichier avant suppression (méthodes : single-pass, DoD 5220.22-M, Gutmann)
- **Voir sur VirusTotal** : ouvre l'analyse du fichier sur VirusTotal
- **Copier le hash SHA256** ou **copier le chemin**

Vous pouvez aussi importer manuellement des fichiers en les glissant-déposant dans la zone dédiée.

*(À l'écran : Démonstration - détails d'un élément en quarantaine, effacement sécurisé)*

---

## 7. ALERTES ET NOTIFICATIONS TEMPS RÉEL (10:30 - 11:30)

*(À l'écran : Page Alerts avec liste d'alertes)*

Le système d'**alertes** de Bouclier Réseau vous informe immédiatement de tout événement de sécurité important.

Les alertes sont classées par type :
- **Connexion** : nouvelle connexion suspecte détectée
- **Firewall** : règle créée ou IP bloquée
- **Quarantine** : fichier mis en isolation
- **Système** : événement du système
- **Réseau** : anomalie réseau (scan de ports, etc.)
- **Menace** : menace confirmée

Chaque alerte a un niveau de sévérité :
- **Info** (bleu) : information générale
- **Warning** (orange) : attention requise
- **Critical** (rouge) : menace critique, action immédiate nécessaire

Vous pouvez :
- **Acquitter** une alerte pour la marquer comme lue
- **Rejeter** une alerte pour la masquer du flux
- **Acquitter tout** d'un coup
- **Exporter** les alertes en CSV ou JSON

Les alertes apparaissent également en temps réel via des **toasts** en haut à droite de l'écran, et des **notifications desktop** pour les alertes critiques.

*(À l'écran : Démonstration - nouvelle alerte, toast, acquittement)*

---

## 8. RAPPORTS ET EXPORT (11:30 - 12:30)

*(À l'écran : Page Reports avec génération de rapports)*

La page **Reports** vous permet de générer et d'exporter des rapports de sécurité complets.

Vous pouvez créer des rapports de différents types :
- **Rapport de sécurité** : synthèse des menaces et alertes
- **Rapport de trafic** : analyse de la bande passante et des connexions
- **Rapport de menaces** : détail des menaces détectées et bloquées

Les formats d'export disponibles sont :
- **JSON** : pour une utilisation programmatique
- **CSV** : pour l'ouverture dans Excel ou un tableur
- **HTML** : pour un rapport lisible dans un navigateur

Une fois généré, vous pouvez télécharger le rapport ou le consulter directement dans l'application. Les rapports sont horodatés et conservés dans l'historique.

*(À l'écran : Démonstration - génération d'un rapport, téléchargement)*

---

## 9. PROCESSUS ET INTERFACES SYSTÈME (12:30 - 13:30)

*(À l'écran : Pages Interfaces et ProcessMonitor)*

Deux pages supplémentaires complètent la surveillance système.

**Interfaces réseau** :
Affiche toutes les interfaces de votre machine (Ethernet, Wi-Fi, Bluetooth, Loopback) avec pour chacune :
- L'adresse MAC
- Les adresses IP (IPv4 et IPv6)
- Les octets envoyés et reçus
- Les paquets transmis
- L'état de l'interface (active ou inactive)

**Moniteur de processus** :
Affiche tous les processus en cours avec leur consommation :
- CPU et mémoire RAM
- Nombre de connexions actives
- Nombre de threads
- Statut (running, sleeping, zombie)
- Niveau de menace associé

Vous pouvez rechercher un processus par nom, trier par colonne, et rafraîchir la liste à la demande.

*(À l'écran : Démonstration - tableau des interfaces, tableau des processus)*

---

## 10. THÈME CLAIR/SOMBRE ET UX (13:30 - 14:30)

*(À l'écran : Bouton de basculement de thème, changement de thème en direct)*

Bouclier Réseau propose un **système de thème complet** avec trois modes :
- **Sombre** : le mode par défaut, idéal pour une utilisation de nuit ou dans l'obscurité
- **Clair** : un thème lumière propre et professionnel pour le jour
- **Système** : suit automatiquement les préférences de votre système d'exploitation

Le passage d'un thème à l'autre est animé en douceur avec une transition de 400ms. Toutes les cartes, les graphiques, les boutons et les tableaux s'adaptent automatiquement.

L'interface utilise **framer-motion** pour des animations fluides :
- Entrée en scène des éléments au chargement
- Transitions entre les pages
- Effets de survol sur les boutons et cartes
- Animations de chargement (skeletons) pendant la récupération des données

L'application est **responsive** et s'adapte aux différentes tailles d'écran, avec une barre latérale qui se replie sur mobile.

*(À l'écran : Basculement thème sombre → clair → système)*

---

## 11. CONCLUSION (14:30 - 15:00)

*(À l'écran : Récapitulatif des fonctionnalités, appel à l'action)*

Voilà pour cette présentation complète de **Bouclier Réseau v1.0.0** !

Nous avons vu ensemble :
- Le **Dashboard** avec ses cartes de stats et son graphique de bande passante
- La **surveillance réseau** avec filtrage avancé des connexions
- Le **Firewall** avec création de règles et blocage d'IP
- La **Quarantine** avec restauration et effacement sécurisé
- Les **Alertes** en temps réel avec notifications
- Les **Rapports** exportables en plusieurs formats
- Le **monitoring des processus et interfaces système**
- Le **thème clair/sombre** entièrement fonctionnel

L'application est entièrement **open source** et disponible sur GitHub. Vous pouvez la cloner, l'installer en local et l'adapter à vos besoins.

N'hésitez pas à :
- ⭐ Mettre une étoile au dépôt
- 🍴 Forker le projet
- 🐛 Signaler des bugs ou proposer des améliorations
- 📺 S'abonner à la chaîne pour d'autres présentations

Merci d'avoir regardé, et à bientôt pour la prochaine vidéo !

*(À l'écran : Logo Bouclier Réseau, URL du GitHub, bouton s'abonner)*

---

## 📝 NOTES POUR L'ÉDITEUR

- **B-roll suggéré** : captures d'écran de chaque page, mouvements de souris sur les filtres, basculement de thème
- **Musique** : musique tech/cyberpunk discrète en arrière-plan
- **Effets sonores** : bip pour les alertes, son de clic pour les interactions
- **Sous-titres** : inclure tous les termes techniques en français avec les équivalents anglais entre parenthèses

---

## 🔗 LIENS

- **GitHub** : https://github.com/Brainfeed-1996/bouclier-reseau
- **Backend API** : http://127.0.0.1:8000/docs (documentation Swagger)
- **Frontend** : http://127.0.0.1:5173
