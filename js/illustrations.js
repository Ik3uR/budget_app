// Illustrations en relief des grandes cartes : de vrais objets éclairés d'en haut à gauche,
// posés sur un halo de la couleur de la carte.
//  - les deux cartes bancaires (solde du compte, rose) ;
//  - le cadran à aiguille (budget du mois, bleu) ;
//  - le bocal de pièces (épargne, or) ;
//  - l'écran avec sa courbe (PEA, violet).
// Ce sont des dessins SVG écrits en texte : ils ne contiennent aucune donnée saisie par l'utilisateur
// (seulement des nombres et des montants formatés par l'app), on peut donc les insérer tels quels.
//
// Le cadran et le bocal s'animent : l'aiguille file vers sa valeur avec un ressort, les pièces tombent
// dans le bocal. L'app se souvient de la dernière valeur affichée : l'animation part de là.

import { ressort } from './animations.js';

const mouvementReduit = window.matchMedia('(prefers-reduced-motion: reduce)');

// Teintes des cartes : [clair, profond, vive]. Ce sont les couleurs du logo.
export const TEINTES = {
  rose: ['#ffbac9', '#610027', '#ec5482'],
  violet: ['#dec3fe', '#411365', '#ae6dee'],
  bleu: ['#b3d2ff', '#032873', '#4e8cff'],
  lagon: ['#9be3c3', '#00431e', '#00b474'],
  or: ['#f6e3b4', '#5c4410', '#d9a43a'],
};
const T = TEINTES;

