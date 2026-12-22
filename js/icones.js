// Icônes « pâte douce » : de petits objets en relief, mats, avec une ombre douce.
//
// Chaque icône est décrite UNE fois en formes simples (repère 64 × 64) : [balise, attributs, couleur, 'trait'?, extra?]
//  - 'trait' : la couleur va sur le contour (anses, filaments, cadres de vélo…) ;
//  - c : la couleur dominante de l'objet (elle sert aussi pour le halo derrière l'icône) ;
//  - ['g', attributs] … ['/g'] : un groupe (pour tourner ou agrandir plusieurs formes ensemble).
// Le rendu « pâte » est appliqué ensuite par iconeSvg() : chaque forme reçoit un dégradé (lumière en haut
// à gauche, ombre en bas à droite) et l'ensemble une ombre portée.
//
// Les catégories gardent leur EMOJI dans les données (export, import, anciennes sauvegardes) :
// iconeDeCategorie() traduit l'emoji en icône dessinée quand on en a une, sinon on affiche l'emoji.

export const ICONES = {
  /* --- Les 8 catégories de départ, redessinées --- */
  logement: { nom: 'Logement', c: '#5b8def', formes: [
    ['rect', 'x="42" y="9" width="7" height="14" rx="1.5"', '#3f6fd0'],
    ['rect', 'x="11" y="29" width="42" height="27" rx="3"', '#f3e6cf'],
    ['path', 'd="M4 30L32 7L60 30C61 31 60 33 58 33H6C4 33 3 31 4 30Z"', '#5b8def'],
    ['rect', 'x="27" y="40" width="10" height="16" rx="2"', '#9a6a48'],
    ['rect', 'x="15" y="38" width="8" height="8" rx="1.5"', '#ffd36b'], ['rect', 'x="41" y="38" width="8" height="8" rx="1.5"', '#ffd36b'] ] },
  courses: { nom: 'Courses', c: '#f08a4b', formes: [
    ['path', 'd="M37 5L45 7L37 34L29 32Z"', '#e3a857'],
    ['path', 'd="M38 11L42 12M36 17L40 18M34 23L38 24"', '#b9742a', 'trait', 'stroke-width="1.6"'],
    ['circle', 'cx="23" cy="22" r="9"', '#5fbf4a'], ['circle', 'cx="16" cy="27" r="6"', '#4cae3b'],
    ['path', 'd="M11 26H53L49 57H15Z"', '#f08a4b'],
    ['rect', 'x="11" y="26" width="42" height="6" rx="1"', '#f6a26c'] ] },
  loisirs: { nom: 'Loisirs', c: '#8b6cf0', formes: [
    ['path', 'd="M18 19H46C54 19 58 27 59 37C60 46 55 51 50 49C46 47 44 41 40 41H24C20 41 18 47 14 49C9 51 4 46 5 37C6 27 10 19 18 19Z"', '#8b6cf0'],
    ['path', 'd="M16 26h4v4h4v4h-4v4h-4v-4h-4v-4h4z"', '#4b3a8f'],
    ['circle', 'cx="45" cy="26" r="2.8"', '#ff6b8b'], ['circle', 'cx="51" cy="31" r="2.8"', '#ffd34d'], ['circle', 'cx="39" cy="31" r="2.8"', '#6ec3ff'], ['circle', 'cx="45" cy="36" r="2.8"', '#5fd38a'] ] },
  transport: { nom: 'Transport', c: '#2bb5a0', formes: [
    ['rect', 'x="14" y="48" width="9" height="9" rx="3"', '#3a3a44'], ['rect', 'x="41" y="48" width="9" height="9" rx="3"', '#3a3a44'],
    ['rect', 'x="10" y="7" width="44" height="45" rx="8"', '#2bb5a0'],
    ['rect', 'x="15" y="14" width="34" height="18" rx="3"', '#def6f2'],
    ['rect', 'x="31" y="14" width="2" height="18"', '#2bb5a0'],
    ['rect', 'x="22" y="9.5" width="20" height="2.5" rx="1.2"', '#1f8f7e'],
    ['circle', 'cx="18" cy="42" r="3"', '#ffe08a'], ['circle', 'cx="46" cy="42" r="3"', '#ffe08a'],
    ['rect', 'x="25" y="40" width="14" height="4" rx="2"', '#1f8f7e'] ] },
  abonnements: { nom: 'Abonnements', c: '#ef6f9a', formes: [
    ['rect', 'x="16" y="4" width="32" height="56" rx="7"', '#34343c'],
    ['rect', 'x="19" y="8" width="26" height="48" rx="4.5"', '#ef6f9a'],
    ['rect', 'x="27" y="10.5" width="10" height="3" rx="1.5"', '#34343c'],
    ['path', 'd="M28 25L40 32.5L28 40Z"', '#ffffff'] ] },
  sante: { nom: 'Santé', c: '#f2b632', formes: [
    ['g', 'transform="rotate(-40 30 30)"'],
    ['path', 'd="M18 22H30V38H18C13.6 38 10 34.4 10 30C10 25.6 13.6 22 18 22Z"', '#f2b632'],
    ['path', 'd="M30 22H42C46.4 22 50 25.6 50 30C50 34.4 46.4 38 42 38H30Z"', '#f1f1f4'],
    ['/g'],
    ['circle', 'cx="46" cy="48" r="8.5"', '#fbe3a6'],
    ['path', 'd="M40.5 48H51.5"', '#d9b050', 'trait', 'stroke-width="1.8"'] ] },
  autre: { nom: 'Autre', c: '#b08a5e', formes: [
    ['path', 'd="M10 22L32 32V58L10 48Z"', '#c8925a'],
    ['path', 'd="M54 22L32 32V58L54 48Z"', '#b07c46'],
    ['path', 'd="M10 22L32 12L54 22L32 32Z"', '#e2b47e'],
    ['path', 'd="M21 17L43 27"', '#f4dcb2', 'trait', 'stroke-width="5" stroke-linecap="butt"'] ] },
  salaire: { nom: 'Salaire', c: '#3fb76b', formes: [
    ['rect', 'x="5" y="15" width="46" height="28" rx="4" transform="rotate(-10 28 29)"', '#2f9e57'],
    ['rect', 'x="12" y="22" width="46" height="28" rx="4"', '#4cc47a'],
    ['rect', 'x="16" y="26" width="38" height="20" rx="2.5"', '#2f9e57', 'trait', 'stroke-width="1.4"'],
    ['circle', 'cx="35" cy="36" r="6.5"', '#2f9e57'],
    ['path', 'd="M38 33.2C36.6 31.8 33.2 31.9 32.7 35.6C32.3 39 34.4 40.6 37.8 39.6M31 35H35.6M31 37.6H35.6"', '#ffffff', 'trait', 'stroke-width="1.7"'] ] },

  /* --- La grille « Nouvelle catégorie » (29 icônes) --- */
  burger: { nom: 'Restaurant', c: '#e9a447', formes: [
    ['rect', 'x="10" y="40" width="44" height="11" rx="5.5"', '#e39a3b'],
    ['rect', 'x="7" y="32" width="50" height="9" rx="4.5"', '#7a4022'],
    ['path', 'd="M9 31H55L50 37L44 32L38 38L31 32L24 38L18 32L13 36Z"', '#f6c945'],
    ['path', 'd="M7 31q4-5 8 0q4-5 8 0q4-5 8 0q4-5 8 0q4-5 8 0q4-5 9 0v2H7Z"', '#5fbf4a'],
    ['path', 'd="M9 28C9 12 55 12 55 28Z"', '#eaa448'],
    ['ellipse', 'cx="24" cy="20" rx="2" ry="1.1"', '#fff3d6'], ['ellipse', 'cx="34" cy="17" rx="2" ry="1.1"', '#fff3d6'], ['ellipse', 'cx="42" cy="22" rx="2" ry="1.1"', '#fff3d6'] ] },
  cafe: { nom: 'Café', c: '#e07a4f', formes: [
    ['ellipse', 'cx="31" cy="51" rx="23" ry="5"', '#cfc8bd'],
    ['path', 'd="M45 28C56 28 56 43 44 43"', '#d9693e', 'trait'],
    ['path', 'd="M13 24H47V37C47 45 41 50 30 50C19 50 13 45 13 37Z"', '#e07a4f'],
    ['ellipse', 'cx="30" cy="24" rx="17" ry="4.5"', '#5a2f1a'],
    ['path', 'd="M24 16C21 12 27 9 24 4M33 16C30 12 36 9 33 4"', '#c9c9cf', 'trait', 'stroke-width="3.5"'] ] },
  pizza: { nom: 'Pizza', c: '#f2a33a', formes: [
    ['path', 'd="M13 18Q32 9 51 18L33 58Q32 60 31 58Z"', '#f6c945'],
    ['path', 'd="M9 14Q32 3 55 14L51 21Q32 11 13 21Z"', '#d98a3a'],
    ['circle', 'cx="26" cy="27" r="4.5"', '#d9483b'], ['circle', 'cx="39" cy="26" r="4.5"', '#d9483b'], ['circle', 'cx="32" cy="40" r="4"', '#d9483b'],
    ['ellipse', 'cx="33" cy="31" rx="3" ry="1.6" transform="rotate(-30 33 31)"', '#4cae3b'] ] },
  biere: { nom: 'Sorties', c: '#f2b233', formes: [
    ['path', 'd="M45 26C56 26 56 46 45 46"', '#d6dae0', 'trait', 'stroke-width="5"'],
    ['rect', 'x="14" y="20" width="32" height="37" rx="5"', '#f2b233'],
    ['rect', 'x="20" y="30" width="3" height="21" rx="1.5"', '#ffd36b'], ['rect', 'x="37" y="30" width="3" height="21" rx="1.5"', '#e09a20'],
    ['path', 'd="M12 22C12 14 20 12 24 15C27 10 36 10 38 15C44 12 50 16 48 22C48 27 12 27 12 22Z"', '#fffaf0'] ] },
  shopping: { nom: 'Shopping', c: '#e85d9a', formes: [
    ['path', 'd="M24 23V16C24 8 40 8 40 16V23"', '#b04a8a', 'trait', 'stroke-width="3.5"'],
    ['path', 'd="M12 21H52L49 57H15Z"', '#e85d9a'],
    ['circle', 'cx="24" cy="27" r="2"', '#b04a8a'], ['circle', 'cx="40" cy="27" r="2"', '#b04a8a'] ] },
  tshirt: { nom: 'Vêtements', c: '#4e8cff', formes: [
    ['path', 'd="M22 10L12 14L4 26L13 31L16 27V56H48V27L51 31L60 26L52 14L42 10C40 16 24 16 22 10Z"', '#4e8cff'],
    ['path', 'd="M22 10C24 17 40 17 42 10"', '#2f6be0', 'trait', 'stroke-width="2.5"'] ] },
  coiffeur: { nom: 'Coiffeur', c: '#e85d9a', formes: [
    ['path', 'd="M30 35L50 7L54 10L35 38Z"', '#d0d4db'], ['path', 'd="M34 35L14 7L10 10L29 38Z"', '#b4b9c1'],
    ['path', 'd="M27 41L31 36M37 41L33 36"', '#e85d9a', 'trait', 'stroke-width="4"'],
    ['circle', 'cx="22" cy="47" r="7"', '#e85d9a', 'trait'], ['circle', 'cx="42" cy="47" r="7"', '#e85d9a', 'trait'],
    ['circle', 'cx="32" cy="35.5" r="2.5"', '#6e747c'] ] },
  cadeau: { nom: 'Cadeaux', c: '#e0475f', formes: [
    ['rect', 'x="12" y="28" width="40" height="28" rx="4"', '#e0475f'],
    ['rect', 'x="9" y="20" width="46" height="11" rx="3.5"', '#f2687e'],
    ['rect', 'x="28" y="20" width="8" height="36"', '#ffd36b'],
    ['path', 'd="M32 20c-6-10-17-10-15-3 1 4 9 4 15 3zM32 20c6-10 17-10 15-3-1 4-9 4-15 3z"', '#ffd36b'] ] },
  cinema: { nom: 'Cinéma', c: '#ff6b5b', formes: [
    ['rect', 'x="10" y="25" width="44" height="31" rx="4"', '#34343c'],
    ['rect', 'x="10" y="25" width="44" height="7"', '#ff6b5b'],
    ['path', 'd="M18 25h6l-4 7h-6ZM30 25h6l-4 7h-6ZM42 25h6l-4 7h-6Z"', '#f4f4f6'],
    ['g', 'transform="rotate(-16 10 23)"'],
    ['rect', 'x="10" y="14" width="44" height="8" rx="2"', '#ff6b5b'],
    ['path', 'd="M18 14h6l-4 8h-6ZM30 14h6l-4 8h-6ZM42 14h6l-4 8h-6Z"', '#f4f4f6'],
    ['/g'],
    ['rect', 'x="16" y="38" width="22" height="3.5" rx="1.75"', '#6a6a75'], ['rect', 'x="16" y="45" width="14" height="3.5" rx="1.75"', '#6a6a75'] ] },
  musique: { nom: 'Musique', c: '#a56cf0', formes: [
    ['path', 'd="M24 46V14L52 8V40"', '#8f55e0', 'trait'],
    ['path', 'd="M24 14L52 8V16L24 22Z"', '#a56cf0'],
    ['ellipse', 'cx="18" cy="47" rx="8" ry="6.5"', '#a56cf0'], ['ellipse', 'cx="46" cy="41" rx="8" ry="6.5"', '#a56cf0'] ] },
  sport: { nom: 'Sport', c: '#ff7a45', formes: [
    ['rect', 'x="4" y="28" width="56" height="8" rx="3"', '#a3a9b2'],
    ['rect', 'x="9" y="16" width="9" height="32" rx="3.5"', '#ff7a45'], ['rect', 'x="46" y="16" width="9" height="32" rx="3.5"', '#ff7a45'],
    ['rect', 'x="17" y="21" width="6" height="22" rx="2.5"', '#ff9a6b'], ['rect', 'x="41" y="21" width="6" height="22" rx="2.5"', '#ff9a6b'] ] },
  ballon: { nom: 'Foot', c: '#3cc275', formes: [
    ['circle', 'cx="32" cy="32" r="24"', '#f4f4f6'],
    ['path', 'd="M32 23V13M40.6 29.2L50 26M37.3 39.3L42 48M26.7 39.3L22 48M23.4 29.2L14 26"', '#a3a9b2', 'trait', 'stroke-width="1.6"'],
    ['path', 'd="M32 23L40.6 29.2L37.3 39.3H26.7L23.4 29.2Z"', '#34343c'],
    ['path', 'd="M25 9.5Q32 7.6 39 9.5L36.5 14H27.5Z"', '#34343c'],
    ['path', 'd="M9.4 27L14.5 25.5L17.5 33L13.5 40.5Q8.4 34 9.4 27Z"', '#34343c'], ['path', 'd="M54.6 27L49.5 25.5L46.5 33L50.5 40.5Q55.6 34 54.6 27Z"', '#34343c'],
    ['path', 'd="M18 50.5L24.5 47L28.5 53.5L27 55.6Q21.5 54 18 50.5Z"', '#34343c'], ['path', 'd="M46 50.5L39.5 47L35.5 53.5L37 55.6Q42.5 54 46 50.5Z"', '#34343c'] ] },
  avion: { nom: 'Voyages', c: '#4e8cff', formes: [
    ['g', 'transform="rotate(-32 32 32)"'],
    ['path', 'd="M27 31H41L31 52H24Z"', '#3d7bf0'], ['path', 'd="M7 30L13 30L9 19L4 19Z"', '#3d7bf0'],
    ['rect', 'x="5" y="27" width="54" height="10" rx="5"', '#eef2f8'],
    ['path', 'd="M27 31H41L31 12H24Z"', '#6a9dff'],
    ['circle', 'cx="47" cy="31" r="1.6"', '#2a3550'], ['circle', 'cx="41" cy="31" r="1.6"', '#2a3550'], ['circle', 'cx="20" cy="31" r="1.6"', '#2a3550'],
    ['/g'] ] },
  voiture: { nom: 'Voiture', c: '#ff5b5b', formes: [
    ['path', 'd="M6 40C6 34 10 32 16 31L22 22C24 19 27 18 31 18H40C44 18 47 20 49 23L54 31C58 32 60 35 60 40V44C60 46 59 47 57 47H8C7 47 6 46 6 44Z"', '#ff5b5b'],
    ['path', 'd="M24 30L28 23.5C29 22 30 21.5 32 21.5H35V30Z"', '#d8e9ff'], ['path', 'd="M38 30V21.5H40C42.5 21.5 44 22.5 45.5 24.5L49 30Z"', '#d8e9ff'],
    ['circle', 'cx="18" cy="47" r="7"', '#34343c'], ['circle', 'cx="48" cy="47" r="7"', '#34343c'],
    ['circle', 'cx="18" cy="47" r="3"', '#c8ccd3'], ['circle', 'cx="48" cy="47" r="3"', '#c8ccd3'],
    ['rect', 'x="55" y="35" width="4" height="3" rx="1.5"', '#ffe08a'] ] },
  essence: { nom: 'Carburant', c: '#e8453c', formes: [
    ['path', 'd="M40 26H45C48 26 50 28 50 31V45C50 48 54 48 54 45V23L49 18"', '#4a4a54', 'trait', 'stroke-width="3.5"'],
    ['rect', 'x="12" y="11" width="28" height="44" rx="5"', '#e8453c'],
    ['rect', 'x="17" y="17" width="18" height="12" rx="2.5"', '#34343c'],
    ['rect', 'x="19.5" y="20" width="10" height="3" rx="1.5"', '#7fe0a0'],
    ['rect', 'x="9" y="52" width="34" height="6" rx="3"', '#6e747c'] ] },
  velo: { nom: 'Vélo', c: '#2bb5a0', formes: [
    ['circle', 'cx="15" cy="41" r="11"', '#5a5a66', 'trait', 'stroke-width="4"'], ['circle', 'cx="49" cy="41" r="11"', '#5a5a66', 'trait', 'stroke-width="4"'],
    ['path', 'd="M15 41L25 25H44L49 41M25 25L32 41H15M44 25L32 41"', '#2bb5a0', 'trait', 'stroke-width="3.6"'],
    ['path', 'd="M20 20H30M42 25L40 17H47"', '#5a5a66', 'trait', 'stroke-width="3.6"'] ] },
  bebe: { nom: 'Enfants', c: '#ff9a9a', formes: [
    ['circle', 'cx="10.5" cy="35" r="4.5"', '#f6c09a'], ['circle', 'cx="53.5" cy="35" r="4.5"', '#f6c09a'],
    ['circle', 'cx="32" cy="34" r="22"', '#ffd6b8'],
    ['path', 'd="M29 13C28 7 37 6 36 11"', '#b07040', 'trait', 'stroke-width="3"'],
    ['ellipse', 'cx="24" cy="32" rx="2.6" ry="3.2"', '#3a2a22'], ['ellipse', 'cx="40" cy="32" rx="2.6" ry="3.2"', '#3a2a22'],
    ['ellipse', 'cx="19.5" cy="40" rx="4" ry="2.5"', '#ff9a9a'], ['ellipse', 'cx="44.5" cy="40" rx="4" ry="2.5"', '#ff9a9a'],
    ['circle', 'cx="32" cy="46" r="5.5"', '#6ec3ff'], ['circle', 'cx="32" cy="46" r="2"', '#3d9be0'] ] },
  ampoule: { nom: 'Électricité', c: '#ffc933', formes: [
    ['path', 'd="M32 6C44 6 51 15 51 25C51 34 43 38 41 45H23C21 38 13 34 13 25C13 15 20 6 32 6Z"', '#ffd34d'],
    ['path', 'd="M28 38V30C28 27 36 27 36 30V38"', '#c27a12', 'trait', 'stroke-width="2.2"'],
    ['rect', 'x="22" y="45" width="20" height="5" rx="2"', '#a3a9b2'], ['rect', 'x="23" y="50" width="18" height="5" rx="2"', '#8d939c'],
    ['rect', 'x="27" y="55" width="10" height="4" rx="2"', '#6e747c'] ] },
  reseau: { nom: 'Internet', c: '#4e8cff', formes: [
    ['rect', 'x="8" y="42" width="9" height="15" rx="3"', '#4e8cff'], ['rect', 'x="20.5" y="33" width="9" height="24" rx="3"', '#4e8cff'],
    ['rect', 'x="33" y="23" width="9" height="34" rx="3"', '#4e8cff'], ['rect', 'x="45.5" y="10" width="9" height="47" rx="3"', '#9fc0ff'] ] },
  ordinateur: { nom: 'Informatique', c: '#6a9dff', formes: [
    ['rect', 'x="11" y="11" width="42" height="30" rx="4"', '#3a3a44'],
    ['rect', 'x="14" y="14" width="36" height="24" rx="2"', '#6a9dff'],
    ['path', 'd="M5 42H59L56 48.5C55.5 49.5 54.5 50.5 53 50.5H11C9.5 50.5 8.5 49.5 8 48.5Z"', '#c8ccd3'],
    ['rect', 'x="27" y="42" width="10" height="2.5" rx="1.2"', '#9aa0a8'] ] },
  facture: { nom: 'Factures', c: '#ff9f0a', formes: [
    ['path', 'd="M14 7H50V57L45 53L40 57L35 53L30 57L25 53L20 57L14 53Z"', '#f4f4f6'],
    ['rect', 'x="20" y="15" width="24" height="3.5" rx="1.75"', '#c8ccd3'], ['rect', 'x="20" y="23" width="18" height="3.5" rx="1.75"', '#c8ccd3'], ['rect', 'x="20" y="31" width="22" height="3.5" rx="1.75"', '#c8ccd3'],
    ['rect', 'x="20" y="41" width="10" height="4" rx="2"', '#a3a9b2'], ['rect', 'x="34" y="39.5" width="10" height="7" rx="2.5"', '#ff9f0a'] ] },
  banque: { nom: 'Banque', c: '#5b8def', formes: [
    ['path', 'd="M5 24L32 8L59 24Z"', '#5b8def'],
    ['rect', 'x="8" y="24" width="48" height="5" rx="1"', '#4775d6'],
    ['rect', 'x="12" y="30" width="6" height="20" rx="1.5"', '#e8eaee'], ['rect', 'x="23" y="30" width="6" height="20" rx="1.5"', '#e8eaee'],
    ['rect', 'x="35" y="30" width="6" height="20" rx="1.5"', '#e8eaee'], ['rect', 'x="46" y="30" width="6" height="20" rx="1.5"', '#e8eaee'],
    ['rect', 'x="6" y="50" width="52" height="6" rx="1.5"', '#a3a9b2'],
    ['circle', 'cx="32" cy="18" r="3.5"', '#ffc933'] ] },
  billets: { nom: 'Espèces', c: '#6aa8e8', formes: [
    ['rect', 'x="6" y="14" width="44" height="28" rx="4" transform="rotate(-8 28 28)"', '#5a96d8'],
    ['rect', 'x="10" y="20" width="44" height="28" rx="4"', '#8cc4f5'],
    ['circle', 'cx="32" cy="34" r="7"', '#5a96d8'],
    ['path', 'd="M35 31.2C33.6 29.8 30.2 29.9 29.7 33.6C29.3 37 31.4 38.6 34.8 37.6M28 33H32.6M28 35.6H32.6"', '#ffffff', 'trait', 'stroke-width="1.7"'],
    ['circle', 'cx="50" cy="50" r="9"', '#e0a83a'], ['circle', 'cx="50" cy="50" r="6"', '#f6d06a'] ] },
  graphique: { nom: 'Placements', c: '#3cc275', formes: [
    ['rect', 'x="8" y="10" width="48" height="44" rx="7"', '#f4f4f6'],
    ['path', 'd="M14 22H50M14 34H50M14 46H50"', '#dfe1e6', 'trait', 'stroke-width="1.3"'],
    ['path', 'd="M14 44L24 36L32 40L40 26L50 18"', '#3cc275', 'trait', 'stroke-width="4"'],
    ['circle', 'cx="50" cy="18" r="3.8"', '#3cc275'] ] },
  accord: { nom: 'Prêts entre amis', c: '#f2b233', formes: [
    ['g', 'transform="translate(32 33) scale(1.3) translate(-32 -33)"'],
    ['rect', 'x="2" y="27" width="12" height="17" rx="3"', '#4e8cff'], ['rect', 'x="50" y="21" width="12" height="17" rx="3"', '#f2b233'],
    ['path', 'd="M14 29C20 25 28 25 34 29L44 35C46 37 44 40 41 39L36 37C38 41 34 45 30 43C28 46 24 45 22 42C19 43 16 41 14 39Z"', '#ffd2b0'],
    ['path', 'd="M50 23C44 20 37 21 31 24C28 26 29 30 32 30L40 28L46 37C48 39 50 37 50 35Z"', '#f0b48a'],
    ['path', 'd="M30 43L26.5 38.5M36 37L31.5 34M22 42L19.5 38.5"', '#d9946a', 'trait', 'stroke-width="1.3"'], ['/g'] ] },
  palette: { nom: 'Loisirs créatifs', c: '#a56cf0', formes: [
    ['path', 'd="M32 8C46 8 58 18 58 30C58 40 50 42 44 40C38 38 34 42 36 47C38 53 34 57 28 56C15 54 6 44 6 32C6 18 18 8 32 8Z"', '#ecd2ab'],
    ['circle', 'cx="27" cy="45" r="3.6"', '#c9a57a'],
    ['circle', 'cx="19" cy="25" r="5"', '#ff4d6d'], ['circle', 'cx="31" cy="17" r="5"', '#ffc933'], ['circle', 'cx="44" cy="20" r="5"', '#3cc275'],
    ['circle', 'cx="49" cy="31" r="4.5"', '#4e8cff'], ['circle', 'cx="16" cy="37" r="4.5"', '#a56cf0'] ] },
  biberon: { nom: 'Bébé', c: '#6ec3ff', formes: [
    ['path', 'd="M28 14C28 5 36 5 36 14Z"', '#f2b88a'],
    ['rect', 'x="21" y="13" width="22" height="8" rx="3"', '#6ec3ff'],
    ['rect', 'x="22" y="21" width="20" height="36" rx="7"', '#dbe8f6'],
    ['path', 'd="M22 34H42V50C42 54 39 57 35 57H29C25 57 22 54 22 50Z"', '#fbfbfd'],
    ['path', 'd="M24 28H29M24 34H29M24 40H29"', '#8fb0d6', 'trait', 'stroke-width="1.6"'] ] },
  plante: { nom: 'Jardin', c: '#3cc275', formes: [
    ['path', 'd="M32 36C32 26 29 17 20 9C15 20 21 31 32 36Z"', '#3cc275'],
    ['path', 'd="M32 36C33 24 40 16 52 15C50 28 42 35 32 36Z"', '#2fae63'],
    ['path', 'd="M18 40H46L42 58H22Z"', '#d9704a'],
    ['rect', 'x="15" y="35" width="34" height="8" rx="3"', '#e8845c'] ] },
  coeur: { nom: 'Dons', c: '#ff4d6d', formes: [
    ['path', 'd="M32 55C14 43 7 33 7 23C7 15 13 9 21 9C26 9 30 12 32 16C34 12 38 9 43 9C51 9 57 15 57 23C57 33 50 43 32 55Z"', '#ff4d6d'] ] },
  /* --- Nouvelles icônes pour tes catégories et sous-catégories --- */
  moto: { nom: 'Moto', c: '#2f9fe0', formes: [
    ['circle', 'cx="14" cy="44" r="10"', '#5a5a66', 'trait'], ['circle', 'cx="50" cy="44" r="10"', '#5a5a66', 'trait'],
    ['circle', 'cx="14" cy="44" r="3"', '#c8ccd3'], ['circle', 'cx="50" cy="44" r="3"', '#c8ccd3'],
    ['path', 'd="M14 44L24 34H44L50 44M50 44L44 22L39 20"', '#6e747c', 'trait', 'stroke-width="3.5"'],
    ['rect', 'x="26" y="34" width="13" height="9" rx="2"', '#8d939c'],
    ['path', 'd="M21 31C25 24 36 23 41 27L46 33H26Z"', '#2f9fe0'],
    ['path', 'd="M10 31H27C27 28 25 27 21 27H14C12 27 10 29 10 31Z"', '#34343c'],
    ['circle', 'cx="47" cy="27" r="3"', '#ffe08a'] ] },
  bouclier: { nom: 'Assurances', c: '#5b6ff0', formes: [
    ['path', 'd="M32 6L52 13V30C52 44 43 53 32 58C21 53 12 44 12 30V13Z"', '#5b6ff0'],
    ['path', 'd="M32 11L47 16.5V30C47 41 40 48.5 32 52.5Z"', '#7f8ff6'],
    ['path', 'd="M23 31L29.5 37.5L42 24"', '#ffffff', 'trait'] ] },
  etat: { nom: 'État', c: '#3f6fd0', formes: [
    ['rect', 'x="10" y="7" width="44" height="50" rx="5"', '#f4f4f6'],
    ['rect', 'x="16" y="14" width="8" height="10"', '#3f6fd0'], ['rect', 'x="24" y="14" width="8" height="10"', '#e3e6ec'], ['rect', 'x="32" y="14" width="8" height="10"', '#e8453c'],
    ['rect', 'x="16" y="31" width="32" height="3.5" rx="1.75"', '#c8ccd3'], ['rect', 'x="16" y="38" width="24" height="3.5" rx="1.75"', '#c8ccd3'], ['rect', 'x="16" y="45" width="16" height="3.5" rx="1.75"', '#c8ccd3'],
    ['circle', 'cx="44" cy="47" r="6"', '#3f6fd0'] ] },
  cle: { nom: 'Entretien', c: '#8d939c', formes: [
    ['g', 'transform="rotate(40 32 32)"'],
    ['path', 'd="M21 14C21 7 25 3 28 3V11H36V3C39 3 43 7 43 14C43 20 40 24 36 25V54C36 56.5 34 58 32 58C30 58 28 56.5 28 54V25C24 24 21 20 21 14Z"', '#b4b9c1'],
    ['/g'] ] },
  parking: { nom: 'Parking', c: '#3f7ff0', formes: [
    ['rect', 'x="29" y="48" width="6" height="12" rx="2"', '#8d939c'],
    ['rect', 'x="10" y="6" width="44" height="44" rx="10"', '#3f7ff0'],
    ['path', 'd="M26 40V16H34C40 16 43 19.5 43 24C43 28.5 40 32 34 32H26"', '#ffffff', 'trait'] ] },
  ecran: { nom: 'Streaming', c: '#ef4b5b', formes: [
    ['rect', 'x="29" y="45" width="6" height="9"', '#8d939c'], ['path', 'd="M22 56H42"', '#6e747c', 'trait', 'stroke-width="4"'],
    ['rect', 'x="5" y="11" width="54" height="35" rx="5"', '#34343c'],
    ['rect', 'x="8.5" y="14.5" width="47" height="28" rx="3"', '#ef4b5b'],
    ['path', 'd="M28 22L39 28.5L28 35Z"', '#ffffff'] ] },
  stetho: { nom: 'Médecin', c: '#3cb5d6', formes: [
    ['path', 'd="M18 9V22C18 32 25 36 31 36C37 36 44 32 44 22V9"', '#5a5a66', 'trait', 'stroke-width="4"'],
    ['path', 'd="M31 36V45C31 53 39 55 45 51"', '#5a5a66', 'trait', 'stroke-width="4"'],
    ['circle', 'cx="18" cy="8" r="3.5"', '#c8ccd3'], ['circle', 'cx="44" cy="8" r="3.5"', '#c8ccd3'],
    ['circle', 'cx="48" cy="46" r="9"', '#3cb5d6'], ['circle', 'cx="48" cy="46" r="4.5"', '#c8ccd3'] ] },
  casque: { nom: 'Équipement', c: '#2f9fe0', formes: [
    ['path', 'd="M9 38C9 20 21 9 35 9C49 9 58 21 58 35V44C58 48 55 51 51 51H15C11 51 9 47 9 43Z"', '#2f9fe0'],
    ['path', 'd="M30 25H56C57 29 58 32 58 36H34C31 36 29 33 29 30C29 28 29.5 26 30 25Z"', '#34343c'],
    ['path', 'd="M13 44H55"', '#ffffff', 'trait', 'stroke-width="3"'] ] },
};
// Ordre de la grille de la feuille « Nouvelle catégorie » (même ordre que les emojis de l'app)

