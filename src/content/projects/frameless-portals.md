---
title: Frameless Portals
category: Mod Minecraft
context: Projet personnel
period: 2026, toujours en bêta
team: Seul
role: Tout, du rendu aux sorties sur CurseForge
summary: "Un mod Minecraft : des portails sans cadre, à travers lesquels on voit l’autre dimension, et sans écran de chargement."
stack: [Java, NeoForge, Fabric, GLSL, Mixins]
features:
  - Des portails en forme de bulle, qui s’ouvrent quand on s’approche
  - On voit l’autre dimension à travers, et on la traverse sans écran de chargement
  - Les mobs, les objets, les flèches, les bateaux et les wagonnets passent aussi
  - Des portails au sol et au plafond, depuis la 0.13.0
  - Marche en multijoueur, avec NeoForge, Fabric et Sodium
challenges:
  - challenge: Sodium remplace le rendu de Minecraft, donc mon rendu ne fonctionnait plus avec lui.
    solution: J’ai modifié le code de Sodium au lancement du jeu, avec des mixins, pour qu’il dessine aussi l’autre monde.
  - challenge: Des joueurs voulaient une version Fabric en plus de NeoForge.
    solution: J’ai séparé le code commun du code propre à chaque loader. Un seul projet produit les deux versions.
  - challenge: Tout vérifier à la main prenait beaucoup de temps.
    solution: Des tests automatiques qui lancent le jeu, font traverser le joueur et des entités, puis écrivent un rapport.
url: https://www.curseforge.com/minecraft/mc-mods/frameless-portals
urlLabel: Voir sur CurseForge
cover: ../../assets/blog/frameless-portals/bulle-nether.webp
coverAlt: Une bulle ouverte au milieu d’une prairie de l’Overworld, à travers laquelle on voit une forêt du Nether.
gallery:
  - image: ../../assets/blog/frameless-portals/vue-du-nether.webp
    alt: Le même portail vu depuis le Nether, avec la prairie et un village au loin derrière la bulle.
  - image: ../../assets/blog/frameless-portals/portail-attente.jpg
    alt: L’écran d’attente, un portail violet en spirale affiché le temps que le portail s’ouvre.
  - image: ../../assets/blog/frameless-portals/trous-sol.jpg
    alt: Deux portails au sol reliés dans le même monde, où l’on peut tomber à l’infini.
order: 3
shape: pickaxe
---

## Contexte

J’ai posté une démo le 16 novembre 2026 sur [TikTok](https://www.tiktok.com/@/video/7708546318834175264)
et sur [X](https://x.com/i/status/2122127089058840809). Environ 900 000 vues au total, et une question qui revenait
constamment dans les commentaires : « Quand est-ce que ça sort ? » J’en ai donc fait un vrai mod.

## Résultat

En bêta publique sur CurseForge (le principal site de téléchargement de mods Minecraft) depuis la 0.9.0, aujourd’hui en 0.13.0. Plusieurs idées viennent des commentaires des joueurs.

## Ce que j’en retiens

C’était mon premier mod. J’ai appris à écrire des shaders, à gérer le client et le serveur, à utiliser les mixins et à publier pour de vrais joueurs.
Toute l’histoire est dans [l’article du blog](/blog/frameless-portals).
