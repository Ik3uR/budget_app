// Feuilles de saisie (transaction, plafond, objectif, catégorie, PEA…).
// Transaction : une saisie en 3 gestes → « + », taper le montant au pavé, toucher une catégorie, valider.

import { creer, remplir, icone, ouvrirFeuille, fermerFeuille, iconeCategorie, couleurCategorie } from './ui.js';
import { parserMontant, centimesVersSaisie, formaterMontantVisible as formaterMontant } from './money.js';
import { aujourdhui, estDateValide, nomDuMois, dateLongue, libelleJour } from './dates.js';
import { moisCommencantLe, bornesDebut } from './periodes.js';
import { fraisDuVersement, TAUX_FRAIS_DEFAUT } from './pea.js';
import { typeDeCategorie, ID_COMPTE_EPARGNE } from './calculs.js';
import { extraireEmoji } from './emoji.js';
import { pulser, rebondir, secouer, cascade, placerCurseurSegment } from './animations.js';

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

// Titre de la feuille, au centre de l'en-tête (comme « Nouvelle dépense » dans la maquette)
const TITRES_AJOUT = { depense: 'Nouvelle dépense', revenu: 'Nouveau revenu', epargne: 'Mettre de côté', retrait: 'Retirer de l’épargne' };
function titreFeuille(modification, type) {
  return modification ? 'Modifier' : TITRES_AJOUT[type];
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
  // Largeur du champ = largeur réelle du texte : on écrit le même texte dans un <span> invisible, de même
  // police, et on mesure. Ainsi « 28,90 € » est vraiment centré (une estimation laissait un vide à gauche).
  const mesure = creer('span', { class: 'montant-saisie__mesure', 'aria-hidden': 'true' });
  const ajuster = () => {
    mesure.textContent = champ.value || champ.placeholder;
    if (mesure.isConnected) champ.style.width = `${Math.ceil(mesure.getBoundingClientRect().width) + 2}px`;
    else champ.style.width = `${Math.max(champ.value.length, 4) * 0.62 + 0.2}em`; // avant l'affichage : estimation
  };
  champ.addEventListener('input', ajuster);
  ajuster();
  requestAnimationFrame(ajuster); // une fois la feuille affichée, la vraie mesure
  if (document.fonts?.ready) document.fonts.ready.then(ajuster); // et quand la police est chargée
  return creer('div', { class: 'champ-montant' },
    creer('label', { class: etiquetteVisible ? 'champ__label champ-montant__label' : 'visuellement-cache', for: id }, libelle),
    creer('div', { class: 'montant-saisie' },
      champ,
      creer('span', { class: 'montant-saisie__devise', 'aria-hidden': 'true' }, '€'),
      mesure),
  );
}

// Catégorie présélectionnée : pour l'épargne, le compte « Épargne » (le PEA reste à un geste)
function categorieParDefaut(famille) {
  return famille === 'epargne' ? ID_COMPTE_EPARGNE : null;
}

// Crée la grille des catégories d'une famille (« depense », « revenu », « epargne ») :
// 5 colonnes, chaque case = l'icône sur un petit carré + le nom ; la case choisie est cerclée de rose
function creerPastilles(categories, famille, categorieChoisie) {
  const cases = categories
    .filter((c) => c.type === famille)
    .map((c) => creer('div', { class: 'grille-cat__case', style: `--c: ${couleurCategorie(c)}` },
      creer('input', { type: 'radio', name: 'categorie', id: `cat-${c.id}`, value: c.id, checked: c.id === categorieChoisie }),
      creer('label', { for: `cat-${c.id}` },
        creer('span', { class: 'grille-cat__icone', 'aria-hidden': 'true' }, iconeCategorie(c, 34)),
        creer('span', { class: 'grille-cat__nom' }, c.nom)),
    ));
  return creer('fieldset', { class: 'grille-cat', id: 'pastilles' },
    creer('legend', { class: 'visuellement-cache' }, famille === 'epargne' ? 'Compte d’épargne' : 'Catégorie'),
    cases);
}

