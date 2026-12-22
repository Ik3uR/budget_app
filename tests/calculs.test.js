// Tests des fonctions pures (montants, dates, calculs). Lancement : npm test (ou node --test)
import { test } from 'node:test';
import assert from 'node:assert/strict';
const R = '../js/';
const m = await import(R + 'money.js');
const d = await import(R + 'dates.js');
const c = await import(R + 'calculs.js');

test('parserMontant', () => {
  assert.equal(m.parserMontant('12'), 1200);
  assert.equal(m.parserMontant('12,5'), 1250);
  assert.equal(m.parserMontant('12.50'), 1250);
  assert.equal(m.parserMontant('1 234,56'), 123456);
  assert.equal(m.parserMontant('0,1'), 10);
  assert.equal(m.parserMontant('0,29'), 29); // 0.29*100 = 28.999… en flottant !
  assert.equal(m.parserMontant('12,'), 1200);
  for (const mauvais of ['', '0', 'abc', '12,345', '-5', '1,2,3', '99999999999']) assert.equal(m.parserMontant(mauvais), null, mauvais);
});
test('formaterMontant', () => {
  assert.equal(m.formaterMontant(123456).replace(/\s/g, ' '), '1 234,56 €');
  assert.equal(m.formaterMontantCourt(25000).replace(/\s/g, ' '), '250 €');
  assert.equal(m.formaterMontantCourt(25050).replace(/\s/g, ' '), '250,50 €');
  assert.equal(m.formaterMontant(-1200).replace(/\s/g, ' '), '−12,00 €');
  assert.equal(m.centimesVersSaisie(1205), '12,05');
});
test('dates', () => {
  assert.equal(d.decalerMois('2026-12', 1), '2027-01');
  assert.equal(d.decalerMois('2026-01', -1), '2025-12');
  assert.equal(d.joursDansMois('2028-02'), 29);
  assert.equal(d.dateDansMois('2026-02', 31), '2026-02-28');
  assert.equal(d.nomDuMois('2026-10'), 'Octobre 2026');
  assert.equal(d.libelleJour('2026-10-04', '2026-10-05'), 'Hier');
  assert.equal(d.libelleJour('2026-10-01', '2026-10-05'), 'Jeudi 1 octobre');
  assert.equal(d.deMois('2026-10'), 'd’octobre');
  assert.equal(d.deMois('2026-03'), 'de mars');
  assert.ok(!d.estDateValide('2026-02-30'));
  assert.ok(d.estDateValide('2026-02-28'));
});
const tx = [
  { type: 'revenu', montant: 80000, categorieId: 'job', date: '2026-09-28', creeLe: 1 },
  { type: 'depense', montant: 45000, categorieId: 'logement', date: '2026-10-05', creeLe: 2 },
  { type: 'depense', montant: 1890, categorieId: 'courses', date: '2026-10-05', creeLe: 3 },
  { type: 'depense', montant: 3000, categorieId: 'courses', date: '2026-10-02', creeLe: 4 },
  { type: 'revenu', montant: 20000, categorieId: 'aides', date: '2026-10-01', creeLe: 5 },
];
test('totaux et soldes', () => {
  const oct = c.transactionsDuMois(tx, '2026-10');
  assert.deepEqual(c.calculerTotaux(oct), { revenus: 20000, depenses: 49890, epargne: 0, frais: 0, solde: -29890 });
  assert.equal(c.calculerSoldeCumule(tx, '2026-10'), 80000 - 29890);
  assert.equal(c.calculerSoldeCumule(tx, '2026-09'), 80000);
  assert.deepEqual(c.calculerTotalParCategorie(oct), [{ categorieId: 'logement', total: 45000 }, { categorieId: 'courses', total: 4890 }]);
  const g = c.grouperParJour(oct);
  assert.deepEqual(g.map((x) => x.date), ['2026-10-05', '2026-10-02', '2026-10-01']);
  assert.equal(g[0].transactions[0].creeLe, 3);
});
test('budgets : seuils 80 % et 100 %', () => {
  assert.equal(c.calculerEtatBudget(18000, 25000).niveau, 'ok'); // 72 %
  assert.equal(c.calculerEtatBudget(18000, 25000).pourcentage, 72);
  assert.equal(c.calculerEtatBudget(19999, 25000).niveau, 'ok');
  assert.equal(c.calculerEtatBudget(20000, 25000).niveau, 'alerte'); // pile 80 %
  assert.equal(c.calculerEtatBudget(25000, 25000).niveau, 'depasse');
  assert.equal(c.calculerEtatBudget(27000, 25000).reste, -2000);
});
test('récurrences', () => {
  const modeles = [{ id: 'loyer', type: 'depense', montant: 45000, categorieId: 'logement', jour: 31, note: 'Loyer', dernierMois: '2026-07' }];
  const r = c.genererOccurrences(modeles, '2026-10-05');
  assert.deepEqual(r.nouvelles.map((t) => t.date), ['2026-08-31', '2026-09-30']); // octobre 31 pas encore arrivé
  assert.deepEqual(r.derniersMois, { loyer: '2026-09' });
  modeles[0].dernierMois = '2026-09';
  assert.equal(c.genererOccurrences(modeles, '2026-10-05').nouvelles.length, 0);
  assert.equal(c.genererOccurrences(modeles, '2026-10-31').nouvelles.length, 1);
});
test('couleur automatique', () => {
  const cats = [{ type: 'depense', couleur: 1 }, { type: 'depense', couleur: 2 }, { type: 'revenu', couleur: 3 }];
  assert.equal(c.choisirCouleur(cats, 'depense'), 3);
});

