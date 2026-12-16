# Frontend Bixi Chouette

Interface React/Vite pour consulter et administrer les données BIXI Montréal collectées par le backend Bixi Chouette.

## Fonctionnalités

- Connexion utilisateur avec courriel et mot de passe
- Conservation du jeton JWT dans `localStorage`
- Vérification automatique de la session au chargement
- Tableau de bord utilisateur selon le rôle `user`
- Tableau de bord administrateur selon le rôle `admin`
- Indicateurs KPI et graphiques Chart.js
- Filtrage des données par plage de dates
- Tableau paginé des observations Silver
- Déconnexion et gestion des sessions expirées
- Déclenchement du pipeline ETL Python depuis l'interface administrateur
- Suivi de l'exécution du pipeline et affichage de son résultat

## Technologies

- React 19
- Vite 8
- JavaScript JSX
- Chart.js 4
- Jest
- ESLint

## Prérequis

- Node.js 20 ou une version ultérieure
- npm
- Une instance du backend Bixi Chouette disponible

## Installation

À partir du dossier `bixi-chouette-frontend` :

```bash
npm install
```

## Configuration

Un fichier d'exemple est fourni sous le nom [`.env.exemple`](.env.exemple).

Sous Windows PowerShell :

```powershell
Copy-Item .env.exemple .env
```

Sous Linux/macOS :

```bash
cp .env.exemple .env
```

Variables disponibles :

| Variable | Description | Exemple |
|---|---|---|
| `VITE_API_URL` | URL de base du backend NestJS | `http://localhost:3000/api/v1` |
| `VITE_API_URL_ETL` | URL optionnelle du serveur dédié au pipeline ETL | `https://example.trycloudflare.com` |

Si `VITE_API_URL` n'est pas définie, le frontend utilise par défaut :

```text
http://localhost:3000/api/v1
```

Si `VITE_API_URL_ETL` n'est pas définie, le frontend utilise `VITE_API_URL`, puis l'adresse locale par défaut pour lancer le pipeline.

## Démarrage

Serveur de développement :

```bash
npm run dev
```

Par défaut, l'application est disponible à l'adresse :

```text
http://localhost:5173
```

Assurez-vous que `VITE_API_URL` pointe vers une API backend accessible, avec son préfixe `/api/v1`.

## Commandes disponibles

```bash
npm run dev       # Démarrer le serveur de développement
npm run build     # Générer la version de production
npm run preview   # Prévisualiser la version de production
npm run lint      # Vérifier le code avec ESLint
npm run test      # Exécuter les tests Jest avec couverture
```

## Utilisation

### Connexion

Sur la page de connexion, l'utilisateur saisit son courriel et son mot de passe.

Le frontend appelle successivement :

- `POST /auth/login`
- `GET /auth/profile`

Le jeton de réponse est enregistré dans `localStorage` puis envoyé dans l'en-tête `Authorization: Bearer <jeton>` pour les requêtes suivantes.

### Tableau utilisateur

Les utilisateurs connectés peuvent :

- consulter les KPI Gold ;
- afficher les graphiques Gold ;
- filtrer les statistiques et les observations par date ;
- consulter un tableau paginé des trajets Silver ;
- se déconnecter.

Les données sont chargées principalement depuis :

- `GET /analytics/kpi`
- `GET /analytics/charts`
- `GET /observations`

### Tableau administrateur

Le tableau administrateur n'est visible que si le profil retourné contient `isAdmin: true`.

Il permet de :

- vérifier l'état de MongoDB ;
- consulter le nombre de documents Bronze ;
- consulter la dernière exécution du pipeline ;
- lire les derniers journaux d'erreur ;
- lancer le pipeline ETL ;
- suivre le passage de l'exécution à l'état `success` ou `failed`.

Les routes utilisées sont :

- `GET /admin/health`
- `POST /admin/pipeline/run`
- `GET /admin/pipeline/runs/:id`

## Communication avec le backend

Les appels principaux passent par [`src/services/api.js`](src/services/api.js).

Ce module :

- construit l'URL avec `VITE_API_URL` ;
- ajoute automatiquement le jeton JWT ;
- lit les erreurs JSON retournées par NestJS ;
- supprime le jeton lors d'une erreur d'authentification ;
- déclenche une déconnexion côté interface lorsque la session expire.

Le pipeline utilise [`src/services/etl.js`](src/services/etl.js), qui peut appeler `VITE_API_URL_ETL` séparément du reste de l'API.

## Build de production

Générer les fichiers statiques :

```bash
npm run build
```

La sortie est créée dans le dossier `dist/`.

Prévisualiser localement cette sortie :

```bash
npm run preview
```

Sur Render, l'application peut être déployée comme service statique ou comme application web Node selon la configuration du service.

## Tests

Exécuter les tests Jest avec rapport de couverture :

```bash
npm run test
```

Le rapport est généré dans le dossier `coverage/`.

## Structure du projet

```text
public/
  favicon.svg
  icons.svg
src/
  App.jsx                 Assemblage principal de l'application
  App.css                 Styles principaux
  index.css               Styles globaux
  main.jsx                Point d'entrée React
  components/
    AdminDashboard.jsx    Tableau d'administration
    GraphiqueChart.jsx    Graphiques Chart.js
    KpiCards.jsx          Cartes KPI
    LogIn.jsx             Page de connexion
    TableauObservations.jsx
                          Tableau paginé des observations
  services/
    api.js                Appels REST vers le backend
    etl.js                Appel dédié au pipeline ETL
  assets/
```
