# 🎬 SPEECH YOUTUBE — BOUCLIER RÉSEAU — Script intégral détaillé en français

> **Application :** Bouclier Réseau (Network Shield) — Surveillance & sécurité réseau 100% locale  
> **Version :** 1.1.1  
> **Langue du speech :** Français intégral (toujours en français, sauf si passage explicite en anglais)  
> **Thème par défaut :** sombre (cyberpunk)  
> **Durée totale estimée :** 120 à 150 minutes  
> **Format :** fichier .md contenant exclusivement ce que le présentateur doit dire, avec les actions à l'écran et les clics précis  
> **Règle d'or :** la partie technique (architecture, code, stack, coulisses) est réservée à la fin du document  

---

## 📋 TABLE DES MATIÈRES

| Section | Titre | Durée estimée |
|---------|-------|---------------|
| 0 | Fiche d'identité & pré-vol | 10 min |
| 1 | Plan narratif & arc émotionnel | 4 min |
| 2 | Introduction mémorable (cold open) | 6 min |
| 3 | Lancement & installation en direct | 8 min |
| 4 | Dashboard — le cœur du bouclier | 12 min |
| 5 | Surveillance réseau (Network Monitor) | 16 min |
| 6 | Interfaces & processus | 10 min |
| 7 | Pare-feu (Firewall) | 16 min |
| 8 | Quarantaine | 14 min |
| 9 | Alertes & notifications | 16 min |
| 10 | Rapports & export | 14 min |
| 11 | Thème, UX & accessibilité | 8 min |
| 12 | Paramètres & configuration live | 10 min |
| 13 | États vides, erreurs & robustesse | 5 min |
| 14 | Zoom technique & coulisses (architecture) | 18 min |
| 15 | Culture ingénierie, réflexions & sociétal | 12 min |
| 16 | Roadmap, améliorations & carte blanche | 10 min |
| 17 | Conclusion percutante | 6 min |
| 18 | Aide-mémoire tournage & notes éditeur | 5 min |
| **TOTAL** | | **~190 min (3h10)** |

---

## 0. FICHE D'IDENTITÉ & PRÉ-VOL (0:00-10:00)

### 0.1 Identité de l'application

