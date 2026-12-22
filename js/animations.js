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
const TOUCHABLES = 'button, .carte--cliquable, .ligne-transaction, .ligne-budget';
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