// Emoji → icône dessinée. Plusieurs emojis proches mènent à la même icône.
const PAR_EMOJI = {
  '🏠': 'logement', '🏡': 'logement', '🛒': 'courses', '🚌': 'transport', '🚇': 'transport', '🎮': 'loisirs', '💊': 'sante',
  '📱': 'abonnements', '📦': 'autre', '💼': 'salaire', '🍔': 'burger', '🍽️': 'burger', '☕': 'cafe', '🍕': 'pizza', '🍺': 'biere',
  '🍻': 'biere', '🛍️': 'shopping', '👕': 'tshirt', '💇': 'coiffeur', '🎁': 'cadeau', '🎬': 'cinema', '🎵': 'musique', '🎧': 'musique',
  '🏋️': 'sport', '⚽': 'ballon', '✈️': 'avion', '🚗': 'voiture', '⛽': 'essence', '🚲': 'velo', '👶': 'bebe', '💡': 'ampoule',
  '📶': 'reseau', '🌐': 'reseau', '💻': 'ordinateur', '🧾': 'facture', '🏦': 'banque', '💶': 'billets', '💵': 'billets', '💰': 'billets',
  '📈': 'graphique', '🤝': 'accord', '🎨': 'palette', '🍼': 'biberon', '🌱': 'plante', '❤️': 'coeur', '🏍️': 'moto', '🛵': 'moto',
  '🛡️': 'bouclier', '🏛️': 'etat', '🔧': 'cle', '🅿️': 'parking', '📺': 'ecran', '🩺': 'stetho', '🪖': 'casque',
};

