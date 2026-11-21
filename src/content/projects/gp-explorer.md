---
title: GP Explorer
category: Réservation d’événements
context: Projet universitaire
period: "[DATES]"
team: "[N] étudiants"
role: "[TON RÔLE DANS L’ÉQUIPE]"
summary: "Un site pour trouver et réserver des événements, avec un espace admin pour les gérer. On l’a fait en équipe à l’IUT."
stack: [Vue.js, Vite, Node.js, Express, PostgreSQL]
features:
  - La liste des événements et la réservation
  - Un espace admin pour gérer les événements, les utilisateurs et les réservations
  - La connexion des utilisateurs
  - Impossible de réserver un événement qui est déjà complet
challenges:
  - challenge: Faire fonctionner ensemble le front, l’API et la base de données.
    solution: On a séparé le projet en trois parties, avec Vue.js pour le front, une API REST en Node.js et Express, et PostgreSQL pour les données.
  - challenge: Éviter qu’un événement soit réservé plus de fois qu’il n’a de places.
    solution: Les places restantes sont vérifiées côté serveur au moment de la réservation. Si l’événement est complet, l’API renvoie une erreur (409).
order: 2
shape: f1
---

## Contexte

Un projet d’équipe à l’IUT, du cahier des charges jusqu’au rendu final. On s’est réparti les tâches et on relisait le code des autres avant de le fusionner.

[À COMPLÉTER : le module, la durée du projet, comment l’équipe s’est organisée.]

## Mon rôle

[À COMPLÉTER : les parties dont tu t’es occupé.]
