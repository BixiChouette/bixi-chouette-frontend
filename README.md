# Frontend Bixi Chouette

Interface React développée avec Vite pour présenter les données collectées et analysées dans le cadre du projet Bixi Chouette.

## Fonctionnalités

- Tableau de bord utilisateur avec indicateurs clés (KPI)
- Affichage des statistiques sur les trajets BIXI
- Tableau de bord administrateur
- Interface responsive
- Lancement du pipeline ETL

## Prérequis

- Node.js 20 ou une version ultérieure
- npm

## Installation

Installez les dépendances :

```bash
npm install
```

## Démarrage

Lancez le serveur de développement :

```bash
npm run dev
```

L'application est généralement disponible à l'adresse `http://localhost:5173`.

## Commandes disponibles

```bash
npm run dev       # Démarrer le serveur de développement
npm run build     # Créer la version de production
npm run preview   # Prévisualiser la version de production
npm run lint      # Vérifier le code avec ESLint
npm run test      # Exécuter les tests avec Jest
```

## Configuration

Un fichier `.env.exemple` est fourni :

```text
API_URL=localhost:3000
```

## Structure du projet

```text
public/               Ressources publiques
src/
  assets/             Images et ressources graphiques
  components/
    KpiCards.jsx      Cartes des indicateurs clés
    AdminDashboard.jsx Panneau d'administration
  App.jsx             Composant principal
  App.css             Styles principaux
  index.css           Styles globaux
  main.jsx            Point d'entrée React
```

## Technologies

- React 19
- Vite
- JavaScript JSX
- ESLint
- Jest
