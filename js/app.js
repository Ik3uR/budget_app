// Point d'entrée de l'application : garde l'état, relie l'interface aux données.
//
// Principe (flux de données à sens unique) :
//   1. une action de l'utilisateur appelle store.js pour modifier les données ;
//   2. on recharge les données (rafraichir) ;
//   3. on redessine l'écran visible à partir de l'état (rendre).
// L'écran est donc toujours le reflet exact des données enregistrées.

import * as store from './store.js';
import { aujourdhui, moisDe, decalerMois, nomDuMois, nomDuMoisSeul, libelleJour, dateLongue } from './dates.js';
import { moisBudgetaire, moisCommencantLe } from './periodes.js';
import {
  genererOccurrences, transactionsDuMois, calculerTotaux, calculerTotalParCategorie, compterUtilisations, choisirCouleur,
  calculerSoldesEpargne,
} from './calculs.js';
import { formaterMontant, formaterMontantSigne, definirMasquage } from './money.js';
import { lirePreferences, enregistrerPreference, appliquerPreferences, suivreThemeSysteme } from './preferences.js';
import { afficherToast, informer, demanderConfirmation, fermerFeuille, ouvrirFeuille } from './ui.js';
import {
  ouvrirFormulaireTransaction, ouvrirFormulaireMontantCible, ouvrirFormulaireCategorie, ouvrirFormulaireCompte,
  ouvrirFormulaireDebutMois, ouvrirFormulaireReleve, ouvrirFormulaireParametresPea,
} from './formulaire.js';
import { calculerValeurEstimee, trierReleves, fraisDuVersement, TAUX_FRAIS_DEFAUT } from './pea.js';
import { nomMoisPuce, montantAvecCentimes, contenuDetail, contenuCategorie, rendreAccueil, rendreHistorique, rendreEpargne, rendreBudgets, rendreReglages } from './ecrans.js';
import { genererJSON, genererCSV, telecharger, nomFichier, validerImport } from './io.js';
import {
  brancherAppuis, placerGoutte, brancherInclinaison, brancherGlisserMois, placerCurseurs, animerBarres, animerFeuille,
  sortirEcran, entrerEcran, animerChangementMois, brancherCarrousels, suivreTitre, brancherGlisserOnglets, changerAvecCercle,
} from './animations.js';
import { animerIllustrations } from './illustrations.js';

// État de l'interface (les données elles-mêmes viennent toujours de store.js)
const etat = {
  donnees: null,
  mois: moisDe(aujourdhui()), // mois affiché, « AAAA-MM » (recalculé au démarrage avec les débuts de mois)
  ecran: 'accueil',
  filtre: null, // id de la catégorie filtrée dans l'historique (null = toutes)
  recherche: '', // texte cherché dans les notes de l'historique ('' = pas de recherche)
  preferences: lirePreferences(), // thème, fond animé, mode discret (propres à cet appareil)
};

/* ===================== Outils ===================== */

// Exécute une action ; en cas d'erreur, l'affiche dans une boîte de dialogue et renvoie false
async function executer(action) {
  try {
    await action();
    return true;
  } catch (erreur) {
    console.error(erreur);
    await informer('Oups, une erreur', erreur.message);
    return false;
  }
}

// Mois budgétaire en cours (si novembre a commencé le 28 octobre, le 30 octobre on est en novembre)
function moisCourant() {
  return moisBudgetaire(aujourdhui(), etat.donnees?.debutsMois);
}

// Recharge les données depuis le store puis redessine
async function rafraichir() {
  etat.donnees = await store.chargerDonnees();
  rendre();
}

/* ===================== Affichage ===================== */

// Titre de chaque écran (sur l'accueil, c'est le mois affiché)
const TITRES = { historique: 'Historique', epargne: 'Épargne', budgets: 'Budgets', reglages: 'Réglages' };

// Met à jour le grand titre (et sa version réduite, qui apparaît quand on fait défiler)
function rendreEnTete() {
  const titre = TITRES[etat.ecran] ?? nomMoisPuce(etat.mois, moisCourant());
  document.getElementById('grand-titre').textContent = titre;
  document.getElementById('barre-titre').textContent = titre;
  // La roue reste « enfoncée » sur l'écran Réglages : un second appui ramène à l'accueil
  document.getElementById('bouton-reglages').setAttribute('aria-pressed', String(etat.ecran === 'reglages'));
}

// Fonctions de rendu de chaque écran
const RENDUS = {
  accueil: rendreAccueil,
  historique: rendreHistorique,
  epargne: rendreEpargne,
  budgets: rendreBudgets,
  reglages: rendreReglages,
};

// Affiche l'écran courant et met à jour l'onglet actif
function rendre() {
  rendreEnTete();
  const conteneur = document.getElementById(`ecran-${etat.ecran}`);
  RENDUS[etat.ecran]?.(conteneur, {
    donnees: etat.donnees,
    mois: etat.mois,
    moisCourant: moisCourant(),
    filtre: etat.filtre,
    recherche: etat.recherche,
    discret: etat.preferences.discret,
    preferences: etat.preferences,
    actions,
  });
  // L'écran est montré AVANT les animations : un élément caché n'a pas de taille (curseurs des puces)
  document.querySelectorAll('.ecran').forEach((ecran) => {
    ecran.hidden = ecran.dataset.ecran !== etat.ecran;
  });
  animerEcran(conteneur);
  document.querySelectorAll('.onglet').forEach((onglet) => {
    if (onglet.dataset.cible === etat.ecran) onglet.setAttribute('aria-current', 'page');
    else onglet.removeAttribute('aria-current');
  });
  placerGoutte();
}