**[À l'écran : page d'accueil de l'application, logo Bouclier Réseau, curseur custom cyberpunk se déplaçant lentement sur les cartes de statistiques]**

**À dire :**
« Bonjour à toutes et à tous, et bienvenue sur cette chaîne. Aujourd'hui, je vous propose une plongée complète, exhaustive et sans concession dans une application que j'ai conçue et développée : Bouclier Réseau. C'est un bouclier réseau, un outil de surveillance et de protection de votre machine, pensé pour être utilisé entièrement en local, sur votre propre ordinateur, sans aucun serveur distant, sans aucun cloud, sans aucune donnée qui quitte votre poste. Bouclier Réseau, version 1.1.1, sous licence MIT, c'est plus de mille clés de traduction en français par défaut, une interface cyberpunk sombre et élégante, un monitoring en temps réel via WebSocket, un pare-feu, une quarantaine, un générateur de rapports, et bien plus encore. Dans cette vidéo, je vais vous montrer tout, de A à Z, chaque clic, chaque page, chaque paramètre, chaque ligne de code, sans rien cacher. Préparez-vous : c'est long, c'est détaillé, c'est complet, et c'est en français. »

### 0.2 Checklist pré-vol (5 min avant REC)

**[À l'écran : écran divisé, à gauche un terminal montrant le backend en cours d'exécution, à droite le navigateur affichant http://127.0.0.1:5173]**

**À dire :**
« Avant de commencer l'enregistrement, voici la checklist que je vérifie toujours. Premièrement, le backend doit être lancé, avec les logs "startup complete" visibles dans le terminal. Deuxièmement, le frontend doit charger sans aucune erreur dans la console du navigateur, accessible avec la touche F12. Troisièmement, les ports 8000 et 5173 doivent être libres. Quatrièmement, le mode sombre doit être actif par défaut, car c'est le thème par défaut de l'application. Cinquièmement, les notifications du système d'exploitation doivent être désactivées, en mode présentation, pour éviter qu'une notification intempestive ne vienne couper le flux de la vidéo. Sixièmement, les scènes OBS doivent être prêtes et testées. Septièmement, le micro doit être testé, avec un niveau correct et sans souffle. Huitièmement, un test à blanc de deux minutes doit avoir été effectué. Neuvièmement, les données de test doivent être prêtes, avec une adresse IP 192.168.1.100 et un fichier démo en quarantaine. Dixièmement, le navigateur doit être en plein écran, à zoom 100%, avec la barre d'onglets masquée. Onzième, le curseur custom doit être activé et visible à l'écran. Douzième, le backend doit être lancé en administrateur, car certaines fonctionnalités comme le pare-feu, la quarantaine et l'effacement sécurisé nécessitent des privilèges élevés. Treizième, l'endpoint http://127.0.0.1:8000/api/health doit répondre avec un code 200. Quatorzième, l'endpoint /api/connections doit retourner des connexions, et pas un tableau vide. Quinzième, /api/stats doit afficher bandwidth_up_bps et bandwidth_down_bps avec des valeurs non nulles. Seizième, /api/stats/bandwidth doit retourner des samples avec des timestamps valides. »

### 0.3 Commandes de lancement (à montrer à l'écran)

**[À l'écran : terminal PowerShell, taper les commandes une par une]**

**À dire :**
« Voici comment lancer l'application. Pour le backend, sur le port 8000, je me place dans le dossier backend, j'active l'environnement virtuel Python avec la commande .venv\Scripts\activate, puis je lance le serveur avec la commande python -m uvicorn app.main:app --host 127.0.0.1 --port 8000. Pour le frontend, sur le port 5173, je me place dans le dossier frontend, et je lance le serveur de développement avec la commande npm run dev. Une fois les deux serveurs lancés, l'application est accessible à l'adresse http://127.0.0.1:5173, l'API à l'adresse http://127.0.0.1:8000, la documentation interactive Swagger à l'adresse http://127.0.0.1:8000/docs, et l'endpoint de santé à l'adresse http://127.0.0.1:8000/api/health. »

### 0.4 Raccourcis clavier à démontrer

**[À l'écran : application ouverte, appuyer sur chaque raccourci pour montrer l'effet]**

**À dire :**
« Je vais également vous montrer plusieurs raccourcis clavier tout au long de la vidéo. Appuyer sur le point d'interrogation ouvre l'aide des raccourcis. Ctrl+F lance la recherche globale. Ctrl+K ouvre la palette de commandes. La touche Échap ferme les modales et les panneaux ouverts. Et sur la page Network, Ctrl+E permet d'exporter les données affichées. »

### 0.5 Scènes OBS (à préparer)

**[À l'écran : capture des différentes scènes OBS]**

**À dire :**
« Pour l'enregistrement, j'utilise OBS Studio avec plusieurs scènes préparées. La scène Cam+Écran est utilisée pour l'introduction et la conclusion, avec ma caméra et l'écran du navigateur sur le Dashboard. La scène Plein écran app est utilisée pour la démonstration page par page, avec uniquement le navigateur en plein écran. La scène Split code/app est destinée au zoom technique, avec à gauche un éditeur de code montrant les fichiers sources, et à droite l'application en direct. La scène Terminal+Nav sert pour le lancement et l'exploration de Swagger, avec le terminal en haut et le navigateur en bas. Et la scène Macro est utilisée pour les transitions, avec un plein écran de l'application et un zoom sur le curseur. »

---

## 1. PLAN NARRATIF & ARC ÉMOTIONNEL (10:00-14:00)

**[À l'écran : tableau blanc ou diapositive montrant le fil rouge de la présentation]**

**À dire :**
« Le fil rouge de cette présentation est simple : d'abord le problème, votre réseau qui est une boîte noire, puis la solution, Bouclier Réseau, puis une démo complète page par page, puis un zoom technique sur les coulisses, puis des réflexions sur l'ingénierie et la société, puis une conclusion, et enfin un appel à l'engagement. L'arc émotionnel progresse de la gravité et de la curiosité dans l'introduction, à l'enthousiasme accéléré lors de la démo rapide des fonctionnalités, puis au ton posé et pédagogique pour chaque page et chaque clic, puis à une solennité technique lors du zoom sur l'architecture et le code, puis à une réflexion sociétale sur la souveraineté numérique, et enfin à une chaleur engageante pour la conclusion, avec un appel à liker, commenter et s'abonner. »

---

## 2. INTRODUCTION MÉMORABLE — COLD OPEN (14:00-20:00)

### Scène 1 — Cold open (14:00-17:00)

**[À l'écran : scène Cam+Écran, navigateur sur http://127.0.0.1:5173 déjà chargé, curseur custom cyberpunk sur les cartes de statistiques du Dashboard]**

**Actions détaillées :**
1. Ouvrir l'URL http://127.0.0.1:5173 dans le navigateur
2. Attendre le chargement complet, jusqu'à la disparition totale des skeletons de chargement
3. Déplacer lentement le curseur sur les cartes de statistiques : Total des connexions, Bande passante, Alertes, Quarantaine
4. Regarder directement la caméra avec un ton grave et posé

**À dire :**
« Bonjour et bienvenue. Aujourd'hui, on va parler de quelque chose que vous utilisez toutes les secondes, mais que vous ne voyez jamais : votre réseau. Votre ordinateur, en ce moment même, dialogue avec des dizaines, des centaines de serveurs à travers le monde. Chrome qui appelle Google, Discord qui discute avec ses serveurs, Windows Update qui vérifie des correctifs, votre navigateur qui résout des noms de domaine... C'est une ville qui ne dort jamais, une autoroute invisible où circulent des milliers de paquets par seconde. Et vous ? Vous ne voyez rien. Votre réseau est une boîte noire. »

**Plan B :**
Si le chargement de l'application est plus lent que prévu, attendre trois secondes en silence, puis reprendre le speech sans commenter le délai.

### Scène 2 — Qui suis-je et pourquoi cette vidéo (17:00-20:00)

**[À l'écran : même scène Cam+Écran, curseur se déplaçant sur la sidebar gauche]**

**À dire :**
« Je m'appelle Xavier. Je développe des logiciels, et j'ai construit Bouclier Réseau parce que j'en avais assez de ne pas savoir ce que mon ordinateur faisait dans mon dos. Ce n'est pas un produit commercial. C'est un projet open source, sous licence MIT, fait par une personne, pour reprendre le contrôle de son réseau. Cette vidéo, ce n'est pas une publicité de trente secondes. C'est un tour complet. Une visite guidée de chaque pièce, de chaque tuyau, de chaque boulon. On va passer ensemble plus de deux heures à l'intérieur de l'application. Alors installez-vous confortablement, prenez un café, et ouvrons cette boîte noire. »

---

## 3. LANCEMENT & INSTALLATION EN DIRECT (20:00-28:00)

### Scène 3 — Les deux serveurs (20:00-24:00)

**[À l'écran : scène Terminal+Nav, split avec terminal en haut et navigateur en bas]**

**Actions détaillées :**
1. Cliquer dans le terminal backend
2. Taper : cd backend puis Entrée
3. Taper : .venv\Scripts\activate puis Entrée
4. Attendre l'activation de l'environnement virtuel
5. Taper : python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 puis Entrée
6. Attendre les lignes de logs indiquant "startup complete"
7. Cliquer dans le second terminal
8. Taper : cd frontend puis Entrée
9. Taper : npm run dev puis Entrée
10. Attendre le message "Vite ready in X ms"
11. Ouvrir le navigateur web
12. Cliquer dans la barre d'adresse, sélectionner tout, taper : http://127.0.0.1:5173 puis Entrée
13. Attendre le chargement complet du Dashboard
14. Ouvrir un nouvel onglet dans le navigateur
15. Cliquer dans la barre d'adresse, taper : http://127.0.0.1:8000/docs puis Entrée
16. Attendre le chargement de Swagger UI

**À dire :**
« Deux serveurs. Deux ports. Une seule application. Le backend, c'est FastAPI sur le port 8000. C'est lui qui parle à Windows, qui interroge psutil, qui lit les connexions réseau, qui gère le pare-feu, qui isole les fichiers en quarantaine. Le frontend, c'est React avec Vite sur le port 5173. C'est l'interface que vous voyez, le tableau de bord, les graphiques, les boutons. Et entre les deux ? Un WebSocket. Un fil en temps réel qui pousse les données dès qu'elles changent. Pas de rafraîchissement manuel. Pas d'attente. Tout arrive en direct. Regardez ici : /docs. FastAPI nous offre la documentation interactive automatiquement, via Swagger. Chaque endpoint est listé, documenté, testable depuis le navigateur. /api/connections, /api/firewall/rules, /api/quarantine, /api/stats, /api/ws. C'est transparent. C'est auditable. Et surtout — retenez ceci — aucune donnée ne quitte votre machine. Pas de cloud. Pas de serveur distant. Votre réseau reste chez vous. Point final. »

**Plan B :**
Si un port est déjà utilisé, montrer la commande Get-NetTCPConnection -LocalPort 8000 pour identifier le processus bloquant, puis expliquer comment changer le port via la variable d'environnement BOUCLIER_PORT.

**Détail clic :**
Clic gauche sur la barre d'adresse du navigateur, sélectionner tout le texte, taper l'URL, appuyer sur Entrée, attendre l'apparition du Dashboard avec ses skeletons qui se résorbent progressivement.

### Scène 4 — Vérification de l'API et de Swagger (24:00-28:00)

**[À l'écran : onglet Swagger UI ouvert, survol des différents endpoints]**

**Actions détaillées :**
1. Survoler l'endpoint GET /api/connections
2. Cliquer sur "Try it out" puis sur "Execute"
3. Observer la réponse JSON avec la liste des connexions
4. Survoler l'endpoint GET /api/stats
5. Cliquer sur "Try it out" puis sur "Execute"
6. Observer les statistiques de bande passante et de connexions
7. Survoler l'endpoint GET /api/health
8. Cliquer sur "Try it out" puis sur "Execute"
9. Observer le statut de santé du système

**À dire :**
« Dans Swagger, vous pouvez tester chaque endpoint directement depuis votre navigateur. Voici par exemple l'endpoint GET /api/connections : je clique sur "Try it out", puis sur "Execute", et j'obtiens la liste complète des connexions actives au format JSON. De même pour GET /api/stats, qui me donne les statistiques de bande passante montante et descendante, le nombre de connexions, et d'autres indicateurs. Et GET /api/health me confirme que le serveur est en bonne santé. Tout est documenté, tout est testable, tout est transparent. Vous n'avez pas besoin de deviner ce que l'API fait : elle vous le montre. »

---

## 4. DASHBOARD — LE CŒUR DU BOUCLIER (28:00-40:00)

### Scène 5 — Arrivée sur le Dashboard (28:00-30:30)

**[À l'écran : scène Plein écran app, zoom léger sur les cartes de statistiques]**

**Actions détaillées :**
1. Vérifier que nous sommes sur http://127.0.0.1:5173 (route racine /)
2. Attendre que les skeletons de chargement disparaissent et que les données s'affichent
3. Déplacer le curseur sur chaque carte de statistique, l'une après l'autre
4. Cliquer sur le bouton "Analyser maintenant" dans les actions rapides
5. Attendre le toast de confirmation "Analyse initiée"
6. Observer la mise à jour des compteurs animés (AnimatedCounter)
7. Observer le graphique en anneau des protocoles (TCP, UDP, ICMP) se remplir
8. Observer le top des processus par bande passante
9. Observer le flux d'activité récent en bas de page

**À dire :**
« Nous y sommes. Le Dashboard. C'est le poste de commande de Bouclier Réseau. Six cartes de statistiques en temps réel : le total des connexions, les connexions actives, les connexions bloquées, les alertes, les éléments en quarantaine, et les blocages actifs. Chaque chiffre est un AnimatedCounter : il compte en direct, avec une animation fluide, sans saut brutal. Le graphique de bande passante montante et descendante se remplit en direct via WebSocket, toutes les deux secondes côté backend, avec trente secondes d'historique côté graphique. Le donut montre la répartition TCP, UDP, ICMP. Le top processus affiche qui consomme le plus de bande passante, avec un code couleur : vert pour sûr, orange pour suspect, rouge pour malveillant. Et en bas, le flux d'activité chronologique : qui s'est connecté, quand, et avec quel niveau de menace. »

**Détail clic :**
Clic gauche sur "Analyser maintenant", attendre le toast de confirmation en haut à droite, observer les compteurs se mettre à jour.

**Plan B :**
Si le tableau est vide, déclencher un scan manuel via POST /api/scan depuis Swagger ou le bouton Refresh.

### Scène 6 — L'indicateur de connexion et le sélecteur de thème (30:30-33:00)

**[À l'écran : même scène, zoom sur le header du Dashboard]**

**Actions détaillées :**
1. Cliquer sur l'indicateur de statut (StatusIndicator) : vert si connecté, rouge sinon
2. Cliquer sur le bouton de bascule de thème (ThemeToggleButton)
3. Observer le passage du thème sombre au thème clair, puis au thème système, puis de nouveau au thème sombre (transition de 400 millisecondes)
4. Cliquer sur l'indicateur d'auto-actualisation (AutoRefreshIndicator)
5. Changer l'intervalle de rafraîchissement (2 secondes, 5 secondes, 10 secondes, 30 secondes)

**À dire :**
« En haut de la page, l'indicateur de connexion WebSocket. Vert : le bouclier est en ligne, le flux temps réel est actif. Rouge : déconnecté, et le frontend tente de se reconnecter automatiquement toutes les deux secondes. Vous voyez ce petit bouton en forme d'œil ? C'est le sélecteur de thème. Sombre par défaut — mode cyberpunk. Clair pour le jour. Système pour suivre le thème de votre Windows. La transition dure 400 millisecondes, douce, avec les variables CSS qui s'adaptent. Et cet indicateur d'auto-actualisation : vous choisissez à quelle fréquence le Dashboard se rafraîchit. Deux secondes par défaut. C'est rapide. Très rapide. Peut-être trop pour certains, parfait pour d'autres. »

### Scène 7 — Les cartes de statistiques en détail (33:00-36:00)

**[À l'écran : même scène, survol lent de chaque carte de statistique]**

**Actions détaillées :**
1. Survoler la carte "Total des connexions" — afficher l'infobulle riche
2. Survoler la carte "Connexions actives"
3. Survoler la carte "Bande passante montante" — observer le sparkline (mini graphique SVG)
4. Survoler la carte "Bande passante descendante"
5. Survoler la carte "Alertes" — observer le badge pulse si une alerte est critique
6. Survoler la carte "Quarantaine"

**À dire :**
« Chaque carte est interactive. Passez la souris, et une infobulle riche apparaît : titre, description, raccourci clavier, lien vers la documentation. C'est l'aide contextuelle, partout dans l'application. Le sparkline sous chaque carte montre l'évolution des soixante dernières minutes. Une tendance à la hausse ? Une flèche verte. À la baisse ? Une flèche rouge. Vous voyez d'un coup d'œil si votre réseau s'emballe ou se calme. Et si une alerte critique arrive, le badge pulse. Impossible à manquer. »

### Scène 8 — Le flux d'activité et les actions rapides (36:00-40:00)

**[À l'écran : même scène, scroll vers le bas]**

**Actions détaillées :**
1. Scroller vers le flux d'activité récent (ActivityFeed)
2. Cliquer sur la croix (X) pour masquer une alerte du flux
3. Cliquer sur chaque bouton des Quick Actions, l'un après l'autre :
   - "Analyser maintenant" → navigation vers le scan
   - "Ouvrir le pare-feu" → navigation vers /firewall
   - "Voir la quarantaine" → navigation vers /quarantine
   - "Paramètres" → navigation vers /settings
4. Observer le toast de succès après chaque action

**À dire :**
« Le flux d'activité est chronologique. Alertes, connexions, événements système. Vous pouvez masquer une alerte individuellement — elle reste dans l'historique, mais disparaît du flux principal. Et les quick actions : quatre raccourcis. Analyser maintenant relance un scan complet du réseau. Ouvrir le pare-feu vous emmène directement sur la page Firewall. Voir la quarantaine, direction la page Quarantine. Paramètres, pour tout configurer. Chaque bouton a son infobulle, son icône, son retour visuel au clic. C'est pensé pour être utilisé vite, sans chercher. »

---

## 5. SURVEILLANCE RÉSEAU — NETWORK MONITOR (40:00-56:00)

### Scène 9 — Accès à la page Network (40:00-41:30)

**[À l'écran : scène Plein écran app]**

**Actions détaillées :**
1. Cliquer sur le lien "Network" dans la sidebar gauche
2. Attendre la transition de page (Framer Motion, opacité et glissement, 280 millisecondes)
3. Vérifier que l'URL est http://127.0.0.1:5173/network
4. Observer le badge "X live" à côté du titre de la page

**À dire :**
« Page Network. Le moniteur réseau. Toutes les connexions TCP et UDP actives, en direct, attribuées à leur processus propriétaire avec le PID. Chaque ligne est une connexion. Chaque connexion a une histoire : qui l'a ouverte, vers où, sur quel port, dans quel état, et surtout — quel niveau de menace. C'est ici que vous voyez ce que votre ordinateur fait vraiment, en temps réel. »

### Scène 10 — Le tableau des connexions et les filtres (41:30-48:00)

**[À l'écran : même scène]**

**Actions détaillées :**
1. Observer le tableau ConnectionTable avec toutes ses colonnes : processus, PID, adresse locale, adresse distante, ports, protocole, état, direction, menace, octets envoyés, octets reçus, dernière activité
2. Cliquer dans la barre de recherche textuelle
3. Taper "chrome" — observer le filtrage instantané sur le nom du processus, le chemin, l'IP locale ou distante
4. Effacer la recherche
5. Cliquer sur le filtre protocole → sélectionner "TCP"
6. Observer le tableau se réduire aux seules connexions TCP
7. Cliquer sur le filtre état → sélectionner "ESTABLISHED"
8. Cliquer sur le filtre direction → sélectionner "outbound"
9. Cliquer sur le filtre menace → sélectionner "malicious"
10. Sélectionner plusieurs connexions avec les cases à cocher (sélection multiple)
11. Cliquer sur l'en-tête d'une colonne pour trier, par exemple sur "Dernière activité"
12. Observer le tri ascendant puis descendant

**À dire :**
« Le tableau est entièrement filtrable. Par texte : nom du processus, chemin d'exécution, IP locale ou distante. Par protocole : TCP, UDP. Par état : ESTABLISHED, LISTEN, TIME_WAIT, et tous les états TCP standards. Par direction : inbound ou outbound. Par niveau de menace : propre, suspect, malveillant. Vous pouvez sélectionner plusieurs connexions à la fois pour des actions en masse. Et chaque en-tête de colonne est cliquable pour trier. Sous le capot, c'est du React Query avec un cache de trente secondes, plus le WebSocket qui pousse les mises à jour en continu. Le tableau ne se recharge pas : il se met à jour. Ligne par ligne. Connexion par connexion. »

**Détail clic :**
Clic dans la barre de recherche, taper "chrome", observer le filtrage en temps réel à chaque touche, effacer, cliquer sur le dropdown protocole → TCP, observer, cliquer sur état → ESTABLISHED, cliquer sur direction → outbound, cliquer sur menace → malicious, observer le tableau se vider puis se remplir selon les critères.

**Plan B :**
Si le tableau est vide, ouvrir Swagger dans un autre onglet et appeler POST /api/scan pour forcer une collecte immédiate.

### Scène 11 — Les onglets : Bande passante, Processus, Ports, Géo, DNS (48:00-56:00)

**[À l'écran : même scène]**

**Actions détaillées :**
1. Cliquer sur l'onglet "Bandwidth" (icône TrendingUp)
2. Observer le graphique en aire (AreaChartComponent) avec upload et download
3. Observer les cartes d'interfaces réseau (nom, IP, MAC, octets envoyés/reçus, barres de progression)
4. Cliquer sur l'onglet "Processes" (icône Cpu)
5. Observer le top processus avec barres horizontales et code couleur de menace
6. Cliquer sur l'onglet "Ports" (icône Target)
7. Observer le tableau d'analyse des ports (port, service, connexions, statut suspect/connu, processus)
8. Noter les ports suspects : 4444, 5555, 6666, 7777, 8888, 9999, 1234, 31337, 12345, 54321
9. Cliquer sur l'onglet "Geography" (icône Globe)
10. Observer la carte du monde stylisée (SVG, continents, cercles de menace par pays)
11. Cliquer sur l'onglet "DNS" (icône Crosshair)
12. Tester le résolveur DNS : taper un hostname, cliquer sur "Resolve Hostname"
13. Tester le lookup IP : taper une IP, cliquer sur "Lookup IP"
14. Observer les stats DNS (total des requêtes, hostnames uniques, processus uniques, top domaine)

**À dire :**
« Six onglets, six dimensions du réseau. Bande passante : graphique en aire, upload en bleu, download en vert, avec les pics et les interfaces réseau détaillées. Processus : qui consomme quoi, trié par bande passante, avec le niveau de menace affiché à côté de chaque nom. Ports : analyse détaillée, avec les services connus (SSH sur 22, HTTP sur 80, HTTPS sur 443, DNS sur 53, RDP sur 3389, MySQL sur 3306...) et les ports suspects signalés en rouge. Géographie : une carte du monde stylisée avec les pays de destination et leur niveau de pire menace. Et DNS : un résolveur intégré qui fait le lien entre noms et adresses, avec l'honnêteté de dire que la résolution est simulée, car aucune bibliothèque DNS externe n'est utilisée. C'est transparent. Vous savez exactement ce que l'application fait, et ce qu'elle ne fait pas encore. »

**Détail clic :**
Clic sur chaque onglet l'un après l'autre, attendre l'animation de transition, observer le contenu se révéler.

**Humeur :**
« Vous voyez ce port 4444 ? C'est classique. Dans le monde du hacking, c'est souvent une porte arrière. Metasploit, par exemple. Bouclier Réseau le marque automatiquement comme suspect. Pas besoin d'être expert en sécurité pour comprendre : rouge égale danger, vert égale tout va bien. »

---

## 6. INTERFACES & PROCESSUS (56:00-66:00)

### Scène 12 — Accès à la page Interfaces (56:00-57:00)

**[À l'écran : scène Plein écran app]**

**Actions détaillées :**
1. Cliquer sur "Interfaces" dans la sidebar
2. Attendre l'URL http://127.0.0.1:5173/interfaces
3. Observer les cartes d'interfaces réseau : Ethernet, Wi-Fi, Bluetooth, Loopback
4. Scroller vers le bas pour voir ProcessMonitor
5. Observer le tableau des processus : CPU, RAM, connexions actives, threads, statut

**À dire :**
« Deux vues complémentaires sur cette page. D'abord, les interfaces réseau : adresse MAC, IPv4, IPv6, octets envoyés et reçus, paquets, état actif ou inactif. Ethernet, Wi-Fi, Bluetooth, la boucle locale — tout y est. Ensuite, le moniteur de processus : CPU, RAM, connexions actives, threads, statut (running, sleeping, zombie), et la menace associée. Vous voyez quel processus utilise quelle interface, et combien il coûte à votre système. »

### Scène 13 — Processus, tri, recherche, santé système (57:00-61:00)

**[À l'écran : même scène]**

**Actions détaillées :**
1. Tester la recherche de processus par nom : taper "chrome" dans le champ de recherche
2. Trier par colonne en cliquant sur les en-têtes : CPU, RAM, connexions
3. Cliquer sur le bouton "Rafraîchir" (RotateCcw)
4. Observer le HealthMonitor : CPU, mémoire, disque, uptime
5. Cliquer sur un processus pour voir ses connexions détaillées

**À dire :**
« Recherche par nom de processus. Tri par colonne : cliquez sur l'en-tête, ça bascule ascendant et descendant. Le bouton Rafraîchir recharge tout depuis le backend. Et le HealthMonitor vous donne la santé de votre machine : utilisation CPU, mémoire vive, disque, temps de fonctionnement. C'est le contexte. Parce qu'une connexion suspecte, c'est important. Mais savoir quel processus la lance, et combien de CPU il consomme, c'est encore plus important. »

### Scène 14 — Détails d'un processus (61:00-66:00)

**[À l'écran : même scène, zoom sur le détail d'une connexion]**

**Actions détaillées :**
1. Cliquer sur une ligne du tableau des processus
2. Ouvrir le panneau de détail (ConnectionCard)
3. Observer toutes les métadonnées de la connexion sélectionnée
4. Fermer le panneau avec la touche Échap

**À dire :**
« Un clic sur une connexion ouvre son détail complet. PID, nom du processus, chemin d'exécution, ports locaux et distants, protocole, état, direction, menace, octets échangés, dernière activité. Tout est là. Vous pouvez copier l'adresse IP, le hash, le chemin. C'est le niveau de détail qu'un administrateur réseau attend, rendu accessible à tout le monde. »

---

## 7. PARE-FEU — FIREWALL (66:00-82:00)

### Scène 15 — Accès à la page Firewall (66:00-67:30)

**[À l'écran : scène Plein écran app]**

**Actions détaillées :**
1. Cliquer sur "Firewall" dans la sidebar
2. Attendre l'URL http://127.0.0.1:5173/firewall
3. Observer les cartes de statistiques : total des règles, autorisé, bloqué, activé
4. Observer le tableau des règles avec filtres : action, direction, programme, port

**À dire :**
« Le pare-feu. C'est ici que vous décidez qui entre et qui sort. Pas de magie, pas de boîte noire. Vous créez une règle, elle est appliquée au Pare-feu Windows via netsh advfirewall. Chaque règle a un nom, une action (autoriser, bloquer, surveiller), une direction (entrant, sortant, les deux), un protocole (TCP, UDP, ICMP, n'importe lequel), un port, un programme cible, et un profil réseau (domaine, privé, public, tous). Et tout est persistant dans une base JSON atomique. Même si vous redémarrez, vos règles restent. »

### Scène 16 — Les règles existantes et les filtres (67:30-72:00)

**[À l'écran : même scène]**

**Actions détaillées :**
1. Observer le tableau RuleList avec toutes ses colonnes
2. Tester le filtre par action : allow, block, monitor
3. Tester le filtre par direction : inbound, outbound, both
4. Tester le filtre par programme : taper "chrome" dans le champ de recherche
5. Tester le filtre par port : taper "443"
6. Cliquer sur l'interrupteur (Switch) d'une règle pour l'activer ou la désactiver
7. Observer le badge de conflit (AlertTriangle) si une règle entre en conflit
8. Cliquer sur le badge de conflit pour ouvrir le résolveur

**À dire :**
« Filtrez par action : autoriser laisse passer, bloquer refuse, surveiller observe sans bloquer. Par direction : entrant, sortant, ou les deux. Par programme : trouvez toutes les règles de Chrome d'un coup. Par port : toutes les règles sur le 443. Chaque règle peut être activée ou désactivée d'un clic, sans la supprimer. Et si deux règles entrent en conflit — même programme, même port, même direction — Bouclier Réseau le détecte, vous alerte avec un badge jaune, et vous propose de les résoudre. Vous gardez le contrôle. L'application ne décide pas à votre place. »

**Détail clic :**
Clic sur le Switch d'une règle, observer le passage activé/désactivé, cliquer sur le badge de conflit, observer le panneau de résolution s'ouvrir.

### Scène 17 — Créer une règle avec l'assistant (6 étapes) (72:00-77:00)

**[À l'écran : même scène]**

**Actions détaillées :**
1. Cliquer sur le bouton "Nouvelle règle" (Plus)
2. Ouvrir l'assistant de création (wizard, 6 étapes)
3. Étape 1 : Nom de la règle — taper "Règle démo YouTube"
4. Étape 2 : Programme cible — sélectionner dans la liste (ex. chrome.exe) ou coller un chemin
5. Étape 3 : Action (allow/block/monitor) — sélectionner "block"
6. Étape 4 : Protocole et port (TCP, 80, 443) — valider le format avec le regex PORT_REGEX
7. Étape 5 : Profil réseau (domain/private/public/all) — sélectionner "all"
8. Étape 6 : Récapitulatif — vérifier tous les champs
9. Cliquer sur "Créer la règle"
10. Attendre l'appel API POST /api/firewall/rules
11. Observer la nouvelle règle apparaître dans le tableau
12. Observer le toast de succès "Règle créée"

**À dire :**
« L'assistant de création vous guide en six étapes. Une, le nom. Deux, le programme : vous choisissez dans une liste de processus connus, ou vous indiquez le chemin de l'exécutable. Trois, l'action : autoriser, bloquer, ou simplement surveiller. Quatre, le protocole et le port : TCP, UDP, ICMP, ou n'importe lequel, avec un port précis ou une plage. Cinq, le profil réseau : domaine, privé, public, ou tous. Six, le récapitulatif. Vous vérifiez tout avant de valider. Puis vous cliquez sur Créer. L'application appelle l'API, crée la règle dans sa base JSON, et l'applique immédiatement au Pare-feu Windows via netsh. La règle apparaît dans le tableau. C'est fait. Votre programme est maintenant bloqué, ou autorisé, selon votre choix. »

**Détail clic :**
Clic sur "Nouvelle règle", remplir chaque champ de l'assistant étape par étape, cliquer sur "Suivant" à chaque étape, cliquer sur "Créer" à l'étape 6, attendre le toast.

**Plan B :**
Si l'utilisateur n'a pas les droits administrateur, montrer le message d'erreur et expliquer que netsh nécessite l'élévation de privilèges.

### Scène 18 — Modification et suppression de règle (77:00-79:00)

**[À l'écran : même scène]**

**Actions détaillées :**
1. Cliquer sur l'icône crayon (Edit) d'une règle existante
2. Modifier un champ dans l'assistant (ex. changer l'action de block à allow)
3. Cliquer sur "Mettre à jour"
4. Observer la mise à jour dans le tableau
5. Cliquer sur l'icône corbeille (Trash2) d'une règle
6. Confirmer la suppression dans la boîte de dialogue (window.confirm)
7. Observer la règle disparaître

**À dire :**
« Vous pouvez modifier n'importe quelle règle existante. Cliquez sur l'icône crayon, l'assistant s'ouvre pré-rempli avec les valeurs actuelles, vous changez ce que vous voulez, vous mettez à jour. Et pour supprimer, l'icône corbeille. Une boîte de confirmation s'affiche — parce qu'on ne supprime pas une règle par accident. Une fois confirmée, la règle est retirée du Pare-feu Windows et de la base locale. Elle n'existe plus. »

### Scène 19 — Blocage IP manuel et auto-blocage des menaces (79:00-82:00)

**[À l'écran : même scène]**

**Actions détaillées :**
1. Cliquer sur le bouton "Bloquer IP" dans la barre d'actions
2. Taper l'IP 192.168.1.100
3. Ajouter une raison : "Test démo YouTube"
4. Cliquer sur "Bloquer"
5. Observer la nouvelle entrée dans la liste des IP bloquées (source = manuel)
6. Cliquer sur "Auto-bloquer toutes les menaces"
7. Confirmer dans la boîte de dialogue
8. Attendre l'appel POST /api/firewall/auto-block-threats
9. Observer les nouvelles règles apparaître (source = auto)
10. Cliquer sur "Débloquer" pour une IP individuelle
11. Cliquer sur "Débloquer tout" pour vider la liste

**À dire :**
« Vous pouvez bloquer une adresse IP manuellement. Tapez l'IP, donnez une raison, validez. Bouclier Réseau crée une règle de blocage pour cette IP. Et l'auto-blocage : l'application scanne toutes les connexions actives, identifie celles avec un niveau de menace malveillant ou suspect, et crée des règles de blocage pour leurs IP distantes. En un clic, vous isolez toutes les menaces détectées. Chaque IP bloquée apparaît dans la liste avec sa raison, sa date, et sa source : manuelle ou automatique. Et vous pouvez débloquer une IP individuellement, ou tout débloquer d'un coup. C'est votre réseau. Vous décidez qui reste, et qui part. »

**Détail clic :**
Clic sur "Bloquer IP", taper 192.168.1.100, cliquer sur "Bloquer", observer l'entrée apparaître avec source=manuel, cliquer sur "Auto-bloquer toutes les menaces", confirmer, observer les entrées source=auto apparaître, cliquer sur le bouton débloquer d'une IP, observer la suppression.

---

## 8. QUARANTAINE (82:00-96:00)

### Scène 20 — Accès à la page Quarantine (82:00-83:30)

**[À l'écran : scène Plein écran app]**

**Actions détaillées :**
1. Cliquer sur "Quarantine" dans la sidebar
2. Attendre l'URL http://127.0.0.1:5173/quarantine
3. Observer les 3 items démo seedés automatiquement : invoice_2026.exe (trojan), update_patch.msi (suspicious), keygen_setup.bat (keylogger)
4. Observer les cartes de statistiques : total, taille totale, cette semaine, ce mois

**À dire :**
« La quarantaine. Le coffre-fort de Bouclier Réseau. Quand un fichier est suspect, il n'est pas simplement supprimé : il est isolé. Déplacé dans un dossier sécurisé, hors de portée des processus malveillants. Avec tous ses métadonnées : nom, chemin original, chemin de quarantaine, taille, empreinte SHA256, type de menace, sévérité, processus à l'origine, connexions liées au moment de la détection. Trois fichiers démo sont déjà là pour vous montrer : un exécutable facture classé Trojan, un installateur classé Suspicious, et un keygen classé Keylogger. Chacun avec son hash, son niveau de gravité, et ses résultats d'analyse simulés (Windows Defender et ClamAV). »

### Scène 21 — Détails d'un fichier en quarantaine (83:30-87:00)

**[À l'écran : même scène]**

**Actions détaillées :**
1. Cliquer sur l'icône œil (Eye) d'un item pour ouvrir le DetailPanel
2. Observer toutes les métadonnées : chemin complet, emplacement original, taille, SHA256, dates de détection et quarantaine, menace, processus, moteur, version, restaurable, faux positif, signature
3. Cliquer sur le bouton "Copier le SHA256"
4. Cliquer sur "VirusTotal" — observer l'ouverture de l'onglet navigateur vers https://www.virustotal.com/gui/file/<hash>
5. Observer la section "Activité réseau au moment de la quarantaine" (tableau des connexions du processus)
6. Observer la section "Règles de pare-feu créées" (liées à l'item)
7. Fermer le panneau avec le bouton X

**À dire :**
« Ouvrez le détail d'un fichier, et vous voyez tout. L'empreinte SHA256 — l'ADN numérique du fichier. Vous pouvez le copier, le vérifier sur VirusTotal pour voir ce que les moteurs antivirus externes en pensent. Vous voyez le processus qui l'a déclenché, son PID, les connexions réseau actives au moment précis de la mise en quarantaine, et les règles de pare-feu qui ont été créées à cause de lui. C'est une enquête complète, dans un seul panneau. Rien n'est caché. »

**Détail clic :**
Clic sur l'icône œil, observer le panneau de détail s'ouvrir par la droite (slide-in), cliquer sur le bouton copie SHA256, observer le toast "SHA256 copié", cliquer sur VirusTotal, observer l'onglet s'ouvrir, fermer le panneau avec X.

### Scène 22 — Actions sur un fichier : restaurer, supprimer, effacer sécurisé (87:00-91:00)

**[À l'écran : même scène]**

**Actions détaillées :**
1. Cliquer sur le bouton "Restaurer" d'un item
2. Confirmer dans la modal (RestoreConfirm) — option "Emplacement personnalisé"
3. Observer le fichier revenir (ou le message d'erreur si privilèges insuffisants)
4. Cliquer sur "Supprimer définitivement" (Trash2)
5. Confirmer la suppression irréversible
6. Cliquer sur "Effacement sécurisé" (Secure delete / Wipe)
7. Choisir la méthode : Single pass (zéros), DoD 5220.22-M (3 passes), Gutmann (35 passes)
8. Confirmer l'effacement sécurisé
9. Observer l'item disparaître de la liste

**À dire :**
« Trois sorts pour un fichier en quarantaine. La restauration : le fichier retourne à son emplacement d'origine, ou à un emplacement personnalisé que vous choisissez. La suppression définitive : le fichier est retiré de la quarantaine et effacé. Irréversible. Et l'effacement sécurisé : ce n'est pas une simple suppression. Le fichier est physiquement écrasé sur le disque avant d'être retiré. Une passe avec des zéros. Trois passes selon le standard DoD 5220.22-M du département de la défense américain. Ou trente-cinq passes selon la méthode Gutmann, la plus paranoïaque qui soit. Après un effacement Gutmann, même un laboratoire de forensic ne récupère rien. C'est du sérieux. C'est de l'ingénierie de destruction de données. »

**Détail clic :**
Clic sur "Effacement sécurisé", choisir "DoD 5220.22-M (3 passes)", confirmer, observer la progression, observer l'item disparaître.

### Scène 23 — Import par glisser-déposer et scan de fichier (91:00-93:30)

**[À l'écran : même scène]**

**Actions détaillées :**
1. Ouvrir l'explorateur Windows à côté (ou montrer la zone de drop)
2. Glisser un fichier dans la zone d'import de la quarantaine
3. Observer la bannière de drop global apparaître ("Drop files to quarantine them")
4. Cliquer sur "Importer un fichier" dans le menu plus
5. Sélectionner un fichier .exe ou .msi de test
6. Cliquer sur "Scanner un fichier" (/quarantine/scan-file)
7. Taper un chemin de fichier
8. Observer le résultat : SHA256, menace (vrai/faux), taille

**À dire :**
« Vous n'êtes pas obligé d'attendre qu'un fichier soit détecté. Vous pouvez l'importer vous-même. Glissez-déposez un fichier dans la zone dédiée, ou cliquez pour parcourir. Bouclier Réseau calcule son empreinte SHA256, et vous pouvez le scanner à la demande via l'endpoint /quarantine/scan-file. L'application vous dit si le fichier est connu comme menace, quelle est sa taille, son hash. C'est votre laboratoire d'analyse personnel. Vous amenez le fichier, Bouclier Réseau l'ausculte. »

**Détail clic :**
Glisser un fichier dans la zone de drop, observer la bannière, cliquer sur le bouton importer, sélectionner un fichier, observer l'import, cliquer sur "Scanner un fichier", taper un chemin, observer le résultat JSON.

### Scène 24 — Paramètres de la quarantaine (93:30-96:00)

**[À l'écran : même scène]**

**Actions détaillées :**
1. Cliquer sur le bouton "Paramètres" (SettingsPanel)
2. Modifier "Quarantaine automatique" (Switch)
3. Modifier "Taille max de quarantaine (GB)"
4. Modifier "Âge max de quarantaine (jours)"
5. Choisir la "Méthode d'effacement sécurisé" (single-pass / dod-5220 / gutmann)
6. Activer/désactiver les notifications
7. Cliquer sur "Enregistrer"

**À dire :**
« La quarantaine est configurable. Quarantaine automatique : les menaces sont isolées sans votre intervention, ou vous examinez chaque menace avant. Taille maximale : combien de gigaoctets la quarantaine peut ocupar. Âge maximal : après combien de jours les fichiers sont considérés comme obsolètes. Et la méthode d'effacement sécurisé par défaut. Tout est sauvegardé en live via l'API de configuration. Vous changez un paramètre, c'est pris en compte immédiatement. Pas de redémarrage. »

---

## 9. ALERTES & NOTIFICATIONS (96:00-112:00)

### Scène 25 — Accès à la page Alerts (96:00-97:30)

**[À l'écran : scène Plein écran app]**

**Actions détaillées :**
1. Cliquer sur "Alerts" dans la sidebar
2. Attendre l'URL http://127.0.0.1:5173/alerts
3. Observer la liste des alertes (6 alertes démo seedées)
4. Observer les filtres par sévérité : info (bleu), warning (orange), critical (rouge)

**À dire :**
« Les alertes. C'est le système nerveux de Bouclier Réseau. Quand quelque chose d'anormal se produit — un scan de ports, une connexion malveillante, une mise en quarantaine — une alerte est créée. Six types : Connexion, Firewall, Quarantine, Système, Réseau, Menace. Et trois sévérités : Info (bleu), Warning (orange), Critical (rouge). Six alertes démo sont déjà présentes pour vous montrer le rendu. Chaque alerte a un type, un message, un processus source, un horodatage, et un état d'acquittement. »

### Scène 26 — Filtres, acquittement, export (97:30-101:00)

**[À l'écran : même scène]**

**Actions détaillées :**
1. Filtrer par sévérité "critical" — observer seulement les alertes rouges
2. Filtrer par sévérité "warning" — observer les orange
3. Filtrer par sévérité "info" — observer les bleues
4. Cliquer sur "Acquitter" une alerte individuelle
5. Cliquer sur "Acquitter tout" pour marquer toutes comme lues
6. Cliquer sur "Rejeter" une alerte
7. Cliquer sur "Exporter CSV" ou "Exporter JSON"
8. Observer le téléchargement du fichier

**À dire :**
« Filtrez par sévérité pour ne voir que ce qui compte. Acquittez une alerte individuellement pour dire "j'ai vu, c'est géré". Ou acquittez tout d'un coup pour faire le ménage. Rejetez une alerte si c'était une fausse alerte. Et exportez : CSV pour ouvrir dans Excel, JSON pour un traitement programmatique. Toutes les alertes sont horodatées, classées, et conservées dans l'historique. Rien n'est perdu. »

**Détail clic :**
Clic sur le filtre sévérité → critical, observer le filtrage, cliquer sur le bouton acquitter d'une alerte, observer le changement d'état, cliquer sur "Acquitter tout", observer toutes les alertes marquées, cliquer sur exporter CSV, observer le téléchargement.

### Scène 27 — Notifications desktop et TTS (101:00-105:00)

**[À l'écran : même scène, puis basculer sur une alerte critique arrivant via WebSocket]**

**Actions détaillées :**
1. Déclencher une alerte critique (via Swagger POST ou en créant une connexion suspecte)
2. Observer le toast en haut à droite (react-hot-toast)
3. Observer la notification desktop Windows (si permission accordée)
4. Entendre l'annonce vocale si le TTS est activé (VoiceAlertService)
5. Cliquer sur la permission de notification si demandée

**À dire :**
« Quand une alerte critique arrive, elle ne reste pas cachée dans une page. Un toast apparaît en haut à droite de votre écran. Une notification desktop Windows s'affiche, si vous avez accordé la permission. Et si la synthèse vocale est activée — le VoiceAlertService, avec sa file de priorité (urgent d'abord, puis warning, puis info) — une voix vous annonce l'alerte. "Connexion malveillante bloquée vers 185.220.101.4, port 443. Processus svchost.exe." Vous n'avez pas besoin de regarder l'écran en permanence. Le bouclier vous parle. »

**Humeur :**
« Imaginez : vous êtes en train de regarder un film, et soudain, une voix dans vos haut-parleurs vous dit "Alerte critique : clé USB inconnue détectée". C'est un peu comme Jarvis, mais pour votre réseau. En moins britannique. En plus local. »

---

## 10. RAPPORTS & EXPORT (105:00-119:00)

### Scène 28 — Accès à la page Reports (105:00-106:30)

**[À l'écran : scène Plein écran app]**

**Actions détaillées :**
1. Cliquer sur "Reports" dans la sidebar
2. Attendre l'URL http://127.0.0.1:5173/reports
3. Observer l'interface de génération de rapport : constructeur à gauche, aperçu en direct à droite

**À dire :**
« Les rapports. Parce que parfois, vous avez besoin d'un document. Pour un audit, pour un client, pour vous-même, ou pour prouver à votre direction que oui, votre réseau est surveillé. Bouclier Réseau génère des rapports multi-types et multi-formats. »

### Scène 29 — Génération de rapport par type (106:30-111:00)

**[À l'écran : même scène]**

**Actions détaillées :**
1. Choisir le type de rapport : network, security, firewall, quarantine, system
2. Choisir le template : exécutif, technique, conformité, personnalisé
3. Choisir le format de sortie : JSON, CSV, HTML, PDF
4. Définir la plage de dates (date_range from/to)
5. Sélectionner les sections à inclure
6. Cliquer sur "Générer"
7. Attendre l'appel POST /api/reports/generate
8. Observer le ReportSnapshot apparaître (summary KPIs, charts, tables)
9. Cliquer sur "Télécharger" dans le format choisi
10. Observer le fichier se télécharger (Blob, URL.createObjectURL)
11. Consulter l'historique des rapports générés
12. Cliquer sur un rapport précédent pour le réafficher

**À dire :**
« Vous choisissez le type de rapport : réseau, sécurité, pare-feu, quarantaine, ou système. Vous choisissez le template : exécutif, technique, conformité, ou personnalisé. Vous choisissez le format de sortie : JSON, CSV, HTML, ou PDF. Vous définissez la plage de dates, avec des présélections : 7, 30, 90 jours. Vous cochez les sections à inclure. Puis vous cliquez sur Générer. L'application appelle l'API, génère le snapshot du rapport avec les KPIs, les graphiques et les tableaux, et vous pouvez le télécharger dans le format de votre choix. L'historique des rapports générés est conservé, et vous pouvez réafficher n'importe quel rapport précédent. »

---

## 11. THÈME, UX & ACCESSIBILITÉ (119:00-127:00)

**[À l'écran : application sur différentes pages, survol des éléments]**

**Actions détaillées :**
1. Cliquer sur le sélecteur de thème pour basculer entre sombre, clair et système
2. Observer la transition de 400 millisecondes
3. Appuyer sur la touche ? pour ouvrir l'aide des raccourcis
4. Appuyer sur Ctrl+F pour la recherche globale
5. Observer les infobulles riches sur les éléments interactifs
6. Observer le curseur custom cyberpunk

**À dire :**
« L'expérience utilisateur est soignée. Le thème sombre est le thème par défaut, mode cyberpunk. Vous pouvez passer au thème clair pour le jour, ou au thème système pour suivre votre Windows. La transition dure 400 millisecondes, avec les variables CSS qui s'adaptent. L'accessibilité est prise en compte : ARIA, navigation au clavier, réduction des mouvements pour les utilisateurs qui en ont besoin. Et partout, des infobulles riches vous guident : titre, description, raccourci clavier, lien vers la documentation. Le curseur custom cyberpunk suit vos mouvements. C'est pensé pour être utilisé vite, sans chercher, par tout le monde. »

---

## 12. PARAMÈTRES & CONFIGURATION LIVE (127:00-137:00)

**[À l'écran : page /settings]**

**Actions détaillées :**
1. Cliquer sur "Paramètres" dans la sidebar
2. Observer les onglets : Général, Réseau, Pare-feu, Quarantaine, Voix, Apparence, Avancé, À propos
3. Sur l'onglet Général : modifier auto-démarrage, démarrage minimisé, vérification des mises à jour, intervalle de scan, seuil de trafic, langue
4. Sur l'onglet Réseau : modifier surveillance UDP, résolution DNS, cache DNS TTL, ports connus, rétention de bande passante
5. Sur l'onglet Pare-feu : modifier action par défaut, appliquer à, nettoyage automatique, préfixe de nommage, afficher les règles système
6. Sur l'onglet Quarantaine : modifier auto-quarantaine, dossier, taille/âge maximum, méthode d'effacement sécurisé, notification
7. Sur l'onglet Voix : modifier activation vocale, choix de la voix, volume, vitesse, boost urgent, tester, types d'annonces
8. Sur l'onglet Apparence : modifier thème, couleur d'accent, intensité d'animation, effets de particules, mode compact, contraste élevé
9. Sur l'onglet Avancé : modifier niveau de journalisation, rétention, export/import de configuration, mode débogage, outils développeur, réinitialisation
10. Sur l'onglet À propos : observer version, licence, crédits, informations système, vérification des mises à jour
11. Cliquer sur le bouton "Actualiser" dans l'en-tête pour recharger la configuration
12. Observer l'indicateur de modifications non sauvegardées et le bouton Enregistrer en bas

**À dire :**
« La page Paramètres est organisée en huit onglets : Général, Réseau, Pare-feu, Quarantaine, Voix, Apparence, Avancé, et À propos. Sur Général : auto-démarrage, démarrage minimisé, vérification des mises à jour, intervalle de scan, seuil de trafic, langue. Sur Réseau : surveillance UDP, résolution DNS, cache DNS TTL, ports connus avec ajout et suppression, rétention de bande passante. Sur Pare-feu : action par défaut, appliquer à, nettoyage automatique, préfixe de nommage, afficher les règles système. Sur Quarantaine : auto-quarantaine, dossier, taille et âge maximum, méthode d'effacement sécurisé, notifications. Sur Voix : activation vocale, choix de la voix, volume, vitesse, boost urgent, test, types d'annonces. Sur Apparence : thème, couleur d'accent, intensité d'animation, effets de particules, mode compact, contraste élevé. Sur Avancé : niveau de journalisation, rétention, export et import de configuration, mode débogage, outils développeur, réinitialisation. Et sur À propos : version, licence, crédits, informations système, vérification des mises à jour. Chaque changement est sauvegardé en live via l'API de configuration. Pas de redémarrage nécessaire. Et vous voyez ce bouton Actualiser en haut ? Il recharge la configuration depuis le serveur à tout moment. »

---

## 13. ÉTATS VIDES, ERREURS & ROBUSTESSE (137:00-142:00)

**[À l'écran : naviguer sur des pages sans données, provoquer des états de chargement]**

**Actions détaillées :**
1. Naviguer sur une page sans données pour observer l'EmptyState
2. Attendre un état de chargement pour observer le skeleton
3. Provoquer une erreur (ex. déconnexion WebSocket) pour observer la gestion d'erreur

**À dire :**
« Quand il n'y a pas de données, l'application n'affiche pas un vide inquiétant : elle affiche un EmptyState clair, avec une icône, un titre, une description, et une action pour remplir le contenu. Pendant le chargement, des skeletons s'affichent, puis disparaissent dès que les données arrivent. Et en cas d'erreur, l'application ne plante pas : elle affiche un message d'erreur explicite, avec un bouton pour réessayer. La robustesse fait partie du design. »

---

## 14. ZOOM TECHNIQUE & COULISSES (ARCHITECTURE) — PARTIE TECHNIQUE (142:00-160:00)

**[À l'écran : scène Split code/app, éditeur de code à gauche (main.py, routes.py, App.tsx), application en direct à droite]**

**À dire :**
« Maintenant, place à la partie technique. Sous le capot, le backend est écrit en Python avec FastAPI 0.115.6, servi par Uvicorn 0.34.0, avec Pydantic 2.10.4 pour la validation des données et psutil 6.1.1 pour l'accès système. Le frontend est en React 18 avec TypeScript 5.2, Vite 5, Tailwind CSS 3.4, Framer Motion 11 pour les animations, Recharts pour les graphiques, Lucide React pour les icônes, et i18next 27 pour l'internationalisation avec plus de mille clés en français. La communication temps réel passe par un seul endpoint WebSocket (/api/ws) qui diffuse les messages snapshot, update, alert, ping et pong depuis la boucle NetworkMonitor du backend vers le WebSocketProvider du frontend, avec reconnexion automatique et back-off de deux secondes. La persistance utilise l'écriture JSON atomique (fichier temporaire puis os.replace) dans le dossier data/ : firewall_rules.json, quarantine.json, history.json, et des logs rotatifs. Les services backend sont des singletons : NetworkMonitor (boucle toutes les deux secondes avec psutil.net_connections), FirewallManager (interaction avec netsh advfirewall), QuarantineManager (déplacement async, suppression sécurisée multi-passes), VoiceAlertService (file de priorité avec pyttsx3), LoggerService (journal JSON rotatif), et TrayService (icône barre des tâches). »

---

## 15. CULTURE INGÉNIERIE, RÉFLEXIONS & SOCIÉTAL (160:00-172:00)

**[À l'écran : retour sur l'application, ralentir le rythme]**

**À dire :**
« Au-delà du code, Bouclier Réseau est une réflexion sur la souveraineté numérique. Votre réseau ne devrait pas être une boîte noire gérée par un cloud inconnu. Vous avez le droit de savoir ce que votre machine fait, qui elle contacte, et ce qui sort de chez vous. Cette application est open source, sous licence MIT, faite par une personne, pas par une multinationale. Aucun tracking, aucune clé API externe, aucune donnée envoyée ailleurs. C'est du logiciel qui sert l'utilisateur, pas l'inverse. Dans un monde où tout est connecté, reprendre le contrôle de son réseau est un acte d'ingénierie, mais aussi un acte citoyen. »

---

## 16. ROADMAP, AMÉLIORATIONS & CARTE BLANCHE (172:00-182:00)

**[À l'écran : application, survol des différentes pages]**

**À dire :**
« Quelles améliorations pour la suite ? Une détection de menace basée sur l'apprentissage automatique, au lieu de la détection rule-based actuelle. Une intégration plus poussée avec VirusTotal et d'autres moteurs d'analyse. Une application mobile pour surveiller son réseau à distance. Une interface d'administration multi-utilisateurs. Et bien d'autres choses encore. Cette application est vivante, elle évolue, et vos retours sont les bienvenus. »

---

## 17. CONCLUSION PERCUTANTE (182:00-188:00)

**[À l'écran : retour au Tableau de bord]**

**À dire :**
« Voilà pour la présentation complète de Bouclier Réseau. Nous avons vu le tableau de bord, le monitoring réseau, le pare-feu, la quarantaine, les alertes, les rapports, les paramètres, le thème, l'UX, et même la partie technique. L'application est pensée pour être complète, en temps réel, multilingue et personnalisable. Tout est en local, tout est sous votre contrôle. Merci d'avoir regardé cette longue et détaillée présentation. Likez, abonnez-vous, et laissez un commentaire pour me dire quelle fonctionnalité vous voulez voir en détail dans la prochaine vidéo. À bientôt ! »

---

## 18. AIDE-MÉMOIRE TOURNEMENT & NOTES ÉDITEUR (188:00-193:00)

**[À l'écran : écran noir ou récapitulatif]**

**À dire :**
« Pour l'éditeur : gardez les plans longs sur les pages techniques, coupez les silences lors du chargement, mettez en avant les toasts et notifications qui apparaissent, et ajoutez des sous-titres en français pour l'accessibilité. La vidéo dure environ trois heures dix minutes. Vous pouvez la couper en plusieurs parties si nécessaire : une partie sur l'installation et le Dashboard, une partie sur le Réseau et le Pare-feu, une partie sur la Quarantaine et les Alertes, et une partie sur les Rapports, les Paramètres et la conclusion. »

---

> **Fin du speech.** Ce document contient exclusivement des formulations à dire à l'oral, avec les actions à l'écran et les clics précis. Aucun élément technique n'est mélangé aux parties démonstratives : toute l'architecture et le code sont réservés à la section 14, à la fin du document.
