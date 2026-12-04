import { useEffect, useState } from 'react';
import GraphiqueChart from './GraphiqueChart';
import { requeteApi } from '../services/api';

// Tableau de bord administrateur connecte aux routes /admin
export default function AdminDashboard() {
  const [sante, setSante] = useState(null);
  const [chargementSante, setChargementSante] = useState(true);
  const [erreurAdmin, setErreurAdmin] = useState('');
  const [rafraichir, setRafraichir] = useState(0);

  const [pipelineEnCours, setPipelineEnCours] = useState(false);
  const [retourPipeline, setRetourPipeline] = useState(null);

  // Charge l'etat du systeme au demarrage et quand on clique Actualiser
  useEffect(() => {
    let annule = false;

    async function lireSante() {
      try {
        const donnees = await requeteApi('/admin/health');
        if (!annule) {
          setSante(donnees);
          setErreurAdmin('');
        }
      } catch (err) {
        if (!annule) {
          setErreurAdmin(
            err.status === 404
              ? "Les routes /admin ne sont pas encore disponibles sur ce serveur."
              : err.message || "Impossible de lire l'état du système.",
          );
        }
      } finally {
        if (!annule) setChargementSante(false);
      }
    }

    lireSante();
    return () => {
      annule = true;
    };
  }, [rafraichir]);

  // Lance le pipeline Python et mesure le temps de reponse
  const lancerPipeline = async () => {
    setPipelineEnCours(true);
    setRetourPipeline(null);
    const debut = Date.now();

    try {
      const rep = await requeteApi('/admin/pipeline/run', { method: 'POST' });
      const dureeMs = rep?.durationMs ?? Date.now() - debut;
      setRetourPipeline({
        succes: true,
        message: rep?.message || 'Pipeline ETL lancé avec succès.',
        dureeMs,
      });
      setRafraichir((n) => n + 1);
    } catch (err) {
      setRetourPipeline({
        succes: false,
        message: err.message || 'Échec du lancement du pipeline ETL.',
        dureeMs: Date.now() - debut,
      });
    } finally {
      setPipelineEnCours(false);
    }
  };

  const dbConnectee = sante?.database?.status === 'connected';
  const texteStatutDb = chargementSante
    ? 'Vérification...'
    : sante?.database
      ? `${dbConnectee ? '🟢 Connecté' : '🔴 Déconnecté'} (${sante.database.latencyMs ?? '—'} ms)`
      : 'Non disponible';

  const dernierLancement = sante?.pipeline?.latestRun
    ? new Date(sante.pipeline.latestRun).toLocaleString('fr-CA')
    : sante?.pipeline?.status || 'Aucun lancement enregistré';

  const nbBronze =
    sante?.bronzeObservations !== null && sante?.bronzeObservations !== undefined
      ? `${Number(sante.bronzeObservations).toLocaleString('fr-CA')} documents`
      : 'Non disponible';

  return (
    <div className="admin-container">
      <div className="section-header">
        <h2>Panneau d&apos;administration</h2>
        <button
          className="tab-btn"
          onClick={() => {
            setChargementSante(true);
            setRafraichir((n) => n + 1);
          }}
          disabled={chargementSante}
        >
          {chargementSante ? 'Actualisation...' : 'Actualiser'}
        </button>
      </div>

      {erreurAdmin && <p className="etat-vide">{erreurAdmin}</p>}

      <div className="admin-metrics">
        <div className="metric-box">
          <p>Statut MongoDB</p>
          <span className={dbConnectee ? 'badge-online' : 'badge-offline'}>
            {texteStatutDb}
          </span>
        </div>
        <div className="metric-box">
          <p>Dernière exécution ETL</p>
          <span>📅 {dernierLancement}</span>
        </div>
        <div className="metric-box">
          <p>Couche Bronze (MongoDB)</p>
          <span>📦 {nbBronze}</span>
        </div>
      </div>

      <div className="admin-actions">
        <h3>Gestion du Pipeline ETL</h3>
        <p>Déclenche le nettoyage Silver et les calculs statistiques Gold :</p>
        <button
          onClick={lancerPipeline}
          disabled={pipelineEnCours}
          className="btn-primary"
        >
          {pipelineEnCours ? 'Exécution en cours...' : '▶ Lancer le pipeline ETL (Python)'}
        </button>

        {retourPipeline && (
          <p className={retourPipeline.succes ? 'retour-ok' : 'erreur-bandeau'}>
            {retourPipeline.succes ? 'Succès' : 'Échec'} : {retourPipeline.message} (durée :{' '}
            {retourPipeline.dureeMs} ms)
          </p>
        )}
      </div>

      <div className="admin-charts-grid">
        <GraphiqueChart
          titre="Latence MongoDB (ms)"
          type="bar"
          labels={['MongoDB']}
          datasets={[{ label: 'Latence (ms)', data: [Number(sante?.database?.latencyMs || 0)] }]}
        />
        <GraphiqueChart
          titre="Durée du dernier lancement ETL (ms)"
          type="bar"
          labels={['Pipeline ETL']}
          datasets={[{ label: 'Durée (ms)', data: [Number(retourPipeline?.dureeMs || 0)] }]}
        />
        <GraphiqueChart
          titre="Volume couche Bronze"
          type="bar"
          labels={['bronze_trips']}
          datasets={[{ label: 'Documents', data: [Number(sante?.bronzeObservations || 0)] }]}
        />
      </div>
    </div>
  );
}