/* ===================== Animations de l'accueil ===================== */

// Animation à jouer au prochain affichage :
//   { type: 'ecran', sens } → entrée en cascade (ouverture de l'app, changement d'onglet)
//   { type: 'mois', sens }  → la carte du solde et les blocs arrivent du côté du mois choisi
//   null → simple rafraîchissement (après un ajout…) : rien ne bouge
let entreePrevue = { type: 'ecran', sens: 1 };
// Dernier solde affiché : le compteur part de là quand le solde change
let soldeAffiche = null;
const mouvementReduit = window.matchMedia('(prefers-reduced-motion: reduce)');

// Animations à chaque affichage d'un écran : les cartes montent en cascade, le solde défile,
// l'aiguille du cadran et les pièces du bocal se mettent en mouvement
function animerEcran(conteneur) {
  animerIllustrations(conteneur);
  placerCurseurs(conteneur);
  animerBarres(conteneur);
  brancherCarrousels(conteneur);
  // Seul le solde de l'accueil porte « data-valeur » : c'est lui qui défile
  const montant = conteneur.querySelector('.vitrine__montant[data-valeur]');
  const cible = montant ? Number(montant.dataset.valeur) : null;
  if (mouvementReduit.matches) {
    soldeAffiche = cible;
    entreePrevue = null;
    return;
  }
  if (entreePrevue?.type === 'ecran') entrerEcran(conteneur, document.getElementById('grand-titre'), entreePrevue.sens);
  if (entreePrevue?.type === 'mois') animerChangementMois(conteneur, entreePrevue.sens);
  entreePrevue = null;
  if (montant) {
    compter(montant, soldeAffiche ?? 0, cible);
    soldeAffiche = cible;
  }
}

// Fait défiler le solde de « depart » à « arrivee » (en centimes) en ~0,8 s, en ralentissant à la fin
function compter(element, depart, arrivee, ecrire = (valeur) => montantAvecCentimes(formaterMontant(valeur))) {
  if (depart === arrivee) return;
  const duree = 800;
  const debut = performance.now();
  const etape = (maintenant) => {
    const t = Math.min(1, (maintenant - debut) / duree);
    const lissage = 1 - (1 - t) ** 3; // « ease-out » cubique
    const valeur = Math.round(depart + (arrivee - depart) * lissage);
    element.replaceChildren(...ecrire(valeur));
    if (t < 1 && element.isConnected) requestAnimationFrame(etape);
  };
  requestAnimationFrame(etape);
}

/* ===================== Récurrences ===================== */

// Crée les transactions récurrentes arrivées à échéance ; renvoie leur nombre
async function appliquerRecurrences() {
  const donnees = await store.chargerDonnees();
  const { nouvelles, derniersMois } = genererOccurrences(donnees.recurrentes, aujourdhui());
  if (nouvelles.length === 0) return 0;
  await store.ajouterTransactions(nouvelles);
  await store.enregistrerDerniersMois(derniersMois);
  return nouvelles.length;
}

// Frais de versement à appliquer (PEA) : un nombre de centimes, ou undefined s'il n'y en a pas
// (undefined : le champ disparaît à l'enregistrement en JSON, les autres transactions restent inchangées)
function fraisPour(valeurs) {
  return fraisDuVersement(valeurs, etat.donnees.pea) || undefined;
}

// Construit un modèle récurrent à partir des valeurs du formulaire
function modeleDepuis(valeurs) {
  return {
    type: valeurs.type,
    montant: valeurs.montant,
    categorieId: valeurs.categorieId,
    note: valeurs.note,
    jour: Number(valeurs.date.slice(8, 10)),
    frais: fraisPour(valeurs),
    payeAvec: valeurs.payeAvec,
    sousCategorieId: valeurs.sousCategorieId,
  };
}

/* ===================== Transactions ===================== */

// Messages affichés après un ajout ou une suppression, selon le type
const MESSAGES = {
  depense: { ajout: 'Dépense ajoutée', suppression: 'Dépense supprimée', titre: 'Supprimer cette dépense ?' },
  revenu: { ajout: 'Revenu ajouté', suppression: 'Revenu supprimé', titre: 'Supprimer ce revenu ?' },
  epargne: { ajout: 'Argent mis de côté', suppression: 'Versement supprimé', titre: 'Supprimer ce versement d’épargne ?' },
  retrait: { ajout: 'Retrait enregistré', suppression: 'Retrait supprimé', titre: 'Supprimer ce retrait d’épargne ?' },
};

