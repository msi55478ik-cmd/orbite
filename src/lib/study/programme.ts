// Programme Terminale D — Côte d'Ivoire (DPFC).
// Contenu COMPLET : les 7 matières, 66 chapitres, chacun avec résumé,
// points clés, formules, cours, quiz (5 questions) et flashcards (6 cartes).
// Même forme que src/data/programme.ts (qu'il remplace à l'intégration).
// Source maths : cours « Top Chrono Maths » (12 leçons DPFC, condense/).
// Les exercices créés pour ce fichier sont étiquetés « original » : ils ne
// sont jamais présentés comme des sujets officiels (bac, devoirs).

// Types repris de Study Agent (src/lib/types.ts) — code de Sam Abou.
export interface Subject {
  id: string;
  name: string;
  short: string;
  color: string;
  description: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  choices: string[];
  /** index (0-based) de la bonne réponse dans choices */
  answer: number;
  explanation: string;
}

export interface FlashcardSeed {
  id: string;
  front: string;
  back: string;
}

export interface Chapter {
  id: string;
  subjectId: string;
  number: number;
  title: string;
  /** résumé du chapitre (2-4 phrases) */
  summary: string;
  keyPoints: string[];
  /** formules clés en texte clair (ex. "lim(x→0) (sin x)/x = 1") */
  formulas?: string[];
  /** texte du cours (paragraphes séparés par \n\n ; **gras** autorisé) */
  lesson: string;
  quiz: QuizQuestion[];
  flashcards: FlashcardSeed[];
}


export const SUBJECTS: Subject[] = [
  { id: 'maths', name: 'Mathématiques', short: 'Maths', color: '#0B5FFF', description: 'Limites, dérivation, intégrales, complexes, probabilités — le cœur du bac D.' },
  { id: 'pc', name: 'Physique-Chimie', short: 'Phys.-Chimie', color: '#7C3AED', description: 'Mécanique, électricité, ondes, acides-bases, cinétique chimique.' },
  { id: 'svt', name: 'SVT', short: 'SVT', color: '#059669', description: 'Génétique, immunologie, régulation, évolution, géologie.' },
  { id: 'philo', name: 'Philosophie', short: 'Philo', color: '#B45309', description: 'Conscience, liberté, devoir, vérité, État, justice.' },
  { id: 'francais', name: 'Français', short: 'Français', color: '#DC2626', description: 'Littérature, argumentation, dissertation, commentaire composé.' },
  { id: 'anglais', name: 'Anglais', short: 'Anglais', color: '#0891B2', description: 'Grammaire, temps, conditionnels, essai, compréhension.' },
  { id: 'hg', name: 'Histoire-Géographie', short: 'Hist.-Géo', color: '#CA8A04', description: 'Décolonisation, guerre froide, mondialisation, Côte d’Ivoire.' },
];

function ch(
  id: string,
  subjectId: string,
  number: number,
  title: string,
  summary: string,
  keyPoints: string[],
  lesson: string,
  quiz: QuizQuestion[] = [],
  flashcards: FlashcardSeed[] = [],
  formulas?: string[],
): Chapter {
  return { id, subjectId, number, title, summary, keyPoints, lesson, quiz, flashcards, formulas };
}

