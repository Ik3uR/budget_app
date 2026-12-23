// Rendu des 5 écrans (Accueil, Historique, Épargne, Budgets, Réglages) et des feuilles de détail.
// Chaque fonction « rendreXxx » reçoit le conteneur de l'écran et un contexte :
//   { donnees, mois, moisCourant, filtre, recherche, preferences, actions }
// Elle redessine entièrement l'écran à partir des données (aucun état caché dans le DOM).
// Les clics sont transmis à app.js via les fonctions de « actions ».

import { creer, remplir, etatVide, couleurCategorie, icone, rendreGlissable } from './ui.js';
import { THEMES } from './preferences.js';
import { formaterMontant, formaterMontantCourt, formaterMontantSigne } from './money.js';
import { nomDuMoisSeul, nomDuMois, aujourdhui, decalerMois, dateLongue, dateCourte, ecartJours } from './dates.js';
import { resumerPea, serieEvolution, rappelNecessaire, avantageFiscal, trierReleves, totalFrais, TAUX_FRAIS_DEFAUT } from './pea.js';
import { finPeriode, debutPeriode, estPeriodeDecalee, bornesDebut } from './periodes.js';
import {
  transactionsDuMois, calculerTotaux, calculerSoldeCumule, calculerTotalParCategorie, trierParDateDecroissante,
  calculerEtatBudget, pourcentage, grouperParJour, categoriesUtilisees, compterUtilisations,
  calculerSoldesEpargne, montantDebite, ID_COMPTE_EPARGNE, estPayeeParEpargne, calculerUtilise, rechercherDansNotes,
} from './calculs.js';
import { creerGraphiqueEvolution } from './charts.js';
import { TEINTES, illustrationCartes, illustrationCadran, illustrationBocal, illustrationCourbe } from './illustrations.js';
import { versElement, iconeDeCategorie } from './icones.js';
import { cascade } from './animations.js';
import { trouverSousCategorie, totauxParSousCategorie } from './souscategories.js';

/* ===================== Outils communs ===================== */

// Catégorie de secours si une transaction pointe vers une catégorie inconnue
const CATEGORIE_INCONNUE = { id: '', nom: 'Sans catégorie', emoji: '❔', couleur: 8, type: 'depense' };

// Crée une fonction qui retrouve une catégorie par son id (via une Map, plus rapide qu'un find)
function indexerCategories(categories) {
  const index = new Map(categories.map((c) => [c.id, c]));
  return (id) => index.get(id) ?? CATEGORIE_INCONNUE;
}

/* ===================== Briques de la maquette ===================== */
// Les écrans reprennent la maquette finale : grand titre, puces des mois, cartes « produit » illustrées,
// listes groupées dans des cartes (comme les Réglages d'iOS), cartes d'information, tuiles.

// Icônes au trait (petites icônes d'interface)
const TRAITS = {
  chevron: ['M9 5l7 7-7 7'],
  loupe: ['M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z', 'M20 20l-3.5-3.5'],
  plus: ['M12 5v14M5 12h14'],
  corbeille: ['M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6'],
  alerte: ['M12 3l9.5 16.5h-19z', 'M12 10v4M12 17h.01'],
  calendrier: ['M6.5 5h11a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z', 'M3.5 10h17M8 3v4M16 3v4'],
  bouclier: ['M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6z', 'M9 12l2 2 4-4'],
  cible: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z', 'M12 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2z'],
  reglages: ['M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M4 12h2M18 12h2M12 4v2M12 18v2'],
  cadenas: ['M7.5 11h9a2.5 2.5 0 0 1 2.5 2.5v5a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 18.5v-5A2.5 2.5 0 0 1 7.5 11z', 'M8 11V8a4 4 0 0 1 8 0v3'],
  repeter: ['M17 2l4 4-4 4', 'M3 11V9a3 3 0 0 1 3-3h15', 'M7 22l-4-4 4-4', 'M21 13v2a3 3 0 0 1-3 3H3'],
  telecharger: ['M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19h14'],
  importer: ['M12 15V4M7.5 8.5L12 4l4.5 4.5M5 19h14'],
  tableau: ['M6 5h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z', 'M4 10h16M4 14.5h16M10 5v14'],
};
const trait = (nom) => icone(...TRAITS[nom]);

// « novembre » → « Novembre »
function majuscule(texte) {
  return texte.replace(/^./, (l) => l.toUpperCase());
}

// Nom d'un mois pour les puces et le grand titre : « Décembre » (l'année seulement si ce n'est pas l'année en cours)
export function nomMoisPuce(mois, moisCourant) {
  const nom = majuscule(nomDuMoisSeul(mois));
  return mois.slice(0, 4) === moisCourant.slice(0, 4) ? nom : `${nom} ${mois.slice(0, 4)}`;
}

// Rangée de puces qui défile ; un « curseur » noir glisse derrière la puce choisie (placé par animations.js)
function rangeePuces(classe, libelle, puces) {
  return creer('div', { class: `puces puces--curseur ${classe}`, role: 'group', 'aria-label': libelle },
    creer('span', { class: 'puces__curseur', 'aria-hidden': 'true' }),
    puces);
}

// Repère du mois affiché, sous le grand titre (Accueil, Historique, Budgets).
// On change de mois avec les flèches en haut de l'écran (ou en glissant la carte de l'accueil) :
// la rangée de puces des mois a été retirée, elle prenait toute une ligne.
// avecNom : l'écran ne montre pas le mois dans son titre (Historique, Budgets), on le rappelle en petit.
// Si le mois commence un autre jour que le 1er, on ajoute ses dates.
function repereMois(donnees, mois, moisCourant, avecNom) {
  const dates = estPeriodeDecalee(mois, donnees.debutsMois)
    ? `du ${dateCourte(debutPeriode(mois, donnees.debutsMois))} au ${dateCourte(finPeriode(mois, donnees.debutsMois))}`
    : '';
  const texte = avecNom ? [nomMoisPuce(mois, moisCourant), dates].filter(Boolean).join(' · ') : majuscule(dates);
  return texte && creer('p', { class: 'repere-mois' }, texte);
}

// Titre de section ; couleur : en rose (la couleur du logo)
function section(titre, couleur = false) {
  return creer('h2', { class: `section${couleur ? ' section--couleur' : ''}` }, titre);
}

// Style d'une carte qui porte une teinte du logo (rose, bleu, or, violet…) : halo, surtitre et bouton
function teinte(nom) {
  return `--touche: ${TEINTES[nom][2]}`;
}

// Les dessins nomment leurs dégradés (id="j-boitier"…). Les écrans cachés restent dans la page : si deux dessins
// portent le même id, le navigateur peut prendre celui de l'écran caché, qui ne s'affiche pas → l'objet
// apparaît sans couleur. On ajoute donc un numéro unique à chaque id (et à ses usages « url(#…) »).
let numeroDessin = 0;
function dessin(code) {
  const suffixe = `-d${numeroDessin++}`;
  return versElement(code.replace(/id="([^"]+)"/g, `id="$1${suffixe}"`).replace(/url\(#([^)]+)\)/g, `url(#$1${suffixe})`));
}

// « 1 234,56 € » → « 1 234 » puis « ,56 € » en plus petit (renvoie une liste d'éléments)
export function montantAvecCentimes(texte) {
  const virgule = texte.lastIndexOf(',');
  return virgule === -1 ? [texte] : [texte.slice(0, virgule), creer('small', {}, texte.slice(virgule))];
}

