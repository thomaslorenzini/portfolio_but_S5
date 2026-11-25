---
title: "Frameless Portals : d’une vidéo de démo à un vrai mod Minecraft"
date: 2026-11-24
summary: "J’ai posté une démo de portails sans écran de chargement, elle a atteint 900 000 vues. Je l’ai donc transformée en mod."
tags: [minecraft, java, modding]
cover: ../../assets/blog/frameless-portals/bulle-nether.webp
coverAlt: "Une bulle ouverte au milieu d’une prairie de l’Overworld, à travers laquelle on voit une forêt du Nether."
draft: false
---

<!--
Mise en forme : <mark>texte</mark> surligne en jaune, une ligne commençant par > fait une citation,
une ligne en *italique* juste sous une image devient sa légende.
-->

Dans Minecraft, le passage d’un portail du Nether se déroule toujours de la même façon : un cadre en obsidienne, des particules
violettes, puis un écran de chargement. J’ai voulu faire l’inverse. <mark>Un portail sans cadre, à travers lequel on
voit l’autre dimension, et dans lequel on entre sans que le jeu s’arrête.</mark>

Le mod s’appelle **Frameless Portals**. Au début, le projet s’appelait Seamless Portal.

## Au départ, une simple démo

Je n’avais pas prévu de sortir un mod. J’avais une première version qui fonctionnait en partie, j’en ai fait une vidéo
et je l’ai postée le 16 novembre 2026 sur [TikTok](https://www.tiktok.com/@/video/7708546318834175264) et sur
[X](https://x.com/i/status/2122127089058840809).

Les deux posts ont fait environ <mark>900 000 vues au total</mark>. Dans les commentaires, une question revenait
constamment :

> « Quand est-ce que ça sort ? »

J’ai donc repris le projet pour en faire une version aboutie. La première bêta publique, la 0.9.0, est sortie
sur CurseForge. Depuis, j’en suis à la 0.13.0, et le mod est toujours en bêta.

## Le principe de fonctionnement

Le portail est une **bulle** posée dans le monde. De loin, elle est fermée. Quand on s’approche, elle se déforme
avec un effet de glitch, puis elle s’ouvre.

L’idée principale, c’est que <mark>les deux mondes sont chargés en même temps</mark>, avec leurs chunks et leurs
entités. Le jeu dessine l’autre monde seulement à l’intérieur de la bulle. Quand on la traverse, il change simplement
le monde affiché. Il n’y a rien à recharger, donc pas d’écran de chargement.

![Depuis une forêt du Nether, une bulle ouverte montre la prairie de l’Overworld et un village au loin.](../../assets/blog/frameless-portals/vue-du-nether.webp)

*Le même portail vu depuis le Nether : la prairie et le village sont toujours là, derrière la bulle.*

Tout ce qui est près du portail peut passer : les mobs, les objets, les flèches, les bateaux, les wagonnets. On peut
même frapper un zombie qui est de l’autre côté.

## Ce qui a été difficile

- **Les autres mods.** Beaucoup de joueurs utilisent Sodium pour avoir plus de FPS. Sodium remplace le rendu de
  Minecraft, donc mon rendu ne fonctionnait plus avec lui. J’ai dû modifier le code de Sodium au lancement du jeu (avec des
  mixins) pour qu’il dessine aussi l’autre monde.
- **Deux loaders.** Le mod est sorti pour NeoForge, et des joueurs ont demandé Fabric. J’ai séparé le code commun
  du code propre à chaque loader, pour qu’un seul projet produise les deux versions.
- **Le multijoueur.** Quand un joueur ouvre une bulle, elle doit s’ouvrir pour tous les joueurs à côté. Et un joueur
  qui traverse ne doit pas disparaître pour les autres.
- **Tester.** Vérifier à la main que tout fonctionne correctement prend beaucoup de temps. J’ai écrit des
  <mark>tests automatiques qui lancent le jeu</mark>, créent un monde, font traverser le joueur et des entités, puis
  écrivent le résultat dans un rapport.

![Un portail violet en spirale posé contre un mur en bois, avec le message « Found it. Reaching the other side… ».](../../assets/blog/frameless-portals/portail-attente.jpg)

*L’écran d’attente, affiché le temps que le portail s’ouvre.*

## Les idées viennent des joueurs

J’ai gardé une liste des idées laissées en commentaire sous la vidéo TikTok. Certaines sont déjà dans le mod :
le support de Sodium et de Fabric, et les **portails au sol et au plafond**, sortis dans la 0.13.0. Il suffit d’ouvrir
un passage dans le sol pour tomber dans le Nether.

![Vue plongeante sur des trous dans le sable, entourés d’un contour lumineux, qui s’emboîtent les uns dans les autres.](../../assets/blog/frameless-portals/trous-sol.jpg)

*Deux portails reliés dans le même monde, comme dans le jeu Portal : on peut tomber à l’infini.*

D’autres attendent encore. La plus demandée, c’est la compatibilité avec le mod Create Aeronautics.

## Ce que j’en retiens

Ce projet m’a surtout apporté des connaissances. Avant lui, je n’avais jamais fait de mod Minecraft. J’ai appris à :

- <mark>créer un mod</mark> pour NeoForge et pour Fabric ;
- écrire des **shaders** avec le langage de shaders de Minecraft (GLSL) ;
- gérer le **client et le serveur** : ce que chacun calcule, et ce qu’ils s’envoient ;
- modifier le code du jeu et d’autres mods avec des **mixins** ;
- tester automatiquement un jeu, et publier des versions pour de vrais joueurs.

Le mod est disponible sur [CurseForge](https://www.curseforge.com/minecraft/mc-mods/frameless-portals).
