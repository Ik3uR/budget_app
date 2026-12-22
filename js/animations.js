// Animations « vivantes » de l'interface : l'app réagit à chaque geste.
//
// Deux outils :
//  - un RESSORT physique : on simule un ressort (raideur + amortissement) image par image, puis on fait
//    jouer ces positions par le navigateur avec l'API Web Animations (element.animate). Le mouvement
//    dépasse un peu sa cible et revient, comme un objet réel ;
//  - la classe « presse », posée pendant l'appui : le CSS (section 24.7) enfonce l'élément, et le relâche
//    avec un petit rebond.
// On n'anime que transform et opacity : le navigateur les confie à la carte graphique, c'est fluide
// et ça ne coûte presque rien en batterie.
// Si le téléphone demande de réduire les animations (Réglages > Accessibilité), tout devient instantané.

const mouvementReduit = window.matchMedia('(prefers-reduced-motion: reduce)');

// Positions successives d'un ressort qui part de « de » pour aller à « a » (60 images par seconde).
// raideur : plus elle est grande, plus le ressort est rapide ; amorti : plus il est grand, moins il rebondit.
export function ressort(de, a, { raideur = 260, amorti = 24, vitesse = 0 } = {}) {
  const positions = [];
  const ecart = Math.abs(a - de) || 1;
  let x = de;
  let v = vitesse;
  for (let i = 0; i < 240; i++) { // 4 secondes au maximum
    const acceleration = -raideur * (x - a) - amorti * v; // loi de Hooke + frottement
    v += acceleration / 60;
    x += v / 60;
    positions.push(x);
    // Arrêt quand le ressort est presque immobile, presque à sa place
    if (Math.abs(x - a) / ecart < 0.002 && Math.abs(v) / ecart < 0.02) break;
  }
  positions.push(a);
  return positions;
}

// Fait jouer un ressort sur un élément. versStyle(valeur) donne le style de chaque image,
// ex. (x) => ({ transform: `translateX(${x}px)` }). L'élément garde le style final.
export function animerRessort(element, de, a, versStyle, options) {
  Object.assign(element.style, versStyle(a));
  if (mouvementReduit.matches || typeof element.animate !== 'function') return null;
  const positions = ressort(de, a, options);
  return element.animate(positions.map(versStyle), { duration: (positions.length * 1000) / 60, easing: 'linear' });
}

/* ===================== Appui : ce qu'on touche s'enfonce ===================== */

// Éléments qui réagissent au toucher
const TOUCHABLES = 'button, .vitrine, label.recherche';
let enfonce = null;

function relacher() {
  enfonce?.classList.remove('presse');
  enfonce = null;
}

// Pose la classe « presse » le temps de l'appui. Si le doigt part en défilement, on relâche tout de suite
// (sinon toute la liste resterait enfoncée pendant qu'on la fait défiler).
export function brancherAppuis() {
  document.addEventListener('pointerdown', (evenement) => {
    const element = evenement.target.closest(TOUCHABLES);
    // Les onglets ont leur propre animation (la goutte) ; un bouton désactivé ne réagit pas
    if (!element || element.disabled || element.closest('.onglets')) return;
    enfonce = element;
    element.classList.add('presse');
  }, true);
  for (const fin of ['pointerup', 'pointercancel']) document.addEventListener(fin, relacher, true);
  document.addEventListener('scroll', relacher, { passive: true, capture: true });
}

/* ===================== La goutte de la barre d'onglets ===================== */

let positionGoutte = null; // position actuelle (en px), null avant le premier affichage

// Place la goutte de verre derrière l'onglet actif. La première fois, elle est posée directement ;
// ensuite elle glisse avec un ressort et s'étire selon sa vitesse, comme une goutte d'eau.
export function placerGoutte() {
  const goutte = document.querySelector('.onglets__goutte');
  const actif = document.querySelector('.onglet[aria-current="page"]');
  if (!goutte) return;
  // Sur Réglages, aucun onglet n'est actif : la goutte s'efface
  goutte.style.opacity = actif ? '1' : '0';
  if (!actif) return;
  const cible = actif.offsetLeft;
  const depart = positionGoutte;
  positionGoutte = cible;
  if (depart === null || depart === cible) {
    goutte.style.transform = `translateX(${cible}px)`;
    return;
  }
  const positions = ressort(depart, cible, { raideur: 320, amorti: 26 });
  const etirement = (x, i) => {
    const vitesse = Math.abs(x - (positions[i - 1] ?? x)) * 60; // en px par seconde
    return `scale(${1 + Math.min(0.35, vitesse / 2500)}, ${1 - Math.min(0.15, vitesse / 6000)})`;
  };
  goutte.style.transform = `translateX(${cible}px)`;
  if (mouvementReduit.matches) return;
  goutte.animate(positions.map((x, i) => ({ transform: `translateX(${x}px) ${etirement(x, i)}` })),
    { duration: (positions.length * 1000) / 60, easing: 'linear' });
  // L'icône du nouvel onglet fait un petit saut
  actif.querySelector('svg')?.animate([
    { transform: 'none' },
    { transform: 'translateY(-5px) scale(1.14)', offset: 0.35 },
    { transform: 'translateY(1px) scale(0.95)', offset: 0.7 },
    { transform: 'none' },
  ], { duration: 480, easing: 'ease-out' });
}

