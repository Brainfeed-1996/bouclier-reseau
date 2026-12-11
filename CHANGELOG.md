# Changelog

Toutes les modifications notables de Bouclier Réseau sont consignées dans ce fichier.
Le format s'inspire de Keep a Changelog et du versionnage sémantique.

## [1.1.1] - 2026-12-11
### Corrigé
- Endpoints santé `/health` et `/api/health` + racine `/` (JSON status/version/docs/health) ; fallback SPA pour l'exe.
- Heartbeat WebSocket : le backend répond `pong` aux ping client.
- Carte géographique mondiale réelle (GeoIP DB-IP lite, `backend/data/geo/dbip-country-lite.mmdb`) embarquée dans l'exe.
- Compteur `hitCount` par règle firewall ; PUT règle + suppression sécurisée.
- Correctifs 404 (double `/api`, assets, son d'alerte).
- Audit i18n complet : 0 clé manquante FR/EN.
- Dashboard : sélecteur d'intervalle fonctionnel (2s/5s/10s/30s, pilote le polling REST de repli), cards protocoles, statut Navbar aligné WS.
- Exécutable `BouclierReseau.exe` 1.1.1 reconstruit servant l'UI sur `http://127.0.0.1:8000`.

### Ajouté
- Aides au survol (tooltips riches et animés) sur l'ensemble des éléments interactifs de toutes les pages (Dashboard, Network Monitor, Firewall, Quarantine, Alerts, Reports, Settings) ainsi que la barre latérale, les tableaux et les graphiques.
- Curseur de souris cyberpunk sci-fi repensé : réticule segmenté rotatif, halo lumineux, noyau néon et traînée de particules, avec états survol / clic / texte.
- Guide débutant détaillé en français (docs/GUIDE_DEBUTANT.md) pour installer et utiliser l'application depuis le téléchargement du dépôt.
- README entièrement traduit en français avec une section « Démarrage rapide (débutant) ».

### Modifié
- Curseur de souris réécrit sur un seul canvas avec une boucle requestAnimationFrame (aucun re-render React par frame) : beaucoup moins gourmand en CPU/GPU, plus rapide et fluide, tout en gardant le style moderne cyberpunk science-fiction (réticule rotatif, halo, noyau néon, traînée de particules).
- Curseur de souris ultra-léger: un seul élément DOM déplacé en translate3d (composé GPU), rotation et halo en CSS pur, sans canvas plein écran ni lissage ni boucle requestAnimationFrame — suivi 1:1 instantané, fluidité maximale et consommation CPU/GPU minimale, style cyberpunk science-fiction conservé.
- Curseur de souris minimaliste sans animation lourde: un seul element DOM deplace en translate3d (compose GPU) + anneau neon et point statiques, sans keyframe, sans gradient, sans canvas ni requestAnimationFrame — couleur instantanee selon l'etat, suivi 1:1, fluidite maximale et consommation quasi nulle, style cyberpunk science-fiction conserve.
- Passe de performance de l'interface: suppression du flou (blur) dans les transitions de page, animations des graphiques Recharts desactivees, reduction des backdrop-filter et animations CSS lourdes, ParticleNetwork desactive par defaut (opt-in) et curseur minimal sans animation — application plus fluide et moins gourmande.

### Corrigé
- Curseur de souris remis au curseur natif du système (code cyberpunk complet conservé en commentaires) pour éviter tout bug.
- Page Paramètres : affichage corrigé (l'en-tête et les onglets s'affichent toujours, contenu avec squelette si la config n'est pas encore chargée), accès config sécurisés.
- Thème : mode sombre uniquement (suppression du thème clair et du sélecteur clair/sombre).
- Rapports : l'aperçu réagit aux choix (type/modèle/dates/format) et les boutons de téléchargement produisent de vrais fichiers (CSV/JSON via Blob, PDF via impression).
- Quarantaine : l'import de fichier (.json/.csv) fonctionne (FileReader, parsing, ajout au store, toast).
- Sélecteurs / tris : les barres déroulantes sont correctement contrôlées (valeur réelle, remise à "tous") et le tri des colonnes fonctionne dans toute l'application.
- Barre latérale : infobulles d'aide au survol fiables (non rognées) en mode réduit et étendu.
- Dashboard : actions et détails cliquables opérationnels, accès données sécurisés.
- Page Network Monitor : correction de l'erreur « Cannot access 'getValue' before initialization » (TDZ) dans ConnectionTable.

### Vérifié
- Build frontend (tsc + vite build) réussi.

## [1.1.0] - 2026-12-01
### Ajouté
- Traduction française complète (fr.json, 1000+ clés) et infrastructure i18n (i18next / react-i18next), français par défaut.
- Sélecteur de langue dans la barre latérale.
- Système d'aide / tooltips (HelpTooltip + HelpContext).
- Curseur personnalisé, fond de particules, transitions de page, animations au défilement, compteurs animés, squelettes de chargement, glassmorphism.
- Micro-interactions et accessibilité (prefers-reduced-motion).

### Corrigé
- Bug de tri getValue sur la page Network.
- Boucle de re-rendu / scintillement sur la page Quarantine.

## [1.0.0] - 2026-11-01
### Ajouté
- Première version : backend FastAPI (monitoring réseau, pare-feu, quarantaine, alertes, TTS, plateau système) et frontend React (Dashboard, Network, Firewall, Quarantine, Alerts, Reports, Settings).
- Installateur one-click (scripts/install.ps1) et build PyInstaller one-file.
