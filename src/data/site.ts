import { SITE_URL } from './url.mjs';

/**
 * Informations générales du site.
 * Les valeurs entre crochets ([…]) sont à compléter : cherchez « [ » ou « TODO » dans le projet.
 */
export const SITE = {
  url: SITE_URL,
  name: 'Thomas Lorenzini',
  role: 'Développeur web fullstack',
  title: 'Thomas Lorenzini — Développeur web fullstack, étudiant en BUT Informatique',
  description:
    'Portfolio de Thomas Lorenzini, étudiant en 3e année de BUT Informatique et développeur web fullstack (React, Next.js, Vue.js, Node.js, PostgreSQL, TypeScript). À la recherche d’un stage de S6.',
  email: 'contact@thomaslorenzini.fr',
  github: 'https://github.com/thomaslorenzini',
  githubLabel: 'github.com/thomaslorenzini',
  /** TODO : URL du profil LinkedIn (laisser null pour masquer le lien). */
  linkedin: null as string | null,
  location: 'Est de la France',
  /** TODO : nom de l’IUT. */
  school: '[IUT]',
  /** TODO : période du stage de S6 recherché (ex. « avril → juin 2027 »). */
  internshipPeriod: '[PÉRIODE]',
  accent: '#F2A03D',
};

export const NAV = [
  { href: '/#a-propos', label: 'À propos', id: 'a-propos' },
  { href: '/#projets', label: 'Projets', id: 'projets' },
  { href: '/#competences', label: 'Compétences', id: 'competences' },
  { href: '/#parcours', label: 'Parcours', id: 'parcours' },
  { href: '/veille', label: 'Veille', id: 'veille' },
  { href: '/#contact', label: 'Contact', id: 'contact' },
];

export const SKILLS = [
  {
    group: 'Front-end',
    items: ['React', 'Next.js', 'Vue.js', 'TypeScript', 'HTML / CSS', 'Framer Motion', 'Three.js / GLSL'],
    seen: 'Legacy · GP Explorer · ce portfolio',
  },
  {
    group: 'Back-end',
    items: ['Node.js', 'Express', 'API REST', 'Authentification', 'Python'],
    seen: 'GP Explorer · Bluesky Bot',
  },
  {
    group: 'Données',
    items: ['PostgreSQL', 'SQL', 'Modélisation'],
    seen: 'GP Explorer',
  },
  {
    group: 'Outils',
    items: ['Git / GitHub', 'Vite', 'Astro', 'Vercel'],
    seen: 'tous les projets',
  },
  {
    group: 'Savoir-être',
    items: ['Travail en équipe', 'Relation client', 'Autonomie', 'Rigueur'],
    seen: 'GP Explorer · Bluesky Bot · Legacy',
  },
];

export const SOFT_SKILLS = [
  {
    title: 'J’apprends sur le tas',
    text: 'Vue.js, Three.js, GLSL : chacun appris sur un vrai projet. Une stack inconnue ne me fait pas peur.',
  },
  {
    title: 'Je découpe le problème',
    text: 'Un besoin flou, je le découpe jusqu’à ce que chaque morceau soit simple à coder et à tester.',
  },
  {
    title: 'Je finis ce que je commence',
    text: 'Ce qui est prévu est livré, dans les délais prévus. Et si quelque chose casse après, je réponds.',
  },
  {
    title: 'Je sais coder à plusieurs',
    text: 'GP Explorer s’est fait en équipe : cahier des charges, répartition des tâches, code relu avant de fusionner.',
  },
];

/** Parcours, du plus récent au plus ancien. */
export const TIMELINE = [
  {
    when: '2024 → 2027',
    title: 'BUT Informatique',
    place: SITE.school,
    text: '3e année en cours. [PARCOURS / SPÉCIALITÉ À COMPLÉTER]',
  },
  {
    when: '2026',
    title: 'Stage de S4 — Legacy',
    place: 'Boutique de prêt-à-porter, Belfort',
    text: 'Conception et développement du site de la boutique, avec un CMS maison pour qu’elle le mette à jour seule.',
    href: '/projets/legacy',
  },
  {
    when: '2025',
    title: 'Mission freelance — Bluesky Bot',
    place: 'Client Fiverr',
    text: 'Un bot d’automatisation livré plus vite que prévu, noté 5/5 par le client.',
    href: '/projets/bluesky-bot',
  },
  {
    when: '2024',
    title: 'Baccalauréat',
    place: '[LYCÉE]',
    text: '[SPÉCIALITÉS / MENTION À COMPLÉTER]',
  },
];
