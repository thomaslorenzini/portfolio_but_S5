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
  location: 'Belfort',
  school: 'IUT de Belfort',
  /** Stage de S6 recherché (repris du CV). */
  internshipPeriod: '14 à 16 semaines, dès le 11 janvier 2027',
  accent: '#F2A03D',
};

export const NAV = [
  { href: '/#a-propos', label: 'À propos', id: 'a-propos' },
  { href: '/#projets', label: 'Projets', id: 'projets' },
  { href: '/#competences', label: 'Compétences', id: 'competences' },
  { href: '/#parcours', label: 'Parcours', id: 'parcours' },
  { href: '/blog', label: 'Blog', id: 'blog' },
  { href: '/#contact', label: 'Contact', id: 'contact' },
];

export const SKILLS = [
  {
    group: 'Front-end',
    items: ['React', 'Next.js', 'Vue.js', 'JavaScript', 'TypeScript', 'HTML / CSS', 'Framer Motion', 'Three.js / GLSL'],
    seen: 'Legacy, GP Explorer, ce portfolio',
  },
  {
    group: 'Back-end',
    items: ['Node.js', 'Express', 'API REST', 'Authentification', 'Python', 'Java'],
    seen: 'GP Explorer, Bluesky Bot, bot Discord, Quixo',
  },
  {
    group: 'Données',
    items: ['PostgreSQL', 'SQL', 'Modélisation'],
    seen: 'Legacy, GP Explorer',
  },
  {
    group: 'Outils',
    items: ['Git / GitHub', 'Vite', 'Astro', 'Vercel', 'Linux', 'macOS'],
    seen: 'tous mes projets',
  },
];

export const SOFT_SKILLS = [
  {
    title: 'J’apprends en pratiquant',
    text: 'Vue.js, Three.js, GLSL : appris directement sur des projets.',
  },
  {
    title: 'Je découpe avant de coder',
    text: 'Une demande floue devient une liste de petites tâches.',
  },
  {
    title: 'Je vais jusqu’au bout',
    text: 'Je livre dans les temps et je reste disponible après.',
  },
  {
    title: 'Je travaille bien en équipe',
    text: 'Sur GP Explorer : tâches réparties, code relu entre nous.',
  },
];

/** Parcours, du plus récent au plus ancien. */
export const TIMELINE = [
  {
    when: '2024 → 2027',
    title: 'BUT Informatique',
    place: SITE.school,
    text: 'Programmation objet, web, bases de données, shell.',
  },
  {
    when: 'Avril → juin 2026',
    title: 'Stage de S4 chez Legacy',
    place: 'Boutique de vêtements, Belfort',
    text: 'Le site de la boutique, avec un outil pour modifier son contenu.',
    href: '/projets/legacy',
  },
  {
    when: '2024 → aujourd’hui',
    title: 'Développement freelance',
    place: 'Fiverr et clients en direct',
    text: 'Programmes sur mesure. Micro-entreprise depuis avril 2026.',
    href: '/projets/bluesky-bot',
    linkLabel: 'Exemple : le bot Bluesky',
  },
  {
    when: '2022 → 2024',
    title: 'Baccalauréat général',
    place: 'Lycée Courbet, Belfort',
    text: 'Spécialités mathématiques et NSI.',
  },
];

/** Projets plus petits, présentés sans page dédiée (repris du CV). */
/** Veille : où Thomas suit l'actualité (sa liste), affiché en étiquettes sur l'accueil. */
export const VEILLE = ['X', 'Discord', 'YouTube', 'Stack Overflow', 'Hacker News', 'Sites d’informatique'];

/** `href` (optionnel) : le titre devient un lien, par exemple vers un article du blog. */
export const OTHER_PROJECTS: { when: string; title: string; text: string; href?: string }[] = [
  {
    when: '2026',
    title: 'Frameless Portals',
    text: 'Mod Minecraft : des portails sans écran de chargement, en bêta publique.',
    href: '/blog/frameless-portals',
  },
  { when: '2025', title: 'Quixo', text: 'Jeu de plateau en Java, en groupe.' },
  { when: '2024', title: 'Site sur Deezer', text: 'Site de présentation, projet d’équipe à l’IUT.' },
  { when: '2019 → 2023', title: 'Bot Discord', text: 'Chatbot Node.js, plusieurs milliers d’utilisateurs.' },
];
