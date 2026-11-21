---
title: GP Explorer
category: Plateforme de réservation d’événements
context: Projet universitaire
period: "[DATES]"
team: "[N] étudiants"
role: "[TON RÔLE DANS L’ÉQUIPE]"
summary: "Une plateforme pour découvrir et réserver des événements, avec un back-office pour gérer événements, utilisateurs et réservations."
stack: [Vue.js, Vite, Node.js, Express, PostgreSQL]
features:
  - Découverte et réservation d’événements
  - Back-office pour gérer les événements, les utilisateurs et les réservations
  - Authentification
  - Réservations qui ne dépassent jamais la capacité d’un événement
challenges:
  - challenge: Faire tenir ensemble une SPA, une API et une base relationnelle.
    solution: Vue.js côté client, une API REST en Node.js et Express, PostgreSQL derrière.
  - challenge: Empêcher qu’un événement soit réservé au-delà de sa capacité.
    solution: La vérification de capacité se fait côté serveur, au moment de la réservation ; l’API répond « complet » (409) si la dernière place vient de partir.
order: 2
shape: f1
---

## Contexte

Un projet d’école mené en équipe, du cahier des charges au rendu final : répartition des tâches, relectures de code, compromis.

[À COMPLÉTER : le module, la durée, la façon dont l’équipe s’est organisée.]

## Objectif

Permettre de **découvrir et réserver des événements** en ligne, et donner aux organisateurs un **back-office** pour tout gérer.

## Mon rôle

[À COMPLÉTER : les parties que tu as prises en charge.]