// Nom de l'icône dessinée pour un emoji, ou null s'il n'y en a pas
export function iconePourEmoji(emoji) {
  return PAR_EMOJI[emoji] ?? null;
}

// Couleur de l'objet (pour son halo), ou null
export function couleurIcone(nom) {
  return ICONES[nom]?.c ?? null;
}

// Mélange deux couleurs « #rrggbb » : t = 0 → la première, t = 1 → la seconde
function versRvb(hex) {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
}
function melanger(hex, avec, t) {
  const a = versRvb(hex);
  const b = versRvb(avec);
  return `#${a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}

// Chaque dessin a besoin d'identifiants uniques pour ses dégradés (sinon deux icônes se mélangeraient)
let numero = 0;

// Code SVG (texte) d'une icône. Les données viennent de ce fichier uniquement (jamais de l'utilisateur).
export function iconeSvg(nom, taille = 64) {
  const icone = ICONES[nom];
  if (!icone) return '';
  const id = `pd${numero++}`;
  let defs = '';
  const degrade = (c) => {
    const g = `${id}-${c.slice(1)}`;
    if (!defs.includes(g)) {
      defs += `<radialGradient id="${g}" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="${melanger(c, '#ffffff', 0.3)}"/>`
        + `<stop offset=".6" stop-color="${c}"/><stop offset="1" stop-color="${melanger(c, '#000000', 0.18)}"/></radialGradient>`;
    }
    return `url(#${g})`;
  };
  const dessin = icone.formes.map(([balise, attributs, couleur, trait, extra = '']) => {
    if (balise === 'g') return `<g ${attributs}>`;
    if (balise === '/g') return '</g>';
    // « extra » est écrit en premier : si un attribut apparaît deux fois, c'est le premier qui compte
    return trait
      ? `<${balise} ${extra} ${attributs} fill="none" stroke="${degrade(couleur)}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`
      : `<${balise} ${attributs} fill="${degrade(couleur)}"/>`;
  }).join('');
  return `<svg class="objet" viewBox="0 0 64 64" width="${taille}" height="${taille}" aria-hidden="true">`
    + `<defs>${defs}<filter id="${id}-o" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="4" stdDeviation="4" flood-opacity=".25"/></filter></defs>`
    + `<g filter="url(#${id}-o)">${dessin}</g></svg>`;
}

// Transforme du code SVG en élément du DOM
export function versElement(code) {
  const modele = document.createElement('template');
  modele.innerHTML = code; // sans risque : le code vient de ce fichier, jamais d'un texte saisi
  return modele.content.firstElementChild;
}

// Élément à afficher pour une catégorie : son icône dessinée si on en a une, sinon son emoji
export function iconeDeCategorie(categorie, taille = 30) {
  const nom = iconePourEmoji(categorie?.emoji);
  if (nom) return versElement(iconeSvg(nom, taille));
  const span = document.createElement('span');
  span.className = 'objet objet--emoji';
  span.textContent = categorie?.emoji ?? '❔';
  return span;
}
