// Composants d'interface génériques : création d'éléments, feuille modale, confirmation, toast.
// Ce fichier ne connaît pas les données métier : il fournit des briques aux autres modules.

import { animerOuvertureFeuille, animerFermetureFeuille, animerRessort, relacherAppui, placerFondFeuille, ressortFondFeuille, libererFondFeuille, placerVoile, animerVoile, oublierVoile } from './animations.js';

const mouvementReduit = window.matchMedia('(prefers-reduced-motion: reduce)');
import { iconeDeCategorie, iconePourEmoji, couleurIcone } from './icones.js';

/**
 * Crée un élément HTML en une ligne.
 * Les textes passent par des nœuds texte (jamais innerHTML) : un nom de catégorie
 * ou une note contenant « <script> » s'affiche tel quel, sans être exécuté (protection XSS).
 * Exemple : creer('p', { class: 'aide' }, 'Bonjour')
 */
export function creer(balise, attributs = {}, ...enfants) {
  const element = document.createElement(balise);
  for (const [nom, valeur] of Object.entries(attributs)) {
    if (valeur === null || valeur === undefined || valeur === false) continue;
    if (nom === 'class') element.className = valeur;
    else if (nom === 'style') element.style.cssText = valeur;
    else if (nom.startsWith('on') && typeof valeur === 'function') element.addEventListener(nom.slice(2), valeur);
    else if (valeur === true) element.setAttribute(nom, '');
    else element.setAttribute(nom, valeur);
  }
  ajouterEnfants(element, enfants);
  return element;
}

// Ajoute des enfants (éléments, textes, tableaux) à un élément, en ignorant null/false
function ajouterEnfants(parent, enfants) {
  for (const enfant of enfants.flat(Infinity)) {
    if (enfant === null || enfant === undefined || enfant === false) continue;
    parent.append(enfant instanceof Node ? enfant : document.createTextNode(String(enfant)));
  }
}

// Remplace tout le contenu d'un élément
export function remplir(element, ...enfants) {
  element.replaceChildren();
  ajouterEnfants(element, enfants);
}

// Crée une icône SVG à partir d'un ou plusieurs tracés « d »
export function icone(...traces) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  for (const d of traces) {
    const chemin = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    chemin.setAttribute('d', d);
    svg.append(chemin);
  }
  return svg;
}

// Couleur d'une catégorie : celle de son icône dessinée si elle en a une, sinon sa teinte (1 à 8)
export function couleurCategorie(categorie) {
  return couleurIcone(iconePourEmoji(categorie?.emoji)) ?? `var(--serie-${categorie?.couleur ?? 8})`;
}

// Petite icône d'une catégorie (dessinée en « pâte douce », ou son emoji), à mettre devant un nom
export function iconeCategorie(categorie, taille = 22) {
  const element = iconeDeCategorie(categorie, taille);
  element.classList.add('objet--petit');
  return element;
}

// Carré arrondi avec l'icône d'une catégorie, posée sur un halo de sa couleur
export function badgeCategorie(categorie) {
  return creer(
    'span',
    { class: 'badge', style: `--couleur: ${couleurCategorie(categorie)}`, 'aria-hidden': 'true' },
    iconeDeCategorie(categorie, 30),
  );
}

// Bloc « état vide » : icône, titre et explication
export function etatVide(emoji, titre, texte) {
  return creer(
    'div',
    { class: 'etat-vide' },
    creer('div', { class: 'etat-vide__icone', 'aria-hidden': 'true' }, emoji),
    creer('p', { class: 'etat-vide__titre' }, titre),
    texte && creer('p', {}, texte),
  );
}

/* ===================== Toast ===================== */

let minuteurToast = null;

/**
 * Affiche un court message en bas de l'écran.
 * Options : coche (pastille avec une coche), icone ('coche', 'corbeille' ou 'alerte'),
 * action ({ libelle, surClic } : ex. « Annuler »).
 * Avec une action, le message reste plus longtemps (5 s) pour laisser le temps de toucher le bouton.
 */
