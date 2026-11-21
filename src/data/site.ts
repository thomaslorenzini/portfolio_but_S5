import { SITE_URL } from './url.mjs';

/**
 * Informations générales du site.
 * Les valeurs entre crochets ([…]) sont à compléter : cherchez « [ » ou « TODO » dans le projet.
 */
export const SITE = {
  url: SITE_URL,
  name: 'Thomas Lorenzini',
  role: 'Développeur web fullstack',
  title: 'Thomas Lorenzini — Portfolio, étudiant en BUT Informatique',
  description:
    'Portfolio de Thomas Lorenzini, étudiant en 3e année de BUT Informatique. Je fais du développement web, front et back (React, Next.js, Vue.js, Node.js, PostgreSQL) et je cherche un stage pour le S6.',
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
    seen: 'Legacy, GP Explorer, ce portfolio',
  },
  {
    group: 'Back-end',
    items: ['Node.js', 'Express', 'API REST', 'Authentification', 'Python'],
    seen: 'GP Explorer, Bluesky Bot',
  },
  {
    group: 'Données',
    items: ['PostgreSQL', 'SQL', 'Modélisation'],
    seen: 'GP Explorer',
  },
  {
    group: 'Outils',
    items: ['Git / GitHub', 'Vite', 'Astro', 'Vercel'],
    seen: 'tous mes projets',
  },
  {
    group: 'Savoir-être',
    items: ['Travail en équipe', 'Relation client', 'Autonomie', 'Rigueur'],
    seen: 'GP Explorer, Bluesky Bot, Legacy',
  },
];

export const SOFT_SKILLS = [
  {
    title: 'J’apprends en pratiquant',
    text: 'Vue.js, Three.js ou GLSL, je les ai appris directement sur des projets. C’est comme ça que je retiens le mieux.',
  },
  {
    title: 'Je découpe avant de coder',
    text: 'Quand une demande n’est pas claire, je commence par la découper en petites tâches. Après, c’est plus simple à coder et à tester.',
  },
  {
    title: 'Je vais jusqu’au bout',
    text: 'J’essaie de livrer ce qui est prévu dans les temps. Et si un problème arrive après, je reste disponible.',
  },
  {
    title: 'Je travaille bien en équipe',
    text: 'GP Explorer s’est fait à plusieurs. On a écrit un cahier des charges, on s’est réparti les tâches et on relisait le code des autres.',
  },
];

/** Parcours, du plus récent au plus ancien. */
export const TIMELINE = [
  {
    when: '2024 → 2027',
    title: 'BUT Informatique',
    place: SITE.school,
    text: 'Je suis en 3e année. [PARCOURS / SPÉCIALITÉ À COMPLÉTER]',
  },
  {
    when: '2026',
    title: 'Stage de S4 chez Legacy',
    place: 'Boutique de vêtements, Belfort',
    text: 'J’ai fait le site de la boutique, avec un petit outil pour qu’elle puisse modifier le contenu elle-même.',
    href: '/projets/legacy',
  },
  {
    when: '2025',
    title: 'Mission freelance : Bluesky Bot',
    place: 'Client Fiverr',
    text: 'Un bot pour automatiser des actions sur Bluesky. Le client m’a mis 5/5.',
    href: '/projets/bluesky-bot',
  },
  {
    when: '2024',
    title: 'Baccalauréat',
    place: '[LYCÉE]',
    text: '[SPÉCIALITÉS / MENTION À COMPLÉTER]',
  },
];
