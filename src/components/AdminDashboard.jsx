import { useEffect, useRef, useState } from 'react';
import GraphiqueChart from './GraphiqueChart';
import { requeteApi } from '../services/api';
import { requeteApiPipeline } from '../services/etl';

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
  const estMonteRef = useRef(true);

  useEffect(() => {
    estMonteRef.current = true;
    return () => {
      estMonteRef.current = false;
    };
  }, []);

  // Fonction simple pour lire GET /admin/health (utilisee au clic et apres un run)
  async function chargerSante() {
    setChargementSante(true);
    setErreurAdmin('');

    try {
      const donnees = await requeteApi('/admin/health');
      if (estMonteRef.current) {
        setSante(donnees);
      }
    } catch (err) {
      if (err.status === 401 || !localStorage.getItem('token')) {
        if (onSessionExpiree) onSessionExpiree();
        return;
      }
      if (estMonteRef.current) {
        setErreurAdmin(lireMessageAdmin(err));
      }
    } finally {
      if (estMonteRef.current) {
        setChargementSante(false);
      }
    }
  }

  // Charge l'etat du systeme au premier affichage
  useEffect(() => {
    requeteApi('/admin/health')
      .then((donnees) => {
        if (estMonteRef.current) {
          setSante(donnees);
          setErreurAdmin('');
        }
      })
      .catch((err) => {
        if (err.status === 401 || !localStorage.getItem('token')) {
          if (onSessionExpiree) onSessionExpiree();
          return;
        }
        if (estMonteRef.current) {
          setErreurAdmin(lireMessageAdmin(err));
        }
      })
      .finally(() => {
        if (estMonteRef.current) {
          setChargementSante(false);
        }
      });
  }, [onSessionExpiree]);

  // Interroge GET /admin/pipeline/runs/:id jusqu'a la fin de l'execution
  const attendreFinPipeline = async (runId) => {
    while (estMonteRef.current) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      if (!estMonteRef.current) return null;

      const etat = await requeteApi(`/admin/pipeline/runs/${runId}`);
      if (etat?.status !== 'running') {
        return etat;
      }
    }
    return null;
  };

  // Lance le pipeline Python via POST /admin/pipeline/run et suit son avancement
  const lancerPipeline = async () => {
    setPipelineEnCours(true);
    setRetourPipeline(null);
    const debut = Date.now();

    try {
      const rep = await requeteApiPipeline({ method: 'POST' });
      const finalRun =
        rep?._id && rep?.status === 'running'
          ? await attendreFinPipeline(rep._id)
          : rep;

      if (!estMonteRef.current) return;

      const dureeMs = finalRun?.durationMs ?? Date.now() - debut;
      if (finalRun?.status === 'failed') {
        setRetourPipeline({
          succes: false,
          message: finalRun.error || 'Échec du pipeline ETL.',
          dureeMs,
        });
      } else {
        const res = finalRun?.result;
        const details =
          res && typeof res === 'object'
            ? ` (Bronze : ${res.bronze ?? 0}, Silver : ${res.silver ?? 0}, Gold : ${res.gold ?? 0})`
            : '';
        setRetourPipeline({
          succes: true,
          message: details
            ? `Pipeline ETL exécuté avec succès${details}.`
            : finalRun?.message || 'Pipeline ETL exécuté avec succès.',
          dureeMs,
        });
      }
      await chargerSante();
    } catch (err) {
      if (err.status === 401 || !localStorage.getItem('token')) {
        if (onSessionExpiree) onSessionExpiree();
        return;
      }
      if (estMonteRef.current) {
        setRetourPipeline({
          succes: false,
          message: err.message || 'Échec du lancement du pipeline ETL.',
          dureeMs: Date.now() - debut,
        });
      }
    } finally {
      if (estMonteRef.current) {
        setPipelineEnCours(false);
      }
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
  } else if (sante?.pipeline?.status === 'idle') {
    dernierLancement = 'Aucun lancement enregistré';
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
          datasets={[
            {
              label: 'Durée (ms)',
              data: [Number(retourPipeline?.dureeMs ?? sante?.pipeline?.latestDurationMs ?? 0)],
            },
          ]}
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