// Pour un retrait, vérifie que le compte contient assez d'argent ; renvoie un message d'erreur ou null
// (idExclu : en modification, on ne compte pas l'ancienne version de la transaction)
function verifierRetrait(valeurs, idExclu = null) {
  // Une dépense payée avec l'épargne est, pour le compte, un retrait comme un autre
  const compteId = valeurs.type === 'retrait' ? valeurs.categorieId : valeurs.payeAvec;
  if (!compteId) return null;
  let disponible = calculerSoldesEpargne(etat.donnees.transactions, { idExclu, soldesInitiaux: etat.donnees.soldesInitiaux })
    .get(compteId) ?? 0;
  // Pour le PEA, on peut retirer jusqu'à sa valeur réelle (plus-values comprises) si elle est connue
  const pea = etat.donnees.pea;
  if (pea?.compteId === compteId) {
    const valeur = calculerValeurEstimee(pea, etat.donnees.transactions.filter((t) => t.id !== idExclu));
    if (valeur !== null) disponible = valeur;
  }
  if (valeurs.montant <= disponible) return null;
  const compte = etat.donnees.categories.find((c) => c.id === compteId);
  const verbe = valeurs.type === 'retrait' ? 'retirer' : 'payer';
  return `Il n’y a que ${formaterMontant(Math.max(disponible, 0))} sur « ${compte.nom} ». Tu ne peux pas ${verbe} plus.`;
}

// Valide un formulaire de transaction : contrôle du retrait, puis enregistrement
async function validerTransaction(valeurs, idExclu, enregistrer) {
  const probleme = verifierRetrait(valeurs, idExclu);
  if (probleme) {
    await informer('Solde insuffisant', probleme);
    return false; // la feuille reste ouverte pour corriger le montant
  }
  return executer(enregistrer);
}

// Enregistre une nouvelle transaction (et son modèle mensuel si « Chaque mois » est coché)
async function ajouterTransaction(valeurs) {
  const { chaqueMois, ...champs } = valeurs;
  let recurrenteId = null;
  if (chaqueMois) {
    const modele = await store.ajouterRecurrente({ ...modeleDepuis(valeurs), dernierMois: moisDe(valeurs.date) });
    recurrenteId = modele.id;
  }
  await store.ajouterTransaction({ ...champs, frais: fraisPour(valeurs), recurrenteId });
  // Si la date est dans un mois passé, on rattrape les mois suivants
  if (chaqueMois) await appliquerRecurrences();
}

// Ouvre le formulaire d'ajout (bouton « + », ou boutons de l'écran Épargne)
function ouvrirAjout(typeParDefaut = 'depense', categorieDemandee = null) {
  ouvrirFormulaireTransaction({
    categories: etat.donnees.categories,
    pea: etat.donnees.pea,
    typeParDefaut,
    categorieDemandee,
    surValider: (valeurs) => validerTransaction(valeurs, null, async () => {
      await ajouterTransaction(valeurs);
      const libelle = MESSAGES[valeurs.type].ajout;
      const moisTransaction = moisBudgetaire(valeurs.date, etat.donnees.debutsMois);
      afficherToast(moisTransaction !== etat.mois ? `${libelle} en ${nomDuMois(moisTransaction).toLowerCase()}` : libelle, { coche: true });
      await rafraichir();
      fermerFeuille(); // la question éventuelle s'affiche une fois la saisie refermée
      await proposerNouveauMois(valeurs);
    }),
  });
}

// Après un revenu reçu en fin de mois, propose de faire commencer le mois suivant ce jour-là (paye)
async function proposerNouveauMois(valeurs) {
  if (valeurs.type !== 'revenu') return;
  const debuts = etat.donnees.debutsMois;
  const mois = moisCommencantLe(valeurs.date);
  // Seulement pour un revenu reçu à partir du 15, si ce mois n'a pas encore de début et n'a pas déjà commencé
  if (mois === moisDe(valeurs.date) || debuts[mois] || moisBudgetaire(valeurs.date, debuts) === mois) return;
  const ok = await demanderConfirmation({
    titre: `Commencer ${nomDuMoisSeul(mois)} ?`,
    message: `Si ce revenu est ta paye de ${nomDuMoisSeul(mois)}, ce mois peut commencer le ${dateLongue(valeurs.date)} : ce revenu et tes prochaines dépenses compteront pour ${nomDuMoisSeul(mois)}.`,
    libelleValider: 'Oui',
    libelleAnnuler: 'Non',
  });
  if (ok) await enregistrerDebutMois({ mois, date: valeurs.date });
}

// Enregistre la modification d'une transaction et met à jour son modèle mensuel si besoin
async function enregistrerModification(transaction, modele, valeurs) {
  const { chaqueMois, ...champs } = valeurs;
  let recurrenteId = modele ? modele.id : null;
  if (modele && chaqueMois) {
    // Toujours mensuelle : les mois suivants reprendront les nouvelles valeurs
    await store.modifierRecurrente(modele.id, modeleDepuis(valeurs));
  } else if (modele && !chaqueMois) {
    // Case décochée : on arrête la répétition (les transactions passées restent)
    await store.supprimerRecurrente(modele.id);
    recurrenteId = null;
  } else if (!modele && chaqueMois) {
    const nouveau = await store.ajouterRecurrente({ ...modeleDepuis(valeurs), dernierMois: moisDe(valeurs.date) });
    recurrenteId = nouveau.id;
  }
  await store.modifierTransaction(transaction.id, { ...champs, frais: fraisPour(valeurs), recurrenteId });
  if (!modele && chaqueMois) await appliquerRecurrences();
}

