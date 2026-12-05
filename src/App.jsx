import { useEffect, useState } from 'react';
import KpiCards from './components/KpiCards';
import AdminDashboard from './components/AdminDashboard';
import LogIn from './components/LogIn';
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

  // Efface le jeton du navigateur et remet l'ecran sur la page de connexion
  const seDeconnecter = () => {
    localStorage.removeItem('token');
    setUtilisateur(null);
    setOngletActif('utilisateur');
  };

  // Au premier chargement de la page, si un jeton existe deja dans localStorage,
  // on demande au serveur s'il est encore valide (route GET /auth/profile)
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
        // Si le jeton est expire ou invalide, on le supprime et on reste deconnecte
        localStorage.removeItem('token');
        setUtilisateur(null);
      } finally {
        setVerificationSession(false);
      }
    }

    verifierProfil();
  }, []);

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
