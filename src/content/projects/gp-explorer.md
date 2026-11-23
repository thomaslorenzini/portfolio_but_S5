---
title: GP Explorer
category: Réservation d’événements
context: Projet universitaire
period: De la rentrée 2025 à mars 2026
team: 5 étudiants
role: Front et back, dont la carte interactive
summary: "Un site de réservation d’événements avec un espace admin, fait en équipe à l’IUT."
stack: [Vue.js, Vite, Node.js, Express, PostgreSQL]
features:
  - La liste des événements et la réservation
  - Un espace admin pour gérer les événements, les utilisateurs et les réservations
  - La connexion des utilisateurs
  - Une carte interactive
  - Impossible de réserver un événement qui est déjà complet
challenges:
  - challenge: Faire fonctionner ensemble le front, l’API et la base de données.
    solution: "Trois parties : Vue.js pour le front, une API REST Node.js / Express, PostgreSQL pour les données."
  - challenge: Éviter qu’un événement soit réservé plus de fois qu’il n’a de places.
    solution: Les places sont vérifiées côté serveur ; si c’est complet, l’API renvoie une erreur 409.
cover: ../../assets/projects/gp-explorer.webp
coverAlt: Page d’accueil du site GP Explorer, avec le titre de l’événement, ses dates et le compte à rebours avant la course.
gallery:
  - image: ../../assets/projects/gp-explorer-carte.webp
    alt: La carte interactive du circuit Bugatti, avec les parkings et les zones de camping.
  - image: ../../assets/projects/gp-explorer-billetterie.webp
    alt: La billetterie, avec le pass festival et les autres types de billets.
  - image: ../../assets/projects/gp-explorer-admin-carte.webp
    alt: L’espace admin, où l’on place les prestataires sur la carte et où l’on valide leurs demandes d’emplacement.
  - image: ../../assets/projects/gp-explorer-admin-stats.webp
    alt: Les statistiques de l’espace admin, avec les billets vendus et les prestataires les plus visités.
order: 2
shape: f1
---

## Contexte

Une SAÉ de 2e année, à cinq, de la rentrée à mars. Organisation sur Trello, tâches réparties à égalité, code relu avant chaque fusion.

## Mon rôle

Le front et le back, et surtout la carte interactive.
