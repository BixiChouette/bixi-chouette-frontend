import { useEffect, useState } from 'react';
import { requeteApi } from '../services/api';

// Tableau pagine des trajets nettoyes (couche Silver)
export default function TableauObservations({ startDate, endDate, onJetonExpire }) {
  const [observations, setObservations] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [chargement, setChargement] = useState(false);
  const [messageErreur, setMessageErreur] = useState('');

  useEffect(() => {
    let annule = false;

    async function chargerObservations() {
      setChargement(true);
      setMessageErreur('');

      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: '10',
        });
        if (startDate) params.set('startDate', startDate);
        if (endDate) params.set('endDate', endDate);

        const res = await requeteApi(
          `/observations?${params.toString()}`,
          {},
          onJetonExpire,
        );

        if (annule) return;

        // On gere les differents formats simples que le backend peut renvoyer
        const liste = Array.isArray(res) ? res : res?.data || res?.items || [];
        const meta = res?.meta || res || {};

        setObservations(liste);
        setTotal(Number(meta.total ?? liste.length));
        setTotalPages(Math.max(1, Number(meta.totalPages ?? 1)));
      } catch (err) {
        if (annule) return;
        if (err.status === 404) {
          setMessageErreur(
            "La route /observations n'est pas encore disponible sur le serveur.",
          );
        } else {
          setMessageErreur(err.message || 'Erreur lors du chargement des trajets.');
        }
        setObservations([]);
      } finally {
        if (!annule) {
          setChargement(false);
        }
      }
    }

    chargerObservations();

    return () => {
      annule = true;
    };
  }, [page, startDate, endDate, onJetonExpire]);

  return (
    <div className="table-card">
      <div className="table-header">
        <h3>Liste des trajets (Couche Silver)</h3>
        <span className="table-count">{total.toLocaleString('fr-CA')} trajet(s)</span>
      </div>

      {chargement && <p className="etat-info">Chargement des observations...</p>}
      {!chargement && messageErreur && <p className="etat-vide">{messageErreur}</p>}

      {!chargement && !messageErreur && observations.length === 0 && (
        <p className="etat-vide">Aucun trajet trouvé pour cette recherche.</p>
      )}

      {!chargement && !messageErreur && observations.length > 0 && (
        <>
          <div className="table-wrapper">
            <table className="obs-table">
              <thead>
                <tr>
                  <th>Station départ</th>
                  <th>Arrondissement</th>
                  <th>Station arrivée</th>
                  <th>Début</th>
                  <th>Durée</th>
                </tr>
              </thead>
              <tbody>
                {observations.map((trajet, idx) => (
                  <tr key={trajet._id || trajet.id || idx}>
                    <td>{trajet.start_station}</td>
                    <td>{trajet.start_arrondissement || 'Non spécifié'}</td>
                    <td>{trajet.end_station}</td>
                    <td>
                      {trajet.start_time
                        ? new Date(trajet.start_time).toLocaleString('fr-CA')
                        : '—'}
                    </td>
                    <td>
                      {trajet.duration !== undefined
                        ? `${Math.round(trajet.duration / 60)} min`
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pagination-bar">
            <button
              className="tab-btn"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Précédent
            </button>
            <span>
              Page {page} sur {totalPages}
            </span>
            <button
              className="tab-btn"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Suivant
            </button>
          </div>
        </>
      )}
    </div>
  );
}