// Rangée des sous-catégories de la catégorie choisie (Foot, Salle…), sous la grille.
// Facultative : « Aucune » (choisie par défaut) garde la dépense dans la catégorie seule.
function creerSousPastilles(categories, categorieId, sousChoisie, famille = 'depense') {
  const categorie = categories.find((c) => c.id === categorieId);
  const sous = categorie?.type === 'depense' ? categorie.sous ?? [] : [];
  const choisie = sous.some((s) => s.id === sousChoisie) ? sousChoisie : '';
  let contenu;
  if (!categorie) contenu = creer('p', { class: 'sous-vide' }, 'Choisis d’abord une catégorie.');
  else if (sous.length === 0) contenu = creer('p', { class: 'sous-vide' }, `${categorie.nom} n’a pas de sous-catégorie.`);
  else {
    const option = (id, nom, icone) => creer('span', { class: 'puce-radio' },
      creer('input', { type: 'radio', name: 'sousCategorie', id: `sous-${id || 'aucune'}`, value: id, checked: id === choisie }),
      creer('label', { class: 'puce', for: `sous-${id || 'aucune'}` }, icone, nom));
    contenu = [option('', 'Aucune', null), ...sous.map((s) => option(s.id, s.nom, iconeCategorie(s, 22)))];
  }
  return creer('div', { class: 'zone-sous', id: 'sous-pastilles', hidden: famille !== 'depense' },
    creer('p', { class: 'feuille__etiquette' }, 'Sous-catégorie ', creer('span', {}, '· facultatif')),
    creer('fieldset', { class: 'puces puces--sous', style: `--c: ${categorie ? couleurCategorie(categorie) : 'var(--rose)'}` },
      creer('legend', { class: 'visuellement-cache' }, 'Sous-catégorie (facultatif)'),
      contenu));
}

