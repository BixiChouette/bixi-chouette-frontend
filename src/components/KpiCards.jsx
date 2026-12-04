// Affichage des 3 indicateurs cles (KPI) depuis l'API Gold
export default function KpiCards({ stats, chargement }) {
  const totalFormate = chargement
    ? 'Chargement...'
    : stats && stats.totalTrajets !== undefined
      ? Number(stats.totalTrajets).toLocaleString('fr-CA')
      : '—';

  const dureeFormatee = chargement
    ? 'Chargement...'
    : stats && stats.dureeMoyenneMinutes !== null && stats.dureeMoyenneMinutes !== undefined
      ? `${stats.dureeMoyenneMinutes} min`
      : 'Non disponible';

  const secteurFormate = chargement
    ? 'Chargement...'
    : stats?.topArrondissement || 'Non disponible';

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
