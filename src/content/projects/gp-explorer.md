---
title: GP Explorer
category: Réservation d’événements
context: Projet universitaire
period: De la rentrée 2025 à mars 2026
team: 5 étudiants
role: Front et back, dont la carte interactive
summary: "Un site pour trouver et réserver des événements, avec un espace admin pour les gérer. On l’a fait en équipe à l’IUT."
stack: [Vue.js, Vite, Node.js, Express, PostgreSQL]
features:
  - La liste des événements et la réservation
  - Un espace admin pour gérer les événements, les utilisateurs et les réservations
  - La connexion des utilisateurs
  - Une carte interactive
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

Une SAÉ de 2e année à l’IUT, faite à cinq de la rentrée jusqu’à mars. On est partis du cahier des charges jusqu’au rendu final. On s’organisait sur Trello, en se répartissant les tâches de façon égale, et on relisait le code des autres avant de le fusionner.

## Mon rôle

J’ai travaillé sur le front et sur le back. Je me suis notamment occupé de la carte interactive.
