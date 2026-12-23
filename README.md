# Mon Budget

Application web de suivi de budget personnel, pensée pour le téléphone et pour une utilisation à une main.
En quelques secondes, tu sais combien il y a sur ton compte et où va ton argent ce mois-ci.

- **Accueil** : un grand titre (le mois), sur la même ligne que les **flèches pour changer de mois**, puis la **vitrine du solde** (solde cumulé jusqu'à la fin du mois affiché, résultat du mois en pastille, reçu / dépensé / mis de côté). « Ce mois-ci » : un carrousel avec le **budget du mois** (cadran à aiguille, « Détails » ouvre où part l'argent) et l'**épargne** (bocal, « Verser »). « À surveiller » signale les catégories qui ont dépassé leur plafond, et « Tes dépenses par catégorie » les montre en tuiles : une tuile ouvre le **détail de la catégorie** (total, plafond, répartition par sous-catégorie, dernières dépenses, « Voir dans l'historique »).
- **Mode discret** : l'interrupteur « Masquer les montants » (Réglages › Apparence) masque tous les montants de l'app (« ••• € »), pratique dans les transports. Le choix est mémorisé.
- **Ajout rapide** : « + » → feuille « Nouvelle dépense » (✕ à gauche, ✓ rose à droite) → montant tapé sur le **pavé numérique intégré** (le clavier du téléphone ne s'ouvre pas) → catégorie dans une **grille de 5 colonnes** → sous-catégorie facultative → ✓. Note, Date, « Chaque mois » et « Payé avec l'épargne » sont des lignes en dessous : la Date ouvre le calendrier du téléphone.
- **Historique** : transactions du mois groupées par jour, filtre par catégorie, **recherche dans les notes** de tous les mois (une petite loupe en tête des filtres ouvre le champ « Recherche ») (sans tenir compte des majuscules ni des accents : « resto » trouve « Resto chez Paul »). Touche une ligne pour la modifier ; fais-la **glisser vers la gauche** pour la supprimer (bouton « Annuler » pendant 5 s) ou **vers la droite** pour la modifier.
- **Épargne** : deux grandes cartes séparées, car ce ne sont pas les mêmes placements. Le **compte « Épargne » unique** : son solde, le mouvement du mois, un objectif facultatif avec sa barre de progression, et les boutons « Verser » / « Retirer ». « Modifier » permet d'indiquer son **solde de départ** (ce qu'il contenait avant d'utiliser l'app) et l'objectif.
- **Payé avec l'épargne** : une dépense peut être payée avec le compte Épargne (pastille « Payé avec l'épargne » dans la saisie), par exemple un casque acheté avec l'argent mis de côté pour la moto. Elle baisse le compte Épargne mais **pas le budget du mois** (ni solde, ni budgets, ni répartition), apparaît dans l'Historique avec la mention « via l'épargne », et compte comme **déjà utilisée pour l'objectif** : la barre ne recule pas, elle montre « de côté » + « déjà utilisés ».
- **PEA** : sa propre carte dans l'onglet Épargne. Les versements fonctionnent comme pour le compte épargne ; chaque mois, tu « fais le point » en relevant la **valeur réelle** du PEA. La carte affiche la valeur, la plus ou moins-value (en € et en %), le montant investi, les frais payés et la date des 5 ans (avantage fiscal) ; en dessous, un graphique d'évolution (valeur vs montant investi) et l'historique des relevés. Les **frais de versement** (1 % par défaut, réglables) sont pris en compte : pour 100 € versés, le PEA reçoit 100 € et 101 € sont déduits du budget.
- **Budgets** : plafond mensuel par catégorie et budget global. La barre est verte, devient orange à 80 % et rouge à 100 %.
- **Transactions mensuelles** : la case « Chaque mois » répète automatiquement une transaction (loyer, bourse, abonnement…).
- **Début des mois** : un mois peut commencer le jour où ta paye arrive (ex. octobre commence le 28 septembre). Quand tu saisis un revenu en fin de mois, l'app te propose de faire commencer le mois suivant ce jour-là. Les débuts se modifient ou se suppriment dans les Réglages.
- **Réglages** (roue en haut à droite) : thème Automatique / Clair / Sombre, catégories personnalisées et leurs **sous-catégories** (29 icônes au choix, ou n'importe quel emoji du clavier avec la case « + »), début des mois, export JSON/CSV, import JSON.
- **Sous-catégories** : une catégorie de dépense peut se préciser (Sport › Foot, Salle, Équipement ; Logement › Loyer, Électricité, Eau, Charges…). C'est facultatif : après avoir choisi la catégorie, une seconde rangée de pastilles propose ses sous-catégories (« Aucune » par défaut). Le plafond reste celui de la catégorie ; l'onglet Budgets montre la répartition par sous-catégorie, l'Historique affiche « Sport › Foot » et la recherche trouve aussi les sous-catégories. Elles se gèrent dans les Réglages (touche une catégorie : plafond, sous-catégories, suppression) et partent dans l'export CSV (colonne « Sous-catégorie »).
- **Interface** : reprise de la maquette finale. Chaque écran a un grand titre (qui réapparaît en petit en haut quand on fait défiler), des puces grises qui défilent (un curseur noir glisse derrière la puce choisie), des cartes « produit » illustrées dans des carrousels, des listes groupées dans des cartes comme dans les Réglages d'iOS et des cartes d'information (« Bon à savoir »). Police système (SF Pro sur iPhone), fond neutre (gris clair, noir en sombre), cartes bordées d'un fin liseré de verre, barre d'onglets en **verre liquide** avec une goutte qui glisse d'un onglet à l'autre (ressort physique), boutons qui s'enfoncent et rebondissent sous le doigt. Les catégories sont dessinées en **icônes en relief** (« pâte douce », `icones.js`) et les grandes cartes portent une **illustration** (`illustrations.js`) : cartes bancaires sur un halo rose pour le solde, cadran à aiguille pour le budget du mois, bocal qui se remplit de pièces pour l'épargne, courbe pour le PEA. Tout bouge comme dans la maquette animée : en changeant d'onglet, l'écran s'efface et le nouveau entre en cascade du bon côté ; la carte du solde suit le doigt et le mois suivant arrive en glissant ; les feuilles montent sur un ressort pendant que l'app recule derrière (on les ferme en les tirant vers le bas) ; dans les carrousels, la carte qui s'éloigne rétrécit et son illustration glisse moins vite ; le grand titre se replie dans la barre du haut ; le thème change en cercle depuis le doigt ; la goutte de verre de la barre d'onglets suit le doigt. Les illustrations penchent sous le doigt. Les animations respectent le réglage « Réduire les animations » du téléphone.
- **PWA** : l'app s'installe sur l'écran d'accueil et fonctionne hors connexion (police comprise). Comme une application, la page ne se zoome pas.

Technologies : HTML, CSS et JavaScript « vanilla » (modules ES), sans framework, sans dépendance et sans étape de build.
Les graphiques sont dessinés en SVG fait maison.

---

## 1. Lancer l'application en local

Les modules ES (`<script type="module">`) et le service worker **ne fonctionnent pas** si on ouvre `index.html` par un double-clic (adresse `file://`).
Il faut passer par un petit serveur web local :

```bash
cd budget_app
python -m http.server 8000      # ou : python3 -m http.server 8000
```

Ouvre ensuite **http://localhost:8000** dans ton navigateur.

> Astuce : dans Chrome ou Firefox, les outils de développement (F12) proposent un mode « appareil mobile » (Ctrl+Maj+M).
> Il permet de voir l'app en largeur 375 px, comme sur un téléphone.

### Lancer les tests

Les fonctions de calcul (montants, dates, budgets, récurrences, export/import) sont testées avec le lanceur de tests intégré à Node.js (version 18 ou plus) :

```bash
npm test          # équivaut à : node --test
```

Aucune installation n'est nécessaire : `package.json` ne contient aucune dépendance et sert uniquement à déclarer la commande `npm test`.

---

## 2. Installer l'app sur ton téléphone

Pour être **installable** et fonctionner **hors connexion**, une PWA doit être servie en **HTTPS**.
Seule exception : `localhost`, qui n'existe que sur l'ordinateur.

### Méthode recommandée : GitHub Pages (gratuit, HTTPS)

1. Pousse le projet sur GitHub (c'est déjà le cas pour ce dépôt).
2. Sur GitHub, ouvre **Settings → Pages**, puis choisis **Deploy from a branch**, la branche voulue et le dossier `/ (root)`.
3. Attends une minute. L'app est alors en ligne à l'adresse `https://<ton-pseudo>.github.io/budget_app/`.
4. Ouvre cette adresse sur ton téléphone :
   - **Android (Chrome)** : menu ⋮ → **Installer l'application** (ou « Ajouter à l'écran d'accueil »).
   - **iPhone (Safari)** : bouton Partager → **Sur l'écran d'accueil**.

L'icône apparaît avec tes autres applications. Elle s'ouvre en plein écran et fonctionne même en mode avion.

### Pour tester rapidement sur le même Wi-Fi (sans installation)

```bash
python -m http.server 8000 --bind 0.0.0.0
```

Trouve l'adresse IP de ton ordinateur (`ipconfig` sous Windows, `ip a` sous Linux, `ifconfig` sous macOS). Ouvre ensuite `http://192.168.x.x:8000` sur le téléphone.
L'app fonctionne, mais **sans** le mode hors connexion ni l'installation, car on est en HTTP et non sur localhost.

### Important : tes données restent sur l'appareil

Les données sont stockées dans le navigateur (`localStorage`), **séparément pour chaque appareil et chaque adresse**.
Les données saisies sur `localhost` ne sont donc pas visibles sur la version GitHub Pages, et inversement.
Pour les transférer ou les sauvegarder, utilise **Réglages → Sauvegarder (JSON)**, puis **Importer une sauvegarde** sur l'autre appareil.

> ⚠️ Si tu effaces les données du navigateur (ou désinstalles l'app), elles sont perdues. Exporte une sauvegarde de temps en temps.

---

## 3. Organisation du code

```
budget_app/
├── index.html          Structure de la page : en-tête, 5 écrans, onglets, bouton +, dialogues
├── manifest.json       Carte d'identité de la PWA (nom, icônes, couleurs, mode plein écran)
├── sw.js               Service worker : cache des fichiers pour le hors connexion
├── package.json        Uniquement pour « npm test » (aucune dépendance)
├── css/
│   ├── style.css       Variables de thème (clair/sombre), mise en page mobile-first, composants
│   └── maquette.css    Styles de la maquette finale (chargés après style.css) : titres, puces, cartes, listes, feuilles
├── icons/              Icône (deux cartes sombres en relief, bande rose → bleu, puce dorée) : SVG + PNG carrés 180, 192, 512 px
├── js/
│   ├── app.js          Point d'entrée : état de l'interface, actions, navigation
│   ├── store.js        Couche d'accès aux données de budget (localStorage)
│   ├── preferences.js  Préférences d'affichage de l'appareil : thème, mode discret
│   ├── theme-initial.js Petit script du <head> : pose le thème avant l'affichage (pas de flash)
│   ├── money.js        Montants : saisie → centimes → « 1 234,56 € »
│   ├── dates.js        Dates « AAAA-MM-JJ » : mois suivant, noms de mois, « Hier »…
│   ├── calculs.js      Calculs purs : totaux, soldes, état des budgets, récurrences
│   ├── periodes.js     Mois « budgétaires » : à quel mois appartient une date selon les débuts de mois
│   ├── pea.js          PEA : montant investi, valeur estimée, plus-value, avantage fiscal (fonctions pures)
│   ├── charts.js       Graphiques SVG : barres de répartition et jauges de budget
│   ├── souscategories.js Sous-catégories : liste proposée, migration, totaux (fonctions pures)
│   ├── icones.js       Icônes « pâte douce » des catégories (l'emoji de la catégorie choisit l'icône)
│   ├── illustrations.js Illustrations des grandes cartes (cartes, cadran, bocal, courbe) et leurs animations
│   ├── animations.js   Ressort physique, appui des boutons, goutte de la barre d'onglets, gestes
│   ├── ui.js           Briques d'interface : création d'éléments, feuille, confirmation, toast, ligne glissable
│   ├── ecrans.js       Rendu des 5 écrans
│   ├── formulaire.js   Feuilles de saisie : transaction, plafond/objectif, catégorie
│   ├── io.js           Export JSON/CSV, validation de l'import JSON
│   └── emoji.js        Reconnaît un emoji tapé au clavier (même composé : 🏍️, 🇫🇷, 👨‍👩‍👧)
└── tests/
    └── calculs.test.js Tests unitaires des fonctions pures
```

Par rapport à l'arborescence de départ, quatre fichiers ont été ajoutés pour garder des fichiers courts et spécialisés : `money.js`, `dates.js`, `calculs.js` et `io.js`. Deux autres, `ecrans.js` et `formulaire.js`, contiennent ce qui aurait rendu `ui.js` trop long.

### Le flux de données (à sens unique)

```
 Clic de l'utilisateur
        │
        ▼
 app.js (action) ──► store.js (modifie et enregistre)
        │
        ▼
 rafraichir() : relit les données ──► rendre() : redessine l'écran visible
```

Les écrans (`ecrans.js`) ne modifient jamais les données eux-mêmes : ils reçoivent un objet `actions` et appellent ses fonctions.
L'écran affiché est ainsi toujours le reflet exact de ce qui est enregistré.

### Fonctions pures et fonctions avec effets

- `money.js`, `dates.js`, `calculs.js` et une partie de `io.js` ne contiennent que des **fonctions pures** : mêmes entrées → même résultat, sans toucher au DOM ni au stockage. Elles se testent dans Node, sans navigateur.
- `store.js` (stockage), `ui.js`, `ecrans.js` et `formulaire.js` (DOM) ont des **effets de bord**, isolés dans ces fichiers.

---

## 4. Structure des données

Toutes les données sont enregistrées sous **une seule clé** `localStorage` : `budget-app:donnees`, au format JSON.

```jsonc
{
  "version": 3,                       // pour migrer les données si le format évolue
  "categories": [
    { "id": "courses", "nom": "Courses", "emoji": "🛒", "type": "depense", "couleur": 2 },
    { "id": "epargne", "nom": "Épargne", "emoji": "🏦", "type": "epargne", "couleur": 1 }
  ],                                  // type : "depense", "revenu" ou "epargne" (compte d'épargne)
  "transactions": [
    {
      "id": "2f1c…",                  // identifiant unique (crypto.randomUUID)
      "type": "depense",              // "depense", "revenu", "epargne" (mettre de côté) ou "retrait"
      "montant": 1890,                // EN CENTIMES, entier positif → 18,90 €
      "categorieId": "courses",
      "date": "2026-10-05",           // AAAA-MM-JJ
      "note": "Lidl",
      "recurrenteId": null,           // id du modèle mensuel qui l'a créée, sinon null
      "frais": 100,                   // facultatif : frais de versement (PEA), en centimes, en plus du montant
      "creeLe": 1791190000000         // horodatage de saisie (pour trier les transactions d'un même jour)
    }
  ],
  "recurrentes": [
    {
      "id": "8a0d…", "type": "depense", "montant": 45000, "categorieId": "logement",
      "jour": 5,                      // jour du mois (31 → ramené au 30 ou au 28 selon le mois)
      "note": "Loyer",
      "dernierMois": "2026-10"        // dernier mois déjà généré
    }
  ],
  "budgets": { "courses": 25000 },    // plafond mensuel par catégorie, en centimes
  "budgetGlobal": 90000,              // plafond pour toutes les dépenses du mois (ou null)
  "objectifs": { "epargne": 100000 },     // objectif du compte épargne (ou du PEA), en centimes
  "soldesInitiaux": { "epargne": 120000 }, // ce que contenait le compte avant d'utiliser l'app
  "debutsMois": { "2026-11": "2026-10-28" }, // novembre commence le 28 octobre (jour de la paye)
  "pea": {                                    // suivi du PEA (null si non utilisé)
    "compteId": "8a0d…",                      // le compte d'épargne qui reçoit les versements
    "dateOuverture": "2024-03-12",
    "tauxFrais": 100,                         // frais sur les versements, en points de base (100 = 1 %)
    "releves": [{ "date": "2026-09-30", "valeur": 324000 }] // valeurs relevées chaque mois
  }
}
```

### Choix importants

- **Montants en centimes (entiers).** En JavaScript, `0.1 + 0.2` vaut `0.30000000000000004`. Avec des entiers, aucun arrondi ne fausse les totaux. La saisie « 12,5 » est analysée comme du **texte** (`"12"` et `"5"` → 1250 centimes), sans jamais passer par un nombre à virgule. On ne divise par 100 qu'au moment d'afficher.
- **Montants toujours positifs.** C'est le champ `type` qui indique le sens, ce qui évite les erreurs de signe.
- **Dates en texte `AAAA-MM-JJ`.** Pas de problème de fuseau horaire, et l'ordre alphabétique correspond à l'ordre chronologique.
- **L'épargne.** Un versement (`epargne`) fait sortir l'argent du budget du mois, un retrait (`retrait`) l'y fait revenir. Le solde du mois vaut donc revenus − dépenses − (versements − retraits). Le solde d'un compte d'épargne vaut son solde de départ + ses versements − ses retraits, et il est **recalculé**, jamais stocké. Le solde de départ n'est pas une transaction : il ne modifie donc pas le solde du mois (cet argent était déjà de côté). On ne peut pas retirer plus que ce que contient le compte.
- **Migration.** Les anciennes données sont mises à niveau automatiquement à l'ouverture (et à l'import) par `migrer()` dans `store.js` : champs manquants ajoutés, et **un seul compte d'épargne** garanti. Les anciens comptes (Livret A, Projets…) sont fusionnés dans « Épargne » : leurs versements, retraits et soldes de départ y sont transférés (aucun montant perdu), leurs objectifs supprimés. Un compte nommé « PEA » créé à la main devient le PEA suivi. Cette migration est **idempotente** : la relancer ne change rien. Un ancien fichier de sauvegarde reste importable.
- **Début des mois.** Un mois sans début indiqué commence le 1er ; sinon il commence à la date indiquée et se termine la veille du début du mois suivant. Le début du mois M doit tomber entre le 15 du mois précédent et le 14 du mois M : deux mois ne peuvent donc jamais se chevaucher, et une date suffit à savoir quel mois elle fait commencer. Les transactions gardent leur **vraie date** ; seul leur regroupement par mois est calculé (`moisBudgetaire()` dans `periodes.js`). Modifier ou supprimer un début de mois recalcule donc tout instantanément, sans toucher aux transactions. L'export CSV contient une colonne « Mois » avec ce mois budgétaire.
- **PEA.** On distingue ce qui a été **investi** (investi de départ + versements − retraits, qui touchent le budget) et ce que le PEA **vaut** (relevé manuellement, sans effet sur le budget). Entre deux relevés, la valeur est **estimée** : dernier relevé + versements − retraits faits depuis, pour qu'un versement ne fasse pas croire à une perte. Le total de l'onglet Épargne utilise cette valeur, et un retrait sur le PEA est limité à cette valeur.
- **Frais de versement (PEA).** Ils sont calculés à la saisie (arrondis au centime) et **enregistrés sur la transaction** (`frais`) : changer le taux plus tard ne modifie pas l'historique. Le montant (`montant`) va sur le PEA ; le budget du mois perd `montant + frais` (`montantDebite()` dans `calculs.js`). L'export CSV indique le montant débité et une colonne « Dont frais ».
- **Préférences d'affichage à part.** Le thème et le mode discret sont propres à l'appareil : ils sont rangés sous une autre clé que les données (`preferences.js`), ne partent pas dans la sauvegarde JSON et n'en reviennent pas. Le thème est posé sur `<html>` (`data-theme`) par `theme-initial.js`, chargé dans le `<head>` avant la feuille de style : l'app s'ouvre directement dans le bon thème. En mode Automatique, elle suit le téléphone même quand il change de thème pendant qu'elle est ouverte.
- **Mode discret.** Tous les montants passent par `formaterMontant()` (`money.js`) : un seul interrupteur (`definirMasquage()`) suffit donc à tout masquer, graphiques et messages compris. Les formulaires utilisent `formaterMontantVisible()` : on y voit ce qu'on tape.
- **Suppression par glissement.** Pas de confirmation, mais un bouton « Annuler » qui remet la transaction telle quelle, avec son identifiant d'origine (`restaurerTransaction()`). La suppression depuis la fiche de modification garde, elle, sa confirmation.
- **Dépense payée avec l'épargne.** Elle garde sa catégorie de dépense et porte en plus `payeAvec` (l'id du compte d'épargne). `calculerTotaux()` et `calculerTotalParCategorie()` l'ignorent (elle ne pèse pas sur le mois), `calculerSoldesEpargne()` la retire du compte, et `calculerUtilise()` l'additionne pour l'objectif. Comme un retrait, elle ne peut pas dépasser ce que contient le compte. La pastille « mouvement du mois » de la carte Épargne ne la compte pas : elle montre seulement versements − retraits. L'export CSV a une colonne « Payé avec ».
- **Rien n'est stocké en double.** Les totaux, le solde cumulé et l'état des budgets sont **recalculés** à chaque affichage, donc ils ne peuvent jamais être faux.
- **Transactions mensuelles.** À l'ouverture de l'app (et quand on y revient), `genererOccurrences()` crée les transactions manquantes jusqu'à aujourd'hui, puis met à jour `dernierMois`. Supprimer une occurrence ne la fait donc pas réapparaître.
- **Suppression d'une catégorie.** Elle est impossible tant qu'une transaction ou une transaction mensuelle l'utilise. L'app affiche combien d'éléments la bloquent.

### Remplacer localStorage par une vraie base de données

`store.js` est le seul fichier qui touche aux données de budget dans `localStorage` (les préférences d'affichage, elles, restent sur l'appareil), et toutes ses fonctions sont `async`.
Pour passer à une API ou à IndexedDB, il suffit de réécrire l'intérieur de ces fonctions, par exemple :

```js
export async function ajouterTransaction(champs) {
  const reponse = await fetch('/api/transactions', { method: 'POST', body: JSON.stringify(champs) });
  return reponse.json();
}
```

Le reste de l'application (`app.js`, les écrans…) n'a pas à changer.

---

## 5. Accessibilité et confort d'utilisation

- Zones tactiles d'au moins 44 px (les petites pastilles de la saisie ont une zone de toucher agrandie autour d'elles) et texte de 16 px dans les champs : Safari iOS ne zoome pas automatiquement.
- Le zoom est désactivé pour que l'app se comporte comme une application installée (`user-scalable=no`, `touch-action: manipulation`, et blocage du geste à deux doigts que Safari iOS laisse passer). Le réglage « taille du texte » du téléphone continue de s'appliquer.
- Contrastes des textes ≥ 4,5:1 dans les deux thèmes.
- La couleur n'est jamais la seule information : les jauges affichent aussi un symbole (✓ ! ✕) et un texte (« Reste 5 € », « Dépassé de 4 € »).
- Dialogues natifs `<dialog>` : le focus est géré, la touche Échap ferme, et le focus revient sur le bouton d'origine.
- Les textes saisis (notes, noms de catégories) sont insérés avec `textContent`, jamais `innerHTML`. Une note contenant `<script>` s'affiche telle quelle, sans être exécutée (protection XSS).
- L'export CSV neutralise les cellules commençant par `=`, `+`, `-` ou `@`, pour qu'un tableur ne les exécute pas comme des formules.
- Le réglage « réduire les animations » du téléphone est respecté : fond immobile, pas d'animation d'arrivée ni de rebond. Le fond peut aussi être figé dans les Réglages.
- Les gestes ont toujours un équivalent au toucher : une ligne de l'historique s'ouvre d'un simple toucher (avec « Supprimer » dans la fiche), et une feuille se ferme avec ✕ ou la touche Échap.
- Glisser une ligne de l'historique vers la gauche : lâchée tôt, elle reste ouverte sur un bouton « Supprimer » ; tirée au-delà de la moitié, elle est supprimée. Chaque suppression ou ajout propose « Annuler » pendant 5 s dans le toast.
- Changer de mois : les flèches en haut à droite, ou un glissé de la carte du solde (un petit coup sec suffit). Un onglet touché pendant une transition n'est pas perdu : l'app y va juste après.
- L'œil à côté de « Solde du compte » masque ou affiche tous les montants (le même réglage que « Masquer les montants »).
- Les retours de la maquette animée : nombres qui défilent depuis leur dernière valeur, secousse quand la saisie est incomplète, ✓ qui devient vert, nouvelle ligne surlignée, confettis quand l'objectif d'épargne est atteint (tous coupés si « réduire les animations » est actif).
- Les puces, les sélecteurs et la roue des Réglages indiquent leur état aux lecteurs d'écran (`aria-pressed`).

---

## 6. Mettre à jour l'app installée

Le service worker utilise la stratégie **« réseau d'abord, cache en secours »** : dès que le téléphone est en ligne, il récupère la dernière version des fichiers.
Si tu ajoutes un **nouveau fichier JS ou CSS**, pense à l'ajouter à la liste `FICHIERS_APP` de `sw.js` et à incrémenter `VERSION`, par exemple `'v2'`.

---

## 7. Crédits

- Police : celle du système (SF Pro sur iPhone, Roboto sur Android), aucun fichier de police n'est téléchargé.
- Icônes et illustrations dessinées pour l'app en SVG (aucune image externe).
