import { useCallback, useEffect, useState } from 'react';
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

  // Vrai au demarrage s'il y a deja un jeton sauvegarde a verifier
  const [verificationSession, setVerificationSession] = useState(
    Boolean(localStorage.getItem('token')),
  );

  // Valeurs tapees dans les champs de filtres (avant de cliquer "Filtrer")
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Filtres reellement envoyes a l'API quand l'utilisateur clique "Filtrer" ou "Reinitialiser"
  const [filtresAppliques, setFiltresAppliques] = useState({
    startDate: '',
    endDate: '',
  });

  // Donnees recues de l'API Analytics (couche Gold)
  const [kpi, setKpi] = useState(null);
  const [graphiques, setGraphiques] = useState([]);
  const [derniereMajGold, setDerniereMajGold] = useState(null);
  const [chargementAnalytics, setChargementAnalytics] = useState(false);
  const [erreurAnalytics, setErreurAnalytics] = useState('');

  // Efface le jeton du navigateur, vide les donnees et renvoie vers la page de connexion
  const seDeconnecter = useCallback(() => {
    localStorage.removeItem('token');
    setUtilisateur(null);
    setKpi(null);
    setGraphiques([]);
    setDerniereMajGold(null);
    setErreurAnalytics('');
    setOngletActif('utilisateur');
  }, []);

  // Au premier chargement, si un jeton existe dans localStorage, on verifie avec GET /auth/profile s'il est encore bon
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      return;
    }

    requeteApi('/auth/profile')
      .then((profil) => setUtilisateur(profil))
      .catch(() => {
        localStorage.removeItem('token');
        setUtilisateur(null);
      })
      .finally(() => setVerificationSession(false));
  }, []);

  // Protection par role : un utilisateur normal (isAdmin = false) reste sur l'onglet utilisateur
  let ongletVisible = ongletActif;
  if (ongletActif === 'admin' && !utilisateur?.isAdmin) {
    ongletVisible = 'utilisateur';
  }

  // Charge les KPI et les graphiques Gold a l'ouverture du tableau utilisateur ou quand les filtres changent
  useEffect(() => {
    if (!utilisateur || ongletVisible !== 'utilisateur') return;

    async function chargerAnalytics() {
      setChargementAnalytics(true);
      setErreurAnalytics('');

      try {
        // On prepare les parametres de dates pour /kpi et /charts
        const params = new URLSearchParams();
        if (filtresAppliques.startDate) params.set('startDate', filtresAppliques.startDate);
        if (filtresAppliques.endDate) params.set('endDate', filtresAppliques.endDate);

        const qs = params.toString() ? `?${params.toString()}` : '';

        // On appelle d'abord les KPI, puis les graphiques
        const repKpi = await requeteApi(`/analytics/kpi${qs}`);
        const repCharts = await requeteApi(`/analytics/charts${qs}`);

        setKpi(repKpi);
        setGraphiques(repCharts?.data || []);
        setDerniereMajGold(repKpi?.updated_at || repCharts?.updated_at || null);
      } catch (err) {
        // Si requeteApi a supprime le jeton (erreur 401), on deconnecte l'ecran
        if (err.status === 401 || !localStorage.getItem('token')) {
          seDeconnecter();
          return;
        }
        setKpi(null);
        setGraphiques([]);
        setErreurAnalytics(err.message || 'Impossible de charger les statistiques Gold.');
      } finally {
        setChargementAnalytics(false);
      }
    }

    chargerAnalytics();
  }, [utilisateur, ongletVisible, filtresAppliques, seDeconnecter]);

  const appliquerFiltres = (e) => {
    e.preventDefault();
    if (startDate && endDate && startDate > endDate) {
      setErreurAnalytics('La date de début doit être avant la date de fin.');
      return;
    }
    setFiltresAppliques({ startDate, endDate });
  };

  const reinitialiserFiltres = () => {
    setStartDate('');
    setEndDate('');
    setFiltresAppliques({ startDate: '', endDate: '' });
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

            {/* Formulaire des filtres (plage de dates) */}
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
              onSessionExpiree={seDeconnecter}
            />
          </section>
        ) : (
          <section className="admin-section">
            <AdminDashboard onSessionExpiree={seDeconnecter} />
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