// Demande confirmation puis supprime une transaction
async function confirmerSuppression(transaction) {
  const categorie = etat.donnees.categories.find((c) => c.id === transaction.categorieId);
  const ok = await demanderConfirmation({
    titre: MESSAGES[transaction.type].titre,
    message: `${categorie?.nom ?? 'Transaction'} · ${formaterMontant(transaction.montant)} · ${libelleJour(transaction.date).toLowerCase()}. Cette action est définitive.`,
    libelleValider: 'Supprimer',
    danger: true,
  });
  if (!ok) return;
  const reussi = await executer(() => store.supprimerTransaction(transaction.id));
  if (!reussi) return;
  fermerFeuille();
  afficherToast(MESSAGES[transaction.type].suppression);
  await rafraichir();
}

// Suppression rapide (ligne glissée vers la gauche) : pas de confirmation, mais « Annuler » pendant 5 s
async function supprimerAvecAnnulation(transaction) {
  if (!await executer(() => store.supprimerTransaction(transaction.id))) return;
  await rafraichir();
  afficherToast(MESSAGES[transaction.type].suppression, {
    action: {
      libelle: 'Annuler',
      surClic: async () => {
        if (await executer(() => store.restaurerTransaction(transaction))) {
          afficherToast('Transaction restaurée', { coche: true });
          await rafraichir();
        }
      },
    },
  });
}

// Ouvre le formulaire pré-rempli pour modifier une transaction
function ouvrirModification(transaction) {
  const modele = etat.donnees.recurrentes.find((r) => r.id === transaction.recurrenteId) ?? null;
  ouvrirFormulaireTransaction({
    categories: etat.donnees.categories,
    pea: etat.donnees.pea,
    transaction,
    estRecurrente: modele !== null,
    surValider: (valeurs) => validerTransaction(valeurs, transaction.id, async () => {
      await enregistrerModification(transaction, modele, valeurs);
      afficherToast('Transaction modifiée', { coche: true });
      await rafraichir();
    }),
    surSupprimer: () => confirmerSuppression(transaction),
  });
}

/* ===================== Budgets ===================== */

// Ouvre la saisie du plafond d'une catégorie, ou du budget global si categorieId vaut null
function ouvrirBudget(categorieId) {
  const duMois = transactionsDuMois(etat.donnees.transactions, etat.mois, etat.donnees.debutsMois);
  const global = categorieId === null;
  const categorie = etat.donnees.categories.find((c) => c.id === categorieId);
  const depense = global
    ? calculerTotaux(duMois).depenses
    : (calculerTotalParCategorie(duMois).find((t) => t.categorieId === categorieId)?.total ?? 0);
  // Une seule fonction d'enregistrement : null = retirer le plafond
  const enregistrer = (plafond, message) => executer(async () => {
    if (global) await store.definirBudgetGlobal(plafond);
    else await store.definirBudget(categorieId, plafond);
    afficherToast(message);
    await rafraichir();
  });
  ouvrirFormulaireMontantCible({
    titre: global ? 'Budget global du mois' : `Budget ${categorie.emoji} ${categorie.nom}`,
    valeur: global ? etat.donnees.budgetGlobal : (etat.donnees.budgets[categorieId] ?? null),
    libelleChamp: 'Plafond mensuel',
    aide: `Dépensé ce mois-ci : ${formaterMontant(depense)}. Ce plafond s'applique à tous les mois.`,
    libelleRetirer: 'Retirer le plafond',
    surValider: (plafond) => enregistrer(plafond, 'Budget enregistré'),
    surRetirer: () => enregistrer(null, 'Plafond retiré'),
  });
}

/* ===================== Épargne ===================== */

// Ouvre la feuille d'un compte d'épargne : solde de départ et objectif
function ouvrirCompte(compteId) {
  const compte = etat.donnees.categories.find((c) => c.id === compteId);
  // Versements − retraits enregistrés dans l'app (sans le solde de départ)
  const mouvements = calculerSoldesEpargne(etat.donnees.transactions).get(compteId) ?? 0;
  ouvrirFormulaireCompte({
    compte,
    soldeInitial: etat.donnees.soldesInitiaux[compteId] ?? null,
    objectif: etat.donnees.objectifs[compteId] ?? null,
    mouvements,
    surValider: async (valeurs) => {
      // Baisser le solde de départ ne doit pas rendre le compte négatif (à cause de retraits déjà faits)
      if ((valeurs.soldeInitial ?? 0) + mouvements < 0) {
        await informer('Solde de départ trop bas',
          `Des retraits ont déjà été enregistrés sur ce compte : le solde de départ doit être d’au moins ${formaterMontant(-mouvements)}.`);
        return false;
      }
      return executer(async () => {
        await store.definirCompte(compteId, valeurs);
        afficherToast('Compte mis à jour');
        await rafraichir();
      });
    },
  });
}

/* ===================== PEA ===================== */

// Enregistre une nouvelle configuration du PEA puis redessine
function enregistrerPea(pea, message) {
  return executer(async () => {
    await store.definirPea(pea);
    afficherToast(message);
    await rafraichir();
  });
}

// Remplace (ou ajoute) le relevé d'une date ; ancienneDate = date du relevé modifié, s'il a changé de date
function relevesAvec(releve, ancienneDate = null) {
  const autres = etat.donnees.pea.releves.filter((r) => r.date !== releve.date && r.date !== ancienneDate);
  return trierReleves([...autres, releve]);
}