export function afficherToast(message, { coche = false, action = null, icone: nomIcone = null } = {}) {
  const toast = document.getElementById('toast');
  // Une capsule de verre en bas de l'écran (comme dans la maquette) : une pastille ronde rose avec une icône,
  // le message, et éventuellement « Annuler ». Elle monte sur un ressort, son icône rebondit.
  const ICONES_TOAST = {
    coche: 'M5 12.5l4.5 4.5L19 7.5',
    corbeille: 'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6',
    alerte: 'M12 8v5M12 16.5h.01',
  };
  const pastille = creer('span', { class: 'toast__icone', 'aria-hidden': 'true' }, icone(ICONES_TOAST[nomIcone ?? (coche ? 'coche' : 'alerte')]));
  const masquer = () => {
    if (!toast.classList.contains('toast--visible')) return;
    toast.classList.remove('toast--visible');
    if (!mouvementReduit.matches) {
      toast.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(140px)', opacity: 0 }], { duration: 220, easing: 'ease-in' });
    }
  };
  const bouton = action && creer('button', {
    type: 'button',
    class: 'toast__action',
    onclick: () => {
      clearTimeout(minuteurToast);
      masquer();
      action.surClic();
    },
  }, action.libelle);
  remplir(toast, pastille, creer('b', {}, message), bouton);
  toast.classList.add('toast--visible');
  animerRessort(toast, 140, 0, (y) => ({ transform: `translateY(${y}px)` }), { raideur: 300, amorti: 24 });
  if (!mouvementReduit.matches) {
    pastille.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35) rotate(-5deg)', offset: 0.35 }, { transform: 'scale(0.94)', offset: 0.7 }, { transform: 'scale(1)' }], { duration: 480, delay: 120, easing: 'ease-out' });
  }
  clearTimeout(minuteurToast);
  minuteurToast = setTimeout(masquer, action ? 5000 : 3800);
}

/* ===================== Feuille modale (bottom sheet) ===================== */

const feuille = document.getElementById('feuille');

// Ouvre la feuille avec un titre et un contenu ; renvoie le corps de la feuille.
// classe (facultatif) : variante d'affichage de la feuille, retirée à la fermeture
// valider (facultatif) : affiche le bouton rond ✓ en haut à droite, qui envoie le formulaire de la feuille
export function ouvrirFeuille(titre, contenu, { classe = null, valider = false } = {}) {
  document.getElementById('feuille-titre').textContent = titre;
  document.getElementById('feuille-valider').hidden = !valider;
  document.getElementById('feuille-valider').classList.remove('valide');
  document.getElementById('feuille-valider').style.removeProperty('--couleur-valider'); // la saisie la redonne
  feuille.className = classe ? `feuille ${classe}` : 'feuille';
  const corps = document.getElementById('feuille-corps');
  remplir(corps, contenu);
  corps.scrollTop = 0;
  // Une feuille en train de redescendre (ex. on valide un plafond depuis la feuille d'une catégorie,
  // qui se rouvre aussitôt) : on annule sa descente et elle reprend sa place
  if (enFermeture) {
    jetonFermeture++;
    enFermeture = false;
    feuille.getAnimations().forEach((animation) => animation.cancel());
    libererFondFeuille(); // l'app, qui reprenait sa taille, recule de nouveau (transition CSS)
    oublierVoile(feuille);
    document.body.classList.add('feuille-ouverte');
  }
  if (!feuille.open) {
    feuille.showModal();
    animerOuvertureFeuille(feuille); // elle monte sur un ressort, l'app recule derrière
  }
  // On place le focus sur le champ marqué autofocus ; s'il est pré-rempli, on sélectionne
  // son contenu pour que la première frappe remplace la valeur au lieu de s'y ajouter
  const champ = corps.querySelector('[autofocus]');
  champ?.focus();
  if (champ?.value) champ.select();
  return corps;
}

// Ferme la feuille
// Ferme la feuille : elle redescend d'abord (depuisY : là où le doigt l'a laissée), puis se ferme vraiment
let enFermeture = false;
let jetonFermeture = 0; // change si la feuille est rouverte pendant sa descente : la fermeture prévue est alors oubliée
export function fermerFeuille(depuisY = 0) {
  if (!feuille.open || enFermeture) return;
  enFermeture = true;
  const jeton = ++jetonFermeture;
  animerFermetureFeuille(feuille, () => {
    if (jeton !== jetonFermeture) return;
    enFermeture = false;
    if (feuille.open) feuille.close();
  }, depuisY);
}

