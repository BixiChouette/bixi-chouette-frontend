import { useState } from 'react';
import { requeteApi } from '../services/api';
import './Login.css';

// Page de connexion de l'application BixiChouette
function LogIn({ onConnexionReussie }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [erreur, setErreur] = useState('');
  const [chargement, setChargement] = useState(false);

  // Quand on soumet le formulaire, on envoie email + mot de passe au serveur
  const gererSoumission = async (e) => {
    e.preventDefault();
    setErreur('');
    setChargement(true);

    try {
      const resultat = await requeteApi('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      if (!resultat?.access_token) {
        throw new Error('Jeton de connexion manquant dans la réponse du serveur.');
      }

      // On garde le jeton dans le navigateur pour les prochaines requetes
      localStorage.setItem('token', resultat.access_token);

      // On demande au serveur les infos du profil (surtout si la personne est admin)
      const profil = await requeteApi('/auth/profile');
      onConnexionReussie(profil);
    } catch (err) {
      localStorage.removeItem('token');
      setErreur(err.message || 'Impossible de se connecter.');
    } finally {
      setChargement(false);
    }
  };

  return (
    <div className="login-layout">
      <header className="navbar">
        <div className="logo-section">
          <h1>🚲 BixiChouette</h1>
          <span className="subtitle">Collecte &amp; Analyse des données BIXI Montréal</span>
        </div>
      </header>

      <main className="content-container">
        <section className="login-section">
          <h2>Connexion</h2>
          <form className="login-form" onSubmit={gererSoumission}>
            {erreur && <p className="login-error">{erreur}</p>}

            {/* Le backend demande un courriel et un mot de passe pour se connecter */}
            <label htmlFor="email">Courriel :</label>
            <input
              type="email"
              id="email"
              name="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <label htmlFor="password">Mot de passe :</label>
            <input
              type="password"
              id="password"
              name="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <button type="submit" disabled={chargement}>
              {chargement ? 'Connexion...' : 'Se connecter'}
            </button>
          </form>
        </section>
      </main>

      <footer className="footer">
        <p>Projet BixiChouette - Épreuve finale Collecte de Données - Automne 2026</p>
      </footer>
    </div>
  );
}

export default LogIn;