// Ombre portée teintée par la couleur de la carte (l'objet est « posé » sur son halo)
const ombreObjet = (id, n) => `<filter id="${id}" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="16" stdDeviation="14" flood-color="${T[n][1]}" flood-opacity=".5"/></filter>`;
// Point sur un cercle (angles en degrés, sens des aiguilles d'une montre, 0° = à droite)
const point = (cx, cy, r, a) => [cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)];
// Arc de cercle (attribut « d » d'un chemin SVG)
const arc = (cx, cy, r, a1, a2) => {
  const [x1, y1] = point(cx, cy, r, a1);
  const [x2, y2] = point(cx, cy, r, a2);
  return `M${x1.toFixed(1)} ${y1.toFixed(1)}A${r} ${r} 0 ${a2 - a1 > 180 ? 1 : 0} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
};

/* ===================== Les deux cartes bancaires (solde) ===================== */
export const illustrationCartes = (n) => `<svg class="illu" viewBox="0 0 318 214">
  <defs><linearGradient id="bande" x1="0" x2="1"><stop offset="0" stop-color="#e48aae"/><stop offset="1" stop-color="#6f8cff"/></linearGradient>
  <filter id="ombre" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="14" stdDeviation="14" flood-color="${T[n][1]}" flood-opacity=".45"/></filter></defs>
  <g transform="translate(70 62) rotate(-12)" filter="url(#ombre)"><rect width="170" height="108" rx="16" fill="#26262b"/><rect y="26" width="170" height="16" fill="url(#bande)" opacity=".9"/></g>
  <g transform="translate(104 78) rotate(-4)" filter="url(#ombre)"><rect width="170" height="108" rx="16" fill="#151518"/>
    <rect x="18" y="38" width="30" height="23" rx="5" fill="#d7b46a"/><rect x="18" y="80" width="62" height="7" rx="3.5" fill="#fff" opacity=".35"/><rect x="128" y="76" width="24" height="14" rx="7" fill="#fff" opacity=".22"/></g></svg>`;

/* ===================== La courbe du PEA ===================== */
// texte : la plus-value en pourcentage (« +4,9 % »), affichée dans une pastille ; vide = pas de pastille
export const illustrationCourbe = (n, texte = '') => `<svg class="illu" viewBox="0 0 318 214"><defs>${ombreObjet('o-pea', n)}
    <linearGradient id="c-tranche" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6a6a74"/><stop offset=".5" stop-color="#26262c"/><stop offset="1" stop-color="#0a0a0c"/></linearGradient>
    <linearGradient id="c-aire" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${T[n][2]}" stop-opacity=".55"/><stop offset="1" stop-color="${T[n][2]}" stop-opacity="0"/></linearGradient>
    <linearGradient id="c-ligne" x1="0" x2="1"><stop offset="0" stop-color="${T[n][2]}"/><stop offset="1" stop-color="#fff"/></linearGradient>
    <filter id="c-lueur"><feGaussianBlur stdDeviation="3"/></filter></defs>
    <g transform="translate(159 112) rotate(-7) translate(-110 -70)">
      <g filter="url(#o-pea)"><rect x="0" y="4" width="220" height="140" rx="20" fill="url(#c-tranche)"/></g>
      <rect x="0" y="0" width="220" height="140" rx="20" fill="#111114"/><rect x="0" y="0" width="220" height="140" rx="20" fill="none" stroke="#fff" stroke-opacity=".12"/>
      <rect x="10" y="10" width="200" height="120" rx="12" fill="#18181d"/>
      <path d="M22 50H198M22 80H198M22 110H198" stroke="#fff" stroke-opacity=".06"/>
      <path d="M22 108L56 96L90 78L124 86L158 52L192 34V122H22Z" fill="url(#c-aire)"/>
      <path d="M22 108L56 96L90 78L124 86L158 52L192 34" fill="none" stroke="${T[n][2]}" stroke-width="7" opacity=".6" filter="url(#c-lueur)"/>
      <path d="M22 108L56 96L90 78L124 86L158 52L192 34" fill="none" stroke="url(#c-ligne)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="192" cy="34" r="9" fill="${T[n][2]}" opacity=".5" filter="url(#c-lueur)"/><circle cx="192" cy="34" r="4.5" fill="#fff"/>
      ${texte ? `<rect x="22" y="18" width="58" height="20" rx="10" fill="${texte.startsWith('−') ? '#ff453a' : '#30d158'}" fill-opacity=".18"/><text x="51" y="32" text-anchor="middle" font-family="-apple-system, Inter, sans-serif" font-weight="700" font-size="11" fill="${texte.startsWith('−') ? '#ff453a' : '#30d158'}">${texte}</text>` : ''}
      <path d="M8 6Q40 -2 110 0" stroke="#fff" stroke-opacity=".25" stroke-width="1.5" fill="none"/>
    </g></svg>`;

/* ===================== Le cadran (budget du mois) ===================== */
// p : pourcentage du budget dépensé. L'aiguille est dessinée au départ (0 %) : animerIllustrations la place.
const CADRAN = { cx: 159, cy: 110, debut: 150, fin: 390 };
export function illustrationCadran(n, p) {
  const { cx, cy, debut, fin } = CADRAN;
  const graduations = Array.from({ length: 13 }, (_, i) => { const a = debut + i * 20, [x1, y1] = point(cx, cy, 63, a), [x2, y2] = point(cx, cy, i % 3 === 0 ? 54 : 58, a);
    return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#fff" stroke-opacity="${i % 3 === 0 ? 0.7 : 0.3}" stroke-width="${i % 3 === 0 ? 2.4 : 1.4}" stroke-linecap="round"/>`; }).join('');
  const pts = [point(cx, cy, 58, 0), point(cx, cy, 6, -90), point(cx, cy, 14, 180), point(cx, cy, 6, 90)].map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  return `<svg class="illu" viewBox="0 0 318 214" data-cadran="${p}" data-teinte="${n}"><defs>${ombreObjet('o-jauge', n)}
    <radialGradient id="j-boitier" cx=".35" cy=".25" r=".9"><stop offset="0" stop-color="#34343b"/><stop offset="1" stop-color="#0c0c0f"/></radialGradient>
    <linearGradient id="j-lunette" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9a9aa4"/><stop offset=".45" stop-color="#3a3a42"/><stop offset="1" stop-color="#0a0a0c"/></linearGradient>
    <radialGradient id="j-cadran" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#222228"/><stop offset="1" stop-color="#111114"/></radialGradient>
    <linearGradient id="j-arc" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="${T[n][2]}"/><stop offset="1" stop-color="#ffffff"/></linearGradient>
    <linearGradient id="j-or" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3dc9a"/><stop offset="1" stop-color="#a9822f"/></linearGradient></defs>
    <g filter="url(#o-jauge)"><circle cx="${cx}" cy="${cy}" r="90" fill="url(#j-boitier)"/><circle cx="${cx}" cy="${cy}" r="86" fill="none" stroke="url(#j-lunette)" stroke-width="7"/></g>
    <circle cx="${cx}" cy="${cy}" r="78" fill="url(#j-cadran)"/>
    <path d="${arc(cx, cy, 70, debut, fin - 0.01)}" fill="none" stroke="#fff" stroke-opacity=".1" stroke-width="9" stroke-linecap="round"/>
    <path class="cadran__arc" d="${arc(cx, cy, 70, debut, fin - 0.01)}" pathLength="100" stroke-dasharray="0.01 100" fill="none" stroke="url(#j-arc)" stroke-width="9" stroke-linecap="round"/>
    ${graduations}
    <text class="cadran__texte" x="${cx}" y="${cy + 44}" text-anchor="middle" font-family="-apple-system, Inter, sans-serif" font-weight="700" font-size="24" fill="#fff" letter-spacing="-.5">0 %</text>
    <g transform="translate(2 4)"><polygon class="cadran__ombre" points="${pts}" fill="#000" opacity=".35" transform="rotate(${debut} ${cx} ${cy})"/></g>
    <polygon class="cadran__aiguille" points="${pts}" fill="url(#j-or)" transform="rotate(${debut} ${cx} ${cy})"/>
    <circle cx="${cx}" cy="${cy}" r="10" fill="url(#j-or)"/><circle cx="${cx}" cy="${cy}" r="4" fill="#5c4512"/>
    <path d="M${cx - 62} ${cy - 18}A66 66 0 0 1 ${cx + 30} ${cy - 62}A80 60 0 0 0 ${cx - 62} ${cy - 18}Z" fill="#fff" opacity=".07"/>
    <ellipse cx="${cx - 34}" cy="${cy - 52}" rx="26" ry="9" fill="#fff" opacity=".1" transform="rotate(-30 ${cx - 34} ${cy - 52})"/></svg>`;
}