// Fond figé tant qu'une feuille est ouverte.
// Sur iPhone, un glissement vertical sur la feuille, quand elle n'a rien à faire défiler (ou qu'elle est
// déjà tout en haut / tout en bas), « traverse » la feuille et fait défiler la page derrière.
// On regarde donc chaque mouvement du doigt : si un élément de la feuille peut encore défiler dans ce
// sens-là (son contenu, une rangée de puces à l'horizontale…), on le laisse faire ; sinon on bloque le geste.
let dernierToucher = null;
let feuilleTiree = false; // vrai pendant qu'on tire la feuille vers le bas (voir brancherGlissementFeuille)
document.addEventListener('touchstart', (evenement) => {
  const t = evenement.touches[0];
  dernierToucher = { x: t.clientX, y: t.clientY };
}, { passive: true });
document.addEventListener('touchmove', (evenement) => {
  const ouverte = feuille.open || dialogue.open;
  if (!ouverte || !dernierToucher) return;
  // Deux doigts ou plus (glisser, pincer) : rien à faire défiler dans la feuille, on bloque tout
  if (evenement.touches.length > 1) { if (evenement.cancelable) evenement.preventDefault(); return; }
  // Pendant qu'on tire la feuille, rien ne défile : sinon Safari reprend le geste (le contenu défile)
  // dès que le doigt remonte un peu, et la feuille est lâchée d'un coup
  if (feuilleTiree) { if (evenement.cancelable) evenement.preventDefault(); return; }
  const t = evenement.touches[0];
  const dx = t.clientX - dernierToucher.x; // > 0 : le doigt va vers la droite
  const dy = t.clientY - dernierToucher.y; // > 0 : le doigt descend (le contenu remonte vers son début)
  dernierToucher = { x: t.clientX, y: t.clientY };
  if (peutDefiler(evenement.target, dx, dy)) return;
  if (evenement.cancelable) evenement.preventDefault();
}, { passive: false });

