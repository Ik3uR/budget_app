// Sous-catégories : fonctions PURES (testables dans Node), sans stockage ni affichage.
//
// Une catégorie de dépense peut avoir des sous-catégories : Sport › Foot, Sport › Salle…
//  - dans les données, chaque catégorie de dépense a une liste « sous » : [{ id, nom, emoji }] ;
//  - une transaction peut viser une sous-catégorie (« sousCategorieId »), c'est facultatif :
//    on peut toujours s'arrêter à la catégorie (« Sport » tout court) ;
//  - le plafond reste celui de la catégorie : il compte toutes ses sous-catégories ensemble.

import { estPayeeParEpargne } from './calculs.js';

// Les catégories de dépense proposées : [nom, emoji, sous-catégories [nom, emoji]]
// (l'emoji est traduit en icône dessinée par icones.js ; sans icône, l'emoji s'affiche tel quel)
export const CATEGORIES_PROPOSEES = [
  ['Logement', '🏠', [['Loyer', '🏠'], ['Électricité', '💡'], ['Eau', '💧'], ['Charges', '🧾']]],
  ['Courses', '🛒', []],
  ['Transport', '🚌', [['Bus et métro', '🚌'], ['Avion', '✈️'], ['Vélo', '🚲']]],
  ['Loisirs', '🎮', [['Cinéma', '🎬'], ['Musique', '🎵'], ['Jeux vidéo', '🎮'], ['Sorties', '🍺']]],
  ['Santé', '💊', [['Médecin', '🩺'], ['Pharmacie', '💊']]],
  ['Abonnements', '📱', [['Téléphone', '📱'], ['Internet', '📶'], ['Streaming', '📺']]],
  ['Restaurant', '🍔', [['Sur place', '🍔'], ['Café', '☕'], ['Livraison', '🍕'], ['Bar', '🍺'], ['Sushis', '🍣']]],
  ['Shopping', '🛍️', [['Vêtements', '👕'], ['Coiffeur', '💇'], ['Cadeaux', '🎁'], ['High-tech', '💻']]],
  ['Essence', '⛽', [['Voiture', '🚗'], ['Moto', '🏍️']]],
  ['État', '🏛️', [['Impôts', '🧾'], ['Amendes', '🏛️']]],
  ['Assurances', '🛡️', [['Voiture', '🚗'], ['Moto', '🏍️'], ['Habitation', '🏠'], ['Mutuelle', '🩺']]],
  ['Sport', '🏋️', [['Foot', '⚽'], ['Salle', '🏋️'], ['Équipement', '👕']]],
  ['Voiture', '🚗', [['Entretien', '🔧'], ['Parking', '🅿️'], ['Péage', '🚗']]],
  ['Moto', '🏍️', [['Entretien', '🔧'], ['Équipement', '🪖'], ['Parking', '🅿️']]],
  ['Autre', '📦', []],
];

// Nom simplifié pour comparer : minuscules, sans accents, sans « s » final (« Abonnements » = « abonnement »)
export function nomSimplifie(nom) {
  return String(nom ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase().replace(/s$/, '');
}

// Petit identifiant lisible tiré d'un nom : « Bus et métro » → « bus-et-metro »
export function identifiantDepuisNom(nom) {
  return nomSimplifie(nom).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'sous';
}

// Sous-catégories proposées pour une catégorie (d'après son nom), avec des identifiants stables
export function sousCategoriesProposees(categorie) {
  const proposee = CATEGORIES_PROPOSEES.find(([nom]) => nomSimplifie(nom) === nomSimplifie(categorie.nom));
  if (!proposee) return [];
  return proposee[2].map(([nom, emoji]) => ({ id: `${categorie.id}:${identifiantDepuisNom(nom)}`, nom, emoji }));
}

// Mise à niveau des anciennes données (version 3 → 4) :
//  - chaque catégorie de dépense reçoit les sous-catégories proposées pour son nom (ou une liste vide) ;
//  - les catégories proposées qui manquent sont ajoutées (sans toucher à celles qui existent).
// nouvelleCouleur(categories) : choisit la teinte d'une catégorie ajoutée (voir calculs.js)
export function completerCategories(categories, nouvelleCouleur) {
  const resultat = categories.map((c) => (c.type === 'depense' && !Array.isArray(c.sous)
    ? { ...c, sous: sousCategoriesProposees(c) }
    : c));
  for (const [nom, emoji] of CATEGORIES_PROPOSEES) {
    const existe = resultat.some((c) => c.type === 'depense' && nomSimplifie(c.nom) === nomSimplifie(nom));
    if (existe) continue;
    let id = identifiantDepuisNom(nom);
    while (resultat.some((c) => c.id === id)) id += '-2'; // un id déjà pris (rare) : on le décline
    const categorie = { id, nom, emoji, type: 'depense', couleur: nouvelleCouleur(resultat) };
    resultat.push({ ...categorie, sous: sousCategoriesProposees(categorie) });
  }
  return resultat;
}

// Retrouve une sous-catégorie d'une catégorie (ou null)
export function trouverSousCategorie(categorie, sousCategorieId) {
  if (!sousCategorieId) return null;
  return categorie?.sous?.find((s) => s.id === sousCategorieId) ?? null;
}

// Total dépensé par sous-catégorie d'une catégorie, du plus grand au plus petit.
// Les dépenses sans sous-catégorie sont regroupées sous sousCategorieId: null.
// Renvoie [{ sousCategorieId, total }] (centimes), sans les totaux nuls.
export function totauxParSousCategorie(transactions, categorieId) {
  const totaux = new Map();
  for (const t of transactions) {
    // Comme pour le total de la catégorie : une dépense payée avec l'épargne ne compte pas dans le mois
    if (t.type !== 'depense' || t.categorieId !== categorieId || estPayeeParEpargne(t)) continue;
    const cle = t.sousCategorieId ?? null;
    totaux.set(cle, (totaux.get(cle) ?? 0) + t.montant);
  }
  return [...totaux].map(([sousCategorieId, total]) => ({ sousCategorieId, total })).sort((a, b) => b.total - a.total);
}