// Si la largeur de l'écran change (rotation), la goutte se recale sans animation
window.addEventListener('resize', () => {
  positionGoutte = null;
  placerGoutte();
});

/* ===================== Illustrations qui s'inclinent sous le doigt ===================== */

// Pendant l'appui sur une illustration, elle penche vers le doigt (effet 3D) et un reflet suit le doigt.
// Au relâchement, elle revient à plat avec un rebond (transition « ressort » du CSS, section 24.9).
function incliner(zone, x, y) {
  const dessin = zone.querySelector('svg');
  const cadre = zone.getBoundingClientRect();
  const nx = ((x - cadre.left) / cadre.width) * 2 - 1; // -1 (gauche) à 1 (droite)
  const ny = ((y - cadre.top) / cadre.height) * 2 - 1; // -1 (haut) à 1 (bas)
  zone.classList.add('carte__image--penchee');
  dessin.style.transform = `perspective(700px) rotateY(${nx * 14}deg) rotateX(${-ny * 11}deg) scale(1.04)`;
  zone.style.setProperty('--reflet-x', `${(nx + 1) * 50}%`);
  zone.style.setProperty('--reflet-y', `${(ny + 1) * 50}%`);
}

function redresser(zone) {
  zone.classList.remove('carte__image--penchee');
  const dessin = zone.querySelector('svg');
  if (dessin) dessin.style.transform = '';
}

export function brancherInclinaison() {
  if (mouvementReduit.matches) return;
  let zone = null;
  document.addEventListener('pointerdown', (evenement) => {
    zone = evenement.target.closest('.carte__image');
    if (zone) incliner(zone, evenement.clientX, evenement.clientY);
  });
  document.addEventListener('pointermove', (evenement) => {
    if (zone) incliner(zone, evenement.clientX, evenement.clientY);
  });
  const fin = () => {
    if (zone) redresser(zone);
    zone = null;
  };
  for (const evenement of ['pointerup', 'pointercancel']) document.addEventListener(evenement, fin);
  // Le doigt part en défilement : on redresse tout de suite
  document.addEventListener('scroll', fin, { passive: true, capture: true });
}

/* ===================== Glisser la carte du solde pour changer de mois ===================== */

// La carte suit le doigt à l'horizontale (avec un peu de résistance). Au-delà de 70 px, on change de mois :
// la nouvelle carte arrive du côté opposé avec un ressort. Sinon, la carte revient en place.
// changer(sens) : sens = 1 (mois suivant, glissé vers la gauche) ou -1 (mois précédent)
export function brancherGlisserMois(changer) {
  let geste = null;
  document.addEventListener('pointerdown', (evenement) => {
    const carte = evenement.target.closest('.vitrine');
    if (!carte || evenement.target.closest('button')) return;
    geste = { carte, x0: evenement.clientX, y0: evenement.clientY, horizontal: null, dx: 0 };
  });
  document.addEventListener('pointermove', (evenement) => {
    if (!geste) return;
    const dx = evenement.clientX - geste.x0;
    const dy = evenement.clientY - geste.y0;
    // On décide une seule fois si le geste est horizontal (changer de mois) ou vertical (défiler la page)
    if (geste.horizontal === null && Math.hypot(dx, dy) > 10) geste.horizontal = Math.abs(dx) > Math.abs(dy) * 1.2;
    if (!geste.horizontal) return;
    geste.dx = dx;
    geste.carte.style.transition = 'none';
    geste.carte.style.transform = `translateX(${dx * 0.6}px) rotate(${dx * 0.012}deg)`;
  });
  const fin = () => {
    if (!geste) return;
    const { carte, dx, horizontal } = geste;
    geste = null;
    if (!horizontal) return;
    carte.style.transition = '';
    if (Math.abs(dx) > 70) {
      const sens = dx < 0 ? 1 : -1;
      changer(sens);
      // L'écran a été redessiné : la nouvelle carte du solde arrive du côté d'où vient le doigt
      const nouvelle = document.querySelector('.vitrine');
      if (nouvelle) animerRessort(nouvelle, sens * 110, 0, (x) => ({ transform: `translateX(${x}px) rotate(${x * 0.012}deg)` }), { raideur: 220, amorti: 22 });
    } else {
      animerRessort(carte, dx * 0.6, 0, (x) => ({ transform: `translateX(${x}px) rotate(${x * 0.012}deg)` }));
    }
    // Ce geste ne doit pas compter comme un toucher (il ouvrirait ce qui est sous le doigt)
    // (sur iPhone, un glissé ne produit en général pas de clic : on retire le blocage peu après)
    if (Math.abs(dx) > 10) {
      const bloquer = (e) => e.stopPropagation();
      document.addEventListener('click', bloquer, { capture: true, once: true });
      setTimeout(() => document.removeEventListener('click', bloquer, { capture: true }), 350);
    }
  };
  document.addEventListener('pointerup', fin);
  document.addEventListener('pointercancel', fin);
}