// Nombre qui « défile » jusqu'à sa valeur (app.js) : à chaque affichage, il part de la dernière valeur
// montrée sous la même clé (ex. en changeant de mois). depuis : valeur de départ la toute première fois
// (0 : il défile dès l'ouverture ; rien : il s'affiche directement). format : gros, euro, rond, signe, pct, entier.
function compte(cle, valeur, format, texte, depuis = null) {
  return creer('span', {
    'data-compte': cle, 'data-valeur': String(valeur), 'data-format': format, ...(depuis !== null ? { 'data-depuis': String(depuis) } : {}),
  }, texte);
}

// Bouton pilule ; variante : 'verre' (second bouton d'une carte) ou 'grise'
function pilule(texte, onclick, variante = null) {
  return creer('button', { type: 'button', class: `pilule${variante ? ` pilule--${variante}` : ''}`, onclick }, texte);
}

// Carte « produit » : illustration sur un halo de couleur, surtitre et titre, puis un pied avec texte et bouton(s)
// texte : chaîne ou liste de lignes ; boutons : un bouton, ou deux (ils passent alors sous le texte)
function produit({ teinte: nom, illustration, cle = null, surtitre, titre, texte, boutons, seul = false, classe = '' }) {
  const image = dessin(illustration);
  if (cle) image.dataset.cle = cle; // pour que l'aiguille ou les pièces repartent de la dernière valeur
  const lignes = Array.isArray(texte) ? texte : [texte];
  return creer('article', { class: `produit${seul ? ' produit--seul' : ''} ${classe}`, style: teinte(nom) },
    creer('div', { class: 'produit__image carte__image', 'aria-hidden': 'true' }, image),
    creer('div', { class: 'produit__corps' },
      creer('p', { class: 'produit__surtitre' }, surtitre),
      creer('p', { class: 'produit__titre montant' }, titre)),
    creer('div', { class: 'produit__pied' },
      creer('p', { class: 'produit__texte' }, lignes.filter(Boolean).flatMap((l, i) => (i ? [creer('br'), l] : [l]))),
      Array.isArray(boutons) ? creer('span', { class: 'duo' }, boutons) : boutons));
}

// Carte d'information : icône au trait, 1re phrase en gras, texte, et un chevron si elle est cliquable
function info({ icone: nom, gras, texte, onclick = null, secouer = false }) {
  const contenu = [
    creer('span', { class: 'info__icone', 'aria-hidden': 'true' }, trait(nom)),
    creer('p', { class: 'info__texte' }, creer('b', {}, gras), texte && creer('br'), texte),
    onclick && creer('span', { class: 'info__chevron', 'aria-hidden': 'true' }, trait('chevron')),
  ];
  return onclick
    ? creer('button', { type: 'button', class: `info info--bouton${secouer ? ' info--secouer' : ''}`, onclick }, contenu)
    : creer('div', { class: 'info' }, contenu);
}

// Icône d'une catégorie (ou d'une sous-catégorie) sur un carré arrondi, posée sur un halo de sa couleur
function emojiRang(element, couleur) {
  return creer('span', { class: 'rang__emoji', style: `--c: ${couleur}`, 'aria-hidden': 'true' }, iconeDeCategorie(element, 34));
}

// Une ligne de liste groupée : icône, nom (+ « › sous-catégorie »), texte secondaire, et à droite un montant ou autre chose
// balise : 'button' (ligne cliquable), 'div' ou 'li'
function rang({ balise = 'div', classe = '', icone: gauche = null, nom, souscat = null, sous = null, droite = null, chevron = false, attributs = {} }) {
  return creer(balise, { class: `rang ${classe}`, ...(balise === 'button' ? { type: 'button' } : {}), ...attributs },
    gauche,
    creer('span', { class: 'rang__corps' },
      creer('span', { class: 'rang__textes' },
        creer('span', { class: 'rang__nom' }, nom, souscat && creer('span', { class: 'rang__souscat' }, ` › ${souscat}`)),
        sous && creer('span', { class: 'rang__sous' }, sous)),
      droite,
      chevron && creer('span', { class: 'info__chevron', 'aria-hidden': 'true' }, trait('chevron'))));
}

// Barre de progression fine ; niveau : 'ok', 'alerte' (orange) ou 'depasse' (rouge)
function jauge(pourcent, niveau = 'ok', large = false) {
  return creer('span', { class: `jauge-m${large ? ' jauge-m--large' : ''}${niveau !== 'ok' ? ` jauge-m--${niveau}` : ''}`, 'aria-hidden': 'true' },
    creer('i', { 'data-largeur': String(Math.min(100, pourcent)) }));
}

// Barre de répartition (part d'une sous-catégorie, d'une catégorie…), de la couleur donnée
function barreSous(pourcent, couleur) {
  return creer('span', { class: 'barre-sous', style: `--c: ${couleur}`, 'aria-hidden': 'true' },
    creer('i', { 'data-largeur': String(Math.min(100, pourcent)) }));
}

// Montant arrondi à l'euro : 66 919 → « 669 € »
function formaterMontantCourtArrondi(centimes) {
  return formaterMontantCourt(Math.round(centimes / 100) * 100);
}

// « +240,00 € » ou « −150,00 € »
function texteMontantSigne(centimes) {
  return (centimes >= 0 ? '+' : '−') + formaterMontant(Math.abs(centimes));
}

// Date d'un groupe de l'historique, comme dans la maquette : « Samedi 12 décembre », « Mardi 1er décembre »
function jourLong(date) {
  const [a, m, j] = date.split('-').map(Number);
  const texte = new Date(a, m - 1, j).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  return majuscule(texte).replace(/ 1 /, ' 1er ');
}

/* ===================== Accueil ===================== */

