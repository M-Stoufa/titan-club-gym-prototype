# Guide de relecture — Maquette du site public TITAN CLUB GYM

**Version :** prototype Stage 1 — 17 décembre 2026
**Objet :** faire valider la nouvelle direction visuelle, la structure des pages et les
interactions avant le développement de la version de production.

> ⚠️ **Ceci est une maquette de démonstration, pas le site en ligne.**
> Aucun formulaire n'envoie ni n'enregistre de données. Le tirage au sort, la consultation
> d'abonnement et le flux d'actualités ne sont pas connectés au système du club. La maquette
> est publiée sur un lien de relecture (GitHub Pages, non référencé par les moteurs de
> recherche) ; elle ne remplace pas le site officiel du club.

## 1. Ouvrir la maquette

**Lien public de relecture (recommandé, rien à installer) :**
**https://m-stoufa.github.io/titan-club-gym-prototype/**
— à ouvrir de préférence sur téléphone (c'est le format principal : partage Instagram).
La page est en `noindex, nofollow` et le dépôt public ne contient que le site construit.

La maquette a aussi été testée et capturée à l'adresse locale **http://127.0.0.1:4173/**.

Pour la relancer sur un ordinateur équipé de Node.js 22 :

```bash
cd titan-public-prototype
npm install
npm run build
npm run preview        # puis ouvrir http://127.0.0.1:4173/
```

Pour un aperçu de développement : `npm run dev` (http://127.0.0.1:5173/).

**Conseil de relecture :** ouvrir d'abord la maquette sur un téléphone (ou une fenêtre de la
largeur d'un téléphone), car c'est l'usage principal visé — le site sera partagé sur Instagram.
La maquette a été vérifiée de 320 px à 1440 px de large, sans débordement horizontal.

## 2. Parcours conseillé (10 à 15 minutes)

1. **Accueil** — photo de salle `2.webp` en plein écran, slogan *Stronger than yesterday*,
   pastille d'ouverture en direct (« Ouvert maintenant · jusqu'à 22h » / « Fermé · ouvre à 7h »),
   boutons « Réserver le spinning » et « Coach privé ».
2. **Bandeau + en-tête** — logo exact fourni, menu complet (10 rubriques dans l'ordre du site
   actuel), bouton WhatsApp. Sur téléphone, ouvrir le menu ☰ : il se ferme avec Échap ou après
   avoir choisi une rubrique.
3. **Tirage au sort gratuit** — formulaire à deux champs (Prénom et nom, Téléphone) avec la règle
   affichée. Tester une validation (champs vides, téléphone incorrect) puis une saisie valide :
   un message vert indique clairement qu'il s'agit d'une démonstration et qu'aucune demande
   réelle n'est envoyée. Aucun lot, aucune date de tirage n'a été inventé (non publiés sur le
   site actuel).
4. **Actualités & promos** — carte honnête « flux d'actualités non connecté » avec la photo
   extérieure `5.webp`. Aucune fausse actualité n'a été créée.
5. **Visite de la salle** —
   - **Panorama** : 15 vraies images récupérées sur le site actuel, 9 zones (Extérieur, Entrée,
     Jardin, Accueil, Musculation, Cardio, Spinning, Salle des cours, Boxe). Glisser avec le
     doigt ou la souris, flèches ‹ ›, plein écran ⛶ (Échap pour quitter).
   - **Galerie photos** : 17 vraies photos, filtres par zone, flèches, glissement, plein écran
     avec navigation au clavier.
   - **Mosaïque** : photos originales fournies (musculation `1.webp`, cardio `4.webp`, enseigne
     sur briques `3.webp`).
   - **Visite en vidéo** : vraie vidéo `visite.mp4`.
6. **Planning** — 7 onglets (Lundi → Dimanche) avec les horaires et coachs vérifiés du site
   actuel. Seuls les cours de Spinning affichent « Réserver » (vers le formulaire Google officiel
   du club). Tester les flèches du clavier.
7. **Kids** — planning exact du week-end (Samedi et Dimanche) et tarif « Le week-end · 50 DT /
   mois ».
8. **Mon abonnement** — formulaire Matricule (ex. 7708) + Prénom/nom. Toute saisie valide affiche
   le message honnête : la consultation n'est pas connectée dans la maquette, aucune recherche
   réelle n'est effectuée. Aucun faux membre n'est affiché.
9. **Nos tarifs** — 6 formules d'accès, 4 programmes spécifiques, assurance 10 DT (une seule fois,
   à la première inscription) et note « Séance à l'unité : renseignez-vous à la réception ».
   Le Pack famille conserve **82 DT / pers.** et le badge **-10%** tels qu'affichés sur le site
   actuel (voir point à trancher ci-dessous).
10. **Coach privé** — 4 coachs vérifiés (Amine, Firas, Nidhal, Salah), objectif, jours, moment
    préféré. Choisir Salah préremplit l'objectif « Boxe ». Après validation, la maquette affiche
    le message WhatsApp proposé et propose de l'ouvrir avec le numéro vérifié — rien n'est envoyé
    tant que le visiteur ne valide pas dans WhatsApp.
11. **Horaires d'ouverture** — Lun–Ven 7h–22h, Sam 8h–20h, Dim 10h–17h, avec le jour du jour
    surligné et la carte « En ce moment ».
12. **Programmes de la semaine** — les 7 vraies affiches du lundi au dimanche, avec plein écran.
13. **Nous contacter / Accès** — WhatsApp 29 77 33 19, appel 29 77 33 19, lien Google Maps,
    itinéraire et carte Google intégrée.
14. **Pied de page** — `© TITAN CLUB GYM · Stronger than yesterday`, liens, contact, retour en
    haut.
