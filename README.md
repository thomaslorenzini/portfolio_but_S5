# Portfolio de Thomas Lorenzini

Portfolio réalisé pour le module « Portfolio – book » du BUT Informatique (3ᵉ année, IUT de Belfort).

**Site en ligne : [portfolio.thomaslorenzini.fr](https://portfolio.thomaslorenzini.fr)**

![Page d’accueil du portfolio : une forme en caractères ASCII à gauche, le nom et la présentation à droite.](public/og.png)

## Contenu du site

| Rubrique | Où la trouver |
| --- | --- |
| À propos et soft skills | accueil, section 01 |
| Projets, dont le stage de S4 (Legacy) | accueil, section 02, puis une page par projet |
| Compétences techniques | accueil, section 03 |
| Parcours et formation | accueil, section 04 |
| Veille | accueil, section 05, et le [blog](https://portfolio.thomaslorenzini.fr/blog) |
| Contact (formulaire, email, GitHub) | accueil, section 06 |
| CV en PDF | bouton « Mon CV » et barre de navigation |

Chaque page projet donne le contexte, la période, l’équipe, mon rôle, les fonctionnalités, les technologies,
les difficultés rencontrées avec leurs solutions, des captures et un lien vers le projet quand il est public.

## Choix techniques

- **[Astro](https://astro.build) et TypeScript** : le site est entièrement statique. Les pages sont générées
  au moment du build, il n’y a pas de serveur à faire tourner.
- **CSS natif**, sans framework : un thème sombre par défaut et un thème clair, gardé en mémoire dans le navigateur.
- **Three.js** pour la scène en ASCII de l’accueil : une forme qui change selon la section, et selon le projet survolé.
- **Contenu en Markdown** : un fichier par projet (`src/content/projects`) et par article (`src/content/blog`).
- **Hébergement sur Vercel**, déployé à chaque `git push` sur `main`.

### Vitesse

- Le texte s’affiche d’abord. Three.js est chargé ensuite, et son démarrage est découpé en petites tâches.
- Les images sont converties en WebP et redimensionnées au build (`astro:assets`).
- Le CSS et le JavaScript sont minifiés, et les pages sont servies par le CDN de Vercel.

### Accessibilité

- Un lien « Aller au contenu » et un contour visible sur l’élément actif, pour la navigation au clavier.
- La scène ASCII est décorative : elle est masquée aux lecteurs d’écran.
- Les animations sont réduites si le système le demande (`prefers-reduced-motion`).
- Les images ont un texte alternatif, ou un texte vide quand le titre ou le bouton qui les entoure les décrit déjà.

## Lancer le projet

Il faut Node.js 22.22 ou plus récent.

```bash
npm install
npm run dev       # site de développement sur http://localhost:4321
npm run build     # vérification TypeScript, puis génération du site dans dist/
npm run preview   # aperçu du site généré
```

## Organisation du code

```
src/
  pages/              les pages : accueil, /projets/[slug], /blog, /mentions-legales, 404
  content/projects/   un fichier Markdown par projet
  content/blog/       les articles du blog
  data/site.ts        infos générales, menu, compétences, parcours, veille
  components/         barre de navigation, pied de page
  scripts/stage/      la scène ASCII : formes, shaders, transitions au scroll
  scripts/ui.ts       menu mobile, bascule du thème, petites interactions
  styles/global.css   styles communs et palettes des deux thèmes
public/
  cv.pdf              le CV proposé au téléchargement
```

## Contact

- Email : [thomas.lorenzini@outlook.fr](mailto:thomas.lorenzini@outlook.fr)
- GitHub : [github.com/thomaslorenzini](https://github.com/thomaslorenzini)