const io = await import(R + 'io.js');
const donneesIO = {
  categories: [
    { id: 'courses', nom: 'Courses', emoji: '🛒', type: 'depense', couleur: 2 },
    { id: 'job', nom: 'Job', emoji: '💼', type: 'revenu', couleur: 1 },
  ],
  transactions: [
    { id: 'b', type: 'depense', montant: 1890, categorieId: 'courses', date: '2026-10-05', note: 'Lidl; "promo"', recurrenteId: null, creeLe: 2 },
    { id: 'a', type: 'revenu', montant: 80000, categorieId: 'job', date: '2026-10-01', note: '=SOMME(A1)', recurrenteId: 'r1', creeLe: 1 },
  ],
  recurrentes: [{ id: 'r1', type: 'revenu', montant: 80000, categorieId: 'job', jour: 1, note: '', dernierMois: '2026-10' }],
  budgets: { courses: 25000 },
  budgetGlobal: null,
  objectifs: {},
  soldesInitiaux: {},
  debutsMois: { '2026-11': '2026-10-28' },
  pea: null,
};
test('export CSV', () => {
  const lignes = io.genererCSV(donneesIO).split('\r\n');
  assert.equal(lignes[0], '﻿Date;Mois;Type;Catégorie;Sous-catégorie;Montant (€);Dont frais (€);Note;Mensuelle;Payé avec');
  assert.equal(lignes[1], "2026-10-01;2026-10;Revenu;Job;;800,00;;'=SOMME(A1);oui;"); // formule neutralisée
  assert.equal(lignes[2], '2026-10-05;2026-10;Dépense;Courses;;-18,90;;"Lidl; ""promo""";non;'); // guillemets échappés
});
test('import : export JSON puis réimport identique', () => {
  const r = io.validerImport(JSON.parse(io.genererJSON(donneesIO)));
  assert.equal(r.ok, true);
  assert.deepEqual(r.donnees, donneesIO);
});
test('import : fichiers invalides refusés avec un message clair', () => {
  assert.equal(io.validerImport([]).ok, false);
  assert.equal(io.validerImport({ foo: 1 }).ok, false);
  const montantFlottant = structuredClone(donneesIO);
  montantFlottant.transactions[0].montant = 18.9;
  assert.match(io.validerImport(montantFlottant).erreur, /montant invalide/);
  const categorieInconnue = structuredClone(donneesIO);
  categorieInconnue.transactions[0].categorieId = 'xxx';
  assert.match(io.validerImport(categorieInconnue).erreur, /catégorie inconnue/);
  const mauvaiseDate = structuredClone(donneesIO);
  mauvaiseDate.transactions[0].date = '2026-02-30';
  assert.match(io.validerImport(mauvaiseDate).erreur, /date invalide/);
});

