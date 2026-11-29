---
title: Legacy
category: Site vitrine
context: Stage de S4
period: Avril à juin 2026
team: Seul, encadré par Philippe Forestier, le gérant de la boutique
role: J’ai conçu et développé le site
summary: "Le site d’une boutique de vêtements à Belfort, fait pendant mon stage de S4."
stack: [Next.js, React, TypeScript, Prisma, PostgreSQL, Supabase, NextAuth, Framer Motion]
features:
  - Les marques de la boutique, chacune avec sa page
  - Un journal (blog) et un bandeau pour annoncer un événement
  - Les derniers posts Instagram et les avis Google, mis à jour tout seuls
  - Un espace admin pour tout modifier sans moi
  - Le référencement sur Google (sitemap, métadonnées)
challenges:
  - challenge: Le gérant voulait modifier son site sans passer par moi.
    solution: Un espace admin sur un sous-domaine, protégé par mot de passe. Il y gère les marques, les articles et l’événement du moment.
  - challenge: L’accès à Instagram expire au bout de 60 jours, et le fil se serait vidé sans prévenir.
    solution: Une tâche lancée chaque nuit renouvelle l’accès avant la fin et garde les posts en base. Le site n’appelle pas Instagram à chaque visite.
  - challenge: Les photos prises au téléphone sont trop lourdes pour le web.
    solution: Elles sont compressées dans le navigateur avant l’envoi, puis stockées sur Supabase.
url: https://www.legacy-belfort.fr/
cover: ../../assets/projects/legacy.webp
coverAlt: Page d’accueil du site Legacy, avec une photo de la boutique et le logo au centre.
gallery:
  - image: ../../assets/projects/legacy-marques.png
    alt: La page des marques, avec les vêtements à gauche et les chaussures à droite.
  - image: ../../assets/projects/legacy-journal.png
    alt: Le journal de la boutique, avec les derniers articles et leurs photos.
  - image: ../../assets/projects/legacy-nous-trouver.png
    alt: La page Nous trouver, avec l’adresse, les horaires et la carte Google Maps.
order: 1
shape: garment
---

## Contexte

La boutique ne disposait pas de site. Ma mission était donc de le créer, du début jusqu’à la fin.

## Objectif

Un site qui ressemble à la boutique, visible sur Google, qui donne envie de venir.

## Ce que j’en retiens

Mon premier projet professionnel en entreprise, mené du début jusqu’à la fin. J’ai appris à choisir les technologies en fonction des besoins du client, et à gérer les demandes de mon tuteur, qui était aussi le client, pour livrer le produit qu’il voulait.
