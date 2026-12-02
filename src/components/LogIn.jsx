import './Login.css';

// Page de connexion de l'application BixiChouette
function LogIn() {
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
          <form className="login-form">
            {/* Le backend demande un courriel et un mot de passe pour se connecter */}
            <label htmlFor="email">Courriel :</label>
            <input type="email" id="email" name="email" required />
            <label htmlFor="password">Mot de passe :</label>
            <input type="password" id="password" name="password" required />
            <button type="submit">Se connecter</button>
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
