import { useEffect, useState } from 'react';
import KpiCards from './components/KpiCards';
import AdminDashboard from './components/AdminDashboard';
import LogIn from './components/LogIn';
import { requeteApi } from './services/api';
import './App.css';

function App() {
  const [ongletActif, setOngletActif] = useState('utilisateur');
  const [utilisateur, setUtilisateur] = useState(null);
  const [verificationSession, setVerificationSession] = useState(() =>
    Boolean(localStorage.getItem('token')),
  );

  // Deconnecte l'utilisateur et efface le jeton
  const seDeconnecter = () => {
    localStorage.removeItem('token');
    setUtilisateur(null);
    setOngletActif('utilisateur');
  };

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
  }, []);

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
            <h2>Statistiques globales (Couche Gold)</h2>
            <KpiCards />
            <div className="placeholder-chart-card">
              <h3>Tendances d&apos;utilisation</h3>
              <p>Visualisation des flux de vélos et des heures de pointe (Données agrégées Gold).</p>
            </div>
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