/* ===================== Le bocal (épargne) ===================== */
// Toutes les pièces jusqu'à 100 % sont dessinées ; on n'affiche que celles sous le niveau.
const BOCAL = { bas: 190, haut: 66 };
const niveau = (p) => BOCAL.bas - ((BOCAL.bas - BOCAL.haut) * p) / 100;
export function illustrationBocal(n, p, objectif = '') {
  let pieces = '', k = 0;
  for (let y = BOCAL.bas - 6; y > BOCAL.haut; y -= 7) for (let x = 116; x <= 206; x += 22) {
    k++; const dx = ((k * 37) % 11) - 5, dy = ((k * 53) % 5) - 2;
    pieces += `<g class="piece" data-y="${y}" style="opacity:${y > niveau(p) ? 1 : 0}"><g transform="translate(${x + dx} ${y + dy})"><ellipse cy="3.5" rx="13" ry="5" fill="#9c7424"/><ellipse rx="13" ry="5" fill="url(#b-piece)"/><ellipse rx="8.5" ry="3" fill="none" stroke="#b8902f" stroke-width="1"/></g></g>`;
  }
  return `<svg class="illu" viewBox="0 0 318 214" data-bocal="${p}"><defs>${ombreObjet('o-bocal', n)}
    <clipPath id="b-interieur"><rect x="104" y="56" width="110" height="140" rx="26"/></clipPath>
    <radialGradient id="b-piece" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fbe7a6"/><stop offset="1" stop-color="#d8a83f"/></radialGradient>
    <linearGradient id="b-verre" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".25" stop-color="#fff" stop-opacity=".12"/><stop offset=".8" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#fff" stop-opacity=".4"/></linearGradient>
    <linearGradient id="b-couvercle" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a4a52"/><stop offset=".5" stop-color="#1c1c21"/><stop offset="1" stop-color="#0b0b0e"/></linearGradient></defs>
    <ellipse cx="159" cy="200" rx="62" ry="7" fill="${T[n][1]}" opacity=".35"/>
    <g filter="url(#o-bocal)"><rect x="104" y="56" width="110" height="140" rx="26" fill="#fff" fill-opacity=".22"/></g>
    <g clip-path="url(#b-interieur)">${pieces}</g>
    <rect x="104" y="56" width="110" height="140" rx="26" fill="url(#b-verre)" stroke="#fff" stroke-opacity=".75" stroke-width="2"/>
    <rect x="113" y="70" width="9" height="104" rx="4.5" fill="#fff" opacity=".55"/><rect x="126" y="76" width="4" height="60" rx="2" fill="#fff" opacity=".35"/>
    <g class="couvercle"><rect x="118" y="42" width="82" height="18" rx="6" fill="#fff" fill-opacity=".3" stroke="#fff" stroke-opacity=".7" stroke-width="1.5"/>
    <rect x="110" y="20" width="98" height="26" rx="9" fill="url(#b-couvercle)"/><rect x="114" y="23" width="90" height="4" rx="2" fill="#fff" opacity=".25"/></g>
    <g transform="rotate(-6 228 120)"><rect x="196" y="104" width="64" height="34" rx="8" fill="#fffdf6"/><circle cx="204" cy="121" r="2.5" fill="${T[n][1]}" opacity=".5"/>
      <text class="bocal__pct" x="232" y="119" text-anchor="middle" font-family="-apple-system, Inter, sans-serif" font-weight="800" font-size="13" fill="${T[n][1]}">${p} %</text>
      <text x="232" y="131" text-anchor="middle" font-family="-apple-system, Inter, sans-serif" font-weight="600" font-size="8" fill="${T[n][1]}" opacity=".7">${objectif}</text></g></svg>`;
}

