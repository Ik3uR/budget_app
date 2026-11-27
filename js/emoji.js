// Reconnaître un emoji tapé au clavier (fonction pure, testée dans Node).
//
// Un emoji peut être fait de plusieurs « caractères » JavaScript : 🏍️ = moto + sélecteur de variante,
// 👨‍👩‍👧 = plusieurs personnages reliés, 🇫🇷 = deux lettres régionales. Intl.Segmenter découpe le texte
// en « graphèmes » (ce que l'œil voit comme un seul symbole) : c'est la bonne unité pour un emoji.

const segmenteur = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('fr', { granularity: 'grapheme' }) : null;

// Pictogramme (😀🏍️❤️…), drapeau (lettres régionales) ou touche numérotée (1️⃣)
const MOTIF_EMOJI = /\p{Extended_Pictographic}|\p{Regional_Indicator}|⃣/u;
// Longueur maximale stockée (en unités JavaScript) : assez pour les emojis composés, pas pour du texte
const LONGUEUR_MAX = 16;

// Renvoie le dernier emoji d'un texte (celui qu'on vient de taper), ou null s'il n'y en a pas
export function extraireEmoji(texte) {
  if (typeof texte !== 'string') return null;
  const nettoye = texte.trim();
  if (!nettoye) return null;
  const graphemes = segmenteur ? [...segmenteur.segment(nettoye)].map((s) => s.segment) : Array.from(nettoye);
  const dernier = graphemes[graphemes.length - 1];
  return MOTIF_EMOJI.test(dernier) && dernier.length <= LONGUEUR_MAX ? dernier : null;
}
