---
title: GP Explorer
category: Billetterie et plan du circuit
context: Projet universitaire
period: Septembre 2025 à avril 2026
team: 5 étudiants
role: Un peu de tout, et la carte interactive à moi seul
summary: "Le site d’un grand prix automobile inspiré du GP Explorer : billets, prestataires et carte du circuit. Fait à cinq à l’IUT."
stack: [Vue.js, Vite, Pinia, Leaflet, Node.js, Express, Sequelize, PostgreSQL]
features:
  - La billetterie et la boutique, avec un panier
  - Une carte du circuit avec les stands, les parkings et le camping
  - Un espace prestataire pour demander un emplacement sur la carte
  - Un espace admin pour les emplacements, les utilisateurs, les commandes et les statistiques
  - Le site en français, en anglais et en espagnol
challenges:
  - challenge: Sur la carte, on pouvait dézoomer et se perdre loin du circuit.
    solution: La carte Leaflet est bloquée sur la zone du circuit, avec un zoom minimum.
  - challenge: L’admin choisissait le mot de passe des prestataires, ce qui n’est pas sûr.
    solution: L’admin crée un lien d’invitation, et le prestataire choisit lui-même son mot de passe.
  - challenge: Ne pas vendre plus de billets qu’il n’y en a.
    solution: "Les billets du panier sont bloqués 15 minutes et le stock est vérifié côté serveur. S’il n’y en a plus, l’API renvoie une erreur 409."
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

Une SAÉ de 2e année, à cinq, de septembre à avril. Le sujet : imaginer le site qui servirait à gérer un grand prix, en prenant pour exemple le GP Explorer de Squeezie, sur le circuit Bugatti du Mans.
Tâches réparties sur Trello, code relu avant chaque fusion.

## Mon rôle

J’ai travaillé un peu sur tout le site, front et back : l’espace admin, la boutique reliée à l’API, les comptes des prestataires…
La carte interactive, je l’ai faite seul, de la première ébauche aux emplacements des prestataires.
