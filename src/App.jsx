import { useCallback, useEffect, useState } from 'react';
import KpiCards from './components/KpiCards';
import AdminDashboard from './components/AdminDashboard';
import LogIn from './components/LogIn';
import GraphiqueChart from './components/GraphiqueChart';
import TableauObservations from './components/TableauObservations';
import { requeteApi } from './services/api';
import './App.css';

function App() {
  const [ongletActif, setOngletActif] = useState('utilisateur');
  const [utilisateur, setUtilisateur] = useState(null);
  const [verificationSession, setVerificationSession] = useState(() =>
    Boolean(localStorage.getItem('token')),
  );

  // Etats des filtres du tableau de bord utilisateur
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [category, setCategory] = useState('');
  const [filtresAppliques, setFiltresAppliques] = useState({
    startDate: '',
    endDate: '',
    category: '',
  });

  // Etats des donnees Analytics (couche Gold)
  const [kpi, setKpi] = useState(null);
  const [graphiques, setGraphiques] = useState([]);
  const [derniereMajGold, setDerniereMajGold] = useState(null);
  const [chargementAnalytics, setChargementAnalytics] = useState(false);
  const [erreurAnalytics, setErreurAnalytics] = useState('');

  // Deconnecte l'utilisateur et efface le jeton
  const seDeconnecter = useCallback(() => {
    localStorage.removeItem('token');
    setUtilisateur(null);
    setKpi(null);
    setGraphiques([]);
    setOngletActif('utilisateur');
  }, []);

  // Quand la page charge, si on a deja un jeton, on verifie s'il est encore bon
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      return;
    }

    async function verifierProfil() {
      try {
        const profil = await requeteApi('/auth/profile', {}, seDeconnecter);
        setUtilisateur(profil);
      } catch {
        localStorage.removeItem('token');
        setUtilisateur(null);
      } finally {
        setVerificationSession(false);
      }
    }

    verifierProfil();
  }, [seDeconnecter]);

  // Charge les KPI et les graphiques Chart.js depuis le backend quand on est connecte
  useEffect(() => {
    if (!utilisateur) {
      return;
    }

    let annule = false;

    async function chargerAnalytics() {
      setChargementAnalytics(true);
      setErreurAnalytics('');

      try {
        const paramsKpi = new URLSearchParams();
        if (filtresAppliques.startDate) paramsKpi.set('startDate', filtresAppliques.startDate);
        if (filtresAppliques.endDate) paramsKpi.set('endDate', filtresAppliques.endDate);

        const paramsCharts = new URLSearchParams(paramsKpi);
        if (filtresAppliques.category) paramsCharts.set('category', filtresAppliques.category);

        const qsKpi = paramsKpi.toString() ? `?${paramsKpi.toString()}` : '';
        const qsCharts = paramsCharts.toString() ? `?${paramsCharts.toString()}` : '';

        const [repKpi, repCharts] = await Promise.all([
          requeteApi(`/analytics/kpi${qsKpi}`, {}, seDeconnecter),
          requeteApi(`/analytics/charts${qsCharts}`, {}, seDeconnecter),
        ]);

        if (annule) return;

        setKpi(repKpi);
        setGraphiques(repCharts?.data || []);
        setDerniereMajGold(repKpi?.updated_at || repCharts?.updated_at || null);
      } catch (err) {
        if (annule) return;
        setErreurAnalytics(err.message || 'Impossible de charger les statistiques Gold.');
      } finally {
        if (!annule) {
          setChargementAnalytics(false);
        }
      }
    }

    chargerAnalytics();

    return () => {
      annule = true;
    };
  }, [utilisateur, filtresAppliques, seDeconnecter]);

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

  if (verificationSession) {
    return (
      <div className="app-layout">
        <main className="content-container">
          <p>Vérification de la session en cours...</p>
        </main>
      </div>
    );
  }

  // Si personne n'est connecte, on montre seulement la page de connexion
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

  // Un utilisateur normal ne doit jamais voir l'onglet admin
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
          <span className="user-badge">{utilisateur.email}</span>
          <button
            className={ongletVisible === 'utilisateur' ? 'tab-btn active' : 'tab-btn'}
            onClick={() => setOngletActif('utilisateur')}
          >
            Tableau de Bord Utilisateur
          </button>

          {utilisateur.isAdmin && (
            <button
              className={ongletVisible === 'admin' ? 'tab-btn active' : 'tab-btn'}
              onClick={() => setOngletActif('admin')}
            >
              Tableau de Bord Admin
            </button>
          )}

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

            <TableauObservations
              key={`${filtresAppliques.startDate}-${filtresAppliques.endDate}`}
              startDate={filtresAppliques.startDate}
              endDate={filtresAppliques.endDate}
              onJetonExpire={seDeconnecter}
            />
          </section>
        ) : (
          <section className="admin-section">
            <AdminDashboard
              onJetonExpire={seDeconnecter}
              nbGraphiquesGold={graphiques.length}
            />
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