/* ===================== Curseurs des puces et des sélecteurs ===================== */

// Place le « curseur » (la pastille noire) derrière la puce choisie de chaque rangée, et le curseur blanc
// derrière l'option choisie des sélecteurs. anime : le curseur glisse depuis sa place précédente (ressort).
// La rangée défile pour montrer la puce choisie.
const dernierCurseur = new Map(); // dernière position de chaque rangée (par classe), pour glisser de là
export function placerCurseurs(conteneur, anime = true) {
  for (const rangee of conteneur.querySelectorAll('.puces--curseur, .segmente--curseur')) {
    const curseur = rangee.querySelector('.puces__curseur, .segmente__curseur');
    const choisie = rangee.querySelector('[aria-pressed="true"], [aria-checked="true"]');
    if (!curseur) continue;
    if (!choisie) { curseur.style.opacity = '0'; continue; }
    const cible = { x: choisie.offsetLeft, y: choisie.offsetTop, l: choisie.offsetWidth, h: choisie.offsetHeight };
    Object.assign(curseur.style, { opacity: '1', left: '0', top: `${cible.y}px`, width: `${cible.l}px`, height: `${cible.h}px`, transform: `translateX(${cible.x}px)` });
    const cle = `${conteneur.id}|${rangee.className}`;
    const avant = dernierCurseur.get(cle);
    dernierCurseur.set(cle, cible);
    if (anime && avant && avant.x !== cible.x) {
      animerRessort(curseur, avant.x, cible.x, (x) => ({ transform: `translateX(${x}px)` }), { raideur: 260, amorti: 24 });
    }
    // La puce choisie au centre de la rangée (sans bouger la page)
    if (rangee.classList.contains('puces')) {
      rangee.scrollTo({ left: cible.x - (rangee.clientWidth - cible.l) / 2, behavior: anime && avant ? 'smooth' : 'auto' });
    }
  }
}

/* ===================== Barres qui se remplissent ===================== */

// Les jauges et barres (data-largeur = 0 à 100) partent de 0 et se remplissent, l'une après l'autre
export function animerBarres(conteneur) {
  const barres = [...conteneur.querySelectorAll('[data-largeur]')];
  if (mouvementReduit.matches) {
    for (const i of barres) i.style.width = `${i.dataset.largeur}%`;
    return;
  }
  barres.forEach((i, n) => {
    i.style.transition = 'none';
    i.style.width = '0';
    requestAnimationFrame(() => requestAnimationFrame(() => {
      i.style.transition = `width 0.9s cubic-bezier(0.22, 1, 0.36, 1) ${0.15 + Math.min(n, 10) * 0.06}s`;
      i.style.width = `${i.dataset.largeur}%`;
    }));
  });
}

// À l'ouverture d'une feuille de détail : les barres se remplissent et la grande icône rebondit
export function animerFeuille(corps) {
  animerBarres(corps);
  const icone = corps.querySelector('.apercu__icone');
  if (icone && !mouvementReduit.matches) {
    icone.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.15) rotate(-5deg)', offset: 0.35 }, { transform: 'scale(0.94)', offset: 0.7 }, { transform: 'scale(1)' }],
      { duration: 480, delay: 200, easing: 'ease-out' });
  }
  // Une jauge dépassée tremble une fois remplie
  const depasse = corps.querySelector('.jauge-m--depasse');
  if (depasse && !mouvementReduit.matches) {
    setTimeout(() => depasse.animate([0, -5, 4.5, -3.5, 2.2, -1, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 420, easing: 'ease-out' }), 1200);
  }
}