export const CHAPTERS: Chapter[] = [
  // ── MATHÉMATIQUES (12 leçons DPFC — titres exacts du Top Chrono) ──
  ch(
    'maths-l01', 'maths', 1, 'Limites et continuité',
    'Comprendre la notion de limite, calculer les limites usuelles, étudier la continuité et appliquer le théorème des valeurs intermédiaires.',
    [
      'Limite finie ou infinie en un point et à l’infini',
      'Limites usuelles et opérations (sommes, produits, quotients)',
      'Formes indéterminées et levée d’indétermination',
      'Continuité d’une fonction en un point et sur un intervalle',
      'Théorème des valeurs intermédiaires (TVI) et bijection',
    ],
    `La limite d'une fonction décrit son comportement quand x s'approche d'une valeur ou de l'infini. On note lim(x→a) f(x) = L quand f(x) se rapproche de L. Une limite peut être finie ou infinie. Les limites usuelles (fonctions de référence) et les théorèmes d'opérations permettent de calculer la plupart des limites.

Quand les opérations donnent une forme indéterminée (0/0, ∞/∞, ∞−∞, 0×∞), il faut lever l'indétermination : factoriser par le terme dominant, utiliser la quantité conjuguée, ou comparer les croissances (l'exponentielle l'emporte sur les puissances, qui l'emportent sur le logarithme).

Une fonction est continue en a si lim(x→a) f(x) = f(a). Les fonctions usuelles sont continues sur leur domaine. Le théorème des valeurs intermédiaires (TVI) dit que si f est continue sur [a;b] et k est entre f(a) et f(b), alors il existe c dans [a;b] tel que f(c)=k. Il permet de prouver l'existence d'une solution d'une équation et de l'encadrer par balayage.`,
    [
      { id: 'maths-l01-q1', question: 'Que vaut lim(x→+∞) (3x² + 2x) / (x² − 1) ?', choices: ['3', '0', '+∞', '1'], answer: 0, explanation: 'On factorise par x² : (3 + 2/x) / (1 − 1/x²) → 3/1 = 3.' },
      { id: 'maths-l01-q2', question: 'La fonction f(x) = 1/x est-elle continue sur ℝ ?', choices: ['Oui', 'Non, elle n’est pas définie en 0', 'Non, elle a une limite infinie partout', 'Oui, sauf en 1'], answer: 1, explanation: 'f n’est pas définie en 0 : elle est continue sur ]−∞ ; 0[ et sur ]0 ; +∞[.' },
      { id: 'maths-l01-q3', question: 'Que vaut lim(x→0) (sin x)/x ?', choices: ['0', '1', '+∞', '−1'], answer: 1, explanation: 'Limite usuelle : (sin x)/x tend vers 1 en 0.' },
      { id: 'maths-l01-q4', question: 'Quelle forme est indéterminée ?', choices: ['∞ + ∞', '0 × ∞', '1 × ∞', '∞ − 0'], answer: 1, explanation: '0 × ∞ est une forme indéterminée ; les autres ont une limite déterminée.' },
      { id: 'maths-l01-q5', question: 'Le théorème des valeurs intermédiaires permet de…', choices: ['calculer une dérivée', 'prouver l’existence d’une solution de f(x) = k', 'trouver une asymptote', 'dériver une composée'], answer: 1, explanation: 'Si f est continue sur [a;b] et k entre f(a) et f(b), il existe c tel que f(c) = k.' },
    ],
    [
      { id: 'maths-l01-f1', front: 'lim(x→+∞) 1/x = ?', back: '0' },
      { id: 'maths-l01-f2', front: 'lim(x→0) (sin x)/x = ?', back: '1' },
      { id: 'maths-l01-f3', front: 'lim(x→+∞) (e^x)/x = ?', back: '+∞ (l’exponentielle l’emporte sur x)' },
      { id: 'maths-l01-f4', front: 'Une fonction est continue en a si…', back: 'lim(x→a) f(x) = f(a)' },
      { id: 'maths-l01-f5', front: 'TVI : si f continue sur [a;b] et k entre f(a) et f(b), alors…', back: 'il existe c dans [a;b] tel que f(c) = k' },
      { id: 'maths-l01-f6', front: 'Formes indéterminées et comment les lever ?', back: '0/0, ∞/∞, ∞−∞, 0×∞ — factoriser par le terme dominant, quantité conjuguée, croissances comparées' },
    ],
    [
      'lim(x→0) (sin x)/x = 1',
      'lim(x→+∞) (ln x)/x = 0',
      'lim(x→+∞) (e^x)/x^n = +∞',
      'lim(x→0) (e^x − 1)/x = 1',
      'TVI : f continue sur [a;b], k entre f(a) et f(b) ⇒ ∃ c ∈ [a;b], f(c) = k',
    ],
  ),
  ch(
    'maths-l02', 'maths', 2, 'Nombres complexes',
    'Représenter les nombres complexes, calculer module et argument, résoudre des équations dans ℂ.',
    [
      'Forme algébrique a + ib et conjugué',
      'Module et argument, forme trigonométrique',
      'Formule de Moivre et racines n-ièmes',
      'Équations du second degré dans ℂ',
    ],
    `Un nombre complexe s'écrit z = a + ib, où a est la partie réelle, b la partie imaginaire, et i² = −1. Deux complexes sont égaux si leurs parties réelle et imaginaire sont égales. Le conjugué de z est z̄ = a − ib : il sert à rendre un dénominateur réel (on multiplie numérateur et dénominateur par le conjugué du dénominateur) et à calculer le module.

Le module |z| = √(a² + b²) est la distance du point M(z) à l'origine ; il vérifie |z|² = z·z̄ et |z·z'| = |z|·|z'|. L'argument θ de z (z ≠ 0) est l'angle que fait le vecteur OM avec l'axe des réels : cos θ = a/|z| et sin θ = b/|z|. La forme trigonométrique z = r(cos θ + i sin θ) et la forme exponentielle z = r·e^(iθ) rendent les produits, quotients et puissances simples : les modules se multiplient, les arguments s'ajoutent.

La formule de Moivre dit que (cos θ + i sin θ)^n = cos(nθ) + i sin(nθ) ; elle permet de calculer les puissances et les racines n-ièmes (n racines distinctes, régulièrement espacées sur le cercle de rayon ⁿ√r). Les racines de l'unité sont les solutions de z^n = 1 ; le nombre j = e^(2iπ/3) vérifie j² + j + 1 = 0.

Une équation du second degré az² + bz + c = 0 à coefficients réels et discriminant Δ < 0 admet deux solutions complexes conjuguées : z = (−b ± i√|Δ|) / (2a). Plus généralement, tout polynôme se factorise dans ℂ en facteurs du premier degré.`,
    [
      { id: 'maths-l02-q1', question: 'Que vaut (2 + 3i)(2 − 3i) ?', choices: ['13', '4 + 9i', '−5', '4 − 9'], answer: 0, explanation: '(a + ib)(a − ib) = a² + b² = 4 + 9 = 13.' },
      { id: 'maths-l02-q2', question: 'Quel est le module de z = 3 + 4i ?', choices: ['7', '5', '25', '√7'], answer: 1, explanation: '|z| = √(3² + 4²) = √25 = 5.' },
      { id: 'maths-l02-q3', question: 'Quelle est la forme trigonométrique de z = 1 + i ?', choices: ['√2 (cos π/4 + i sin π/4)', '2 (cos π/2 + i sin π/2)', '√2 (cos π/2 + i sin π/2)', '1 + i'], answer: 0, explanation: '|z| = √2, cos θ = sin θ = √2/2 donc θ = π/4.' },
      { id: 'maths-l02-q4', question: 'Que vaut i^2026 ?', choices: ['1', '−1', 'i', '−i'], answer: 1, explanation: 'i^4 = 1 et 2026 = 4×506 + 2, donc i^2026 = i² = −1.' },
      { id: 'maths-l02-q5', question: 'L’équation z² + 4 = 0 admet pour solutions…', choices: ['2 et −2', '2i et −2i', '4i et −4i', 'aucune solution'], answer: 1, explanation: 'z² = −4 = (2i)², donc z = 2i ou z = −2i.' },
    ],
    [
      { id: 'maths-l02-f1', front: 'i² = ?', back: '−1' },
      { id: 'maths-l02-f2', front: 'Module de z = a + ib ?', back: '|z| = √(a² + b²)' },
      { id: 'maths-l02-f3', front: 'z · z̄ = ?', back: '|z|²' },
      { id: 'maths-l02-f4', front: 'Formule de Moivre ?', back: '(cos θ + i sin θ)^n = cos(nθ) + i sin(nθ)' },
      { id: 'maths-l02-f5', front: 'Forme exponentielle de z ?', back: 'z = r·e^(iθ), avec r = |z| et θ = arg(z)' },
      { id: 'maths-l02-f6', front: 'Solutions de z² + 1 = 0 ?', back: 'z = i ou z = −i' },
    ],
    [
      'z = a + ib, z̄ = a − ib, |z| = √(a² + b²)',
      'z · z̄ = |z|²',
      'z = r(cos θ + i sin θ) = r·e^(iθ)',
      'Formule de Moivre : (cos θ + i sin θ)^n = cos(nθ) + i sin(nθ)',
      'e^(iθ) = cos θ + i sin θ (formule d’Euler)',
      'Δ < 0 : z = (−b ± i√|Δ|) / (2a)',
    ],
  ),
  ch(
    'maths-l03', 'maths', 3, 'Dérivabilité',
    'Dériver, interpréter la dérivée, étudier les variations et tracer les tangentes.',
    [
      'Nombre dérivé et tangente',
      'Dérivées usuelles et opérations',
      'Variations et extrema',
      'Dérivée de la composée et de la réciproque',
    ],
    `Le nombre dérivé f′(a) est la limite du taux d'accroissement [f(a+h) − f(a)]/h quand h tend vers 0. Géométriquement, c'est le coefficient directeur de la tangente à la courbe en a, d'équation y = f′(a)(x − a) + f(a). Si la limite n'existe pas (ou diffère à gauche et à droite), la fonction n'est pas dérivable en a : la courbe présente un point anguleux ou une demi-tangente verticale.

Les formules usuelles se retiennent par cœur : (x^n)′ = n·x^(n−1), (1/x)′ = −1/x², (√x)′ = 1/(2√x), (sin x)′ = cos x, (cos x)′ = −sin x, (e^x)′ = e^x, (ln x)′ = 1/x. Les opérations donnent : (u+v)′ = u′+v′, (u·v)′ = u′v + uv′, (u/v)′ = (u′v − uv′)/v², et pour la composée (f∘u)′ = u′ · f′(u), d'où (u^n)′ = n·u′·u^(n−1) et (e^u)′ = u′·e^u.

Le signe de f′ donne les variations de f : f′ > 0 sur un intervalle ⇒ f strictement croissante ; f′ < 0 ⇒ f strictement décroissante. Un changement de signe de f′ en a (de + à −, ou de − à +) donne un extremum local. La dérivée seconde renseigne sur la convexité : f″ > 0 ⇒ courbe convexe (tournée vers le haut), f″ < 0 ⇒ concave ; un point d'inflexion est un point où la convexité change.

Une fonction continue et strictement monotone sur un intervalle admet une fonction réciproque, dont la dérivée vaut (f⁻¹)′(y) = 1 / f′(x) avec y = f(x). L'inégalité des accroissements finis, |f(b) − f(a)| ≤ M|b − a| quand |f′| ≤ M, permet d'encadrer des valeurs de f.`,
    [
      { id: 'maths-l03-q1', question: 'Que vaut la dérivée de f(x) = x³ − 2x ?', choices: ['3x² − 2', 'x² − 2', '3x² + 2', '3x − 2'], answer: 0, explanation: '(x³)′ = 3x² et (−2x)′ = −2.' },
      { id: 'maths-l03-q2', question: 'Quelle est l’équation de la tangente à y = x² au point d’abscisse 1 ?', choices: ['y = 2x − 1', 'y = x + 1', 'y = 2x + 1', 'y = x − 1'], answer: 0, explanation: 'f(1) = 1 et f′(1) = 2, donc y = 2(x − 1) + 1 = 2x − 1.' },
      { id: 'maths-l03-q3', question: 'Si f′(x) > 0 sur ]0 ; 2[ et f′(x) < 0 sur ]2 ; 5[, que dire de f en 2 ?', choices: ['Un minimum local', 'Un maximum local', 'Un point d’inflexion', 'Rien du tout'], answer: 1, explanation: 'f croît puis décroît : f(2) est un maximum local.' },
      { id: 'maths-l03-q4', question: 'Que vaut la dérivée de g(x) = e^(2x) ?', choices: ['e^(2x)', '2e^(2x)', 'e^x', '2x·e^(2x)'], answer: 1, explanation: '(e^u)′ = u′·e^u avec u = 2x, u′ = 2.' },
      { id: 'maths-l03-q5', question: 'Si f″(x) > 0 sur un intervalle, la courbe de f est…', choices: ['concave', 'convexe', 'décroissante', 'constante'], answer: 1, explanation: 'f″ > 0 signifie que f′ croît : la courbe est convexe.' },
    ],
    [
      { id: 'maths-l03-f1', front: 'f′(a) = ?', back: 'lim(h→0) [f(a+h) − f(a)] / h' },
      { id: 'maths-l03-f2', front: 'Tangente en a ?', back: 'y = f′(a)(x − a) + f(a)' },
      { id: 'maths-l03-f3', front: '(u·v)′ = ?', back: 'u′v + uv′' },
      { id: 'maths-l03-f4', front: '(e^u)′ = ?', back: 'u′·e^u' },
      { id: 'maths-l03-f5', front: 'f′ > 0 sur I ⇒ ?', back: 'f strictement croissante sur I' },
      { id: 'maths-l03-f6', front: 'f″ > 0 ⇒ courbe…', back: 'convexe (tournée vers le haut)' },
    ],
    [
      'f′(a) = lim(h→0) [f(a+h) − f(a)] / h',
      'Tangente en a : y = f′(a)(x − a) + f(a)',
      '(u·v)′ = u′v + uv′ ; (u/v)′ = (u′v − uv′) / v²',
      '(f∘u)′ = u′ · f′(u)',
      '(x^n)′ = n·x^(n−1) ; (e^x)′ = e^x ; (ln x)′ = 1/x',
      '(sin x)′ = cos x ; (cos x)′ = −sin x',
    ],
  ),
  ch(
    'maths-l04', 'maths', 4, 'Primitives',
    'Trouver une primitive, utiliser les primitives usuelles et préparer le calcul intégral.',
    [
      'Définition : F′ = f',
      'Primitives usuelles',
      'Primitives de u′·u^n, u′/u, u′·e^u',
      'Primitive et condition initiale',
    ],
    `Une primitive de f sur un intervalle I est une fonction F dérivable sur I telle que F′ = f. Si f admet une primitive, elle en admet une infinité : toutes les primitives de f sont de la forme F + C, où C est une constante réelle. Une condition initiale, par exemple F(0) = 1, choisit une seule primitive dans la famille : c'est l'existence et l'unicité de la primitive vérifiant une condition donnée.

On connaît les primitives des fonctions usuelles : x^n → x^(n+1)/(n+1) (n ≠ −1), 1/x → ln|x|, e^x → e^x, cos x → sin x, sin x → −cos x, 1/(1+x²) → arctan x. La linéarité permet de primitiver une somme terme à terme et de sortir une constante ; en revanche, on ne primitive jamais un produit terme à terme.

Les formes composées se reconnaissent en cherchant u et u′ : u′·u^m → u^(m+1)/(m+1) (m ≠ −1), u′/u → ln|u|, u′·e^u → e^u, u′·cos u → sin u, u′·sin u → −cos u, u′/√u → 2√u, u′/u² → −1/u. Le contrôle le plus rapide est de dériver la primitive trouvée : si on retrouve f, c'est gagné ; sinon, c'est faux.

Les primitives servent à calculer les intégrales (leçon 07) et à résoudre les équations différentielles (leçon 09) : dans les deux cas, la structure est la même, « famille + condition initiale = une solution ».`,
    [
      { id: 'maths-l04-q1', question: 'Une primitive de f(x) = 3x² est…', choices: ['x³', 'x³ + 5', '6x', 'x²'], answer: 1, explanation: 'La dérivée de x³ + 5 est 3x² ; toute primitive est de la forme x³ + C.' },
      { id: 'maths-l04-q2', question: 'Une primitive de f(x) = 1/x sur ]0 ; +∞[ est…', choices: ['ln x', '−1/x²', 'x', 'e^x'], answer: 0, explanation: '(ln x)′ = 1/x.' },
      { id: 'maths-l04-q3', question: 'Une primitive de f(x) = 2x·e^(x²) est…', choices: ['e^(x²)', '2e^(x²)', 'x²·e^(x²)', 'e^(2x)'], answer: 0, explanation: 'Forme u′·e^u avec u = x², u′ = 2x : primitive e^u = e^(x²).' },
      { id: 'maths-l04-q4', question: 'La primitive de f(x) = cos x qui vaut 0 en 0 est…', choices: ['sin x', 'sin x − 1', '−sin x', 'cos x'], answer: 0, explanation: 'Les primitives de cos x sont sin x + C ; sin 0 + C = 0 donne C = 0.' },
      { id: 'maths-l04-q5', question: 'Deux primitives d’une même fonction sur un intervalle diffèrent…', choices: ['d’une constante', 'd’une fonction affine', 'd’un facteur 2', 'elles sont égales'], answer: 0, explanation: 'Si F′ = G′ = f, alors (F − G)′ = 0 donc F − G est constante.' },
    ],
    [
      { id: 'maths-l04-f1', front: 'F est une primitive de f si…', back: 'F′ = f' },
      { id: 'maths-l04-f2', front: 'Primitive de x^n (n ≠ −1) ?', back: 'x^(n+1) / (n+1)' },
      { id: 'maths-l04-f3', front: 'Primitive de u′/u ?', back: 'ln|u|' },
      { id: 'maths-l04-f4', front: 'Primitive de u′·e^u ?', back: 'e^u' },
      { id: 'maths-l04-f5', front: 'Primitive de 1/x ?', back: 'ln|x|' },
      { id: 'maths-l04-f6', front: 'Comment vérifier une primitive ?', back: 'En la dérivant : on doit retrouver f' },
    ],
    [
      'F primitive de f ⇔ F′ = f ; primitives : F + C',
      '∫ x^n dx = x^(n+1)/(n+1) (n ≠ −1)',
      'Primitive de 1/x : ln|x| ; de e^x : e^x',
      'Primitive de u′·u^m : u^(m+1)/(m+1) (m ≠ −1)',
      'Primitive de u′/u : ln|u| ; de u′·e^u : e^u',
      'Primitive de cos x : sin x ; de sin x : −cos x',
    ],
  ),
  ch(
    'maths-l05', 'maths', 5, 'Logarithmes',
    'Étudier ln et log, leurs propriétés algébriques, leurs limites et leurs dérivées.',
    [
      'Définition de ln comme primitive de 1/x',
      'Propriétés : ln(ab) = ln a + ln b',
      'Limites et croissance comparée',
      'Dérivée de ln u et équations',
    ],
    `Le logarithme népérien ln est la primitive de 1/x sur ]0 ; +∞[ qui s'annule en 1 : (ln x)′ = 1/x et ln 1 = 0. Le nombre e est l'unique réel tel que ln e = 1 (e ≈ 2,72). La fonction ln est strictement croissante, c'est une bijection de ]0 ; +∞[ sur ℝ ; sa courbe passe par (1, 0) et (e, 1), elle est concave, avec une asymptote verticale x = 0.

Le logarithme transforme les produits en sommes : ln(ab) = ln a + ln b, ln(a/b) = ln a − ln b, ln(1/a) = −ln a, ln(a^n) = n·ln a, ln(√a) = (1/2)·ln a. Attention, il n'y a pas de formule pour ln(a + b). La dérivée de ln u est (ln u)′ = u′/u (pour u > 0), et une primitive de u′/u est ln|u|.

Les limites de référence sont : ln x → −∞ en 0⁺, ln x → +∞ en +∞, ln x / x → 0 en +∞, x·ln x → 0 en 0⁺, et plus généralement ln x / x^α → 0 en +∞ pour tout α > 0 : le logarithme croît moins vite que toute puissance de x. Le signe de ln x est simple : ln x < 0 sur ]0 ; 1[, ln x = 0 en 1, ln x > 0 sur ]1 ; +∞[. On a aussi l'inégalité ln x ≤ x − 1.

Pour résoudre une équation ou une inéquation logarithmique, on commence toujours par le domaine (les arguments doivent être strictement positifs), puis on utilise ln A = ln B ⇔ A = B et ln A < ln B ⇔ A < B. Le logarithme décimal log (base 10) sert aux échelles : pH, décibels, échelle de Richter.`,
    [
      { id: 'maths-l05-q1', question: 'Que vaut ln(e³) ?', choices: ['3', 'e', '1', 'ln 3'], answer: 0, explanation: 'ln(e^n) = n·ln e = n.' },
      { id: 'maths-l05-q2', question: 'Que vaut ln 8 − ln 2 ?', choices: ['ln 4', 'ln 6', 'ln 10', '4'], answer: 0, explanation: 'ln a − ln b = ln(a/b) = ln(8/2) = ln 4.' },
      { id: 'maths-l05-q3', question: 'Quelle est la dérivée de f(x) = ln(x² + 1) ?', choices: ['2x / (x² + 1)', '1 / (x² + 1)', '2x·ln(x² + 1)', '1 / x'], answer: 0, explanation: '(ln u)′ = u′/u avec u = x² + 1, u′ = 2x.' },
      { id: 'maths-l05-q4', question: 'Que vaut lim(x→+∞) ln x / x ?', choices: ['+∞', '1', '0', '−∞'], answer: 2, explanation: 'Le logarithme croît moins vite que x : la limite est 0.' },
      { id: 'maths-l05-q5', question: 'Résoudre ln x = 2 (x > 0) donne…', choices: ['x = 2', 'x = e²', 'x = ln 2', 'x = 2e'], answer: 1, explanation: 'ln x = 2 ⇔ x = e².' },
    ],
    [
      { id: 'maths-l05-f1', front: 'ln(ab) = ?', back: 'ln a + ln b' },
      { id: 'maths-l05-f2', front: 'ln(a^n) = ?', back: 'n·ln a' },
      { id: 'maths-l05-f3', front: '(ln u)′ = ?', back: 'u′/u' },
      { id: 'maths-l05-f4', front: 'lim(x→+∞) ln x / x = ?', back: '0' },
      { id: 'maths-l05-f5', front: 'ln x ≤ ? (inégalité utile)', back: 'ln x ≤ x − 1' },
      { id: 'maths-l05-f6', front: 'Signe de ln x ?', back: 'négatif sur ]0;1[, nul en 1, positif sur ]1;+∞[' },
    ],
    [
      'ln(ab) = ln a + ln b ; ln(a/b) = ln a − ln b',
      'ln(a^n) = n·ln a ; ln(√a) = (1/2)·ln a',
      '(ln x)′ = 1/x ; (ln u)′ = u′/u',
      'lim(x→0⁺) ln x = −∞ ; lim(x→+∞) ln x = +∞',
      'lim(x→+∞) ln x / x = 0 ; lim(x→0⁺) x·ln x = 0',
      'ln x ≤ x − 1',
    ],
  ),
  ch(
    'maths-l06', 'maths', 6, 'Exponentielles et puissances',
    'Étudier exp, ses propriétés, les puissances et les croissances comparées.',
    [
      'Définition de exp comme réciproque de ln',
      'Propriétés : e^(a+b) = e^a · e^b',
      'Limites et croissance comparée',
      'Fonctions puissances x ↦ x^α',
    ],
    `L'exponentielle exp est la fonction réciproque du logarithme népérien : exp(ln x) = x pour x > 0 et ln(e^x) = x pour tout x réel. On note e^x. Elle est strictement croissante, c'est une bijection de ℝ sur ]0 ; +∞[ : e^x > 0 toujours, e^0 = 1, e^1 = e ≈ 2,72. Sa courbe est convexe, passe par (0, 1) et (1, e), avec une asymptote horizontale y = 0 en −∞ et la tangente y = x + 1 en 0. On a e^x ≥ x + 1.

L'exponentielle transforme les sommes en produits : e^(a+b) = e^a · e^b, e^(a−b) = e^a / e^b, e^(−a) = 1/e^a, (e^a)^n = e^(na). Sa dérivée est remarquable : exp′ = exp, et (e^u)′ = u′·e^u. Les limites de référence sont : e^x → 0 en −∞, e^x → +∞ en +∞, e^x / x → +∞ en +∞, x·e^x → 0 en −∞, (e^x − 1)/x → 1 en 0.

Les croissances comparées se résument ainsi : ln x << puissances de x << exponentielle. Pour n ≥ 1 entier : x^n / e^x → 0 et ln x / x^n → 0 en +∞. C'est l'ordre à connaître pour lever les indéterminations : l'exponentielle l'emporte sur tout.

Les fonctions puissances x ↦ x^α (α réel) se définissent par x^α = e^(α·ln x) sur ]0 ; +∞[ ; leur dérivée est (x^α)′ = α·x^(α−1), et elles vérifient x^α · x^β = x^(α+β) et (x^α)^β = x^(αβ). De même, a^x = e^(x·ln a) pour a > 0, de dérivée (ln a)·a^x. Pour résoudre une équation exponentielle : e^A = e^B ⇔ A = B, et e^A = c (c > 0) ⇔ A = ln c ; aucune solution si c ≤ 0.`,
    [
      { id: 'maths-l06-q1', question: 'Que vaut e^(ln 5) ?', choices: ['5', 'ln 5', 'e', '1'], answer: 0, explanation: 'exp et ln sont réciproques : e^(ln 5) = 5.' },
      { id: 'maths-l06-q2', question: 'Que vaut e^(2x) · e^(−x) ?', choices: ['e^x', 'e^(3x)', 'e^(−2x²)', '1'], answer: 0, explanation: 'e^a · e^b = e^(a+b) : 2x + (−x) = x.' },
      { id: 'maths-l06-q3', question: 'Quelle est la dérivée de f(x) = e^(−3x) ?', choices: ['e^(−3x)', '−3e^(−3x)', '3e^(−3x)', '−3x·e^(−3x)'], answer: 1, explanation: '(e^u)′ = u′·e^u avec u = −3x, u′ = −3.' },
      { id: 'maths-l06-q4', question: 'Que vaut lim(x→+∞) x² / e^x ?', choices: ['+∞', '1', '0', '2'], answer: 2, explanation: 'L’exponentielle l’emporte sur toute puissance : la limite est 0.' },
      { id: 'maths-l06-q5', question: 'Résoudre e^x = 7 donne…', choices: ['x = 7', 'x = ln 7', 'x = e^7', 'aucune solution'], answer: 1, explanation: 'e^x = 7 ⇔ x = ln 7 (7 > 0).' },
    ],
    [
      { id: 'maths-l06-f1', front: 'e^(a+b) = ?', back: 'e^a · e^b' },
      { id: 'maths-l06-f2', front: '(e^u)′ = ?', back: 'u′·e^u' },
      { id: 'maths-l06-f3', front: 'lim(x→+∞) e^x / x = ?', back: '+∞' },
      { id: 'maths-l06-f4', front: 'x^α = ?', back: 'e^(α·ln x)' },
      { id: 'maths-l06-f5', front: '(x^α)′ = ?', back: 'α·x^(α−1)' },
      { id: 'maths-l06-f6', front: 'Croissances comparées (ordre) ?', back: 'ln x << x^n << e^x' },
    ],
    [
      'e^(a+b) = e^a · e^b ; e^(−a) = 1/e^a ; (e^a)^n = e^(na)',
      'exp′ = exp ; (e^u)′ = u′·e^u',
      'lim(x→−∞) e^x = 0 ; lim(x→+∞) e^x = +∞',
      'lim(x→+∞) x^n / e^x = 0 ; lim(x→+∞) ln x / x^n = 0',
      'x^α = e^(α·ln x) ; (x^α)′ = α·x^(α−1)',
      'e^x ≥ x + 1',
    ],
  ),
  ch(
    'maths-l07', 'maths', 7, 'Calcul intégral',
    'Calculer des intégrales, utiliser la relation de Chasles, intégrer par parties et calculer des aires.',
    [
      'Intégrale et primitive : ∫a^b f = F(b) − F(a)',
      'Propriétés : linéarité, Chasles, positivité',
      'Intégration par parties',
      'Aire sous une courbe et valeur moyenne',
    ],
    `L'intégrale de f entre a et b, notée ∫a^b f(x) dx, est la limite des sommes de Riemann de f sur [a;b] (f continue). On a ∫a^a f = 0 et ∫a^b f = −∫b^a f ; la variable d'intégration est muette. Le théorème fondamental dit que si F est une primitive de f, alors ∫a^b f = F(b) − F(a) : le +C s'annule, n'importe quelle primitive convient. La fonction aire Φ(x) = ∫a^x f(t) dt est dérivable, de dérivée f, avec Φ(a) = 0.

Les propriétés à connaître sont la linéarité (∫(f+g) = ∫f + ∫g, ∫kf = k∫f), la relation de Chasles (∫a^b f = ∫a^c f + ∫c^b f pour tout c), la positivité (si a < b et f ≥ 0 alors ∫a^b f ≥ 0) et la croissance (f ≤ g ⇒ ∫f ≤ ∫g). La valeur moyenne de f sur [a;b] est m = (1/(b−a))·∫a^b f ; il existe c dans [a;b] tel que f(c) = m. On a aussi |∫a^b f| ≤ ∫a^b |f|.

L'intégration par parties s'écrit ∫a^b u′v = [uv]a^b − ∫a^b uv′ (u et v dérivables à dérivées continues). Le choix de ce qu'on dérive et de ce qu'on primitive se fait par l'aide-mémoire ALPES : on dérive en priorité les fonctions en A (arcs, comme arctan) puis L (ln), on primitive E (exp) et S (sin/cos). Le changement de variable affine donne ∫a^b f(αt+β) dt = (1/α)(F(αb+β) − F(αa+β)) : on change toujours les bornes en même temps que la variable.

Géométriquement, l'aire sous la courbe vaut ∫a^b |f| ; entre deux courbes, l'aire vaut ∫a^b |f − g|, après avoir étudié le signe de f − g. Attention : le signe n'est pas l'aire — par exemple ∫0^(2π) sin x dx = 0 alors que l'aire vaut 4. Sur [−a;a], une fonction paire donne ∫(−a)^a f = 2∫0^a f et une fonction impaire donne 0. Une intégrale peut s'encadrer sans se calculer, par les bornes de f ou par comparaison.`,
    [
      { id: 'maths-l07-q1', question: 'Que vaut ∫0^1 2x dx ?', choices: ['1', '2', '0', '1/2'], answer: 0, explanation: 'Une primitive de 2x est x² : 1² − 0² = 1.' },
      { id: 'maths-l07-q2', question: 'Que vaut ∫0^π sin x dx ?', choices: ['0', '1', '2', '−1'], answer: 2, explanation: 'Une primitive de sin x est −cos x : (−cos π) − (−cos 0) = 1 + 1 = 2.' },
      { id: 'maths-l07-q3', question: 'L’intégration par parties de ∫0^1 x·e^x dx donne…', choices: ['1', 'e', '0', 'e − 1'], answer: 0, explanation: 'On dérive x et on primitive e^x : [x·e^x]0^1 − ∫0^1 e^x = e − (e − 1) = 1.' },
      { id: 'maths-l07-q4', question: 'Que vaut ∫a^b f(x) dx + ∫b^c f(x) dx ?', choices: ['∫a^c f(x) dx', '∫a^b f(x) dx', '0', '∫b^a f(x) dx'], answer: 0, explanation: 'C’est la relation de Chasles.' },
      { id: 'maths-l07-q5', question: 'La valeur moyenne de f sur [a ; b] est…', choices: ['(1/(b−a))·∫a^b f', '∫a^b f', 'F(b) − F(a)', '(b−a)·∫a^b f'], answer: 0, explanation: 'm = (1/(b−a))·∫a^b f(x) dx.' },
    ],
    [
      { id: 'maths-l07-f1', front: '∫a^b f = ?', back: 'F(b) − F(a), où F est une primitive de f' },
      { id: 'maths-l07-f2', front: 'Relation de Chasles ?', back: '∫a^b f = ∫a^c f + ∫c^b f' },
      { id: 'maths-l07-f3', front: 'Intégration par parties ?', back: '∫ u′v = [uv] − ∫ uv′' },
      { id: 'maths-l07-f4', front: 'Valeur moyenne de f sur [a;b] ?', back: 'm = (1/(b−a))·∫a^b f' },
      { id: 'maths-l07-f5', front: 'Aire entre deux courbes ?', back: '∫a^b |f − g|' },
      { id: 'maths-l07-f6', front: 'f impaire sur [−a;a] : ∫(−a)^a f = ?', back: '0' },
    ],
    [
      '∫a^b f(x) dx = F(b) − F(a)',
      '∫a^b f = ∫a^c f + ∫c^b f (Chasles)',
      '∫ u′v = [uv] − ∫ uv′ (intégration par parties)',
      'Valeur moyenne : m = (1/(b−a))·∫a^b f',
      'Aire sous la courbe : ∫a^b |f| ; entre deux courbes : ∫a^b |f − g|',
      'f paire sur [−a;a] : ∫(−a)^a f = 2∫0^a f ; f impaire : 0',
    ],
  ),
  ch(
    'maths-l08', 'maths', 8, 'Suites numériques',
    'Étudier les suites : monotonie, convergence, suites arithmétiques et géométriques, récurrence.',
    [
      'Suites arithmétiques et géométriques',
      'Monotonie et convergence',
      'Raisonnement par récurrence',
      'Limites de suites et théorèmes',
    ],
    `Une suite est une fonction de ℕ dans ℝ. Elle peut être définie explicitement (u_n = f(n)) ou par récurrence (u_0 donné et u_{n+1} = f(u_n)). Une suite est majorée s'il existe un plafond, minorée s'il existe un plancher, bornée si elle est les deux. Elle est monotone si elle garde toujours le même sens de variation. Une suite converge vers ℓ si ses termes finissent par se coller à ℓ et y rester ; sinon elle diverge. Quand la limite existe, elle est unique.

Une suite arithmétique ajoute une raison r à chaque terme : u_n = u_0 + n·r, et la somme des n+1 premiers termes vaut S_n = (n+1)(u_0 + u_n)/2. Une suite géométrique multiplie par q : u_n = u_0·q^n, et S_n = u_0·(1 − q^(n+1))/(1 − q) pour q ≠ 1. Une suite arithmético-géométrique u_{n+1} = a·u_n + b se ramène à une suite géométrique par l'auxiliaire v_n = u_n − ℓ, où ℓ = b/(1−a) est le point fixe.

Les théorèmes de convergence des suites monotones (admis) disent : croissante majorée ⇒ converge ; décroissante minorée ⇒ converge ; croissante non majorée ⇒ +∞ ; décroissante non minorée ⇒ −∞. Pour les limites, on utilise les limites par les fonctions (si u_n = f(n) et f(x) → ℓ en +∞, alors u_n → ℓ), le théorème d'encadrement (gendarmes) et les théorèmes de comparaison. Les suites de référence : q^n → 0 si |q| < 1, → +∞ si q > 1, diverge si q ≤ −1 ; n^α → +∞ si α > 0, → 0 si α < 0 ; et les croissances comparées ln n << n^α << a^n (a > 1).

Le raisonnement par récurrence prouve une propriété pour tout n : on l'initialise (n = 0 ou 1) puis on montre l'hérédité (si elle est vraie au rang n, elle est vraie au rang n+1). Pour une suite récurrente u_{n+1} = f(u_n), si u_n → ℓ et f est continue, alors ℓ = f(ℓ) : on cherche la limite après avoir prouvé la convergence, jamais avant. Deux suites adjacentes (l'une croissante, l'autre décroissante, avec v_n − u_n → 0) convergent vers la même limite ℓ, avec u_n ≤ ℓ ≤ v_n.`,
    [
      { id: 'maths-l08-q1', question: 'Une suite arithmétique a u_0 = 3 et r = 4. Que vaut u_5 ?', choices: ['23', '19', '15', '27'], answer: 0, explanation: 'u_n = u_0 + nr : u_5 = 3 + 5×4 = 23.' },
      { id: 'maths-l08-q2', question: 'Une suite géométrique a u_0 = 2 et q = 3. Que vaut u_4 ?', choices: ['54', '162', '24', '81'], answer: 1, explanation: 'u_n = u_0·q^n : u_4 = 2×3^4 = 2×81 = 162.' },
      { id: 'maths-l08-q3', question: 'Que vaut lim (1/2)^n quand n → +∞ ?', choices: ['+∞', '1', '0', '1/2'], answer: 2, explanation: '|q| < 1 ⇒ q^n → 0.' },
      { id: 'maths-l08-q4', question: 'Une suite croissante et majorée…', choices: ['diverge vers +∞', 'converge', 'est constante', 'diverge sans limite'], answer: 1, explanation: 'Théorème des suites monotones : croissante majorée ⇒ convergente.' },
      { id: 'maths-l08-q5', question: 'Pour prouver une propriété par récurrence, il faut…', choices: ['seulement l’initialisation', 'l’initialisation et l’hérédité', 'seulement l’hérédité', 'calculer les 10 premiers termes'], answer: 1, explanation: 'La récurrence exige l’initialisation puis l’hérédité.' },
    ],
    [
      { id: 'maths-l08-f1', front: 'Suite arithmétique : u_n = ?', back: 'u_0 + n·r' },
      { id: 'maths-l08-f2', front: 'Suite géométrique : u_n = ?', back: 'u_0·q^n' },
      { id: 'maths-l08-f3', front: 'Somme S_n d’une suite géométrique (q ≠ 1) ?', back: 'u_0·(1 − q^(n+1)) / (1 − q)' },
      { id: 'maths-l08-f4', front: 'q^n → ? si |q| < 1', back: '0' },
      { id: 'maths-l08-f5', front: 'Croissante majorée ⇒ ?', back: 'converge' },
      { id: 'maths-l08-f6', front: 'Point fixe d’une suite récurrente ?', back: 'si u_n → ℓ et f continue, ℓ = f(ℓ)' },
    ],
    [
      'Arithmétique : u_n = u_0 + n·r ; S_n = (n+1)(u_0 + u_n)/2',
      'Géométrique : u_n = u_0·q^n ; S_n = u_0·(1 − q^(n+1))/(1 − q) (q ≠ 1)',
      'Arithmético-géométrique : point fixe ℓ = b/(1−a), v_n = u_n − ℓ géométrique',
      'q^n : |q| < 1 ⇒ 0 ; q > 1 ⇒ +∞ ; q = 1 ⇒ 1 ; q ≤ −1 ⇒ divergente',
      'Croissante majorée ⇒ converge ; décroissante minorée ⇒ converge',
      'Croissances comparées : ln n << n^α << a^n (a > 1, α > 0)',
    ],
  ),
  ch(
    'maths-l09', 'maths', 9, 'Équations différentielles',
    'Résoudre y′ = ay + b et y″ + ω²y = 0, avec les conditions initiales et les applications.',
    [
      'Équation y′ = ay : solutions Ce^(ax)',
      'Équation y′ = ay + b et solution particulière',
      'Équation y″ + ω²y = 0 (cos, sin)',
      'Modélisation : croissance, charge, oscillations',
    ],
    `Une équation différentielle est une équation dont l'inconnue est une fonction, qui fait intervenir la fonction et ses dérivées. L'ordre est la dérivée la plus élevée qui intervient. Une solution est une fonction dérivable (une ou deux fois selon l'ordre) qui vérifie l'équation pour tout x de son domaine. Justifier qu'une fonction est solution, c'est dériver et substituer dans l'équation. La méthode générale est : classifier, écrire la famille de solutions, utiliser les conditions initiales (1 pour l'ordre 1, 2 pour l'ordre 2), vérifier par substitution, conclure en phrase.

Pour l'ordre 1, l'équation f′ + a·f = 0 (a réel) a pour solutions f(x) = C·e^(−a·x). Avec un second membre constant, f′ + a·f = b (a ≠ 0) a pour solutions f(x) = b/a + C·e^(−a·x) : b/a est l'équilibre (la solution constante), et le terme C·e^(−a·x) est l'écart à l'équilibre, qui s'amortit. Une condition initiale détermine la constante C.

Pour l'ordre 2, f″ = 0 donne les fonctions affines f(x) = a·x + b. L'équation f″ + ω²·f = 0 (ω réel non nul) a pour solutions A·cos(ωx) + B·sin(ωx) : ce sont des sinusoïdes, le modèle des oscillations (pendule, ressort). L'équation f″ − ω²·f = 0 donne A·e^(ωx) + B·e^(−ωx). Plus généralement, f″ + m·f = 0 donne des cosinus et sinus si m > 0, des exponentielles si m < 0, des fonctions affines si m = 0. Le signe devant ω² change tout.

Ces équations modélisent la croissance d'une population (y′ = a·y), la charge d'un condensateur (y′ + y/(RC) = E/(RC)), la désintégration radioactive et les oscillations mécaniques et électriques. Dans chaque cas, la condition initiale (valeur à t = 0, vitesse initiale) choisit la solution unique dans la famille.`,
    [
      { id: 'maths-l09-q1', question: 'Les solutions de y′ = 3y sont…', choices: ['y = C·e^(3x)', 'y = C·e^(−3x)', 'y = 3x + C', 'y = C·e^x'], answer: 0, explanation: 'y′ = ay donne y = C·e^(ax) avec a = 3.' },
      { id: 'maths-l09-q2', question: 'Les solutions de y′ + 2y = 6 sont…', choices: ['y = 3 + C·e^(−2x)', 'y = 6 + C·e^(2x)', 'y = 3 + C·e^(2x)', 'y = C·e^(−2x)'], answer: 0, explanation: 'Équilibre b/a = 6/2 = 3, écart C·e^(−2x).' },
      { id: 'maths-l09-q3', question: 'Les solutions de y″ + 4y = 0 sont…', choices: ['A·cos(2x) + B·sin(2x)', 'A·e^(2x) + B·e^(−2x)', 'A·cos(4x) + B·sin(4x)', 'A·x + B'], answer: 0, explanation: 'ω² = 4 donc ω = 2 : A·cos(2x) + B·sin(2x).' },
      { id: 'maths-l09-q4', question: 'La solution de y′ = −y avec y(0) = 5 est…', choices: ['5e^(−x)', '5e^x', '−5e^(−x)', '5 − x'], answer: 0, explanation: 'y = C·e^(−x) et y(0) = C = 5.' },
      { id: 'maths-l09-q5', question: 'Combien de conditions initiales faut-il pour une équation d’ordre 2 ?', choices: ['1', '2', '0', '3'], answer: 1, explanation: 'Deux constantes (A et B) à déterminer : il faut deux conditions.' },
    ],
    [
      { id: 'maths-l09-f1', front: 'Solutions de y′ = ay ?', back: 'y = C·e^(ax)' },
      { id: 'maths-l09-f2', front: 'Solutions de y′ + ay = b (a ≠ 0) ?', back: 'y = b/a + C·e^(−ax)' },
      { id: 'maths-l09-f3', front: 'Solutions de y″ + ω²y = 0 ?', back: 'y = A·cos(ωx) + B·sin(ωx)' },
      { id: 'maths-l09-f4', front: 'Solutions de y″ = 0 ?', back: 'y = ax + b' },
      { id: 'maths-l09-f5', front: 'Solutions de y″ − ω²y = 0 ?', back: 'y = A·e^(ωx) + B·e^(−ωx)' },
      { id: 'maths-l09-f6', front: 'Méthode de résolution ?', back: 'classifier → famille → conditions initiales → vérifier' },
    ],
    [
      'y′ = ay : y = C·e^(ax)',
      'y′ + ay = b (a ≠ 0) : y = b/a + C·e^(−ax)',
      'y″ = 0 : y = ax + b',
      'y″ + ω²y = 0 : y = A·cos(ωx) + B·sin(ωx)',
      'y″ − ω²y = 0 : y = A·e^(ωx) + B·e^(−ωx)',
      'y″ + my = 0 : m > 0 sinusoïdes, m < 0 exponentielles, m = 0 affines',
    ],
  ),
  ch(
    'maths-l10', 'maths', 10, 'Statistiques à deux variables',
    'Ajuster un nuage de points par une droite (moindres carrés), interpréter la corrélation.',
    [
      'Nuage de points et point moyen',
      'Covariance et coefficient de corrélation',
      'Droite de régression (moindres carrés)',
      'Prévision et limites de l’ajustement',
    ],
    `Pour deux variables X et Y observées sur n individus, on représente le nuage de points (x_i ; y_i). Les séries marginales donnent les moyennes x̄ et ȳ, les variances V(X) = moyenne des x² − x̄² et V(Y) (on divise par n, jamais par n−1), et les écarts-types σ(X) = √V(X) et σ(Y). Le point moyen G(x̄ ; ȳ) est le centre du nuage : toute droite de régression passe par G.

La covariance Cov(X, Y) = moyenne des x_i·y_i − x̄·ȳ mesure le sens de la liaison : positive si X et Y varient dans le même sens, négative sinon. Le coefficient de corrélation linéaire r = Cov / (σ(X)·σ(Y)) est compris entre −1 et 1 ; son signe donne le sens, sa valeur absolue donne la force de la liaison linéaire. La convention du bac : la corrélation est forte si |r| > 0,87. Mais corrélation n'est pas causalité, et r = 0 n'exclut pas un lien non linéaire.

La droite de régression de Y en X, obtenue par la méthode des moindres carrés, a pour équation y = a·x + b avec a = Cov / V(X) et b = ȳ − a·x̄ ; elle passe par G et exige V(X) ≠ 0. La droite de régression de X en Y est x = a′·y + b′ avec a′ = Cov / V(Y) et b′ = x̄ − a′·ȳ ; elle passe aussi par G, et a·a′ = r². Les deux droites ne coïncident que si |r| = 1 : c'est la question posée qui décide de la droite à utiliser.

La prévision y_0 = a·x_0 + b n'est fiable que si |r| > 0,87 ; l'interpolation (à l'intérieur des données) est raisonnable, l'extrapolation (loin des données) est fragile. Le nombre r² est la part de variance expliquée par l'ajustement. Si le nuage est courbe et les y_i > 0, on peut poser z_i = ln y_i, ajuster une droite sur (x ; z), puis revenir à y = e^(a·x+b) : c'est l'ajustement par changement de variable.`,
    [
      { id: 'maths-l10-q1', question: 'Le point moyen G a pour coordonnées…', choices: ['(x̄ ; ȳ)', '(0 ; 0)', '(σ(X) ; σ(Y))', '(min X ; min Y)'], answer: 0, explanation: 'G est le point des moyennes : G(x̄ ; ȳ).' },
      { id: 'maths-l10-q2', question: 'Si r = 0,95, la liaison linéaire est…', choices: ['faible', 'forte et positive', 'forte et négative', 'nulle'], answer: 1, explanation: '|r| > 0,87 : corrélation forte ; r > 0 : positive.' },
      { id: 'maths-l10-q3', question: 'La droite de régression de Y en X passe par…', choices: ['l’origine', 'le point moyen G', 'le point (1 ; 1)', 'le maximum du nuage'], answer: 1, explanation: 'Toute droite de régression passe par le point moyen G.' },
      { id: 'maths-l10-q4', question: 'La pente a de la droite de Y en X vaut…', choices: ['Cov / V(X)', 'Cov / V(Y)', 'r · σ(X)', 'V(X) / Cov'], answer: 0, explanation: 'a = Cov(X,Y) / V(X).' },
      { id: 'maths-l10-q5', question: 'Une corrélation forte entre X et Y prouve-t-elle que X cause Y ?', choices: ['Oui, toujours', 'Non, corrélation ≠ causalité', 'Oui, si r = 1', 'Non, sauf si r > 0,9'], answer: 1, explanation: 'La corrélation mesure une liaison, pas une cause : un facteur tiers peut expliquer les deux.' },
    ],
    [
      { id: 'maths-l10-f1', front: 'Point moyen G ?', back: 'G(x̄ ; ȳ)' },
      { id: 'maths-l10-f2', front: 'Cov(X, Y) = ?', back: 'moyenne des x_i·y_i − x̄·ȳ' },
      { id: 'maths-l10-f3', front: 'r = ?', back: 'Cov / (σ(X)·σ(Y)), entre −1 et 1' },
      { id: 'maths-l10-f4', front: 'Droite de Y en X : a = ?', back: 'a = Cov / V(X), b = ȳ − a·x̄' },
      { id: 'maths-l10-f5', front: 'Corrélation forte si… ?', back: '|r| > 0,87 (convention du bac)' },
      { id: 'maths-l10-f6', front: 'a · a′ = ?', back: 'r² (produit des deux pentes de régression)' },
    ],
    [
      'x̄ = Σx_i/n ; V(X) = moyenne des x² − x̄² ; σ(X) = √V(X)',
      'Cov(X, Y) = moyenne des x_i·y_i − x̄·ȳ',
      'r = Cov / (σ(X)·σ(Y)) ; −1 ≤ r ≤ 1',
      'Droite de Y en X : y = ax + b, a = Cov/V(X), b = ȳ − a·x̄',
      'Droite de X en Y : x = a′y + b′, a′ = Cov/V(Y), b′ = x̄ − a′·ȳ',
      'a·a′ = r² ; corrélation forte si |r| > 0,87',
    ],
  ),
  ch(
    'maths-l11', 'maths', 11, 'Probabilité conditionnelle et variable aléatoire',
    'Conditionner, appliquer Bayes, étudier une variable aléatoire (espérance, variance, loi binomiale).',
    [
      'Probabilité conditionnelle P(A|B)',
      'Formule des probabilités totales et Bayes',
      'Variable aléatoire : loi, espérance, variance',
      'Loi binomiale et loi normale (aperçu)',
    ],
    `La probabilité conditionnelle P(A|B) = P(A∩B)/P(B) (avec P(B) ≠ 0) mesure la chance de A sachant que B est réalisé. On a donc P(A∩B) = P(A)·P_A(B) : c'est la formule des probabilités composées, lue sur un arbre pondéré. Si B_1, …, B_n forment un système complet (ils partitionnent l'univers), la formule des probabilités totales donne P(B) = Σ P(B_i)·P_{B_i}(B). La formule de Bayes renverse le conditionnement : P_B(A) = P(A)·P_A(B) / P(B) — elle sert à retrouver la cause probable d'un effet observé, comme dans les tests médicaux.

Deux événements sont indépendants si P(A∩B) = P(A)·P(B) : l'un ne change pas la probabilité de l'autre. Il ne faut pas confondre indépendance et incompatibilité : des événements incompatibles (A∩B = ∅) ne sont jamais indépendants (sauf probabilité nulle). Le complémentaire donne P(Ā) = 1 − P(A), et la réunion P(A∪B) = P(A) + P(B) − P(A∩B).

Une variable aléatoire X associe un nombre à chaque issue ; sa loi est le tableau des valeurs x_i et des probabilités P(X = x_i), dont la somme vaut 1. Son espérance E(X) = Σ x_i·P(X = x_i) est la moyenne des valeurs ; sa variance V(X) = E(X²) − E(X)² mesure la dispersion, et l'écart-type σ(X) = √V(X). On a E(aX + b) = a·E(X) + b et V(aX + b) = a²·V(X).

Un schéma de Bernoulli répète n fois une épreuve à deux issues (succès de probabilité p, échec 1−p), indépendamment. Le nombre de succès X suit la loi binomiale B(n ; p) : P(X = k) = C(n ; k)·p^k·(1−p)^(n−k), avec E(X) = n·p et V(X) = n·p·(1−p). La probabilité d'au moins un succès est P(X ≥ 1) = 1 − (1−p)^n. Pour trouver le plus petit n tel que P(X ≥ 1) dépasse un seuil s, on résout n > ln(1−s)/ln(1−p) en renversant le sens car ln(1−p) < 0.`,
    [
      { id: 'maths-l11-q1', question: 'On lance un dé équilibré. P(obtenir 6 | obtenir un nombre pair) = ?', choices: ['1/6', '1/3', '1/2', '2/3'], answer: 1, explanation: 'Parmi les pairs {2,4,6}, un seul est 6 : 1/3.' },
      { id: 'maths-l11-q2', question: 'Si P(A) = 0,4 et P_A(B) = 0,5, que vaut P(A∩B) ?', choices: ['0,2', '0,9', '0,1', '0,8'], answer: 0, explanation: 'P(A∩B) = P(A)·P_A(B) = 0,4×0,5 = 0,2.' },
      { id: 'maths-l11-q3', question: 'X suit B(10 ; 0,3). Que vaut E(X) ?', choices: ['3', '10', '0,3', '2,1'], answer: 0, explanation: 'E(X) = n·p = 10×0,3 = 3.' },
      { id: 'maths-l11-q4', question: 'Si V(X) = 4, que vaut V(2X + 1) ?', choices: ['9', '16', '8', '4'], answer: 1, explanation: 'V(aX + b) = a²·V(X) = 4×4 = 16.' },
      { id: 'maths-l11-q5', question: 'A et B sont indépendants si…', choices: ['P(A∩B) = P(A)·P(B)', 'A∩B = ∅', 'P(A|B) = 0', 'P(A) = P(B)'], answer: 0, explanation: 'L’indépendance se définit par P(A∩B) = P(A)·P(B).' },
    ],
    [
      { id: 'maths-l11-f1', front: 'P(A|B) = ?', back: 'P(A∩B) / P(B)' },
      { id: 'maths-l11-f2', front: 'Formule de Bayes ?', back: 'P_B(A) = P(A)·P_A(B) / P(B)' },
      { id: 'maths-l11-f3', front: 'E(X) = ?', back: 'Σ x_i·P(X = x_i)' },
      { id: 'maths-l11-f4', front: 'V(X) = ?', back: 'E(X²) − E(X)²' },
      { id: 'maths-l11-f5', front: 'Loi binomiale : P(X = k) = ?', back: 'C(n;k)·p^k·(1−p)^(n−k)' },
      { id: 'maths-l11-f6', front: 'Binomiale B(n;p) : E et V ?', back: 'E = np ; V = np(1−p)' },
    ],
    [
      'P(A|B) = P(A∩B)/P(B) ; P(A∩B) = P(A)·P_A(B)',
      'P(B) = Σ P(B_i)·P_{B_i}(B) (probabilités totales)',
      'P_B(A) = P(A)·P_A(B)/P(B) (Bayes)',
      'E(X) = Σ x_i·P(X = x_i) ; V(X) = E(X²) − E(X)² ; σ(X) = √V(X)',
      'E(aX + b) = a·E(X) + b ; V(aX + b) = a²·V(X)',
      'B(n;p) : P(X = k) = C(n;k)·p^k·(1−p)^(n−k) ; E = np ; V = np(1−p)',
    ],
  ),
  ch(
    'maths-l12', 'maths', 12, 'Complexes et géométrie du plan',
    'Utiliser les complexes en géométrie : affixes, transformations, lieux géométriques.',
    [
      'Affixe d’un point et d’un vecteur',
      'Translation, rotation, homothétie en complexes',
      'Module et argument en géométrie',
      'Lieux et ensembles de points',
    ],
    `À tout point M du plan on associe son affixe z, et à tout vecteur u son affixe. Le module donne les distances : |z_B − z_A| = AB. L'argument donne les angles : arg((z_C − z_A)/(z_B − z_A)) est l'angle orienté (AB, AC). Ainsi, deux points sont alignés avec un troisième si le quotient est réel, deux vecteurs sont parallèles si leur quotient est réel, perpendiculaires si leur quotient est imaginaire pur.

Les transformations s'écrivent simplement en complexes. Une translation de vecteur b : z′ = z + b. Une symétrie centrale de centre z_0 : z′ = −z + 2z_0. Une homothétie de centre ω et de rapport λ : z′ − ω = λ(z − ω). Une rotation de centre ω et d'angle θ : z′ − ω = e^(iθ)(z − ω). Une similitude directe est z′ = a·z + b (a ≠ 0) : son rapport est k = |a|, son angle θ = arg a, et son centre est z_Ω = b/(1−a) si a ≠ 1. Elle multiplie les distances par k, les aires par k² et conserve les angles.

Les caractérisations par quotient sont très utiles au bac : un triangle est rectangle isocèle en A si le quotient (z_C − z_A)/(z_B − z_A) vaut ±i ; il est équilatéral si ce quotient vaut e^(±iπ/3). Quatre points sont cocycliques ou alignés si leur birapport est réel. Pour trouver l'image d'un ensemble par une transformation, il suffit de l'image de ses éléments caractéristiques : un segment par ses extrémités, une droite par deux points, un cercle par son centre et son rayon multiplié par k.

Les lieux géométriques s'écrivent avec le module et l'argument : |z − a| = r est le cercle de centre a et de rayon r ; |z − a| = |z − b| est la médiatrice de [AB] ; arg(z − a) = θ est une demi-droite d'origine a. La composée de deux similitudes S_2 ∘ S_1 multiplie les rapports et additionne les angles (a = a_2·a_1) ; l'ordre compte. Un lieu peut aussi se voir comme l'image d'un ensemble connu par une transformation : l'image d'un segment est un segment.`,
    [
      { id: 'maths-l12-q1', question: 'Si z_A = 1 et z_B = 1 + 3i, que vaut AB ?', choices: ['3', '4', '√10', '1'], answer: 0, explanation: 'AB = |z_B − z_A| = |3i| = 3.' },
      { id: 'maths-l12-q2', question: 'La rotation de centre O et d’angle π/2 s’écrit…', choices: ['z′ = i·z', 'z′ = −z', 'z′ = z + i', 'z′ = e^(iπ)·z'], answer: 0, explanation: 'e^(iπ/2) = i, donc z′ = i·z.' },
      { id: 'maths-l12-q3', question: 'L’ensemble |z − 2| = 3 est…', choices: ['une droite', 'le cercle de centre 2 et de rayon 3', 'un point', 'une demi-droite'], answer: 1, explanation: '|z − a| = r : cercle de centre a, rayon r.' },
      { id: 'maths-l12-q4', question: 'Une similitude directe z′ = 2i·z + 1 a pour rapport…', choices: ['2', 'i', '1', '√2'], answer: 0, explanation: 'Le rapport est |a| = |2i| = 2.' },
      { id: 'maths-l12-q5', question: 'L’ensemble |z − a| = |z − b| est…', choices: ['le cercle de diamètre [AB]', 'la médiatrice de [AB]', 'la droite (AB)', 'le segment [AB]'], answer: 1, explanation: 'Les points équidistants de A et B forment la médiatrice de [AB].' },
    ],
    [
      { id: 'maths-l12-f1', front: 'AB en fonction des affixes ?', back: 'AB = |z_B − z_A|' },
      { id: 'maths-l12-f2', front: 'Rotation de centre ω, angle θ ?', back: 'z′ − ω = e^(iθ)(z − ω)' },
      { id: 'maths-l12-f3', front: 'Similitude directe : rapport et angle ?', back: 'k = |a|, θ = arg a' },
      { id: 'maths-l12-f4', front: '|z − a| = r : quel ensemble ?', back: 'cercle de centre a, rayon r' },
      { id: 'maths-l12-f5', front: 'Triangle rectangle isocèle en A : quotient ?', back: '(z_C − z_A)/(z_B − z_A) = ±i' },
      { id: 'maths-l12-f6', front: 'Homothétie de centre ω, rapport λ ?', back: 'z′ − ω = λ(z − ω)' },
    ],
    [
      'AB = |z_B − z_A| ; angle (AB, AC) = arg((z_C − z_A)/(z_B − z_A))',
      'Translation : z′ = z + b ; symétrie centrale : z′ = −z + 2z_0',
      'Homothétie : z′ − ω = λ(z − ω) ; rotation : z′ − ω = e^(iθ)(z − ω)',
      'Similitude directe : z′ = az + b ; k = |a|, θ = arg a, centre b/(1−a)',
      '|z − a| = r : cercle ; |z − a| = |z − b| : médiatrice',
      'Rectangle isocèle en A : quotient = ±i ; équilatéral : quotient = e^(±iπ/3)',
    ],
  ),
  // ── PHYSIQUE-CHIMIE ──
  ch(
    'pc-01', 'pc', 1, 'Cinématique du point',
    'Décrire un mouvement : position, vitesse, accélération, mouvements rectilignes et circulaires.',
    [
      'Vecteurs position, vitesse, accélération',
      'Mouvement rectiligne uniforme et uniformément varié',
      'Mouvement circulaire',
      'Référentiels',
    ],
    `La cinématique décrit le mouvement sans s'occuper de ses causes. On repère un point par son vecteur position OM(t). La vitesse est la dérivée de la position par rapport au temps : v = d(OM)/dt ; l'accélération est la dérivée de la vitesse : a = dv/dt = d²(OM)/dt². Dans un référentiel donné, la trajectoire est l'ensemble des positions successives du point.

Un mouvement rectiligne uniforme (MRU) a une vitesse constante : x(t) = v·t + x_0, l'accélération est nulle. Un mouvement rectiligne uniformément varié (MRUV) a une accélération constante a : v(t) = a·t + v_0 et x(t) = (1/2)·a·t² + v_0·t + x_0. On en tire la relation utile v² − v_0² = 2·a·(x − x_0), qui relie vitesse et position sans le temps.

En mouvement circulaire, on repère le point par l'angle θ(t). La vitesse angulaire est ω = dθ/dt et la vitesse linéaire v = R·ω, où R est le rayon. En mouvement circulaire uniforme, ω est constante, la vitesse a un module constant mais change de direction : l'accélération est centripète, dirigée vers le centre, de module a = v²/R = R·ω². La période est T = 2π/ω = 2πR/v.

Le choix du référentiel est essentiel : un mouvement est uniforme dans un référentiel et peut être accéléré dans un autre. Le référentiel terrestre est approximativement galiléen pour les mouvements de courte durée ; le référentiel géocentrique et le référentiel héliocentrique servent pour les mouvements des planètes et des satellites.`,
    [
      { id: 'pc-01-q1', question: 'La vitesse est…', choices: ['la dérivée de la position par rapport au temps', 'la dérivée de l’accélération', 'le produit masse × accélération', 'l’intégrale de la position'], answer: 0, explanation: 'v = d(OM)/dt ; l’accélération est la dérivée de la vitesse.' },
      { id: 'pc-01-q2', question: 'En MRUV d’accélération a = 2 m/s², partant du repos, quelle vitesse après 5 s ?', choices: ['10 m/s', '5 m/s', '2,5 m/s', '25 m/s'], answer: 0, explanation: 'v = a·t + v_0 = 2×5 + 0 = 10 m/s.' },
      { id: 'pc-01-q3', question: 'En mouvement circulaire uniforme, l’accélération est…', choices: ['nulle', 'tangentielle', 'centripète, vers le centre', 'centrifuge, vers l’extérieur'], answer: 2, explanation: 'La vitesse change de direction : l’accélération est centripète, de module v²/R.' },
      { id: 'pc-01-q4', question: 'Un mobile parcourt 100 m en 4 s à vitesse constante. Sa vitesse est…', choices: ['25 m/s', '400 m/s', '4 m/s', '20 m/s'], answer: 0, explanation: 'v = distance / temps = 100/4 = 25 m/s.' },
      { id: 'pc-01-q5', question: 'La relation v² − v_0² = 2a(x − x_0) sert pour…', choices: ['le MRU', 'le MRUV sans utiliser le temps', 'le mouvement circulaire', 'la chute libre seulement'], answer: 1, explanation: 'Elle relie vitesse et position dans un MRUV sans faire intervenir le temps.' },
    ],
    [
      { id: 'pc-01-f1', front: 'Vitesse v = ?', back: 'd(OM)/dt' },
      { id: 'pc-01-f2', front: 'Accélération a = ?', back: 'dv/dt' },
      { id: 'pc-01-f3', front: 'MRU : x(t) = ?', back: 'v·t + x_0' },
      { id: 'pc-01-f4', front: 'MRUV : v(t) et x(t) ?', back: 'v = a·t + v_0 ; x = (1/2)·a·t² + v_0·t + x_0' },
      { id: 'pc-01-f5', front: 'Circulaire uniforme : a = ?', back: 'v²/R = R·ω² (centripète)' },
      { id: 'pc-01-f6', front: 'Période T en circulaire ?', back: 'T = 2π/ω = 2πR/v' },
    ],
    [
      'v = d(OM)/dt ; a = dv/dt',
      'MRU : x(t) = v·t + x_0',
      'MRUV : v(t) = a·t + v_0 ; x(t) = (1/2)·a·t² + v_0·t + x_0',
      'v² − v_0² = 2·a·(x − x_0)',
      'Circulaire : v = R·ω ; a = v²/R = R·ω² (centripète)',
      'T = 2π/ω = 2πR/v',
    ],
  ),
  ch(
    'pc-02', 'pc', 2, 'Dynamique — lois de Newton',
    'Appliquer les lois de Newton : principe d’inertie, F = ma, actions réciproques.',
    [
      'Principe d’inertie',
      'F = m·a et référentiel galiléen',
      'Poids, réaction, frottements',
      'Chute libre et projectile',
    ],
    `La dynamique relie les forces au mouvement. La première loi de Newton, le principe d'inertie, dit que dans un référentiel galiléen, un point matériel isolé (aucune force) ou pseudo-isolé (forces qui se compensent) a un mouvement rectiligne uniforme : sa vitesse est constante. Inversement, si le mouvement est rectiligne uniforme, les forces se compensent.

La deuxième loi est la relation fondamentale de la dynamique : dans un référentiel galiléen, la somme vectorielle des forces appliquées à un point matériel vaut m·a, où m est la masse et a l'accélération. Pour appliquer cette loi, on fait le bilan des forces (poids P = m·g, réaction normale du support, tension d'un fil, frottements), on choisit un repère, puis on projette la relation sur les axes : on obtient les équations du mouvement, que l'on intègre pour trouver vitesse et position.

La troisième loi, le principe des actions réciproques, dit que si A exerce une force F sur B, alors B exerce sur A une force −F, de même direction, de sens opposé. Les deux forces s'appliquent à des objets différents : elles ne se compensent pas.

Les applications classiques sont la chute libre (seul le poids agit : a = g, mouvement uniformément varié vertical), le projectile (a = g aussi, trajectoire parabolique : x = v_0·cos α·t et y = −(1/2)·g·t² + v_0·sin α·t + y_0), le plan incliné et le pendule. La masse est une grandeur d'inertie : plus elle est grande, plus il faut de force pour obtenir la même accélération.`,
    [
      { id: 'pc-02-q1', question: 'La deuxième loi de Newton s’écrit…', choices: ['ΣF = m·a', 'ΣF = m·v', 'ΣF = 0 toujours', 'F = m·g'], answer: 0, explanation: 'Dans un référentiel galiléen, la somme des forces vaut m·a.' },
      { id: 'pc-02-q2', question: 'Une force de 10 N agit sur une masse de 2 kg. L’accélération est…', choices: ['5 m/s²', '20 m/s²', '2 m/s²', '0,2 m/s²'], answer: 0, explanation: 'a = F/m = 10/2 = 5 m/s².' },
      { id: 'pc-02-q3', question: 'En chute libre (sans air), l’accélération vaut…', choices: ['0', 'g ≈ 9,8 m/s² vers le bas', 'g vers le haut', 'elle dépend de la masse'], answer: 1, explanation: 'Seul le poids agit : a = g, indépendante de la masse.' },
      { id: 'pc-02-q4', question: 'Le principe d’inertie dit que…', choices: ['tout corps accélère', 'un corps isolé garde une vitesse constante', 'la masse augmente avec la vitesse', 'les forces se compensent toujours'], answer: 1, explanation: 'Sans force (ou forces compensées), le mouvement est rectiligne uniforme.' },
      { id: 'pc-02-q5', question: 'La trajectoire d’un projectile (sans air) est…', choices: ['une droite', 'une parabole', 'un cercle', 'une spirale'], answer: 1, explanation: 'x croît linéairement et y est quadratique en t : la trajectoire est parabolique.' },
    ],
    [
      { id: 'pc-02-f1', front: '2e loi de Newton ?', back: 'ΣF = m·a (référentiel galiléen)' },
      { id: 'pc-02-f2', front: 'Poids P = ?', back: 'm·g' },
      { id: 'pc-02-f3', front: '3e loi de Newton ?', back: 'action = −réaction (forces opposées, objets différents)' },
      { id: 'pc-02-f4', front: 'Chute libre : a = ?', back: 'g ≈ 9,8 m/s²' },
      { id: 'pc-02-f5', front: 'Projectile : x(t) et y(t) ?', back: 'x = v_0·cos α·t ; y = −(1/2)·g·t² + v_0·sin α·t + y_0' },
      { id: 'pc-02-f6', front: 'Principe d’inertie ?', back: 'corps isolé : mouvement rectiligne uniforme' },
    ],
    [
      'ΣF = m·a (référentiel galiléen)',
      'Poids : P = m·g',
      'Chute libre : a = g ; v = g·t + v_0 ; y = (1/2)·g·t² + v_0·t + y_0',
      'Projectile : x = v_0·cos α·t ; y = −(1/2)·g·t² + v_0·sin α·t + y_0',
      'Action-réaction : F_A/B = −F_B/A',
    ],
  ),
  ch(
    'pc-03', 'pc', 3, 'Travail et énergie',
    'Calculer le travail d’une force, l’énergie cinétique et potentielle, et appliquer la conservation.',
    [
      'Travail d’une force constante',
      'Énergie cinétique et théorème',
      'Énergie potentielle et mécanique',
      'Conservation et dissipation',
    ],
    `Le travail d'une force constante F sur un déplacement AB est W = F·AB·cos α, où α est l'angle entre la force et le déplacement. Si la force est dans le sens du déplacement (α < 90°), le travail est moteur (positif) ; si elle s'y oppose (α > 90°), il est résistant (négatif) ; si elle est perpendiculaire (α = 90°), le travail est nul. Le travail du poids ne dépend que de la différence d'altitude : W(P) = m·g·(z_A − z_B). La puissance est le travail par unité de temps : P = W/Δt, en watts.

L'énergie cinétique d'un point matériel de masse m et de vitesse v est E_c = (1/2)·m·v². Le théorème de l'énergie cinétique dit que la variation d'énergie cinétique entre deux points vaut le travail de toutes les forces : ΔE_c = ΣW. Il permet de trouver une vitesse sans connaître le temps ni l'accélération.

L'énergie potentielle de pesanteur est E_p = m·g·z (à une constante près, selon le niveau de référence z = 0). L'énergie mécanique est E_m = E_c + E_p. En l'absence de frottement, l'énergie mécanique se conserve : E_m est constante, l'énergie cinétique se transforme en énergie potentielle et réciproquement. Avec des frottements, une partie de l'énergie mécanique se dissipe en chaleur : ΔE_m = W(frottements) < 0.

Ces outils s'appliquent à la chute d'un corps (vitesse d'arrivée v = √(2·g·h)), au pendule (vitesse maximale au point bas), au toboggan, au looping et au ressort, où l'énergie potentielle élastique est E_p = (1/2)·k·x².`,
    [
      { id: 'pc-03-q1', question: 'Le travail d’une force constante vaut…', choices: ['F·AB·cos α', 'F·AB·sin α', 'F + AB', 'F / AB'], answer: 0, explanation: 'W = F·AB·cos α, α étant l’angle entre la force et le déplacement.' },
      { id: 'pc-03-q2', question: 'L’énergie cinétique d’une masse de 2 kg à 3 m/s est…', choices: ['9 J', '6 J', '3 J', '18 J'], answer: 0, explanation: 'E_c = (1/2)·m·v² = 0,5×2×9 = 9 J.' },
      { id: 'pc-03-q3', question: 'Sans frottement, l’énergie mécanique…', choices: ['augmente', 'diminue', 'se conserve', 'devient nulle'], answer: 2, explanation: 'Sans force non conservative, E_m = E_c + E_p est constante.' },
      { id: 'pc-03-q4', question: 'Le travail du poids entre deux points dépend…', choices: ['du chemin suivi', 'seulement de la différence d’altitude', 'de la vitesse', 'de la masse seulement'], answer: 1, explanation: 'W(P) = m·g·(z_A − z_B) : seul le dénivelé compte.' },
      { id: 'pc-03-q5', question: 'Une bille tombe de 5 m sans frottement (g = 10 m/s²). Sa vitesse d’arrivée est…', choices: ['10 m/s', '5 m/s', '25 m/s', '50 m/s'], answer: 0, explanation: 'Conservation de E_m : (1/2)v² = g·h ⇒ v = √(2·10·5) = 10 m/s.' },
    ],
    [
      { id: 'pc-03-f1', front: 'Travail d’une force constante ?', back: 'W = F·AB·cos α' },
      { id: 'pc-03-f2', front: 'Énergie cinétique ?', back: 'E_c = (1/2)·m·v²' },
      { id: 'pc-03-f3', front: 'Théorème de l’énergie cinétique ?', back: 'ΔE_c = ΣW (travail de toutes les forces)' },
      { id: 'pc-03-f4', front: 'Énergie potentielle de pesanteur ?', back: 'E_p = m·g·z' },
      { id: 'pc-03-f5', front: 'Énergie mécanique ?', back: 'E_m = E_c + E_p ; se conserve sans frottement' },
      { id: 'pc-03-f6', front: 'Vitesse de chute de hauteur h ?', back: 'v = √(2·g·h)' },
    ],
    [
      'W = F·AB·cos α',
      'E_c = (1/2)·m·v²',
      'ΔE_c = ΣW (théorème de l’énergie cinétique)',
      'E_p = m·g·z ; E_m = E_c + E_p',
      'Travail du poids : W(P) = m·g·(z_A − z_B)',
      'Chute de hauteur h : v = √(2·g·h)',
    ],
  ),
  ch(
    'pc-04', 'pc', 4, 'Oscillations mécaniques',
    'Étudier le pendule et le ressort : période, énergie, résonance.',
    [
      'Pendule simple et période',
      'Oscillateur harmonique (ressort)',
      'Énergie des oscillations',
      'Amortissement et résonance',
    ],
    `Le pendule simple est une masse m suspendue à un fil de longueur L. Pour les petites oscillations (angle inférieur à environ 10°), son mouvement est sinusoïdal et sa période vaut T = 2π·√(L/g) : elle ne dépend ni de la masse ni de l'amplitude, seulement de la longueur et de g. C'est le principe des horloges à balancier. L'équation du mouvement est θ″ + (g/L)·θ = 0.

Le ressort horizontal (masse m, raideur k) est l'oscillateur harmonique de référence : son équation est x″ + (k/m)·x = 0, de pulsation propre ω_0 = √(k/m) et de période T = 2π·√(m/k). La solution est x(t) = X_m·cos(ω_0·t + φ), où X_m est l'amplitude et φ la phase à l'origine. La vitesse est maximale au passage par la position d'équilibre, nulle aux extrémités.

L'énergie mécanique de l'oscillateur se conserve en l'absence de frottement : elle oscille entre énergie cinétique (1/2)·m·v² et énergie potentielle élastique (1/2)·k·x², avec E_m = (1/2)·k·X_m². À l'équilibre (x = 0), toute l'énergie est cinétique ; aux extrémités, toute l'énergie est potentielle.

Avec des frottements, l'amplitude décroît : c'est l'amortissement. Si on excite l'oscillateur avec une force périodique, l'amplitude devient maximale quand la fréquence d'excitation égale la fréquence propre : c'est la résonance. La résonance peut être utile (accorder un instrument, un récepteur radio) ou destructrice (pont qui entre en résonance sous le vent).`,
    [
      { id: 'pc-04-q1', question: 'La période d’un pendule simple de longueur L vaut…', choices: ['2π·√(L/g)', '2π·√(g/L)', '2π·√(m/g)', '2π·L/g'], answer: 0, explanation: 'T = 2π·√(L/g) pour les petites oscillations.' },
      { id: 'pc-04-q2', question: 'Si on quadruple la longueur d’un pendule, sa période…', choices: ['double', 'quadruple', 'est divisée par 2', 'ne change pas'], answer: 0, explanation: 'T ∝ √L : √4 = 2, la période double.' },
      { id: 'pc-04-q3', question: 'La période d’un ressort (m, k) vaut…', choices: ['2π·√(m/k)', '2π·√(k/m)', '2π·√(m·k)', '2π·m/k'], answer: 0, explanation: 'T = 2π/ω_0 avec ω_0 = √(k/m), donc T = 2π·√(m/k).' },
      { id: 'pc-04-q4', question: 'Dans un oscillateur non amorti, l’énergie mécanique…', choices: ['décroît', 'se conserve', 'devient nulle', 'augmente'], answer: 1, explanation: 'E_m = (1/2)·k·X_m² est constante ; elle oscille entre E_c et E_p.' },
      { id: 'pc-04-q5', question: 'La résonance se produit quand…', choices: ['l’amplitude est nulle', 'la fréquence d’excitation égale la fréquence propre', 'le frottement est maximal', 'la masse est nulle'], answer: 1, explanation: 'L’amplitude est maximale quand l’excitation est à la fréquence propre.' },
    ],
    [
      { id: 'pc-04-f1', front: 'Période du pendule simple ?', back: 'T = 2π·√(L/g)' },
      { id: 'pc-04-f2', front: 'Période du ressort ?', back: 'T = 2π·√(m/k)' },
      { id: 'pc-04-f3', front: 'Pulsation propre du ressort ?', back: 'ω_0 = √(k/m)' },
      { id: 'pc-04-f4', front: 'Solution x(t) de l’oscillateur ?', back: 'x(t) = X_m·cos(ω_0·t + φ)' },
      { id: 'pc-04-f5', front: 'Énergie mécanique de l’oscillateur ?', back: 'E_m = (1/2)·k·X_m²' },
      { id: 'pc-04-f6', front: 'Résonance : quand ?', back: 'fréquence d’excitation = fréquence propre' },
    ],
    [
      'Pendule simple : T = 2π·√(L/g) (petites oscillations)',
      'Ressort : ω_0 = √(k/m) ; T = 2π·√(m/k)',
      'x(t) = X_m·cos(ω_0·t + φ)',
      'E_p élastique = (1/2)·k·x² ; E_m = (1/2)·k·X_m²',
      'Équation : x″ + (k/m)·x = 0 ; θ″ + (g/L)·θ = 0',
    ],
  ),
  ch(
    'pc-05', 'pc', 5, 'Électricité : condensateur et bobine',
    'Charger un condensateur, étudier la bobine, les circuits RC, RL et RLC.',
    [
      'Condensateur : q = C·u',
      'Charge et décharge (RC)',
      'Bobine et circuit RL',
      'Oscillations électriques RLC',
    ],
    `Un condensateur est constitué de deux armatures conductrices séparées par un isolant. Il stocke une charge q proportionnelle à la tension à ses bornes : q = C·u, où C est la capacité en farads. L'énergie stockée est E = (1/2)·C·u². Quand on le branche à un générateur à travers une résistance, il se charge progressivement ; quand on le débranche, il se décharge.

Dans un circuit RC (résistance R, capacité C), la charge suit une exponentielle : u_C(t) = E·(1 − e^(−t/τ)) à la charge et u_C(t) = E·e^(−t/τ) à la décharge, avec la constante de temps τ = R·C. Après τ, le condensateur est chargé à 63 % ; après 5τ, il est pratiquement chargé (99 %). L'équation différentielle est R·C·(du_C/dt) + u_C = E. La constante de temps se mesure graphiquement : c'est l'abscisse où la tangente à l'origine coupe l'asymptote.

Une bobine est un enroulement de fil ; elle s'oppose aux variations du courant : la tension à ses bornes est u_L = L·(di/dt), où L est l'inductance en henrys. Elle stocke l'énergie E = (1/2)·L·i². Dans un circuit RL, le courant s'établit exponentiellement : i(t) = (E/R)·(1 − e^(−t/τ)) avec τ = L/R. À l'ouverture du circuit, la bobine peut produire une surtension : c'est pourquoi on protège les interrupteurs.

En circuit RLC série, les oscillations électriques sont analogues aux oscillations mécaniques : la charge q vérifie q″ + (R/L)·q′ + (1/(LC))·q = 0. Sans résistance (LC idéal), la période propre est T_0 = 2π·√(L·C) ; avec résistance, les oscillations s'amortissent, et pour une grande résistance le régime devient apériodique.`,
    [
      { id: 'pc-05-q1', question: 'La charge d’un condensateur vaut…', choices: ['q = C·u', 'q = u/C', 'q = C/u', 'q = C·i'], answer: 0, explanation: 'q = C·u, avec C la capacité en farads.' },
      { id: 'pc-05-q2', question: 'La constante de temps d’un circuit RC vaut…', choices: ['R·C', 'R/C', 'C/R', 'R + C'], answer: 0, explanation: 'τ = R·C (en secondes si R en ohms et C en farads).' },
      { id: 'pc-05-q3', question: 'Après un temps t = τ, un condensateur en charge est chargé à…', choices: ['100 %', '63 %', '37 %', '50 %'], answer: 1, explanation: 'u = E(1 − e^(−1)) ≈ 0,63·E.' },
      { id: 'pc-05-q4', question: 'La tension aux bornes d’une bobine idéale vaut…', choices: ['L·i', 'L·(di/dt)', 'i/L', 'R·i'], answer: 1, explanation: 'u_L = L·(di/dt) : la bobine s’oppose aux variations du courant.' },
      { id: 'pc-05-q5', question: 'La période propre d’un circuit LC vaut…', choices: ['2π·√(L·C)', '2π·√(L/C)', '2π·L·C', '√(L·C)'], answer: 0, explanation: 'T_0 = 2π·√(L·C), analogue à 2π·√(m/k).' },
    ],
    [
      { id: 'pc-05-f1', front: 'Condensateur : q = ?', back: 'C·u' },
      { id: 'pc-05-f2', front: 'Énergie d’un condensateur ?', back: 'E = (1/2)·C·u²' },
      { id: 'pc-05-f3', front: 'Constante de temps RC ?', back: 'τ = R·C' },
      { id: 'pc-05-f4', front: 'Bobine : u_L = ?', back: 'L·(di/dt)' },
      { id: 'pc-05-f5', front: 'Constante de temps RL ?', back: 'τ = L/R' },
      { id: 'pc-05-f6', front: 'Période propre LC ?', back: 'T_0 = 2π·√(L·C)' },
    ],
    [
      'q = C·u ; E = (1/2)·C·u²',
      'Charge RC : u_C = E·(1 − e^(−t/τ)) ; décharge : u_C = E·e^(−t/τ)',
      'τ = R·C (circuit RC) ; τ = L/R (circuit RL)',
      'u_L = L·(di/dt) ; E_bobine = (1/2)·L·i²',
      'Circuit LC : T_0 = 2π·√(L·C)',
    ],
  ),
  ch(
    'pc-06', 'pc', 6, 'Ondes mécaniques et lumineuses',
    'Décrire les ondes : célérité, longueur d’onde, interférences, diffraction.',
    [
      'Onde progressive et célérité',
      'Longueur d’onde et fréquence',
      'Interférences et diffraction',
      'Effet Doppler',
    ],
    `Une onde est une perturbation qui se propage dans un milieu en transportant de l'énergie, sans transporter de matière : chaque point du milieu oscille autour de sa position d'équilibre. Une onde progressive se déplace à une célérité v qui dépend du milieu (environ 340 m/s pour le son dans l'air, 3·10⁸ m/s pour la lumière dans le vide). La célérité est liée à la longueur d'onde λ et à la fréquence f (ou à la période T) par v = λ·f = λ/T. La fréquence est imposée par la source ; la longueur d'onde change si la célérité change (par exemple en changeant de milieu).

Une onde est périodique dans le temps (période T) et dans l'espace (longueur d'onde λ). Deux points distants d'un nombre entier de longueurs d'onde vibrent en phase ; distants d'une demi-longueur d'onde, ils vibrent en opposition de phase. Les ondes transversales (la perturbation est perpendiculaire à la propagation, comme une corde ou la lumière) s'opposent aux ondes longitudinales (perturbation parallèle, comme le son).

Quand deux ondes cohérentes (même fréquence, différence de phase constante) se superposent, elles interfèrent : en certains points elles s'ajoutent (interférences constructives, franges brillantes), en d'autres elles s'annulent (interférences destructives, franges sombres). Pour les fentes d'Young, l'interfrange vaut i = λ·D/a, où D est la distance aux fentes et a leur écartement. La diffraction se produit quand une onde rencontre un obstacle ou une ouverture de taille comparable à sa longueur d'onde : l'onde s'étale. Pour une fente de largeur a, l'écart angulaire de la tache centrale est θ = λ/a.

L'effet Doppler est le décalage de la fréquence perçue quand la source ou l'observateur se déplace : le son d'une ambulance est plus aigu quand elle s'approche, plus grave quand elle s'éloigne. En astronomie, le décalage vers le rouge de la lumière des galaxies prouve l'expansion de l'Univers.`,
    [
      { id: 'pc-06-q1', question: 'La célérité d’une onde vaut…', choices: ['λ·f', 'λ/f', 'f/λ', 'λ + f'], answer: 0, explanation: 'v = λ·f = λ/T.' },
      { id: 'pc-06-q2', question: 'Une onde sonore de fréquence 340 Hz dans l’air (v = 340 m/s) a une longueur d’onde de…', choices: ['1 m', '340 m', '0,1 m', '10 m'], answer: 0, explanation: 'λ = v/f = 340/340 = 1 m.' },
      { id: 'pc-06-q3', question: 'Deux ondes cohérentes en opposition de phase donnent…', choices: ['une interférence constructive', 'une interférence destructive', 'une diffraction', 'un effet Doppler'], answer: 1, explanation: 'Elles s’annulent : interférence destructive (frange sombre).' },
      { id: 'pc-06-q4', question: 'La diffraction est d’autant plus marquée que…', choices: ['l’ouverture est grande devant λ', 'l’ouverture est de l’ordre de λ', 'la fréquence est nulle', 'l’onde est longitudinale'], answer: 1, explanation: 'La diffraction apparaît quand l’obstacle ou l’ouverture est comparable à λ.' },
      { id: 'pc-06-q5', question: 'L’effet Doppler…', choices: ['change la célérité de l’onde', 'décale la fréquence perçue si source ou observateur bouge', 'annule l’onde', 'ne concerne que la lumière'], answer: 1, explanation: 'Le mouvement relatif décale la fréquence perçue (son plus aigu en approche).' },
    ],
    [
      { id: 'pc-06-f1', front: 'Célérité v = ?', back: 'λ·f = λ/T' },
      { id: 'pc-06-f2', front: 'Longueur d’onde λ = ?', back: 'v/f' },
      { id: 'pc-06-f3', front: 'Interfrange (fentes d’Young) ?', back: 'i = λ·D/a' },
      { id: 'pc-06-f4', front: 'Diffraction par une fente : θ = ?', back: 'λ/a' },
      { id: 'pc-06-f5', front: 'Une onde transporte…', back: 'de l’énergie, sans transporter de matière' },
      { id: 'pc-06-f6', front: 'Célérité du son dans l’air ? de la lumière dans le vide ?', back: '≈ 340 m/s ; 3·10⁸ m/s' },
    ],
    [
      'v = λ·f = λ/T',
      'Interfrange (Young) : i = λ·D/a',
      'Diffraction par une fente : θ = λ/a',
      'Son dans l’air : v ≈ 340 m/s ; lumière dans le vide : c = 3·10⁸ m/s',
    ],
  ),
  ch(
    'pc-07', 'pc', 7, 'Acides et bases',
    'Définir pH, couples acide/base, dosages et solutions tampons.',
    [
      'pH et autoprotolyse de l’eau',
      'Couples acide/base et Ka',
      'Dosage acido-basique',
      'Solutions tampons',
    ],
    `Un acide est une espèce qui peut céder un proton H⁺, une base une espèce qui peut en capter un. Un couple acide/base est formé d'un acide et de sa base conjuguée, qui diffèrent d'un proton : par exemple CH₃COOH / CH₃COO⁻, NH₄⁺ / NH₃, H₃O⁺ / H₂O, H₂O / HO⁻. L'eau est amphotère : elle peut jouer le rôle d'acide et de base. L'autoprotolyse de l'eau, 2H₂O ⇌ H₃O⁺ + HO⁻, a pour constante Ke = [H₃O⁺]·[HO⁻] = 10⁻¹⁴ à 25 °C.

Le pH mesure l'acidité : pH = −log[H₃O⁺]. À 25 °C, une solution est acide si pH < 7, neutre si pH = 7, basique si pH > 7. Le pH se mesure avec un pH-mètre ou du papier indicateur. La force d'un acide se mesure par la constante d'acidité Ka du couple : Ka = [base]·[H₃O⁺]/[acide], et pKa = −log Ka. Plus le pKa est petit, plus l'acide est fort. Le diagramme de prédominance indique quelle espèce du couple domine selon le pH : l'acide domine si pH < pKa, la base si pH > pKa ; à pH = pKa, les deux concentrations sont égales.

Un dosage acido-basique détermine la concentration inconnue d'une solution en la faisant réagir avec une solution titrante de concentration connue. À l'équivalence, les réactifs ont été introduits dans les proportions stœchiométriques : n(acide) = n(base) pour une réaction 1:1. On repère l'équivalence par un indicateur coloré bien choisi (sa zone de virage doit contenir le pH à l'équivalence) ou par suivi pH-métrique (saut de pH).

Une solution tampon est un mélange d'un acide faible et de sa base conjuguée en quantités comparables : son pH varie peu quand on ajoute un peu d'acide, de base ou d'eau. Son pH est proche du pKa du couple. Le sang est un système tampon (pH ≈ 7,4), essentiel à la vie.`,
    [
      { id: 'pc-07-q1', question: 'Le pH se définit par…', choices: ['pH = −log[H₃O⁺]', 'pH = log[H₃O⁺]', 'pH = [H₃O⁺]', 'pH = 14 − [HO⁻]'], answer: 0, explanation: 'pH = −log[H₃O⁺] (concentrations en mol/L).' },
      { id: 'pc-07-q2', question: 'Une solution de pH 3 est…', choices: ['basique', 'neutre', 'acide', 'tampom'], answer: 2, explanation: 'pH < 7 : solution acide.' },
      { id: 'pc-07-q3', question: 'La base conjuguée de CH₃COOH est…', choices: ['CH₃COO⁻', 'CH₃COOH₂⁺', 'CO₂', 'CH₄'], answer: 0, explanation: 'L’acide perd un proton : CH₃COOH → CH₃COO⁻ + H⁺.' },
      { id: 'pc-07-q4', question: 'À l’équivalence d’un dosage acide fort / base forte, on a…', choices: ['n(acide) = n(base)', 'pH = 0', 'la solution est bleue', 'n(acide) = 2·n(base)'], answer: 0, explanation: 'Les réactifs sont introduits dans les proportions stœchiométriques.' },
      { id: 'pc-07-q5', question: 'Une solution tampon…', choices: ['a un pH qui varie beaucoup', 'résiste aux variations de pH', 'est toujours acide', 'ne contient que de l’eau'], answer: 1, explanation: 'Mélange acide faible / base conjuguée : son pH varie peu.' },
    ],
    [
      { id: 'pc-07-f1', front: 'pH = ?', back: '−log[H₃O⁺]' },
      { id: 'pc-07-f2', front: 'Ke (autoprotolyse de l’eau, 25 °C) ?', back: '[H₃O⁺]·[HO⁻] = 10⁻¹⁴' },
      { id: 'pc-07-f3', front: 'Ka d’un couple acide/base ?', back: 'Ka = [base]·[H₃O⁺] / [acide] ; pKa = −log Ka' },
      { id: 'pc-07-f4', front: 'Espèce dominante selon le pH ?', back: 'acide si pH < pKa ; base si pH > pKa' },
      { id: 'pc-07-f5', front: 'À l’équivalence (1:1) ?', back: 'n(acide) = n(base)' },
      { id: 'pc-07-f6', front: 'Solution tampon = ?', back: 'acide faible + sa base conjuguée (pH ≈ pKa)' },
    ],
    [
      'pH = −log[H₃O⁺]',
      'Ke = [H₃O⁺]·[HO⁻] = 10⁻¹⁴ (à 25 °C)',
      'Ka = [base]·[H₃O⁺]/[acide] ; pKa = −log Ka',
      'pH < pKa : acide dominant ; pH > pKa : base dominante ; pH = pKa : [acide] = [base]',
      'Équivalence (1:1) : n(acide) = n(base)',
    ],
  ),
  ch(
    'pc-08', 'pc', 8, 'Oxydoréduction',
    'Échanger des électrons : oxydant, réducteur, piles et électrolyse.',
    [
      'Oxydant et réducteur',
      'Demi-équations et équation bilan',
      'Piles électrochimiques',
      'Électrolyse',
    ],
    `Une oxydation est une perte d'électrons, une réduction un gain d'électrons. Un oxydant est une espèce qui capte des électrons (elle est réduite), un réducteur est une espèce qui cède des électrons (elle est oxydée). Un couple oxydant/réducteur, noté Ox/Red, relie les deux formes d'une même espèce : par exemple Cu²⁺/Cu, Fe³⁺/Fe²⁺, MnO₄⁻/Mn²⁺, H⁺/H₂. L'oxydant d'un couple réagit avec le réducteur d'un autre couple si la réaction est possible.

Pour écrire une réaction d'oxydoréduction, on écrit les deux demi-équations en équilibrant les atomes puis les charges avec des électrons, puis on les combine pour éliminer les électrons. Exemple : la demi-équation du couple Cu²⁺/Cu est Cu²⁺ + 2e⁻ → Cu. La règle du gamma (ou l'échelle des potentiels) permet de prévoir si une réaction est possible : l'oxydant le plus fort réagit avec le réducteur le plus fort.

Une pile électrochimique transforme l'énergie chimique en énergie électrique grâce à une réaction d'oxydoréduction spontanée entre deux couples. La pile Daniell associe les couples Zn²⁺/Zn et Cu²⁺/Cu : le zinc est oxydé à l'anode (borne −), le cuivre est réduit à la cathode (borne +). La force électromotrice (f.é.m.) de la pile est la tension à vide entre ses bornes ; la capacité de la pile se mesure en ampères-heures. Quand la pile est usée, les concentrations s'égalisent et la réaction s'arrête.

L'électrolyse fait l'inverse : un générateur force une réaction non spontanée. On l'utilise pour produire des espèces chimiques (dihydrogène, dichlore, aluminium) ou pour déposer un métal (galvanoplastie). La quantité d'électricité Q = I·t détermine la quantité de matière transformée : n = Q/(z·F), où z est le nombre d'électrons échangés et F la constante de Faraday (≈ 96 500 C/mol).`,
    [
      { id: 'pc-08-q1', question: 'Une oxydation est…', choices: ['un gain d’électrons', 'une perte d’électrons', 'un gain de protons', 'une perte de protons'], answer: 1, explanation: 'Oxydation = perte d’électrons ; réduction = gain d’électrons.' },
      { id: 'pc-08-q2', question: 'Dans le couple Cu²⁺/Cu, l’oxydant est…', choices: ['Cu', 'Cu²⁺', 'Cu⁺', 'les deux'], answer: 1, explanation: 'L’oxydant est la forme qui capte des électrons : Cu²⁺ + 2e⁻ → Cu.' },
      { id: 'pc-08-q3', question: 'Dans la pile Daniell, le zinc est…', choices: ['réduit à la cathode', 'oxydé à l’anode', 'inoxydable', 'le pôle +'], answer: 1, explanation: 'Zn → Zn²⁺ + 2e⁻ : le zinc est oxydé à l’anode (borne −).' },
      { id: 'pc-08-q4', question: 'Une pile transforme…', choices: ['l’énergie électrique en énergie chimique', 'l’énergie chimique en énergie électrique', 'la chaleur en lumière', 'rien du tout'], answer: 1, explanation: 'Une réaction spontanée fournit du courant : chimique → électrique.' },
      { id: 'pc-08-q5', question: 'La quantité d’électricité Q vaut…', choices: ['I·t', 'I/t', 'U·I', 'I²·t'], answer: 0, explanation: 'Q = I·t (en coulombs, avec I en ampères et t en secondes).' },
    ],
    [
      { id: 'pc-08-f1', front: 'Oxydation / réduction ?', back: 'oxydation = perte d’e⁻ ; réduction = gain d’e⁻' },
      { id: 'pc-08-f2', front: 'Demi-équation du couple Cu²⁺/Cu ?', back: 'Cu²⁺ + 2e⁻ → Cu' },
      { id: 'pc-08-f3', front: 'Pile Daniell : anode et cathode ?', back: 'anode Zn (oxydation, −) ; cathode Cu (réduction, +)' },
      { id: 'pc-08-f4', front: 'Q = ?', back: 'I·t' },
      { id: 'pc-08-f5', front: 'Électrolyse : n = ?', back: 'Q / (z·F), F ≈ 96 500 C/mol' },
      { id: 'pc-08-f6', front: 'Une pile s’use quand…', back: 'les concentrations s’égalisent, la réaction s’arrête' },
    ],
    [
      'Oxydation : perte d’e⁻ ; réduction : gain d’e⁻',
      'Cu²⁺ + 2e⁻ → Cu',
      'Q = I·t',
      'n = Q/(z·F) ; F ≈ 96 500 C/mol',
      'Pile : anode = oxydation (−), cathode = réduction (+)',
    ],
  ),
  ch(
    'pc-09', 'pc', 9, 'Cinétique chimique',
    'Mesurer la vitesse d’une réaction et comprendre les facteurs qui l’influencent.',
    [
      'Vitesse de réaction',
      'Facteurs cinétiques (T, concentration, catalyseur)',
      'Temps de demi-réaction',
      'Suivi cinétique',
    ],
    `La vitesse d'une réaction est la variation de la quantité de matière (ou de la concentration) d'un réactif ou d'un produit par unité de temps. Pour une réaction suivie en mesurant la concentration d'un réactif A, la vitesse volumique de disparition est v = −d[A]/dt ; elle est positive et s'exprime en mol·L⁻¹·s⁻¹. Graphiquement, la vitesse à un instant est la valeur absolue de la pente de la tangente à la courbe de concentration en fonction du temps : elle est maximale au début et diminue au cours de la réaction, quand les réactifs s'épuisent.

Plusieurs facteurs accélèrent une réaction. La température : chauffer augmente la vitesse (les chocs entre molécules sont plus nombreux et plus énergétiques). La concentration des réactifs : plus elle est élevée, plus les chocs sont fréquents. L'état de division du solide : un solide finement divisé réagit plus vite (plus grande surface de contact). Un catalyseur accélère la réaction sans être consommé : il ouvre un chemin réactionnel plus facile, avec une énergie d'activation plus faible. La lumière peut aussi accélérer certaines réactions (photosynthèse, photographie argentique).

Le temps de demi-réaction t_1/2 est le temps nécessaire pour que la moitié du réactif limitant ait disparu (ou que l'avancement atteigne la moitié de sa valeur finale). Il caractérise la rapidité d'une transformation : plus il est petit, plus la réaction est rapide. Pour une réaction d'ordre 1, il est constant et vaut t_1/2 = ln 2 / k.

Le suivi cinétique consiste à mesurer l'évolution d'une grandeur au cours du temps : conductimétrie (si des ions apparaissent ou disparaissent), spectrophotométrie (si une espèce colorée évolue, avec la loi de Beer-Lambert A = ε·l·c), mesure de pH, de pression ou de volume de gaz dégagé. On en déduit les concentrations, puis les vitesses et le temps de demi-réaction.`,
    [
      { id: 'pc-09-q1', question: 'La vitesse volumique de disparition d’un réactif A est…', choices: ['−d[A]/dt', 'd[A]/dt', '[A]/t', 'd[A]·dt'], answer: 0, explanation: '[A] diminue : la vitesse de disparition est −d[A]/dt, positive.' },
      { id: 'pc-09-q2', question: 'La vitesse d’une réaction au cours du temps…', choices: ['augmente toujours', 'diminue en général', 'reste constante', 'devient négative'], answer: 1, explanation: 'Les réactifs s’épuisent : la pente de la courbe de concentration diminue.' },
      { id: 'pc-09-q3', question: 'Un catalyseur…', choices: ['est consommé par la réaction', 'accélère la réaction sans être consommé', 'ralentit la réaction', 'change l’équilibre final'], answer: 1, explanation: 'Le catalyseur ouvre un chemin plus facile ; il est retrouvé intact à la fin.' },
      { id: 'pc-09-q4', question: 'Le temps de demi-réaction t_1/2 est…', choices: ['le temps pour que la réaction s’arrête', 'le temps pour que la moitié du réactif limitant disparaisse', 'le double du temps de réaction', 'le temps pour doubler la concentration'], answer: 1, explanation: 't_1/2 : avancement égal à la moitié de sa valeur finale.' },
      { id: 'pc-09-q5', question: 'Chauffer une réaction en général…', choices: ['la ralentit', 'l’accélère', 'ne change rien', 'l’arrête'], answer: 1, explanation: 'La température augmente le nombre et l’énergie des chocs efficaces.' },
    ],
    [
      { id: 'pc-09-f1', front: 'Vitesse de disparition de A ?', back: 'v = −d[A]/dt' },
      { id: 'pc-09-f2', front: 'Vitesse à un instant (graphique) ?', back: 'valeur absolue de la pente de la tangente' },
      { id: 'pc-09-f3', front: 'Facteurs cinétiques ?', back: 'température, concentration, état de division, catalyseur, lumière' },
      { id: 'pc-09-f4', front: 'Temps de demi-réaction ?', back: 'temps pour atteindre la moitié de l’avancement final' },
      { id: 'pc-09-f5', front: 'Ordre 1 : t_1/2 = ?', back: 'ln 2 / k' },
      { id: 'pc-09-f6', front: 'Loi de Beer-Lambert ?', back: 'A = ε·l·c' },
    ],
    [
      'v_disparition = −d[A]/dt',
      't_1/2 : temps pour la moitié de l’avancement final',
      'Ordre 1 : t_1/2 = ln 2 / k',
      'Loi de Beer-Lambert : A = ε·l·c',
      'Catalyseur : accélère sans être consommé',
    ],
  ),
  ch(
    'pc-10', 'pc', 10, 'Chimie organique',
    'Nommer et transformer les molécules organiques : alcanes, alcools, acides, esters.',
    [
      'Nomenclature des alcanes et fonctions',
      'Alcools, aldéhydes, cétones, acides',
      'Estérification et hydrolyse',
      'Polymères (aperçu)',
    ],
    `La chimie organique étudie les molécules à base de carbone. Le carbone forme quatre liaisons covalentes, souvent avec l'hydrogène, l'oxygène et l'azote. Les alcanes sont des hydrocarbures saturés de formule C_n H_{2n+2} : méthane CH₄, éthane C₂H₆, propane C₃H₈, butane C₄H₁₀. On les nomme avec le préfixe du nombre de carbones (méth-, éth-, prop-, but-, pent-, hex-…) suivi de -ane ; les ramifications sont des groupes alkyle (méthyle -CH₃, éthyle -C₂H₅) numérotés pour donner les plus petits indices.

Les fonctions oxygénées se reconnaissent à leur groupe caractéristique : l'alcool -OH (suffixe -ol, ex. éthanol), l'aldéhyde -CHO (suffixe -al, ex. éthanal), la cétone -CO- (suffixe -one, ex. propanone ou acétone), l'acide carboxylique -COOH (suffixe -oïque, ex. acide éthanoïque). Les aldéhydes s'oxydent facilement en acides, les cétones beaucoup plus difficilement. Les amines portent le groupe -NH₂.

L'estérification est la réaction entre un acide carboxylique et un alcool : elle donne un ester et de l'eau. Elle est lente, limitée (elle s'arrête à un équilibre) et athermique ; on l'accélère en chauffant ou avec un catalyseur acide. L'hydrolyse est la réaction inverse : un ester + eau donne un acide + un alcool. En milieu basique, l'hydrolyse d'un ester est totale et rapide : c'est la saponification, qui donne un savon (ion carboxylate) et un alcool. Les esters sont responsables des odeurs de fruits.

Les polymères sont de longues chaînes formées par la répétition d'un monomère : le polyéthylène vient de l'éthylène, le PVC du chlorure de vinyle. On les obtient par polymérisation par addition (les monomères s'additionnent) ou par condensation (avec élimination d'une petite molécule). Les plastiques, les fibres textiles et le caoutchouc sont des polymères.`,
    [
      { id: 'pc-10-q1', question: 'La formule générale des alcanes est…', choices: ['C_n H_{2n+2}', 'C_n H_{2n}', 'C_n H_{2n−2}', 'C_n H_n'], answer: 0, explanation: 'Alcanes saturés : C_n H_{2n+2} (ex. butane C₄H₁₀).' },
      { id: 'pc-10-q2', question: 'Le groupe caractéristique d’un alcool est…', choices: ['−COOH', '−CHO', '−OH', '−CO−'], answer: 2, explanation: 'L’alcool porte le groupe hydroxyle −OH (suffixe -ol).' },
      { id: 'pc-10-q3', question: 'L’estérification (acide + alcool) donne…', choices: ['un ester + de l’eau', 'un savon + un alcool', 'un aldéhyde', 'un alcane'], answer: 0, explanation: 'Acide carboxylique + alcool → ester + eau (réaction lente et limitée).' },
      { id: 'pc-10-q4', question: 'La saponification est…', choices: ['l’hydrolyse d’un ester en milieu acide', 'l’hydrolyse d’un ester en milieu basique, totale et rapide', 'la formation d’un alcane', 'l’oxydation d’un alcool'], answer: 1, explanation: 'En milieu basique, l’hydrolyse de l’ester est totale : elle donne un savon.' },
      { id: 'pc-10-q5', question: 'Un polymère est…', choices: ['une petite molécule', 'une longue chaîne de monomères répétés', 'un métal', 'un acide fort'], answer: 1, explanation: 'Le polymère est formé par la répétition d’un monomère (ex. polyéthylène).' },
    ],
    [
      { id: 'pc-10-f1', front: 'Alcanes : formule générale ?', back: 'C_n H_{2n+2}' },
      { id: 'pc-10-f2', front: 'Alcool / aldéhyde / cétone / acide : groupes ?', back: '−OH / −CHO / −CO− / −COOH' },
      { id: 'pc-10-f3', front: 'Estérification ?', back: 'acide + alcool → ester + eau (lente, limitée)' },
      { id: 'pc-10-f4', front: 'Hydrolyse ?', back: 'ester + eau → acide + alcool' },
      { id: 'pc-10-f5', front: 'Saponification ?', back: 'ester + base → savon + alcool (totale, rapide)' },
      { id: 'pc-10-f6', front: 'Polymère = ?', back: 'longue chaîne de monomères répétés' },
    ],
    [
      'Alcanes : C_n H_{2n+2}',
      '−OH alcool ; −CHO aldéhyde ; −CO− cétone ; −COOH acide carboxylique',
      'Acide + alcool → ester + eau (estérification : lente, limitée)',
      'Ester + eau → acide + alcool (hydrolyse)',
      'Ester + base → savon + alcool (saponification : totale, rapide)',
    ],
  ),
  // ── SVT ──
  ch(
    'svt-01', 'svt', 1, 'La génétique : brassages et diversité',
    'Expliquer la diversité génétique : méiose, fécondation, brassages et mutations.',
    [
      'Méiose et brassages intra/interchromosomiques',
      'Fécondation et diversité',
      'Mutations et allèles',
      'Génétique humaine et maladies',
    ],
    `La méiose est la division qui produit les gamètes : une cellule diploïde (2n) donne quatre cellules haploïdes (n) génétiquement différentes. Elle comporte deux divisions successives. Pendant la prophase I, les chromosomes homologues s'apparient et échangent des fragments : c'est l'enjambement (crossing-over), qui réalise le brassage intrachromosomique. En métaphase I, les paires d'homologues se placent au hasard de part et d'autre de l'équateur : c'est le brassage interchromosomique (assortiment indépendant). Pour n paires de chromosomes, il y a 2^n combinaisons possibles rien que par ce brassage.

La fécondation réunit au hasard deux gamètes : elle ajoute un troisième brassage et rétablit la diploïdie. Le zygote reçoit un chromosome de chaque paire de chaque parent. Le nombre de combinaisons possibles est immense, ce qui explique que deux frères et sœurs (hors vrais jumeaux) ne soient jamais génétiquement identiques. C'est cette diversité qui fournit la matière de l'évolution.

Les mutations sont des modifications de l'ADN : substitution, délétion ou insertion d'un ou plusieurs nucléotides. Elles créent de nouveaux allèles. La plupart sont neutres ou délétères, quelques-unes sont favorables. Une mutation dans une cellule germinale est transmissible à la descendance. Les mutations sont la seule source de nouveaux allèles ; les brassages ne font que recombiner les allèles existants.

En génétique humaine, un allèle peut être dominant ou récessif, porté par un autosome ou par un chromosome sexuel. Les maladies génétiques se transmettent selon ces modes : la drépanocytose, par exemple, est due à un allèle récessif du gène de la bêta-globine, porté par un autosome ; elle est fréquente en Afrique car les hétérozygotes résistent mieux au paludisme. L'arbre généalogique et le caryotype sont les outils du conseil génétique.`,
    [
      { id: 'svt-01-q1', question: 'La méiose produit…', choices: ['2 cellules diploïdes identiques', '4 gamètes haploïdes différents', '4 cellules diploïdes', '2 gamètes identiques'], answer: 1, explanation: 'Une cellule 2n donne 4 cellules n génétiquement différentes.' },
      { id: 'svt-01-q2', question: 'Le brassage intrachromosomique est dû…', choices: ['à la fécondation', 'aux enjambements (crossing-over)', 'à la mitose', 'aux mutations'], answer: 1, explanation: 'Les échanges de fragments entre chromosomes homologues en prophase I.' },
      { id: 'svt-01-q3', question: 'La seule source de nouveaux allèles est…', choices: ['le brassage interchromosomique', 'la fécondation', 'la mutation', 'la méiose'], answer: 2, explanation: 'Les brassages recombinent les allèles existants ; seules les mutations en créent de nouveaux.' },
      { id: 'svt-01-q4', question: 'La drépanocytose est due à…', choices: ['un allèle dominant sur le chromosome X', 'un allèle récessif autosomique du gène de la bêta-globine', 'une trisomie', 'un virus'], answer: 1, explanation: 'Allèle récessif, autosome : seuls les homozygotes sont malades.' },
      { id: 'svt-01-q5', question: 'Deux frères et sœurs ne sont jamais génétiquement identiques parce que…', choices: ['la méiose et la fécondation recombinent les allèles au hasard', 'leurs parents sont différents', 'l’ADN change chaque jour', 'la mitose crée la diversité'], answer: 0, explanation: 'Brassages intra et interchromosomiques + fécondation au hasard : combinaisons immenses.' },
    ],
    [
      { id: 'svt-01-f1', front: 'Méiose : bilan ?', back: '1 cellule 2n → 4 cellules n différentes' },
      { id: 'svt-01-f2', front: 'Brassage intrachromosomique ?', back: 'enjambements (crossing-over) en prophase I' },
      { id: 'svt-01-f3', front: 'Brassage interchromosomique ?', back: 'assortiment indépendant des homologues en métaphase I (2^n combinaisons)' },
      { id: 'svt-01-f4', front: 'Mutation = ?', back: 'modification de l’ADN (substitution, délétion, insertion)' },
      { id: 'svt-01-f5', front: 'Drépanocytose ?', back: 'allèle récessif autosomique du gène de la bêta-globine' },
      { id: 'svt-01-f6', front: 'Source de nouveaux allèles ?', back: 'la mutation uniquement' },
    ],
    [
      'Méiose : 2n → 4 gamètes n, génétiquement différents',
      'Brassage intrachromosomique : crossing-over ; interchromosomique : 2^n combinaisons',
      'Fécondation : réunion au hasard de deux gamètes, rétablit 2n',
      'Mutation : substitution, délétion, insertion — seule source de nouveaux allèles',
    ],
  ),
  ch(
    'svt-02', 'svt', 2, 'L’immunologie',
    'Comprendre la défense de l’organisme : immunité innée, adaptative, vaccins.',
    [
      'Immunité innée (barrières, phagocytose)',
      'Immunité adaptative (LB, LT, anticorps)',
      'Mémoire immunitaire et vaccins',
      'Dysfonctionnements (allergies, auto-immunité)',
    ],
    `L'immunité innée est la première ligne de défense : elle agit vite, sans spécificité et sans mémoire. Les barrières physiques (peau, muqueuses) et chimiques (suc gastrique, larmes) bloquent la plupart des microbes. Si un microbe franchit ces barrières, les cellules phagocytaires (macrophages, polynucléaires neutrophiles) l'englobent et le digèrent : c'est la phagocytose. La réaction inflammatoire (rougeur, chaleur, gonflement, douleur) attire les phagocytes sur le lieu de l'infection.

L'immunité adaptative est spécifique à chaque antigène et garde une mémoire. Les lymphocytes B produisent des anticorps, des protéines qui se fixent spécifiquement sur l'antigène et marquent le microbe pour sa destruction. Les lymphocytes T cytotoxiques (LT8) détruisent directement les cellules infectées par un virus. Les lymphocytes T auxiliaires (LT4) coordonnent la réponse en activant les LB et les LT8. La présentation de l'antigène par les cellules présentatrices (dont les macrophages) est l'étape qui déclenche cette réponse.

Après une première rencontre avec un antigène, des cellules mémoire persistent longtemps : lors d'une seconde rencontre, la réponse est plus rapide, plus forte et plus durable. C'est le principe de la vaccination : on expose l'organisme à un antigène rendu inoffensif (microbe atténué, inactivé ou fragment) pour créer une mémoire sans provoquer la maladie. La vaccination protège l'individu et, si assez de personnes sont vaccinées, la population (immunité collective).

Les dysfonctionnements de l'immunité sont de trois types. L'allergie est une réponse excessive à un antigène inoffensif (pollen, arachide) : les IgE déclenchent la libération d'histamine. Les maladies auto-immunes (diabète de type 1, polyarthrite rhumatoïde) viennent d'une attaque du soi. Les immunodéficiences (dont le SIDA, qui détruit les LT4) affaiblissent la défense.`,
    [
      { id: 'svt-02-q1', question: 'La phagocytose est…', choices: ['la production d’anticorps', 'l’englobement et la digestion d’un microbe par une cellule', 'la mémoire immunitaire', 'une allergie'], answer: 1, explanation: 'Les phagocytes (macrophages, neutrophiles) englobent et digèrent le microbe.' },
      { id: 'svt-02-q2', question: 'Les anticorps sont produits par…', choices: ['les lymphocytes T cytotoxiques', 'les lymphocytes B (plasmocytes)', 'les macrophages', 'les globules rouges'], answer: 1, explanation: 'Les LB différenciés en plasmocytes sécrètent les anticorps.' },
      { id: 'svt-02-q3', question: 'Le principe du vaccin est…', choices: ['de guérir la maladie', 'de créer une mémoire immunitaire sans provoquer la maladie', 'de tuer tous les microbes', 'de remplacer les lymphocytes'], answer: 1, explanation: 'Antigène inoffensif → cellules mémoire → réponse rapide à la vraie infection.' },
      { id: 'svt-02-q4', question: 'Les lymphocytes T cytotoxiques (LT8)…', choices: ['produisent des anticorps', 'détruisent les cellules infectées par un virus', 'phagocytent les bactéries', 'produisent l’histamine'], answer: 1, explanation: 'Les LT8 tuent directement les cellules infectées.' },
      { id: 'svt-02-q5', question: 'Une allergie est…', choices: ['une immunodéficience', 'une réponse immunitaire excessive à un antigène inoffensif', 'une maladie auto-immune', 'une infection bactérienne'], answer: 1, explanation: 'Les IgE déclenchent une libération d’histamine contre un allergène bénin.' },
    ],
    [
      { id: 'svt-02-f1', front: 'Immunité innée ?', back: 'rapide, non spécifique, sans mémoire (barrières, phagocytose)' },
      { id: 'svt-02-f2', front: 'Immunité adaptative ?', back: 'spécifique, avec mémoire (LB, LT)' },
      { id: 'svt-02-f3', front: 'Qui produit les anticorps ?', back: 'les lymphocytes B (plasmocytes)' },
      { id: 'svt-02-f4', front: 'Principe du vaccin ?', back: 'antigène inoffensif → mémoire immunitaire' },
      { id: 'svt-02-f5', front: 'LT8 ?', back: 'lymphocytes T cytotoxiques : tuent les cellules infectées' },
      { id: 'svt-02-f6', front: 'Allergie ?', back: 'réponse excessive à un antigène inoffensif (IgE, histamine)' },
    ],
    [
      'Innée : barrières + phagocytose, rapide, non spécifique, sans mémoire',
      'Adaptative : LB → anticorps ; LT8 → destruction des cellules infectées ; LT4 → coordination',
      'Mémoire immunitaire : réponse secondaire plus rapide et plus forte',
      'Vaccin : antigène inoffensif → mémoire sans maladie',
    ],
  ),
  ch(
    'svt-03', 'svt', 3, 'La régulation nerveuse',
    'Transmettre l’information : neurone, synapse, réflexe, système nerveux.',
    [
      'Neurone et potentiel d’action',
      'Synapse et neurotransmetteurs',
      'Arc réflexe',
      'Système nerveux central et périphérique',
    ],
    `Le neurone est la cellule de la communication nerveuse : un corps cellulaire, des dendrites qui reçoivent les signaux, et un axone qui les transmet. Au repos, la membrane du neurone est polarisée (environ −70 mV, intérieur négatif). Quand un stimulus dépasse le seuil, des canaux sodiques s'ouvrent : l'entrée de Na⁺ dépolarise la membrane jusqu'à environ +30 mV, puis l'ouverture des canaux potassiques repolarise : c'est le potentiel d'action. Il se propage le long de l'axone sans s'atténuer (loi du tout ou rien) ; la myéline, qui gaine certains axones, accélère la conduction par propagation saltatoire.

Arrivé à l'extrémité de l'axone, le potentiel d'action déclenche la libération d'un neurotransmetteur dans la synapse, la jonction entre deux neurones (ou entre un neurone et un muscle). Le neurotransmetteur traverse la fente synaptique, se fixe sur des récepteurs du neurone suivant et peut l'exciter ou l'inhiber. L'acétylcholine, la dopamine, la sérotonine et le GABA sont des neurotransmetteurs connus. La transmission synaptique est unidirectionnelle et peut être modulée : c'est le support de l'apprentissage et de la mémoire.

L'arc réflexe est le circuit le plus simple : un récepteur (par exemple un fuseau neuromusculaire) détecte un étirement, un neurone sensitif transmet le signal à la moelle épinière, un motoneurone commande la contraction du muscle. Le réflexe myotatique (coup de marteau sous le genou) se fait sans passer par le cerveau conscient : la réponse est rapide et stéréotypée.

Le système nerveux central (encéphale et moelle épinière) traite l'information ; le système nerveux périphérique relie le centre aux organes : les nerfs sensitifs apportent les informations, les nerfs moteurs portent les ordres. Le système somatique commande les mouvements volontaires, le système autonome (sympathique et parasympathique) règle les fonctions involontaires (cœur, digestion).`,
    [
      { id: 'svt-03-q1', question: 'Le potentiel d’action est…', choices: ['une dépolarisation brève et propagée de la membrane du neurone', 'un signal chimique permanent', 'une contraction musculaire', 'un réflexe'], answer: 0, explanation: 'Dépolarisation puis repolarisation, propagée sans atténuation (tout ou rien).' },
      { id: 'svt-03-q2', question: 'À la synapse, le message passe…', choices: ['directement d’axone en axone', 'par un neurotransmetteur libéré dans la fente synaptique', 'par le sang', 'par la myéline'], answer: 1, explanation: 'Le neurotransmetteur traverse la fente et se fixe sur les récepteurs.' },
      { id: 'svt-03-q3', question: 'L’arc réflexe myotatique comprend…', choices: ['récepteur → neurone sensitif → moelle → motoneurone → muscle', 'cerveau → muscle directement', 'œil → cerveau → main', 'peau → cœur'], answer: 0, explanation: 'Le réflexe passe par la moelle épinière, sans le cerveau conscient.' },
      { id: 'svt-03-q4', question: 'La myéline sert à…', choices: ['produire des neurotransmetteurs', 'accélérer la conduction nerveuse', 'protéger le cerveau', 'fabriquer des neurones'], answer: 1, explanation: 'La gaine de myéline permet la conduction saltatoire, plus rapide.' },
      { id: 'svt-03-q5', question: 'Le système nerveux autonome règle…', choices: ['les mouvements volontaires', 'les fonctions involontaires (cœur, digestion)', 'la vision', 'la mémoire'], answer: 1, explanation: 'Sympathique et parasympathique commandent les organes sans volonté.' },
    ],
    [
      { id: 'svt-03-f1', front: 'Potentiel de repos du neurone ?', back: '≈ −70 mV (intérieur négatif)' },
      { id: 'svt-03-f2', front: 'Potentiel d’action ?', back: 'dépolarisation (Na⁺) puis repolarisation (K⁺), tout ou rien' },
      { id: 'svt-03-f3', front: 'Synapse : transmission ?', back: 'neurotransmetteur dans la fente synaptique → récepteurs' },
      { id: 'svt-03-f4', front: 'Arc réflexe ?', back: 'récepteur → sensitif → moelle → motoneurone → muscle' },
      { id: 'svt-03-f5', front: 'Myéline ?', back: 'gaine qui accélère la conduction (saltatoire)' },
      { id: 'svt-03-f6', front: 'Système nerveux central ?', back: 'encéphale + moelle épinière' },
    ],
    [
      'Potentiel de repos ≈ −70 mV ; potentiel d’action : dépolarisation puis repolarisation',
      'Synapse : neurotransmetteur → récepteurs (excitation ou inhibition)',
      'Arc réflexe : récepteur → neurone sensitif → moelle → motoneurone → effecteur',
      'Myéline : conduction saltatoire, plus rapide',
    ],
  ),
  ch(
    'svt-04', 'svt', 4, 'La régulation hormonale',
    'Coordonner lentement : hormones, glycémie, axe hypothalamo-hypophysaire.',
    [
      'Hormones et cellules cibles',
      'Régulation de la glycémie (insuline, glucagon)',
      'Axe hypothalamo-hypophysaire',
      'Rétrocontrôle',
    ],
    `Les hormones sont des messagers chimiques sécrétés par des glandes endocrines dans le sang. Elles agissent lentement et durablement, uniquement sur les cellules cibles qui possèdent des récepteurs spécifiques. La communication hormonale s'oppose à la communication nerveuse, rapide et brève : les deux systèmes coopèrent pour réguler l'organisme.

La régulation de la glycémie est l'exemple de référence. Après un repas, la glycémie monte : le pancréas sécrète de l'insuline (cellules bêta des îlots de Langerhans), qui fait entrer le glucose dans les cellules et le stocke sous forme de glycogène dans le foie : la glycémie baisse. À jeun, la glycémie baisse : le pancréas sécrète du glucagon (cellules alpha), qui libère le glucose du glycogène : la glycémie remonte. La glycémie est ainsi maintenue autour de 1 g/L. Le diabète de type 1 est un manque d'insuline (destruction auto-immune des cellules bêta) ; le diabète de type 2 est une résistance des cellules à l'insuline.

L'axe hypothalamo-hypophysaire commande de nombreuses glandes. L'hypothalamus sécrète des neurohormones qui commandent l'hypophyse ; l'hypophyse sécrète des hormones qui commandent les glandes périphériques (thyroïde, surrénales, gonades). Par exemple, la TRH (hypothalamus) stimule la TSH (hypophyse), qui stimule la thyroïde, qui produit les hormones thyroïdiennes.

Le rétrocontrôle est le principe qui stabilise le système : quand la concentration de l'hormone finale est suffisante, elle freine la sécrétion des hormones qui la commandent (rétrocontrôle négatif). C'est une boucle de régulation, comme un thermostat. Un rétrocontrôle positif existe aussi, plus rare : au moment de l'ovulation, l'œstradiol stimule la sécrétion de LH, ce qui déclenche l'ovulation.`,
    [
      { id: 'svt-04-q1', question: 'L’insuline fait…', choices: ['monter la glycémie', 'baisser la glycémie', 'ne rien changer', 'détruire le glucose'], answer: 1, explanation: 'L’insuline fait entrer le glucose dans les cellules et le stocke : la glycémie baisse.' },
      { id: 'svt-04-q2', question: 'Le glucagon est sécrété quand…', choices: ['la glycémie est haute', 'la glycémie est basse', 'on dort', 'on fait du sport uniquement'], answer: 1, explanation: 'À jeun, le glucagon libère le glucose du glycogène : la glycémie remonte.' },
      { id: 'svt-04-q3', question: 'Le rétrocontrôle négatif…', choices: ['amplifie toujours la sécrétion', 'freine la sécrétion quand l’hormone est suffisante', 'arrête le cœur', 'ne concerne que l’insuline'], answer: 1, explanation: 'L’hormone finale freine sa propre production : boucle de stabilisation.' },
      { id: 'svt-04-q4', question: 'Le diabète de type 1 est dû à…', choices: ['un excès de glucagon', 'un manque d’insuline (destruction des cellules bêta)', 'un excès d’insuline', 'une tumeur'], answer: 1, explanation: 'Destruction auto-immune des cellules bêta du pancréas : plus d’insuline.' },
      { id: 'svt-04-q5', question: 'L’axe hypothalamo-hypophysaire…', choices: ['commande les muscles', 'commande des glandes (thyroïde, surrénales, gonades) par des hormones en cascade', 'transmet les réflexes', 'produit les globules rouges'], answer: 1, explanation: 'Hypothalamus → hypophyse → glandes périphériques, en cascade avec rétrocontrôle.' },
    ],
    [
      { id: 'svt-04-f1', front: 'Hormone = ?', back: 'messager chimique dans le sang, agit sur des cellules cibles' },
      { id: 'svt-04-f2', front: 'Insuline : effet ?', back: 'fait baisser la glycémie (stockage du glucose)' },
      { id: 'svt-04-f3', front: 'Glucagon : effet ?', back: 'fait monter la glycémie (libération du glucose)' },
      { id: 'svt-04-f4', front: 'Glycémie normale ?', back: '≈ 1 g/L' },
      { id: 'svt-04-f5', front: 'Rétrocontrôle négatif ?', back: 'l’hormone freine sa propre production' },
      { id: 'svt-04-f6', front: 'Diabète type 1 / type 2 ?', back: 'type 1 : manque d’insuline ; type 2 : résistance à l’insuline' },
    ],
    [
      'Insuline ↓ glycémie ; glucagon ↑ glycémie ; glycémie ≈ 1 g/L',
      'Axe hypothalamo-hypophysaire : hypothalamus → hypophyse → glandes',
      'Rétrocontrôle négatif : l’hormone freine sa propre sécrétion',
      'Diabète type 1 : manque d’insuline ; type 2 : résistance à l’insuline',
    ],
  ),
  ch(
    'svt-05', 'svt', 5, 'L’évolution des espèces',
    'Expliquer l’évolution : sélection naturelle, dérive, spéciation, preuves.',
    [
      'Sélection naturelle (Darwin)',
      'Dérive génétique',
      'Spéciation',
      'Preuves : fossiles, anatomie, ADN',
    ],
    `La théorie de l'évolution, formulée par Darwin et Wallace, repose sur trois faits : les individus d'une population varient, une partie de cette variation est héritable, et les ressources sont limitées. La sélection naturelle favorise les individus les mieux adaptés à leur milieu : ils survivent davantage et transmettent leurs allèles. Au fil des générations, la fréquence des allèles favorables augmente. L'exemple classique est la phalène du bouleau en Angleterre : la forme sombre, camouflée sur les troncs noircis par la suie, a remplacé la forme claire pendant la révolution industrielle.

La dérive génétique est l'autre moteur de l'évolution : dans une petite population, les fréquences des allèles changent au hasard d'une génération à l'autre, sans rapport avec l'adaptation. Un événement comme un goulot d'étranglement (la population se réduit brutalement) ou un effet fondateur (quelques individus colonisent un nouveau milieu) peut fixer un allèle par hasard. La dérive est d'autant plus forte que la population est petite.

Quand deux populations d'une même espèce accumulent assez de différences (isolement géographique, puis isolement reproducteur), elles deviennent deux espèces distinctes : c'est la spéciation. La spéciation allopatrique, la plus fréquente, commence par une séparation géographique (montagne, rivière, île). Si les deux populations se retrouvent sans pouvoir se reproduire entre elles, la spéciation est achevée.

Les preuves de l'évolution sont convergentes. Les fossiles montrent des formes de transition (Archaeopteryx entre reptiles et oiseaux, les ancêtres du cheval). L'anatomie comparée montre des organes homologues (le membre antérieur de la baleine, de la chauve-souris et de l'homme a le même plan) et des organes vestigiels (l'appendice). L'embryologie montre des ressemblances entre embryons. La biologie moléculaire est la preuve la plus forte : plus deux espèces partagent d'ADN, plus elles sont proches parentes ; l'homme partage environ 98 % de son ADN avec le chimpanzé.`,
    [
      { id: 'svt-05-q1', question: 'La sélection naturelle favorise…', choices: ['les individus les plus forts physiquement', 'les individus les mieux adaptés, qui transmettent leurs allèles', 'les individus les plus nombreux', 'les mutations'], answer: 1, explanation: 'L’adaptation se mesure à la reproduction : les allèles favorables se répandent.' },
      { id: 'svt-05-q2', question: 'La dérive génétique est…', choices: ['une sélection par le milieu', 'un changement aléatoire des fréquences alléliques, fort dans les petites populations', 'une mutation dirigée', 'la sélection sexuelle'], answer: 1, explanation: 'Le hasard seul change les fréquences, surtout si la population est petite.' },
      { id: 'svt-05-q3', question: 'La spéciation allopatrique commence par…', choices: ['une mutation', 'une séparation géographique', 'une hybridation', 'une extinction'], answer: 1, explanation: 'L’isolement géographique empêche les échanges, puis l’isolement reproducteur apparaît.' },
      { id: 'svt-05-q4', question: 'Quelle preuve de l’évolution est la plus forte ?', choices: ['les fossiles seuls', 'l’anatomie comparée seule', 'la biologie moléculaire (ADN)', 'les récits anciens'], answer: 2, explanation: 'La comparaison des ADN quantifie la parenté entre espèces.' },
      { id: 'svt-05-q5', question: 'La phalène du bouleau illustre…', choices: ['la dérive génétique', 'la sélection naturelle par le camouflage', 'la spéciation', 'l’extinction'], answer: 1, explanation: 'La forme sombre, camouflée sur les troncs noircis, a été favorisée.' },
    ],
    [
      { id: 'svt-05-f1', front: 'Sélection naturelle ?', back: 'les mieux adaptés transmettent leurs allèles' },
      { id: 'svt-05-f2', front: 'Dérive génétique ?', back: 'changement aléatoire des fréquences, fort si petite population' },
      { id: 'svt-05-f3', front: 'Spéciation ?', back: 'apparition de deux espèces par isolement reproducteur' },
      { id: 'svt-05-f4', front: 'Preuves de l’évolution ?', back: 'fossiles, anatomie comparée, embryologie, ADN' },
      { id: 'svt-05-f5', front: 'Organes homologues ?', back: 'même plan d’organisation, fonctions différentes' },
      { id: 'svt-05-f6', front: 'Homme et chimpanzé : ADN partagé ?', back: 'environ 98 %' },
    ],
    [
      'Sélection naturelle : les allèles favorables augmentent de fréquence',
      'Dérive génétique : hasard, forte dans les petites populations',
      'Spéciation : isolement géographique puis reproducteur',
      'Preuves : fossiles, organes homologues, embryologie, ADN',
    ],
  ),
  ch(
    'svt-06', 'svt', 6, 'La géologie : tectonique des plaques',
    'Expliquer la dynamique terrestre : plaques, séismes, volcans, chaînes de montagnes.',
    [
      'Plaques lithosphériques',
      'Divergence et dorsales',
      'Convergence : subduction, collision',
      'Séismes et volcans',
    ],
    `La lithosphère, couche rigide externe de la Terre (croûte + partie supérieure du manteau), est découpée en plaques qui se déplacent de quelques centimètres par an sur l'asthénosphère, plus ductile. Ce mouvement est entraîné par la convection du manteau et la traction des plaques plongeantes. La théorie de la tectonique des plaques, née de la dérive des continents de Wegener et confirmée par le magnétisme des fonds océaniques, explique la répartition des séismes, des volcans et des montagnes.

Aux dorsales océaniques, les plaques divergent : le magma remonte, se solidifie et crée de la nouvelle croûte océanique. L'âge du plancher océanique augmente en s'éloignant de la dorsale, et les anomalies magnétiques sont symétriques de part et d'autre : c'est la preuve de l'expansion océanique. La dorsale médio-atlantique écarte l'Amérique de l'Europe et de l'Afrique d'environ 2 à 3 cm par an.

En convergence, deux cas se présentent. Si une plaque océanique rencontre une plaque continentale, la plaque océanique, plus dense, plonge sous l'autre : c'est la subduction. Elle crée une fosse océanique, des séismes profonds et un volcanisme explosif (chaîne des Andes, Japon). Si deux plaques continentales se rencontrent, aucune ne peut plonger : elles se chevauchent et forment une chaîne de montagnes par collision (Himalaya, Alpes). Les séismes se concentrent aux frontières de plaques, là où les contraintes s'accumulent puis se libèrent brutalement le long d'une faille.

Les volcans se trouvent surtout aux dorsales (volcanisme effusif, lave fluide, comme en Islande) et aux zones de subduction (volcanisme explosif, lave visqueuse riche en gaz, comme le mont Saint Helens). Les points chauds (Hawaï) sont des volcans intra-plaques, au-dessus d'un panache mantellique fixe, tandis que la plaque défile au-dessus.`,
    [
      { id: 'svt-06-q1', question: 'Les plaques lithosphériques se déplacent de…', choices: ['quelques mètres par jour', 'quelques centimètres par an', 'quelques kilomètres par an', 'elles sont fixes'], answer: 1, explanation: 'Le mouvement est de l’ordre du cm/an (2-3 cm/an à la dorsale atlantique).' },
      { id: 'svt-06-q2', question: 'Aux dorsales océaniques, les plaques…', choices: ['se rapprochent', 's’écartent et créent de la croûte', 'se chevauchent', 'disparaissent'], answer: 1, explanation: 'Divergence : le magma remonte et forme une nouvelle croûte océanique.' },
      { id: 'svt-06-q3', question: 'La subduction est…', choices: ['la création de croûte à une dorsale', 'le plongement d’une plaque océanique sous une autre plaque', 'la formation d’une île', 'un tremblement de terre en pleine plaque'], answer: 1, explanation: 'La plaque océanique, plus dense, plonge sous l’autre (fosse, volcans explosifs).' },
      { id: 'svt-06-q4', question: 'L’Himalaya s’est formé par…', choices: ['subduction', 'divergence', 'collision de deux plaques continentales', 'un point chaud'], answer: 2, explanation: 'La collision Inde-Asie empile la croûte continentale en montagnes.' },
      { id: 'svt-06-q5', question: 'Les séismes se concentrent…', choices: ['au centre des plaques', 'aux frontières de plaques', 'uniquement sous les océans', 'au hasard'], answer: 1, explanation: 'Les contraintes s’accumulent aux frontières et se libèrent le long des failles.' },
    ],
    [
      { id: 'svt-06-f1', front: 'Lithosphère ?', back: 'croûte + manteau supérieur rigide, découpée en plaques' },
      { id: 'svt-06-f2', front: 'Dorsale : phénomène ?', back: 'divergence, création de croûte océanique' },
      { id: 'svt-06-f3', front: 'Subduction ?', back: 'plongement d’une plaque océanique sous une autre' },
      { id: 'svt-06-f4', front: 'Collision ?', back: 'deux plaques continentales → chaîne de montagnes' },
      { id: 'svt-06-f5', front: 'Vitesse des plaques ?', back: 'quelques cm par an' },
      { id: 'svt-06-f6', front: 'Point chaud (Hawaï) ?', back: 'volcan intra-plaque au-dessus d’un panache fixe' },
    ],
    [
      'Lithosphère découpée en plaques, mouvement de quelques cm/an',
      'Dorsale : divergence et création de croûte océanique',
      'Subduction : plaque océanique qui plonge (fosse, volcans explosifs)',
      'Collision : deux plaques continentales → chaîne de montagnes',
    ],
  ),
  ch(
    'svt-07', 'svt', 7, 'Le cycle du carbone et le climat',
    'Relier carbone, effet de serre et changement climatique.',
    [
      'Réservoirs et flux de carbone',
      'Effet de serre naturel et renforcé',
      'Changement climatique et conséquences',
      'Atténuation et adaptation',
    ],
    `Le carbone circule entre quatre grands réservoirs : l'atmosphère (CO₂), les océans (CO₂ dissous), la biosphère (matière vivante) et la lithosphère (roches, combustibles fossiles). La photosynthèse capte le CO₂ atmosphérique, la respiration et la décomposition le relâchent ; les océans échangent du CO₂ avec l'atmosphère et le stockent. Les combustibles fossiles (charbon, pétrole, gaz) sont du carbone stocké depuis des millions d'années : les brûler le renvoie dans l'atmosphère en quelques décennies.

L'effet de serre est d'abord un phénomène naturel et bénéfique : les gaz à effet de serre (vapeur d'eau, CO₂, méthane) laissent passer la lumière du Soleil mais absorbent une partie du rayonnement infrarouge émis par la Terre et le renvoient vers le sol. Sans lui, la température moyenne de la Terre serait d'environ −18 °C au lieu de +15 °C. Mais les émissions humaines (combustion des fossiles, déforestation, élevage) augmentent la concentration de ces gaz et renforcent l'effet de serre : c'est le réchauffement climatique.

Les conséquences sont déjà mesurables : la température moyenne mondiale a augmenté d'environ 1,1 °C depuis l'ère préindustrielle, le niveau des mers monte (dilatation de l'eau et fonte des glaces), les événements extrêmes se multiplient (vagues de chaleur, sécheresses, pluies intenses), et les écosystèmes se déplacent. En Côte d'Ivoire, le changement climatique menace la production de cacao et de café et aggrave l'érosion côtière à Abidjan et Grand-Bassam.

Face à cela, deux stratégies se complètent. L'atténuation consiste à réduire les émissions (énergies renouvelables, efficacité énergétique, reforestation, transports propres). L'adaptation consiste à se préparer aux changements déjà inévitables (digues, variétés résistantes à la sécheresse, systèmes d'alerte). L'accord de Paris (2015) vise à limiter le réchauffement bien en dessous de 2 °C, si possible 1,5 °C.`,
    [
      { id: 'svt-07-q1', question: 'Les quatre réservoirs de carbone sont…', choices: ['atmosphère, océans, biosphère, lithosphère', 'air, feu, eau, terre', 'plantes, animaux, sols, nuages', 'charbon, pétrole, gaz, bois'], answer: 0, explanation: 'Le carbone circule entre atmosphère, océans, biosphère et lithosphère.' },
      { id: 'svt-07-q2', question: 'Sans effet de serre naturel, la température moyenne de la Terre serait…', choices: ['+15 °C', '−18 °C', '0 °C', '+30 °C'], answer: 1, explanation: 'L’effet de serre naturel réchauffe la Terre d’environ 33 °C.' },
      { id: 'svt-07-q3', question: 'La principale cause du renforcement de l’effet de serre est…', choices: ['les volcans', 'les émissions humaines de gaz à effet de serre', 'le Soleil', 'les marées'], answer: 1, explanation: 'Combustion des fossiles, déforestation, élevage : la concentration de CO₂ augmente.' },
      { id: 'svt-07-q4', question: 'L’atténuation du changement climatique, c’est…', choices: ['s’adapter aux changements', 'réduire les émissions de gaz à effet de serre', 'ignorer le problème', 'déplacer les populations'], answer: 1, explanation: 'Atténuation = réduire les émissions ; adaptation = se préparer aux changements.' },
      { id: 'svt-07-q5', question: 'La photosynthèse dans le cycle du carbone…', choices: ['libère du CO₂', 'capte le CO₂ atmosphérique', 'produit du méthane', 'ne joue aucun rôle'], answer: 1, explanation: 'Les plantes fixent le CO₂ pour fabriquer la matière organique.' },
    ],
    [
      { id: 'svt-07-f1', front: 'Réservoirs de carbone ?', back: 'atmosphère, océans, biosphère, lithosphère' },
      { id: 'svt-07-f2', front: 'Effet de serre naturel ?', back: 'gaz qui retiennent l’infrarouge : −18 °C → +15 °C' },
      { id: 'svt-07-f3', front: 'Gaz à effet de serre ?', back: 'vapeur d’eau, CO₂, méthane' },
      { id: 'svt-07-f4', front: 'Réchauffement depuis l’ère préindustrielle ?', back: 'environ +1,1 °C' },
      { id: 'svt-07-f5', front: 'Atténuation / adaptation ?', back: 'atténuation : réduire les émissions ; adaptation : se préparer' },
      { id: 'svt-07-f6', front: 'Accord de Paris (2015) ?', back: 'limiter le réchauffement bien en dessous de 2 °C' },
    ],
    [
      'Réservoirs : atmosphère, océans, biosphère, lithosphère',
      'Effet de serre naturel : −18 °C → +15 °C ; renforcé par les émissions humaines',
      'Réchauffement ≈ +1,1 °C depuis l’ère préindustrielle',
      'Atténuation : réduire les émissions ; adaptation : se préparer',
    ],
  ),
  ch(
    'svt-08', 'svt', 8, 'La reproduction',
    'Comprendre la reproduction sexuée : gamètes, fécondation, développement, contraception.',
    [
      'Gamétogenèse',
      'Fécondation et développement embryonnaire',
      'Cycles ovariens et hormones',
      'Maîtrise de la fécondité',
    ],
    `La gamétogenèse produit les gamètes par méiose. Chez l'homme, la spermatogenèse a lieu dans les testicules, en continu dès la puberté : elle produit des millions de spermatozoïdes par jour. Chez la femme, l'ovogenèse commence avant la naissance : les ovocytes sont stockés dans les ovaires et un seul, en général, est libéré à chaque cycle (ovulation). Le spermatozoïde est petit et mobile, l'ovule est gros et immobile : il apporte l'essentiel du cytoplasme et des réserves.

La fécondation a lieu dans la trompe : un seul spermatozoïde pénètre l'ovule et forme le zygote, qui se divise en se déplaçant vers l'utérus et s'implante dans la muqueuse utérine (nidation). L'embryon se développe pendant les huit premières semaines, puis devient fœtus. Le placenta assure les échanges entre la mère et l'enfant (nutriments, oxygène, déchets) sans mélange des sangs. La grossesse dure environ 40 semaines.

Les cycles ovariens sont commandés par les hormones. L'hypophyse sécrète la FSH, qui fait mûrir un follicule, et la LH, dont le pic déclenche l'ovulation vers le 14e jour du cycle. Le follicule produit des œstrogènes, qui préparent l'utérus ; après l'ovulation, le corps jaune produit de la progestérone, qui maintient la muqueuse utérine. Sans fécondation, le corps jaune régresse, la progestérone chute et les règles surviennent.

La maîtrise de la fécondité repose sur la contraception : la pilule (œstrogènes + progestérone) bloque l'ovulation, le stérilet empêche la nidation, le préservatif bloque les spermatozoïdes et protège aussi des infections sexuellement transmissibles (IST). L'assistance médicale à la procréation (fécondation in vitro) aide les couples infertiles. La connaissance du cycle permet aussi les méthodes naturelles, moins fiables.`,
    [
      { id: 'svt-08-q1', question: 'La fécondation a lieu…', choices: ['dans l’utérus', 'dans la trompe', 'dans l’ovaire', 'dans le vagin'], answer: 1, explanation: 'La rencontre spermatozoïde-ovule se fait dans la trompe.' },
      { id: 'svt-08-q2', question: 'L’hormone qui déclenche l’ovulation est…', choices: ['la FSH', 'la LH (pic de LH)', 'la progestérone', 'l’insuline'], answer: 1, explanation: 'Le pic de LH vers le 14e jour déclenche l’ovulation.' },
      { id: 'svt-08-q3', question: 'Le placenta sert à…', choices: ['produire les ovules', 'assurer les échanges mère-enfant sans mélange des sangs', 'déclencher l’accouchement', 'fabriquer le lait'], answer: 1, explanation: 'Nutriments et oxygène passent de la mère à l’enfant par le placenta.' },
      { id: 'svt-08-q4', question: 'La pilule contraceptive agit en…', choices: ['tuant les spermatozoïdes', 'bloquant l’ovulation', 'empêchant la nidation uniquement', 'détruisant l’ovule'], answer: 1, explanation: 'Les hormones de la pilule bloquent l’ovulation (et épaississent la glaire).' },
      { id: 'svt-08-q5', question: 'La spermatogenèse a lieu…', choices: ['dans les ovaires', 'dans les testicules, en continu dès la puberté', 'dans la prostate', 'une fois par mois'], answer: 1, explanation: 'Production continue de spermatozoïdes dans les testicules.' },
    ],
    [
      { id: 'svt-08-f1', front: 'Fécondation : où ?', back: 'dans la trompe' },
      { id: 'svt-08-f2', front: 'Ovulation : déclenchée par ?', back: 'le pic de LH (vers le 14e jour)' },
      { id: 'svt-08-f3', front: 'FSH ?', back: 'fait mûrir le follicule' },
      { id: 'svt-08-f4', front: 'Progestérone : rôle ?', back: 'maintient la muqueuse utérine (corps jaune)' },
      { id: 'svt-08-f5', front: 'Placenta ?', back: 'échanges mère-enfant, sans mélange des sangs' },
      { id: 'svt-08-f6', front: 'Durée de la grossesse ?', back: 'environ 40 semaines' },
    ],
    [
      'Spermatogenèse : testicules, continue ; ovogenèse : ovaires, un ovule par cycle',
      'Fécondation dans la trompe ; nidation dans l’utérus',
      'FSH : maturation du follicule ; pic de LH : ovulation (jour 14)',
      'Œstrogènes : préparent l’utérus ; progestérone : maintient la muqueuse',
    ],
  ),
  ch(
    'svt-09', 'svt', 9, 'L’écologie et la biodiversité',
    'Étudier les écosystèmes : chaînes alimentaires, cycles, menaces et protection.',
    [
      'Écosystèmes et réseaux trophiques',
      'Cycles de la matière',
      'Biodiversité et services',
      'Menaces et conservation',
    ],
    `Un écosystème est l'ensemble des êtres vivants d'un milieu (la biocénose) et de leur environnement physico-chimique (le biotope), avec les interactions qui les relient. Les producteurs (plantes, algues) fabriquent la matière organique par photosynthèse ; les consommateurs (herbivores, carnivores) la mangent ; les décomposeurs (bactéries, champignons) recyclent la matière morte. Ces relations forment des chaînes alimentaires, reliées en réseaux trophiques. À chaque maillon, environ 90 % de l'énergie est perdue (respiration, chaleur) : les chaînes sont donc courtes, avec peu de niveaux.

La matière circule en cycles : le cycle du carbone, le cycle de l'azote (les bactéries fixent l'azote de l'air, le transforment en nitrates assimilables par les plantes) et le cycle de l'eau. Les décomposeurs referment ces cycles en reminéralisant la matière organique. Sans eux, les nutriments s'épuiseraient.

La biodiversité se mesure à trois niveaux : la diversité génétique au sein des espèces, la diversité des espèces, et la diversité des écosystèmes. Elle rend des services essentiels, dits services écosystémiques : la pollinisation par les insectes, la purification de l'eau par les zones humides, la fertilité des sols, la régulation du climat par les forêts, sans compter les ressources alimentaires et médicinales. La Côte d'Ivoire, avec ses forêts du parc de Taï, abrite une biodiversité remarquable, dont des espèces endémiques.

La biodiversité est menacée par la destruction des habitats (déforestation, urbanisation), la surexploitation (surpêche, braconnage), la pollution, les espèces invasives et le changement climatique. La conservation passe par les aires protégées (parcs nationaux, réserves), la lutte contre le braconnage, la restauration des habitats et l'exploitation durable des ressources.`,
    [
      { id: 'svt-09-q1', question: 'Un écosystème est…', choices: ['un ensemble d’animaux', 'êtres vivants + milieu + leurs interactions', 'une forêt uniquement', 'une chaîne alimentaire'], answer: 1, explanation: 'Biocénose + biotope + interactions = écosystème.' },
      { id: 'svt-09-q2', question: 'À chaque maillon d’une chaîne alimentaire, l’énergie…', choices: ['est conservée à 100 %', 'perd environ 90 %', 'double', 'disparaît totalement'], answer: 1, explanation: 'Respiration et chaleur : seul ~10 % passe au niveau suivant.' },
      { id: 'svt-09-q3', question: 'Les décomposeurs servent à…', choices: ['produire de la matière organique', 'recycler la matière morte en nutriments', 'manger les herbivores', 'polliniser les fleurs'], answer: 1, explanation: 'Bactéries et champignons reminéralisent la matière organique.' },
      { id: 'svt-09-q4', question: 'La pollinisation est…', choices: ['une menace', 'un service écosystémique', 'un cycle', 'une pollution'], answer: 1, explanation: 'Les insectes pollinisateurs rendent un service essentiel à l’agriculture.' },
      { id: 'svt-09-q5', question: 'La principale menace pour la biodiversité est…', choices: ['la destruction des habitats', 'les volcans', 'la pluie', 'les marées'], answer: 0, explanation: 'Déforestation, urbanisation : la perte d’habitat est la première cause d’extinction.' },
    ],
    [
      { id: 'svt-09-f1', front: 'Écosystème = ?', back: 'biocénose + biotope + interactions' },
      { id: 'svt-09-f2', front: 'Producteurs / consommateurs / décomposeurs ?', back: 'fabriquent / mangent / recyclent la matière' },
      { id: 'svt-09-f3', front: 'Perte d’énergie à chaque maillon ?', back: 'environ 90 %' },
      { id: 'svt-09-f4', front: 'Biodiversité : 3 niveaux ?', back: 'génétique, espèces, écosystèmes' },
      { id: 'svt-09-f5', front: 'Services écosystémiques ?', back: 'pollinisation, eau propre, sols fertiles, climat' },
      { id: 'svt-09-f6', front: 'Menaces ?', back: 'habitats détruits, surexploitation, pollution, invasives, climat' },
    ],
    [
      'Écosystème : biocénose + biotope + interactions',
      'Chaîne alimentaire : ~90 % d’énergie perdue à chaque maillon',
      'Cycles de la matière : carbone, azote, eau (décomposeurs)',
      'Biodiversité : génétique, espèces, écosystèmes — services essentiels',
    ],
  ),
  ch(
    'svt-10', 'svt', 10, 'La santé et les maladies',
    'Prévenir et soigner : agents pathogènes, épidémies, médicaments, santé publique.',
    [
      'Agents pathogènes (virus, bactéries)',
      'Transmission et épidémies',
      'Antibiotiques et résistance',
      'Santé publique et prévention',
    ],
    `Les maladies infectieuses sont causées par des agents pathogènes : les virus (qui ne se multiplient qu'à l'intérieur d'une cellule hôte), les bactéries (cellules autonomes, dont certaines produisent des toxines), les parasites (comme Plasmodium, responsable du paludisme) et les champignons. Un virus n'est pas un être vivant autonome : il détourne la machinerie de la cellule infectée pour se reproduire. Le VIH, virus du SIDA, s'attaque aux lymphocytes T4 et affaiblit le système immunitaire.

La transmission se fait par contact direct, par l'air (gouttelettes), par l'eau ou les aliments contaminés, ou par un vecteur comme le moustique anophèle pour le paludisme. Une épidémie est une augmentation brutale du nombre de cas dans une région ; une pandémie est une épidémie mondiale. Le nombre de reproduction R₀ indique combien de personnes un malade contamine en moyenne : si R₀ > 1, l'épidémie grandit. Les mesures barrières (lavage des mains, moustiquaires, distanciation) réduisent R₀.

Les antibiotiques tuent les bactéries ou bloquent leur multiplication ; ils sont inefficaces contre les virus. Leur usage excessif ou mal suivi sélectionne des bactéries résistantes : c'est l'antibiorésistance, une menace majeure de santé publique. Un antibiotique ne doit se prendre que sur prescription, à la dose et pendant la durée indiquées. Les antiviraux et les antipaludéens ciblent d'autres agents.

La santé publique agit par la prévention : la vaccination (programme élargi de vaccination en Côte d'Ivoire contre la rougeole, la polio, la tuberculose…), l'hygiène (eau potable, assainissement), la surveillance épidémiologique et l'éducation à la santé. Le paludisme reste la première cause de consultation en Côte d'Ivoire : la moustiquaire imprégnée d'insecticide est la prévention la plus efficace.`,
    [
      { id: 'svt-10-q1', question: 'Un virus se multiplie…', choices: ['seul, dans l’air', 'uniquement à l’intérieur d’une cellule hôte', 'dans l’eau uniquement', 'par division comme une bactérie'], answer: 1, explanation: 'Le virus détourne la machinerie de la cellule infectée.' },
      { id: 'svt-10-q2', question: 'Le paludisme est transmis par…', choices: ['l’eau contaminée', 'le moustique anophèle', 'la toux', 'les aliments'], answer: 1, explanation: 'Le parasite Plasmodium est transmis par la piqûre de l’anophèle femelle.' },
      { id: 'svt-10-q3', question: 'Les antibiotiques sont efficaces contre…', choices: ['les virus', 'les bactéries', 'tous les microbes', 'les parasites uniquement'], answer: 1, explanation: 'Ils ciblent les bactéries ; ils sont inefficaces contre les virus.' },
      { id: 'svt-10-q4', question: 'L’antibiorésistance vient…', choices: ['des virus qui mutent', 'de l’usage excessif ou mal suivi des antibiotiques', 'des vaccins', 'de l’eau potable'], answer: 1, explanation: 'La pression de sélection favorise les bactéries résistantes.' },
      { id: 'svt-10-q5', question: 'Si R₀ > 1, l’épidémie…', choices: ['s’éteint', 'grandit', 'reste stable', 'devient une pandémie immédiatement'], answer: 1, explanation: 'Chaque malade contamine plus d’une personne : les cas augmentent.' },
    ],
    [
      { id: 'svt-10-f1', front: 'Agents pathogènes ?', back: 'virus, bactéries, parasites, champignons' },
      { id: 'svt-10-f2', front: 'Virus : multiplication ?', back: 'uniquement dans une cellule hôte' },
      { id: 'svt-10-f3', front: 'Paludisme : agent et vecteur ?', back: 'Plasmodium, transmis par l’anophèle' },
      { id: 'svt-10-f4', front: 'Antibiotiques : contre quoi ?', back: 'les bactéries uniquement (pas les virus)' },
      { id: 'svt-10-f5', front: 'R₀ > 1 ?', back: 'l’épidémie grandit' },
      { id: 'svt-10-f6', front: 'Prévention du paludisme ?', back: 'moustiquaire imprégnée d’insecticide' },
    ],
    [
      'Virus : multiplication dans une cellule hôte ; bactéries : cellules autonomes',
      'Paludisme : Plasmodium, vecteur anophèle',
      'Antibiotiques : bactéries seulement ; usage excessif → résistance',
      'R₀ > 1 : épidémie qui grandit ; prévention : vaccination, hygiène, surveillance',
    ],
  ),
  // ── PHILOSOPHIE ──
  ch(
    'philo-01', 'philo', 1, 'La conscience et l’inconscient',
    'Qu’est-ce que la conscience ? L’inconscient freudien change-t-il notre idée de l’homme ?',
    [
      'Conscience et identité',
      'L’inconscient selon Freud',
      'Conscience morale',
      'L’homme est-il transparent à lui-même ?',
    ],
    `La conscience est la capacité de se connaître soi-même comme sujet : je sais que je pense, que je ressens, que j'existe. Descartes en fait le fondement de la certitude : « Je pense, donc je suis ». La conscience fonde l'identité personnelle : c'est parce que je me souviens de mes actes passés que je me reconnais comme la même personne. Locke définit la personne par la conscience de soi à travers le temps. La conscience est aussi la présence au monde : percevoir, c'est déjà être conscient de percevoir.

Freud bouleverse cette image d'un sujet transparent à lui-même. Selon la psychanalyse, une grande partie de notre vie psychique est inconsciente : des désirs refoulés, surtout d'origine infantile et sexuelle, agissent sur nous sans que nous le sachions. L'inconscient se manifeste dans les rêves, les lapsus et les symptômes. Le moi, pris entre le ça (les pulsions), le surmoi (les interdits) et la réalité, n'est plus « maître dans sa propre maison ». La cure psychanalytique vise à rendre conscient ce qui était refoulé.

La conscience morale est la voix intérieure qui juge nos actions : le remords, la honte, le sentiment du devoir. Kant y voit la loi morale en nous, aussi admirable que le ciel étoilé au-dessus de nous. Mais la conscience morale est-elle innée ou acquise par l'éducation et la société ? Freud répond qu'elle vient du surmoi, intériorisation des interdits parentaux et sociaux.

La question demeure : l'homme peut-il se connaître entièrement ? La conscience nous donne un accès direct à nous-mêmes, mais l'inconscient montre que cet accès est partiel. Se connaître exige alors un travail : l'introspection, le dialogue avec les autres, parfois la psychanalyse. « Connais-toi toi-même », disait Socrate : ce n'est pas un constat, c'est une tâche.`,
    [
      { id: 'philo-01-q1', question: 'Pour Descartes, la conscience est…', choices: ['une illusion', 'le fondement de la certitude (« Je pense, donc je suis »)', 'un produit du cerveau uniquement', 'inutile'], answer: 1, explanation: 'Le cogito fait de la conscience de penser la première certitude.' },
      { id: 'philo-01-q2', question: 'Selon Freud, l’inconscient se manifeste dans…', choices: ['les rêves, les lapsus, les symptômes', 'les mathématiques', 'la perception visuelle', 'le langage uniquement'], answer: 0, explanation: 'Ce sont les voies royales de l’inconscient : rêves, lapsus, symptômes.' },
      { id: 'philo-01-q3', question: 'Le surmoi, chez Freud, est…', choices: ['les pulsions', 'l’intériorisation des interdits (conscience morale)', 'le moi conscient', 'la mémoire'], answer: 1, explanation: 'Le surmoi incarne les interdits parentaux et sociaux.' },
      { id: 'philo-01-q4', question: 'Pour Locke, l’identité personnelle repose sur…', choices: ['le corps', 'la conscience de soi à travers le temps (mémoire)', 'le nom', 'la société'], answer: 1, explanation: 'C’est la conscience et la mémoire qui font la continuité de la personne.' },
      { id: 'philo-01-q5', question: '« Connais-toi toi-même » (Socrate) signifie…', choices: ['on se connaît spontanément', 'se connaître est une tâche, un travail', 'la connaissance est impossible', 'il faut oublier le passé'], answer: 1, explanation: 'La connaissance de soi n’est pas donnée : elle exige un effort, un examen.' },
    ],
    [
      { id: 'philo-01-f1', front: 'Descartes : « Je pense, donc… »', back: 'je suis — la conscience fonde la certitude' },
      { id: 'philo-01-f2', front: 'Freud : trois instances ?', back: 'ça (pulsions), moi, surmoi (interdits)' },
      { id: 'philo-01-f3', front: 'Manifestations de l’inconscient ?', back: 'rêves, lapsus, symptômes' },
      { id: 'philo-01-f4', front: 'Conscience morale ?', back: 'voix intérieure qui juge nos actions' },
      { id: 'philo-01-f5', front: 'Locke : identité personnelle ?', back: 'conscience de soi à travers le temps' },
      { id: 'philo-01-f6', front: 'Socrate ?', back: '« Connais-toi toi-même »' },
    ],
  ),
  ch(
    'philo-02', 'philo', 2, 'La liberté',
    'Sommes-nous libres ? Déterminisme, libre arbitre et responsabilité.',
    [
      'Libre arbitre et déterminisme',
      'Liberté et contrainte',
      'Sartre : condamné à être libre',
      'Responsabilité',
    ],
    `Le déterminisme affirme que tout événement a une cause et que, si l'on connaissait toutes les causes, on pourrait prévoir tous les effets. Appliqué à l'homme, il semble nier la liberté : nos actes seraient le produit de notre hérédité, de notre éducation, de notre milieu, de notre cerveau. Le déterminisme psychologique, sociologique et biologique pèse lourd : sommes-nous autre chose que le produit de causes qui nous dépassent ?

Le libre arbitre affirme au contraire notre capacité de choisir : entre plusieurs possibles, nous pouvons nous déterminer par nous-mêmes. Descartes y voyait la marque de notre ressemblance avec Dieu. Mais comment prouver le libre arbitre ? Le sentiment intérieur de choisir ne suffit pas : il peut être une illusion, comme le montre Spinoza, pour qui nous nous croyons libres parce que nous ignorons les causes qui nous déterminent.

Sartre radicalise la question : l'homme est « condamné à être libre ». Il n'y a pas de nature humaine fixée à l'avance : l'existence précède l'essence, chacun se définit par ses actes. Même refuser de choisir, c'est choisir. Cette liberté est angoissante, mais elle fonde la responsabilité : nous sommes responsables de ce que nous faisons de nous-mêmes, sans excuse. La mauvaise foi consiste à se cacher cette liberté en se prétendant déterminé par les circonstances.

La liberté n'est pourtant pas l'absence de toute contrainte : elle est la capacité de se déterminer au milieu des contraintes. Être libre, ce n'est pas faire n'importe quoi, c'est choisir en connaissance de cause et assumer ses choix. La responsabilité juridique et morale suppose la liberté : on ne punit que celui qui aurait pu agir autrement. C'est pourquoi la question de la liberté est aussi une question de justice.`,
    [
      { id: 'philo-02-q1', question: 'Le déterminisme affirme que…', choices: ['l’homme est libre', 'tout événement a une cause et est prévisible en principe', 'le hasard gouverne tout', 'il n’y a pas de causes'], answer: 1, explanation: 'Si toutes les causes étaient connues, tous les effets seraient prévisibles.' },
      { id: 'philo-02-q2', question: 'Pour Sartre, « l’existence précède l’essence » signifie…', choices: ['l’homme a une nature fixée', 'l’homme se définit par ses actes, il n’a pas de nature donnée', 'l’essence est plus importante', 'Dieu a tout décidé'], answer: 1, explanation: 'Pas de nature humaine préalable : chacun se fait par ses choix.' },
      { id: 'philo-02-q3', question: 'La mauvaise foi, chez Sartre, est…', choices: ['mentir aux autres', 'se cacher sa propre liberté en se prétendant déterminé', 'être immoral', 'refuser de voter'], answer: 1, explanation: 'Se prétendre déterminé par les circonstances pour fuir sa responsabilité.' },
      { id: 'philo-02-q4', question: 'Pour Spinoza, nous nous croyons libres parce que…', choices: ['nous le sommes vraiment', 'nous ignorons les causes qui nous déterminent', 'Dieu nous l’a dit', 'nous choisissons toujours bien'], answer: 1, explanation: 'L’illusion de la liberté vient de l’ignorance des causes.' },
      { id: 'philo-02-q5', question: 'La responsabilité suppose…', choices: ['le déterminisme absolu', 'la liberté : on aurait pu agir autrement', 'l’absence de loi', 'la richesse'], answer: 1, explanation: 'On n’est responsable que si l’on pouvait choisir autrement.' },
    ],
    [
      { id: 'philo-02-f1', front: 'Déterminisme ?', back: 'tout a une cause ; prévisibilité en principe' },
      { id: 'philo-02-f2', front: 'Libre arbitre ?', back: 'capacité de se déterminer entre plusieurs possibles' },
      { id: 'philo-02-f3', front: 'Sartre : « condamné à être libre » ?', back: 'l’existence précède l’essence ; pas d’excuse' },
      { id: 'philo-02-f4', front: 'Mauvaise foi ?', back: 'se cacher sa liberté en se prétendant déterminé' },
      { id: 'philo-02-f5', front: 'Spinoza : illusion de liberté ?', back: 'on ignore les causes qui nous déterminent' },
      { id: 'philo-02-f6', front: 'Liberté = ?', back: 'se déterminer au milieu des contraintes, assumer ses choix' },
    ],
  ),
  ch(
    'philo-03', 'philo', 3, 'Le devoir et la morale',
    'Pourquoi devons-nous agir bien ? Kant, l’utilitarisme et la morale.',
    [
      'Le devoir chez Kant (impératif catégorique)',
      'Utilitarisme (Bentham, Mill)',
      'Vertu et bonheur (Aristote)',
      'Morale et loi',
    ],
    `Pourquoi devons-nous agir bien ? Kant répond que le devoir ne dépend ni de nos désirs ni des conséquences : il vient de la raison elle-même. L'impératif catégorique commande : « Agis seulement d'après la maxime grâce à laquelle tu peux vouloir en même temps qu'elle devienne une loi universelle ». Mentir, par exemple, ne peut pas être universalisé : si tout le monde mentait, la parole perdrait tout sens. La morale kantienne est déontologique : c'est l'intention et la règle qui comptent, pas le résultat. Kant ajoute une seconde formule : traite toujours l'humanité, en toi comme en autrui, comme une fin et jamais seulement comme un moyen.

L'utilitarisme, défendu par Bentham puis Mill, juge au contraire l'acte à ses conséquences : est bon ce qui produit le plus grand bonheur pour le plus grand nombre. Il faut calculer les plaisirs et les peines, en tenant compte de leur intensité, de leur durée et de leur étendue. Mill précise que certains plaisirs (intellectuels, moraux) valent plus que d'autres. L'utilitarisme est conséquentialiste : un mensonge peut être bon s'il évite un grand malheur. Sa difficulté : peut-on sacrifier une minorité au bonheur de la majorité ? Peut-on tout calculer ?

Aristote propose une troisième voie : la morale est une question de vertu et de bonheur. La vertu est un juste milieu entre deux excès : le courage est le milieu entre la lâcheté et la témérité, la générosité entre l'avarice et la prodigalité. Le bonheur (eudaimonia) n'est pas le plaisir passager mais l'épanouissement d'une vie bien menée, selon la raison. On devient vertueux par l'habitude et l'éducation, comme on devient bon musicien par la pratique.

La morale diffère de la loi : la loi oblige de l'extérieur, par la sanction ; la morale oblige de l'intérieur, par la conscience. On peut obéir à une loi injuste sans être moral, et être moral sans que la loi l'exige. La question des rapports entre morale et loi traverse l'histoire : Antigone désobéit à la loi de Créon au nom d'une loi supérieure.`,
    [
      { id: 'philo-03-q1', question: 'L’impératif catégorique de Kant commande…', choices: ['d’agir selon ses désirs', 'd’agir selon une maxime universalisable', 'de chercher le plaisir', 'd’obéir au plus fort'], answer: 1, explanation: 'Agis selon une maxime que tu puisses vouloir comme loi universelle.' },
      { id: 'philo-03-q2', question: 'L’utilitarisme juge un acte…', choices: ['à son intention', 'à ses conséquences (le plus grand bonheur)', 'à sa conformité à la loi', 'à sa tradition'], answer: 1, explanation: 'Est bon ce qui produit le plus grand bonheur pour le plus grand nombre.' },
      { id: 'philo-03-q3', question: 'Pour Aristote, la vertu est…', choices: ['un don inné', 'un juste milieu entre deux excès', 'l’obéissance à Dieu', 'la recherche du plaisir'], answer: 1, explanation: 'Le courage est le milieu entre lâcheté et témérité.' },
      { id: 'philo-03-q4', question: 'Kant : traiter l’humanité comme une fin signifie…', choices: ['utiliser les autres pour réussir', 'ne jamais traiter une personne seulement comme un moyen', 'aimer tout le monde', 'obéir à l’État'], answer: 1, explanation: 'La personne a une dignité : elle est une fin en soi.' },
      { id: 'philo-03-q5', question: 'La morale diffère de la loi parce que…', choices: ['la loi est inutile', 'la morale oblige intérieurement, la loi par la sanction extérieure', 'elles disent toujours la même chose', 'la morale n’existe pas'], answer: 1, explanation: 'La loi contraint de l’extérieur ; la morale engage la conscience.' },
    ],
    [
      { id: 'philo-03-f1', front: 'Kant : impératif catégorique ?', back: 'agis selon une maxime universalisable' },
      { id: 'philo-03-f2', front: 'Kant : 2e formule ?', back: 'l’humanité comme fin, jamais seulement comme moyen' },
      { id: 'philo-03-f3', front: 'Utilitarisme (Bentham, Mill) ?', back: 'le plus grand bonheur pour le plus grand nombre' },
      { id: 'philo-03-f4', front: 'Aristote : vertu ?', back: 'juste milieu entre deux excès' },
      { id: 'philo-03-f5', front: 'Aristote : bonheur ?', back: 'eudaimonia : épanouissement d’une vie selon la raison' },
      { id: 'philo-03-f6', front: 'Morale vs loi ?', back: 'morale : obligation intérieure ; loi : sanction extérieure' },
    ],
  ),
  ch(
    'philo-04', 'philo', 4, 'La vérité et la science',
    'Qu’est-ce que la vérité ? Comment la science la connaît-elle ?',
    [
      'Vérité et opinion',
      'La démarche scientifique (Popper)',
      'Vérité et relativisme',
      'Science et croyance',
    ],
    `La vérité s'oppose à l'opinion. L'opinion est une croyance sans preuve, souvent reçue de l'entourage ou des habitudes ; elle peut être vraie par hasard, mais elle n'est pas justifiée. La vérité exige des raisons : une affirmation est vraie quand elle correspond à la réalité (théorie de la correspondance) ou quand elle s'accorde avec les autres connaissances établies (théorie de la cohérence). Platon distingue l'opinion (doxa), qui porte sur les apparences changeantes, et la science (epistémè), qui porte sur ce qui est stable et démontrable. Le mythe de la caverne illustre le passage de l'opinion à la vérité : difficile, mais libérateur.

Comment la science connaît-elle la vérité ? Popper répond que la science ne prouve jamais définitivement : elle propose des théories et cherche à les réfuter. Une théorie est scientifique si elle est réfutable, c'est-à-dire si l'on peut imaginer une expérience qui la contredirait. Une théorie qui survit à de nombreux tests est corroborée, jamais vérifiée absolument. C'est ce qui distingue la science de la pseudo-science : l'astrologie, par exemple, explique tout après coup et ne risque aucune réfutation. La démarche scientifique est donc faite d'hypothèses, d'expériences, d'observations et de révisions.

Le relativisme doute qu'il existe une vérité universelle : chaque culture, chaque époque aurait sa vérité. Mais le relativisme se contredit lui-même : affirmer que « tout est relatif » est une affirmation absolue. La science répond par la méthode : les résultats doivent être reproductibles et critiquables par tous, quelle que soit la culture du chercheur. La vérité scientifique est provisoire et perfectible, mais elle n'est pas arbitraire : elle résiste aux tests.

La science diffère de la croyance : la croyance adhère sans preuve ou malgré les preuves, la science exige des preuves et accepte de se corriger. Cela ne veut pas dire que la croyance est sans valeur : elle peut donner du sens à la vie. Mais il ne faut pas confondre les registres : la science dit comment le monde fonctionne, la croyance dit ce qu'il signifie pour nous.`,
    [
      { id: 'philo-04-q1', question: 'L’opinion diffère de la vérité parce que…', choices: ['elle est toujours fausse', 'elle est une croyance sans justification', 'elle est populaire', 'elle est ancienne'], answer: 1, explanation: 'L’opinion peut être vraie par hasard, mais elle n’est pas justifiée par des raisons.' },
      { id: 'philo-04-q2', question: 'Pour Popper, une théorie est scientifique si…', choices: ['elle est prouvée définitivement', 'elle est réfutable (on peut imaginer un test qui la contredirait)', 'tout le monde y croit', 'elle est ancienne'], answer: 1, explanation: 'La réfutabilité distingue la science de la pseudo-science.' },
      { id: 'philo-04-q3', question: 'Platon distingue…', choices: ['la doxa (opinion) et l’epistémè (science)', 'le vrai et le beau', 'l’âme et le corps', 'le bien et le mal'], answer: 0, explanation: 'Doxa : apparences changeantes ; epistémè : connaissance stable et démontrable.' },
      { id: 'philo-04-q4', question: 'Le relativisme affirme…', choices: ['qu’il existe une vérité universelle', 'que la vérité dépend des cultures et des époques', 'que la science est inutile', 'que tout est faux'], answer: 1, explanation: 'Chaque culture aurait sa vérité ; mais cette thèse se contredit elle-même.' },
      { id: 'philo-04-q5', question: 'La démarche scientifique repose sur…', choices: ['la croyance et la tradition', 'hypothèses, expériences, observations, révisions', 'l’autorité des anciens', 'le vote majoritaire'], answer: 1, explanation: 'On propose des théories, on les teste, on les corrige.' },
    ],
    [
      { id: 'philo-04-f1', front: 'Opinion vs vérité ?', back: 'opinion : croyance sans preuve ; vérité : affirmation justifiée' },
      { id: 'philo-04-f2', front: 'Popper : science = ?', back: 'théorie réfutable, corroborée jamais vérifiée absolument' },
      { id: 'philo-04-f3', front: 'Platon : doxa / epistémè ?', back: 'opinion sur les apparences / science démontrable' },
      { id: 'philo-04-f4', front: 'Relativisme ?', back: 'la vérité dépendrait des cultures — thèse qui se contredit' },
      { id: 'philo-04-f5', front: 'Science vs croyance ?', back: 'science : preuves et correction ; croyance : adhésion sans preuve' },
      { id: 'philo-04-f6', front: 'Mythe de la caverne ?', back: 'passage difficile de l’opinion à la vérité' },
    ],
  ),
  ch(
    'philo-05', 'philo', 5, 'L’État et la justice',
    'Pourquoi obéir à l’État ? Qu’est-ce qu’une société juste ?',
    [
      'Contrat social (Hobbes, Locke, Rousseau)',
      'Légitimité et pouvoir',
      'Justice et égalité (Rawls)',
      'Désobéissance civile',
    ],
    `Pourquoi obéir à l'État ? La théorie du contrat social répond que le pouvoir est légitime parce qu'il repose sur un accord, réel ou supposé, entre les citoyens. Hobbes part de l'état de nature, une guerre de tous contre tous où la vie est « solitaire, pauvre, désagréable, brutale et brève » : pour survivre, les hommes cèdent toute leur liberté à un souverain absolu, le Léviathan, qui garantit la sécurité. Locke accepte le contrat mais le limite : l'État existe pour protéger les droits naturels (la vie, la liberté, la propriété), et le peuple peut résister à un gouvernement qui les viole. Rousseau radicalise : le contrat doit exprimer la volonté générale, et chacun, en obéissant à la loi qu'il s'est donnée, n'obéit qu'à lui-même : c'est la liberté civile.

La légitimité distingue le pouvoir de la simple force : un gouvernement légitime est reconnu comme ayant le droit de commander. Max Weber distingue trois types de légitimité : traditionnelle (la coutume, la monarchie), charismatique (le chef exceptionnel) et rationnelle-légale (les règles et les institutions, comme dans les démocraties modernes). Un pouvoir sans légitimité ne tient que par la contrainte et finit par s'effondrer.

Qu'est-ce qu'une société juste ? Rawls propose une expérience de pensée : imaginez que vous deviez choisir les règles de la société sans savoir quelle place vous y occuperez (le « voile d'ignorance »). Vous choisiriez alors deux principes : l'égalité des libertés fondamentales pour tous, et le principe de différence — les inégalités ne sont justes que si elles profitent aux plus défavorisés et si les positions sont ouvertes à tous. La justice n'est donc pas l'égalité stricte, mais l'équité.

La désobéissance civile pose la limite de l'obéissance : quand une loi est profondément injuste, peut-on la désobéir ? Thoreau, Gandhi et Martin Luther King ont défendu une désobéissance publique, non violente, assumée (on accepte la sanction) pour faire changer une loi injuste. Elle se distingue de la révolte et du crime : elle vise à rappeler l'État à ses propres principes.`,
    [
      { id: 'philo-05-q1', question: 'Pour Hobbes, l’état de nature est…', choices: ['un âge d’or paisible', 'une guerre de tous contre tous', 'une démocratie', 'un état sans hommes'], answer: 1, explanation: 'Sans État, la vie est « solitaire, pauvre, désagréable, brutale et brève ».' },
      { id: 'philo-05-q2', question: 'Pour Locke, l’État existe pour…', choices: ['tout contrôler', 'protéger les droits naturels (vie, liberté, propriété)', 'enrichir le roi', 'faire la guerre'], answer: 1, explanation: 'Le contrat lockéen protège les droits ; le peuple peut résister s’ils sont violés.' },
      { id: 'philo-05-q3', question: 'Pour Rousseau, la volonté générale est…', choices: ['la somme des intérêts particuliers', 'la volonté du peuple orientée vers l’intérêt commun', 'la volonté du roi', 'l’opinion majoritaire du moment'], answer: 1, explanation: 'La volonté générale vise l’intérêt commun, non la somme des égoïsmes.' },
      { id: 'philo-05-q4', question: 'Pour Rawls, les inégalités sont justes si…', choices: ['elles profitent aux plus riches', 'elles profitent aux plus défavorisés (principe de différence)', 'elles sont très grandes', 'elles sont décidées par le roi'], answer: 1, explanation: 'Derrière le voile d’ignorance, on n’accepte une inégalité que si elle aide les plus mal lotis.' },
      { id: 'philo-05-q5', question: 'La désobéissance civile est…', choices: ['un crime ordinaire', 'une désobéissance publique, non violente et assumée contre une loi injuste', 'une révolte armée', 'un refus de payer ses impôts par égoïsme'], answer: 1, explanation: 'Thoreau, Gandhi, King : désobéir ouvertement, sans violence, en acceptant la sanction.' },
    ],
    [
      { id: 'philo-05-f1', front: 'Hobbes : état de nature ?', back: 'guerre de tous contre tous → souverain absolu' },
      { id: 'philo-05-f2', front: 'Locke : rôle de l’État ?', back: 'protéger vie, liberté, propriété ; droit de résistance' },
      { id: 'philo-05-f3', front: 'Rousseau : volonté générale ?', back: 'volonté du peuple vers l’intérêt commun' },
      { id: 'philo-05-f4', front: 'Rawls : voile d’ignorance ?', back: 'choisir les règles sans connaître sa place' },
      { id: 'philo-05-f5', front: 'Rawls : principe de différence ?', back: 'inégalités justes si elles profitent aux plus défavorisés' },
      { id: 'philo-05-f6', front: 'Désobéissance civile ?', back: 'publique, non violente, assumée (Thoreau, Gandhi, King)' },
    ],
  ),
  ch(
    'philo-06', 'philo', 6, 'Le travail et la technique',
    'Le travail libère-t-il ou aliène-t-il ? La technique est-elle neutre ?',
    [
      'Travail et humanisation (Marx, Arendt)',
      'Aliénation',
      'Technique et progrès',
      'Travail et bonheur',
    ],
    `Le travail est d'abord ce par quoi l'homme se fait homme. En transformant la nature, il se transforme lui-même : l'outil, l'habitation, l'agriculture sont des œuvres humaines qui distinguent l'homme de l'animal. Marx voit dans le travail l'essence de l'homme : en produisant, l'homme s'extériorise et se reconnaît dans son œuvre. Arendt distingue le labeur (subvenir aux besoins, cycle sans fin), le travail (fabriquer des objets durables) et l'action (agir avec les autres dans l'espace public) : seule l'action est proprement politique.

Mais le travail peut aussi aliéner. Chez Marx, l'ouvrier salarié est aliéné quatre fois : par rapport au produit (qui appartient au patron), par rapport à l'activité elle-même (imposée, répétitive), par rapport à sa propre nature (le travail devient un simple moyen de survie) et par rapport aux autres hommes (concurrence au lieu de coopération). L'aliénation, c'est devenir étranger à soi-même dans son propre travail. Les formes modernes de l'aliénation (travail à la chaîne, tâches morcelées, surveillance) actualisent cette analyse.

La technique pose une question voisine : est-elle neutre, un simple outil dont l'usage dépend de nous ? Ellul et Heidegger répondent que non : la technique forme un système qui impose sa propre logique (efficacité, rentabilité, vitesse) et transforme nos vies, nos valeurs, notre rapport au monde. Le téléphone portable n'est pas un simple outil : il change notre attention, nos relations, notre rapport au temps. La technique n'est ni bonne ni mauvaise en soi, mais elle n'est jamais neutre.

Le progrès technique est-il un progrès humain ? Le travail libère quand il donne du sens, de l'autonomie et une reconnaissance ; il aliène quand il épuise et dépossède. La question n'est pas de refuser la technique, mais de la maîtriser : réduire le temps de travail, partager ses fruits, orienter l'innovation vers les besoins humains. Le bonheur au travail tient à l'autonomie, à la compétence et au lien social, plus qu'au salaire seul.`,
    [
      { id: 'philo-06-q1', question: 'Pour Marx, l’aliénation du travailleur est…', choices: ['une maladie mentale', 'le fait de devenir étranger à son produit, son activité, sa nature et aux autres', 'le chômage', 'la paresse'], answer: 1, explanation: 'Quatre aliénations : produit, activité, nature humaine, rapports aux autres.' },
      { id: 'philo-06-q2', question: 'Pour Arendt, l’action se distingue du travail parce qu’elle…', choices: ['produit des objets', 'se fait avec les autres dans l’espace public', 'nourrit le corps', 'est répétitive'], answer: 1, explanation: 'Labeur : besoins ; travail : objets durables ; action : vie politique avec autrui.' },
      { id: 'philo-06-q3', question: 'La technique est-elle neutre ?', choices: ['oui, c’est un simple outil', 'non, elle impose sa logique et transforme nos vies', 'elle est toujours mauvaise', 'elle n’existe pas'], answer: 1, explanation: 'Ellul, Heidegger : la technique n’est jamais neutre, elle change nos valeurs et nos rapports.' },
      { id: 'philo-06-q4', question: 'Pour Marx, le travail est…', choices: ['une malédiction', 'l’essence de l’homme : en produisant, il se reconnaît dans son œuvre', 'inutile', 'un loisir'], answer: 1, explanation: 'Le travail humanise : l’homme s’extériorise dans ce qu’il produit.' },
      { id: 'philo-06-q5', question: 'Le progrès technique est un progrès humain si…', choices: ['il va plus vite', 'il libère du temps et sert les besoins humains', 'il remplace tous les emplois', 'il coûte cher'], answer: 1, explanation: 'La technique vaut par ce qu’elle libère et sert, non par sa seule puissance.' },
    ],
    [
      { id: 'philo-06-f1', front: 'Marx : aliénation ?', back: 'étranger à son produit, son activité, sa nature, aux autres' },
      { id: 'philo-06-f2', front: 'Arendt : labeur / travail / action ?', back: 'besoins / objets durables / vie publique avec autrui' },
      { id: 'philo-06-f3', front: 'Technique neutre ?', back: 'non : elle impose sa logique (efficacité, vitesse)' },
      { id: 'philo-06-f4', front: 'Marx : travail = ?', back: 'essence de l’homme, il se reconnaît dans son œuvre' },
      { id: 'philo-06-f5', front: 'Bonheur au travail ?', back: 'autonomie, compétence, lien social' },
      { id: 'philo-06-f6', front: 'Progrès technique vs progrès humain ?', back: 'le technique ne vaut que s’il sert l’humain' },
    ],
  ),
  ch(
    'philo-07', 'philo', 7, 'La culture et l’art',
    'Qu’est-ce que la culture ? L’art est-il utile ? Le beau est-il universel ?',
    [
      'Nature et culture',
      'L’art et le beau (Kant)',
      'Culture et identité',
      'Art et société',
    ],
    `La culture est ce que l'homme ajoute à la nature : la langue, les techniques, les institutions, les arts, les croyances. L'homme est un être de culture : il naît dans un monde déjà humain, avec des règles et des significations. La nature donne des besoins, la culture donne les manières de les satisfaire. Le débat nature/culture traverse la philosophie : l'homme a-t-il une nature fixe, ou la culture le fait-elle entièrement ? La réponse la plus solide est mixte : la biologie donne des capacités, la culture les forme.

L'art est la partie de la culture qui vise le beau plutôt que l'utile. Kant définit le beau comme « ce qui plaît universellement sans concept » : le jugement de goût prétend à l'universalité (ceci est beau, pour tous) sans pouvoir se prouver par des règles. Le beau se distingue de l'agréable (qui plaît aux sens, subjectivement) et du bon (qui plaît à la raison, par son utilité). L'art n'a pas d'utilité directe, mais il a une finalité sans fin : il donne à sentir et à penser, il ouvre un monde.

La culture forge l'identité : la langue qu'on parle, les récits qu'on entend, les fêtes qu'on célèbre disent qui l'on est. Mais l'identité culturelle n'enferme pas : on peut appartenir à plusieurs cultures, et les cultures se transforment par les rencontres. Le relativisme culturel affirme que chaque culture a ses propres valeurs, sans hiérarchie possible ; l'universalisme répond que certaines valeurs (la dignité humaine, par exemple) valent pour tous. La question est vive en Côte d'Ivoire, où traditions et modernité se rencontrent.

L'art est aussi social et politique : il célèbre, il dénonce, il console. Le griot transmet la mémoire, le musicien porte les espoirs, le cinéaste raconte la société. L'art engagé met la beauté au service d'une cause ; l'art pour l'art revendique l'autonomie du beau. Dans les deux cas, l'art fait voir le monde autrement : il ne le reproduit pas, il le révèle.`,
    [
      { id: 'philo-07-q1', question: 'La culture est…', choices: ['ce que la nature donne', 'ce que l’homme ajoute à la nature (langue, techniques, arts)', 'un don divin', 'une maladie'], answer: 1, explanation: 'L’homme naît dans un monde déjà humain, fait de significations.' },
      { id: 'philo-07-q2', question: 'Pour Kant, le beau est…', choices: ['ce qui est utile', 'ce qui plaît universellement sans concept', 'ce qui plaît aux sens', 'ce qui coûte cher'], answer: 1, explanation: 'Le jugement de goût prétend à l’universalité sans se prouver par des règles.' },
      { id: 'philo-07-q3', question: 'Le beau se distingue de l’agréable parce que…', choices: ['il coûte plus cher', 'il prétend à l’universalité, l’agréable est subjectif', 'il est utile', 'il est ancien'], answer: 1, explanation: 'L’agréable plaît aux sens de chacun ; le beau prétend plaire à tous.' },
      { id: 'philo-07-q4', question: 'Le relativisme culturel affirme…', choices: ['qu’une culture est supérieure', 'que chaque culture a ses valeurs, sans hiérarchie', 'qu’il n’y a pas de culture', 'que la culture est inutile'], answer: 1, explanation: 'Pas de hiérarchie entre cultures ; l’universalisme répond par des valeurs communes.' },
      { id: 'philo-07-q5', question: 'L’art engagé…', choices: ['ne s’occupe que du beau', 'met la beauté au service d’une cause', 'refuse toute beauté', 'est interdit'], answer: 1, explanation: 'Il dénonce, célèbre, porte des espoirs : la beauté sert une cause.' },
    ],
    [
      { id: 'philo-07-f1', front: 'Culture = ?', back: 'ce que l’homme ajoute à la nature' },
      { id: 'philo-07-f2', front: 'Kant : le beau ?', back: 'ce qui plaît universellement sans concept' },
      { id: 'philo-07-f3', front: 'Beau / agréable / bon ?', back: 'universel sans concept / subjectif / utile' },
      { id: 'philo-07-f4', front: 'Culture et identité ?', back: 'la culture forge l’identité sans enfermer' },
      { id: 'philo-07-f5', front: 'Relativisme culturel ?', back: 'chaque culture a ses valeurs, sans hiérarchie' },
      { id: 'philo-07-f6', front: 'Art et société ?', back: 'l’art célèbre, dénonce, console, révèle le monde' },
    ],
  ),
  ch(
    'philo-08', 'philo', 8, 'La religion',
    'Croire est-il raisonnable ? Religion, morale et société.',
    [
      'Foi et raison',
      'Religion et morale',
      'Tolérance',
      'Sécularisation',
    ],
    `Croire est-il raisonnable ? La foi repose sur la confiance et la révélation, la raison sur la preuve et la démonstration. Sont-elles compatibles ? Thomas d'Aquin pense que la foi et la raison ne se contredisent pas : la raison peut prouver l'existence de Dieu, la foi va plus loin par la révélation. Pascal, lui, parie : la raison ne peut ni prouver ni réfuter Dieu, mais il est raisonnable de parier sur son existence, car on a tout à gagner et rien à perdre. Kant limite la raison : Dieu n'est pas un objet de connaissance, mais un postulat de la raison pratique — il faut croire pour que la morale ait un sens.

La religion a longtemps fondé la morale et le lien social : les commandements disaient le bien et le mal, les rites rassemblaient la communauté. Durkheim définit la religion comme un système de croyances et de pratiques relatives au sacré, qui unit les hommes en une communauté morale. Mais la morale peut-elle se passer de la religion ? Kant pense que la loi morale vient de la raison elle-même ; les athées peuvent être moraux. La question est de savoir si une société sans religion peut fonder des valeurs communes.

La tolérance est la réponse politique à la diversité des croyances. Locke défend la tolérance religieuse : l'État ne doit pas imposer une religion, car la foi ne se commande pas. Voltaire dénonce l'intolérance et le fanatisme : « Je ne suis pas d'accord avec ce que vous dites, mais je me battrai pour que vous puissiez le dire ». La tolérance n'est pas l'indifférence : elle exige de respecter les croyances d'autrui tout en gardant le droit de les critiquer.

La sécularisation est le recul de la place publique de la religion : l'État devient laïc, la science explique le monde sans recourir au surnaturel, les rites perdent leur emprise. Mais la religion ne disparaît pas : elle se transforme, devient affaire privée ou communautaire. En Côte d'Ivoire, où cohabitent chrétiens, musulmans et religions traditionnelles, la tolérance religieuse est une condition de la paix sociale.`,
    [
      { id: 'philo-08-q1', question: 'Pour Pascal, le pari sur Dieu est raisonnable parce que…', choices: ['la raison prouve Dieu', 'on a tout à gagner et rien à perdre', 'l’Église l’ordonne', 'tout le monde y croit'], answer: 1, explanation: 'La raison ne tranche pas : parier sur Dieu est le choix le plus avantageux.' },
      { id: 'philo-08-q2', question: 'Pour Durkheim, la religion est…', choices: ['une illusion', 'un système de croyances et de pratiques qui unit une communauté morale', 'une science', 'un pouvoir politique'], answer: 1, explanation: 'Le sacré rassemble les hommes en communauté morale.' },
      { id: 'philo-08-q3', question: 'Locke défend la tolérance religieuse parce que…', choices: ['toutes les religions sont vraies', 'la foi ne se commande pas, l’État ne doit pas l’imposer', 'il ne croit en rien', 'la religion est inutile'], answer: 1, explanation: 'On ne peut pas forcer une conviction intérieure.' },
      { id: 'philo-08-q4', question: 'La sécularisation est…', choices: ['la disparition totale de la religion', 'le recul de la place publique de la religion', 'une nouvelle religion', 'la persécution des croyants'], answer: 1, explanation: 'L’État devient laïc, la religion devient affaire privée ou communautaire.' },
      { id: 'philo-08-q5', question: 'Pour Kant, Dieu est…', choices: ['prouvé par la science', 'un postulat de la raison pratique, nécessaire à la morale', 'une illusion à détruire', 'le créateur de la loi morale'], answer: 1, explanation: 'Dieu n’est pas connu, mais postulé pour que la morale ait un sens.' },
    ],
    [
      { id: 'philo-08-f1', front: 'Foi vs raison ?', back: 'foi : confiance, révélation ; raison : preuve, démonstration' },
      { id: 'philo-08-f2', front: 'Pascal : le pari ?', back: 'parier sur Dieu : tout à gagner, rien à perdre' },
      { id: 'philo-08-f3', front: 'Durkheim : religion = ?', back: 'croyances et pratiques du sacré qui unissent une communauté' },
      { id: 'philo-08-f4', front: 'Tolérance (Locke, Voltaire) ?', back: 'respecter les croyances d’autrui, sans imposer la sienne' },
      { id: 'philo-08-f5', front: 'Sécularisation ?', back: 'recul de la place publique de la religion' },
      { id: 'philo-08-f6', front: 'Kant : Dieu ?', back: 'postulat de la raison pratique' },
    ],
  ),
  // ── FRANÇAIS ──
  ch(
    'fr-01', 'francais', 1, 'Le roman',
    'Lire et analyser un roman : narration, personnages, temps, registres.',
    [
      'Narration et point de vue',
      'Personnages et héros',
      'Temps et espace',
      'Registres (réaliste, fantastique…)',
    ],
    `Le roman raconte une histoire par l'intermédiaire d'un narrateur. Le point de vue (ou focalisation) détermine ce que le lecteur sait. En focalisation interne, le lecteur voit par les yeux d'un personnage et ne sait que ce qu'il sait ; en focalisation externe, il observe de l'extérieur, sans accès aux pensées ; en focalisation zéro (narrateur omniscient), il sait tout, y compris les pensées de tous les personnages. Le narrateur peut être un personnage de l'histoire (homodiégétique) ou extérieur à elle (hétérodiégétique). Le choix du point de vue oriente toute la lecture : il crée le suspense, la sympathie ou l'ironie.

Les personnages portent les thèmes du roman. Le héros (ou protagoniste) évolue au cours du récit : il apprend, il change, il affronte des épreuves. Les personnages secondaires le révèlent par contraste ou l'aident. L'auteur caractérise ses personnages par le portrait (physique et moral), par leurs paroles, par leurs actes et par le regard des autres. Un personnage peut être un type (le vieillard sage, l'arriviste) ou un individu singulier. Dans le roman africain, le personnage incarne souvent une tension entre tradition et modernité.

Le temps du roman n'est pas le temps réel : l'auteur peut ralentir (description, dialogue), accélérer (sommaire), revenir en arrière (analepse ou flash-back) ou anticiper (prolepse). L'ordre du récit n'est pas forcément l'ordre des événements. L'espace construit le monde du roman : le village, la ville, la maison disent le milieu social, l'enfermement ou la liberté. Le réalisme décrit le monde tel qu'il est ; le merveilleux y ajoute des éléments surnaturels acceptés comme normaux.

Les registres orientent l'effet produit : le registre réaliste décrit fidèlement, le registre tragique suscite la pitié et la terreur, le registre comique fait rire, le registre fantastique installe le doute entre le réel et le surnaturel, le registre lyrique exprime les sentiments. Un même roman peut mêler plusieurs registres. Analyser un roman, c'est montrer comment la narration, les personnages, le temps, l'espace et les registres servent le sens de l'œuvre.`,
    [
      { id: 'fr-01-q1', question: 'En focalisation interne, le lecteur…', choices: ['sait tout sur tous les personnages', 'ne sait que ce que sait le personnage', 'observe de l’extérieur sans pensées', 'est l’auteur lui-même'], answer: 1, explanation: 'Le lecteur voit par les yeux d’un personnage, avec ses limites.' },
      { id: 'fr-01-q2', question: 'Un narrateur omniscient…', choices: ['est un personnage de l’histoire', 'sait tout, y compris les pensées de tous', 'ne sait rien', 'raconte à la première personne'], answer: 1, explanation: 'Focalisation zéro : le narrateur connaît tout de l’histoire.' },
      { id: 'fr-01-q3', question: 'Une analepse est…', choices: ['une anticipation', 'un retour en arrière dans le récit', 'une description', 'un dialogue'], answer: 1, explanation: 'L’analepse (flash-back) raconte un événement antérieur.' },
      { id: 'fr-01-q4', question: 'Le registre fantastique…', choices: ['fait rire', 'installe le doute entre réel et surnaturel', 'décrit fidèlement le réel', 'exprime les sentiments'], answer: 1, explanation: 'Le fantastique hésite entre explication rationnelle et surnaturelle.' },
      { id: 'fr-01-q5', question: 'Le héros d’un roman se reconnaît à…', choices: ['sa richesse', 'son évolution au cours du récit', 'son nom', 'sa beauté'], answer: 1, explanation: 'Le protagoniste apprend et change en affrontant des épreuves.' },
    ],
    [
      { id: 'fr-01-f1', front: 'Focalisation interne ?', back: 'le lecteur ne sait que ce que sait le personnage' },
      { id: 'fr-01-f2', front: 'Focalisation zéro ?', back: 'narrateur omniscient : il sait tout' },
      { id: 'fr-01-f3', front: 'Analepse / prolepse ?', back: 'retour en arrière / anticipation' },
      { id: 'fr-01-f4', front: 'Registres ?', back: 'réaliste, tragique, comique, fantastique, lyrique' },
      { id: 'fr-01-f5', front: 'Narrateur homodiégétique ?', back: 'narrateur personnage de l’histoire' },
      { id: 'fr-01-f6', front: 'Caractérisation d’un personnage ?', back: 'portrait, paroles, actes, regard des autres' },
    ],
  ),
  ch(
    'fr-02', 'francais', 2, 'La poésie',
    'Lire la poésie : vers, images, rythme et sens.',
    [
      'Vers et prosodie',
      'Images et figures de style',
      'Lyrisme et engagement',
      'Poésie et modernité',
    ],
    `La poésie travaille le langage comme une matière : le son, le rythme et l'image comptent autant que le sens. Le vers est l'unité de base : on compte les syllabes (l'alexandrin en a douze, l'octosyllabe huit) en respectant les règles de la versification (l'e muet, la diérèse). La rime est la répétition d'un son en fin de vers : elle peut être riche, suffisante ou pauvre, croisée, embrassée ou suivie. Le rythme naît aussi des répétitions, des anaphores et des parallélismes. La strophe organise les vers en groupes (quatrain, tercet, sonnet de deux quatrains et deux tercets).

Les figures de style créent des images. La comparaison rapproche deux éléments avec un outil (« comme », « tel ») ; la métaphore les identifie sans outil (« la mer est un miroir »). La personnification prête des traits humains à une chose ; l'hyperbole exagère ; l'antithèse oppose ; l'oxymore réunit des contraires (« une obscure clarté »). L'allitération répète des consonnes, l'assonance des voyelles : le son suggère le sens. Lire un poème, c'est d'abord écouter sa musique avant d'en chercher le sens.

La poésie peut être lyrique : le poète exprime ses sentiments (l'amour, la douleur, la joie) à la première personne, comme Lamartine, Hugo ou, en Afrique, Senghor. Elle peut être engagée : le poète dénonce l'injustice et défend une cause, comme Césaire dans le Cahier d'un retour au pays natal, ou les poètes de la négritude qui affirment la dignité de l'homme noir. Le lyrisme et l'engagement ne s'opposent pas : le poème personnel peut porter une voix collective.

La poésie moderne, de Baudelaire à Apollinaire, libère le vers : vers libre, prose poétique, calligrammes, images surprenantes. Baudelaire trouve la beauté dans le laid (« tu m'as donné ta boue et j'en ai fait de l'or ») ; Rimbaud dérègle les sens ; Apollinaire invente le calligramme. La poésie contemporaine africaine continue cette liberté, entre oralité et écriture, entre langues africaines et français.`,
    [
      { id: 'fr-02-q1', question: 'Un alexandrin compte…', choices: ['8 syllabes', '10 syllabes', '12 syllabes', '14 syllabes'], answer: 2, explanation: 'L’alexandrin est le vers de douze syllabes.' },
      { id: 'fr-02-q2', question: 'La métaphore diffère de la comparaison parce que…', choices: ['elle est plus longue', 'elle identifie deux éléments sans outil de comparaison', 'elle ne crée pas d’image', 'elle rime'], answer: 1, explanation: 'Comparaison : « comme » ; métaphore : identification directe.' },
      { id: 'fr-02-q3', question: 'Un sonnet est composé de…', choices: ['trois quatrains', 'deux quatrains et deux tercets', 'quatre tercets', 'dix vers libres'], answer: 1, explanation: 'Le sonnet classique : 2 quatrains + 2 tercets = 14 vers.' },
      { id: 'fr-02-q4', question: 'La poésie engagée…', choices: ['ne parle que d’amour', 'dénonce l’injustice et défend une cause', 'refuse tout message', 'n’utilise que le vers libre'], answer: 1, explanation: 'Césaire, la négritude : le poème porte une cause collective.' },
      { id: 'fr-02-q5', question: 'L’allitération est…', choices: ['la répétition de consonnes', 'la répétition de rimes', 'une comparaison', 'une exagération'], answer: 0, explanation: 'L’allitération répète des consonnes ; l’assonance répète des voyelles.' },
    ],
    [
      { id: 'fr-02-f1', front: 'Alexandrin ?', back: 'vers de 12 syllabes' },
      { id: 'fr-02-f2', front: 'Sonnet ?', back: '2 quatrains + 2 tercets (14 vers)' },
      { id: 'fr-02-f3', front: 'Métaphore vs comparaison ?', back: 'métaphore : sans outil ; comparaison : avec « comme »' },
      { id: 'fr-02-f4', front: 'Allitération / assonance ?', back: 'répétition de consonnes / de voyelles' },
      { id: 'fr-02-f5', front: 'Poésie lyrique ?', back: 'exprime les sentiments à la première personne' },
      { id: 'fr-02-f6', front: 'Poésie engagée ?', back: 'dénonce et défend une cause (Césaire, négritude)' },
    ],
  ),
  ch(
    'fr-03', 'francais', 3, 'Le théâtre',
    'Lire et voir le théâtre : texte et représentation, tragédie et comédie.',
    [
      'Texte et mise en scène',
      'Tragédie et comédie',
      'Personnages et conflit',
      'Le théâtre africain',
    ],
    `Le théâtre est un texte fait pour être joué : il se compose de dialogues et de didascalies (les indications de l'auteur sur le décor, les gestes, les tons). La mise en scène donne vie au texte : le metteur en scène choisit le décor, les costumes, les lumières, le jeu des acteurs. Un même texte peut donner des spectacles très différents. Lire une pièce, c'est donc imaginer sa représentation : qui parle, à qui, dans quel lieu, avec quel ton ?

La tragédie met en scène un personnage de haut rang confronté à un destin fatal : le héros, pris entre son devoir et sa passion, va vers sa perte. Les règles classiques (unité de temps, de lieu et d'action, bienséance, vraisemblance) encadraient la tragédie française du XVIIe siècle (Corneille, Racine). Le registre tragique suscite la pitié et la terreur : le spectateur s'identifie au héros tout en sachant qu'il est condamné. La comédie, elle, corrige les mœurs en riant : elle met en scène des personnages ordinaires, des défauts humains (l'avare, le jaloux, le pédant) et des quiproquos. Molière en est le maître : le rire dénonce sans blesser.

Le moteur du théâtre est le conflit : entre deux personnages, entre un personnage et la société, entre un personnage et lui-même. Le dialogue fait avancer l'action par les échanges, les apartés (paroles dites au public, que les autres personnages n'entendent pas) et les monologues (un personnage seul sur scène, qui dit ses pensées). La double énonciation est propre au théâtre : chaque réplique s'adresse à un personnage et, en même temps, au public.

Le théâtre africain renouvelle ces formes. Sony Labou Tansi, dans La Parenthèse de sang ou Je soussigné cardiaque, mêle le rire et la violence, le français et les langues, pour dire les dictatures et les espoirs. Koffi Kwahulé, Bernard Dadié et Werewere Liking font du théâtre un lieu de mémoire et de critique. Le conte, la danse et la musique y ont une place centrale : le théâtre africain est un art total, héritier de l'oralité.`,
    [
      { id: 'fr-03-q1', question: 'Les didascalies sont…', choices: ['les dialogues des personnages', 'les indications de l’auteur (décor, gestes, tons)', 'les chansons de la pièce', 'le résumé de l’intrigue'], answer: 1, explanation: 'Elles indiquent comment jouer le texte.' },
      { id: 'fr-03-q2', question: 'La tragédie classique respecte…', choices: ['aucune règle', 'les trois unités (temps, lieu, action)', 'la règle du rire', 'le vers libre'], answer: 1, explanation: 'Corneille, Racine : une journée, un lieu, une action.' },
      { id: 'fr-03-q3', question: 'Un aparté est…', choices: ['un monologue', 'une parole dite au public, que les autres personnages n’entendent pas', 'un changement de décor', 'un silence'], answer: 1, explanation: 'L’aparté crée une complicité entre le personnage et le public.' },
      { id: 'fr-03-q4', question: 'La comédie, selon Molière…', choices: ['fait pleurer', 'corrige les mœurs en riant', 'raconte un destin fatal', 'ne parle que des rois'], answer: 1, explanation: 'Le rire dénonce les défauts humains (l’avare, le jaloux).' },
      { id: 'fr-03-q5', question: 'Le théâtre africain (Sony Labou Tansi, Koffi Kwahulé) se caractérise par…', choices: ['la copie du théâtre français', 'le mélange du rire et de la violence, l’oralité, la critique sociale', 'l’absence de dialogue', 'le refus de la scène'], answer: 1, explanation: 'Un art total, héritier de l’oralité, qui dit les dictatures et les espoirs.' },
    ],
    [
      { id: 'fr-03-f1', front: 'Didascalies ?', back: 'indications de l’auteur : décor, gestes, tons' },
      { id: 'fr-03-f2', front: 'Tragédie : règles classiques ?', back: 'unités de temps, de lieu et d’action' },
      { id: 'fr-03-f3', front: 'Comédie : but ?', back: 'corriger les mœurs en riant' },
      { id: 'fr-03-f4', front: 'Aparté ?', back: 'parole au public, inaudible pour les autres personnages' },
      { id: 'fr-03-f5', front: 'Double énonciation ?', back: 'chaque réplique s’adresse au personnage et au public' },
      { id: 'fr-03-f6', front: 'Théâtre africain ?', back: 'Sony Labou Tansi, Koffi Kwahulé : oralité, critique, art total' },
    ],
  ),
  ch(
    'fr-04', 'francais', 4, 'L’argumentation',
    'Convaincre et persuader : thèse, arguments, exemples, procédés.',
    [
      'Thèse et arguments',
      'Exemples et preuves',
      'Convaincre / persuader',
      'Procédés argumentatifs',
    ],
    `Argumenter, c'est défendre une thèse (une opinion à faire admettre) avec des arguments (des raisons) et des exemples (des faits concrets qui illustrent les arguments). La thèse peut être explicite (« je soutiens que… ») ou implicite (à dégager du texte). Les arguments s'appuient sur des valeurs (la justice, la liberté), sur des faits, sur des raisonnements (cause, conséquence, comparaison, autorité). Un bon argument est précis, pertinent et difficile à réfuter.

Convaincre s'adresse à la raison : on démontre, on enchaîne les preuves, on réfute les objections. Persuader s'adresse aux sentiments : on émeut, on séduit, on fait appel aux valeurs et aux images. La rhétorique classique distingue trois moyens de persuasion : le logos (le raisonnement), l'ethos (la crédibilité de celui qui parle) et le pathos (l'émotion de l'auditoire). Un discours efficace les combine : il faut être crédible, raisonner juste et toucher son public.

Les procédés argumentatifs structurent le raisonnement. Les connecteurs logiques marquent les relations : la cause (car, parce que), la conséquence (donc, ainsi), l'opposition (mais, cependant), la concession (certes… mais), l'addition (de plus, en outre). Les questions rhétoriques (dont on connaît la réponse) interpellent le lecteur. Les exemples, les chiffres, les citations d'autorité et les analogies renforcent les arguments. L'antithèse oppose deux idées pour mieux faire ressortir la thèse.

Analyser une argumentation, c'est aussi repérer les stratégies de l'adversaire : le sophisme (raisonnement faux qui a l'air vrai), l'attaque personnelle (on discrédite l'auteur au lieu de réfuter ses idées), la généralisation abusive, l'appel à l'émotion sans preuve. Pour réfuter, on peut contester les faits, montrer que l'argument ne prouve pas la thèse, ou retourner l'argument contre son auteur.`,
    [
      { id: 'fr-04-q1', question: 'Une thèse est…', choices: ['un exemple', 'l’opinion défendue dans un texte', 'une citation', 'une conclusion'], answer: 1, explanation: 'La thèse est ce que l’auteur veut faire admettre.' },
      { id: 'fr-04-q2', question: 'Convaincre s’adresse…', choices: ['aux sentiments', 'à la raison', 'à la mémoire', 'au hasard'], answer: 1, explanation: 'Convaincre : démontrer par le raisonnement ; persuader : émouvoir.' },
      { id: 'fr-04-q3', question: 'L’ethos, en rhétorique, est…', choices: ['le raisonnement', 'la crédibilité de celui qui parle', 'l’émotion de l’auditoire', 'la conclusion'], answer: 1, explanation: 'Logos : raison ; ethos : crédibilité ; pathos : émotion.' },
      { id: 'fr-04-q4', question: '« Certes… mais » marque…', choices: ['la cause', 'la concession', 'la conséquence', 'l’addition'], answer: 1, explanation: 'On accorde un point à l’adversaire avant de le dépasser.' },
      { id: 'fr-04-q5', question: 'Un sophisme est…', choices: ['un bon argument', 'un raisonnement faux qui a l’air vrai', 'une citation d’autorité', 'un exemple chiffré'], answer: 1, explanation: 'Le sophisme trompe : il faut le repérer pour le réfuter.' },
    ],
    [
      { id: 'fr-04-f1', front: 'Thèse / argument / exemple ?', back: 'opinion défendue / raison / fait concret' },
      { id: 'fr-04-f2', front: 'Convaincre vs persuader ?', back: 'raison vs sentiments' },
      { id: 'fr-04-f3', front: 'Logos / ethos / pathos ?', back: 'raisonnement / crédibilité / émotion' },
      { id: 'fr-04-f4', front: 'Connecteurs : cause, conséquence, opposition ?', back: 'car, parce que / donc, ainsi / mais, cependant' },
      { id: 'fr-04-f5', front: 'Sophisme ?', back: 'raisonnement faux qui a l’air vrai' },
      { id: 'fr-04-f6', front: 'Concession ?', back: '« certes… mais » : accorder puis dépasser' },
    ],
  ),
  ch(
    'fr-05', 'francais', 5, 'La dissertation',
    'Méthode de la dissertation : problématique, plan, introduction, développement, conclusion.',
    [
      'Analyser le sujet et problématiser',
      'Plan dialectique et thématique',
      'Introduction et conclusion',
      'Rédaction et transitions',
    ],
    `La dissertation est un exercice de réflexion : elle répond à une question par un raisonnement construit, en s'appuyant sur des connaissances et des exemples. La première étape est l'analyse du sujet : on repère les mots clés, on définit les notions, on distingue ce que le sujet demande de ce qu'il ne demande pas. Une citation à commenter n'est pas un sujet de dissertation : il faut la discuter, pas seulement l'illustrer.

La problématique est la question directrice du devoir : elle reformule le sujet sous forme d'une tension, d'un paradoxe ou d'un problème à résoudre. Par exemple, pour le sujet « Le travail libère-t-il l'homme ? », la problématique peut être : « Si le travail est nécessaire à la survie, comment peut-il être à la fois contrainte et libération ? » Une bonne problématique annonce le plan et donne au devoir son unité : tout le développement doit y répondre.

Le plan organise la réponse. Le plan dialectique (thèse / antithèse / synthèse) convient quand le sujet contient une tension : on défend d'abord une position, puis la position contraire, puis on dépasse l'opposition. Le plan thématique convient quand le sujet invite à explorer plusieurs aspects : on traite successivement les différents thèmes (par exemple, les causes, les manifestations, les conséquences). Chaque partie est une étape du raisonnement, annoncée et reliée par des transitions.

L'introduction comporte trois moments : l'amorce (une phrase qui situe le sujet), la présentation du sujet et de la problématique, l'annonce du plan. Le développement argumente en parties liées : chaque partie commence par une idée directrice, développe des arguments illustrés d'exemples précis (œuvres, auteurs, faits), et se termine par une transition vers la partie suivante. La conclusion répond à la problématique, fait le bilan du raisonnement et peut ouvrir une perspective. La rédaction doit être claire, les phrases bien construites, le vocabulaire précis ; on évite les fautes d'orthographe, qui sont sanctionnées.`,
    [
      { id: 'fr-05-q1', question: 'La problématique est…', choices: ['le plan du devoir', 'la question directrice qui reformule le sujet comme un problème', 'l’introduction', 'la conclusion'], answer: 1, explanation: 'Elle exprime la tension à résoudre et annonce le plan.' },
      { id: 'fr-05-q2', question: 'Le plan dialectique est…', choices: ['thèse / antithèse / synthèse', 'introduction / développement / conclusion', 'causes / conséquences', 'définition / exemples'], answer: 0, explanation: 'Il convient quand le sujet contient une tension à dépasser.' },
      { id: 'fr-05-q3', question: 'L’introduction d’une dissertation comporte…', choices: ['seulement l’annonce du plan', 'amorce, présentation du sujet et de la problématique, annonce du plan', 'la réponse définitive', 'des exemples détaillés'], answer: 1, explanation: 'Trois moments : amorce, problématique, annonce du plan.' },
      { id: 'fr-05-q4', question: 'Un plan thématique convient quand…', choices: ['le sujet est une tension', 'le sujet invite à explorer plusieurs aspects', 'on n’a pas d’idées', 'le sujet est une citation'], answer: 1, explanation: 'On traite successivement les différents thèmes (causes, manifestations, conséquences).' },
      { id: 'fr-05-q5', question: 'La conclusion doit…', choices: ['introduire de nouveaux arguments', 'répondre à la problématique et faire le bilan', 'répéter l’introduction mot pour mot', 'être la partie la plus longue'], answer: 1, explanation: 'Elle répond à la question posée et peut ouvrir une perspective.' },
    ],
    [
      { id: 'fr-05-f1', front: 'Problématique ?', back: 'question directrice : tension ou paradoxe à résoudre' },
      { id: 'fr-05-f2', front: 'Plan dialectique ?', back: 'thèse / antithèse / synthèse' },
      { id: 'fr-05-f3', front: 'Plan thématique ?', back: 'plusieurs aspects successifs (causes, manifestations, conséquences)' },
      { id: 'fr-05-f4', front: 'Introduction : 3 moments ?', back: 'amorce, problématique, annonce du plan' },
      { id: 'fr-05-f5', front: 'Chaque partie : structure ?', back: 'idée directrice, arguments, exemples, transition' },
      { id: 'fr-05-f6', front: 'Conclusion ?', back: 'réponse à la problématique, bilan, ouverture' },
    ],
  ),
  ch(
    'fr-06', 'francais', 6, 'Le commentaire composé',
    'Méthode du commentaire : lire, dégager les axes, rédiger.',
    [
      'Lecture méthodique',
      'Axes de lecture',
      'Plan du commentaire',
      'Rédaction et citations',
    ],
    `Le commentaire composé explique un texte littéraire en profondeur : il montre comment la forme sert le sens. La première étape est la lecture méthodique : on lit le texte plusieurs fois, on en repère le genre, le registre, la situation d'énonciation (qui parle, à qui, quand, où), puis on relève les procédés (figures de style, champ lexical, rythme, temps verbaux, pronoms) et on note ce qu'ils produisent comme effet. On ne relève pas pour relever : chaque procédé doit être interprété.

La deuxième étape est de dégager deux ou trois axes de lecture : ce sont les grandes idées qui organisent l'interprétation. Par exemple, pour un poème lyrique, les axes peuvent être « l'expression de la douleur », « la nature comme miroir du poète » et « la consolation par l'écriture ». Les axes ne sont pas les parties du texte (début, milieu, fin) : ce sont des angles d'analyse qui traversent tout le texte. Un bon axe est à la fois précis et fécond : il permet de réunir plusieurs procédés et plusieurs citations.

Le plan du commentaire suit les axes : une partie par axe, chacune avec des sous-parties. L'introduction présente le texte (auteur, œuvre, genre, contexte), formule la problématique (ce que le texte fait et comment) et annonce les axes. Le développement analyse chaque axe en citant le texte : on cite brièvement, entre guillemets, puis on interprète la citation — on ne juxtapose jamais des citations sans les commenter. La conclusion fait le bilan de l'interprétation et peut élargir à l'œuvre ou au mouvement littéraire.

La rédaction exige un vocabulaire d'analyse précis (focalisation, champ lexical, anaphore, registre) et des transitions qui marquent la progression. On évite la paraphrase (redire le texte avec d'autres mots) et le jugement gratuit (« c'est beau ») : le commentaire prouve, il ne raconte pas et n'admire pas sans raison.`,
    [
      { id: 'fr-06-q1', question: 'La lecture méthodique consiste à…', choices: ['lire vite le texte', 'relever les procédés et interpréter leurs effets', 'apprendre le texte par cœur', 'compter les mots'], answer: 1, explanation: 'On repère genre, registre, procédés, et on note ce qu’ils produisent.' },
      { id: 'fr-06-q2', question: 'Les axes de lecture sont…', choices: ['les parties du texte (début, milieu, fin)', 'les grandes idées qui organisent l’interprétation', 'les titres des paragraphes', 'les personnages'], answer: 1, explanation: 'Des angles d’analyse qui traversent tout le texte.' },
      { id: 'fr-06-q3', question: 'Dans un commentaire, une citation doit être…', choices: ['longue et sans commentaire', 'brève, entre guillemets, puis interprétée', 'recopiée sans guillemets', 'évitée'], answer: 1, explanation: 'On cite puis on interprète : jamais de citation sans commentaire.' },
      { id: 'fr-06-q4', question: 'La paraphrase, dans un commentaire, est…', choices: ['recommandée', 'à éviter : redire le texte sans l’analyser', 'obligatoire', 'une figure de style'], answer: 1, explanation: 'Le commentaire prouve par l’analyse, il ne redit pas le texte.' },
      { id: 'fr-06-q5', question: 'L’introduction du commentaire présente…', choices: ['seulement le plan', 'le texte, la problématique et les axes', 'la conclusion', 'la biographie complète de l’auteur'], answer: 1, explanation: 'Auteur, œuvre, genre, contexte, problématique, annonce des axes.' },
    ],
    [
      { id: 'fr-06-f1', front: 'Lecture méthodique ?', back: 'relever les procédés et interpréter leurs effets' },
      { id: 'fr-06-f2', front: 'Axes de lecture ?', back: '2 ou 3 grandes idées qui organisent l’interprétation' },
      { id: 'fr-06-f3', front: 'Citation dans un commentaire ?', back: 'brève, entre guillemets, puis interprétée' },
      { id: 'fr-06-f4', front: 'À éviter ?', back: 'paraphrase et jugement gratuit' },
      { id: 'fr-06-f5', front: 'Plan du commentaire ?', back: 'une partie par axe' },
      { id: 'fr-06-f6', front: 'Introduction ?', back: 'présentation du texte, problématique, annonce des axes' },
    ],
  ),
  ch(
    'fr-07', 'francais', 7, 'La littérature africaine',
    'Découvrir les littératures africaines : roman, poésie, théâtre, oralité.',
    [
      'Oralité et écriture',
      'Le roman africain',
      'Négritude et poésie',
      'Engagement et identité',
    ],
    `Les littératures africaines naissent de l'oralité : les contes, les épopées, les proverbes et les chants du griot transmettaient la mémoire et les valeurs avant l'écriture. L'écriture, en français ou en langues africaines, n'a pas effacé l'oralité : elle la prolonge. Le roman africain garde la voix du conteur, les proverbes, les répétitions, les récits enchâssés. L'épopée de Soundiata, transcrite par Djibril Tamsir Niane, montre comment l'oralité devient littérature.

Le roman africain raconte les sociétés en mutation. Camara Laye, dans L'Enfant noir, évoque l'enfance en Guinée et le passage à l'école française. Sembène Ousmane, dans Les Bouts de bois de Dieu, raconte la grève des cheminots de Dakar-Niger : le roman devient une arme de lutte. Mariama Bâ, dans Une si longue lettre, donne la parole à une femme sénégalaise face à la polygamie : le roman devient le lieu d'une parole féminine. Ahmadou Kourouma, dans Les Soleils des indépendances, invente une langue française africanisée pour dire la désillusion des indépendances.

La négritude est le mouvement poétique et intellectuel qui affirme la dignité et la valeur des cultures noires. Césaire, dans le Cahier d'un retour au pays natal, revendique l'identité noire contre le colonialisme ; Senghor, dans ses poèmes, célèbre l'Afrique et invente une poétique du rythme et de l'image. La négritude a été critiquée (elle essentialiserait l'identité noire), mais elle a ouvert la voie aux littératures africaines modernes.

L'engagement reste central : les écrivains africains écrivent pour témoigner, dénoncer et proposer. L'identité qu'ils construisent n'est ni un repli sur le passé ni une imitation de l'Occident : c'est une identité en mouvement, entre tradition et modernité, entre langues et cultures. C'est pourquoi la littérature africaine est une littérature du monde : elle parle de l'Afrique à tous les lecteurs.`,
    [
      { id: 'fr-07-q1', question: 'L’oralité dans les littératures africaines…', choices: ['a disparu avec l’écriture', 'est prolongée par l’écriture (conteur, proverbes, récits)', 'n’existe pas', 'ne concerne que la poésie'], answer: 1, explanation: 'Le roman africain garde la voix du conteur et les proverbes.' },
      { id: 'fr-07-q2', question: 'La négritude affirme…', choices: ['la supériorité d’une race', 'la dignité et la valeur des cultures noires', 'le rejet de toute écriture', 'l’imitation de l’Occident'], answer: 1, explanation: 'Césaire, Senghor : revendiquer l’identité noire contre le colonialisme.' },
      { id: 'fr-07-q3', question: 'Dans Les Bouts de bois de Dieu, Sembène Ousmane raconte…', choices: ['une histoire d’amour', 'la grève des cheminots de Dakar-Niger', 'une épopée médiévale', 'la vie d’un griot'], answer: 1, explanation: 'Le roman devient une arme de lutte : la grève comme épopée collective.' },
      { id: 'fr-07-q4', question: 'Mariama Bâ, dans Une si longue lettre, donne la parole à…', choices: ['un griot', 'une femme sénégalaise face à la polygamie', 'un colon', 'un enfant'], answer: 1, explanation: 'Le roman épistolaire porte une parole féminine.' },
      { id: 'fr-07-q5', question: 'L’épopée de Soundiata a été transcrite par…', choices: ['Senghor', 'Djibril Tamsir Niane', 'Césaire', 'Kourouma'], answer: 1, explanation: 'Soundjata ou l’épopée mandingue (1960) : l’oralité devient littérature.' },
    ],
    [
      { id: 'fr-07-f1', front: 'Oralité ?', back: 'contes, épopées, proverbes, griot — prolongée par l’écriture' },
      { id: 'fr-07-f2', front: 'Négritude ?', back: 'Césaire, Senghor : dignité des cultures noires' },
      { id: 'fr-07-f3', front: 'Camara Laye ?', back: 'L’Enfant noir : enfance en Guinée' },
      { id: 'fr-07-f4', front: 'Sembène Ousmane ?', back: 'Les Bouts de bois de Dieu : grève des cheminots' },
      { id: 'fr-07-f5', front: 'Mariama Bâ ?', back: 'Une si longue lettre : parole féminine, polygamie' },
      { id: 'fr-07-f6', front: 'Kourouma ?', back: 'Les Soleils des indépendances : langue française africanisée' },
    ],
  ),
  ch(
    'fr-08', 'francais', 8, 'Le résumé et la contraction',
    'Résumer et contracter un texte : fidélité, concision, reformulation.',
    [
      'Règles du résumé',
      'Reformulation sans trahir',
      'Contraction et nombre de mots',
      'Enchaînement des idées',
    ],
    `Résumer, c'est réduire un texte en gardant ses idées essentielles, sans ajouter ni trahir. La première étape est de comprendre le texte : on le lit plusieurs fois, on en dégage la thèse et les grandes articulations, on distingue les idées essentielles des exemples, des répétitions et des détails. Un résumé ne retient que l'essentiel : il supprime les exemples (sauf s'ils portent l'idée), les digressions et les redites.

La reformulation est la règle d'or : on redit les idées avec ses propres mots, sans recopier des phrases entières du texte. Recopier, c'est tricher et c'est inutile : le correcteur vérifie que l'élève a compris. Mais reformuler sans trahir exige de la précision : il faut garder le sens exact, les nuances, les articulations logiques. On ne doit ni ajouter d'idées personnelles, ni critiquer le texte, ni prendre parti : le résumé est fidèle et neutre.

La contraction de texte, épreuve du bac, impose un nombre de mots précis (souvent le quart du texte original, avec une marge de 10 %). On compte les mots avec soin : un mot est une suite de lettres séparées par un espace ou un tiret ; les articles et les pronoms comptent. Il faut annoncer le nombre de mots en fin de copie. Respecter le nombre de mots est une partie de l'épreuve : un texte trop long ou trop court est pénalisé.

L'enchaînement des idées doit respecter l'ordre du texte et son mouvement : on garde la progression de l'auteur, on relie les idées par des connecteurs logiques (d'abord, ensuite, ainsi, cependant), on conserve le ton (un texte ironique ne devient pas neutre). Le résumé se rédige en général à la troisième personne, au présent, dans un style clair et concis. C'est un exercice de compréhension autant que d'écriture : bien résumer, c'est avoir compris.`,
    [
      { id: 'fr-08-q1', question: 'Résumer, c’est…', choices: ['recopier les plus belles phrases', 'réduire un texte en gardant ses idées essentielles, sans ajouter ni trahir', 'critiquer le texte', 'raconter le texte avec ses opinions'], answer: 1, explanation: 'Fidélité et concision : l’essentiel, avec ses propres mots.' },
      { id: 'fr-08-q2', question: 'La règle d’or du résumé est…', choices: ['recopier mot pour mot', 'reformuler avec ses propres mots sans trahir le sens', 'ajouter des exemples', 'changer l’ordre des idées'], answer: 1, explanation: 'Reformuler prouve qu’on a compris ; recopier ne prouve rien.' },
      { id: 'fr-08-q3', question: 'Dans un résumé, on supprime…', choices: ['les idées essentielles', 'les exemples, les répétitions et les détails', 'la thèse', 'les articulations logiques'], answer: 1, explanation: 'On ne garde que l’essentiel : thèse et grandes articulations.' },
      { id: 'fr-08-q4', question: 'La contraction au bac impose…', choices: ['aucun nombre de mots', 'un nombre de mots précis (souvent le quart, marge 10 %)', 'un nombre de pages', 'un temps de lecture'], answer: 1, explanation: 'Le nombre de mots est une partie de l’épreuve : il faut l’annoncer.' },
      { id: 'fr-08-q5', question: 'Le résumé se rédige en général…', choices: ['à la première personne, au passé', 'à la troisième personne, au présent', 'au futur', 'en vers'], answer: 1, explanation: 'Troisième personne, présent, style clair et concis, ton conservé.' },
    ],
    [
      { id: 'fr-08-f1', front: 'Résumer ?', back: 'réduire en gardant l’essentiel, sans ajouter ni trahir' },
      { id: 'fr-08-f2', front: 'Règle d’or ?', back: 'reformuler avec ses propres mots' },
      { id: 'fr-08-f3', front: 'On supprime ?', back: 'exemples, répétitions, détails' },
      { id: 'fr-08-f4', front: 'Contraction : nombre de mots ?', back: 'souvent le quart du texte, marge 10 %' },
      { id: 'fr-08-f5', front: 'On garde ?', back: 'l’ordre, la progression, les articulations, le ton' },
      { id: 'fr-08-f6', front: 'Rédaction ?', back: 'troisième personne, présent, style clair et concis' },
    ],
  ),
  // ── ANGLAIS ──
  ch(
    'en-01', 'anglais', 1, 'Present tenses',
    'Present simple, present continuous, present perfect : formes et usages.',
    [
      'Present simple (habitudes, vérités)',
      'Present continuous (en cours)',
      'Present perfect (bilan, expérience)',
      'For / since / already / yet',
    ],
    `The present simple describes habits, routines and general truths: "She works every day", "Water boils at 100°C". It is formed with the base verb, adding -s in the third person singular ("he plays"). It is also used for timetables and schedules ("The train leaves at 6 pm") and for verbs of opinion and feeling that are not normally used in the continuous form ("I know", "I like").

The present continuous describes what is happening now or around now: "She is working today", "I am reading a good book". It is formed with be + verb-ing. It is also used for temporary situations ("He is staying with friends this week") and for planned arrangements in the near future ("We are meeting tomorrow"). Note the spelling rules: make → making, run → running, die → dying.

The present perfect links the past to the present: it describes an experience ("I have visited Paris"), a past action with a present result ("I have lost my keys — I cannot open the door"), or a situation that started in the past and continues ("I have lived here for five years"). It is formed with have/has + past participle. It is used with ever, never, just, already and yet, and with for (a duration) and since (a starting point): "for five years", "since 2020".

Be careful not to confuse the present perfect with the past simple: the past simple is used with a finished time ("I visited Paris in 2019"), the present perfect with an unfinished time or no time at all ("I have visited Paris"). The present perfect is the tense of the bilan: what has happened up to now.

(Note en français : present simple = habitudes et vérités ; present continuous = action en cours ; present perfect = bilan qui relie le passé au présent, avec for + durée et since + point de départ.)`,
    [
      { id: 'en-01-q1', question: 'Choose the correct sentence.', choices: ['She work every day.', 'She works every day.', 'She working every day.', 'She is work every day.'], answer: 1, explanation: 'Present simple, third person singular: work + s.' },
      { id: 'en-01-q2', question: 'Choose the correct sentence.', choices: ['I am reading a book now.', 'I read a book now.', 'I have read a book now.', 'I reads a book now.'], answer: 0, explanation: 'Action in progress now: present continuous (be + verb-ing).' },
      { id: 'en-01-q3', question: 'Choose the correct sentence.', choices: ['I have lived here since five years.', 'I have lived here for five years.', 'I live here since five years.', 'I am living here since five years.'], answer: 1, explanation: 'For + duration; since + starting point.' },
      { id: 'en-01-q4', question: 'Choose the correct sentence.', choices: ['I have visited Paris in 2019.', 'I visited Paris in 2019.', 'I have visit Paris in 2019.', 'I visit Paris in 2019.'], answer: 1, explanation: 'Finished time (in 2019): past simple, not present perfect.' },
      { id: 'en-01-q5', question: '« I have just finished. » means…', choices: ['I finished long ago.', 'I finished very recently.', 'I will finish soon.', 'I never finish.'], answer: 1, explanation: 'Just + present perfect: a very recent action.' },
    ],
    [
      { id: 'en-01-f1', front: 'Present simple : usage ?', back: 'habits, routines, general truths' },
      { id: 'en-01-f2', front: 'Present continuous : form ?', back: 'be + verb-ing (action in progress)' },
      { id: 'en-01-f3', front: 'Present perfect : form ?', back: 'have/has + past participle' },
      { id: 'en-01-f4', front: 'For / since ?', back: 'for + duration ; since + starting point' },
      { id: 'en-01-f5', front: 'Present perfect : when ?', back: 'experience, present result, unfinished time' },
      { id: 'en-01-f6', front: 'Past simple vs present perfect ?', back: 'finished time vs unfinished time / bilan' },
    ],
  ),
  ch(
    'en-02', 'anglais', 2, 'Past tenses',
    'Past simple, past continuous, past perfect : raconter au passé.',
    [
      'Past simple (action terminée)',
      'Past continuous (action en cours)',
      'Past perfect (antériorité)',
      'Used to / would',
    ],
    `The past simple tells a finished action in the past: "He arrived yesterday", "We visited Abidjan last year". It is formed with the verb + -ed for regular verbs, and with an irregular form for irregular verbs (go → went, see → saw, take → took). It is used with finished time expressions: yesterday, last week, in 2019, two days ago.

The past continuous describes an action in progress at a moment in the past: "He was sleeping when she called". It is formed with was/were + verb-ing. It sets the scene of a story ("The sun was shining and the birds were singing") and describes a long action interrupted by a short one: the long action is in the past continuous, the short one in the past simple ("I was walking home when I met him").

The past perfect marks an event earlier than another past event: "She had left before he came". It is formed with had + past participle. It is essential for telling a story in the right order: "When I arrived, the film had already started". Without it, the order of events is unclear.

Used to describes past habits and states that are no longer true: "I used to play football", "She used to live in Bouaké". Would can also describe past habits ("Every summer, we would go to the beach"), but not past states: we say "I used to be shy", not "I would be shy". The negative is "didn't use to" and the question "Did you use to…?".

(Note en français : past simple = action terminée ; past continuous = action en cours interrompue par une autre ; past perfect = antériorité ; used to = habitude passée révolue.)`,
    [
      { id: 'en-02-q1', question: 'Choose the correct sentence.', choices: ['He go to school yesterday.', 'He went to school yesterday.', 'He has gone to school yesterday.', 'He goes to school yesterday.'], answer: 1, explanation: 'Finished time (yesterday): past simple, irregular go → went.' },
      { id: 'en-02-q2', question: 'Choose the correct sentence.', choices: ['I was walking home when I met him.', 'I walked home when I was meeting him.', 'I walk home when I met him.', 'I was walk home when I met him.'], answer: 0, explanation: 'Long action in progress (past continuous) interrupted by a short one (past simple).' },
      { id: 'en-02-q3', question: 'Choose the correct sentence.', choices: ['When I arrived, the film already started.', 'When I arrived, the film had already started.', 'When I arrived, the film has already started.', 'When I arrive, the film had already started.'], answer: 1, explanation: 'The film started before my arrival: past perfect (had + past participle).' },
      { id: 'en-02-q4', question: 'Choose the correct sentence.', choices: ['I would be shy as a child.', 'I used to be shy as a child.', 'I use to be shy as a child.', 'I am used to be shy as a child.'], answer: 1, explanation: 'Used to + base verb for past states; would cannot describe a state.' },
      { id: 'en-02-q5', question: '« While she was cooking, he cleaned the house. » The cooking was…', choices: ['a short finished action', 'an action in progress in the past', 'a future action', 'a habit'], answer: 1, explanation: 'While + past continuous: the background action in progress.' },
    ],
    [
      { id: 'en-02-f1', front: 'Past simple ?', back: 'finished action, finished time (yesterday, in 2019)' },
      { id: 'en-02-f2', front: 'Past continuous : form ?', back: 'was/were + verb-ing' },
      { id: 'en-02-f3', front: 'Past perfect : form ?', back: 'had + past participle (earlier past)' },
      { id: 'en-02-f4', front: 'Used to ?', back: 'past habit or state, no longer true' },
      { id: 'en-02-f5', front: 'Long action interrupted by a short one ?', back: 'past continuous + past simple' },
      { id: 'en-02-f6', front: 'Would for past habits ?', back: 'yes for actions, never for states' },
    ],
  ),
  ch(
    'en-03', 'anglais', 3, 'Conditionals',
    'Les conditionnels 0, 1, 2, 3 et les souhaits.',
    [
      'Zero conditional (vérités)',
      'First conditional (réel)',
      'Second conditional (irréel)',
      'Third conditional (regret)',
    ],
    `The zero conditional states general truths and scientific facts: "If you heat water, it boils", "If it rains, the ground gets wet". It is formed with if + present simple in both clauses. It describes what always happens when the condition is met.

The first conditional is real and possible: it talks about a future result of a present condition. "If it rains tomorrow, I will stay at home". It is formed with if + present simple in the if-clause and will + base verb in the main clause. Other modals are possible: "If you study, you can pass", "If you hurry, you might catch the bus".

The second conditional is unreal: it talks about an imaginary present or future. "If I were rich, I would travel the world", "If I had more time, I would learn to play the piano". It is formed with if + past simple in the if-clause and would + base verb in the main clause. Note that "were" is used for all persons ("If I were you…") in formal English. The second conditional also gives advice: "If I were you, I would study harder".

The third conditional expresses regret about the past: it imagines a different past and its different result. "If I had studied, I would have passed the exam", "If she had left earlier, she wouldn't have missed the train". It is formed with if + past perfect in the if-clause and would have + past participle in the main clause. It is the conditional of regret: what is done cannot be changed.

Wishes follow the same logic: "I wish I were rich" (present wish, second conditional form), "I wish I had studied" (past regret, third conditional form). "If only" is stronger than "I wish": "If only I had more time!".

(Note en français : type 0 = vérité générale (présent + présent) ; type 1 = réel (présent + will) ; type 2 = irréel du présent (prétérit + would) ; type 3 = regret du passé (past perfect + would have).)`,
    [
      { id: 'en-03-q1', question: 'Choose the correct sentence (zero conditional).', choices: ['If you heat water, it boils.', 'If you heat water, it will boil.', 'If you heated water, it would boil.', 'If you had heated water, it would have boiled.'], answer: 0, explanation: 'General truth: if + present simple, present simple.' },
      { id: 'en-03-q2', question: 'Choose the correct sentence (first conditional).', choices: ['If it rains, I would stay at home.', 'If it rains, I will stay at home.', 'If it rained, I will stay at home.', 'If it had rained, I would stay at home.'], answer: 1, explanation: 'Real future: if + present simple, will + base verb.' },
      { id: 'en-03-q3', question: 'Choose the correct sentence (second conditional).', choices: ['If I am rich, I will travel.', 'If I were rich, I would travel.', 'If I was rich, I will travel.', 'If I had been rich, I would travel.'], answer: 1, explanation: 'Unreal present: if + past simple (were), would + base verb.' },
      { id: 'en-03-q4', question: 'Choose the correct sentence (third conditional).', choices: ['If I studied, I would have passed.', 'If I had studied, I would have passed.', 'If I study, I would pass.', 'If I had studied, I would pass.'], answer: 1, explanation: 'Past regret: if + past perfect, would have + past participle.' },
      { id: 'en-03-q5', question: '« If I were you, I would apologize. » is…', choices: ['a real plan', 'advice about an imaginary situation', 'a past regret', 'a general truth'], answer: 1, explanation: 'Second conditional used to give advice.' },
    ],
    [
      { id: 'en-03-f1', front: 'Zero conditional ?', back: 'if + present, present (general truth)' },
      { id: 'en-03-f2', front: 'First conditional ?', back: 'if + present, will + base verb (real future)' },
      { id: 'en-03-f3', front: 'Second conditional ?', back: 'if + past simple, would + base verb (unreal)' },
      { id: 'en-03-f4', front: 'Third conditional ?', back: 'if + past perfect, would have + past participle (regret)' },
      { id: 'en-03-f5', front: '« If I were you… » ?', back: 'advice (second conditional)' },
      { id: 'en-03-f6', front: 'I wish + past perfect ?', back: 'past regret' },
    ],
  ),
  ch(
    'en-04', 'anglais', 4, 'Passive voice',
    'La voix passive : formes, usages, agent.',
    [
      'Formation (be + participe passé)',
      'Quand l’utiliser',
      'Agent (by…)',
      'Passive et temps',
    ],
    `The passive is formed with the verb be + the past participle: "The house was built in 1990", "The book is read by millions of people". The subject of a passive sentence is the person or thing that receives the action, not the one that does it. To form the passive, take the object of the active sentence and make it the subject: active "They built the house in 1990" becomes passive "The house was built in 1990".

We use the passive when the agent (the doer) is unknown, unimportant or obvious: "My bike was stolen" (we don't know who stole it), "The road is repaired every year" (who repairs it doesn't matter), "The president was elected in 2020" (obvious). The passive is also very common in formal and scientific writing, where the action matters more than the actor: "The experiment was conducted in 2023", "The results are presented in the table".

When the agent matters, it is introduced by by: "The book was written by Chinua Achebe", "The house was designed by a famous architect". But in most passive sentences the agent is omitted. A common mistake is to use the passive when the active is clearer: prefer the active when the agent is the important information.

The passive exists in all tenses: the verb be takes the tense, the past participle never changes. Present simple: "is built"; present continuous: "is being built"; past simple: "was built"; present perfect: "has been built"; future: "will be built"; modal: "must be built", "can be repaired". The structure is always be (in the right tense) + past participle.

(Note en français : passive = be + participe passé ; on l’utilise quand l’agent est inconnu, sans importance ou évident ; l’agent se dit avec by quand il compte.)`,
    [
      { id: 'en-04-q1', question: 'Choose the passive form: « They built the house in 1990. »', choices: ['The house built in 1990.', 'The house was built in 1990.', 'The house is build in 1990.', 'The house has build in 1990.'], answer: 1, explanation: 'Past simple passive: was + past participle (built).' },
      { id: 'en-04-q2', question: 'Choose the correct sentence.', choices: ['The book was written by Achebe.', 'The book was wrote by Achebe.', 'The book is wrote by Achebe.', 'The book written by Achebe.'], answer: 0, explanation: 'Passive: was + past participle (written).' },
      { id: 'en-04-q3', question: 'Choose the correct sentence (present perfect passive).', choices: ['The work finished.', 'The work has been finished.', 'The work has finished.', 'The work is finished by them.'], answer: 1, explanation: 'Present perfect passive: has been + past participle.' },
      { id: 'en-04-q4', question: 'We use the passive when…', choices: ['the agent is the most important information', 'the agent is unknown, unimportant or obvious', 'we want to be informal', 'the sentence is short'], answer: 1, explanation: 'The passive puts the action first and hides the agent.' },
      { id: 'en-04-q5', question: 'Choose the correct sentence.', choices: ['The bridge will built next year.', 'The bridge will be built next year.', 'The bridge will be build next year.', 'The bridge is will built next year.'], answer: 1, explanation: 'Future passive: will be + past participle.' },
    ],
    [
      { id: 'en-04-f1', front: 'Passive : form ?', back: 'be + past participle' },
      { id: 'en-04-f2', front: 'When to use the passive ?', back: 'agent unknown, unimportant or obvious' },
      { id: 'en-04-f3', front: 'Agent : introduced by ?', back: 'by (only when it matters)' },
      { id: 'en-04-f4', front: 'Present perfect passive ?', back: 'has/have been + past participle' },
      { id: 'en-04-f5', front: 'Future passive ?', back: 'will be + past participle' },
      { id: 'en-04-f6', front: 'Passive in formal writing ?', back: 'very common : the action matters more than the actor' },
    ],
  ),
  ch(
    'en-05', 'anglais', 5, 'Reported speech',
    'Le discours indirect : concordance des temps et changements.',
    [
      'Say / tell',
      'Concordance des temps',
      'Questions indirectes',
      'Ordres et suggestions',
    ],
    `Reported speech (also called indirect speech) reports what someone said without quoting their exact words. "He said: 'I am tired'" becomes "He said he was tired". Two changes happen: the pronouns and time expressions change to fit the new point of view, and the tenses shift back (backshift) when the reporting verb is in the past.

Say and tell are used differently: say takes no object ("He said he was tired"), tell takes an object ("He told me he was tired"). Other reporting verbs add meaning: ask, explain, suggest, promise, warn, admit. "She suggested going to the beach", "He promised to help", "She warned us not to go there".

The backshift follows a regular pattern: present simple becomes past simple ("I am tired" → he was tired), present continuous becomes past continuous ("I am working" → he was working), past simple becomes past perfect ("I saw her" → he had seen her), present perfect becomes past perfect ("I have finished" → he had finished), will becomes would ("I will come" → he would come), can becomes could ("I can help" → he could help). If the reporting verb is in the present ("He says he is tired"), there is no backshift. Universal truths do not shift either: "He said water boils at 100°C".

Indirect questions lose the question form: there is no inversion and no question mark. "Where do you live?" becomes "She asked where I lived". Yes/no questions use if or whether: "Are you ready?" becomes "He asked if I was ready". Orders become infinitives: "Sit down!" becomes "He told me to sit down"; negative orders use not to: "Don't go!" becomes "He told me not to go". Time expressions shift too: today → that day, yesterday → the day before, tomorrow → the next day, here → there, this → that.

(Note en français : say sans complément, tell avec complément ; concordance des temps = recul d’un temps (backshift) ; questions indirectes sans inversion ; ordres = tell + to + infinitif.)`,
    [
      { id: 'en-05-q1', question: 'Choose the correct reported speech: « He said: “I am tired.” »', choices: ['He said he is tired.', 'He said he was tired.', 'He said he has been tired.', 'He said he will be tired.'], answer: 1, explanation: 'Backshift: present simple → past simple.' },
      { id: 'en-05-q2', question: 'Choose the correct sentence.', choices: ['He said me he was tired.', 'He told me he was tired.', 'He told he was tired.', 'He said to me he is tired.'], answer: 1, explanation: 'Tell takes an object; say does not.' },
      { id: 'en-05-q3', question: 'Choose the correct indirect question: « “Where do you live?” she asked. »', choices: ['She asked where do I live.', 'She asked where I lived.', 'She asked where did I live.', 'She asked where I live?'], answer: 1, explanation: 'Indirect questions: no inversion, backshift to past simple.' },
      { id: 'en-05-q4', question: 'Choose the correct sentence: « “Sit down!” he said. »', choices: ['He told me sit down.', 'He told me to sit down.', 'He said me to sit down.', 'He told to me sit down.'], answer: 1, explanation: 'Order in reported speech: tell + object + to + infinitive.' },
      { id: 'en-05-q5', question: '« “I will come tomorrow,” he said. » becomes…', choices: ['He said he will come tomorrow.', 'He said he would come the next day.', 'He said he comes tomorrow.', 'He said he would come tomorrow.'], answer: 1, explanation: 'Will → would, tomorrow → the next day.' },
    ],
    [
      { id: 'en-05-f1', front: 'Say / tell ?', back: 'say + no object ; tell + object' },
      { id: 'en-05-f2', front: 'Backshift : present simple → ?', back: 'past simple' },
      { id: 'en-05-f3', front: 'Backshift : will → ?', back: 'would' },
      { id: 'en-05-f4', front: 'Indirect question ?', back: 'no inversion, no question mark' },
      { id: 'en-05-f5', front: 'Order in reported speech ?', back: 'tell + object + to + infinitive' },
      { id: 'en-05-f6', front: 'Tomorrow → ? Yesterday → ?', back: 'the next day ; the day before' },
    ],
  ),
  ch(
    'en-06', 'anglais', 6, 'Modal verbs',
    'Can, must, should, may, might : capacité, obligation, conseil, probabilité.',
    [
      'Capacité (can, could)',
      'Obligation (must, have to)',
      'Conseil (should, ought to)',
      'Probabilité (may, might, must)',
    ],
    `Modal verbs are auxiliary verbs that express ability, obligation, advice, permission or probability. They are followed by the base verb (without to) and they do not change with the person: "I can", "she can", "they must". They have no infinitive and no -ing form; their past forms are limited (can → could, must → had to, may → might).

Can expresses ability ("She can speak three languages") and permission ("You can go now"). Could is the past of can ("When I was young, I could run fast") and a polite form ("Could you help me?"). Be able to is used when can has no form: "I will be able to come tomorrow", "I have been able to finish".

Must expresses strong personal obligation ("I must study tonight") and near-certainty ("He must be tired — he worked all night"). Have to expresses an external obligation, imposed by rules or circumstances ("I have to wear a uniform at school"). Mustn't means prohibition ("You mustn't smoke here"); don't have to means no obligation ("You don't have to come if you don't want to"). Should and ought to give advice ("You should revise regularly", "You ought to see a doctor"). Had better is stronger advice with a warning ("You'd better hurry, or you'll miss the bus").

May and might express possibility: "It may rain tomorrow", "She might be at home". Might is slightly less certain than may. Must expresses near-certainty ("She must be at home — the lights are on"), can't expresses near-impossibility ("He can't be at home — I just saw him"). The perfect forms express probability about the past: "He must have forgotten", "She might have missed the bus", "You should have studied".

(Note en français : can = capacité ; must = obligation forte personnelle ; have to = obligation extérieure ; mustn't = interdiction ; don’t have to = absence d’obligation ; should = conseil ; may/might = probabilité ; must = quasi-certitude.)`,
    [
      { id: 'en-06-q1', question: 'Choose the correct sentence.', choices: ['She can speaks three languages.', 'She can speak three languages.', 'She cans speak three languages.', 'She can to speak three languages.'], answer: 1, explanation: 'Modal + base verb, no -s, no to.' },
      { id: 'en-06-q2', question: 'Choose the correct sentence.', choices: ['You mustn’t smoke here.', 'You don’t must smoke here.', 'You must to not smoke here.', 'You must not to smoke here.'], answer: 0, explanation: 'Mustn’t = prohibition.' },
      { id: 'en-06-q3', question: '« You don’t have to come. » means…', choices: ['You are forbidden to come.', 'You are not obliged to come.', 'You must come.', 'You cannot come.'], answer: 1, explanation: 'Don’t have to = no obligation (different from mustn’t).' },
      { id: 'en-06-q4', question: 'Choose the correct sentence (advice).', choices: ['You should to revise regularly.', 'You should revise regularly.', 'You must revise regularly or else.', 'You can revise regularly maybe.'], answer: 1, explanation: 'Should + base verb gives advice.' },
      { id: 'en-06-q5', question: '« He must be tired — he worked all night. » Must here expresses…', choices: ['obligation', 'near-certainty', 'permission', 'ability'], answer: 1, explanation: 'Must + be: the speaker is almost sure he is tired.' },
    ],
    [
      { id: 'en-06-f1', front: 'Modal + ?', back: 'base verb (no -s, no to)' },
      { id: 'en-06-f2', front: 'Must vs have to ?', back: 'must : personal obligation ; have to : external obligation' },
      { id: 'en-06-f3', front: 'Mustn’t vs don’t have to ?', back: 'prohibition vs no obligation' },
      { id: 'en-06-f4', front: 'Should / ought to ?', back: 'advice' },
      { id: 'en-06-f5', front: 'May / might ?', back: 'possibility (might = less certain)' },
      { id: 'en-06-f6', front: 'Must have + past participle ?', back: 'near-certainty about the past' },
    ],
  ),
  ch(
    'en-07', 'anglais', 7, 'Essay writing',
    'Écrire un essai en anglais : structure, connecteurs, registre.',
    [
      'Introduction et thèse',
      'Paragraphes et arguments',
      'Connecteurs logiques',
      'Conclusion',
    ],
    `An essay is a structured piece of writing that answers a question or discusses a topic. It has three parts: an introduction, body paragraphs and a conclusion. The introduction presents the topic, gives background, and ends with a thesis statement — the main idea of the essay, in one clear sentence. A good thesis takes a position: "Social media has more negative than positive effects on teenagers" is a thesis; "Social media is a topic" is not.

Each body paragraph develops one idea. It starts with a topic sentence that announces the idea of the paragraph, then gives arguments, evidence and examples, and ends with a sentence that links to the next paragraph. One idea per paragraph: if a paragraph contains two ideas, split it. Use concrete examples (facts, figures, real situations) rather than vague generalities: "In 2023, 70% of teenagers said they spent more than three hours a day on social media" is stronger than "teenagers spend a lot of time online".

Logical connectors link the ideas. To add: furthermore, moreover, in addition. To contrast: however, on the other hand, whereas, although. To give a cause or result: therefore, consequently, as a result, because of. To give an example: for instance, for example, such as. To conclude: in conclusion, to sum up, all in all. Variety matters: repeating "and" and "but" weakens the essay.

The register is formal: no contractions ("do not" instead of "don't"), no slang, no "I think" in every sentence (prefer "It is clear that…", "This suggests that…"). The vocabulary should be precise: prefer "a significant increase" to "a big rise". The conclusion restates the thesis in different words, summarizes the main arguments and may end with a recommendation or a thought to reflect on. Never introduce a new argument in the conclusion.

(Note en français : introduction avec thèse claire ; un paragraphe = une idée (phrase d’accroche, arguments, exemples) ; connecteurs variés ; registre formel, pas de contractions ; conclusion = bilan, pas de nouvel argument.)`,
    [
      { id: 'en-07-q1', question: 'A good thesis statement…', choices: ['announces the topic vaguely', 'takes a clear position in one sentence', 'is a question', 'is the longest sentence'], answer: 1, explanation: 'The thesis is the main idea: a clear position, not a vague topic.' },
      { id: 'en-07-q2', question: 'A body paragraph should contain…', choices: ['all the ideas of the essay', 'one idea, with arguments and examples', 'only examples', 'the conclusion'], answer: 1, explanation: 'One idea per paragraph: topic sentence, arguments, examples.' },
      { id: 'en-07-q3', question: 'Which connector expresses contrast?', choices: ['Furthermore', 'However', 'Therefore', 'For instance'], answer: 1, explanation: 'However = opposition; furthermore = addition; therefore = result.' },
      { id: 'en-07-q4', question: 'In a formal essay, we avoid…', choices: ['precise vocabulary', 'contractions like « don’t »', 'logical connectors', 'examples'], answer: 1, explanation: 'Formal register: « do not » instead of « don’t », no slang.' },
      { id: 'en-07-q5', question: 'The conclusion should…', choices: ['introduce a new argument', 'restate the thesis and summarize the arguments', 'repeat the introduction word for word', 'ask a new question'], answer: 1, explanation: 'Bilan: thesis restated, arguments summarized, no new idea.' },
    ],
    [
      { id: 'en-07-f1', front: 'Essay structure ?', back: 'introduction (thesis), body paragraphs, conclusion' },
      { id: 'en-07-f2', front: 'Thesis statement ?', back: 'the main idea, one clear sentence, a position' },
      { id: 'en-07-f3', front: 'Body paragraph ?', back: 'one idea : topic sentence, arguments, examples' },
      { id: 'en-07-f4', front: 'Connectors : addition / contrast / result ?', back: 'furthermore / however / therefore' },
      { id: 'en-07-f5', front: 'Formal register ?', back: 'no contractions, no slang, precise vocabulary' },
      { id: 'en-07-f6', front: 'Conclusion ?', back: 'restate the thesis, summarize, no new argument' },
    ],
  ),
  ch(
    'en-08', 'anglais', 8, 'Reading comprehension',
    'Comprendre un texte anglais : stratégie de lecture et questions.',
    [
      'Skimming et scanning',
      'Idée principale et détails',
      'Inférence et vocabulaire',
      'Questions types du bac',
    ],
    `Reading comprehension at the bac tests your ability to understand a text, not to translate it word by word. The strategy has three steps. First, skim the text: read the title, the first and last paragraphs, and the first sentence of each paragraph to get the main idea. Second, read the questions before reading the text in detail: you will know what to look for. Third, scan for the specific information each question asks for, then read the relevant passage carefully.

The main idea is what the text is about as a whole; it is often stated in the first or last paragraph, or in the title. Details support the main idea: facts, figures, examples. A common mistake is to choose a detail as the main idea. Ask yourself: "What is this text mostly about?" If a choice is true but only covers one paragraph, it is a detail, not the main idea.

Inference means understanding what is implied but not stated: "What does the author suggest?" "What can we infer from this passage?" Use the clues in the text (tone, word choice, context) and your general knowledge, but never go beyond what the text supports. For unknown vocabulary, guess the meaning from context: the words around it, the prefix or suffix, or an example in the sentence. "The arid region, where almost no rain falls…" — arid means dry.

Bac questions come in four types: main idea ("What is the main idea of the text?"), specific information ("According to the text, when…?"), inference ("What can we infer…?"), and vocabulary in context ("The word 'X' in line 12 means…"). Always justify your answer with the text: quote the line or paraphrase the passage that proves it. If two answers seem possible, choose the one the text actually supports, not the one you believe in general.

(Note en français : survoler (skimming) pour l’idée principale, balayer (scanning) pour les détails, lire les questions avant le texte, justifier chaque réponse par le texte, deviner le vocabulaire par le contexte.)`,
    [
      { id: 'en-08-q1', question: 'Skimming means…', choices: ['reading every word slowly', 'reading quickly for the main idea', 'translating the text', 'memorizing the text'], answer: 1, explanation: 'Skim: title, first and last paragraphs, first sentences — for the main idea.' },
      { id: 'en-08-q2', question: 'Scanning means…', choices: ['reading for pleasure', 'looking quickly for specific information', 'reading aloud', 'guessing the meaning'], answer: 1, explanation: 'Scan: find a date, a name, a number without reading everything.' },
      { id: 'en-08-q3', question: 'The main idea is…', choices: ['a detail from one paragraph', 'what the text is mostly about', 'the longest sentence', 'the title only'], answer: 1, explanation: 'The main idea covers the whole text; a detail covers one part.' },
      { id: 'en-08-q4', question: 'To guess an unknown word, you should…', choices: ['skip the whole paragraph', 'use the context around it', 'look it up immediately', 'choose a random meaning'], answer: 1, explanation: 'Context, prefix, suffix, examples in the sentence give the meaning.' },
      { id: 'en-08-q5', question: 'When answering a bac question, you must…', choices: ['give your personal opinion', 'justify with the text', 'answer from general knowledge', 'choose the longest answer'], answer: 1, explanation: 'Every answer must be supported by a line or passage of the text.' },
    ],
    [
      { id: 'en-08-f1', front: 'Skimming ?', back: 'read quickly for the main idea' },
      { id: 'en-08-f2', front: 'Scanning ?', back: 'look quickly for specific information' },
      { id: 'en-08-f3', front: 'Main idea vs detail ?', back: 'whole text vs one paragraph' },
      { id: 'en-08-f4', front: 'Inference ?', back: 'understand what is implied, supported by clues' },
      { id: 'en-08-f5', front: 'Unknown word ?', back: 'guess from context' },
      { id: 'en-08-f6', front: 'Bac questions : 4 types ?', back: 'main idea, specific information, inference, vocabulary' },
    ],
  ),
  // ── HISTOIRE-GÉOGRAPHIE ──
  ch(
    'hg-01', 'hg', 1, 'La décolonisation',
    'Comment les colonies sont devenues indépendantes : causes, étapes, conséquences.',
    [
      'Causes (guerres, idées, ONU)',
      'Décolonisation en Afrique et en Asie',
      'L’indépendance de la Côte d’Ivoire (1960)',
      'Conséquences et néocolonialisme',
    ],
    `La décolonisation est le processus par lequel les colonies sont devenues des États indépendants, surtout entre 1945 et 1975. Ses causes sont multiples. Les deux guerres mondiales ont affaibli les puissances coloniales (la France, le Royaume-Uni) et montré que l'Europe n'était pas invincible : des soldats coloniaux avaient combattu pour des métropoles qui leur refusaient l'égalité. Les idées d'autodétermination des peuples, proclamées par Wilson en 1918 puis dans la Charte de l'ONU en 1945, ont légitimé les revendications. Les mouvements nationalistes, conduits par des leaders formés en Europe (Gandhi en Inde, Nkrumah au Ghana, Houphouët-Boigny en Côte d'Ivoire), ont organisé la lutte.

En Asie, la décolonisation commence tôt : l'Inde et le Pakistan deviennent indépendants en 1947, après une lutte non violente conduite par Gandhi ; l'Indochine après une guerre (Diên Biên Phu, 1954) ; l'Indonésie en 1945. En Afrique, le Ghana ouvre la voie en 1957 ; 1960 est « l'année de l'Afrique » avec dix-sept indépendances, dont celle de la Côte d'Ivoire le 7 août 1960. La décolonisation africaine est le plus souvent négociée, parfois violente (Algérie, 1954-1962 ; Angola, Mozambique, 1975). La conférence de Bandung (1955) réunit les pays d'Asie et d'Afrique et lance le mouvement des non-alignés : ni avec l'Ouest, ni avec l'Est.

La Côte d'Ivoire devient indépendante le 7 août 1960, sous la conduite de Félix Houphouët-Boigny et du PDCI-RDA. Le pays choisit la voie du dialogue avec l'ancienne métropole et une économie libérale fondée sur le café et le cacao. L'indépendance est un moment de fierté, mais elle hérite des structures coloniales : des frontières tracées sans tenir compte des peuples, une économie tournée vers l'exportation de matières premières, une administration à construire.

Les nouveaux États héritent de frontières artificielles, source de conflits, et de dépendances économiques : ils exportent des matières premières à bas prix et importent des produits manufacturés chers. C'est le néocolonialisme : l'indépendance politique sans l'indépendance économique. Les pays du Sud tentent de se regrouper (OUA en 1963, devenue Union africaine en 2002) et réclament un nouvel ordre économique international dans les années 1970.`,
    [
      { id: 'hg-01-q1', question: 'La décolonisation s’explique notamment par…', choices: ['la force des métropoles', 'l’affaiblissement des puissances coloniales après les guerres mondiales', 'l’absence de mouvements nationalistes', 'le refus de l’ONU'], answer: 1, explanation: 'Guerres mondiales, autodétermination, nationalismes : les empires s’effondrent.' },
      { id: 'hg-01-q2', question: 'L’indépendance de la Côte d’Ivoire date du…', choices: ['7 août 1960', '7 août 1957', '1er janvier 1960', '7 août 1962'], answer: 0, explanation: 'Le 7 août 1960, sous la conduite d’Houphouët-Boigny et du PDCI-RDA.' },
      { id: 'hg-01-q3', question: '1960 est appelée « l’année de l’Afrique » parce que…', choices: ['l’Afrique a été découverte', 'dix-sept pays africains deviennent indépendants', 'l’OUA est créée', 'la guerre froide s’achève'], answer: 1, explanation: 'Dix-sept indépendances en 1960, dont la Côte d’Ivoire.' },
      { id: 'hg-01-q4', question: 'La conférence de Bandung (1955) lance…', choices: ['la colonisation', 'le mouvement des non-alignés', 'l’OTAN', 'la CEE'], answer: 1, explanation: 'Pays d’Asie et d’Afrique : ni avec l’Ouest, ni avec l’Est.' },
      { id: 'hg-01-q5', question: 'Le néocolonialisme désigne…', choices: ['une nouvelle colonisation militaire', 'la dépendance économique persistante après l’indépendance politique', 'le retour des colons', 'la fin des frontières'], answer: 1, explanation: 'Indépendance politique sans indépendance économique.' },
    ],
    [
      { id: 'hg-01-f1', front: 'Causes de la décolonisation ?', back: 'guerres mondiales, autodétermination, nationalismes, ONU' },
      { id: 'hg-01-f2', front: 'Indépendance de la Côte d’Ivoire ?', back: '7 août 1960, Houphouët-Boigny, PDCI-RDA' },
      { id: 'hg-01-f3', front: '1960 : « année de l’Afrique » ?', back: '17 indépendances africaines' },
      { id: 'hg-01-f4', front: 'Bandung (1955) ?', back: 'non-alignés : ni Ouest, ni Est' },
      { id: 'hg-01-f5', front: 'Néocolonialisme ?', back: 'dépendance économique après l’indépendance politique' },
      { id: 'hg-01-f6', front: 'Premières indépendances ?', back: 'Inde et Pakistan 1947 ; Ghana 1957' },
    ],
  ),
  ch(
    'hg-02', 'hg', 2, 'La guerre froide',
    'Le monde bipolaire (1947-1991) : blocs, crises, détente et fin.',
    [
      'Deux blocs : Ouest et Est',
      'Crises (Berlin, Cuba, Vietnam)',
      'Détente et course aux armements',
      'Fin de l’URSS (1991)',
    ],
    `Après 1945, le monde se divise en deux blocs. Le bloc occidental, conduit par les États-Unis, défend le capitalisme et la démocratie libérale ; il s'organise autour de l'OTAN (1949) et du plan Marshall (1947), qui aide l'Europe à se reconstruire. Le bloc soviétique, conduit par l'URSS, défend le communisme et l'économie planifiée ; il s'organise autour du pacte de Varsovie (1955) et du Kominform. La guerre froide est une confrontation sans guerre directe entre les deux superpuissances : on se fait la guerre par alliés interposés, par la propagande et par la course aux armements, notamment nucléaires.

Les crises menacent plusieurs fois de dégénérer. Le blocus de Berlin (1948-1949) : l'URSS bloque Berlin-Ouest, ravitaillé par un pont aérien ; puis le mur de Berlin (1961) sépare la ville en deux. La crise de Cuba (1962) est la plus grave : l'URSS installe des missiles à Cuba, les États-Unis imposent un blocus, le monde frôle la guerre nucléaire avant un compromis. La guerre de Corée (1950-1953) et la guerre du Vietnam (1964-1975) sont des guerres par procuration : les États-Unis y affrontent des régimes soutenus par l'URSS et la Chine, sans victoire américaine au Vietnam.

La détente, dans les années 1970, apaise les tensions : accords de limitation des armements (SALT), visite de Nixon en Chine (1972), conférence d'Helsinki (1975). Mais la course aux armements reprend avec l'invasion soviétique de l'Afghanistan (1979) et la « guerre des étoiles » de Reagan. L'URSS, affaiblie économiquement, s'effondre sous Gorbatchev (perestroïka, glasnost) : le mur de Berlin tombe en 1989, l'URSS disparaît en 1991. Le monde devient unipolaire (domination américaine), puis multipolaire avec la montée de la Chine, de l'Union européenne et d'autres puissances.`,
    [
      { id: 'hg-02-q1', question: 'La guerre froide oppose…', choices: ['la France et l’Allemagne', 'les États-Unis et l’URSS', 'la Chine et le Japon', 'l’Europe et l’Afrique'], answer: 1, explanation: 'Deux blocs : Ouest capitaliste (États-Unis) et Est communiste (URSS).' },
      { id: 'hg-02-q2', question: 'La crise de Cuba (1962) est…', choices: ['une guerre directe', 'le moment le plus grave : le monde frôle la guerre nucléaire', 'un accord commercial', 'la fin de la guerre froide'], answer: 1, explanation: 'Missiles soviétiques à Cuba, blocus américain, compromis in extremis.' },
      { id: 'hg-02-q3', question: 'Le mur de Berlin est construit en…', choices: ['1945', '1961', '1989', '1975'], answer: 1, explanation: '1961 : il sépare Berlin-Ouest et Berlin-Est jusqu’en 1989.' },
      { id: 'hg-02-q4', question: 'La détente des années 1970, c’est…', choices: ['la fin de l’URSS', 'un apaisement : SALT, Helsinki, visite de Nixon en Chine', 'une nouvelle guerre', 'la création de l’OTAN'], answer: 1, explanation: 'Limitation des armements et dialogue, avant la reprise des tensions.' },
      { id: 'hg-02-q5', question: 'L’URSS disparaît en…', choices: ['1989', '1991', '1975', '2000'], answer: 1, explanation: '1991 : effondrement après la chute du mur de Berlin (1989).' },
    ],
    [
      { id: 'hg-02-f1', front: 'Deux blocs ?', back: 'Ouest (États-Unis, OTAN) / Est (URSS, pacte de Varsovie)' },
      { id: 'hg-02-f2', front: 'Blocus de Berlin ?', back: '1948-1949 : pont aérien pour ravitailler Berlin-Ouest' },
      { id: 'hg-02-f3', front: 'Crise de Cuba ?', back: '1962 : missiles soviétiques, blocus, compromis' },
      { id: 'hg-02-f4', front: 'Mur de Berlin ?', back: 'construit 1961, tombé 1989' },
      { id: 'hg-02-f5', front: 'Détente ?', back: 'années 1970 : SALT, Helsinki, Nixon en Chine' },
      { id: 'hg-02-f6', front: 'Fin de l’URSS ?', back: '1991 (Gorbatchev : perestroïka, glasnost)' },
    ],
  ),
  ch(
    'hg-03', 'hg', 3, 'La Côte d’Ivoire indépendante',
    'Construire l’État ivoirien : Houphouët-Boigny, miracle économique, crises.',
    [
      'Houphouët-Boigny et le PDCI',
      'Le « miracle ivoirien »',
      'Crises politiques et économiques',
      'La Côte d’Ivoire aujourd’hui',
    ],
    `Félix Houphouët-Boigny, médecin et planteur devenu homme politique, conduit la Côte d'Ivoire à l'indépendance le 7 août 1960 et en reste le président jusqu'à sa mort en 1993. Il fonde le régime sur le PDCI-RDA, parti unique de fait, et sur une politique de dialogue : avec l'ancienne métropole, avec les voisins, entre les communautés. Il prône le « dialogue » et la stabilité, dans un pays marqué par une grande diversité ethnique. Abidjan devient la capitale économique, Yamoussoukro la capitale politique (transférée en 1983).

Le « miracle ivoirien » est la croissance exceptionnelle des années 1960-1970 : le pays devient le premier producteur mondial de cacao et un grand producteur de café, grâce à une politique agricole volontariste (prix garantis aux planteurs, encadrement, ouverture aux migrants venus du Burkina Faso et du Mali pour travailler dans les plantations). Les recettes du cacao financent les infrastructures (routes, ports, barrages comme celui de Kossou), l'école et la santé. La croissance atteint 7 à 8 % par an, et la Côte d'Ivoire attire les investisseurs et les migrants de toute l'Afrique de l'Ouest.

La chute des cours du cacao et du café à la fin des années 1970 brise le modèle : les recettes s'effondrent, la dette explose, les plans d'ajustement structurel imposent l'austérité. La mort d'Houphouët-Boigny en 1993 ouvre une crise de succession : le débat sur l'« ivoirité » divise le pays, les élections contestées se succèdent, et la guerre civile éclate en 2002, coupant le pays en deux jusqu'en 2011. La crise post-électorale de 2010-2011 fait des milliers de morts.

Depuis 2011, la Côte d'Ivoire se reconstruit : la croissance est revenue (parmi les plus fortes d'Afrique), Abidjan se modernise (ponts, autoroutes, métro en construction), et le pays reste le premier producteur mondial de cacao. Les défis demeurent : diversifier l'économie (ne plus dépendre du cacao), créer des emplois pour une jeunesse nombreuse, réconcilier durablement les Ivoiriens et lutter contre la pauvreté.`,
    [
      { id: 'hg-03-q1', question: 'Félix Houphouët-Boigny a été président de la Côte d’Ivoire…', choices: ['de 1960 à 1993', 'de 1945 à 1960', 'de 1993 à 2011', 'de 2000 à 2010'], answer: 0, explanation: 'Il conduit le pays de l’indépendance (1960) à sa mort (1993).' },
      { id: 'hg-03-q2', question: 'Le « miracle ivoirien » repose sur…', choices: ['le pétrole', 'le café et le cacao', 'l’industrie automobile', 'le tourisme'], answer: 1, explanation: 'Premier producteur mondial de cacao, grand producteur de café.' },
      { id: 'hg-03-q3', question: 'La crise des années 1980 vient de…', choices: ['la sécheresse seule', 'la chute des cours du cacao et du café', 'une guerre avec le Ghana', 'la fermeture des ports'], answer: 1, explanation: 'L’effondrement des recettes d’exportation casse le modèle économique.' },
      { id: 'hg-03-q4', question: 'La guerre civile ivoirienne éclate en…', choices: ['1993', '2002', '1960', '2011'], answer: 1, explanation: '2002 : le pays est coupé en deux jusqu’en 2011.' },
      { id: 'hg-03-q5', question: 'La Côte d’Ivoire est aujourd’hui…', choices: ['le premier producteur mondial de cacao', 'le premier producteur de pétrole africain', 'un pays sans agriculture', 'fermée aux investissements'], answer: 0, explanation: 'Elle reste le premier producteur mondial de cacao, avec une croissance forte depuis 2011.' },
    ],
    [
      { id: 'hg-03-f1', front: 'Houphouët-Boigny ?', back: 'président de 1960 à 1993, PDCI-RDA, politique du dialogue' },
      { id: 'hg-03-f2', front: '« Miracle ivoirien » ?', back: 'croissance 1960-1970, café-cacao, 7-8 % par an' },
      { id: 'hg-03-f3', front: 'Capitale politique ?', back: 'Yamoussoukro (depuis 1983) ; capitale économique : Abidjan' },
      { id: 'hg-03-f4', front: 'Crise de succession ?', back: 'mort d’Houphouët-Boigny 1993, débat sur l’« ivoirité »' },
      { id: 'hg-03-f5', front: 'Guerre civile ?', back: '2002-2011, crise post-électorale 2010-2011' },
      { id: 'hg-03-f6', front: 'Défis actuels ?', back: 'diversifier l’économie, emplois des jeunes, réconciliation' },
    ],
  ),
  ch(
    'hg-04', 'hg', 4, 'La mondialisation',
    'Un monde interconnecté : flux, acteurs, inégalités.',
    [
      'Flux de biens, capitaux, informations',
      'Acteurs : États, firmes, ONG',
      'Mondialisation et inégalités',
      'Mondialisation et cultures',
    ],
    `La mondialisation est l'interconnexion croissante des espaces du monde par des flux de biens, de capitaux, d'informations et de personnes. Elle s'accélère depuis les années 1980 avec la libéralisation des échanges, la révolution des transports (conteneurs, avions) et celle des communications (internet, téléphones). Un téléphone assemblé en Chine avec des composants de dix pays et vendu en Côte d'Ivoire est l'image de cette mondialisation : la production est fragmentée entre les pays selon leurs avantages.

Les acteurs de la mondialisation sont multiples. Les États fixent les règles et négocient dans les organisations internationales (OMC, FMI, Banque mondiale). Les firmes multinationales organisent la production mondiale : elles délocalisent, investissent, vendent partout. Les ONG (Médecins sans frontières, Greenpeace) agissent à l'échelle mondiale sur la santé, l'environnement et les droits humains. Les individus participent aussi : migrants, touristes, internautes. Les villes mondiales (New York, Londres, Tokyo, Paris) concentrent les fonctions de commandement.

La mondialisation crée des richesses mais aussi des inégalités. Elle a sorti des centaines de millions de personnes de la pauvreté, surtout en Asie (Chine, Inde), mais elle creuse les écarts : entre les pays intégrés et les pays marginalisés, et à l'intérieur des pays, entre les gagnants (qualifiés, urbains, connectés) et les perdants (ouvriers des industries délocalisées, paysans concurrencés). Les paradis fiscaux et l'évasion fiscale montrent que la mondialisation échappe en partie aux États.

La mondialisation est aussi culturelle : les mêmes films, musiques, modes et nourritures circulent partout. Certains y voient une uniformisation (l'« américanisation » du monde) ; d'autres y voient des métissages : le rap ivoirien, le zouglou, l'afrobeats montrent que les cultures locales s'approprient les formes mondiales et les transforment. La mondialisation n'efface pas les cultures : elle les met en contact, parfois en tension.`,
    [
      { id: 'hg-04-q1', question: 'La mondialisation est…', choices: ['la fermeture des frontières', 'l’interconnexion croissante des espaces par des flux', 'la disparition des États', 'un phénomène uniquement culturel'], answer: 1, explanation: 'Flux de biens, capitaux, informations, personnes : le monde est relié.' },
      { id: 'hg-04-q2', question: 'Les firmes multinationales…', choices: ['ne produisent que dans leur pays', 'organisent la production mondiale (délocalisations, investissements)', 'sont des ONG', 'ne vendent qu’en ligne'], answer: 1, explanation: 'Elles fragmentent la production entre pays selon les avantages.' },
      { id: 'hg-04-q3', question: 'La mondialisation a surtout réduit la pauvreté…', choices: ['en Afrique', 'en Asie (Chine, Inde)', 'en Europe', 'en Amérique du Sud'], answer: 1, explanation: 'Des centaines de millions de personnes sorties de la pauvreté, surtout en Asie.' },
      { id: 'hg-04-q4', question: 'L’OMC, le FMI et la Banque mondiale sont…', choices: ['des firmes multinationales', 'des organisations internationales qui fixent les règles', 'des ONG', 'des villes mondiales'], answer: 1, explanation: 'Les États y négocient les règles du commerce et des finances.' },
      { id: 'hg-04-q5', question: 'Face à la mondialisation culturelle, les cultures locales…', choices: ['disparaissent toujours', 's’approprient les formes mondiales et les transforment (métissages)', 'refusent tout contact', 'sont protégées par l’ONU'], answer: 1, explanation: 'Rap ivoirien, afrobeats : appropriation et création, pas simple uniformisation.' },
    ],
    [
      { id: 'hg-04-f1', front: 'Mondialisation = ?', back: 'interconnexion par les flux (biens, capitaux, infos, personnes)' },
      { id: 'hg-04-f2', front: 'Acteurs ?', back: 'États, firmes multinationales, ONG, individus, villes mondiales' },
      { id: 'hg-04-f3', front: 'Organisations internationales ?', back: 'OMC, FMI, Banque mondiale' },
      { id: 'hg-04-f4', front: 'Effets sur la pauvreté ?', back: 'réduction massive en Asie, inégalités persistantes' },
      { id: 'hg-04-f5', front: 'Villes mondiales ?', back: 'New York, Londres, Tokyo, Paris : fonctions de commandement' },
      { id: 'hg-04-f6', front: 'Mondialisation culturelle ?', back: 'uniformisation et métissages (rap ivoirien, afrobeats)' },
    ],
  ),
  ch(
    'hg-05', 'hg', 5, 'Le développement et les inégalités',
    'Mesurer le développement : IDH, Nord/Sud, émergence.',
    [
      'IDH et indicateurs',
      'Nord / Sud / pays émergents',
      'Inégalités internes',
      'Objectifs de développement durable',
    ],
    `Le développement ne se mesure pas au seul PIB : un pays riche peut avoir une population en mauvaise santé et peu éduquée. L'indice de développement humain (IDH), créé par le Programme des Nations unies pour le développement (PNUD), combine trois dimensions : la santé (espérance de vie), l'éducation (durée de scolarisation) et le niveau de vie (revenu par habitant). L'IDH va de 0 à 1 : au-dessus de 0,8, le développement est très élevé ; en dessous de 0,55, il est faible. D'autres indicateurs complètent le tableau : le taux de pauvreté, l'accès à l'eau potable, l'égalité femmes-hommes.

Le monde se divise traditionnellement entre le Nord développé (Europe, Amérique du Nord, Japon, Australie) et le Sud en développement (Afrique, Asie du Sud, Amérique latine). Mais cette division se brouille : les pays émergents (Chine, Inde, Brésil, et aussi la Côte d'Ivoire en Afrique de l'Ouest) connaissent une croissance rapide et s'industrialisent ; les pays les moins avancés (PMA), surtout en Afrique subsaharienne, restent très pauvres. La Chine est devenue la deuxième économie mondiale tout en comptant encore des centaines de millions de pauvres.

Les inégalités existent aussi à l'intérieur des pays : entre les villes et les campagnes, entre les riches et les pauvres, entre les hommes et les femmes. À Abidjan, les quartiers aisés (Cocody, Plateau) côtoient des quartiers précaires ; en Côte d'Ivoire, l'accès à l'école et à la santé varie fortement selon les régions. Les inégalités se mesurent par le coefficient de Gini (0 = égalité parfaite, 1 = inégalité totale) et par la part des revenus détenue par les plus riches.

Les objectifs de développement durable (ODD), adoptés par l'ONU en 2015 pour 2030, visent un développement qui répond aux besoins du présent sans compromettre ceux des générations futures : éradiquer la pauvreté et la faim, assurer la santé et l'éducation pour tous, lutter contre le changement climatique, préserver la vie aquatique et terrestre. Ils engagent les États, les entreprises et les citoyens.`,
    [
      { id: 'hg-05-q1', question: 'L’IDH combine…', choices: ['le PIB et la population', 'la santé, l’éducation et le niveau de vie', 'la superficie et les ressources', 'les exportations et les importations'], answer: 1, explanation: 'Espérance de vie, scolarisation, revenu par habitant : trois dimensions.' },
      { id: 'hg-05-q2', question: 'Un IDH supérieur à 0,8 signifie…', choices: ['un développement faible', 'un développement très élevé', 'un pays pauvre', 'un pays sans école'], answer: 1, explanation: 'IDH de 0 à 1 : > 0,8 très élevé ; < 0,55 faible.' },
      { id: 'hg-05-q3', question: 'Les pays émergents sont…', choices: ['les pays les plus pauvres', 'des pays en croissance rapide qui s’industrialisent', 'les pays du Nord', 'des pays sans économie'], answer: 1, explanation: 'Chine, Inde, Brésil : croissance rapide, industrialisation.' },
      { id: 'hg-05-q4', question: 'Le coefficient de Gini mesure…', choices: ['la population', 'les inégalités de revenus (0 = égalité, 1 = inégalité totale)', 'le PIB', 'la superficie'], answer: 1, explanation: 'Plus le Gini est proche de 1, plus les revenus sont inégalement répartis.' },
      { id: 'hg-05-q5', question: 'Les ODD (2015) visent…', choices: ['la croissance à tout prix', 'un développement durable pour 2030 (pauvreté, santé, éducation, climat)', 'la fin des États', 'la colonisation de Mars'], answer: 1, explanation: '17 objectifs de l’ONU : répondre aux besoins du présent sans compromettre l’avenir.' },
    ],
    [
      { id: 'hg-05-f1', front: 'IDH : 3 dimensions ?', back: 'santé (espérance de vie), éducation, niveau de vie' },
      { id: 'hg-05-f2', front: 'IDH > 0,8 / < 0,55 ?', back: 'très élevé / faible' },
      { id: 'hg-05-f3', front: 'Pays émergents ?', back: 'croissance rapide, industrialisation (Chine, Inde, Brésil)' },
      { id: 'hg-05-f4', front: 'Coefficient de Gini ?', back: '0 = égalité parfaite, 1 = inégalité totale' },
      { id: 'hg-05-f5', front: 'ODD ?', back: '17 objectifs de l’ONU pour 2030' },
      { id: 'hg-05-f6', front: 'Développement durable ?', back: 'besoins du présent sans compromettre les générations futures' },
    ],
  ),
  ch(
    'hg-06', 'hg', 6, 'L’Afrique dans le monde',
    'L’Afrique : atouts, défis, intégration régionale et mondiale.',
    [
      'Atouts (ressources, jeunesse)',
      'Défis (pauvreté, conflits, climat)',
      'Intégration régionale (CEDEAO, UA)',
      'L’Afrique et les grandes puissances',
    ],
    `L'Afrique a des atouts considérables. Elle possède des ressources naturelles immenses : pétrole (Nigeria, Angola), gaz, or, diamants, cobalt, uranium, et des terres agricoles vastes. Elle a la population la plus jeune du monde : la moitié des Africains a moins de 20 ans, ce qui est un atout si cette jeunesse est éduquée et employée, un risque sinon. Sa croissance économique est forte depuis les années 2000, portée par les matières premières, les télécommunications et les services. Les villes africaines (Lagos, Abidjan, Nairobi, Le Caire) sont des métropoles dynamiques.

Les défis sont à la mesure des atouts. La pauvreté touche encore une grande partie de la population ; l'accès à l'eau potable, à l'électricité et à la santé reste insuffisant dans beaucoup de régions. Les conflits (Sahel, est de la RDC, Soudan) déplacent des millions de personnes. Le changement climatique frappe durement : sécheresses au Sahel, inondations, baisse des rendements agricoles. La dépendance aux matières premières rend les économies vulnérables aux cours mondiaux.

L'intégration régionale est la réponse africaine à ces défis. La CEDEAO (Communauté économique des États de l'Afrique de l'Ouest, créée en 1975) vise la libre circulation des personnes et des biens entre quinze pays ouest-africains ; elle intervient aussi dans les crises politiques. L'Union africaine (UA, créée en 2002, qui a remplacé l'OUA) regroupe 55 États et porte l'Agenda 2063. La ZLECAf (Zone de libre-échange continentale africaine, entrée en vigueur en 2021) vise un marché unique de 1,4 milliard de consommateurs : c'est le plus grand espace de libre-échange du monde par le nombre de pays.

Les grandes puissances rivalisent pour l'Afrique : la Chine y investit massivement (infrastructures, mines, prêts), l'Europe reste le premier partenaire commercial, les États-Unis, la Russie, la Turquie et les pays du Golfe y accroissent leur présence. Cette compétition offre des opportunités (financements, infrastructures) mais aussi des risques (endettement, dépendance, rivalités importées). L'enjeu pour l'Afrique est de transformer ses matières premières sur place et de parler d'une seule voix.`,
    [
      { id: 'hg-06-q1', question: 'Un atout majeur de l’Afrique est…', choices: ['sa population âgée', 'sa jeunesse et ses ressources naturelles', 'l’absence de villes', 'sa faible population'], answer: 1, explanation: 'La moitié des Africains a moins de 20 ans ; ressources immenses (pétrole, or, cobalt…).' },
      { id: 'hg-06-q2', question: 'La CEDEAO est…', choices: ['une banque', 'la communauté économique des États de l’Afrique de l’Ouest (1975)', 'un parti politique', 'une armée'], answer: 1, explanation: '15 pays ouest-africains : libre circulation, intégration, médiation.' },
      { id: 'hg-06-q3', question: 'La ZLECAf vise…', choices: ['une monnaie unique immédiate', 'un marché unique continental de 1,4 milliard de consommateurs', 'la fermeture des frontières', 'une armée africaine'], answer: 1, explanation: 'Zone de libre-échange continentale, en vigueur depuis 2021.' },
      { id: 'hg-06-q4', question: 'Un défi majeur de l’Afrique est…', choices: ['le manque de jeunesse', 'la pauvreté, les conflits et le changement climatique', 'l’absence de ressources', 'la surpopulation des campagnes'], answer: 1, explanation: 'Pauvreté persistante, conflits (Sahel, RDC), sécheresses.' },
      { id: 'hg-06-q5', question: 'L’Union africaine a remplacé…', choices: ['la CEDEAO', 'l’OUA, en 2002', 'l’ONU', 'la ZLECAf'], answer: 1, explanation: 'L’OUA (1963) devient l’UA en 2002, avec l’Agenda 2063.' },
    ],
    [
      { id: 'hg-06-f1', front: 'Atouts de l’Afrique ?', back: 'ressources, jeunesse (moitié < 20 ans), croissance, métropoles' },
      { id: 'hg-06-f2', front: 'CEDEAO ?', back: 'communauté économique de l’Afrique de l’Ouest (1975, 15 pays)' },
      { id: 'hg-06-f3', front: 'Union africaine ?', back: '55 États, remplace l’OUA en 2002, Agenda 2063' },
      { id: 'hg-06-f4', front: 'ZLECAf ?', back: 'marché unique continental, en vigueur depuis 2021' },
      { id: 'hg-06-f5', front: 'Défis ?', back: 'pauvreté, conflits, climat, dépendance aux matières premières' },
      { id: 'hg-06-f6', front: 'Grandes puissances en Afrique ?', back: 'Chine, Europe, États-Unis, Russie, Turquie, Golfe' },
    ],
  ),
  ch(
    'hg-07', 'hg', 7, 'Les États-Unis, puissance mondiale',
    'La superpuissance : fondements, manifestations, limites.',
    [
      'Fondements (territoire, économie, culture)',
      'Puissance militaire et diplomatique',
      'Soft power',
      'Limites et contestations',
    ],
    `Les États-Unis sont la première puissance mondiale depuis 1945. Leurs fondements sont solides : un immense territoire aux ressources variées (terres agricoles, pétrole, gaz), une population de plus de 330 millions d'habitants, la première économie du monde (environ un quart du PIB mondial), une monnaie de référence (le dollar), des universités et des entreprises qui dominent la technologie (Silicon Valley, GAFAM). La culture américaine (cinéma, musique, séries, fast-food) est présente partout.

La puissance américaine est d'abord militaire : le budget de défense le plus élevé du monde, des bases sur tous les continents, une marine qui contrôle les océans, l'arme nucléaire. Elle est aussi diplomatique : les États-Unis pèsent dans l'ONU, l'OTAN, le FMI et la Banque mondiale, qu'ils ont contribué à créer. Ils peuvent imposer des sanctions économiques et organiser des coalitions militaires, comme en 1991 (guerre du Golfe) ou en 2001 (Afghanistan).

Le soft power, concept de Joseph Nye, est la capacité à séduire plutôt qu'à contraindre : la culture, les valeurs (démocratie, liberté d'entreprendre), les universités attirent et influencent. Hollywood, les séries, la musique, les réseaux sociaux diffusent un modèle de vie. Le soft power complète le hard power (la force militaire et économique) : une puissance complète combine les deux, c'est le smart power.

Mais la puissance américaine connaît des limites. La dette publique est immense, les inégalités internes sont fortes (pauvreté, accès à la santé, tensions raciales), et la société est polarisée politiquement. À l'extérieur, les interventions militaires ont échoué (Vietnam, Irak, Afghanistan) et la montée de la Chine conteste la suprématie américaine, notamment en Asie et en Afrique. Les alliés eux-mêmes, dont l'Europe, cherchent une plus grande autonomie.`,
    [
      { id: 'hg-07-q1', question: 'Un fondement de la puissance américaine est…', choices: ['sa petite population', 'la première économie du monde et le dollar comme monnaie de référence', 'l’absence d’armée', 'sa faible superficie'], answer: 1, explanation: 'Environ un quart du PIB mondial, dollar de référence, technologie dominante.' },
      { id: 'hg-07-q2', question: 'Le soft power est…', choices: ['la puissance militaire', 'la capacité à séduire et influencer par la culture et les valeurs', 'les sanctions économiques', 'la bombe atomique'], answer: 1, explanation: 'Joseph Nye : séduire plutôt que contraindre (culture, universités, valeurs).' },
      { id: 'hg-07-q3', question: 'Le hard power désigne…', choices: ['la culture', 'la force militaire et économique', 'la diplomatie douce', 'les séries télévisées'], answer: 1, explanation: 'Hard power : contraindre par la force ; soft power : séduire.' },
      { id: 'hg-07-q4', question: 'Une limite de la puissance américaine est…', choices: ['sa faible dette', 'les inégalités internes et la dette publique immense', 'l’absence de concurrents', 'sa petite armée'], answer: 1, explanation: 'Dette, inégalités, polarisation politique, échecs militaires, montée de la Chine.' },
      { id: 'hg-07-q5', question: 'Les États-Unis pèsent dans…', choices: ['l’ONU, l’OTAN, le FMI et la Banque mondiale', 'la CEDEAO uniquement', 'aucune organisation', 'l’Union africaine'], answer: 0, explanation: 'Ils ont contribué à créer ces institutions et y dominent.' },
    ],
    [
      { id: 'hg-07-f1', front: 'Fondements de la puissance américaine ?', back: 'territoire, économie (1/4 du PIB mondial), dollar, technologie' },
      { id: 'hg-07-f2', front: 'Soft power (Joseph Nye) ?', back: 'séduire par la culture et les valeurs' },
      { id: 'hg-07-f3', front: 'Hard power ?', back: 'force militaire et économique' },
      { id: 'hg-07-f4', front: 'Smart power ?', back: 'combinaison du hard et du soft power' },
      { id: 'hg-07-f5', front: 'Limites ?', back: 'dette, inégalités, polarisation, montée de la Chine' },
      { id: 'hg-07-f6', front: 'Puissance militaire ?', back: 'premier budget de défense, bases mondiales, nucléaire' },
    ],
  ),
  ch(
    'hg-08', 'hg', 8, 'L’Union européenne',
    'Construire l’Europe : étapes, institutions, défis.',
    [
      'De la CECA à l’UE',
      'Institutions (Commission, Parlement)',
      'Marché unique et euro',
      'Défis : élargissement, Brexit, souveraineté',
    ],
    `L'Union européenne est née de la volonté de ne plus jamais connaître la guerre entre Européens. En 1951, six pays (France, Allemagne, Italie, Belgique, Pays-Bas, Luxembourg) créent la CECA (Communauté européenne du charbon et de l'acier) : mettre en commun les ressources qui font la guerre, c'est rendre la guerre impossible. En 1957, le traité de Rome crée la Communauté économique européenne (CEE) : un marché commun. L'Europe s'élargit par vagues (1973, 1981, 1986, 1995, 2004, 2007, 2013) jusqu'à 28 pays, puis 27 après le Brexit. Le traité de Maastricht (1992) crée l'Union européenne et prépare l'euro.

Les institutions partagent le pouvoir. La Commission européenne propose les lois et veille à leur application. Le Parlement européen, élu au suffrage universel direct depuis 1979, vote les lois avec le Conseil (qui réunit les ministres des États). Le Conseil européen réunit les chefs d'État et de gouvernement et fixe les grandes orientations. La Cour de justice veille au respect du droit européen. La Banque centrale européenne gère l'euro. Le principe de subsidiarité dit que l'Union n'agit que si les États ne peuvent pas agir aussi bien seuls.

Le marché unique (1993) permet la libre circulation des biens, des services, des capitaux et des personnes : un Français peut travailler en Allemagne, une entreprise vendre partout sans droits de douane. L'euro, monnaie unique de 20 pays (en 2024), facilite les échanges et les voyages. L'Union est aussi la première puissance commerciale du monde et le premier donateur d'aide au développement.

Les défis sont nombreux. L'élargissement pose la question des limites de l'Europe (la Turquie ? l'Ukraine ?). Le Brexit (sortie du Royaume-Uni en 2020) a montré que l'Union pouvait se défaire. La question de la souveraineté oppose ceux qui veulent plus d'intégration (fédéralistes) et ceux qui veulent garder le pouvoir des États (souverainistes). La crise migratoire, la guerre en Ukraine et la transition climatique testent la solidarité européenne.`,
    [
      { id: 'hg-08-q1', question: 'La CECA (1951) met en commun…', choices: ['l’agriculture', 'le charbon et l’acier', 'la monnaie', 'les armées'], answer: 1, explanation: 'Mettre en commun les ressources de la guerre pour rendre la guerre impossible.' },
      { id: 'hg-08-q2', question: 'Le traité de Rome (1957) crée…', choices: ['l’Union européenne', 'la Communauté économique européenne (marché commun)', 'l’euro', 'l’OTAN'], answer: 1, explanation: 'La CEE : un marché commun entre six pays.' },
      { id: 'hg-08-q3', question: 'Le Parlement européen est élu…', choices: ['par les chefs d’État', 'au suffrage universel direct depuis 1979', 'par la Commission', 'par tirage au sort'], answer: 1, explanation: 'Les citoyens européens élisent directement leurs députés.' },
      { id: 'hg-08-q4', question: 'Le marché unique permet…', choices: ['la libre circulation des biens, services, capitaux et personnes', 'la fermeture des frontières', 'une seule langue', 'une seule armée'], answer: 0, explanation: 'Quatre libertés : biens, services, capitaux, personnes.' },
      { id: 'hg-08-q5', question: 'Le Brexit est…', choices: ['l’entrée du Royaume-Uni', 'la sortie du Royaume-Uni de l’UE en 2020', 'la création de l’euro', 'un traité de 1957'], answer: 1, explanation: 'Le Royaume-Uni quitte l’Union en 2020 : l’UE passe de 28 à 27 pays.' },
    ],
    [
      { id: 'hg-08-f1', front: 'CECA (1951) ?', back: 'charbon et acier : 6 pays fondateurs' },
      { id: 'hg-08-f2', front: 'Traité de Rome (1957) ?', back: 'CEE : marché commun' },
      { id: 'hg-08-f3', front: 'Traité de Maastricht (1992) ?', back: 'crée l’Union européenne, prépare l’euro' },
      { id: 'hg-08-f4', front: 'Institutions ?', back: 'Commission, Parlement, Conseil, Conseil européen, BCE' },
      { id: 'hg-08-f5', front: 'Marché unique : 4 libertés ?', back: 'biens, services, capitaux, personnes' },
      { id: 'hg-08-f6', front: 'Brexit ?', back: 'sortie du Royaume-Uni en 2020 (28 → 27 pays)' },
    ],
  ),
  ch(
    'hg-09', 'hg', 9, 'L’environnement et le développement durable',
    'Protéger la planète : climat, ressources, accords internationaux.',
    [
      'Changement climatique',
      'Ressources et énergie',
      'Accords (Paris 2015)',
      'Développement durable',
    ],
    `Le changement climatique est la menace environnementale majeure : la température mondiale a augmenté d'environ 1,1 °C depuis l'ère préindustrielle, à cause des émissions humaines de gaz à effet de serre. Les conséquences sont la montée du niveau des mers, la fonte des glaces, la multiplication des événements extrêmes (canicules, sécheresses, inondations, cyclones) et la perte de biodiversité. Les pays les plus pauvres, qui ont le moins émis, sont souvent les plus touchés : c'est une injustice climatique. En Côte d'Ivoire, l'érosion côtière menace Abidjan, Grand-Bassam et les villages du littoral, et les rendements du cacao sont sensibles aux sécheresses.

Les ressources s'épuisent : les énergies fossiles (pétrole, charbon, gaz) sont limitées et polluantes ; l'eau douce est inégalement répartie et de plus en plus demandée ; les sols se dégradent (déforestation, surexploitation) ; les océans sont surexploités (surpêche) et pollués (plastiques). La transition énergétique consiste à remplacer les fossiles par des énergies renouvelables (solaire, éolien, hydraulique, géothermie) : la Côte d'Ivoire, avec son ensoleillement et ses barrages, a un fort potentiel solaire et hydroélectrique.

L'accord de Paris (2015), signé par 195 pays, vise à limiter le réchauffement bien en dessous de 2 °C, si possible 1,5 °C. Chaque pays s'engage sur des contributions volontaires (les CDN) et doit les renforcer tous les cinq ans. Les COP (conférences des parties) annuelles suivent les progrès et négocient les financements pour les pays du Sud. Les accords sont difficiles car les intérêts divergent : les pays développés, responsables historiques des émissions, et les pays en développement, qui veulent se développer sans être bloqués.

Le développement durable, défini par le rapport Brundtland (1987), est un développement qui répond aux besoins du présent sans compromettre la capacité des générations futures à répondre aux leurs. Il repose sur trois piliers : économique (créer des richesses), social (réduire les inégalités) et environnemental (préserver la planète). Les objectifs de développement durable (ODD) de l'ONU en sont la feuille de route.`,
    [
      { id: 'hg-09-q1', question: 'L’accord de Paris (2015) vise…', choices: ['l’arrêt immédiat de toute émission', 'un réchauffement bien en dessous de 2 °C, si possible 1,5 °C', 'la fin des COP', 'la hausse des températures'], answer: 1, explanation: '195 pays signataires, contributions volontaires renforcées tous les 5 ans.' },
      { id: 'hg-09-q2', question: 'Le développement durable (rapport Brundtland, 1987) est…', choices: ['la croissance à tout prix', 'répondre aux besoins du présent sans compromettre les générations futures', 'la protection de la nature sans économie', 'un accord commercial'], answer: 1, explanation: 'Trois piliers : économique, social, environnemental.' },
      { id: 'hg-09-q3', question: 'La transition énergétique consiste à…', choices: ['utiliser plus de charbon', 'remplacer les fossiles par des renouvelables', 'arrêter toute production d’énergie', 'importer plus de pétrole'], answer: 1, explanation: 'Solaire, éolien, hydraulique, géothermie : la Côte d’Ivoire a un fort potentiel.' },
      { id: 'hg-09-q4', question: 'L’injustice climatique signifie que…', choices: ['tous les pays sont touchés pareil', 'les pays les plus pauvres, qui ont le moins émis, sont les plus touchés', 'le climat est injuste par nature', 'les riches paient plus'], answer: 1, explanation: 'Les pays du Sud subissent le plus le réchauffement qu’ils ont le moins causé.' },
      { id: 'hg-09-q5', question: 'Les COP sont…', choices: ['des entreprises', 'les conférences annuelles des parties à la convention climat', 'des accords de pêche', 'des sommets militaires'], answer: 1, explanation: 'Elles suivent les progrès de l’accord de Paris et négocient les financements.' },
    ],
    [
      { id: 'hg-09-f1', front: 'Accord de Paris (2015) ?', back: '< 2 °C, si possible 1,5 °C ; 195 pays' },
      { id: 'hg-09-f2', front: 'Développement durable (Brundtland 1987) ?', back: 'besoins du présent sans compromettre l’avenir' },
      { id: 'hg-09-f3', front: 'Trois piliers ?', back: 'économique, social, environnemental' },
      { id: 'hg-09-f4', front: 'Énergies renouvelables ?', back: 'solaire, éolien, hydraulique, géothermie' },
      { id: 'hg-09-f5', front: 'Réchauffement depuis l’ère préindustrielle ?', back: 'environ +1,1 °C' },
      { id: 'hg-09-f6', front: 'COP ?', back: 'conférences annuelles des parties (climat)' },
    ],
  ),
  ch(
    'hg-10', 'hg', 10, 'Les espaces urbains et ruraux',
    'Villes et campagnes : croissance urbaine, agriculture, mobilités.',
    [
      'Croissance urbaine et métropoles',
      'Bidonvilles et ségrégation',
      'Agriculture et sécurité alimentaire',
      'Mobilités et réseaux',
    ],
    `Plus de la moitié de l'humanité vit en ville, et la croissance urbaine est la plus rapide en Afrique : la population urbaine africaine double tous les vingt ans environ. Les métropoles (Abidjan, Lagos, Le Caire) concentrent les richesses, les emplois, les services et les pouvoirs, mais aussi les inégalités : les quartiers aisés côtoient les bidonvilles, où vivent des millions de personnes sans eau potable ni assainissement. La ségrégation spatiale sépare les groupes sociaux dans la ville. Les villes s'étalent (étalement urbain) et grignotent les terres agricoles.

Les bidonvilles ne sont pas seulement des lieux de pauvreté : ce sont aussi des lieux d'initiative, de commerce informel et de solidarité. Les politiques urbaines tentent de les intégrer (titres fonciers, eau, électricité, routes) plutôt que de les détruire. La ville durable cherche à concilier densité, transports en commun, espaces verts et mixité sociale : le métro d'Abidjan, en construction, en est un exemple.

Les campagnes nourrissent les villes mais perdent des habitants : l'exode rural pousse les jeunes vers les villes, où ils espèrent un emploi. L'agriculture reste pourtant essentielle : en Côte d'Ivoire, elle emploie près de la moitié de la population active et fournit le cacao, le café, l'hévéa, le palmier à huile et les cultures vivrières (igname, manioc, riz). La sécurité alimentaire — nourrir toute la population — exige d'augmenter les rendements sans épuiser les sols, et de réduire les pertes après récolte. L'agriculture familiale, qui nourrit l'essentiel de l'Afrique, doit être soutenue face à l'agrobusiness.

Les mobilités relient ces espaces : les migrations (des campagnes vers les villes, entre pays, vers l'Europe), les navettes quotidiennes (les travailleurs qui vivent en périphérie et travaillent au centre), les réseaux de transport (routes, ports, aéroports) et de communication (téléphones, internet). Les réseaux structurent le territoire : une région bien connectée se développe, une région enclavée stagne.`,
    [
      { id: 'hg-10-q1', question: 'La croissance urbaine africaine est…', choices: ['la plus lente du monde', 'la plus rapide du monde (population urbaine qui double tous les ~20 ans)', 'nulle', 'en recul'], answer: 1, explanation: 'L’Afrique s’urbanise très vite : métropoles comme Abidjan et Lagos.' },
      { id: 'hg-10-q2', question: 'La ségrégation spatiale est…', choices: ['le mélange des groupes sociaux', 'la séparation des groupes sociaux dans l’espace urbain', 'la construction de routes', 'la mixité sociale'], answer: 1, explanation: 'Quartiers aisés et bidonvilles se côtoient sans se mélanger.' },
      { id: 'hg-10-q3', question: 'L’exode rural est…', choices: ['le départ des citadins vers les campagnes', 'le départ des ruraux vers les villes', 'une migration internationale', 'la construction de villages'], answer: 1, explanation: 'Les jeunes quittent les campagnes pour chercher un emploi en ville.' },
      { id: 'hg-10-q4', question: 'En Côte d’Ivoire, l’agriculture…', choices: ['emploie très peu de personnes', 'emploie près de la moitié de la population active (cacao, café, vivrier)', 'a disparu', 'ne produit que du riz'], answer: 1, explanation: 'Cacao, café, hévéa, palmier à huile, igname, manioc, riz.' },
      { id: 'hg-10-q5', question: 'Les réseaux de transport et de communication…', choices: ['n’ont aucun effet', 'structurent le territoire : une région connectée se développe', 'isolent les régions', 'ne servent qu’aux villes'], answer: 1, explanation: 'Routes, ports, téléphones : la connexion fait la différence entre régions.' },
    ],
    [
      { id: 'hg-10-f1', front: 'Croissance urbaine en Afrique ?', back: 'la plus rapide du monde ; population urbaine ×2 tous les ~20 ans' },
      { id: 'hg-10-f2', front: 'Ségrégation spatiale ?', back: 'séparation des groupes sociaux dans la ville' },
      { id: 'hg-10-f3', front: 'Exode rural ?', back: 'départ des campagnes vers les villes' },
      { id: 'hg-10-f4', front: 'Agriculture ivoirienne ?', back: '~50 % de la population active ; cacao, café, vivrier' },
      { id: 'hg-10-f5', front: 'Sécurité alimentaire ?', back: 'nourrir toute la population, durablement' },
      { id: 'hg-10-f6', front: 'Mobilités ?', back: 'migrations, navettes, réseaux : relient villes et campagnes' },
    ],
  ),
];

// ── Helpers ──

export function getSubject(id: string): Subject | undefined {
  return SUBJECTS.find((s) => s.id === id);
}

export function getChapter(id: string): Chapter | undefined {
  return CHAPTERS.find((c) => c.id === id);
}

export function chaptersOf(subjectId: string): Chapter[] {
  return CHAPTERS.filter((c) => c.subjectId === subjectId).sort((a, b) => a.number - b.number);
}

export interface FlatFlashcard extends FlashcardSeed {
  chapterId: string;
  subjectId: string;
}

export function allFlashcards(): FlatFlashcard[] {
  const out: FlatFlashcard[] = [];
  for (const c of CHAPTERS) {
    for (const f of c.flashcards) {
      out.push({ ...f, chapterId: c.id, subjectId: c.subjectId });
    }
  }
  return out;
}
