import { useEffect, useState } from 'react';
import KpiCards from './components/KpiCards';
import AdminDashboard from './components/AdminDashboard';
import LogIn from './components/LogIn';
import GraphiqueChart from './components/GraphiqueChart';
import TableauObservations from './components/TableauObservations';
import { requeteApi } from './services/api';
import './App.css';

function App() {
  // Garde en memoire quel onglet est ouvert ("utilisateur" ou "admin")
  const [ongletActif, setOngletActif] = useState('utilisateur');

  // Contient les infos de la personne connectee (email, isAdmin...) ou null si deconnectee
  const [utilisateur, setUtilisateur] = useState(null);

  // Vrai au demarrage seulement s'il y a deja un jeton sauvegarde a verifier
  const [verificationSession, setVerificationSession] = useState(() =>
    Boolean(localStorage.getItem('token')),
  );

  // Valeurs tapees dans les champs de filtres (avant de cliquer "Filtrer")
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [category, setCategory] = useState('');

  // Filtres reellement envoyes a l'API quand l'utilisateur clique "Filtrer" ou "Reinitialiser"
  const [filtresAppliques, setFiltresAppliques] = useState({
    startDate: '',
    endDate: '',
    category: '',
  });

  // Donnees recues de l'API Analytics (couche Gold)
  const [kpi, setKpi] = useState(null);
  const [graphiques, setGraphiques] = useState([]);
  const [derniereMajGold, setDerniereMajGold] = useState(null);
  const [chargementAnalytics, setChargementAnalytics] = useState(false);
  const [erreurAnalytics, setErreurAnalytics] = useState('');

  // Efface le jeton du navigateur, vide les donnees et renvoie vers la page de connexion
  const seDeconnecter = () => {
    localStorage.removeItem('token');
    setUtilisateur(null);
    setKpi(null);
    setGraphiques([]);
    setOngletActif('utilisateur');
  };

  // Au premier chargement de la page :
  // 1. On ecoute si api.js signale un jeton expire ("jeton-expire")
  // 2. S'il y a deja un jeton dans localStorage, on verifie avec GET /auth/profile s'il est encore bon
  useEffect(() => {
    window.addEventListener('jeton-expire', seDeconnecter);

    const token = localStorage.getItem('token');
    if (token) {
      requeteApi('/auth/profile')
        .then((profil) => setUtilisateur(profil))
        .catch(() => {
          localStorage.removeItem('token');
          setUtilisateur(null);
        })
        .finally(() => setVerificationSession(false));
    }

    // Nettoyage de l'ecouteur quand le composant disparait
    return () => {
      window.removeEventListener('jeton-expire', seDeconnecter);
    };
  }, []);

  // Charge les KPI et les graphiques Gold des que l'utilisateur est connecte ou change les filtres
  useEffect(() => {
    if (!utilisateur) return;

    let annule = false;

    async function chargerAnalytics() {
      setChargementAnalytics(true);
      setErreurAnalytics('');

      try {
        // On prepare les parametres d'URL pour /kpi et /charts
        const paramsKpi = new URLSearchParams();
        if (filtresAppliques.startDate) paramsKpi.set('startDate', filtresAppliques.startDate);
        if (filtresAppliques.endDate) paramsKpi.set('endDate', filtresAppliques.endDate);

        const paramsCharts = new URLSearchParams(paramsKpi);
        if (filtresAppliques.category) paramsCharts.set('category', filtresAppliques.category);

        const qsKpi = paramsKpi.toString() ? `?${paramsKpi.toString()}` : '';
        const qsCharts = paramsCharts.toString() ? `?${paramsCharts.toString()}` : '';

        // On appelle /analytics/kpi et /analytics/charts en meme temps pour aller plus vite
        const [repKpi, repCharts] = await Promise.all([
          requeteApi(`/analytics/kpi${qsKpi}`),
          requeteApi(`/analytics/charts${qsCharts}`),
        ]);

        if (annule) return;
        setKpi(repKpi);
        setGraphiques(repCharts?.data || []);
        setDerniereMajGold(repKpi?.updated_at || repCharts?.updated_at || null);
      } catch (err) {
        if (!annule) {
          setErreurAnalytics(err.message || 'Impossible de charger les statistiques Gold.');
        }
      } finally {
        if (!annule) setChargementAnalytics(false);
      }
    }

    chargerAnalytics();
    return () => {
      annule = true;
    };
  }, [utilisateur, filtresAppliques]);

  const appliquerFiltres = (e) => {
    e.preventDefault();
    setFiltresAppliques({ startDate, endDate, category });
  };

  const reinitialiserFiltres = () => {
    setStartDate('');
    setEndDate('');
    setCategory('');
    setFiltresAppliques({ startDate: '', endDate: '', category: '' });
  };

  // Pendant qu'on verifie le jeton au demarrage, on affiche un court message d'attente
  if (verificationSession) {
    return (
      <div className="app-layout">
        <main className="content-container">
          <p>Vérification de la session en cours...</p>
        </main>
      </div>
    );
  }

  // Protection principale : si personne n'est connecte, on affiche uniquement la page LogIn
  if (!utilisateur) {
    return (
      <LogIn
        onConnexionReussie={(profil) => {
          setUtilisateur(profil);
          setOngletActif('utilisateur');
        }}
      />
    );
  }

  // Protection par role : meme si l'etat etait sur "admin", un utilisateur normal (isAdmin = false)
  // est toujours force sur l'onglet "utilisateur"
  const ongletVisible =
    ongletActif === 'admin' && !utilisateur.isAdmin ? 'utilisateur' : ongletActif;

  return (
    <div className="app-layout">
      <header className="navbar">
        <div className="logo-section">
          <h1>🚲 BixiChouette</h1>
          <span className="subtitle">Collecte &amp; Analyse des données BIXI Montréal</span>
        </div>
        <nav className="nav-tabs">
          {/* Affiche le courriel de la personne connectee */}
          <span className="user-badge">{utilisateur.email}</span>
          <button
            className={ongletVisible === 'utilisateur' ? 'tab-btn active' : 'tab-btn'}
            onClick={() => setOngletActif('utilisateur')}
          >
            Tableau de Bord Utilisateur
          </button>

          {/* Le bouton Admin apparait seulement si l'utilisateur a isAdmin === true */}
          {utilisateur.isAdmin && (
            <button
              className={ongletVisible === 'admin' ? 'tab-btn active' : 'tab-btn'}
              onClick={() => setOngletActif('admin')}
            >
              Tableau de Bord Admin
            </button>
          )}

          {/* Bouton pour se deconnecter a tout moment */}
          <button className="logout-btn" onClick={seDeconnecter}>
            Déconnexion
          </button>
        </nav>
      </header>

      <main className="content-container">
        {ongletVisible === 'utilisateur' ? (
          <section className="user-section">
            <div className="section-header">
              <h2>Statistiques globales (Couche Gold)</h2>
              <span className="maj-gold">
                Dernière MAJ Gold :{' '}
                {derniereMajGold
                  ? new Date(derniereMajGold).toLocaleString('fr-CA')
                  : 'Non disponible'}
              </span>
            </div>

            {/* Formulaire des filtres (plage de dates + categorie de graphique) */}
            <form className="filtres-bar" onSubmit={appliquerFiltres}>
              <div className="filtre-champ">
                <label htmlFor="startDate">Date début</label>
                <input
                  id="startDate"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div className="filtre-champ">
                <label htmlFor="endDate">Date fin</label>
                <input
                  id="endDate"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
              <div className="filtre-champ">
                <label htmlFor="category">Catégorie</label>
                <select
                  id="category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="">Toutes les catégories</option>
                  <option value="top_arrondissements">Top arrondissements (Q1)</option>
                  <option value="utilisation_par_heure">Utilisation par heure (Q2)</option>
                  <option value="top_destinations">Top destinations (Q3)</option>
                  <option value="utilisation_par_mois">Utilisation par mois (Q4)</option>
                </select>
              </div>
              <div className="filtres-actions">
                <button type="submit" className="btn-filtre">
                  Filtrer
                </button>
                <button
                  type="button"
                  className="tab-btn"
                  onClick={reinitialiserFiltres}
                >
                  Réinitialiser
                </button>
              </div>
            </form>

            {erreurAnalytics && <p className="erreur-bandeau">{erreurAnalytics}</p>}

            <KpiCards stats={kpi} chargement={chargementAnalytics} />

            {/* Affichage des graphiques Chart.js selon l'etat (chargement, vide ou donnees recues) */}
            {chargementAnalytics ? (
              <div className="chart-card">
                <p className="etat-info">Chargement des graphiques...</p>
              </div>
            ) : graphiques.length === 0 ? (
              <div className="chart-card">
                <p className="etat-vide">
                  Aucun graphique disponible dans la couche Gold pour ces filtres.
                </p>
              </div>
            ) : (
              <div className="charts-grid">
                {graphiques.map((g) => (
                  <GraphiqueChart
                    key={g.category}
                    titre={g.title}
                    type={g.type}
                    labels={g.labels}
                    datasets={g.datasets}
                  />
                ))}
              </div>
            )}

            {/* Tableau pagine des trajets nettoyes (la cle remet la page a 1 quand les dates changent) */}
            <TableauObservations
              key={`${filtresAppliques.startDate}-${filtresAppliques.endDate}`}
              startDate={filtresAppliques.startDate}
              endDate={filtresAppliques.endDate}
            />
          </section>
        ) : (
          <section className="admin-section">
            <AdminDashboard />
          </section>
        )}
      </main>

      <footer className="footer">
        <p>Projet BixiChouette - Épreuve finale Collecte de Données - Automne 2026</p>
      </footer>
    </div>
  );
}

export default App;
