// Feuilles de saisie (transaction, plafond, objectif, catégorie, PEA…).
// Transaction : une saisie en 3 gestes → « + », taper le montant au pavé, toucher une catégorie, valider.

import { creer, ouvrirFeuille, fermerFeuille, iconeCategorie, couleurCategorie } from './ui.js';
import { parserMontant, centimesVersSaisie, formaterMontantVisible as formaterMontant } from './money.js';
import { aujourdhui, estDateValide, nomDuMois, dateLongue, libelleJour } from './dates.js';
import { moisCommencantLe, bornesDebut } from './periodes.js';
import { fraisDuVersement, TAUX_FRAIS_DEFAUT } from './pea.js';
import { typeDeCategorie, ID_COMPTE_EPARGNE } from './calculs.js';
import { extraireEmoji } from './emoji.js';

// Les trois grandes familles (aussi utilisées pour les catégories)
const FAMILLES = [['depense', 'Dépense'], ['revenu', 'Revenu'], ['epargne', 'Épargne']];
// Pour l'épargne : mettre de côté (versement) ou reprendre de l'argent (retrait)
const SENS_EPARGNE = [['epargne', 'Mettre de côté'], ['retrait', 'Retirer']];

// Texte du bouton principal selon le mode et le type
const LIBELLES_AJOUT = {
  depense: 'Ajouter la dépense',
  revenu: 'Ajouter le revenu',
  epargne: 'Mettre de côté',
  retrait: 'Retirer de l’épargne',
};

// Renvoie le texte du bouton principal
function libelleBouton(modification, type) {
  return modification ? 'Enregistrer' : LIBELLES_AJOUT[type];
}

// Crée un sélecteur en segment (boutons radio stylés) ; options = [[valeur, libellé], ...]
function creerSelecteurType(valeurInitiale, { nom = 'type', options = FAMILLES, libelle = 'Type de transaction' } = {}) {
  const option = ([valeur, texte]) => [
    creer('input', { type: 'radio', name: nom, id: `${nom}-${valeur}`, value: valeur, checked: valeur === valeurInitiale }),
    creer('label', { for: `${nom}-${valeur}` }, texte),
  ];
  return creer('div', { class: 'segment', role: 'radiogroup', 'aria-label': libelle }, options.map(option));
}

// Type réel saisi : « depense », « revenu », ou pour l'épargne « epargne » / « retrait »
function typeSaisi(formulaire) {
  const famille = formulaire.querySelector('input[name="type"]:checked').value;
  return famille === 'epargne' ? formulaire.querySelector('input[name="sens"]:checked').value : famille;
}

// Crée le champ de montant : un grand nombre centré, sans cadre, suivi de « € ».
// Le champ s'élargit au fil de la saisie pour que « € » reste collé au nombre.
// etiquetteVisible : false quand le contexte suffit (fenêtre de transaction), le libellé reste lu par les lecteurs d'écran
function creerChampMontant(valeurInitiale, autofocus, { id = 'champ-montant', libelle = 'Montant', etiquetteVisible = true } = {}) {
  const champ = creer('input', {
    class: 'montant-saisie__input',
    id,
    name: id,
    // inputmode="decimal" : clavier numérique AVEC virgule (type="number" gère mal la virgule française)
    inputmode: 'decimal',
    autocomplete: 'off',
    enterkeyhint: 'done',
    placeholder: '0,00',
    value: valeurInitiale,
    autofocus,
  });
  // Largeur ≈ nombre de caractères × largeur d'un chiffre (chiffres à chasse fixe, voir le CSS)
  const ajuster = () => { champ.style.width = `${Math.max(champ.value.length, 4) * 0.62 + 0.2}em`; };
  champ.addEventListener('input', ajuster);
  ajuster();
  return creer('div', { class: 'champ-montant' },
    creer('label', { class: etiquetteVisible ? 'champ__label champ-montant__label' : 'visuellement-cache', for: id }, libelle),
    creer('div', { class: 'montant-saisie' },
      champ,
      creer('span', { class: 'montant-saisie__devise', 'aria-hidden': 'true' }, '€')),
  );
}

// Catégorie présélectionnée : pour l'épargne, le compte « Épargne » (le PEA reste à un geste)
function categorieParDefaut(famille) {
  return famille === 'epargne' ? ID_COMPTE_EPARGNE : null;
}

// Crée la rangée de pastilles de catégories pour une famille (« depense », « revenu », « epargne ») :
// emoji + nom, sur une ligne qui défile sur le côté
function creerPastilles(categories, famille, categorieChoisie) {
  const pastilles = categories
    .filter((c) => c.type === famille)
    .map((c) => creer('div', { class: 'pastille', style: `--couleur: ${couleurCategorie(c)}` },
      creer('input', { type: 'radio', name: 'categorie', id: `cat-${c.id}`, value: c.id, checked: c.id === categorieChoisie }),
      creer('label', { for: `cat-${c.id}` },
        creer('span', { class: 'pastille__emoji', 'aria-hidden': 'true' }, iconeCategorie(c, 24)),
        c.nom),
    ));
  return creer('fieldset', { class: 'pastilles', id: 'pastilles' },
    creer('legend', { class: 'visuellement-cache' }, famille === 'epargne' ? 'Compte d’épargne' : 'Catégorie'),
    pastilles);
}