// Note, date, « Chaque mois » et « Payé avec l'épargne » : des lignes dans une carte, comme dans les Réglages d'iOS
function creerOptions(date, note, cochee, payeEpargne, estDepense) {
  // Date : le vrai champ date est invisible, posé sur la ligne ; le toucher ouvre le calendrier du téléphone
  const texteDate = creer('span', { class: 'rang__valeur' }, libelleJour(date));
  const champDate = creer('input', { class: 'rang__date', type: 'date', id: 'champ-date', name: 'date', value: date, required: true, 'aria-label': 'Date' });
  champDate.addEventListener('change', () => {
    if (estDateValide(champDate.value)) texteDate.textContent = libelleJour(champDate.value);
  });
  champDate.addEventListener('click', () => champDate.showPicker?.()); // ordinateur : ouvre aussi le calendrier
  // Case à cocher dessinée en interrupteur iOS
  const interrupteur = (nom, coche, texte, sous, classe = '') => creer('label', { class: `rang rang--simple ${classe}` },
    creer('span', { class: 'rang__corps' },
      creer('span', { class: 'rang__textes' }, creer('span', { class: 'rang__nom' }, texte), sous && creer('span', { class: 'rang__sous' }, sous)),
      creer('input', { type: 'checkbox', class: 'interrupteur-case', name: nom, checked: coche })));
  return creer('div', { class: 'groupe groupe--feuille options' },
    creer('label', { class: 'rang rang--simple' },
      creer('span', { class: 'rang__corps' },
        creer('span', { class: 'rang__nom' }, 'Note'),
        creer('input', { class: 'rang__champ', id: 'champ-note', name: 'note', value: note, maxlength: 80, autocomplete: 'off', placeholder: 'Facultatif' }))),
    creer('label', { class: 'rang rang--simple rang--date' },
      creer('span', { class: 'rang__corps' }, creer('span', { class: 'rang__nom' }, 'Date'), texteDate, champDate)),
    interrupteur('chaqueMois', cochee, 'Chaque mois', 'Ajoutée automatiquement, à la même date'),
    // Dépense seulement : l'argent sort du compte Épargne au lieu du budget du mois
    creer('div', { class: 'options__epargne', hidden: !estDepense },
      interrupteur('payeEpargne', payeEpargne, 'Payé avec l’épargne', 'Ne compte pas dans le budget du mois')));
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
    pulser(champ.closest('.montant-saisie')); // le montant grossit d'un cran à chaque touche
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
  selecteurType.classList.add('segment--feuille');
  // Le curseur qui glisse sous le type choisi, teinté de la couleur du type (rose, vert, or),
  // et une petite icône devant chaque mot : flèche qui sort (dépense), qui entre (revenu), pièces (épargne)
  selecteurType.classList.add('segment--types');
  selecteurType.dataset.type = famille;
  selecteurType.prepend(creer('span', { class: 'segment__curseur', 'aria-hidden': 'true' }));
  const ICONES_TYPES = {
    depense: ['M7 17L17 7', 'M9 7h8v8'],
    revenu: ['M17 7L7 17', 'M15 17H7V9'],
    epargne: ['M4 7c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3z', 'M4 7v5c0 1.7 3.6 3 8 3s8-1.3 8-3V7', 'M4 12v5c0 1.7 3.6 3 8 3s8-1.3 8-3v-5'], // pile de pièces
  };
  for (const label of selecteurType.querySelectorAll('label')) {
    const type = label.htmlFor.replace('type-', '');
    if (ICONES_TYPES[type]) label.prepend(icone(...ICONES_TYPES[type]));
  }
  // Le bouton du bas reste pour le clavier et les lecteurs d'écran ; à l'écran, on valide avec le ✓ rose de l'en-tête
  boutonValider.classList.add('visuellement-cache');
  const formulaire = creer('form', { class: 'formulaire formulaire--transaction', novalidate: true },
    selecteurType,
    champMontant,
    creer('p', { class: 'info-frais', 'aria-live': 'polite', hidden: true }),
    selecteurSens,
    creer('p', { class: 'feuille__etiquette' }, famille === 'epargne' ? 'Compte' : 'Catégorie'),
    creerPastilles(categories, famille, initial.categorieId ?? categorieParDefaut(famille)),
    // La grille repliée : une seule ligne « ⚽ Sport · Changer › », pour laisser la place au pavé
    creer('button', { type: 'button', class: 'categorie-choisie', id: 'categorie-choisie', hidden: true }),
    creerSousPastilles(categories, initial.categorieId, initial.sousCategorieId ?? '', famille),
    creer('p', { class: 'erreur', role: 'alert', hidden: true }),
    creerPave(saisie),
    creerOptions(initial.date, initial.note, estRecurrente, Boolean(initial.payeAvec), famille === 'depense'),
    creer('div', { class: 'feuille__actions' },
      boutonValider,
      modification && creer('button', { type: 'button', class: 'bouton bouton--contour-danger bouton--plein', 'data-action': 'supprimer' }, 'Supprimer'),
    ),
  );

  /* --- La grille des catégories se replie une fois la catégorie choisie ---
     La grille de 3 lignes pousse le pavé tout en bas : sur téléphone, on ne voyait plus le montant en tapant.
     Dès qu'une catégorie est choisie, la grille se replie en une ligne (icône, nom, « Changer ») et le pavé
     remonte. Toucher cette ligne redéplie la grille.

     Pour que ce soit fluide, on n'anime jamais la hauteur (le navigateur devrait recalculer toute la feuille
     à chaque image, d'où des à-coups). On utilise la technique « FLIP » : on note la position de chaque bloc,
     on applique le changement d'un coup, puis chaque bloc qui a bougé repart visuellement de son ancienne
     place et glisse jusqu'à la nouvelle avec un simple « transform », que le téléphone anime sans effort. */
  const resume = formulaire.querySelector('#categorie-choisie');
  const lent = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const GLISSEMENT = { duration: 380, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' };
  // Photographie la position verticale de chaque bloc du formulaire (repéré par son id, ou sa classe)
  const cleBloc = (bloc) => bloc.id || bloc.className;
  const photographier = () => new Map([...formulaire.children].map((bloc) => [cleBloc(bloc), bloc.getBoundingClientRect().top]));
  // Après le changement : chaque bloc déplacé glisse depuis son ancienne position
  const glisserDepuis = (photo) => {
    if (lent()) return;
    for (const bloc of formulaire.children) {
      const avant = photo.get(cleBloc(bloc));
      if (avant === undefined || bloc.hidden || getComputedStyle(bloc).position === 'absolute') continue;
      const ecart = avant - bloc.getBoundingClientRect().top;
      if (Math.abs(ecart) > 0.5) bloc.animate([{ transform: `translateY(${ecart}px)` }, { transform: 'none' }], GLISSEMENT);
    }
  };
  // Remplit la ligne repliée avec la catégorie cochée ; faux si aucune n'est cochée
  const majResume = () => {
    const coche = formulaire.querySelector('input[name="categorie"]:checked');
    if (!coche) return false;
    const label = coche.nextElementSibling;
    resume.style.setProperty('--c', coche.parentElement.style.getPropertyValue('--c'));
    resume.setAttribute('aria-label', `${label.textContent.trim()} : changer de catégorie`);
    remplir(resume,
      // (icône redessinée, pas copiée : la copie pointerait vers les dégradés de la grille, cachée, donc invisibles)
      creer('span', { class: 'grille-cat__icone', 'aria-hidden': 'true' }, iconeCategorie(categories.find((c) => c.id === coche.value), 34)),
      creer('span', { class: 'categorie-choisie__nom' }, label.querySelector('.grille-cat__nom').textContent),
      creer('span', { class: 'categorie-choisie__changer' }, 'Changer', icone('M9 18l6-6-6-6')));
    return true;
  };
  // Replie la grille. La grille ne disparaît pas d'un coup : elle sort du flux (position absolue, à sa place)
  // et s'efface en se tassant un peu pendant que la ligne repliée apparaît et que tout le reste remonte.
  // (à appeler entre photographier() et glisserDepuis())
  const replier = (anime = true) => {
    const grille = formulaire.querySelector('#pastilles');
    if (grille.hidden || !majResume()) return;
    resume.hidden = false;
    if (!anime || lent()) { grille.hidden = true; return; }
    Object.assign(grille.style, { position: 'absolute', top: `${grille.offsetTop}px`, left: '0', right: '0', pointerEvents: 'none' });
    grille.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(0.96) translateY(-10px)' }],
      { duration: 220, easing: 'ease-in' }).finished.finally(() => {
      grille.hidden = true;
      grille.removeAttribute('style');
    });
    resume.animate([{ opacity: 0, transform: 'scale(0.97)' }, { opacity: 1, transform: 'none' }],
      { duration: 300, delay: 60, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' });
  };
  // Redéplie la grille : la ligne s'efface, la grille reprend sa place, ses cases arrivent en cascade
  const deplier = () => {
    const grille = formulaire.querySelector('#pastilles');
    const photo = photographier();
    resume.hidden = true;
    grille.hidden = false;
    glisserDepuis(photo);
    cascade(grille.querySelectorAll('.grille-cat__case'), 12);
  };
  resume.addEventListener('click', deplier);
  // Toucher la catégorie déjà choisie (après « Changer ») replie aussi la grille : aucun « change » n'est émis
  formulaire.addEventListener('click', (evenement) => {
    const label = evenement.target.closest('.grille-cat__case label');
    if (!label || !document.getElementById(label.htmlFor)?.checked) return;
    const photo = photographier();
    replier();
    glisserDepuis(photo);
  });
  replier(false); // catégorie déjà connue (modification, compte d'épargne) : la grille est repliée dès l'ouverture

  // Le ✓ de validation prend la couleur de la catégorie choisie (rose tant qu'aucune n'est choisie)
  const majCouleurValider = () => {
    const caseChoisie = formulaire.querySelector('input[name="categorie"]:checked')?.closest('.grille-cat__case');
    const couleur = caseChoisie?.style.getPropertyValue('--c').trim();
    const coche = document.getElementById('feuille-valider');
    if (couleur) coche.style.setProperty('--couleur-valider', couleur);
    else coche.style.removeProperty('--couleur-valider');
  };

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
    // Type ou catégorie : des blocs changent de hauteur ; on note leurs positions pour qu'ils glissent (FLIP)
    const photo = name === 'type' || name === 'categorie' ? photographier() : null;
    if (name === 'type') {
      selecteurType.dataset.type = value; // le curseur change de couleur en glissant
      placerCurseurSegment(selecteurType);
      const grille = creerPastilles(categories, value, categorieParDefaut(value));
      formulaire.querySelector('#pastilles').replaceWith(grille);
      resume.hidden = true;
      cascade(grille.querySelectorAll('.grille-cat__case'), 18); // les catégories de la nouvelle famille arrivent une à une
      replier(false); // famille avec un compte par défaut (épargne) : directement repliée
      formulaire.querySelector('#sous-pastilles').replaceWith(creerSousPastilles(categories, null, '', value));
      formulaire.querySelector('#pastilles').previousElementSibling.textContent = value === 'epargne' ? 'Compte' : 'Catégorie';
      selecteurSens.hidden = value !== 'epargne';
      formulaire.querySelector('.options__epargne').hidden = value !== 'depense';
    }
    if (name === 'type' || name === 'sens') {
      boutonValider.textContent = libelleBouton(modification, typeSaisi(formulaire));
      document.getElementById('feuille-titre').textContent = titreFeuille(modification, typeSaisi(formulaire));
        }
    if (name === 'categorie') {
      // Nouvelle catégorie : ses propres sous-catégories apparaissent (en glissant depuis le haut)
      // L'icône choisie rebondit ; les sous-catégories arrivent une à une, de la gauche
      rebondir(evenement.target.parentElement.querySelector('.grille-cat__icone'), 1.22);
      const sousPastilles = creerSousPastilles(categories, value, '', typeDeCategorie(typeSaisi(formulaire)));
      formulaire.querySelector('#sous-pastilles').replaceWith(sousPastilles);
      cascade(sousPastilles.querySelector('.puces')?.children ?? [], 40, -16);
      replier(); // la grille se replie dans le même mouvement (on voit encore le choix rebondir en s'effaçant)
    }
    if (name === 'sousCategorie') rebondir(evenement.target.nextElementSibling, 1.1);
    majFrais(); // après le remplacement éventuel des pastilles
    if (name === 'type' || name === 'categorie') majCouleurValider();
    if (photo) glisserDepuis(photo); // un seul mouvement pour tout ce qui s'est déplacé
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
      // La zone fautive secoue la tête : le montant, ou la grille des catégories
      secouer(resultat.champ === 'champ-montant' ? formulaire.querySelector('.montant-saisie') : formulaire.querySelector('#pastilles'),
        resultat.champ === 'champ-montant' ? 12 : 10);
      return;
    }
    boutonValider.disabled = true; // évite un double enregistrement en cas de double appui
    const reussi = await surValider(resultat.valeurs);
    boutonValider.disabled = false;
    if (reussi !== false) {
      // Le ✓ devient vert et rebondit, puis la feuille redescend
      const coche = document.getElementById('feuille-valider');
      coche.classList.add('valide');
      rebondir(coche, 1.3);
      setTimeout(fermerFeuille, 260);
    }
  });

  formulaire.querySelector('[data-action="supprimer"]')?.addEventListener('click', () => surSupprimer());

  // Le titre reste lu par les lecteurs d'écran ; à l'écran, les onglets Dépense / Revenu / Épargne en tiennent lieu
  ouvrirFeuille(titreFeuille(modification, initial.type), formulaire, { classe: 'feuille--transaction', valider: true });
  placerCurseurSegment(selecteurType, false);
  majCouleurValider();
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