15. **Invitation d'installation** — après quelques secondes : « Installe l'appli TITAN ». Elle
    est fermable. Si le navigateur le permet, elle déclenche la vraie invite d'installation ;
    sinon elle explique les étapes manuelles (iOS ou menu du navigateur) sans prétendre avoir
    installé quoi que ce soit.

## 3. Ce qui est réel dans la maquette

- **Le logo et les 6 photos originales** fournis par le propriétaire, utilisés tels quels (aucune
  retouche, aucun recadrage du logo, aucune image générée ni photo de stock).
- **Tous les contenus métier** : tarifs, horaires, planning, Kids, coachs, assurances, numéro
  WhatsApp/téléphone, coordonnées GPS et liens Google Maps, formulaire Spinning officiel.
- **Toutes les médias publics récupérés sur le site actuel** : 15 panoramas, 17 photos, la vidéo
  de visite, les 7 affiches de programmes, les 4 portraits de coachs, les icônes de l'appli.
- **Toutes les interactions** : navigation, menu mobile, onglets, carrousels, plein écran,
  panorama, formulaires et validations, carte.

## 4. Ce qui est simulé (démonstration uniquement)

| Élément | Comportement dans la maquette |
| --- | --- |
| Tirage au sort | Validation locale puis message « Démonstration uniquement… » ; aucune participation réelle, aucun enregistrement |
| Mon abonnement | Message « système d'abonnement du club n'est pas connecté » ; aucune recherche réelle, aucune donnée de membre inventée |
| Demande de coach privé | Validation locale, aperçu du message WhatsApp, lien vers le vrai numéro ; rien n'est envoyé sans validation dans WhatsApp |
| Actualités | Aucune actualité chargée ; message honnête ; pas de fausse nouvelle |
| Installation de l'appli | Invite réelle si le navigateur la propose, sinon explication manuelle ; pas de mode hors-ligne annoncé |
| Données personnelles | Aucune donnée saisie n'est enregistrée (ni stockage navigateur, ni cookie, ni serveur) |

## 5. Points à valider par le propriétaire

### Direction visuelle
- [ ] Identité sombre / noir profond, vert TITAN, grandes titres condensés — correspond-il à
      l'image du club ?
- [ ] Place et traitement du logo (en-tête, pied de page, menu) — proportions et fond respectés.
- [ ] Choix des photos : héros `2.webp`, mosaïque `1.webp` / `4.webp` / `3.webp`, `5.webp` dans
      Actualités.
- [ ] Ton des textes français et hiérarchie des sections.
- [ ] Rendu sur téléphone (priorité Instagram) : lisibilité, tailles des boutons, rythme.

### Contenus à confirmer
- [ ] **Pack famille** : le site actuel affiche 82 DT/personne avec le badge « -10% ». Or
      90 → 82 DT correspond à environ −8,9 %. Faut-il garder 82 DT, garder « -10% », ou changer
      l'un des deux ?
- [ ] **Tirage au sort** : quel est le lot, la date de fin, les règles complètes ? Faut-il une
      seule participation par numéro côté serveur (non simulée ici) ?
- [ ] **Adresse** : le site actuel n'affiche pas d'adresse postale complète (seulement
      Grombalia · Nabeul + GPS). Faut-il ajouter une adresse précise ?
- [ ] **Actualités** : quelles vraies nouvelles / promotions afficher, et depuis quelle source ?
- [ ] **Mon abonnement** : quel système backend utiliser en Stage 2 ?
- [ ] **Plannings** : le site actuel alterne « Maryem » / « Mariem » et « Dorra » / « Dora ».
      Quelles orthographes retenir ?
- [ ] **Coachs** : confirmer les 4 noms et spécialités (Amine, Firas, Nidhal : Coaching privé ;
      Salah : Boxe). Faut-il ajouter des coachs ou précisions ?
- [ ] **Réseaux sociaux** : aucun lien vérifié n'est affiché ; fournir les URLs si souhaité.
- [ ] **Horaires / téléphone** : confirmer qu'ils sont toujours exacts.

## 6. Limites connues

- La carte Google intégrée nécessite une connexion Internet ; les liens Google Maps et
  l'itinéraire fonctionnent sans elle.
- Le navigateur intégré d'Instagram et Safari iOS réel n'ont pas pu être testés directement ;
  les contrôles mobiles ont été faits sur Chromium en émulation (390 × 844, de 320 à 1366 px).
- L'invite d'installation réelle dépend du navigateur ; sur téléphone, une vérification manuelle
  est recommandée.
- La maquette n'est déployée nulle part ; elle ne remplace pas le site actuel.

## 7. Captures d'écran fournies

Dans `screenshots/` :

- `mobile/` — 25 captures (390 × 844) : accueil, invitation d'installation + aide, menu, tirage
  en mode démo, actualités, panorama, galerie, plein écran, vidéo/mosaïque, planning, kids,
  abonnement, tarifs, coach + résultat, horaires, programmes, accès/carte, pied de page, panorama
  plein écran.
- `desktop/` — 20 captures (1440 × 900).
- `tablet/` — 7 captures (768 × 1024).
- `baseline/` — 2 captures du site actuel avant refonte, pour comparaison.

## 8. Format de retour souhaité

Pour chaque remarque, indiquer si possible : **section** (ex. Tarifs), **support** (mobile /
ordinateur), **type** (contenu à corriger, visuel à ajuster, fonction à ajouter), et **priorité**
(bloquant avant mise en ligne / souhaitable). Les points de la liste §5 sont les décisions
nécessaires pour passer au Stage 2 (mise en production).
