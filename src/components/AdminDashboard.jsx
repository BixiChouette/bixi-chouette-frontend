import { useEffect, useState } from 'react';
import GraphiqueChart from './GraphiqueChart';
import { requeteApi } from '../services/api';

function lireMessageAdmin(err) {
  if (err.status === 404) {
    return "Les routes /admin ne sont pas encore disponibles sur ce serveur.";
  }
  return err.message || "Impossible de lire l'état du système.";
}

// Tableau de bord administrateur connecte aux routes /admin
export default function AdminDashboard({ onSessionExpiree }) {
  const [sante, setSante] = useState(null);
  const [chargementSante, setChargementSante] = useState(true);
  const [erreurAdmin, setErreurAdmin] = useState('');

  const [pipelineEnCours, setPipelineEnCours] = useState(false);
  const [retourPipeline, setRetourPipeline] = useState(null);

  // Fonction simple pour lire GET /admin/health (utilisee au clic et apres un run)
  async function chargerSante() {
    setChargementSante(true);
    setErreurAdmin('');

    try {
      const donnees = await requeteApi('/admin/health');
      setSante(donnees);
    } catch (err) {
      if (err.status === 401 || !localStorage.getItem('token')) {
        if (onSessionExpiree) onSessionExpiree();
        return;
      }
      setErreurAdmin(lireMessageAdmin(err));
    } finally {
      setChargementSante(false);
    }
  }

  // Charge l'etat du systeme au premier affichage
  useEffect(() => {
    requeteApi('/admin/health')
      .then((donnees) => {
        setSante(donnees);
        setErreurAdmin('');
      })
      .catch((err) => {
        if (err.status === 401 || !localStorage.getItem('token')) {
          if (onSessionExpiree) onSessionExpiree();
          return;
        }
        setErreurAdmin(lireMessageAdmin(err));
      })
      .finally(() => setChargementSante(false));
  }, [onSessionExpiree]);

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
      await chargerSante();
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

  // Preparation simple des 3 textes a afficher
  const dbConnectee = sante?.database?.status === 'connected';
  let texteStatutDb = 'Non disponible';
  if (chargementSante) {
    texteStatutDb = 'Vérification...';
  } else if (sante?.database) {
    const icone = dbConnectee ? '🟢 Connecté' : '🔴 Déconnecté';
    const latence = sante.database.latencyMs ?? '—';
    texteStatutDb = `${icone} (${latence} ms)`;
  }

  let dernierLancement = 'Aucun lancement enregistré';
  if (sante?.pipeline?.latestRun) {
    dernierLancement = new Date(sante.pipeline.latestRun).toLocaleString('fr-CA');
  } else if (sante?.pipeline?.status === 'unavailable') {
    dernierLancement = 'Non disponible';
  } else if (sante?.pipeline?.status) {
    dernierLancement = sante.pipeline.status;
  }

  let nbBronze = 'Non disponible';
  if (sante?.bronzeObservations !== null && sante?.bronzeObservations !== undefined) {
    nbBronze = `${Number(sante.bronzeObservations).toLocaleString('fr-CA')} documents`;
  }

  // Normalise recentErrorLogs qu'il soit null, texte ou tableau
  let logsErreur = [];
  if (Array.isArray(sante?.pipeline?.recentErrorLogs)) {
    logsErreur = sante.pipeline.recentErrorLogs;
  } else if (sante?.pipeline?.recentErrorLogs) {
    logsErreur = [sante.pipeline.recentErrorLogs];
  }

  return (
    <div className="admin-container">
      <div className="section-header">
        <h2>Panneau d&apos;administration</h2>
        <button className="tab-btn" onClick={chargerSante} disabled={chargementSante}>
          {chargementSante ? 'Actualisation...' : 'Actualiser'}
        </button>
      </div>

      {erreurAdmin && <p className="erreur-bandeau">{erreurAdmin}</p>}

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

      <div className="metric-box admin-logs">
        <p>Derniers logs d&apos;erreur ETL</p>
        {logsErreur.length === 0 ? (
          <span className="etat-vide">Aucune erreur récente</span>
        ) : (
          <ul>
            {logsErreur.map((log, idx) => (
              <li key={idx}>{typeof log === 'string' ? log : JSON.stringify(log)}</li>
            ))}
          </ul>
        )}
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