// La vitrine du solde : les cartes bancaires sur un halo rose, le solde au centre, puis les trois totaux du mois
// Icônes « œil » ouvert / barré (mode discret : tous les montants sont masqués)
const OEIL = ['M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z', 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'];
const OEIL_BARRE = ['M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-2.2 3.2', 'M6.6 6.6C3.8 8.4 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6', 'M9.9 9.9a3 3 0 0 0 4.2 4.2', 'M3 3l18 18'];

// Le bouton œil, à côté de « Solde du compte » : masque ou affiche tous les montants de l'app
function boutonOeil(discret, actions) {
  return creer('button', {
    type: 'button',
    class: 'vitrine__oeil',
    'aria-pressed': String(discret),
    'aria-label': discret ? 'Afficher les montants' : 'Masquer les montants',
    onclick: () => actions.basculerDiscret(),
  }, icone(...(discret ? OEIL_BARRE : OEIL)));
}

function vitrine(totaux, mois, cumul, discret, actions) {
  const resultat = totaux.solde;
  const total = (cle, libelle, montant) => creer('span', {},
    creer('span', { class: 'vitrine__libelle' }, libelle),
    creer('span', { class: 'vitrine__valeur montant' }, compte(cle, montant, 'rond', formaterMontantCourtArrondi(montant), 0)));
  return creer('article', { class: 'vitrine', style: teinte('rose') },
    creer('div', { class: 'vitrine__image carte__image', 'aria-hidden': 'true' }, dessin(illustrationCartes('rose'))),
    creer('div', { class: 'vitrine__corps' },
      creer('p', { class: 'vitrine__surtitre' }, 'Solde du compte', boutonOeil(discret, actions)),
      // Le solde et les totaux « défilent » jusqu'à leur valeur (depuis 0 à l'ouverture, puis d'un mois à l'autre)
      creer('p', { class: `vitrine__montant montant${cumul < 0 ? ' vitrine__montant--negatif' : ''}` },
        compte('solde', cumul, 'gros', montantAvecCentimes(formaterMontant(cumul)), 0)),
      creer('p', { class: `vitrine__puce${resultat < 0 ? ' vitrine__puce--negatif' : ''}` },
        `${majuscule(nomDuMoisSeul(mois))} : `, compte('resultat', resultat, 'signe', `${resultat > 0 ? '+' : ''}${formaterMontant(resultat)}`, 0)),
      creer('div', { class: 'vitrine__totaux' },
        total('recu', 'Reçu', totaux.revenus),
        total('depense', 'Dépensé', totaux.depenses),
        total('cote', 'Mis de côté', totaux.epargne + totaux.frais))));
}

// « Il reste 19 jours », « Mois terminé » ou « Le mois n'a pas commencé »
function texteJoursRestants(donnees, mois, moisCourant) {
  if (mois < moisCourant) return 'Mois terminé';
  if (mois > moisCourant) return 'Le mois n’a pas commencé';
  const jours = ecartJours(aujourdhui(), finPeriode(mois, donnees.debutsMois));
  return jours <= 0 ? 'Dernier jour du mois' : `Il reste ${jours} jour${jours > 1 ? 's' : ''}`;
}

// Carte « produit » du budget du mois, avec le cadran à aiguille
function produitBudget(donnees, totaux, mois, moisCourant, actions, { surtitre, seul = false, cle, bouton }) {
  if (!donnees.budgetGlobal) {
    return produit({
      teinte: 'bleu', illustration: illustrationCadran('bleu', 0), cle, seul, surtitre,
      titre: 'Pas de budget',
      texte: 'Fixe un maximum pour l’ensemble de tes dépenses du mois.',
      boutons: pilule('Définir', () => actions.modifierBudget(null)),
    });
  }
  const etat = calculerEtatBudget(totaux.depenses, donnees.budgetGlobal);
  return produit({
    teinte: 'bleu', illustration: illustrationCadran('bleu', etat.pourcentage), cle, seul, surtitre,
    titre: etat.reste >= 0
      ? [compte(`reste-${cle}`, etat.reste, 'euro', formaterMontant(etat.reste)), ' restants']
      : ['Dépassé de ', compte(`reste-${cle}`, -etat.reste, 'euro', formaterMontant(-etat.reste))],
    texte: [`${formaterMontant(etat.depense)} dépensés sur ${formaterMontantCourt(etat.plafond)}`, seul ? null : texteJoursRestants(donnees, mois, moisCourant)],
    boutons: bouton,
  });
}

// Avancée vers l'objectif du compte épargne (0 à 100), le solde et le texte « 45 % de l'objectif de 3 000 € »
function etatEpargne(donnees, fin) {
  const solde = calculerSoldesEpargne(donnees.transactions, { dateLimite: fin, soldesInitiaux: donnees.soldesInitiaux }).get(ID_COMPTE_EPARGNE) ?? 0;
  const objectif = donnees.objectifs[ID_COMPTE_EPARGNE];
  const utilise = calculerUtilise(donnees.transactions, ID_COMPTE_EPARGNE, fin);
  const avance = Math.max(solde, 0) + utilise;
  const pourcent = objectif ? Math.min(100, pourcentage(avance, objectif)) : 0;
  let texte = 'Pas encore d’objectif';
  if (objectif) texte = avance >= objectif ? `Objectif de ${formaterMontantCourt(objectif)} atteint 🎉` : `${pourcent} % de l’objectif de ${formaterMontantCourt(objectif)}`;
  return { solde, objectif, utilise, pourcent, texte };
}

// Avancée vers l'objectif du compte épargne à la fin du mois affiché (0 à 100) : pour fêter l'objectif atteint
export function avancementObjectif(donnees, mois) {
  return etatEpargne(donnees, finPeriode(mois, donnees.debutsMois)).pourcent;
}

// Carte « produit » du compte épargne, avec le bocal qui se remplit
function produitEpargne(donnees, fin, actions, { surtitre, boutons, texteEnPlus = null, seul = false }) {
  const e = etatEpargne(donnees, fin);
  return produit({
    teinte: 'or', seul,
    illustration: illustrationBocal('or', e.pourcent, e.objectif ? `de ${formaterMontantCourt(e.objectif)}` : 'sans objectif'),
    cle: 'bocal', surtitre,
    titre: compte('livret', e.solde, 'gros', montantAvecCentimes(formaterMontant(e.solde))),
    texte: [e.objectif && e.pourcent < 100
      ? [compte('pct', e.pourcent, 'pct', `${e.pourcent} %`), ` de l’objectif de ${formaterMontantCourt(e.objectif)}`]
      : e.texte, texteEnPlus],
    boutons,
  });
}

// Catégories qui ont dépassé leur plafond ce mois-ci : une carte d'information chacune
function aSurveiller(donnees, parCategorie, categorie, actions) {
  const depasses = Object.entries(donnees.budgets)
    .filter(([id, plafond]) => (parCategorie.get(id) ?? 0) > plafond && categorie(id) !== CATEGORIE_INCONNUE);
  if (depasses.length === 0) return null;
  return [
    section('À surveiller'),
    depasses.map(([id, plafond]) => info({
      icone: 'alerte',
      gras: `${categorie(id).nom} a dépassé son plafond de ${formaterMontant(parCategorie.get(id) - plafond)}.`,
      texte: `${formaterMontant(parCategorie.get(id))} dépensés sur ${formaterMontant(plafond)} ce mois-ci.`,
      onclick: () => actions.voirDetail(id),
      secouer: true,
    })),
  ];
}

// Les dépenses du mois par catégorie, en tuiles carrées qui défilent (la plus grosse d'abord)
function tuilesCategories(duMois, categorie, actions) {
  const totaux = calculerTotalParCategorie(duMois, 'depense');
  return [
    section('Tes dépenses par catégorie', true),
    totaux.length === 0
      ? creer('p', { class: 'vide' }, 'Pas encore de dépense ce mois-ci.')
      : creer('div', { class: 'tuiles' }, totaux.map(({ categorieId, total }) => creer('button', {
        type: 'button', class: 'tuile', onclick: () => actions.voirDetail(categorieId),
        'aria-label': `${categorie(categorieId).nom} : ${formaterMontant(total)}`,
      },
      creer('span', { class: 'tuile__objet', 'aria-hidden': 'true' }, iconeDeCategorie(categorie(categorieId), 52)),
      creer('span', { class: 'tuile__nom' }, categorie(categorieId).nom),
      creer('span', { class: 'tuile__montant montant' }, formaterMontantCourtArrondi(total))))),
  ];
}

// En fin de mois, propose de faire commencer le mois suivant (quand la paye arrive)
function carteNouveauMois(donnees, mois, moisCourant, actions) {
  const prochain = decalerMois(mois, 1);
  // Seulement sur le mois en cours, à partir du 15, et si le mois suivant n'a pas déjà de début
  if (mois !== moisCourant || donnees.debutsMois[prochain] || aujourdhui() < bornesDebut(prochain).min) return null;
  return info({
    icone: 'calendrier',
    gras: 'Ta paye est arrivée ?',
    texte: `Fais commencer ${nomDuMoisSeul(prochain)} dès aujourd’hui : tes prochaines transactions compteront pour ce mois.`,
    onclick: actions.commencerMois,
  });
}

// Écran d'accueil : puces des mois, vitrine du solde, « Ce mois-ci » (budget, épargne), à surveiller, tuiles
export function rendreAccueil(conteneur, { donnees, mois, moisCourant, discret, actions }) {
  if (donnees.transactions.length === 0) {
    // Toute première utilisation : seulement l'invitation (un solde à 0 n'apprendrait rien)
    remplir(conteneur, creer('div', { class: 'groupe groupe--vide' },
      etatVide('🪙', 'Appuie sur + pour noter ta première dépense',
        'Note tes dépenses et tes revenus au fil de l’eau : tu sauras toujours où tu en es.')));
    return;
  }
  const duMois = transactionsDuMois(donnees.transactions, mois, donnees.debutsMois);
  const totaux = calculerTotaux(duMois);
  const cumul = calculerSoldeCumule(donnees.transactions, mois, donnees.debutsMois);
  const fin = finPeriode(mois, donnees.debutsMois);
  const categorie = indexerCategories(donnees.categories);
  const parCategorie = new Map(calculerTotalParCategorie(duMois, 'depense').map((t) => [t.categorieId, t.total]));
  remplir(conteneur,
    repereMois(donnees, mois, moisCourant, false),
    vitrine(totaux, mois, cumul, discret, actions),
    creer('p', { class: 'astuce' }, 'Glisse la carte sur le côté pour changer de mois'),
    carteNouveauMois(donnees, mois, moisCourant, actions),
    section('Ce mois-ci'),
    // Sans budget du mois défini, sa carte n'apparaît pas ici (on le définit dans l'onglet Budgets) :
    // la carte de l'épargne prend alors toute la largeur
    creer('div', { class: 'carrousel' },
      donnees.budgetGlobal && produitBudget(donnees, totaux, mois, moisCourant, actions, {
        surtitre: 'Budget du mois', cle: 'accueil', bouton: pilule('Détails', () => actions.voirDetail('budget')),
      }),
      produitEpargne(donnees, fin, actions, {
        surtitre: 'Épargne', seul: !donnees.budgetGlobal,
        boutons: pilule('Verser', () => actions.ajouterEpargne('epargne', ID_COMPTE_EPARGNE)),
      })),
    aSurveiller(donnees, parCategorie, categorie, actions),
    tuilesCategories(duMois, categorie, actions),
  );
}

/* ===================== Historique ===================== */

// Couleur du montant selon le type (l'épargne reste neutre : ce n'est ni un gain ni une perte)
const CLASSES_MONTANT = { depense: '', revenu: 'rang__montant--plus', epargne: 'rang__montant--epargne', retrait: 'rang__montant--epargne' };

// Texte secondaire d'une ligne : la note, ou à défaut la nature du mouvement d'épargne
function noteTransaction(transaction) {
  let texte = transaction.note;
  if (!texte && transaction.type === 'epargne') texte = 'Mis de côté';
  if (!texte && transaction.type === 'retrait') texte = 'Retiré de l’épargne';
  // Payée avec l'épargne : on le rappelle (elle ne compte pas dans le budget du mois)
  if (estPayeeParEpargne(transaction)) texte = texte ? `${texte} · via l’épargne` : 'Payé avec l’épargne';
  // Les frais de versement (PEA) sont rappelés pour expliquer le montant débité
  if (transaction.frais) texte = `${texte} · dont ${formaterMontant(transaction.frais)} de frais`;
  return texte;
}

// Contenu d'une ligne de transaction : l'icône de la sous-catégorie (sinon de la catégorie), « Sport › Foot », la note
function rangTransaction(transaction, categorie, { balise = 'div', attributs = {} } = {}) {
  const sous = trouverSousCategorie(categorie, transaction.sousCategorieId);
  const recurrente = transaction.recurrenteId !== null;
  return rang({
    balise, attributs,
    icone: emojiRang(sous ?? categorie, couleurCategorie(categorie)),
    nom: categorie.nom,
    souscat: sous?.nom,
    sous: [noteTransaction(transaction), recurrente && creer('span', { class: 'rang__repete', title: 'Chaque mois' }, ' ', trait('repeter'),
      creer('span', { class: 'visuellement-cache' }, ' (chaque mois)'))],
    droite: creer('span', { class: `rang__montant montant ${estPayeeParEpargne(transaction) ? 'rang__montant--epargne' : CLASSES_MONTANT[transaction.type]}` },
      formaterMontantSigne(montantDebite(transaction), transaction.type)),
  });
}

// Une ligne de l'historique : un toucher ouvre la modification ;
// glissée vers la gauche elle est supprimée (avec « Annuler »), comme dans la maquette
function ligneTransaction(transaction, categorie, actions) {
  const ligne = creer('li', { 'data-transaction': transaction.id },
    rangTransaction(transaction, categorie, { balise: 'button', attributs: { onclick: () => actions.modifierTransaction(transaction) } }));
  return rendreGlissable(ligne, { libelleGauche: 'Supprimer', surGauche: () => actions.supprimerTransaction(transaction) });
}

// Un jour : « Samedi 12 décembre » et son total, puis ses transactions dans une carte
function groupeJour(groupe, categorie, actions) {
  return creer('section', {},
    creer('div', { class: 'jour' },
      creer('h2', {}, jourLong(groupe.date)),
      // Total du jour pour le budget ; rien si 0 (ex. un jour avec seulement un achat payé avec l'épargne)
      groupe.solde !== 0 && creer('span', { class: 'montant' }, formaterMontantSigne(Math.abs(groupe.solde), groupe.solde >= 0 ? 'revenu' : 'depense'))),
    creer('ul', { class: 'groupe groupe--liste' }, groupe.transactions.map((t) => ligneTransaction(t, categorie(t.categorieId), actions))));
}

// Puces de filtre : « Toutes » puis les catégories utilisées
// loupe : le petit bouton rond de recherche, placé en tête de la rangée (voir rendreHistorique)
function pucesFiltre(categories, filtre, actions, loupe) {
  const puce = (id, contenu) => creer('button', {
    type: 'button', class: 'puce', 'aria-pressed': String(filtre === id), onclick: () => actions.changerFiltre(id),
  }, contenu);
  return rangeePuces('puces--filtre', 'Filtrer par catégorie', [
    loupe,
    categories.length > 0 && puce(null, 'Toutes'),
    ...categories.map((c) => puce(c.id, [iconeDeCategorie(c, 22), ` ${c.nom}`])),
  ]);
}

// Le bilan du mois en haut de l'historique : dépensé, reçu, nombre de transactions
function bilan(duMois) {
  const totaux = calculerTotaux(duMois);
  const case_ = (libelle, contenu, classe = '') => creer('span', {},
    creer('span', { class: 'bilan__libelle' }, libelle),
    creer('span', { class: `bilan__valeur montant ${classe}` }, contenu));
  return creer('div', { class: 'bilan' },
    case_('Dépensé', compte('h-dep', totaux.depenses, 'euro', formaterMontant(totaux.depenses))),
    case_('Reçu', compte('h-recu', totaux.revenus, 'euro', formaterMontant(totaux.revenus)), 'bilan__valeur--plus'),
    case_('Transactions', compte('h-nb', duMois.length, 'entier', String(duMois.length))));
}

// Écran Historique : mois, recherche (notes et sous-catégories de tous les mois), bilan, filtres, jours.
// La recherche est discrète : une petite loupe ronde en tête de la rangée des filtres. La toucher fait
// apparaître le champ (et place le curseur dedans) ; un champ vidé qu'on quitte disparaît de nouveau.
export function rendreHistorique(conteneur, { donnees, mois, moisCourant, filtre, recherche, actions }) {
  // Les résultats sont dans leur propre zone : en tapant, on ne redessine qu'elle (le champ garde le focus)
  const resultats = creer('div', { class: 'historique__resultats' });
  const loupe = () => creer('button', {
    type: 'button', class: 'puce puce--loupe', 'aria-label': 'Rechercher dans les notes',
    'aria-expanded': String(!zone.hidden), 'aria-controls': 'champ-recherche',
    // Appuyer sur la loupe ne doit pas faire quitter le champ (il se refermerait avant le clic)
    onpointerdown: (evenement) => evenement.preventDefault(),
    onclick: () => {
      if (zone.hidden) { zone.hidden = false; champ.focus(); } else if (!champ.value.trim()) zone.hidden = true;
      else champ.focus();
      majLoupe();
    },
  }, trait('loupe'));
  const majLoupe = () => resultats.querySelector('.puce--loupe')?.setAttribute('aria-expanded', String(!zone.hidden));
  const afficher = (texte) => remplir(resultats, contenuHistorique(donnees, mois, filtre, texte, actions, loupe()));
  const champ = creer('input', {
    type: 'search',
    id: 'champ-recherche',
    placeholder: 'Recherche',
    'aria-label': 'Rechercher dans les notes et les sous-catégories de tous les mois',
    enterkeyhint: 'search',
    autocomplete: 'off',
    value: recherche,
    oninput: (evenement) => {
      actions.changerRecherche(evenement.target.value);
      afficher(evenement.target.value);
      cascade(resultats.querySelectorAll(':scope > section'), 30); // les résultats arrivent en cascade
    },
  });
  champ.addEventListener('blur', () => { if (!champ.value.trim()) { zone.hidden = true; majLoupe(); } });
  const zone = creer('label', { class: 'recherche recherche--verre verre' }, trait('loupe'), champ);
  zone.hidden = recherche.trim() === ''; // ouverte d'office si une recherche est en cours
  remplir(conteneur,
    repereMois(donnees, mois, moisCourant, true),
    zone,
    resultats);
  afficher(recherche);
}

// Nom de chaque sous-catégorie, par identifiant (pour la recherche)
function nomsSousCategories(categories) {
  return new Map(categories.flatMap((c) => (c.sous ?? []).map((s) => [s.id, s.nom])));
}

// Contenu sous le champ : sans recherche, le mois affiché (bilan, filtres, jours) ; avec une recherche, tous les mois
function contenuHistorique(donnees, mois, filtre, texte, actions, loupe) {
  const categorie = indexerCategories(donnees.categories);
  const enRecherche = texte.trim() !== '';
  const duMois = transactionsDuMois(donnees.transactions, mois, donnees.debutsMois);
  const base = enRecherche ? rechercherDansNotes(donnees.transactions, texte, nomsSousCategories(donnees.categories)) : duMois;
  const utilisees = categoriesUtilisees(base, donnees.categories);
  // Un filtre sur une catégorie absente est ignoré
  const filtreActif = utilisees.some((c) => c.id === filtre) ? filtre : null;
  const visibles = filtreActif ? base.filter((t) => t.categorieId === filtreActif) : base;
  let vide = null;
  if (base.length === 0) {
    vide = creer('p', { class: 'vide' }, enRecherche
      ? 'Aucune transaction ne correspond (la recherche porte sur les notes et les sous-catégories de tous les mois).'
      : 'Aucune transaction ce mois-ci. Appuie sur + pour en ajouter une.');
  }
  return [
    enRecherche
      ? creer('p', { class: 'astuce', role: 'status' }, `${visibles.length} ${visibles.length > 1 ? 'résultats' : 'résultat'} dans tous les mois`)
      : bilan(duMois),
    pucesFiltre(utilisees, filtreActif, actions, loupe), // (avec la loupe, même sans catégorie à filtrer)
    vide,
    grouperParJour(visibles).map((g) => groupeJour(g, categorie, actions)),
    visibles.length > 0 && creer('p', { class: 'note-bas' }, 'Glisse une ligne vers la gauche pour la supprimer.'),
  ];
}

/* ===================== Budgets ===================== */

// Niveau d'une jauge à partir de l'état du budget
const niveauJauge = (etat) => (etat.niveau === 'ok' ? 'ok' : etat.niveau);

// Ligne d'une catégorie avec plafond : « 45 € / 60 € », la jauge, puis « Reste 15 € » ou « Dépassé de 5 € »
function rangBudget(categorie, etat, actions) {
  const reste = etat.reste >= 0 ? `Reste ${formaterMontant(etat.reste)}` : `Dépassé de ${formaterMontant(-etat.reste)}`;
  return creer('button', {
    type: 'button', class: `rang rang--lien${etat.niveau === 'depasse' ? ' rang--secouer' : ''}`, onclick: () => actions.voirDetail(categorie.id),
    'aria-label': `${categorie.nom} : ${formaterMontant(etat.depense)} sur ${formaterMontant(etat.plafond)}, ${reste}`,
  },
  emojiRang(categorie, couleurCategorie(categorie)),
  creer('span', { class: 'rang__corps' },
    creer('span', { class: 'rang__textes' },
      creer('span', { class: 'rang__ligne' },
        creer('span', { class: 'rang__nom' }, categorie.nom),
        creer('span', { class: 'rang__sous montant' }, `${formaterMontant(etat.depense)} / ${formaterMontantCourtArrondi(etat.plafond)}`)),
      jauge(etat.pourcentage, niveauJauge(etat)),
      creer('span', { class: `rang__sous ${etat.niveau === 'depasse' ? 'rang__sous--rouge' : etat.niveau === 'alerte' ? 'rang__sous--orange' : ''}` }, reste))));
}

// Écran Budgets : budget global (cadran), catégories avec plafond (les plus consommées d'abord), puis sans plafond
export function rendreBudgets(conteneur, { donnees, mois, moisCourant, actions }) {
  const duMois = transactionsDuMois(donnees.transactions, mois, donnees.debutsMois);
  const totaux = calculerTotaux(duMois);
  const parCategorie = new Map(calculerTotalParCategorie(duMois, 'depense').map((t) => [t.categorieId, t.total]));
  const depenses = donnees.categories.filter((c) => c.type === 'depense');
  const avecPlafond = depenses
    .filter((c) => donnees.budgets[c.id])
    .map((c) => ({ categorie: c, etat: calculerEtatBudget(parCategorie.get(c.id) ?? 0, donnees.budgets[c.id]) }))
    .sort((a, b) => b.etat.pourcentage - a.etat.pourcentage);
  // Sans plafond : celles qui ont des dépenses ce mois-ci d'abord, puis les autres
  const sansPlafond = depenses.filter((c) => !donnees.budgets[c.id])
    .sort((a, b) => (parCategorie.get(b.id) ?? 0) - (parCategorie.get(a.id) ?? 0));
  remplir(conteneur,
    repereMois(donnees, mois, moisCourant, true),
    section('Budget global'),
    produitBudget(donnees, totaux, mois, moisCourant, actions, {
      surtitre: majuscule(nomDuMoisSeul(mois)), seul: true, cle: 'budgets',
      bouton: pilule('Modifier', () => actions.modifierBudget(null)),
    }),
    section('Par catégorie'),
    avecPlafond.length > 0
      ? creer('div', { class: 'groupe' }, avecPlafond.map(({ categorie, etat }) => rangBudget(categorie, etat, actions)))
      : creer('p', { class: 'vide' }, 'Aucun plafond pour l’instant. Touche une catégorie ci-dessous pour en fixer un.'),
    sansPlafond.length > 0 && [
      section('Sans plafond', true),
      creer('div', { class: 'groupe' }, sansPlafond.map((c) => rang({
        balise: 'button', classe: 'rang--lien', attributs: { onclick: () => actions.voirDetail(c.id) },
        icone: emojiRang(c, couleurCategorie(c)),
        nom: c.nom,
        sous: parCategorie.get(c.id) ? `${formaterMontant(parCategorie.get(c.id))} ce mois-ci` : 'Rien ce mois-ci',
        chevron: true,
      }))),
    ],
  );
}

/* ===================== Feuille de détail (budget du mois ou catégorie) ===================== */

// Contenu de la feuille « détail » : cle = 'budget' (budget du mois) ou l'id d'une catégorie de dépense
export function contenuDetail(cle, { donnees, mois, actions }) {
  const duMois = transactionsDuMois(donnees.transactions, mois, donnees.debutsMois);
  const totaux = calculerTotaux(duMois);
  const categorie = indexerCategories(donnees.categories);
  const nomMois = nomDuMoisSeul(mois);
  if (cle === 'budget') {
    const tops = calculerTotalParCategorie(duMois, 'depense').slice(0, 6);
    const max = tops[0]?.total || 1;
    return [
      creer('div', { class: 'apercu apercu--detail' },
        creer('span', { class: 'detail__montant montant', 'data-valeur': String(totaux.depenses) }, formaterMontant(totaux.depenses)),
        creer('span', { class: 'detail__plafond' }, donnees.budgetGlobal
          ? `dépensés sur ${formaterMontantCourt(donnees.budgetGlobal)} en ${nomMois}`
          : `dépensés en ${nomMois} · pas de budget global`)),
      tops.length > 0 && [
        creer('h3', { class: 'feuille__section' }, 'Où part l’argent'),
        creer('div', { class: 'groupe groupe--feuille' }, tops.map(({ categorieId, total }) => detailLigne(
          emojiRang(categorie(categorieId), couleurCategorie(categorie(categorieId))), categorie(categorieId).nom, total, total / max * 100,
          couleurCategorie(categorie(categorieId))))),
      ],
      creer('div', { class: 'detail__actions' },
        pilule(donnees.budgetGlobal ? 'Modifier le budget' : 'Définir un budget', () => actions.modifierBudget(null), 'grise')),
    ];
  }
  const c = categorie(cle);
  const couleur = couleurCategorie(c);
  const total = duMois.filter((t) => t.type === 'depense' && t.categorieId === cle && !estPayeeParEpargne(t)).reduce((s, t) => s + t.montant, 0);
  const plafond = donnees.budgets[cle];
  const etat = plafond ? calculerEtatBudget(total, plafond) : null;
  // Par sous-catégorie : toutes ses sous-catégories (même à 0 €), et « Sans sous-catégorie » s'il y en a
  const parSous = new Map(totauxParSousCategorie(duMois, cle).map((t) => [t.sousCategorieId, t.total]));
  const lignes = [
    ...(c.sous ?? []).map((s) => ({ element: s, nom: s.nom, total: parSous.get(s.id) ?? 0 })),
    ...(parSous.get(null) ? [{ element: c, nom: 'Sans sous-catégorie', total: parSous.get(null) }] : []),
  ].sort((a, b) => b.total - a.total);
  const recentes = trierParDateDecroissante(duMois.filter((t) => t.categorieId === cle)).slice(0, 4);
  return [
    creer('div', { class: 'apercu apercu--detail' },
      creer('span', { class: 'apercu__icone', style: `--c: ${couleur}`, 'aria-hidden': 'true' }, iconeDeCategorie(c, 64)),
      creer('span', { class: 'detail__montant montant', 'data-valeur': String(total) }, formaterMontant(total)),
      creer('span', { class: 'detail__plafond' }, `en ${nomMois}${plafond ? ` · plafond ${formaterMontant(plafond)}` : ' · sans plafond'}`)),
    etat && [
      jauge(etat.pourcentage, niveauJauge(etat), true),
      etat.reste < 0 && creer('p', { class: 'detail__alerte' }, `Dépassé de ${formaterMontant(-etat.reste)}`),
    ],
    lignes.length > 0 && [
      creer('h3', { class: 'feuille__section' }, 'Par sous-catégorie'),
      creer('div', { class: 'groupe groupe--feuille' },
        lignes.map((l) => detailLigne(emojiRang(l.element, couleur), l.nom, l.total, total ? l.total / total * 100 : 0, couleur))),
    ],
    recentes.length > 0 && [
      creer('h3', { class: 'feuille__section' }, 'Dernières dépenses'),
      creer('div', { class: 'groupe groupe--feuille' }, recentes.map((t) => rangTransaction(t, c))),
    ],
    creer('div', { class: 'detail__actions' },
      pilule('Voir dans l’historique', () => actions.voirCategorie(cle), 'grise'),
      pilule(plafond ? 'Modifier le plafond' : 'Fixer un plafond', () => actions.modifierBudget(cle), 'grise')),
  ];
}

// Ligne d'une feuille de détail : icône, nom, montant, et une barre de la part
function detailLigne(gauche, nom, montant, part, couleur) {
  return creer('div', { class: 'rang' },
    gauche,
    creer('span', { class: 'rang__corps' },
      creer('span', { class: 'rang__textes' },
        creer('span', { class: 'rang__ligne' },
          creer('span', { class: 'rang__nom' }, nom),
          creer('span', { class: 'rang__montant montant' }, formaterMontant(montant))),
        barreSous(part, couleur))));
}

/* ===================== Épargne ===================== */

// Pourcentage en dixièmes : 76 → « +7,6 % »
function textePourcentDixiemes(pourMille) {
  const valeur = (Math.abs(pourMille) / 10).toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return `${pourMille >= 0 ? '+' : '−'}${valeur} %`;
}

// Carte « produit » du PEA : valeur, plus-value, montant investi et frais
function produitPea(donnees, resume, actions) {
  const pea = donnees.pea;
  if (!pea) {
    return produit({
      teinte: 'violet', illustration: illustrationCourbe('violet'), surtitre: 'PEA', titre: 'Suis ton PEA',
      texte: 'Relève sa valeur chaque mois pour voir ta plus-value et son évolution.',
      boutons: pilule('Ajouter', actions.parametresPea),
    });
  }
  const pv = resume.plusValue;
  const pourcent = pv && pv.pourMille !== null && pv.pourMille !== undefined ? textePourcentDixiemes(pv.pourMille) : '';
  const frais = totalFrais(donnees.transactions, pea.compteId);
  return produit({
    teinte: 'violet', illustration: illustrationCourbe('violet', pourcent),
    surtitre: `PEA${resume.valeur !== null && resume.releve && resume.valeur !== resume.releve.valeur ? ' · valeur estimée' : ''}`,
    titre: montantAvecCentimes(formaterMontant(resume.valeur ?? resume.investi)),
    texte: [
      pv ? `${pv.montant < 0 ? 'Moins' : 'Plus'}-value : ${texteMontantSigne(pv.montant)}${pourcent ? ` (${pourcent})` : ''}` : 'Fais un premier relevé pour voir ta plus-value',
      `${formaterMontantCourtArrondi(resume.investi)} investis${frais > 0 ? ` · ${formaterMontantCourtArrondi(frais)} de frais` : ''}`,
    ],
    boutons: [pilule('Faire le point', () => actions.ajouterReleve()), pilule('Verser', () => actions.ajouterEpargne('epargne', pea.compteId), 'verre')],
  });
}

// Écran Épargne : « Tes comptes » (le bocal du compte épargne, la courbe du PEA), « Bon à savoir », puis l'évolution du PEA
export function rendreEpargne(conteneur, { donnees, mois, actions }) {
  const fin = finPeriode(mois, donnees.debutsMois);
  const pea = donnees.pea;
  const resume = pea ? resumerPea(pea, donnees.transactions, donnees.soldesInitiaux[pea.compteId] ?? 0, fin) : null;
  const e = etatEpargne(donnees, fin);
  remplir(conteneur,
    section('Tes comptes'),
    creer('div', { class: 'carrousel' },
      produitEpargne(donnees, fin, actions, {
        surtitre: 'Compte épargne',
        texteEnPlus: e.utilise > 0 ? `dont ${formaterMontantCourt(e.utilise)} déjà utilisés pour le projet` : null,
        boutons: [
          pilule('Verser', () => actions.ajouterEpargne('epargne', ID_COMPTE_EPARGNE)),
          pilule('Retirer', () => actions.ajouterEpargne('retrait', ID_COMPTE_EPARGNE), 'verre'),
        ],
      }),
      produitPea(donnees, resume, actions)),
    section('Bon à savoir'),
    info({
      icone: 'cible',
      gras: e.objectif ? `Objectif : ${formaterMontant(e.objectif)}.` : 'Fixe-toi un objectif.',
      texte: e.objectif
        ? `${e.texte}. Touche pour changer l’objectif ou le solde de départ.`
        : 'Indique aussi ce que contenait déjà ton compte avant l’app (solde de départ).',
      onclick: () => actions.modifierCompte(ID_COMPTE_EPARGNE),
    }),
    pea && infosPea(pea, resume, donnees.transactions, actions),
    pea && evolutionPea(donnees, resume, actions),
  );
}

// Cartes d'information du PEA : les 5 ans (avantage fiscal) et le dernier relevé
function infosPea(pea, resume, transactions, actions) {
  const avantage = pea.dateOuverture ? avantageFiscal(pea.dateOuverture, aujourdhui()) : null;
  const enRetard = rappelNecessaire(pea.releves, aujourdhui());
  const taux = ((pea.tauxFrais ?? TAUX_FRAIS_DEFAUT) / 100).toLocaleString('fr-FR', { maximumFractionDigits: 2 });
  return [
    info({
      icone: 'bouclier',
      gras: !avantage ? 'Indique la date d’ouverture de ton PEA.'
        : avantage.acquis ? 'Ton PEA a plus de 5 ans.'
          : `Ton PEA aura 5 ans le ${dateLongue(avantage.dateAcquisition)} ${avantage.dateAcquisition.slice(0, 4)}.`,
      texte: `${avantage?.acquis ? 'Tes gains ne paient plus' : 'Après cette date, tes gains ne paient plus'} d’impôt sur le revenu (seulement les prélèvements sociaux). Frais de ${taux} % par versement.`,
      onclick: actions.parametresPea,
    }),
    info({
      icone: 'calendrier',
      gras: resume.releve ? `Dernier relevé du PEA le ${dateLongue(resume.releve.date)}.` : 'Aucun relevé pour l’instant.',
      texte: enRetard || !resume.releve
        ? 'Fais le point : indique sa valeur actuelle pour suivre ta plus-value.'
        : 'Fais le point chaque mois pour suivre sa valeur et ta plus-value.',
      onclick: () => actions.ajouterReleve(),
      secouer: enRetard,
    }),
  ];
}

// Évolution du PEA : le graphique (valeur et montant investi), puis la liste des relevés
function evolutionPea(donnees, resume, actions) {
  const pea = donnees.pea;
  const serie = serieEvolution(pea, donnees.transactions, donnees.soldesInitiaux[pea.compteId] ?? 0);
  const releves = trierReleves(pea.releves).reverse();
  return [
    section('Évolution du PEA'),
    creer('div', { class: 'groupe groupe--rempli pea' },
      serie.length >= 2
        ? creerGraphiqueEvolution(serie, { formaterMontant: formaterMontantCourtArrondi, formaterDate: dateCourte })
        : creer('p', { class: 'vide' }, 'Le graphique apparaîtra à partir de 2 relevés.')),
    releves.length > 0 && [
      section('Relevés'),
      creer('div', { class: 'groupe' }, releves.map((r) => rang({
        balise: 'button', classe: 'rang--lien rang--simple', attributs: { onclick: () => actions.modifierReleve(r) },
        nom: `${dateLongue(r.date)} ${r.date.slice(0, 4)}`,
        droite: creer('span', { class: 'rang__montant montant' }, formaterMontant(r.valeur)),
        chevron: true,
      }))),
    ],
  ];
}

/* ===================== Réglages ===================== */

// Le logo de l'app (deux cartes sombres en relief), pour la fiche en haut des Réglages
const LOGO_APP = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#1c1c20"/><g transform="rotate(-12 32 32)"><rect x="12" y="16" width="38" height="24" rx="4" fill="#3a3a42"/><rect x="12" y="22" width="38" height="4" fill="#e48aae"/></g><g transform="rotate(-4 32 32)"><rect x="17" y="26" width="38" height="24" rx="4" fill="#0f0f12" stroke="#fff" stroke-opacity=".12"/><rect x="21" y="33" width="7" height="5" rx="1.2" fill="#d7b46a"/></g></svg>';

// Texte d'utilisation d'une catégorie : « 12 transactions » ou « Pas encore utilisée »
function texteUtilisation(utilisations) {
  if (utilisations.total === 0) return 'Pas encore utilisée';
  const morceaux = [];
  if (utilisations.transactions > 0) morceaux.push(`${utilisations.transactions} transaction${utilisations.transactions > 1 ? 's' : ''}`);
  if (utilisations.recurrentes > 0) morceaux.push(`${utilisations.recurrentes} mensuelle${utilisations.recurrentes > 1 ? 's' : ''}`);
  return morceaux.join(' · ');
}

// Ligne « + Ajouter … » en bas d'une liste
function rangAjout(texte, onclick) {
  return creer('button', { type: 'button', class: 'rang rang--ajout', onclick },
    creer('span', { class: 'pastille-m', 'aria-hidden': 'true' }, trait('plus')),
    creer('span', { class: 'rang__corps' }, texte));
}

// Interrupteur iOS (bouton qui bascule) : une ligne entière, nom et explication à gauche
function rangInterrupteur(nom, sous, actif, onclick) {
  return creer('button', { type: 'button', class: 'rang rang--simple', role: 'switch', 'aria-checked': String(actif), onclick },
    creer('span', { class: 'rang__corps' },
      creer('span', { class: 'rang__textes' }, creer('span', { class: 'rang__nom' }, nom), creer('span', { class: 'rang__sous' }, sous)),
      creer('span', { class: 'interrupteur-m', 'aria-hidden': 'true' })));
}

// Section « Apparence » : thème (sélecteur à curseur) et mode discret
function sectionApparence(preferences, actions) {
  return [
    section('Apparence'),
    creer('div', { class: 'groupe groupe--rempli' },
      creer('span', { class: 'etiquette' }, 'Thème'),
      creer('div', { class: 'segmente segmente--curseur', role: 'radiogroup', 'aria-label': 'Thème' },
        creer('span', { class: 'segmente__curseur', 'aria-hidden': 'true' }),
        THEMES.map(([valeur, texte]) => creer('button', {
          type: 'button', role: 'radio', 'aria-checked': String(preferences.theme === valeur), onclick: () => actions.changerTheme(valeur),
        }, texte))),
      rangInterrupteur('Masquer les montants', 'Mode discret : pratique dans le métro', preferences.discret, () => actions.basculerDiscret(true))),
  ];
}

// Liste des catégories d'un type : touche une catégorie pour la gérer (sous-catégories, plafond, suppression)
function sectionCategories(titre, type, donnees, actions) {
  // Le compte PEA se gère dans l'onglet Épargne
  const categories = donnees.categories.filter((c) => c.type === type && c.id !== donnees.pea?.compteId && c.type !== 'epargne');
  return [
    section(titre),
    type === 'depense' && creer('p', { class: 'aide-section' }, 'Touche une catégorie pour gérer ses sous-catégories.'),
    creer('div', { class: 'groupe' },
      categories.map((c) => rang({
        balise: 'button', classe: 'rang--lien', attributs: { onclick: () => actions.gererCategorie(c.id) },
        icone: emojiRang(c, couleurCategorie(c)),
        nom: c.nom,
        sous: type === 'depense'
          ? (c.sous?.length ? c.sous.map((s) => s.nom).join(' · ') : 'Pas de sous-catégorie')
          : texteUtilisation(compterUtilisations(c.id, donnees)),
        chevron: true,
      })),
      rangAjout('Ajouter une catégorie', () => actions.ajouterCategorie(type))),
  ];
}

// Liste des transactions mensuelles (modèles récurrents) avec bouton « Arrêter »
function sectionRecurrentes(donnees, actions) {
  const categorie = indexerCategories(donnees.categories);
  return [
    section('Transactions mensuelles'),
    donnees.recurrentes.length === 0
      ? creer('p', { class: 'aide-section' }, 'Coche « Chaque mois » en ajoutant une transaction (loyer, abonnement, bourse…) pour qu’elle soit ajoutée automatiquement.')
      : creer('div', { class: 'groupe' }, donnees.recurrentes.map((r) => {
        const c = categorie(r.categorieId);
        const sous = trouverSousCategorie(c, r.sousCategorieId);
        return rang({
          icone: emojiRang(sous ?? c, couleurCategorie(c)),
          nom: r.note || c.nom,
          sous: `${formaterMontantSigne(r.montant, r.type)} · le ${r.jour === 1 ? '1er' : r.jour} du mois`,
          droite: pilule('Arrêter', () => actions.arreterRecurrente(r), 'grise'),
        });
      })),
  ];
}

// Liste des débuts de mois indiqués (du plus récent au plus ancien), modifiables et supprimables
function sectionDebutsMois(donnees, actions) {
  const entrees = Object.entries(donnees.debutsMois).sort(([a], [b]) => b.localeCompare(a));
  return [
    section('Début des mois'),
    entrees.length === 0 && creer('p', { class: 'aide-section' }, 'Par défaut, un mois commence le 1er. Quand ta paye arrive en fin de mois, indique ce jour-là comme début du mois suivant.'),
    creer('div', { class: 'groupe' },
      entrees.map(([mois, date]) => rang({
        nom: nomDuMois(mois),
        sous: `commence le ${dateLongue(date)}`,
        droite: [
          creer('button', { type: 'button', class: 'lien-m', onclick: () => actions.modifierDebutMois(mois) }, 'Modifier'),
          creer('button', { type: 'button', class: 'corbeille', 'aria-label': `Faire recommencer ${nomDuMois(mois)} le 1er`, onclick: () => actions.supprimerDebutMois(mois) }, trait('corbeille')),
        ],
      })),
      rangAjout('Nouveau début de mois', actions.commencerMois)),
  ];
}

// Sauvegarde : export, import et remise à zéro
function sectionSauvegarde(actions) {
  const ligne = (nom, sous, icone, onclick) => rang({
    balise: 'button', classe: 'rang--lien', attributs: { onclick },
    icone: creer('span', { class: 'pastille-m pastille-m--pleine', 'aria-hidden': 'true' }, trait(icone)),
    nom, sous, chevron: true,
  });
  return [
    section('Sauvegarde'),
    creer('p', { class: 'aide-section' }, 'Tes données restent uniquement sur cet appareil. Exporte-les de temps en temps pour ne rien perdre.'),
    creer('div', { class: 'groupe' },
      ligne('Sauvegarder', 'Fichier JSON, à réimporter plus tard', 'telecharger', actions.exporterJSON),
      ligne('Exporter pour Excel', 'Fichier CSV', 'tableau', actions.exporterCSV),
      ligne('Importer une sauvegarde', 'Remplace les données actuelles', 'importer', actions.importer)),
    creer('div', { class: 'groupe groupe--espace' },
      creer('button', { type: 'button', class: 'rang rang--danger', onclick: actions.toutEffacer },
        creer('span', { class: 'rang__corps' }, 'Effacer toutes les données'))),
  ];
}

// Écran Réglages : fiche de l'app, apparence, catégories, transactions mensuelles, débuts de mois, sauvegarde
export function rendreReglages(conteneur, { donnees, preferences, actions }) {
  remplir(conteneur,
    creer('article', { class: 'fiche' },
      creer('span', { class: 'fiche__icone', 'aria-hidden': 'true' }, versElement(LOGO_APP)),
      creer('span', { class: 'fiche__textes' },
        creer('span', { class: 'fiche__nom' }, 'Mon Budget'),
        creer('span', { class: 'fiche__sous' }, 'Aucun compte, aucun serveur : tout reste sur ton téléphone.')),
      creer('span', { class: 'fiche__cadenas', 'aria-hidden': 'true' }, trait('cadenas'))),
    sectionApparence(preferences, actions),
    sectionCategories('Catégories de dépenses', 'depense', donnees, actions),
    sectionCategories('Catégories de revenus', 'revenu', donnees, actions),
    sectionRecurrentes(donnees, actions),
    sectionDebutsMois(donnees, actions),
    sectionSauvegarde(actions),
    creer('p', { class: 'note-bas' }, 'Mon Budget · version 2.0'),
  );
}

/* ===================== Feuille d'une catégorie (Réglages) ===================== */

// Contenu de la feuille d'une catégorie : son icône et son nom, son plafond, ses sous-catégories, la suppression
export function contenuCategorie(categorieId, { donnees, actions }) {
  const c = donnees.categories.find((x) => x.id === categorieId);
  if (!c) return creer('p', { class: 'vide' }, 'Cette catégorie n’existe plus.');
  const couleur = couleurCategorie(c);
  const depense = c.type === 'depense';
  // Ajout d'une sous-catégorie : la ligne « + Ajouter » devient un champ (Entrée ou « Ajouter » pour valider)
  const ajout = rangAjout('Ajouter une sous-catégorie', () => {
    const champ = creer('input', { class: 'rang__champ rang__champ--gauche', maxlength: 24, placeholder: 'Nom de la sous-catégorie', autocomplete: 'off', enterkeyhint: 'done', 'aria-label': 'Nom de la nouvelle sous-catégorie' });
    const valider = () => { if (champ.value.trim()) actions.ajouterSousCategorie(c.id, champ.value.trim()); };
    champ.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); valider(); } });
    ajout.replaceWith(creer('div', { class: 'rang rang--ajout' },
      creer('span', { class: 'pastille-m', 'aria-hidden': 'true' }, trait('plus')),
      creer('span', { class: 'rang__corps' }, champ, pilule('Ajouter', valider))));
    champ.focus();
  });
  return [
    creer('div', { class: 'apercu' },
      creer('span', { class: 'apercu__icone', style: `--c: ${couleur}`, 'aria-hidden': 'true' }, iconeDeCategorie(c, 64)),
      creer('span', { class: 'champ-m' }, c.nom)),
    depense && creer('div', { class: 'groupe groupe--feuille' },
      rang({
        balise: 'button', classe: 'rang--simple rang--lien', attributs: { onclick: () => actions.modifierBudget(c.id) },
        nom: 'Plafond mensuel',
        droite: creer('span', { class: 'rang__valeur montant' }, donnees.budgets[c.id] ? formaterMontant(donnees.budgets[c.id]) : 'Aucun'),
        chevron: true,
      })),
    depense && [
      creer('h3', { class: 'feuille__section' }, 'Sous-catégories'),
      creer('div', { class: 'groupe groupe--feuille' },
        (c.sous ?? []).map((s) => rang({
          attributs: { 'data-sous': s.id },
          icone: emojiRang(s, couleur),
          nom: s.nom,
          droite: creer('button', { type: 'button', class: 'corbeille', 'aria-label': `Supprimer la sous-catégorie ${s.nom}`, onclick: () => actions.supprimerSousCategorie(c, s) }, trait('corbeille')),
        })),
        ajout),
      creer('p', { class: 'feuille__aide' }, `Facultatives : à la saisie, tu peux t’arrêter à « ${c.nom} ». Le plafond compte tout ensemble.`),
    ],
    creer('p', { class: 'feuille__aide' }, texteUtilisation(compterUtilisations(c.id, donnees))),
    creer('div', { class: 'groupe groupe--feuille' },
      creer('button', { type: 'button', class: 'rang rang--danger', onclick: () => actions.supprimerCategorie(c) },
        creer('span', { class: 'rang__corps' }, 'Supprimer la catégorie'))),
  ];
}
