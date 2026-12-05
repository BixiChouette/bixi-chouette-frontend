// Affichage des 3 indicateurs cles (KPI) depuis l'API Gold
export default function KpiCards({ stats, chargement }) {
  // Valeurs affichees par defaut quand ca charge ou s'il n'y a pas encore de donnees
  let totalFormate = '—';
  let dureeFormatee = 'Non disponible';
  let secteurFormate = 'Non disponible';

  if (chargement) {
    totalFormate = 'Chargement...';
    dureeFormatee = 'Chargement...';
    secteurFormate = 'Chargement...';
  } else if (stats) {
    if (stats.totalTrajets !== undefined) {
      totalFormate = Number(stats.totalTrajets).toLocaleString('fr-CA');
    }
    if (stats.dureeMoyenneMinutes !== null && stats.dureeMoyenneMinutes !== undefined) {
      dureeFormatee = `${stats.dureeMoyenneMinutes} min`;
    }
    if (stats.topArrondissement) {
      secteurFormate = stats.topArrondissement;
    }
  }

  return (
    <div className="kpi-container">
      <div className="kpi-card">
        <span className="kpi-icon">🚲</span>
        <div className="kpi-info">
          <p className="kpi-title">Total des trajets</p>
          <h3 className="kpi-value">{totalFormate}</h3>
        </div>
      </div>

      <div className="kpi-card">
        <span className="kpi-icon">⏱️</span>
        <div className="kpi-info">
          <p className="kpi-title">Durée moyenne</p>
          <h3 className="kpi-value">{dureeFormatee}</h3>
        </div>
      </div>

      <div className="kpi-card">
        <span className="kpi-icon">📍</span>
        <div className="kpi-info">
          <p className="kpi-title">Secteur le plus actif</p>
          <h3 className="kpi-value">{secteurFormate}</h3>
        </div>
      </div>
    </div>
  );
}
