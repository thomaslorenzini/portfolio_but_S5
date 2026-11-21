# Portfolio — Thomas Lorenzini (BUT Informatique, S5)

Site portfolio statique : **Astro 7 + TypeScript**, CSS natif, et une scène **Three.js** en ASCII sur l’accueil
(chargée après le texte, elle se recompose d’une forme à l’autre au scroll).

## Commandes

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # vérification TypeScript + build (dist/)
npm run cv        # régénère public/cv.pdf depuis /cv (le site doit tourner)
```

Node ≥ 22.22 (Astro est fixé en 7.4.1 pour rester compatible avec Node 22.22).

## Structure

```
src/
  data/site.ts          infos générales, menu, compétences, parcours  ← à compléter
  data/url.mjs          nom de domaine                                 ← à compléter
  content/projects/*.md un fichier par projet (frontmatter + texte)    ← à compléter
  content/veille/*.md   articles de veille (draft: true = masqué en prod)
  pages/                accueil, /projets/[slug], /veille, /cv, /mentions-legales, /api/contact
  scripts/stage/        la scène ASCII : formes (shapes.ts), shaders, chorégraphie au scroll (index.ts)
  scripts/ui.ts         micro-interactions communes (menu mobile, labels qui se décodent, copier l’email…)
```

## Ajouter une forme ASCII

1. Dans `src/scripts/stage/shapes.ts`, ajouter l’id au type `ShapeId`, sa config dans `SHAPES`, et sa géométrie dans `BUILDERS`.
2. Pour la proposer dans le sélecteur du hero : l’ajouter à `HERO_CHOICES`.
3. Pour l’utiliser sur une section de l’accueil : `data-shape="<id>"` sur la section.

## À compléter avant le rendu

Chercher `[` et `TODO` dans `src/` :

- `src/data/url.mjs` : le nom de domaine définitif (+ `public/robots.txt`)
- `src/data/site.ts` : IUT, période du stage de S6, LinkedIn, parcours, bac
- `src/content/projects/*.md` : dates, équipe, rôle, contexte, ce que tu en retiens
- `src/pages/veille/index.astro` : tes vraies sources ; puis écrire au moins un article
- `src/pages/cv.astro` : langues, centres d’intérêt — puis `npm run cv`

## Formulaire de contact

Envoi par email via [Resend](https://resend.com). Sur Vercel, définir les variables (voir `.env.example`) :
`RESEND_API_KEY`, `CONTACT_TO`, et `CONTACT_FROM` (adresse d’un domaine vérifié sur Resend).
Sans clé, le formulaire répond « envoi indisponible » et propose l’email direct.
