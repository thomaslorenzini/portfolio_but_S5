---
title: "Next.js corrige 7 failles : comment savoir si son site est concerné"
date: 2026-11-25
summary: "Le 3 novembre, Next.js a publié une mise à jour de sécurité qui corrige 7 failles. Le numéro de version ne suffit pas à savoir si un site est touché."
tags: [veille, nextjs, sécurité]
---

**Next.js** fait partie des frameworks que j’utilise. Lorsqu’une mise à jour de sécurité a été annoncée sur son
blog, j’ai voulu comprendre ce qu’elle corrigeait, et comment savoir si un site est concerné.

## Une mise à jour annoncée à l’avance

Le 27 octobre, l’équipe de Next.js a prévenu sur son blog qu’une mise à jour de sécurité sortirait le
**3 novembre**, sans dire ce qu’elle corrigeait. La raison donnée :

> « gives teams time to plan upgrades before patches are published »

Autrement dit, les équipes ont le temps de s’organiser, mais personne ne connaît les failles avant que le correctif existe.

Le 3 novembre, <mark>7 failles ont été corrigées en une seule mise à jour</mark>, dans les versions **16.4.5** et
**15.5.29**.

## Les 7 failles en résumé

Elles ne touchent pas tous les sites. La plupart demandent une configuration bien précise.

- **Trois concernent le cache** (`use cache` et `unstable_cache`). Dans certains cas, un utilisateur pouvait recevoir
  un résultat mis en cache pour quelqu’un d’autre. La plus grave des sept, notée « élevée », en fait partie.
- **Deux concernent les sites hébergés soi-même** avec `next start`, avec certains réglages ou derrière certains proxys.
- **Une concerne les cookies** dans les routes Edge : la valeur d’un cookie `HttpOnly` pouvait se retrouver dans
  un en-tête lisible par le JavaScript de la page.
- **Une concerne l’optimisation d’images** : une image SVG pouvait se faire passer pour une image AVIF, et passer
  malgré le réglage qui bloque les SVG.

## Comment savoir si son site est concerné

Un site en Next.js 16 avant la 16.4.5, ou en Next.js 15 avant la 15.5.29, n’a pas le correctif. Mais <mark>le numéro de version ne suffit pas</mark> :
il faut vérifier ce que le site utilise réellement.

- Le site utilise-t-il `use cache` ou `unstable_cache` ? Sinon, les trois failles de cache ne le concernent pas.
- Est-il hébergé avec `next start` sur son propre serveur ? Sinon, les deux failles des sites hébergés soi-même
  non plus.
- Pose-t-il des cookies dans une route Edge, avec `NextResponse.cookies.set()` ?
- Utilise-t-il l’optimisation d’images de Next.js avec des images venant d’autres sites ?

Ce dernier point m’a fait penser aux règles `remotePatterns`, qui listent les sites autorisés pour les images :

```ts
images: {
  remotePatterns: [{ protocol: 'https', hostname: '*.supabase.co' }],
},
```

Une règle comme `*.supabase.co` autorise **n’importe quel projet Supabase**, et pas seulement celui du site. Or, pour
cette faille, il faut justement une image qui vient d’une source autorisée. Plus la règle est large, plus il est facile
de fournir une telle image.

Dans tous les cas, la solution la plus simple reste de mettre à jour :

```bash
npm install next@16.4.5   # Next.js 16
npm install next@15.5.29  # Next.js 15
```

## Ce que j’en retiens

- Lire une alerte de sécurité ne se limite pas à « mettre à jour » : il faut d’abord vérifier ce que son site utilise.
- Une règle trop large dans la configuration augmente les risques sans rien apporter.
- Il faut suivre le blog officiel des outils que j’utilise, en plus des sites d’actualité.

Sources : [l’annonce du 27 octobre](https://nextjs.org/blog/upcoming-nextjs-security-release-november-2026) et
[le détail des failles](https://nextjs.org/blog/november-2026-security-release), sur le blog de Next.js.