// Rangée des sous-catégories de la catégorie choisie (Foot, Salle…), sous les catégories.
// Facultative : « Aucune » (cochée par défaut) garde la dépense dans la catégorie seule.
// Vide (et cachée) si la catégorie n'a pas de sous-catégorie.
function creerSousPastilles(categories, categorieId, sousChoisie) {
  const categorie = categories.find((c) => c.id === categorieId);
  const sous = categorie?.type === 'depense' ? categorie.sous ?? [] : [];
  const choisie = sous.some((s) => s.id === sousChoisie) ? sousChoisie : '';
  const option = (id, nom, icone) => creer('div', { class: 'pastille pastille--sous', style: `--couleur: ${couleurCategorie(categorie)}` },
    creer('input', { type: 'radio', name: 'sousCategorie', id: `sous-${id || 'aucune'}`, value: id, checked: id === choisie }),
    creer('label', { for: `sous-${id || 'aucune'}` },
      icone && creer('span', { class: 'pastille__emoji', 'aria-hidden': 'true' }, icone),
      nom));
  return creer('fieldset', { class: 'pastilles pastilles--sous', id: 'sous-pastilles', hidden: sous.length === 0 },
    creer('legend', { class: 'visuellement-cache' }, 'Sous-catégorie (facultatif)'),
    sous.length > 0 && option('', 'Aucune', null),
    sous.map((s) => option(s.id, s.nom, iconeCategorie(s, 20))));
}

// Date, note et « Chaque mois » : trois petites pastilles sur une ligne
function creerOptions(date, note, cochee, payeEpargne, estDepense) {
  // Date : le vrai champ date est invisible, posé sur la pastille ; le toucher ouvre le calendrier du téléphone
  const texteDate = creer('span', {}, libelleJour(date));
  const champDate = creer('input', { class: 'puce__date', type: 'date', id: 'champ-date', name: 'date', value: date, required: true, 'aria-label': 'Date' });
  champDate.addEventListener('change', () => {
    if (estDateValide(champDate.value)) texteDate.textContent = libelleJour(champDate.value);
  });
  champDate.addEventListener('click', () => champDate.showPicker?.()); // ordinateur : ouvre aussi le calendrier
  // Note : le champ n'apparaît que si on en a besoin (ou s'il y a déjà une note)
  const champNote = creer('input', {
    class: 'options__note', id: 'champ-note', name: 'note', value: note, maxlength: 80,
    autocomplete: 'off', placeholder: 'Ajouter une note…', 'aria-label': 'Note', hidden: !note,
  });
  const boutonNote = creer('button', {
    type: 'button',
    class: 'puce',
    hidden: Boolean(note),
    onclick: () => {
      boutonNote.hidden = true;
      champNote.hidden = false;
      champNote.focus();
    },
  }, 'Note');
  return creer('div', { class: 'options' },
    creer('div', { class: 'options__puces' },
      creer('label', { class: 'puce' }, texteDate, champDate),
      boutonNote,
      creer('label', { class: 'puce puce--case', title: 'Ajoutée automatiquement chaque mois, à la même date' },
        creer('input', { type: 'checkbox', name: 'chaqueMois', checked: cochee }),
        'Chaque mois'),
      // Dépense seulement : l'argent sort du compte Épargne au lieu du budget du mois
      creer('label', { class: 'puce puce--case options__epargne', hidden: !estDepense },
        creer('input', { type: 'checkbox', name: 'payeEpargne', checked: payeEpargne }),
        'Payé avec l’épargne')),
    champNote);
}

// Pavé numérique intégré : remplace le clavier du téléphone pour le montant, qui ne cache donc plus rien
function creerPave(champ) {
  const touches = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', '⌫'];
  const appuyer = (touche) => {
    let valeur = champ.value;
    if (touche === '⌫') valeur = valeur.slice(0, -1);
    else if (touche === ',') {
      if (!valeur.includes(',')) valeur = `${valeur || '0'},`;
    } else if (/,\d\d$/.test(valeur) || (!valeur.includes(',') && valeur.length >= 7)) {
      return; // 2 décimales et 7 chiffres avant la virgule au maximum
    } else {
      valeur = valeur === '0' ? touche : valeur + touche;
    }
    champ.value = valeur;
    // Les écouteurs « input » (largeur du champ, frais, message d'erreur) se déclenchent comme au clavier
    champ.dispatchEvent(new Event('input', { bubbles: true }));
  };
  return creer('div', { class: 'pave', role: 'group', 'aria-label': 'Pavé numérique' },
    touches.map((t) => creer('button', {
      type: 'button',
      class: 'pave__touche',
      'aria-label': t === '⌫' ? 'Effacer' : t,
      onclick: () => appuyer(t),
    }, t)));
}

// Lit et valide le formulaire ; renvoie { valeurs } ou { erreur, champ }
function lireFormulaire(formulaire) {
  const donnees = new FormData(formulaire);
  const type = typeSaisi(formulaire);
  const montant = parserMontant(donnees.get('champ-montant'));
  if (montant === null) return { erreur: 'Saisis un montant valide, par exemple 12,50.', champ: 'champ-montant' };
  const categorieId = donnees.get('categorie');
  if (!categorieId) {
    return { erreur: typeDeCategorie(type) === 'epargne' ? 'Choisis un compte d’épargne.' : 'Choisis une catégorie.', champ: 'pastilles' };
  }
  const date = donnees.get('date');
  if (!estDateValide(date)) return { erreur: 'Choisis une date valide.', champ: 'champ-date' };
  return {
    valeurs: {
      type,
      montant,
      categorieId,
      // Sous-catégorie : undefined si « Aucune » ou absente (le champ disparaît alors à l'enregistrement en JSON)
      sousCategorieId: (type === 'depense' && donnees.get('sousCategorie')) || undefined,
      date,
      note: donnees.get('note').trim(),
      chaqueMois: donnees.get('chaqueMois') === 'on',
      // Dépense payée avec l'épargne : id du compte ; sinon undefined (le champ disparaît à l'enregistrement en JSON)
      payeAvec: type === 'depense' && donnees.get('payeEpargne') === 'on' ? ID_COMPTE_EPARGNE : undefined,
    },
  };
}