// Ouvre la feuille « Faire le point » (nouveau relevé, date du jour)
function ajouterReleve() {
  ouvrirFormulaireReleve({
    surValider: (releve) => enregistrerPea({ ...etat.donnees.pea, releves: relevesAvec(releve) }, 'Relevé enregistré'),
  });
}

// Ouvre un relevé existant pour le modifier ou le supprimer
function modifierReleve(releve) {
  ouvrirFormulaireReleve({
    releve,
    surValider: (nouveau) => enregistrerPea({ ...etat.donnees.pea, releves: relevesAvec(nouveau, releve.date) }, 'Relevé modifié'),
    surSupprimer: async () => {
      const ok = await demanderConfirmation({
        titre: 'Supprimer ce relevé ?',
        message: `Relevé du ${dateLongue(releve.date)} : ${formaterMontant(releve.valeur)}.`,
        libelleValider: 'Supprimer',
        danger: true,
      });
      if (!ok) return;
      const releves = etat.donnees.pea.releves.filter((r) => r.date !== releve.date);
      if (await enregistrerPea({ ...etat.donnees.pea, releves }, 'Relevé supprimé')) fermerFeuille();
    },
  });
}

// Ouvre les paramètres du PEA (ou l'activation du suivi s'il n'existe pas encore)
function ouvrirParametresPea() {
  const pea = etat.donnees.pea;
  ouvrirFormulaireParametresPea({
    pea,
    investiDepart: pea ? (etat.donnees.soldesInitiaux[pea.compteId] ?? null) : null,
    surValider: ({ dateOuverture, investiDepart, tauxFrais }) => executer(async () => {
      const compteId = pea ? pea.compteId : await compteDuPea();
      await store.definirCompte(compteId, { soldeInitial: investiDepart, objectif: etat.donnees.objectifs[compteId] ?? null });
      await store.definirPea({ compteId, dateOuverture, tauxFrais: tauxFrais ?? TAUX_FRAIS_DEFAUT, releves: pea?.releves ?? [] });
      afficherToast(pea ? 'PEA mis à jour' : 'Suivi du PEA activé');
      await rafraichir();
    }),
    surSupprimer: supprimerPea,
  });
}

// Compte d'épargne utilisé pour le PEA : un compte « PEA » existant, sinon on le crée
async function compteDuPea() {
  const existant = etat.donnees.categories.find((c) => c.type === 'epargne' && c.nom.trim().toLowerCase() === 'pea');
  if (existant) return existant.id;
  const couleur = choisirCouleur(etat.donnees.categories, 'epargne');
  const compte = await store.ajouterCategorie({ nom: 'PEA', emoji: '📈', type: 'epargne', couleur });
  return compte.id;
}

// Supprime le PEA (compte, relevés, paramètres), seulement s'il n'a aucun versement ni retrait
async function supprimerPea() {
  const { compteId } = etat.donnees.pea;
  const utilisations = compterUtilisations(compteId, etat.donnees);
  if (utilisations.total > 0) {
    await informer('Impossible de supprimer le PEA',
      `Il a ${utilisations.total} mouvement${utilisations.total > 1 ? 's' : ''} (versements, retraits ou transactions mensuelles). Supprime-les d’abord dans l’Historique ou les Réglages.`);
    return;
  }
  const ok = await demanderConfirmation({
    titre: 'Supprimer le PEA ?',
    message: 'Ses relevés de valeur, sa date d’ouverture et son montant investi de départ seront supprimés.',
    libelleValider: 'Supprimer',
    danger: true,
  });
  // supprimerCategorie efface aussi la configuration du PEA, son solde de départ et son objectif
  if (ok && await executer(() => store.supprimerCategorie(compteId))) {
    fermerFeuille();
    afficherToast('PEA supprimé');
    await rafraichir();
  }
}

/* ===================== Début des mois ===================== */

// Enregistre le début d'un mois puis affiche le mois en cours
function enregistrerDebutMois({ mois, date }) {
  return executer(async () => {
    await store.definirDebutMois(mois, date);
    afficherToast(`${nomDuMois(mois)} commence le ${dateLongue(date)}`);
    etat.donnees = await store.chargerDonnees();
    etat.mois = moisCourant();
    rendre();
  });
}

// Ouvre la feuille pour indiquer le début d'un mois (date du jour proposée)
function ouvrirDebutMois() {
  ouvrirFormulaireDebutMois({ date: aujourdhui(), surValider: enregistrerDebutMois });
}

// Ouvre la feuille pour modifier le début d'un mois déjà indiqué
function modifierDebutMois(mois) {
  ouvrirFormulaireDebutMois({ date: etat.donnees.debutsMois[mois], mois, surValider: enregistrerDebutMois });
}

// Supprime le début indiqué d'un mois : il recommence le 1er
async function supprimerDebutMois(mois) {
  const ok = await demanderConfirmation({
    titre: 'Revenir au 1er du mois ?',
    message: `${nomDuMois(mois)} recommencera le 1er ${nomDuMoisSeul(mois)}. Tes transactions ne changent pas : seul leur regroupement par mois est recalculé.`,
    libelleValider: 'Revenir au 1er',
  });
  if (ok && await executer(() => store.definirDebutMois(mois, null))) {
    afficherToast(`${nomDuMois(mois)} commence le 1er`);
    etat.donnees = await store.chargerDonnees();
    etat.mois = moisCourant();
    rendre();
  }
}