// Un élément entre le doigt et la feuille peut-il encore défiler dans le sens du geste ?
function peutDefiler(cible, dx, dy) {
  if (cible.closest?.('input[type="range"]')) return true; // un curseur se règle au doigt
  const horizontal = Math.abs(dx) > Math.abs(dy);
  for (let el = cible; el && el.tagName !== 'DIALOG'; el = el.parentElement) { // on s'arrête au bord de la feuille
    const style = getComputedStyle(el);
    if (horizontal) {
      if (/(auto|scroll)/.test(style.overflowX) && el.scrollWidth > el.clientWidth + 1) {
        if (dx > 0 ? el.scrollLeft > 0 : el.scrollLeft + el.clientWidth < el.scrollWidth - 1) return true;
      }
    } else if (/(auto|scroll)/.test(style.overflowY) && el.scrollHeight > el.clientHeight + 1) {
      if (dy > 0 ? el.scrollTop > 0 : el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
    }
  }
  // Rien ne peut défiler dans ce sens : on bloque, à la verticale comme à l'horizontale
  // (sinon, sur iPhone, la feuille et la page derrière se décalent sur le côté)
  return false;
}

// Le ✓ de l'en-tête envoie le formulaire de la feuille (comme son bouton principal)
document.getElementById('feuille-valider').addEventListener('click', () => {
  document.getElementById('feuille-corps').querySelector('form')?.requestSubmit();
});

// Fermeture au clic sur le bouton ✕ ou sur le fond assombri (le clic arrive alors sur <dialog> lui-même)
feuille.addEventListener('click', (evenement) => {
  if (evenement.target === feuille || evenement.target.closest('[data-fermer]')) fermerFeuille();
});

// Vide la feuille une fois fermée (libère les écouteurs du formulaire)
feuille.addEventListener('close', () => {
  document.getElementById('feuille-corps').replaceChildren();
  feuille.style.transform = '';
  feuille.classList.remove('feuille--relache');
  document.body.classList.remove('feuille-ouverte'); // (fermée avec la touche Échap, par exemple)
  libererFondFeuille(); // et l'app reprend sa taille, même si on l'avait déplacée en tirant la feuille
  oublierVoile(feuille); // le voile retrouve son opacité normale pour la prochaine ouverture
});

// Fermeture en faisant glisser la feuille vers le bas (depuis la poignée, l'en-tête ou la grande icône,
// ou depuis le contenu quand il est déjà tout en haut : on tire alors la feuille au lieu de la faire défiler).
// Elle suit le doigt ; vers le haut, elle résiste (elle ne monte que d'un cinquième du geste).
// Lâchée assez bas (130 px) ou lancée vite vers le bas : elle se ferme. Sinon elle revient sur un ressort.
// Pointer Events : un seul code pour le doigt, la souris et le stylet.
function brancherGlissementFeuille() {
  let geste = null;
  let ignorerClicJusqua = 0; // après un glissé, le « clic » qui suit le lâcher ne doit rien déclencher
  const corps = document.getElementById('feuille-corps');
  feuille.addEventListener('pointerdown', (evenement) => {
    if (evenement.pointerType === 'mouse' && evenement.button !== 0) return;
    const parLeHaut = evenement.target.closest('.feuille__poignee, .feuille__entete, .apercu');
    const parLeContenu = !parLeHaut && corps.contains(evenement.target);
    if (!parLeHaut && !parLeContenu) return;
    if (parLeHaut && evenement.target.closest('button, input')) return; // les boutons ✕ et ✓ gardent leur clic normal
    if (evenement.target.closest('input:not([readonly]), textarea, select')) return; // on écrit dans un champ
    geste = { x0: evenement.clientX, y0: evenement.clientY, dy: 0, y: 0, actif: false, id: evenement.pointerId, parLeContenu, echantillons: [{ y: evenement.clientY, t: evenement.timeStamp }], image: 0 };
  });
  feuille.addEventListener('pointermove', (evenement) => {
    if (!geste || evenement.pointerId !== geste.id) return;
    geste.dy = evenement.clientY - geste.y0;
    const dx = evenement.clientX - geste.x0;
    if (!geste.actif && Math.abs(geste.dy) < 6 && Math.abs(dx) < 6) return;
    if (!geste.actif) {
      // Depuis le contenu : seulement un geste vers le bas, plutôt vertical, avec le contenu déjà tout en haut.
      // Sinon c'est un défilement normal (ou un geste sur une rangée de puces) : on n'y touche pas.
      if (geste.parLeContenu && !(geste.dy > 0 && geste.dy > Math.abs(dx) && corps.scrollTop <= 0)) { geste = null; return; }
      if (Math.abs(geste.dy) < 6) return;
      geste.actif = true;
      feuilleTiree = true;
      feuille.setPointerCapture(evenement.pointerId);
      relacherAppui(); // la touche ou la case sous le doigt ne reste pas enfoncée
      // Un ressort encore en cours (la montée de la feuille, ou son retour en place) imposerait sa position
      // et la feuille ne suivrait plus le doigt : on l'arrête et on repart de là où elle est à l'écran
      const position = new DOMMatrix(getComputedStyle(feuille).transform).m42;
      feuille.getAnimations().forEach((animation) => animation.cancel());
      // (on garde le point de départ du doigt : les premiers pixels, avant que le geste soit reconnu, comptent)
      geste.y0 -= position;
      geste.dy += position;
    }
    // Vitesse sur les derniers instants du geste (pas depuis le début) : un petit coup sec final compte
    const maintenant = evenement.timeStamp; // l'heure du mouvement lui-même, pas celle où on le traite
    geste.echantillons.push({ y: evenement.clientY, t: maintenant });
    while (geste.echantillons.length > 2 && maintenant - geste.echantillons[0].t > 100) geste.echantillons.shift();
    // Un seul dessin par image : on garde la dernière position et on l'applique au prochain rafraîchissement
    geste.y = geste.dy > 0 ? geste.dy : geste.dy * 0.2;
    if (!geste.image) {
      geste.image = requestAnimationFrame(() => {
        if (!geste) return;
        geste.image = 0;
        feuille.style.transform = `translateY(${geste.y}px)`;
        placerFondFeuille(geste.y, feuille.offsetHeight); // l'app derrière reprend sa taille au fil du doigt
        placerVoile(feuille, geste.y, feuille.offsetHeight); // et le voile sombre s'éclaircit
      });
    }
  });
  const fin = (evenement) => {
    if (!geste || evenement.pointerId !== geste.id) return;
    const { dy, y, actif, echantillons, image } = geste;
    geste = null;
    feuilleTiree = false;
    if (image) cancelAnimationFrame(image);
    if (!actif) return;
    ignorerClicJusqua = performance.now() + 400;
    feuille.style.transform = `translateY(${y}px)`; // la dernière position, même si son image n'a pas été dessinée
    placerFondFeuille(y, feuille.offsetHeight);
    // Le lâcher compte aussi : un doigt resté immobile avant de se lever n'a plus d'élan
    echantillons.push({ y: evenement.clientY, t: evenement.timeStamp });
    while (echantillons.length > 2 && evenement.timeStamp - echantillons[0].t > 100) echantillons.shift();
    const premier = echantillons[0];
    const dernier = echantillons[echantillons.length - 1];
    const vitesse = premier && dernier && dernier.t > premier.t ? (dernier.y - premier.y) / (dernier.t - premier.t) : 0; // px par ms
    if ((dy > 130 && vitesse > -0.2) || vitesse > 0.5) fermerFeuille(Math.max(0, y));
    else {
      const ressort = { raideur: 340, amorti: 26 };
      animerRessort(feuille, y, 0, (v) => ({ transform: `translateY(${v}px)` }), ressort);
      ressortFondFeuille(y, feuille.offsetHeight, ressort); // l'app recule avec elle, sur le même ressort
      animerVoile(feuille, 1, { duration: 300, easing: 'ease-out' }); // et le voile redevient sombre
    }
  };
  feuille.addEventListener('pointerup', fin);
  feuille.addEventListener('pointercancel', fin);
  // Le clic qui suit un glissé (sur une touche du pavé, une catégorie, le fond…) est avalé
  feuille.addEventListener('click', (evenement) => {
    if (performance.now() < ignorerClicJusqua) { evenement.stopPropagation(); evenement.preventDefault(); }
  }, true);
}
brancherGlissementFeuille();

/* ===================== Confirmation (remplace confirm()) ===================== */

const dialogue = document.getElementById('dialogue');

/* ===================== Page derrière épinglée tant qu'une feuille ou une confirmation est ouverte ===================== */
// Méthode la plus sûre sur iPhone : le <body> passe en position: fixed, décalé vers le haut d'autant
// qu'on avait défilé (top: -y). Visuellement rien ne bouge, mais la page n'a plus rien à faire défiler :
// ni au doigt, ni à deux doigts, ni sur sa lancée, ni par rebond. À la fermeture, on la remet en place
// et on redéfile exactement au même endroit.
// Un MutationObserver suit l'attribut open de la feuille et de la confirmation : le verrou suit donc toutes
// les façons d'ouvrir ou de fermer. La feuille ne perd « open » qu'une fois tout en bas : la page n'est
// remise en place qu'après la descente (la remettre pendant coûterait une image et ferait saccader).
let verrou = null; // { x, y } : la position de défilement à rétablir, ou null si la page est libre
function majVerrou() {
  const doitVerrouiller = feuille.open || dialogue.open;
  const corpsPage = document.body;
  if (doitVerrouiller && !verrou) {
    verrou = { x: window.scrollX, y: window.scrollY };
    corpsPage.dataset.verrou = '';
    Object.assign(corpsPage.style, { position: 'fixed', top: `${-verrou.y}px`, left: '0', right: '0' });
  } else if (!doitVerrouiller && verrou) {
    const { x, y } = verrou;
    verrou = null;
    for (const propriete of ['position', 'top', 'left', 'right']) corpsPage.style.removeProperty(propriete);
    delete corpsPage.dataset.verrou;
    // On force la mise en page puis on replace le défilement directement (scrollTop) : sur iPhone, scrollTo
    // pouvait n'être appliqué qu'à l'image suivante, et la page sautait d'un cran pendant une image
    void document.documentElement.offsetHeight;
    const defilement = document.scrollingElement || document.documentElement;
    defilement.scrollTop = y;
    defilement.scrollLeft = x;
  }
}
const observateurVerrou = new MutationObserver(majVerrou);
observateurVerrou.observe(feuille, { attributes: true, attributeFilter: ['open'] });
observateurVerrou.observe(dialogue, { attributes: true, attributeFilter: ['open'] });

/**
 * Affiche une boîte de confirmation et renvoie une Promise<boolean>.
 * Utilisation : if (await demanderConfirmation({ titre, message })) { ... }
 */
export function demanderConfirmation({ titre, message, libelleValider = 'Confirmer', libelleAnnuler = 'Annuler', danger = false, sansAnnuler = false }) {
  document.getElementById('dialogue-titre').textContent = titre;
  document.getElementById('dialogue-message').textContent = message;
  const boutonValider = document.getElementById('dialogue-valider');
  const boutonAnnuler = document.getElementById('dialogue-annuler');
  boutonValider.textContent = libelleValider;
  boutonAnnuler.textContent = libelleAnnuler;
  boutonValider.className = danger ? 'bouton bouton--danger' : 'bouton';
  boutonAnnuler.hidden = sansAnnuler;
  dialogue.classList.toggle('dialogue--simple', sansAnnuler);

  return new Promise((resoudre) => {
    // Une seule fonction de fin, appelée quel que soit le moyen de fermer
    const terminer = (reponse) => {
      boutonValider.removeEventListener('click', surValider);
      boutonAnnuler.removeEventListener('click', surAnnuler);
      dialogue.removeEventListener('close', surFermer);
      if (dialogue.open) dialogue.close();
      resoudre(reponse);
    };
    const surValider = () => terminer(true);
    const surAnnuler = () => terminer(false);
    const surFermer = () => terminer(false); // touche Échap
    boutonValider.addEventListener('click', surValider);
    boutonAnnuler.addEventListener('click', surAnnuler);
    dialogue.addEventListener('close', surFermer);
    dialogue.showModal();
    // Par sécurité, le focus va sur « Annuler » pour une action destructrice
    (danger && !sansAnnuler ? boutonAnnuler : boutonValider).focus();
  });
}

// Affiche une information avec un seul bouton « Compris » (remplace alert())
export function informer(titre, message) {
  return demanderConfirmation({ titre, message, libelleValider: 'Compris', sansAnnuler: true });
}

/* ===================== Ligne qu'on fait glisser (Historique) ===================== */

// Ligne ouverte (glissée à moitié, bouton « Supprimer » visible) : une seule à la fois
let ligneOuverte = null;
const LARGEUR_OUVERTE = 92; // px découverts quand la ligne reste ouverte

/**
 * Rend une ligne de l'historique « glissable » vers la gauche, comme dans Mail ou Messages :
 * - en glissant, un fond rouge apparaît avec une corbeille qui grossit ;
 * - lâchée après 50 px : la ligne reste ouverte, le bouton « Supprimer » est visible ;
 * - tirée au-delà de la moitié : le fond fonce, la corbeille rebondit, et au lâcher la ligne
 *   part à gauche, se replie, puis surGauche() supprime la transaction.
 * Le simple toucher garde son effet normal (ouvrir la modification).
 * Le geste ne démarre que s'il est franchement horizontal : le défilement vertical n'est pas gêné.
 */
export function rendreGlissable(ligne, { libelleGauche = 'Supprimer', surGauche }) {
  const contenu = ligne.firstElementChild;
  ligne.classList.add('glissable');
  const corbeille = icone('M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6');
  const fond = creer('button', { type: 'button', class: 'glissable__fond', tabindex: '-1', 'aria-hidden': 'true', onclick: () => supprimer() },
    corbeille, creer('span', {}, libelleGauche));
  ligne.prepend(fond);

  let geste = null; // { x, y, dx, horizontal } pendant le toucher
  let position = 0; // décalage actuel de la ligne (0 : fermée, -92 : ouverte)
  let aGlisse = false; // pour annuler le « clic » qui suit un glissement

  const poser = (x) => {
    position = x;
    contenu.style.transform = `translateX(${x}px)`;
    fond.style.opacity = x < -1 ? '1' : '0';
    const passe = -x > ligne.offsetWidth * 0.5;
    corbeille.style.transform = `scale(${0.7 + Math.min(1, -x / (ligne.offsetWidth * 0.5)) * 0.5})`;
    if (passe !== ligne.classList.contains('glissable--pret')) {
      ligne.classList.toggle('glissable--pret', passe);
      // Le seuil est franchi : la corbeille rebondit (on sent que lâcher va supprimer)
      if (passe) corbeille.animate([{ scale: '1' }, { scale: '1.3' }, { scale: '1' }], { duration: 320, easing: 'ease-out' });
    }
  };
  const allerA = (x) => {
    const depart = position;
    poser(x);
    corbeille.style.transform = '';
    animerRessort(contenu, depart, x, (v) => ({ transform: `translateX(${v}px)` }), { raideur: 300, amorti: 26 });
    if (x === 0) setTimeout(() => { if (position === 0) fond.style.opacity = '0'; }, 300);
  };
  const fermer = () => { allerA(0); if (ligneOuverte === fermer) ligneOuverte = null; };
  // Suppression : la ligne file à gauche, puis sa hauteur se replie, puis la transaction est supprimée
  const supprimer = async () => {
    if (ligneOuverte === fermer) ligneOuverte = null;
    if (!mouvementReduit.matches) {
      await contenu.animate([{ transform: `translateX(${position}px)` }, { transform: 'translateX(-110%)' }],
        { duration: 200, easing: 'ease-in', fill: 'forwards' }).finished;
      await ligne.animate([{ height: `${ligne.offsetHeight}px` }, { height: '0px' }],
        { duration: 240, easing: 'ease-in-out', fill: 'forwards' }).finished;
    }
    surGauche();
  };

  contenu.addEventListener('pointerdown', (evenement) => {
    if (evenement.pointerType === 'mouse' && evenement.button !== 0) return;
    // Toucher une autre ligne referme celle qui était ouverte
    if (ligneOuverte && ligneOuverte !== fermer) ligneOuverte();
    geste = { x: evenement.clientX, y: evenement.clientY, depart: position, horizontal: false };
    aGlisse = false;
  });
  contenu.addEventListener('pointermove', (evenement) => {
    if (!geste) return;
    const ecartX = evenement.clientX - geste.x;
    const ecartY = evenement.clientY - geste.y;
    if (!geste.horizontal) {
      // On attend 8 px de mouvement pour décider : horizontal → glissement, vertical → on laisse défiler
      if (Math.abs(ecartX) < 8 && Math.abs(ecartY) < 8) return;
      if (Math.abs(ecartX) < Math.abs(ecartY) * 1.2) { geste = null; return; }
      geste.horizontal = true;
      aGlisse = true;
      contenu.setPointerCapture(evenement.pointerId);
      relacherAppui();
    }
    let x = geste.depart + ecartX;
    if (x > 0) x *= 0.2; // vers la droite, la ligne résiste
    poser(x);
  });
  const fin = () => {
    if (!geste) return;
    const { horizontal } = geste;
    geste = null;
    if (!horizontal) return;
    ligne.classList.remove('glissable--pret');
    if (-position > ligne.offsetWidth * 0.5) supprimer();
    else if (position < -50) { allerA(-LARGEUR_OUVERTE); ligneOuverte = fermer; }
    else fermer();
  };
  contenu.addEventListener('pointerup', fin);
  contenu.addEventListener('pointercancel', fin);
  // Le navigateur envoie un « click » à la fin du geste : on l'ignore s'il y a eu glissement.
  // Toucher une ligne ouverte la referme (au lieu d'ouvrir la modification).
  contenu.addEventListener('click', (evenement) => {
    if (aGlisse || position !== 0) {
      evenement.stopImmediatePropagation();
      evenement.preventDefault();
      if (!aGlisse) fermer();
      aGlisse = false;
    }
  }, { capture: true });
  return ligne;
}
