import { useCallback, useEffect, useState } from 'react';
import GraphiqueChart from './GraphiqueChart';
import { requeteApi } from '../services/api';

// Tableau de bord administrateur connecte aux routes /admin
export default function AdminDashboard({ onJetonExpire, nbGraphiquesGold = 0 }) {
  const [sante, setSante] = useState(null);
  const [chargementSante, setChargementSante] = useState(true);
  const [erreurAdmin, setErreurAdmin] = useState('');

  const [pipelineEnCours, setPipelineEnCours] = useState(false);
  const [retourPipeline, setRetourPipeline] = useState(null);

  // Petit historique de la session pour les 3 graphiques techniques
  const [historiqueLatence, setHistoriqueLatence] = useState([]);
  const [historiqueRuns, setHistoriqueRuns] = useState([]);

  const appliquerReponseSante = useCallback((donnees) => {
    setSante(donnees);
    const latence = donnees?.database?.latencyMs;
    if (latence !== null && latence !== undefined) {
      const heure = new Date().toLocaleTimeString('fr-CA');
      setHistoriqueLatence((prev) => [...prev.slice(-7), { heure, latence }]);
    }
  }, []);

  const chargerSante = useCallback(async () => {
    setChargementSante(true);
    setErreurAdmin('');

    try {
      const donnees = await requeteApi('/admin/health', {}, onJetonExpire);
      appliquerReponseSante(donnees);
    } catch (err) {
      if (err.status === 404) {
        setErreurAdmin(
          "Les routes /admin ne sont pas encore disponibles sur ce serveur.",
        );
      } else {
        setErreurAdmin(err.message || "Impossible de lire l'état du système.");
      }
    } finally {
      setChargementSante(false);
    }
  }, [onJetonExpire, appliquerReponseSante]);

  useEffect(() => {
    let annule = false;

    async function chargerAuDemarrage() {
      try {
        const donnees = await requeteApi('/admin/health', {}, onJetonExpire);
        if (!annule) {
          appliquerReponseSante(donnees);
        }
      } catch (err) {
        if (!annule) {
          if (err.status === 404) {
            setErreurAdmin(
              "Les routes /admin ne sont pas encore disponibles sur ce serveur.",
            );
          } else {
            setErreurAdmin(err.message || "Impossible de lire l'état du système.");
          }
        }
      } finally {
        if (!annule) {
          setChargementSante(false);
        }
      }
    }

    chargerAuDemarrage();

    return () => {
      annule = true;
    };
  }, [onJetonExpire, appliquerReponseSante]);

  // Lance le pipeline Python cote serveur et mesure le temps de reponse
  const lancerPipeline = async () => {
    setPipelineEnCours(true);
    setRetourPipeline(null);
    const debut = Date.now();

    try {
      const rep = await requeteApi(
        '/admin/pipeline/run',
        { method: 'POST' },
        onJetonExpire,
      );
      const dureeMs = rep?.durationMs ?? Date.now() - debut;
      const heure = new Date().toLocaleTimeString('fr-CA');

      setRetourPipeline({
        succes: true,
        message: rep?.message || 'Pipeline ETL lancé avec succès.',
        dureeMs,
      });
      setHistoriqueRuns((prev) => [...prev.slice(-7), { heure, dureeMs, ok: 1 }]);
      await chargerSante();
    } catch (err) {
      const dureeMs = Date.now() - debut;
      const heure = new Date().toLocaleTimeString('fr-CA');

      setRetourPipeline({
        succes: false,
        message: err.message || 'Échec du lancement du pipeline ETL.',
        dureeMs,
      });
      setHistoriqueRuns((prev) => [...prev.slice(-7), { heure, dureeMs, ok: 0 }]);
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
        <button className="tab-btn" onClick={chargerSante} disabled={chargementSante}>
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
          type="line"
          labels={historiqueLatence.map((h) => h.heure)}
          datasets={[
            {
              label: 'Latence (ms)',
              data: historiqueLatence.map((h) => h.latence),
            },
          ]}
        />

        <GraphiqueChart
          titre="Temps de réponse ETL (ms)"
          type="bar"
          labels={historiqueRuns.map((r) => r.heure)}
          datasets={[
            {
              label: 'Durée (ms)',
              data: historiqueRuns.map((r) => r.dureeMs),
            },
          ]}
        />

        <GraphiqueChart
          titre="État des couches disponibles"
          type="bar"
          labels={['Bronze (docs)', 'Graphiques Gold']}
          datasets={[
            {
              label: 'Quantité',
              data: [Number(sante?.bronzeObservations || 0), nbGraphiquesGold],
            },
          ]}
        />
      </div>
    </div>
  );
}
