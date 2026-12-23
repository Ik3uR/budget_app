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
const TOUCHABLES = 'button, .produit, .vitrine, label.recherche';
let enfonce = null;

// (exportée : un geste qui démarre, comme glisser une ligne, relâche l'élément enfoncé)
export function relacherAppui() {
  relacher();
}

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

// La carte suit le doigt à l'horizontale (avec un peu de résistance). On change de mois si le doigt a parcouru
// plus de 60 px, ou s'il a été lancé vite (un petit coup sec de 25 px suffit) : la nouvelle carte arrive
// du côté opposé avec un ressort. Sinon, la carte revient en place.
// changer(sens) : sens = 1 (mois suivant, glissé vers la gauche) ou -1 (mois précédent)
export function brancherGlisserMois(changer) {
  let geste = null;
  document.addEventListener('pointerdown', (evenement) => {
    const carte = evenement.target.closest('.vitrine');
    if (!carte || evenement.target.closest('button')) return;
    geste = { carte, x0: evenement.clientX, y0: evenement.clientY, horizontal: null, dx: 0, vitesse: 0, t: evenement.timeStamp, xPrec: evenement.clientX };
  });
  document.addEventListener('pointermove', (evenement) => {
    if (!geste) return;
    const dx = evenement.clientX - geste.x0;
    const dy = evenement.clientY - geste.y0;
    // On décide une seule fois si le geste est horizontal (changer de mois) ou vertical (défiler la page).
    // Dès 6 px et sans exiger un geste parfaitement à plat : un glissé un peu en diagonale compte aussi.
    if (geste.horizontal === null && Math.hypot(dx, dy) > 6) geste.horizontal = Math.abs(dx) >= Math.abs(dy);
    if (!geste.horizontal) return;
    relacher(); // la carte suit le doigt : elle ne reste pas « enfoncée »
    // Vitesse du doigt (px par ms), lissée : elle permet de changer de mois d'un coup sec
    const duree = Math.max(1, evenement.timeStamp - geste.t);
    geste.vitesse = 0.7 * ((evenement.clientX - geste.xPrec) / duree) + 0.3 * geste.vitesse;
    geste.t = evenement.timeStamp;
    geste.xPrec = evenement.clientX;
    geste.dx = dx;
    geste.carte.style.transition = 'none';
    geste.carte.style.transform = `translateX(${dx * 0.6}px) rotate(${dx * 0.02}deg)`;
    geste.carte.style.opacity = String(1 - Math.min(0.35, Math.abs(dx) / 600));
  });
  const fin = () => {
    if (!geste) return;
    const { carte, dx, horizontal, vitesse } = geste;
    geste = null;
    if (!horizontal) return;
    carte.style.transition = '';
    carte.style.opacity = '';
    const lance = Math.abs(dx) > 25 && Math.abs(vitesse) > 0.35 && Math.sign(vitesse) === Math.sign(dx);
    if (Math.abs(dx) > 60 || lance) {
      const sens = dx < 0 ? 1 : -1;
      // La carte continue sa course dans le sens du doigt et s'efface (sans repartir du centre),
      // puis l'écran est redessiné : la nouvelle carte arrive de l'autre côté (animerChangementMois)
      const x = dx * 0.6;
      if (mouvementReduit.matches) changer(sens);
      else carte.animate([
        { transform: `translateX(${x}px) rotate(${x * 0.02}deg)`, opacity: 1 - Math.min(0.35, Math.abs(dx) / 600) },
        { transform: `translateX(${-sens * 160}px) rotate(${-sens * 3}deg)`, opacity: 0 },
      ], { duration: 140, easing: 'ease-in', fill: 'forwards' }).finished.then(() => changer(sens), () => changer(sens));
    } else {
      animerRessort(carte, dx * 0.6, 0, (x) => ({ transform: `translateX(${x}px) rotate(${x * 0.02}deg)` }), { raideur: 200, amorti: 20 });
    }
    // Ce geste ne doit pas compter comme un toucher (il ouvrirait ce qui est sous le doigt)
    // (sur iPhone, un glissé ne produit en général pas de clic : on retire le blocage peu après)
    if (Math.abs(dx) > 10) {
      // (seul un clic sur la carte elle-même est bloqué : un toucher juste après sur une flèche ou un onglet passe)
      const bloquer = (e) => {
        if (!e.target.closest('.vitrine')) return;
        e.stopPropagation();
        document.removeEventListener('click', bloquer, { capture: true });
      };
      document.addEventListener('click', bloquer, { capture: true });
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
const dernierDefilement = new Map(); // dernier défilement horizontal de chaque rangée de puces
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
    // La puce choisie au centre de la rangée (sans bouger la page).
    // La rangée vient d'être redessinée (elle repart tout à gauche) : on la remet d'abord, sans animation,
    // là où elle était, pour qu'elle ne « reparte » pas du début à chaque affichage (œil, nouvelle dépense…).
    if (rangee.classList.contains('puces')) {
      const max = Math.max(0, rangee.scrollWidth - rangee.clientWidth);
      const gauche = Math.min(max, Math.max(0, cible.x - (rangee.clientWidth - cible.l) / 2));
      const avantDefilement = dernierDefilement.get(cle);
      if (avantDefilement !== undefined) rangee.scrollLeft = avantDefilement;
      dernierDefilement.set(cle, gauche);
      if (Math.abs(rangee.scrollLeft - gauche) > 1) {
        rangee.scrollTo({ left: gauche, behavior: anime && avant ? 'smooth' : 'auto' });
      }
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

/* ===================== Changer d'écran : l'ancien s'efface, le nouveau entre en cascade ===================== */
// Comme dans la maquette animée : l'écran quitte la scène en glissant un peu du côté opposé (0,15 s),
// puis le titre et chaque bloc du nouvel écran arrivent l'un après l'autre, du côté de l'onglet touché.
// sens : 1 (onglet à droite), -1 (onglet à gauche)

// Sortie de l'écran actuel ; renvoie une promesse résolue quand il a disparu
// pousse : l'écran est « poussé » vers la gauche (Réglages qui arrivent par la droite, depuis la roue)
export function sortirEcran(conteneur, titre, sens, pousse = false) {
  if (mouvementReduit.matches || !conteneur) return Promise.resolve();
  const sortie = [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${pousse ? -40 : -sens * 24}px)` }];
  titre?.animate(sortie, { duration: 150, easing: 'ease-in' });
  return conteneur.animate(sortie, { duration: 150, easing: 'ease-in' }).finished.catch(() => {});
}

// Entrée en cascade : chaque bloc part de 28 px sur le côté, 14 px plus bas, et se pose avec un léger rebond
export function entrerEcran(conteneur, titre, sens, pousse = false) {
  if (mouvementReduit.matches) return;
  const dx = pousse ? 60 : sens * 28;
  [titre, ...conteneur.children].filter(Boolean).slice(0, 12).forEach((element, i) => element.animate(
    [{ opacity: 0, transform: `translate(${dx}px, 14px) scale(0.985)` }, { opacity: 1, transform: 'none' }],
    { duration: 560, delay: i * 38, easing: 'cubic-bezier(0.2, 0.9, 0.25, 1.12)', fill: 'backwards' },
  ));
}

/* ===================== Changer de mois : la nouvelle carte arrive du bon côté ===================== */
// Sur l'accueil, la carte du solde arrive en glissant depuis le côté (elle penche un peu et s'éclaire) ;
// sur les autres écrans, les blocs glissent de 30 px. Le ressort est volontairement un peu lent :
// on voit la page « rentrer ». sens : 1 (mois suivant), -1 (mois précédent)
export function animerChangementMois(conteneur, sens) {
  if (mouvementReduit.matches) return;
  const vitrine = conteneur.querySelector('.vitrine');
  if (vitrine) {
    animerRessort(vitrine, sens * 140, 0,
      (x) => ({ transform: `translateX(${x}px) rotate(${x * 0.02}deg)`, opacity: 1 - Math.min(0.6, Math.abs(x) / 300) }),
      { raideur: 150, amorti: 19 });
  }
  // Les blocs sous la carte suivent, un peu après (les puces des mois restent en place)
  [...conteneur.children].filter((el) => !el.classList.contains('puces') && el !== vitrine).slice(0, 6)
    .forEach((element, n) => element.animate(
      [{ opacity: 0.2, transform: `translateX(${sens * 40}px)` }, { opacity: 1, transform: 'none' }],
      { duration: 620, delay: 60 + n * 45, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)', fill: 'backwards' },
    ));
}

/* ===================== Carrousels : la carte qui s'éloigne rétrécit, l'illustration glisse moins vite ===================== */
// Effet de profondeur (parallaxe) : pendant le défilement, chaque carte rapetisse un peu en s'éloignant
// et son illustration glisse en sens inverse, comme si elle était derrière une vitre.
export function brancherCarrousels(conteneur) {
  for (const carrousel of conteneur.querySelectorAll('.carrousel')) {
    const maj = () => {
      const base = carrousel.getBoundingClientRect().left + 20;
      for (const carte of carrousel.children) {
        const cadre = carte.getBoundingClientRect();
        const k = Math.max(-1, Math.min(1, (cadre.left - base) / cadre.width)); // -1 à gauche, 0 en place, 1 à droite
        carte.style.scale = String(1 - Math.abs(k) * 0.06);
        const dessin = carte.querySelector('.produit__image svg');
        if (dessin) dessin.style.translate = `${-k * 40}px 0`;
      }
    };
    if (!mouvementReduit.matches) carrousel.addEventListener('scroll', () => requestAnimationFrame(maj), { passive: true });
    maj();
  }
}

/* ===================== Le grand titre se replie dans la barre du haut ===================== */
// En défilant, le grand titre s'efface progressivement pendant que le petit titre centré apparaît.
// Tiré vers le bas (au-dessus du haut de page), le grand titre grossit un peu, comme sur iOS.
export function suivreTitre() {
  const titre = document.getElementById('grand-titre');
  const barre = document.getElementById('barre-titre');
  const bord = document.querySelector('.bord-haut');
  const maj = () => {
    // Page épinglée sous une feuille (voir ui.js) : scrollY vaut 0 le temps de l'épinglage, on ne bouge rien
    if (document.body.hasAttribute('data-verrou')) return;
    const y = window.scrollY;
    const p = Math.min(1, Math.max(0, (y - 14) / 36)); // 0 en haut, 1 une fois le titre passé
    titre.style.opacity = String(1 - p);
    barre.style.opacity = String(p);
    bord.style.opacity = String(p);
    titre.style.transform = y < 0 ? `scale(${1 + Math.min(0.25, -y / 320)})` : '';
  };
  window.addEventListener('scroll', maj, { passive: true });
  maj();
}

/* ===================== Les feuilles : elles montent sur un ressort, l'app recule derrière ===================== */
// À l'ouverture, la page derrière rapetisse et s'arrondit (comme une carte posée sous la feuille),
// la barre d'onglets descend hors de l'écran. La feuille, elle, monte avec un ressort.
export function animerOuvertureFeuille(feuille) {
  libererFondFeuille(); // (une fermeture interrompue a pu laisser l'app à mi-chemin)
  document.body.classList.add('feuille-ouverte');
  document.querySelector('.app').style.transformOrigin = `50% ${window.scrollY + window.innerHeight / 2}px`;
  animerRessort(feuille, window.innerHeight, 0, (y) => ({ transform: `translateY(${y}px)` }), { raideur: 280, amorti: 27 });
}

// L'app derrière suit la feuille : feuille en place (y = 0) → app reculée (scale 0.92, coins arrondis),
// feuille descendue de toute sa hauteur → app à sa taille normale. Entre les deux, on interpole.
// On renvoie le style plutôt que de l'appliquer : il sert aussi d'images clés aux animations.
export function styleFondFeuille(y, hauteur) {
  const p = Math.min(1, Math.max(0, y / Math.max(1, hauteur))); // 0 : feuille en place, 1 : tout en bas
  return { transform: `scale(${0.92 + 0.08 * p}) translateY(${8 * (1 - p)}px)`, borderRadius: `${28 * (1 - p)}px` };
}

// Pendant qu'on tire la feuille : l'app reprend sa taille au fil du doigt (sans transition CSS, sinon elle traîne)
export function placerFondFeuille(y, hauteur) {
  const app = document.querySelector('.app');
  app.style.transition = 'none';
  Object.assign(app.style, styleFondFeuille(y, hauteur));
}

// Lâchée sans fermer : l'app retourne en arrière sur le même ressort que la feuille (elles restent collées)
export function ressortFondFeuille(depuisY, hauteur, options) {
  const app = document.querySelector('.app');
  app.style.transition = 'none';
  animerRessort(app, depuisY, 0, (y) => styleFondFeuille(y, hauteur), options);
}

// Le voile sombre derrière la feuille (son ::backdrop) s'éclaircit au fil du glissé et pendant la descente,
// au lieu de disparaître d'un coup à la fermeture. On l'anime avec WAAPI (option pseudoElement) : seule
// l'opacité change, c'est léger. Sur un navigateur qui ne sait pas animer un ::backdrop, on ne fait rien.
const voileAnimable = typeof KeyframeEffect !== 'undefined' && 'pseudoElement' in KeyframeEffect.prototype;
let voile = null; // animation en pause dont on règle l'avancement pendant le glissé (0 : sombre, 1 : clair)
export function placerVoile(feuille, y, hauteur) {
  if (!voileAnimable) return;
  if (!voile) {
    voile = feuille.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1000, fill: 'both', pseudoElement: '::backdrop' });
    voile.pause();
  }
  voile.currentTime = 1000 * Math.min(1, Math.max(0, y / Math.max(1, hauteur)));
}
// Anime le voile depuis où il en est jusqu'à « vers » (1 : sombre, 0 : clair)
export function animerVoile(feuille, vers, options) {
  if (!voileAnimable) return null;
  const de = voile ? 1 - voile.currentTime / 1000 : 1;
  voile?.cancel();
  voile = null;
  const animation = feuille.animate([{ opacity: de }, { opacity: vers }], { ...options, fill: 'forwards', pseudoElement: '::backdrop' });
  if (vers === 1) animation.finished.then(() => animation.cancel(), () => {});
  return animation;
}
export function oublierVoile(feuille) {
  voile?.cancel();
  voile = null;
  if (voileAnimable) feuille.getAnimations({ subtree: true }).forEach((animation) => { if (animation.effect?.pseudoElement === '::backdrop') animation.cancel(); });
}

// L'app retrouve sa taille normale : on retire nos styles en ligne (la classe et le CSS reprennent la main)
export function libererFondFeuille() {
  const app = document.querySelector('.app');
  app.getAnimations().forEach((animation) => animation.cancel());
  libererFond(app);
}
function libererFond(app) {
  document.body.classList.remove('feuille-se-ferme');
  for (const propriete of ['transition', 'transform', 'borderRadius']) app.style[propriete] = '';
}

// Fermeture : la feuille redescend (depuis là où le doigt l'a laissée), puis fermer() la ferme vraiment.
// L'app reprend sa taille PENDANT la descente, avec la même durée et la même courbe : les deux mouvements
// n'en font qu'un (avant, l'app attendait sa propre transition CSS et revenait d'un coup).
export function animerFermetureFeuille(feuille, fermer, depuisY = 0) {
  const app = document.querySelector('.app');
  const depart = { transform: getComputedStyle(app).transform, borderRadius: getComputedStyle(app).borderRadius };
  app.style.transition = 'none'; // la classe retirée ne déclenche pas la transition CSS : c'est nous qui animons
  document.body.classList.add('feuille-se-ferme'); // (les éléments fixés du haut attendent la fin : voir le CSS)
  document.body.classList.remove('feuille-ouverte');
  if (mouvementReduit.matches) { libererFond(app); fermer(); return; }
  const duree = { duration: 280, easing: 'cubic-bezier(0.4, 0, 0.8, 0.6)' };
  app.animate([depart, { transform: 'none', borderRadius: '0px' }], duree)
    .finished.then(() => libererFond(app), () => libererFond(app));
  animerVoile(feuille, 0, duree); // le voile s'éclaircit pendant la descente
  feuille.animate([{ transform: `translateY(${depuisY}px)` }, { transform: `translateY(${window.innerHeight}px)` }],
    { ...duree, fill: 'forwards' })
    .finished.then((animation) => { fermer(); animation.cancel(); }, fermer);
}

/* ===================== La goutte suit le doigt le long de la barre d'onglets ===================== */
// On peut faire glisser le doigt sur la barre : la goutte de verre le suit (un peu gonflée),
// et au relâchement on va sur l'onglet sous la goutte. aller(cible) : change d'écran.
export function brancherGlisserOnglets(aller) {
  const onglets = document.querySelector('.onglets');
  const goutte = document.querySelector('.onglets__goutte');
  let geste = null;
  onglets.addEventListener('pointerdown', (evenement) => {
    geste = { x0: evenement.clientX, actif: false, id: evenement.pointerId, vise: null };
  });
  onglets.addEventListener('pointermove', (evenement) => {
    if (!geste || evenement.pointerId !== geste.id) return;
    if (!geste.actif && Math.abs(evenement.clientX - geste.x0) < 8) return;
    if (!geste.actif) { geste.actif = true; onglets.setPointerCapture(evenement.pointerId); }
    const cadre = onglets.getBoundingClientRect();
    const largeur = onglets.querySelector('.onglet').offsetWidth;
    const x = Math.max(4, Math.min(cadre.width - largeur - 4, evenement.clientX - cadre.left - largeur / 2));
    goutte.style.opacity = '1';
    goutte.style.transform = `translateX(${x}px) scale(1.12, 1.08)`;
    positionGoutte = x;
    const boutons = [...onglets.querySelectorAll('.onglet')];
    geste.vise = boutons[Math.max(0, Math.min(boutons.length - 1, Math.round((x - 4) / largeur)))];
  });
  const fin = (evenement) => {
    if (!geste || evenement.pointerId !== geste.id) return;
    const { actif, vise } = geste;
    geste = null;
    if (!actif || !vise) return;
    // Le glissé ne doit pas aussi compter comme un toucher sur l'onglet de départ
    const bloquer = (e) => e.stopPropagation();
    onglets.addEventListener('click', bloquer, { capture: true, once: true });
    setTimeout(() => onglets.removeEventListener('click', bloquer, { capture: true }), 80);
    aller(vise.dataset.cible);
    placerGoutte();
  };
  onglets.addEventListener('pointerup', fin);
  onglets.addEventListener('pointercancel', fin);
}

/* ===================== Le thème change en cercle, depuis le doigt ===================== */
// Avec les « View Transitions » du navigateur : on photographie la page, on applique le thème,
// puis la nouvelle apparence s'ouvre en cercle à partir de l'endroit touché.
let dernierToucher = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
document.addEventListener('pointerdown', (e) => { dernierToucher = { x: e.clientX, y: e.clientY }; }, true);
export function changerAvecCercle(appliquer) {
  if (!document.startViewTransition || mouvementReduit.matches) { appliquer(); return; }
  const { x, y } = dernierToucher;
  const rayon = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  document.startViewTransition(appliquer).ready.then(() => document.documentElement.animate(
    { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${rayon}px at ${x}px ${y}px)`] },
    { duration: 600, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', pseudoElement: '::view-transition-new(root)' },
  )).catch(() => {});
}

/* ===================== Petits retours ===================== */
// Le montant grossit d'un cran à chaque touche du pavé
export function pulser(element) {
  if (mouvementReduit.matches || !element) return;
  element.animate([{ transform: 'scale(1.07)' }, { transform: 'scale(1)' }], { duration: 200, easing: 'ease-out' });
}

/* ===================== Petits gestes de la maquette : rebond, secousse, cascade ===================== */
// Rebond : l'élément grossit en penchant, se tasse, puis reprend sa taille (sélection, validation)
export function rebondir(element, fort = 1.2) {
  if (mouvementReduit.matches || !element) return;
  element.animate([{ transform: 'scale(1)' }, { transform: `scale(${fort}) rotate(-5deg)`, offset: 0.35 }, { transform: 'scale(0.94)', offset: 0.7 }, { transform: 'scale(1)' }],
    { duration: 480, easing: 'ease-out' });
}
// Secousse horizontale : « non » (montant manquant, catégorie oubliée, plafond dépassé)
export function secouer(element, force = 9) {
  if (mouvementReduit.matches || !element) return;
  element.animate([0, -force, force * 0.9, -force * 0.7, force * 0.45, -force * 0.2, 0].map((x) => ({ transform: `translateX(${x}px)` })),
    { duration: 420, easing: 'ease-out' });
}
// Cascade : des éléments apparaissent l'un après l'autre (pas : écart en ms, dx : d'où ils arrivent)
export function cascade(elements, pas = 30, dx = 0) {
  if (mouvementReduit.matches) return;
  [...elements].forEach((element, i) => element.animate(
    [{ opacity: 0, transform: `translate(${dx}px, 8px) scale(0.9)` }, { opacity: 1, transform: 'none' }],
    { duration: 380, delay: i * pas, easing: 'cubic-bezier(0.2, 1.2, 0.4, 1)', fill: 'backwards' },
  ));
}
// Curseur d'un sélecteur à boutons radio (Dépense / Revenu / Épargne) : il glisse sous l'option cochée
export function placerCurseurSegment(segment, anime = true) {
  const curseur = segment.querySelector('.segment__curseur');
  const label = segment.querySelector('input:checked + label');
  if (!curseur || !label) return;
  const avant = { gauche: curseur.offsetLeft, largeur: curseur.offsetWidth };
  Object.assign(curseur.style, { opacity: '1', left: `${label.offsetLeft}px`, top: `${label.offsetTop}px`, width: `${label.offsetWidth}px`, height: `${label.offsetHeight}px` });
  if (anime && !mouvementReduit.matches && avant.largeur) {
    curseur.animate([{ left: `${avant.gauche}px`, width: `${avant.largeur}px` }, { left: `${label.offsetLeft}px`, width: `${label.offsetWidth}px` }],
      { duration: 480, easing: 'cubic-bezier(0.3, 1.35, 0.5, 1)' });
  }
}

/* ===================== Nouvelle ligne surlignée, confettis ===================== */
// La ligne qui vient d'être ajoutée glisse depuis le haut et s'illumine de rose un court instant
export function surligner(ligne) {
  if (mouvementReduit.matches) return;
  ligne.animate([{ transform: 'translateY(-20px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 500, easing: 'cubic-bezier(0.2, 1.3, 0.4, 1)' });
  const fond = ligne.querySelector('.rang');
  fond?.animate([{ backgroundColor: 'color-mix(in srgb, var(--rose) 28%, transparent)' }, { backgroundColor: getComputedStyle(fond).backgroundColor }], { duration: 1600, easing: 'ease-out' });
}

// Confettis (objectif d'épargne atteint) : 46 petits rectangles lancés en l'air depuis (x, y), qui retombent en tournant
export function feter(x = window.innerWidth / 2, y = window.innerHeight * 0.45) {
  if (mouvementReduit.matches) return;
  const couleurs = ['#ec5482', '#ae6dee', '#4e8cff', '#00b474', '#d9a43a', '#ffd34d'];
  for (let i = 0; i < 46; i++) {
    const morceau = document.createElement('i');
    morceau.className = 'confetti';
    morceau.style.background = couleurs[i % couleurs.length];
    document.body.append(morceau);
    const ax = x + (Math.random() - 0.5) * 340;
    const ay = y - 120 - Math.random() * 260;
    const fy = ay + 360 + Math.random() * 300;
    const tour = (Math.random() - 0.5) * 1080;
    morceau.animate([
      { transform: `translate(${x}px, ${y}px) rotate(0) scale(0.4)`, opacity: 1 },
      { transform: `translate(${ax}px, ${ay}px) rotate(${tour / 2}deg) scale(1)`, offset: 0.35, easing: 'ease-in' },
      { transform: `translate(${ax + (Math.random() - 0.5) * 80}px, ${fy}px) rotate(${tour}deg) scale(0.9)`, opacity: 0 },
    ], { duration: 1500 + Math.random() * 700, easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' }).finished.then(() => morceau.remove());
  }
}