/* ===================== Catégories ===================== */

// Ouvre la création d'une catégorie (couleur attribuée automatiquement)
function ouvrirAjoutCategorie(type) {
  const nomExiste = (nom, typeChoisi) => etat.donnees.categories
    .some((c) => c.type === typeChoisi && c.nom.toLocaleLowerCase('fr') === nom.toLocaleLowerCase('fr'));
  ouvrirFormulaireCategorie({
    type,
    nomExiste,
    surValider: (valeurs) => executer(async () => {
      const couleur = choisirCouleur(etat.donnees.categories, valeurs.type);
      await store.ajouterCategorie({ ...valeurs, couleur });
      afficherToast('Catégorie ajoutée');
      await rafraichir();
    }),
  });
}

// Précise ce qui disparaît avec une catégorie : plafond, solde de départ, objectif
function detailsSuppression(id) {
  const d = etat.donnees;
  if (d.soldesInitiaux[id]) return `, ainsi que son solde de départ de ${formaterMontant(d.soldesInitiaux[id])}`;
  if (d.budgets[id]) return ', ainsi que son plafond';
  if (d.objectifs[id]) return ', ainsi que son objectif';
  return '';
}

// Supprime une catégorie si elle n'est utilisée nulle part (sinon on explique pourquoi c'est impossible)
async function supprimerCategorie(categorie) {
  const utilisations = compterUtilisations(categorie.id, etat.donnees);
  if (utilisations.total > 0) {
    const details = [];
    if (utilisations.transactions > 0) details.push(`${utilisations.transactions} transaction${utilisations.transactions > 1 ? 's' : ''}`);
    if (utilisations.recurrentes > 0) details.push(`${utilisations.recurrentes} transaction${utilisations.recurrentes > 1 ? 's' : ''} mensuelle${utilisations.recurrentes > 1 ? 's' : ''}`);
    await informer('Catégorie utilisée',
      `« ${categorie.nom} » est utilisée par ${details.join(' et ')}. Change leur catégorie ou supprime-les d’abord.`);
    return;
  }
  const memeType = etat.donnees.categories.filter((c) => c.type === categorie.type);
  if (memeType.length === 1) {
    const quoi = categorie.type === 'depense' ? 'une catégorie de dépenses' : 'une catégorie de revenus';
    await informer('Impossible de supprimer', `Il faut garder au moins ${quoi}.`);
    return;
  }
  const ok = await demanderConfirmation({
    titre: 'Supprimer cette catégorie ?',
    message: `« ${categorie.nom} » sera retirée de la liste${detailsSuppression(categorie.id)}.`,
    libelleValider: 'Supprimer',
    danger: true,
  });
  if (ok && await executer(() => store.supprimerCategorie(categorie.id))) {
    afficherToast('Catégorie supprimée');
    await rafraichir();
  }
}

/* ===================== Feuilles de détail et de catégorie ===================== */

// Ouvre (ou redessine) la feuille de détail : cle = 'budget' (budget du mois) ou l'id d'une catégorie
function voirDetail(cle) {
  const titre = cle === 'budget' ? 'Budget du mois' : (etat.donnees.categories.find((c) => c.id === cle)?.nom ?? 'Catégorie');
  const corps = ouvrirFeuille(titre, contenuDetail(cle, { donnees: etat.donnees, mois: etat.mois, actions }), { classe: 'feuille--detail' });
  animerFeuille(corps);
  // Le total défile depuis 0, comme le solde de l'accueil
  const total = corps.querySelector('.detail__montant[data-valeur]');
  if (total && !mouvementReduit.matches) compter(total, 0, Number(total.dataset.valeur), (valeur) => [formaterMontant(valeur)]);
}

// Ouvre (ou redessine) la feuille d'une catégorie (Réglages) : plafond, sous-catégories, suppression
function gererCategorie(categorieId) {
  const categorie = etat.donnees.categories.find((c) => c.id === categorieId);
  const corps = ouvrirFeuille(categorie?.nom ?? 'Catégorie', contenuCategorie(categorieId, { donnees: etat.donnees, actions }), { classe: 'feuille--detail' });
  animerFeuille(corps);
}

// Ajoute une sous-catégorie (son icône reprend celle de la catégorie) ; la feuille reste ouverte
async function ajouterSousCategorie(categorieId, nom) {
  const categorie = etat.donnees.categories.find((c) => c.id === categorieId);
  if ((categorie.sous ?? []).some((s) => s.nom.toLocaleLowerCase('fr') === nom.toLocaleLowerCase('fr'))) {
    afficherToast(`« ${nom} » existe déjà`);
    return;
  }
  if (await executer(() => store.ajouterSousCategorie(categorieId, { nom, emoji: categorie.emoji }))) {
    afficherToast('Sous-catégorie ajoutée', { coche: true });
    await rafraichir();
    gererCategorie(categorieId);
  }
}