/* ===================== Animations ===================== */

// Dernières valeurs affichées, par carte (clé = data-cle), pour animer à partir de là
const dernieres = new Map();

// Place l'aiguille et l'arc lumineux du cadran à v %
function poserCadran(svg, v, cible) {
  const { cx, cy, debut, fin } = CADRAN;
  const visible = Math.max(0, Math.min(104, v)); // l'aiguille peut dépasser un peu la fin, pas plus
  const angle = debut + ((fin - debut) * visible) / 100;
  for (const forme of svg.querySelectorAll('.cadran__aiguille, .cadran__ombre')) forme.setAttribute('transform', `rotate(${angle} ${cx} ${cy})`);
  svg.querySelector('.cadran__arc').setAttribute('stroke-dasharray', `${Math.max(0.01, Math.min(100, v))} 100`);
  // Le texte suit l'aiguille, mais affiche la vraie valeur à la fin (qui peut dépasser 100 %)
  svg.querySelector('.cadran__texte').textContent = `${Math.max(0, Math.round(v >= Math.min(cible, 100) - 0.5 ? cible : v))} %`;
}

// L'aiguille part de sa dernière position et file vers la nouvelle : elle dépasse un peu, puis revient
function animerCadran(svg) {
  const cible = Number(svg.dataset.cadran);
  const cle = svg.dataset.cle ?? 'cadran';
  const depart = dernieres.get(cle) ?? 0;
  dernieres.set(cle, cible);
  if (mouvementReduit.matches || depart === cible) {
    poserCadran(svg, cible, cible);
    return;
  }
  const positions = ressort(depart, Math.min(cible, 100), { raideur: 90, amorti: 9 });
  let i = 0;
  const image = () => {
    poserCadran(svg, positions[i], cible);
    if (++i < positions.length) requestAnimationFrame(image);
    else poserCadran(svg, cible, cible);
  };
  requestAnimationFrame(image);
}

// Remplit (ou vide) le bocal de « de » à « a » % : les nouvelles pièces tombent du couvercle, en commençant par le bas
function remplirBocal(svg, de, a) {
  let rang = 0;
  if (a > de && !mouvementReduit.matches) {
    svg.querySelector('.couvercle').animate([
      { transform: 'none' },
      { transform: 'translateY(-16px) rotate(-4deg)', offset: 0.25 },
      { transform: 'translateY(-16px) rotate(-4deg)', offset: 0.7 },
      { transform: 'none' },
    ], { duration: 900, easing: 'ease-in-out' });
  }
  for (const piece of svg.querySelectorAll('.piece')) {
    const y = Number(piece.dataset.y);
    const avant = y > niveau(de);
    const apres = y > niveau(a);
    piece.style.opacity = apres ? '1' : '0';
    if (avant === apres || mouvementReduit.matches) continue;
    if (apres) {
      piece.animate([
        { transform: 'translateY(-190px)', opacity: 1, easing: 'cubic-bezier(.55,0,1,.45)' },
        { transform: 'translateY(3px)', offset: 0.78, easing: 'ease-out' },
        { transform: 'translateY(0)' },
      ], { duration: 560, delay: 120 + rang++ * 28 + (y % 3) * 15, fill: 'backwards' });
    } else {
      piece.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-40px)', opacity: 0 }], { duration: 380, delay: rang++ * 15 });
    }
  }
}

function animerBocal(svg) {
  const cible = Number(svg.dataset.bocal);
  const cle = svg.dataset.cle ?? 'bocal';
  // Première fois : le bocal se remplit depuis le fond
  const depart = dernieres.get(cle) ?? 0;
  dernieres.set(cle, cible);
  remplirBocal(svg, depart, cible);
}

// À appeler après chaque affichage d'un écran : met en mouvement les cadrans et bocaux qu'il contient
export function animerIllustrations(conteneur) {
  conteneur.querySelectorAll('svg[data-cadran]').forEach(animerCadran);
  conteneur.querySelectorAll('svg[data-bocal]').forEach(animerBocal);
}