const mouvementsEpargne = [
  { id: 'r', type: 'revenu', montant: 100000, categorieId: 'job', date: '2026-10-01', creeLe: 1 },
  { id: 'd', type: 'depense', montant: 30000, categorieId: 'courses', date: '2026-10-02', creeLe: 2 },
  { id: 'v1', type: 'epargne', montant: 20000, categorieId: 'livret', date: '2026-09-15', creeLe: 3 },
  { id: 'v2', type: 'epargne', montant: 15000, categorieId: 'livret', date: '2026-10-03', creeLe: 4 },
  { id: 'v3', type: 'epargne', montant: 5000, categorieId: 'voyage', date: '2026-10-04', creeLe: 5 },
  { id: 'x1', type: 'retrait', montant: 4000, categorieId: 'livret', date: '2026-10-10', creeLe: 6 },
];
test('épargne : le solde du mois déduit l’épargne nette', () => {
  const oct = c.transactionsDuMois(mouvementsEpargne, '2026-10');
  // épargne nette = 150 + 50 − 40 = 160 € ; solde = 1000 − 300 − 160 = 540 €
  assert.deepEqual(c.calculerTotaux(oct), { revenus: 100000, depenses: 30000, epargne: 16000, frais: 0, solde: 54000 });
});
test('épargne : solde de chaque compte, à une date et en excluant une transaction', () => {
  const soldes = c.calculerSoldesEpargne(mouvementsEpargne);
  assert.equal(soldes.get('livret'), 20000 + 15000 - 4000);
  assert.equal(soldes.get('voyage'), 5000);
  assert.equal(c.calculerSoldesEpargne(mouvementsEpargne, { dateLimite: '2026-09-30' }).get('livret'), 20000);
  assert.equal(c.calculerSoldesEpargne(mouvementsEpargne, { idExclu: 'x1' }).get('livret'), 35000);
  assert.equal(c.typeDeCategorie('retrait'), 'epargne');
  assert.equal(m.formaterMontantSigne(4000, 'retrait').replace(/\s/g, ' '), '+40,00 €');
  assert.equal(m.formaterMontantSigne(4000, 'epargne').replace(/\s/g, ' '), '−40,00 €');
});
const donneesEpargne = {
  ...structuredClone(donneesIO),
  categories: [...donneesIO.categories, { id: 'livret', nom: 'Livret A', emoji: '🏦', type: 'epargne', couleur: 1 }],
  transactions: [
    { id: 'v', type: 'epargne', montant: 5000, categorieId: 'livret', date: '2026-10-06', note: '', recurrenteId: null, creeLe: 3 },
    { id: 'x', type: 'retrait', montant: 1000, categorieId: 'livret', date: '2026-10-07', note: '', recurrenteId: null, creeLe: 4 },
  ],
  objectifs: { livret: 100000 },
  soldesInitiaux: { livret: 120000 },
};
test('épargne : CSV et aller-retour JSON', () => {
  const lignes = io.genererCSV(donneesEpargne).split('\r\n');
  assert.equal(lignes[1], '2026-10-06;2026-10;Épargne (versement);Livret A;;-50,00;;;non;');
  assert.equal(lignes[2], '2026-10-07;2026-10;Épargne (retrait);Livret A;;10,00;;;non;');
  const r = io.validerImport(JSON.parse(io.genererJSON(donneesEpargne)));
  assert.equal(r.ok, true);
  assert.deepEqual(r.donnees, donneesEpargne);
});
test('import : une transaction doit viser une catégorie du bon type', () => {
  const incoherent = structuredClone(donneesEpargne);
  incoherent.transactions[0].categorieId = 'courses'; // versement d'épargne dans « Courses »
  assert.match(io.validerImport(incoherent).erreur, /catégorie d'un autre type/);
  const ancien = structuredClone(donneesIO); // fichier d'avant l'épargne : accepté
  delete ancien.objectifs;
  assert.equal(io.validerImport(ancien).ok, true);
});

test('épargne : le solde de départ compte dans le compte, mais pas dans le budget du mois', () => {
  const soldesInitiaux = { livret: 120000, voyage: 0 };
  const soldes = c.calculerSoldesEpargne(mouvementsEpargne, { soldesInitiaux });
  assert.equal(soldes.get('livret'), 120000 + 20000 + 15000 - 4000);
  // Un compte avec seulement un solde de départ (aucun mouvement) apparaît quand même
  assert.equal(c.calculerSoldesEpargne([], { soldesInitiaux }).get('livret'), 120000);
  // Le solde du mois ne change pas : le solde de départ n'est pas une transaction
  assert.equal(c.calculerTotaux(c.transactionsDuMois(mouvementsEpargne, '2026-10')).solde, 54000);
});

const p = await import(R + 'periodes.js');
const debuts = { '2026-10': '2026-09-28', '2026-11': '2026-10-29' };
test('périodes : mois budgétaire d’une date', () => {
  assert.equal(p.moisBudgetaire('2026-09-27', debuts), '2026-09'); // veille de la paye
  assert.equal(p.moisBudgetaire('2026-09-28', debuts), '2026-10'); // jour de la paye d'octobre
  assert.equal(p.moisBudgetaire('2026-10-28', debuts), '2026-10');
  assert.equal(p.moisBudgetaire('2026-10-29', debuts), '2026-11');
  assert.equal(p.moisBudgetaire('2026-12-05', debuts), '2026-12'); // décembre sans début indiqué : le 1er
  assert.equal(p.moisBudgetaire('2026-11-30', debuts), '2026-11');
  // Passage d'année
  assert.equal(p.moisBudgetaire('2026-12-28', { '2027-01': '2026-12-27' }), '2027-01');
  assert.equal(p.moisBudgetaire('2027-01-02', { '2027-01': '2027-01-03' }), '2026-12');
  // Sans débuts indiqués : mois calendaires classiques
  assert.equal(p.moisBudgetaire('2026-10-31'), '2026-10');
});
test('périodes : début, fin et bornes', () => {
  assert.equal(p.debutPeriode('2026-10', debuts), '2026-09-28');
  assert.equal(p.finPeriode('2026-10', debuts), '2026-10-28');
  assert.equal(p.finPeriode('2026-09', debuts), '2026-09-27');
  assert.equal(p.finPeriode('2026-11', debuts), '2026-11-30');
  assert.deepEqual(p.bornesDebut('2027-01'), { min: '2026-12-15', max: '2027-01-14' });
  assert.equal(p.moisCommencantLe('2026-10-28'), '2026-11');
  assert.equal(p.moisCommencantLe('2026-11-03'), '2026-11');
  assert.equal(p.moisCommencantLe('2026-12-15'), '2027-01');
  assert.equal(p.estPeriodeDecalee('2026-12', debuts), false);
  assert.equal(p.estPeriodeDecalee('2026-09', debuts), true); // sa fin est avancée au 27
});
test('périodes : totaux et solde cumulé suivent les débuts de mois', () => {
  const tx = [
    { type: 'revenu', montant: 150000, categorieId: 'job', date: '2026-09-28', creeLe: 1 },
    { type: 'depense', montant: 2000, categorieId: 'courses', date: '2026-09-30', creeLe: 2 },
    { type: 'depense', montant: 5000, categorieId: 'courses', date: '2026-10-15', creeLe: 3 },
  ];
  assert.equal(c.transactionsDuMois(tx, '2026-09', debuts).length, 0);
  assert.equal(c.calculerTotaux(c.transactionsDuMois(tx, '2026-10', debuts)).solde, 150000 - 7000);
  assert.equal(c.calculerSoldeCumule(tx, '2026-09', debuts), 0);
  // Sans débuts : la paye du 28/09 compte en septembre
  assert.equal(c.calculerTotaux(c.transactionsDuMois(tx, '2026-09')).solde, 148000);
  assert.equal(d.decalerJour('2027-03-01', -1), '2027-02-28');
  assert.equal(d.dateCourte('2026-09-28'), '28 sept.');
});

test('import : débuts de mois incohérents ignorés', () => {
  const fichier = structuredClone(donneesIO);
  fichier.debutsMois = { '2026-11': '2026-10-28', '2026-12': '2026-10-02', '2027-01': 'pas une date' };
  assert.deepEqual(io.validerImport(fichier).donnees.debutsMois, { '2026-11': '2026-10-28' });
});

const pea = await import(R + 'pea.js');
const configPea = {
  compteId: 'pea',
  dateOuverture: '2024-03-12',
  releves: [{ date: '2026-09-30', valeur: 324000 }, { date: '2026-08-31', valeur: 290000 }],
};
const mouvementsPea = [
  { type: 'epargne', montant: 100000, categorieId: 'pea', date: '2026-08-05' },
  { type: 'epargne', montant: 20000, categorieId: 'pea', date: '2026-09-05' },
  { type: 'epargne', montant: 20000, categorieId: 'pea', date: '2026-10-05' }, // après le dernier relevé
  { type: 'retrait', montant: 5000, categorieId: 'pea', date: '2026-10-08' },
  { type: 'epargne', montant: 9999, categorieId: 'livret', date: '2026-10-05' }, // autre compte : ignoré
];
test('PEA : investi, valeur estimée et plus-value', () => {
  // Investi = 1 800 € de départ + 1 000 + 200 + 200 − 50 = 3 150 €
  assert.equal(pea.calculerInvesti(mouvementsPea, 'pea', 180000), 315000);
  assert.equal(pea.calculerInvesti(mouvementsPea, 'pea', 180000, '2026-09-30'), 300000);
  // Valeur = relevé du 30/09 (3 240 €) + 200 − 50 versés depuis = 3 390 €
  assert.equal(pea.calculerValeurEstimee(configPea, mouvementsPea), 339000);
  // Au 15/09 : relevé du 31/08 (2 900 €) + versement du 05/09 (200 €)
  assert.equal(pea.calculerValeurEstimee(configPea, mouvementsPea, '2026-09-15'), 310000);
  assert.equal(pea.calculerValeurEstimee({ ...configPea, releves: [] }, mouvementsPea), null);
  assert.deepEqual(pea.calculerPlusValue(339000, 315000), { montant: 24000, pourMille: 76 }); // +7,6 %
  assert.deepEqual(pea.calculerPlusValue(280000, 300000), { montant: -20000, pourMille: -67 });
  assert.equal(pea.calculerPlusValue(1000, 0).pourMille, null);
  const resume = pea.resumerPea(configPea, mouvementsPea, 180000);
  assert.equal(resume.releve.date, '2026-09-30');
  assert.equal(resume.plusValue.montant, 24000);
});
test('PEA : série du graphique, rappel et avantage fiscal', () => {
  assert.deepEqual(pea.serieEvolution(configPea, mouvementsPea, 180000), [
    { date: '2026-08-31', valeur: 290000, investi: 280000 },
    { date: '2026-09-30', valeur: 324000, investi: 300000 },
  ]);
  assert.equal(pea.rappelNecessaire(configPea.releves, '2026-10-20'), false);
  assert.equal(pea.rappelNecessaire(configPea.releves, '2026-11-01'), true);
  assert.equal(pea.rappelNecessaire([], '2026-10-01'), true);
  assert.deepEqual(pea.avantageFiscal('2024-03-12', '2026-10-12'), { acquis: false, moisRestants: 29, dateAcquisition: '2029-03-12' });
  assert.equal(pea.avantageFiscal('2021-03-12', '2026-03-11').acquis, false);
  assert.equal(pea.avantageFiscal('2021-03-12', '2026-03-12').acquis, true);
  assert.equal(d.ecartJours('2026-09-30', '2026-11-01'), 32);
});

test('import : suivi PEA validé', () => {
  const fichier = structuredClone(donneesEpargne);
  fichier.pea = { compteId: 'livret', dateOuverture: '2024-03-12', releves: [{ date: '2026-09-30', valeur: 324000 }, { date: 'faux', valeur: 1 }, { date: '2026-08-31', valeur: 12.5 }] };
  assert.deepEqual(io.validerImport(fichier).donnees.pea, { compteId: 'livret', dateOuverture: '2024-03-12', tauxFrais: 100, releves: [{ date: '2026-09-30', valeur: 324000 }] });
  fichier.pea.compteId = 'courses'; // pas un compte d'épargne
  assert.equal(io.validerImport(fichier).donnees.pea, null);
});

test('PEA : frais de versement (1 %)', () => {
  assert.equal(pea.calculerFrais(10000, 100), 100); // 100 € → 1 €
  assert.equal(pea.calculerFrais(12345, 100), 123); // 123,45 € → 1,2345 € → 1,23 €
  assert.equal(pea.calculerFrais(12350, 100), 124); // 1,235 € → arrondi à 1,24 €
  assert.equal(pea.calculerFrais(10000, 50), 50); // 0,5 %
  const config = { compteId: 'pea', tauxFrais: 100, releves: [] };
  assert.equal(pea.fraisDuVersement({ type: 'epargne', categorieId: 'pea', montant: 10000 }, config), 100);
  assert.equal(pea.fraisDuVersement({ type: 'retrait', categorieId: 'pea', montant: 10000 }, config), 0); // pas sur un retrait
  assert.equal(pea.fraisDuVersement({ type: 'epargne', categorieId: 'livret', montant: 10000 }, config), 0); // autre compte
  assert.equal(pea.fraisDuVersement({ type: 'epargne', categorieId: 'pea', montant: 10000 }, { compteId: 'pea', releves: [] }), 100); // taux par défaut
  // 100 € versés + 1 € de frais : le PEA reçoit 100 €, le budget perd 101 €
  const tx = [
    { type: 'revenu', montant: 50000, categorieId: 'job', date: '2026-10-01' },
    { type: 'epargne', montant: 10000, frais: 100, categorieId: 'pea', date: '2026-10-02' },
  ];
  assert.deepEqual(c.calculerTotaux(tx), { revenus: 50000, depenses: 0, epargne: 10000, frais: 100, solde: 39900 });
  assert.equal(c.montantDebite(tx[1]), 10100);
  assert.equal(pea.calculerInvesti(tx, 'pea'), 10000);
  assert.equal(pea.totalFrais(tx, 'pea'), 100);
  // Les occurrences mensuelles reprennent les frais du modèle
  const r = c.genererOccurrences([{ id: 'm', type: 'epargne', montant: 10000, frais: 100, categorieId: 'pea', jour: 5, note: '', dernierMois: '2026-09' }], '2026-10-06');
  assert.equal(r.nouvelles[0].frais, 100);
});

test('CSV et import : frais de versement', () => {
  const fichier = structuredClone(donneesEpargne);
  fichier.transactions[0].frais = 50; // versement de 50 € + 0,50 € de frais
  assert.equal(io.genererCSV(fichier).split('\r\n')[1], '2026-10-06;2026-10;Épargne (versement);Livret A;;-50,50;0,50;;non;');
  assert.equal(io.validerImport(fichier).donnees.transactions[0].frais, 50);
  fichier.transactions[0].frais = -3; // invalide : ignoré
  assert.equal('frais' in io.validerImport(fichier).donnees.transactions[0], false);
});

const store = await import(R + 'store.js');
test('migration : un seul compte « Épargne » (+ PEA), sans perdre d’argent', () => {
  const anciennes = {
    version: 2,
    categories: [
      { id: 'courses', nom: 'Courses', emoji: '🛒', type: 'depense', couleur: 2 },
      { id: 'job', nom: 'Job', emoji: '💼', type: 'revenu', couleur: 1 },
      { id: 'livret-a', nom: 'Livret A', emoji: '🏦', type: 'epargne', couleur: 1 },
      { id: 'projets', nom: 'Projets', emoji: '✈️', type: 'epargne', couleur: 2 },
      { id: 'x-pea', nom: 'PEA', emoji: '📈', type: 'epargne', couleur: 3 },
    ],
    transactions: [
      { id: 'a', type: 'epargne', montant: 10000, categorieId: 'livret-a', date: '2026-10-01', creeLe: 1 },
      { id: 'b', type: 'retrait', montant: 2000, categorieId: 'projets', date: '2026-10-02', creeLe: 2 },
      { id: 'c', type: 'epargne', montant: 5000, categorieId: 'x-pea', date: '2026-10-03', creeLe: 3 },
    ],
    recurrentes: [{ id: 'r', type: 'epargne', montant: 3000, categorieId: 'projets', jour: 5, note: '', dernierMois: '2026-10' }],
    budgets: {},
    budgetGlobal: null,
    objectifs: { 'livret-a': 100000, projets: 50000 },
    soldesInitiaux: { 'livret-a': 120000, projets: 30000 },
  };
  const avant = c.calculerSoldesEpargne(anciennes.transactions, { soldesInitiaux: anciennes.soldesInitiaux });
  const totalAvant = (avant.get('livret-a') ?? 0) + (avant.get('projets') ?? 0);
  const d = store.migrer(structuredClone(anciennes));
  assert.deepEqual(d.categories.filter((x) => x.type === 'epargne').map((x) => x.nom).sort(), ['PEA', 'Épargne']);
  assert.equal(d.pea.compteId, 'x-pea'); // le compte « PEA » existant devient le PEA suivi
  assert.deepEqual(d.transactions.map((t) => t.categorieId), ['epargne', 'epargne', 'x-pea']);
  assert.equal(d.recurrentes[0].categorieId, 'epargne');
  assert.deepEqual(d.soldesInitiaux, { epargne: 150000 });
  assert.deepEqual(d.objectifs, {});
  const apres = c.calculerSoldesEpargne(d.transactions, { soldesInitiaux: d.soldesInitiaux });
  assert.equal(apres.get('epargne'), totalAvant); // aucun euro perdu
  // Idempotent : migrer à nouveau ne change rien
  assert.deepEqual(store.migrer(structuredClone(d)), d);
  // Données neuves : Épargne seul, pas de PEA
  const neuves = store.migrer({});
  assert.deepEqual(neuves.categories.filter((x) => x.type === 'epargne').map((x) => x.id), ['epargne']);
  assert.equal(neuves.pea, null);
});

test('formaterMontant : espace insécable classique (DM Sans n’a pas l’espace fine)', () => {
  assert.ok(!m.formaterMontant(123456).includes(' '));
  assert.ok(!m.formaterMontantCourt(150000).includes(' '));
});

test('mode discret : tous les montants sont masqués, sauf dans les formulaires', () => {
  m.definirMasquage(true);
  try {
    assert.equal(m.formaterMontant(123456), '••• €');
    assert.equal(m.formaterMontantCourt(25000), '••• €');
    assert.equal(m.formaterMontantSigne(4000, 'revenu'), '+••• €');
    assert.equal(m.formaterMontantVisible(1250).replace(/\s/g, ' '), '12,50 €');
  } finally {
    m.definirMasquage(false);
  }
  assert.equal(m.formaterMontant(1250).replace(/\s/g, ' '), '12,50 €');
});

/* ----- Dépense payée avec l'épargne (ex. le casque de la moto) ----- */
const casque = { id: 'k', type: 'depense', montant: 30000, categorieId: 'autre', date: '2026-11-20', note: 'Casque', payeAvec: 'epargne' };
const mouvementsMoto = [
  { id: 'v', type: 'epargne', montant: 15000, categorieId: 'epargne', date: '2026-11-03' },
  { id: 'l', type: 'depense', montant: 4500, categorieId: 'logement', date: '2026-11-05' },
  { id: 's', type: 'revenu', montant: 100000, categorieId: 'job', date: '2026-11-01' },
  casque,
];

test('payé avec l’épargne : hors budget du mois, mais bien retiré du compte', () => {
  const totaux = c.calculerTotaux(mouvementsMoto);
  assert.equal(totaux.depenses, 4500); // le casque n'est pas une dépense du mois
  assert.equal(totaux.solde, 100000 - 4500 - 15000);
  assert.equal(c.calculerSoldeCumule(mouvementsMoto, '2026-11'), totaux.solde);
  assert.deepEqual(c.calculerTotalParCategorie(mouvementsMoto).map((t) => t.categorieId), ['logement']);
  const soldes = c.calculerSoldesEpargne(mouvementsMoto, { soldesInitiaux: { epargne: 125000 } });
  assert.equal(soldes.get('epargne'), 125000 + 15000 - 30000);
  // idExclu : en modifiant le casque, on ne le compte pas deux fois
  assert.equal(c.calculerSoldesEpargne(mouvementsMoto, { soldesInitiaux: { epargne: 125000 }, idExclu: 'k' }).get('epargne'), 140000);
});

test('payé avec l’épargne : compté comme « déjà utilisé » pour l’objectif', () => {
  assert.equal(c.calculerUtilise(mouvementsMoto, 'epargne'), 30000);
  assert.equal(c.calculerUtilise(mouvementsMoto, 'epargne', '2026-11-19'), 0); // pas encore acheté à cette date
  assert.equal(c.calculerUtilise(mouvementsMoto, 'pea'), 0);
});

test('payé avec l’épargne : recopié par les transactions mensuelles', () => {
  const modele = { id: 'm', type: 'depense', montant: 2000, categorieId: 'autre', jour: 5, note: '', dernierMois: '2026-10', payeAvec: 'epargne' };
  const { nouvelles } = c.genererOccurrences([modele], '2026-11-10');
  assert.equal(nouvelles.length, 1);
  assert.equal(nouvelles[0].payeAvec, 'epargne');
});

test('payé avec l’épargne : export CSV et import', () => {
  const donnees = structuredClone(donneesIO);
  donnees.categories.push({ id: 'epargne', nom: 'Épargne', emoji: '🏦', type: 'epargne', couleur: 1 });
  donnees.transactions.push({ id: 'k', type: 'depense', montant: 30000, categorieId: 'courses', date: '2026-10-20', note: '', recurrenteId: null, creeLe: 3, payeAvec: 'epargne' });
  const derniere = io.genererCSV(donnees).split('\r\n')[3];
  assert.equal(derniere, '2026-10-20;2026-10;Dépense;Courses;;-300,00;;;non;Épargne');
  const r = io.validerImport(JSON.parse(io.genererJSON(donnees)));
  assert.equal(r.ok, true);
  assert.equal(r.donnees.transactions.find((t) => t.id === 'k').payeAvec, 'epargne');
  // Refusé : un revenu « payé avec l'épargne », ou un compte qui n'existe pas
  const revenu = structuredClone(donnees);
  revenu.transactions.find((t) => t.id === 'a').payeAvec = 'epargne';
  assert.equal(io.validerImport(revenu).ok, false);
  const inconnu = structuredClone(donnees);
  inconnu.transactions.find((t) => t.id === 'k').payeAvec = 'livret-z';
  assert.equal(io.validerImport(inconnu).ok, false);
});

/* ----- Emoji tapé au clavier (catégories) ----- */
const em = await import(R + 'emoji.js');
test('emoji : reconnaît un emoji, même composé', () => {
  assert.equal(em.extraireEmoji('🏍️'), '🏍️'); // moto + sélecteur de variante
  assert.equal(em.extraireEmoji('👨‍👩‍👧'), '👨‍👩‍👧'); // famille (plusieurs emojis reliés)
  assert.equal(em.extraireEmoji('🇫🇷'), '🇫🇷'); // drapeau
  assert.equal(em.extraireEmoji('👍🏽'), '👍🏽'); // avec couleur de peau
  assert.equal(em.extraireEmoji('🛒🏍️'), '🏍️'); // on garde le dernier tapé
});
test('emoji : refuse le texte', () => {
  for (const texte of ['', '   ', 'a', 'Moto', '12', '<b>', null, undefined]) assert.equal(em.extraireEmoji(texte), null);
});
test('import : un « emoji » de catégorie qui n’en est pas un est remplacé', () => {
  const d = structuredClone(donneesIO);
  d.categories[0].emoji = '<img src=x>';
  assert.equal(io.validerImport(d).donnees.categories[0].emoji, '📦');
});

test('rechercherDansNotes', () => {
  const t = (id, note) => ({ id, note });
  const liste = [t(1, 'Café Crème'), t(2, 'Resto avec Paul'), t(3, ''), t(4, undefined), t(5, 'CAFETERIA')];
  const ids = (texte) => c.rechercherDansNotes(liste, texte).map((x) => x.id);
  assert.deepEqual(ids('cafe'), [1, 5]);          // sans accents ni majuscules
  assert.deepEqual(ids('  CRÈME '), [1]);         // espaces autour ignorés
  assert.deepEqual(ids('paul'), [2]);
  assert.deepEqual(ids('zzz'), []);
  assert.deepEqual(ids(''), [1, 2, 3, 4, 5]);     // recherche vide : tout
  assert.equal(c.normaliserTexte('Éléphant Ça'), 'elephant ca');
});

const sc = await import(R + 'souscategories.js');
test('sous-catégories : migration (v3 → v4) sans toucher aux transactions', () => {
  const anciennes = {
    version: 3,
    categories: [
      { id: 'sport', nom: 'Sport', emoji: '⚽', type: 'depense', couleur: 1 },
      { id: 'abos', nom: 'abonnement', emoji: '📱', type: 'depense', couleur: 2 }, // même nom, écrit autrement
      { id: 'perso', nom: 'Mes trucs', emoji: '🎨', type: 'depense', couleur: 3 },
      { id: 'job', nom: 'Job', emoji: '💼', type: 'revenu', couleur: 1 },
    ],
    transactions: [{ id: 'a', type: 'depense', montant: 800, categorieId: 'sport', date: '2026-12-01', creeLe: 1 }],
  };
  const dm = store.migrer(structuredClone(anciennes));
  const parId = new Map(dm.categories.map((x) => [x.id, x]));
  assert.deepEqual(parId.get('sport').sous.map((s) => s.nom), ['Foot', 'Salle', 'Équipement']);
  assert.deepEqual(parId.get('abos').sous.map((s) => s.nom), ['Téléphone', 'Internet', 'Streaming']);
  assert.deepEqual(parId.get('perso').sous, []); // catégorie personnelle : aucune sous-catégorie imposée
  assert.equal(parId.get('job').sous, undefined); // pas de sous-catégories pour les revenus
  // Les catégories proposées manquantes sont ajoutées (Logement avec Loyer, Électricité, Eau, Charges)
  const logement = dm.categories.find((x) => x.nom === 'Logement');
  assert.deepEqual(logement.sous.map((s) => s.nom), ['Loyer', 'Électricité', 'Eau', 'Charges']);
  assert.equal(dm.categories.filter((x) => sc.nomSimplifie(x.nom) === 'abonnement').length, 1); // pas de doublon
  assert.deepEqual(dm.transactions, anciennes.transactions);
  // Idempotent, et toutes les sous-catégories ont un id unique
  assert.deepEqual(store.migrer(structuredClone(dm)), dm);
  const ids = dm.categories.flatMap((x) => (x.sous ?? []).map((s) => s.id));
  assert.equal(new Set(ids).size, ids.length);
});
test('sous-catégories : totaux, recherche, CSV et import', () => {
  const categories = [
    { id: 'sport', nom: 'Sport', emoji: '⚽', type: 'depense', couleur: 1, sous: [{ id: 'foot', nom: 'Foot', emoji: '⚽' }, { id: 'salle', nom: 'Salle', emoji: '🏋️' }] },
    { id: 'job', nom: 'Job', emoji: '💼', type: 'revenu', couleur: 1 },
  ];
  const transactions = [
    { id: 'a', type: 'depense', montant: 800, categorieId: 'sport', sousCategorieId: 'foot', date: '2026-12-01', note: 'Five', recurrenteId: null, creeLe: 1 },
    { id: 'b', type: 'depense', montant: 3000, categorieId: 'sport', sousCategorieId: 'salle', date: '2026-12-02', note: '', recurrenteId: null, creeLe: 2 },
    { id: 'c', type: 'depense', montant: 700, categorieId: 'sport', sousCategorieId: 'foot', date: '2026-12-03', note: '', recurrenteId: null, creeLe: 3 },
    { id: 'd', type: 'depense', montant: 500, categorieId: 'sport', date: '2026-12-04', note: '', recurrenteId: null, creeLe: 4 },
  ];
  assert.deepEqual(sc.totauxParSousCategorie(transactions, 'sport'), [
    { sousCategorieId: 'salle', total: 3000 },
    { sousCategorieId: 'foot', total: 1500 },
    { sousCategorieId: null, total: 500 }, // sans sous-catégorie
  ]);
  const noms = new Map([['foot', 'Foot'], ['salle', 'Salle']]);
  assert.deepEqual(c.rechercherDansNotes(transactions, 'foot', noms).map((t) => t.id), ['a', 'c']);
  assert.deepEqual(c.rechercherDansNotes(transactions, 'five', noms).map((t) => t.id), ['a']);
  const donnees = { ...donneesIO, categories, transactions, recurrentes: [] };
  assert.equal(io.genererCSV(donnees).split('\r\n')[1], '2026-12-01;2026-12;Dépense;Sport;Foot;-8,00;;Five;non;');
  // Aller-retour JSON : la sous-catégorie est conservée ; une sous-catégorie inconnue est retirée
  const fichier = JSON.parse(io.genererJSON(donnees));
  fichier.transactions[3].sousCategorieId = 'inconnue';
  const r = io.validerImport(fichier);
  assert.equal(r.ok, true);
  assert.deepEqual(r.donnees.transactions.map((t) => t.sousCategorieId), ['foot', 'salle', 'foot', undefined]);
  assert.deepEqual(r.donnees.categories[0].sous.map((s) => s.id), ['foot', 'salle']);
});
test('sous-catégories : recopiées par les transactions mensuelles', () => {
  const modele = { id: 'r', type: 'depense', montant: 50000, categorieId: 'logement', sousCategorieId: 'logement:loyer', jour: 5, note: '', dernierMois: '2026-10' };
  const { nouvelles } = c.genererOccurrences([modele], '2026-11-10');
  assert.equal(nouvelles[0].sousCategorieId, 'logement:loyer');
});