// Supprime une sous-catégorie : ses dépenses restent dans la catégorie (sans sous-catégorie)
async function supprimerSousCategorie(categorie, sous) {
  const nombre = etat.donnees.transactions.filter((t) => t.sousCategorieId === sous.id).length;
  const ok = await demanderConfirmation({
    titre: `Supprimer « ${sous.nom} » ?`,
    message: nombre > 0
      ? `Ses ${nombre} dépense${nombre > 1 ? 's' : ''} resteront dans « ${categorie.nom} », sans sous-catégorie.`
      : `Elle sera retirée de « ${categorie.nom} ».`,
    libelleValider: 'Supprimer',
    danger: true,
  });
  if (ok && await executer(() => store.supprimerSousCategorie(categorie.id, sous.id))) {
    await rafraichir();
    gererCategorie(categorie.id);
  }
}

// Arrête une transaction mensuelle (les transactions déjà créées restent)
async function arreterRecurrente(modele) {
  const nom = modele.note || etat.donnees.categories.find((c) => c.id === modele.categorieId)?.nom || 'Transaction';
  const ok = await demanderConfirmation({
    titre: 'Arrêter cette transaction mensuelle ?',
    message: `« ${nom} » (${formaterMontantSigne(modele.montant, modele.type)}) ne sera plus ajoutée les mois suivants. Les transactions déjà créées sont conservées.`,
    libelleValider: 'Arrêter',
    danger: true,
  });
  if (ok && await executer(() => store.supprimerRecurrente(modele.id))) {
    afficherToast('Répétition arrêtée');
    await rafraichir();
  }
}

/* ===================== Sauvegarde ===================== */

// Télécharge toutes les données au format JSON (sauvegarde complète, réimportable)
function exporterJSON() {
  telecharger(nomFichier('json'), genererJSON(etat.donnees), 'application/json');
  afficherToast('Sauvegarde exportée');
}

// Télécharge les transactions au format CSV (pour Excel / LibreOffice)
function exporterCSV() {
  if (etat.donnees.transactions.length === 0) {
    informer('Rien à exporter', 'Ajoute au moins une transaction avant d’exporter en CSV.');
    return;
  }
  telecharger(nomFichier('csv'), genererCSV(etat.donnees), 'text/csv;charset=utf-8');
  afficherToast('Fichier CSV exporté');
}

// Lit un fichier JSON choisi par l'utilisateur, le valide, puis remplace les données après confirmation
async function importerFichier(fichier) {
  let objet;
  try {
    objet = JSON.parse(await fichier.text());
  } catch {
    await informer('Import impossible', 'Ce fichier n’est pas un fichier JSON valide.');
    return;
  }
  const resultat = validerImport(objet);
  if (!resultat.ok) {
    await informer('Import impossible', resultat.erreur);
    return;
  }
  const nb = resultat.donnees.transactions.length;
  const ok = await demanderConfirmation({
    titre: 'Remplacer tes données ?',
    message: `Le fichier contient ${nb} transaction${nb > 1 ? 's' : ''}. Toutes tes données actuelles seront remplacées. Pense à exporter une sauvegarde avant si besoin.`,
    libelleValider: 'Remplacer',
    danger: true,
  });
  if (!ok) return;
  const reussi = await executer(async () => {
    await store.remplacerDonnees(resultat.donnees);
    await appliquerRecurrences();
  });
  if (reussi) {
    afficherToast('Données importées');
    await rafraichir();
  }
}

// Ouvre le sélecteur de fichier du téléphone pour l'import
function choisirFichierImport() {
  const champ = creerChampFichier();
  champ.value = ''; // permet de réimporter le même fichier deux fois de suite
  champ.click();
}

// Crée (une seule fois) le champ <input type="file"> invisible utilisé pour l'import
function creerChampFichier() {
  let champ = document.getElementById('champ-import');
  if (!champ) {
    champ = Object.assign(document.createElement('input'), { type: 'file', id: 'champ-import', accept: '.json,application/json', hidden: true });
    champ.addEventListener('change', () => {
      if (champ.files[0]) importerFichier(champ.files[0]);
    });
    document.body.append(champ);
  }
  return champ;
}

// Efface toutes les données après une confirmation explicite
async function toutEffacer() {
  const ok = await demanderConfirmation({
    titre: 'Tout effacer ?',
    message: 'Transactions, budgets et catégories personnalisées seront définitivement supprimés. Exporte une sauvegarde avant si tu veux pouvoir les récupérer.',
    libelleValider: 'Tout effacer',
    danger: true,
  });
  if (ok && await executer(store.reinitialiser)) {
    afficherToast('Données effacées');
    await rafraichir();
  }
}

/* ===================== Actions transmises aux écrans ===================== */