// Affiche une erreur dans le formulaire et place le focus sur le champ concerné
function afficherErreur(formulaire, { erreur, champ }) {
  const zone = formulaire.querySelector('.erreur');
  zone.textContent = erreur;
  zone.hidden = false;
  const cible = formulaire.querySelector(`#${champ}`);
  if (cible.tagName === 'INPUT') {
    cible.setAttribute('aria-invalid', 'true');
    cible.focus();
  } else {
    cible.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
}

/**
 * Ouvre la feuille de saisie.
 * - categories : toutes les catégories
 * - transaction : la transaction à modifier (ou null pour un ajout)
 * - estRecurrente : true si la transaction est liée à un modèle mensuel actif
 * - surValider(valeurs) : fonction async appelée avec les valeurs validées
 * - surSupprimer() : fonction async appelée au clic sur « Supprimer » (mode modification)
 */
export function ouvrirFormulaireTransaction({ categories, pea = null, transaction = null, estRecurrente = false, typeParDefaut = 'depense', categorieDemandee = null, surValider, surSupprimer }) {
  const modification = transaction !== null;
  const initial = transaction ?? { type: typeParDefaut, montant: null, categorieId: categorieDemandee, date: aujourdhui(), note: '' };

  const famille = typeDeCategorie(initial.type);
  const boutonValider = creer('button', { type: 'submit', class: 'bouton bouton--plein' }, libelleBouton(modification, initial.type));
  // Second sélecteur, visible seulement pour l'épargne : « Mettre de côté » ou « Retirer »
  const selecteurSens = creerSelecteurType(initial.type === 'retrait' ? 'retrait' : 'epargne',
    { nom: 'sens', options: SENS_EPARGNE, libelle: 'Sens du mouvement d’épargne' });
  selecteurSens.classList.add('segment--secondaire');
  selecteurSens.hidden = famille !== 'epargne';
  // Le montant se tape au pavé intégré : champ en lecture seule, sans clavier du téléphone
  const champMontant = creerChampMontant(initial.montant ? centimesVersSaisie(initial.montant) : '', false, { etiquetteVisible: false });
  const saisie = champMontant.querySelector('input');
  saisie.readOnly = true;
  saisie.setAttribute('inputmode', 'none');
  const selecteurType = creerSelecteurType(famille);
  selecteurType.classList.add('segment--onglets');
  const formulaire = creer('form', { class: 'formulaire formulaire--transaction', novalidate: true },
    selecteurType,
    champMontant,
    creer('p', { class: 'info-frais', 'aria-live': 'polite', hidden: true }),
    selecteurSens,
    creerPastilles(categories, famille, initial.categorieId ?? categorieParDefaut(famille)),
    creerSousPastilles(categories, initial.categorieId, initial.sousCategorieId ?? ''),
    creerOptions(initial.date, initial.note, estRecurrente, Boolean(initial.payeAvec), famille === 'depense'),
    creer('p', { class: 'erreur', role: 'alert', hidden: true }),
    creerPave(saisie),
    creer('div', { class: 'feuille__actions' },
      boutonValider,
      modification && creer('button', { type: 'button', class: 'bouton bouton--contour-danger bouton--plein', 'data-action': 'supprimer' }, 'Supprimer'),
    ),
  );

  // Frais de versement PEA : calcul affiché en direct (« Frais 1 % : 1,00 € · Total débité : 101,00 € »)
  const infoFrais = formulaire.querySelector('.info-frais');
  const majFrais = () => {
    const montant = parserMontant(formulaire.querySelector('#champ-montant').value);
    const categorieId = formulaire.querySelector('input[name="categorie"]:checked')?.value;
    const frais = montant === null ? 0 : fraisDuVersement({ type: typeSaisi(formulaire), categorieId, montant }, pea);
    infoFrais.hidden = frais === 0;
    if (frais > 0) {
      const taux = ((pea.tauxFrais ?? TAUX_FRAIS_DEFAUT) / 100).toLocaleString('fr-FR', { maximumFractionDigits: 2 });
      infoFrais.textContent = `Frais ${taux} % : ${formaterMontant(frais)} · Total débité : ${formaterMontant(montant + frais)}`;
    }
  };
  formulaire.addEventListener('input', majFrais);
  formulaire.addEventListener('change', majFrais);
  majFrais();

  // Changement de type : on réaffiche les pastilles de la bonne famille et le libellé du bouton
  formulaire.addEventListener('change', (evenement) => {
    const { name, value } = evenement.target;
    if (name === 'type') {
      formulaire.querySelector('#pastilles').replaceWith(creerPastilles(categories, value, categorieParDefaut(value)));
      formulaire.querySelector('#sous-pastilles').replaceWith(creerSousPastilles(categories, null, ''));
      selecteurSens.hidden = value !== 'epargne';
      formulaire.querySelector('.options__epargne').hidden = value !== 'depense';
    }
    if (name === 'type' || name === 'sens') boutonValider.textContent = libelleBouton(modification, typeSaisi(formulaire));
    if (name === 'categorie') {
      centrerCategorie(formulaire, true);
      // Nouvelle catégorie : ses propres sous-catégories apparaissent (en glissant depuis le haut)
      const sousPastilles = creerSousPastilles(categories, value, '');
      formulaire.querySelector('#sous-pastilles').replaceWith(sousPastilles);
      if (!sousPastilles.hidden) sousPastilles.classList.add('pastilles--apparait');
    }
    majFrais(); // après le remplacement éventuel des pastilles
  });

  // Dès qu'on corrige un champ, on retire le message d'erreur
  formulaire.addEventListener('input', () => {
    formulaire.querySelector('.erreur').hidden = true;
    formulaire.querySelector('[aria-invalid]')?.removeAttribute('aria-invalid');
  });

  // Validation : on lit, on vérifie, puis on confie l'enregistrement à app.js
  formulaire.addEventListener('submit', async (evenement) => {
    evenement.preventDefault();
    const resultat = lireFormulaire(formulaire);
    if (resultat.erreur) {
      afficherErreur(formulaire, resultat);
      return;
    }
    boutonValider.disabled = true; // évite un double enregistrement en cas de double appui
    const reussi = await surValider(resultat.valeurs);
    boutonValider.disabled = false;
    if (reussi !== false) fermerFeuille();
  });

  formulaire.querySelector('[data-action="supprimer"]')?.addEventListener('click', () => surSupprimer());

  // Le titre reste lu par les lecteurs d'écran ; à l'écran, les onglets Dépense / Revenu / Épargne en tiennent lieu
  ouvrirFeuille(modification ? 'Modifier la transaction' : 'Nouvelle transaction', formulaire, { classe: 'feuille--transaction' });
  centrerCategorie(formulaire, false);
}

// Fait défiler la rangée de catégories (et elle seule) pour montrer celle qui est choisie
function centrerCategorie(formulaire, doux) {
  const pastille = formulaire.querySelector('input[name="categorie"]:checked')?.parentElement;
  if (!pastille) return;
  const rangee = pastille.parentElement;
  // La rangée est positionnée (CSS) : offsetLeft d'une pastille se mesure donc depuis son bord gauche
  rangee.scrollTo({
    left: pastille.offsetLeft - (rangee.clientWidth - pastille.offsetWidth) / 2,
    behavior: doux ? 'smooth' : 'auto',
  });
}

/**
 * Ouvre une feuille « montant limite » : plafond de budget ou objectif d'épargne.
 * - titre : ex. « Budget Courses »
 * - valeur : montant actuel en centimes (ou null)
 * - libelleChamp / aide / libelleRetirer : textes affichés
 * - surValider(centimes) / surRetirer() : fonctions async fournies par app.js
 */
export function ouvrirFormulaireMontantCible({ titre, valeur, libelleChamp, aide, libelleRetirer, surValider, surRetirer }) {
  const boutonValider = creer('button', { type: 'submit', class: 'bouton bouton--plein' }, 'Enregistrer');
  const formulaire = creer('form', { class: 'formulaire', novalidate: true },
    creerChampMontant(valeur ? centimesVersSaisie(valeur) : '', true),
    creer('p', { class: 'aide aide--sous-champ' }, aide),
    creer('p', { class: 'erreur', role: 'alert', hidden: true }),
    creer('div', { class: 'feuille__actions' },
      boutonValider,
      valeur && creer('button', { type: 'button', class: 'bouton bouton--contour-danger bouton--plein', 'data-action': 'retirer' }, libelleRetirer)),
  );
  formulaire.querySelector('label').textContent = libelleChamp;

  formulaire.addEventListener('submit', async (evenement) => {
    evenement.preventDefault();
    const montant = parserMontant(formulaire.querySelector('#champ-montant').value);
    if (montant === null) {
      afficherErreur(formulaire, { erreur: 'Saisis un montant valide, par exemple 250.', champ: 'champ-montant' });
      return;
    }
    boutonValider.disabled = true;
    const reussi = await surValider(montant);
    boutonValider.disabled = false;
    if (reussi !== false) fermerFeuille();
  });
  formulaire.addEventListener('input', () => {
    formulaire.querySelector('.erreur').hidden = true;
  });
  formulaire.querySelector('[data-action="retirer"]')?.addEventListener('click', async () => {
    if ((await surRetirer()) !== false) fermerFeuille();
  });

  ouvrirFeuille(titre, formulaire);
}

// Emojis proposés pour une nouvelle catégorie
// 29 icônes + la case « + » = 30 cases : 5 rangées complètes de 6
const EMOJIS = [
  '🍔', '☕', '🍕', '🍺', '🛍️', '👕', '💇', '🎁', '🎬', '🎵', '🏋️', '⚽',
  '✈️', '🚗', '⛽', '🚲', '👶', '💡', '📶', '💻', '🧾', '🏦', '💶',
  '📈', '🤝', '🎨', '🍼', '🌱', '❤️',
];

/**
 * Ouvre la feuille « Nouvelle catégorie » : nom, type et emoji (la couleur est choisie automatiquement).
 * - type : type présélectionné (« depense » ou « revenu »)
 * - nomExiste(nom, type) : renvoie true si une catégorie du même type porte déjà ce nom
 * - surValider({ nom, emoji, type }) : fonction async fournie par app.js
 */
export function ouvrirFormulaireCategorie({ type, nomExiste, surValider }) {
  const boutonValider = creer('button', { type: 'submit', class: 'bouton bouton--plein' }, 'Créer la catégorie');
  // Première case : « ton emoji », tapé avec le clavier emoji du téléphone
  const choixPerso = creer('input', { type: 'radio', name: 'emoji', id: 'emoji-perso', value: '', 'aria-label': 'Mon emoji' });
  const champPerso = creer('input', {
    class: 'emoji__saisie', id: 'champ-emoji', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false',
    placeholder: '+', 'aria-label': 'Choisir un emoji avec le clavier',
  });
  champPerso.addEventListener('input', () => {
    const emoji = extraireEmoji(champPerso.value);
    champPerso.value = emoji ?? ''; // on ne garde que le dernier emoji tapé (pas de texte)
    choixPerso.value = emoji ?? '';
    if (emoji) choixPerso.checked = true;
  });
  // Toucher la case suffit pour la choisir (si elle contient déjà un emoji)
  champPerso.addEventListener('focus', () => { if (choixPerso.value) choixPerso.checked = true; });
  const grilleEmojis = creer('fieldset', { class: 'emojis', id: 'emojis' },
    creer('legend', { class: 'champ__label' }, 'Icône'),
    creer('p', { class: 'aide emojis__aide' }, 'Choisis-en une, ou touche « + » et prends n’importe quel emoji de ton clavier.'),
    creer('div', { class: 'emoji emoji--perso' }, choixPerso, champPerso),
    EMOJIS.map((emoji, i) => creer('div', { class: 'emoji' },
      creer('input', { type: 'radio', name: 'emoji', id: `emoji-${i}`, value: emoji, checked: i === 0 }),
      // On montre l'icône dessinée ; l'emoji reste écrit pour les lecteurs d'écran
      creer('label', { for: `emoji-${i}`, 'aria-label': emoji }, iconeCategorie({ emoji }, 34)))));
  const formulaire = creer('form', { class: 'formulaire', novalidate: true },
    // Pas d'« Épargne » ici : il n'y a qu'un compte d'épargne (et le PEA), on n'en crée pas d'autres
    creerSelecteurType(type, { options: FAMILLES.filter(([valeur]) => valeur !== 'epargne'), libelle: 'Type de catégorie' }),
    creer('div', { class: 'champ' },
      creer('label', { class: 'champ__label', for: 'champ-nom' }, 'Nom'),
      creer('input', { class: 'champ__input', id: 'champ-nom', name: 'nom', maxlength: 24, autocomplete: 'off', autofocus: true, placeholder: 'Ex. : Restaurants' })),
    grilleEmojis,
    creer('p', { class: 'erreur', role: 'alert', hidden: true }),
    creer('div', { class: 'feuille__actions' }, boutonValider),
  );

  formulaire.addEventListener('input', () => {
    formulaire.querySelector('.erreur').hidden = true;
    formulaire.querySelector('[aria-invalid]')?.removeAttribute('aria-invalid');
  });

  formulaire.addEventListener('submit', async (evenement) => {
    evenement.preventDefault();
    const donnees = new FormData(formulaire);
    const nom = donnees.get('nom').trim();
    const typeChoisi = donnees.get('type');
    if (!nom) {
      afficherErreur(formulaire, { erreur: 'Donne un nom à la catégorie.', champ: 'champ-nom' });
      return;
    }
    if (nomExiste(nom, typeChoisi)) {
      afficherErreur(formulaire, { erreur: `La catégorie « ${nom} » existe déjà.`, champ: 'champ-nom' });
      return;
    }
    if (!donnees.get('emoji')) {
      afficherErreur(formulaire, { erreur: 'Tape un emoji dans la case « + », ou choisis une icône.', champ: 'champ-emoji' });
      return;
    }
    boutonValider.disabled = true;
    const reussi = await surValider({ nom, emoji: donnees.get('emoji'), type: typeChoisi });
    boutonValider.disabled = false;
    if (reussi !== false) fermerFeuille();
  });

  ouvrirFeuille('Nouvelle catégorie', formulaire);
}

// Lit un champ de montant facultatif : vide (ou 0) → null, sinon des centimes ; undefined si invalide
function lireMontantFacultatif(formulaire, id) {
  const texte = formulaire.querySelector(`#${id}`).value.trim();
  if (texte === '' || /^0+([,.]0*)?$/.test(texte)) return null;
  return parserMontant(texte) ?? undefined;
}

/**
 * Ouvre la feuille d'un compte d'épargne : solde de départ et objectif (tous deux facultatifs).
 * - compte : la catégorie d'épargne
 * - soldeInitial / objectif : valeurs actuelles en centimes (ou null)
 * - mouvements : versements − retraits déjà enregistrés dans l'app, affichés pour aider
 * - surValider({ soldeInitial, objectif }) : fonction async fournie par app.js
 */
export function ouvrirFormulaireCompte({ compte, soldeInitial, objectif, mouvements, surValider }) {
  const enEuros = (centimes) => (centimes ? centimesVersSaisie(centimes) : '');
  const boutonValider = creer('button', { type: 'submit', class: 'bouton bouton--plein' }, 'Enregistrer');
  const formulaire = creer('form', { class: 'formulaire', novalidate: true },
    creerChampMontant(enEuros(soldeInitial), true, { id: 'champ-solde-initial', libelle: 'Solde de départ' }),
    creer('p', { class: 'aide aide--sous-champ' },
      'Ce que contenait déjà le compte avant que tu utilises l’app. Il n’est pas déduit de ton budget du mois.',
      mouvements !== 0 && ` Mouvements enregistrés depuis : ${mouvements > 0 ? '+' : '−'}${formaterMontant(Math.abs(mouvements))}.`),
    creerChampMontant(enEuros(objectif), false, { id: 'champ-objectif', libelle: 'Objectif (facultatif)' }),
    creer('p', { class: 'erreur', role: 'alert', hidden: true }),
    creer('div', { class: 'feuille__actions' }, boutonValider),
  );

  formulaire.addEventListener('input', () => {
    formulaire.querySelector('.erreur').hidden = true;
    formulaire.querySelector('[aria-invalid]')?.removeAttribute('aria-invalid');
  });

  formulaire.addEventListener('submit', async (evenement) => {
    evenement.preventDefault();
    const valeurs = {
      soldeInitial: lireMontantFacultatif(formulaire, 'champ-solde-initial'),
      objectif: lireMontantFacultatif(formulaire, 'champ-objectif'),
    };
    // undefined = texte saisi mais illisible ; null = champ laissé vide (aucune valeur)
    for (const [cle, id] of [['soldeInitial', 'champ-solde-initial'], ['objectif', 'champ-objectif']]) {
      if (valeurs[cle] === undefined) {
        afficherErreur(formulaire, { erreur: 'Saisis un montant valide, par exemple 1 200,50, ou laisse le champ vide.', champ: id });
        return;
      }
    }
    boutonValider.disabled = true;
    const reussi = await surValider(valeurs);
    boutonValider.disabled = false;
    if (reussi !== false) fermerFeuille();
  });

  ouvrirFeuille(`${compte.emoji} ${compte.nom}`, formulaire);
}

// Texte d'aide : quelles dates sont possibles pour le début d'un mois
function texteBornes(mois) {
  const { min, max } = bornesDebut(mois);
  return `${nomDuMois(mois)} peut commencer entre le ${dateLongue(min)} et le ${dateLongue(max)}.`;
}

/**
 * Ouvre la feuille « Début du mois » : le jour où un mois commence (souvent le jour de la paye).
 * - date : date proposée (« AAAA-MM-JJ »)
 * - mois : mois concerné si on modifie un début existant (sinon null : il est déduit de la date)
 * - surValider({ mois, date }) : fonction async fournie par app.js
 */
export function ouvrirFormulaireDebutMois({ date, mois = null, surValider }) {
  const champ = creer('input', { class: 'champ__input', type: 'date', id: 'champ-debut', value: date, required: true });
  const apercu = creer('p', { class: 'apercu-mois', 'aria-live': 'polite' });
  const boutonValider = creer('button', { type: 'submit', class: 'bouton bouton--plein' }, 'Enregistrer');
  const formulaire = creer('form', { class: 'formulaire', novalidate: true },
    creer('p', { class: 'aide aide--sous-champ aide--haut' },
      'Choisis le jour où ta paye est arrivée : ce jour-là et les suivants compteront pour le nouveau mois.'),
    creer('div', { class: 'champ' },
      creer('label', { class: 'champ__label', for: 'champ-debut' }, 'Le mois commence le'),
      champ),
    apercu,
    creer('p', { class: 'erreur', role: 'alert', hidden: true }),
    creer('div', { class: 'feuille__actions' }, boutonValider),
  );

  // Aperçu en direct : quel mois cette date fait commencer
  const majApercu = () => {
    formulaire.querySelector('.erreur').hidden = true;
    champ.removeAttribute('aria-invalid');
    if (!estDateValide(champ.value)) {
      apercu.textContent = '';
      return;
    }
    apercu.textContent = mois
      ? texteBornes(mois)
      : `Début de ${nomDuMois(moisCommencantLe(champ.value)).toLowerCase()}`;
  };
  champ.addEventListener('input', majApercu);
  majApercu();

  formulaire.addEventListener('submit', async (evenement) => {
    evenement.preventDefault();
    if (!estDateValide(champ.value)) {
      afficherErreur(formulaire, { erreur: 'Choisis une date valide.', champ: 'champ-debut' });
      return;
    }
    // En modification, la date doit rester dans les bornes du mois concerné
    const moisVise = moisCommencantLe(champ.value);
    if (mois && moisVise !== mois) {
      afficherErreur(formulaire, { erreur: texteBornes(mois), champ: 'champ-debut' });
      return;
    }
    boutonValider.disabled = true;
    const reussi = await surValider({ mois: moisVise, date: champ.value });
    boutonValider.disabled = false;
    if (reussi !== false) fermerFeuille();
  });

  ouvrirFeuille(mois ? `${nomDuMois(mois)} : début du mois` : 'Début d’un mois', formulaire);
}

/**
 * Ouvre la feuille « Relevé du PEA » : la valeur du PEA à une date (aujourd'hui par défaut).
 * - releve : relevé à modifier ({ date, valeur }) ou null pour un nouveau
 * - surValider({ date, valeur }) / surSupprimer() : fonctions async fournies par app.js
 */
export function ouvrirFormulaireReleve({ releve = null, surValider, surSupprimer }) {
  const boutonValider = creer('button', { type: 'submit', class: 'bouton bouton--plein' }, 'Enregistrer le relevé');
  const formulaire = creer('form', { class: 'formulaire', novalidate: true },
    creerChampMontant(releve ? centimesVersSaisie(releve.valeur) : '', true, { id: 'champ-valeur', libelle: 'Valeur du PEA' }),
    creer('p', { class: 'aide aide--sous-champ' }, 'Le montant total affiché par ta banque ou ton courtier (titres + liquidités).'),
    creer('div', { class: 'champ' },
      creer('label', { class: 'champ__label', for: 'champ-date-releve' }, 'Date du relevé'),
      creer('input', { class: 'champ__input', type: 'date', id: 'champ-date-releve', value: releve?.date ?? aujourdhui(), required: true })),
    creer('p', { class: 'erreur', role: 'alert', hidden: true }),
    creer('div', { class: 'feuille__actions' },
      boutonValider,
      releve && creer('button', { type: 'button', class: 'bouton bouton--contour-danger bouton--plein', 'data-action': 'supprimer' }, 'Supprimer ce relevé')),
  );
  formulaire.addEventListener('input', () => {
    formulaire.querySelector('.erreur').hidden = true;
    formulaire.querySelector('[aria-invalid]')?.removeAttribute('aria-invalid');
  });
  formulaire.addEventListener('submit', async (evenement) => {
    evenement.preventDefault();
    const valeur = parserMontant(formulaire.querySelector('#champ-valeur').value);
    const date = formulaire.querySelector('#champ-date-releve').value;
    if (valeur === null) {
      afficherErreur(formulaire, { erreur: 'Saisis la valeur du PEA, par exemple 3 240,50.', champ: 'champ-valeur' });
      return;
    }
    if (!estDateValide(date) || date > aujourdhui()) {
      afficherErreur(formulaire, { erreur: 'Choisis une date valide, qui n’est pas dans le futur.', champ: 'champ-date-releve' });
      return;
    }
    boutonValider.disabled = true;
    const reussi = await surValider({ date, valeur });
    boutonValider.disabled = false;
    if (reussi !== false) fermerFeuille();
  });
  formulaire.querySelector('[data-action="supprimer"]')?.addEventListener('click', () => surSupprimer());
  ouvrirFeuille(releve ? 'Modifier le relevé' : 'Faire le point sur le PEA', formulaire);
}

// Lit un pourcentage (« 1 », « 0,5 », « 1.25 ») en points de base (100 = 1 %), entre 0 et 10 % ; null si invalide
function parserPourcentage(texte) {
  const correspondance = /^(\d{1,2})(?:[,.](\d{1,2}))?$/.exec(texte.trim().replace(/\s*%$/, ''));
  if (!correspondance) return null;
  const points = Number(correspondance[1]) * 100 + Number((correspondance[2] ?? '').padEnd(2, '0'));
  return points <= 1000 ? points : null;
}

/**
 * Ouvre la feuille « Paramètres du PEA » : date d'ouverture, montant investi avant l'app et frais de versement.
 * - pea : configuration actuelle, ou null pour activer le suivi
 * - investiDepart : montant déjà investi avant l'app (centimes ou null)
 * - surValider({ dateOuverture, investiDepart, tauxFrais }) / surSupprimer() : fonctions async fournies par app.js
 */
export function ouvrirFormulaireParametresPea({ pea, investiDepart, surValider, surSupprimer }) {
  const boutonValider = creer('button', { type: 'submit', class: 'bouton bouton--plein' }, pea ? 'Enregistrer' : 'Commencer le suivi');
  const formulaire = creer('form', { class: 'formulaire', novalidate: true },
    creer('div', { class: 'champ' },
      creer('label', { class: 'champ__label', for: 'champ-ouverture' }, 'Date d’ouverture du PEA'),
      creer('input', { class: 'champ__input', type: 'date', id: 'champ-ouverture', value: pea?.dateOuverture ?? '', max: aujourdhui() })),
    creer('p', { class: 'aide aide--sous-champ' }, 'Elle sert à calculer quand tu atteins les 5 ans (avantage fiscal). Tu peux la laisser vide.'),
    creerChampMontant(investiDepart ? centimesVersSaisie(investiDepart) : '', !pea, { id: 'champ-investi-depart', libelle: 'Déjà investi avant l’app' }),
    creer('p', { class: 'aide aide--sous-champ' }, 'Le total que tu avais versé sur ton PEA avant d’utiliser l’app. Il n’est pas déduit de ton budget du mois.'),
    creer('div', { class: 'champ' },
      creer('label', { class: 'champ__label', for: 'champ-taux-frais' }, 'Frais sur chaque versement (%)'),
      creer('input', {
        class: 'champ__input', id: 'champ-taux-frais', inputmode: 'decimal', autocomplete: 'off',
        value: (((pea?.tauxFrais ?? TAUX_FRAIS_DEFAUT)) / 100).toLocaleString('fr-FR', { maximumFractionDigits: 2 }),
      })),
    creer('p', { class: 'aide aide--sous-champ' }, 'Pour 100 € versés à 1 %, le PEA reçoit 100 € et 101 € sont déduits de ton budget. Mets 0 s’il n’y a pas de frais.'),
    creer('p', { class: 'erreur', role: 'alert', hidden: true }),
    creer('div', { class: 'feuille__actions' },
      boutonValider,
      pea && creer('button', { type: 'button', class: 'bouton bouton--contour-danger bouton--plein', 'data-action': 'supprimer' }, 'Supprimer le PEA')),
  );
  formulaire.addEventListener('input', () => {
    formulaire.querySelector('.erreur').hidden = true;
    formulaire.querySelector('[aria-invalid]')?.removeAttribute('aria-invalid');
  });
  formulaire.addEventListener('submit', async (evenement) => {
    evenement.preventDefault();
    const dateOuverture = formulaire.querySelector('#champ-ouverture').value || null;
    if (dateOuverture && (!estDateValide(dateOuverture) || dateOuverture > aujourdhui())) {
      afficherErreur(formulaire, { erreur: 'La date d’ouverture doit être une date passée.', champ: 'champ-ouverture' });
      return;
    }
    const investi = lireMontantFacultatif(formulaire, 'champ-investi-depart');
    if (investi === undefined) {
      afficherErreur(formulaire, { erreur: 'Saisis un montant valide, ou laisse le champ vide.', champ: 'champ-investi-depart' });
      return;
    }
    const tauxFrais = parserPourcentage(formulaire.querySelector('#champ-taux-frais').value);
    if (tauxFrais === null) {
      afficherErreur(formulaire, { erreur: 'Saisis un pourcentage entre 0 et 10, par exemple 1 ou 0,5.', champ: 'champ-taux-frais' });
      return;
    }
    boutonValider.disabled = true;
    const reussi = await surValider({ dateOuverture, investiDepart: investi, tauxFrais });
    boutonValider.disabled = false;
    if (reussi !== false) fermerFeuille();
  });
  formulaire.querySelector('[data-action="supprimer"]')?.addEventListener('click', () => surSupprimer());
  ouvrirFeuille(pea ? 'Paramètres du PEA' : 'Suivre mon PEA', formulaire);
}

/**
 * Ouvre la feuille « Sous-catégories » d'une catégorie de dépense : la liste (chacune supprimable)
 * et un champ pour en ajouter une. La feuille reste ouverte : on peut en ajouter plusieurs à la suite.
 * - categorie : la catégorie (avec sa liste « sous »)
 * - surAjouter(nom) : fonction async ; renvoie la liste à jour (ou false en cas d'échec)
 * - surSupprimer(sous) : fonction async ; renvoie la liste à jour (ou false si annulé / échec)
 */
export function ouvrirFormulaireSousCategories({ categorie, surAjouter, surSupprimer }) {
  const liste = creer('ul', { class: 'liste sous-liste' });
  const afficherListe = (sous) => {
    liste.replaceChildren(...(sous.length === 0
      ? [creer('li', { class: 'aide aide--carte' }, 'Aucune sous-catégorie : les dépenses restent dans la catégorie.')]
      : sous.map((s) => creer('li', { class: 'ligne-reglage' },
        creer('span', { class: 'badge', style: `--couleur: ${couleurCategorie(categorie)}`, 'aria-hidden': 'true' }, iconeCategorie(s, 30)),
        creer('span', { class: 'ligne-transaction__texte' }, creer('span', { class: 'ligne-transaction__nom' }, s.nom)),
        creer('button', {
          type: 'button', class: 'bouton-icone bouton-icone--danger', 'aria-label': `Supprimer la sous-catégorie ${s.nom}`,
          onclick: async () => {
            const nouvelle = await surSupprimer(s);
            if (nouvelle) afficherListe(nouvelle);
          },
        }, '✕')))));
  };
  afficherListe(categorie.sous ?? []);

  const champ = creer('input', { class: 'champ__input', id: 'champ-sous', name: 'nom', maxlength: 24, autocomplete: 'off', placeholder: 'Ex. : Salle de sport' });
  const erreur = creer('p', { class: 'erreur', role: 'alert', hidden: true });
  const formulaire = creer('form', { class: 'formulaire', novalidate: true },
    creer('p', { class: 'aide' }, 'Facultatives : en saisissant une dépense, tu pourras préciser la sous-catégorie. Le plafond reste celui de la catégorie.'),
    creer('div', { class: 'carte carte--liste' }, liste),
    creer('div', { class: 'champ' },
      creer('label', { class: 'champ__label', for: 'champ-sous' }, 'Nouvelle sous-catégorie'),
      champ),
    erreur,
    creer('div', { class: 'feuille__actions' }, creer('button', { type: 'submit', class: 'bouton bouton--plein' }, 'Ajouter')));
  champ.addEventListener('input', () => { erreur.hidden = true; });
  formulaire.addEventListener('submit', async (evenement) => {
    evenement.preventDefault();
    const nom = champ.value.trim();
    const existe = (categorie.sous ?? []).some((s) => s.nom.toLocaleLowerCase('fr') === nom.toLocaleLowerCase('fr'));
    if (!nom || existe) {
      erreur.textContent = nom ? 'Cette sous-catégorie existe déjà.' : 'Donne un nom à la sous-catégorie.';
      erreur.hidden = false;
      champ.focus();
      return;
    }
    const nouvelle = await surAjouter(nom);
    if (!nouvelle) return;
    categorie.sous = nouvelle;
    afficherListe(nouvelle);
    champ.value = '';
  });
  ouvrirFeuille(`Sous-catégories · ${categorie.nom}`, formulaire);
}