// Les écrans n'appellent jamais store.js directement : ils passent par ces fonctions
const actions = {
  allerAuMois,
  modifierTransaction: ouvrirModification,
  supprimerTransaction: supprimerAvecAnnulation,
  modifierBudget: ouvrirBudget,
  ajouterEpargne: ouvrirAjout,
  modifierCompte: ouvrirCompte,
  commencerMois: ouvrirDebutMois,
  ajouterReleve,
  modifierReleve,
  parametresPea: ouvrirParametresPea,
  modifierDebutMois,
  supprimerDebutMois,
  ajouterCategorie: ouvrirAjoutCategorie,
  supprimerCategorie,
  voirDetail,
  gererCategorie,
  ajouterSousCategorie,
  supprimerSousCategorie,
  arreterRecurrente,
  exporterJSON,
  exporterCSV,
  importer: choisirFichierImport,
  toutEffacer,
  // Depuis l'accueil : ouvre l'Historique du mois affiché, filtré sur une catégorie (sans recherche en cours)
  voirCategorie(categorieId) {
    fermerFeuille();
    etat.filtre = categorieId;
    etat.recherche = '';
    changerEcran('historique');
  },
  changerFiltre(categorieId) {
    etat.filtre = categorieId;
    rendre();
  },
  // Pas de rendre() ici : l'écran Historique met à jour seulement ses résultats,
  // sinon le champ serait recréé à chaque lettre et le clavier se fermerait
  changerRecherche(texte) {
    etat.recherche = texte;
  },
  // Mode discret : masque tous les montants (mémorisé sur cet appareil)
  basculerDiscret() {
    changerPreference('discret', !etat.preferences.discret);
  },
  // La nouvelle apparence s'ouvre en cercle depuis le doigt
  changerTheme(theme) {
    changerAvecCercle(() => changerPreference('theme', theme));
  },
};

// Enregistre une préférence d'affichage, l'applique, puis redessine
function changerPreference(nom, valeur) {
  etat.preferences = enregistrerPreference(nom, valeur);
  appliquerPreferences(etat.preferences);
  definirMasquage(etat.preferences.discret);
  rendre();
}

/* ===================== Navigation ===================== */

// Change d'écran (onglets du bas)
// Ordre des écrans de gauche à droite (pour savoir de quel côté le nouvel écran arrive)
const ORDRE_ECRANS = ['accueil', 'historique', 'epargne', 'budgets', 'reglages'];
let enRoute = false; // un changement d'écran est en cours (on ignore les touchers en rafale)

// Change d'écran : l'ancien glisse et s'efface, puis le nouveau entre en cascade
async function changerEcran(nomEcran) {
  if (nomEcran === etat.ecran) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  if (enRoute) return;
  enRoute = true;
  const sens = Math.sign(ORDRE_ECRANS.indexOf(nomEcran) - ORDRE_ECRANS.indexOf(etat.ecran)) || 1;
  await sortirEcran(document.getElementById(`ecran-${etat.ecran}`), document.getElementById('grand-titre'), sens);
  entreePrevue = { type: 'ecran', sens };
  etat.ecran = nomEcran;
  window.scrollTo(0, 0);
  rendre();
  enRoute = false;
}

// Avance ou recule d'un mois (n = 1 ou -1), ou revient au mois actuel (n = 0)
function changerMois(n) {
  allerAuMois(n === 0 ? moisCourant() : decalerMois(etat.mois, n));
}

// Affiche un mois précis (« AAAA-MM »), choisi avec les puces des mois
function allerAuMois(mois) {
  if (mois === etat.mois) return;
  entreePrevue = { type: 'mois', sens: mois > etat.mois ? 1 : -1 };
  etat.mois = mois;
  etat.filtre = null;
  rendre();
}

// Branche tous les écouteurs d'événements permanents
function brancherEvenements() {
  document.querySelector('.onglets').addEventListener('click', (evenement) => {
    const onglet = evenement.target.closest('.onglet');
    if (onglet) changerEcran(onglet.dataset.cible);
  });
  document.getElementById('bouton-reglages').addEventListener('click', () => changerEcran(etat.ecran === 'reglages' ? 'accueil' : 'reglages'));
  // Sur l'écran Épargne, le « + » propose directement de mettre de l'argent de côté
  document.getElementById('bouton-ajouter').addEventListener('click', () => ouvrirAjout(etat.ecran === 'epargne' ? 'epargne' : 'depense'));
}

/* ===================== Démarrage ===================== */

// Enregistre le service worker (hors connexion). Il n'existe qu'en HTTPS ou sur localhost.
function enregistrerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('./sw.js').catch((erreur) => console.warn('Service worker non enregistré :', erreur));
}

// Quand on revient sur l'app (ouverte en arrière-plan depuis hier), on crée les récurrences du jour
function surRetourDansApp() {
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState !== 'visible') return;
    const crees = await appliquerRecurrences().catch(() => 0);
    if (crees > 0) await rafraichir();
  });
}

// Pas de zoom à deux doigts : Safari iOS ignore « user-scalable=no » (accessibilité), il faut bloquer le geste lui-même
function bloquerZoom() {
  for (const geste of ['gesturestart', 'gesturechange']) {
    document.addEventListener(geste, (evenement) => evenement.preventDefault(), { passive: false });
  }
}

// Lance l'application
async function demarrer() {
  bloquerZoom();
  brancherAppuis();
  brancherInclinaison();
  suivreTitre();
  brancherGlisserOnglets(changerEcran);
  // Glisser la carte du solde sur le côté change de mois (vers la gauche : le mois suivant)
  brancherGlisserMois((sens) => changerMois(sens));
  appliquerPreferences(etat.preferences);
  definirMasquage(etat.preferences.discret);
  // En mode « Automatique », le thème suit le téléphone en direct
  suivreThemeSysteme(() => appliquerPreferences(etat.preferences));
  brancherEvenements();
  surRetourDansApp();
  await executer(appliquerRecurrences);
  etat.donnees = await store.chargerDonnees();
  etat.mois = moisCourant(); // tient compte des débuts de mois indiqués
  rendre();
  enregistrerServiceWorker();
}

demarrer();
