import { useEffect, useState } from 'react';
import { requeteApi } from '../services/api';

// Tableau pagine des trajets nettoyes (couche Silver)
export default function TableauObservations({ startDate, endDate, onSessionExpiree }) {
  const [observations, setObservations] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [chargement, setChargement] = useState(false);
  const [messageErreur, setMessageErreur] = useState('');

  // Champs de recherche du tableau (arrondissement et stations)
  const [arrondissement, setArrondissement] = useState('');
  const [stationDepart, setStationDepart] = useState('');
  const [stationArrivee, setStationArrivee] = useState('');
  const [filtresTableau, setFiltresTableau] = useState({
    start_arrondissement: '',
    start_station: '',
    end_station: '',
  });

  // Charge une page de trajets chaque fois que la page ou les filtres changent
  useEffect(() => {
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
        if (filtresTableau.start_arrondissement) {
          params.set('start_arrondissement', filtresTableau.start_arrondissement);
        }
        if (filtresTableau.start_station) {
          params.set('start_station', filtresTableau.start_station);
        }
        if (filtresTableau.end_station) {
          params.set('end_station', filtresTableau.end_station);
        }

        const res = await requeteApi(`/observations?${params.toString()}`);

        let liste = [];
        if (Array.isArray(res)) {
          liste = res;
        } else if (res?.data) {
          liste = res.data;
        } else if (res?.items) {
          liste = res.items;
        }

        // Le backend renvoie les infos dans res.pagination (avec totalItems)
        const infosPage = res?.pagination || res?.meta || res || {};
        setObservations(liste);
        setTotal(Number(infosPage.totalItems ?? infosPage.total ?? liste.length));
        setTotalPages(Math.max(1, Number(infosPage.totalPages ?? 1)));
      } catch (err) {
        if (err.status === 401 || !localStorage.getItem('token')) {
          if (onSessionExpiree) onSessionExpiree();
          return;
        }
        if (err.status === 404) {
          setMessageErreur("La route /observations n'est pas encore disponible sur le serveur.");
        } else {
          setMessageErreur(err.message || 'Erreur lors du chargement des trajets.');
        }
        setObservations([]);
        setTotal(0);
        setTotalPages(1);
      } finally {
        setChargement(false);
      }
    }

    chargerObservations();
  }, [page, startDate, endDate, filtresTableau, onSessionExpiree]);

  const rechercherObservations = (e) => {
    e.preventDefault();
    setPage(1);
    setFiltresTableau({
      start_arrondissement: arrondissement.trim(),
      start_station: stationDepart.trim(),
      end_station: stationArrivee.trim(),
    });
  };

  const reinitialiserTableau = () => {
    setArrondissement('');
    setStationDepart('');
    setStationArrivee('');
    setPage(1);
    setFiltresTableau({
      start_arrondissement: '',
      start_station: '',
      end_station: '',
    });
  };

  return (
    <div className="table-card">
      <div className="table-header">
        <h3>Liste des trajets (Couche Silver)</h3>
        <span className="table-count">{total.toLocaleString('fr-CA')} trajet(s)</span>
      </div>

      {/* Filtres simples du tableau (arrondissement et stations) */}
      <form className="filtres-bar" onSubmit={rechercherObservations}>
        <div className="filtre-champ">
          <label htmlFor="startArrondissement">Arrondissement</label>
          <input
            id="startArrondissement"
            type="text"
            placeholder="Ex: Le Plateau-Mont-Royal"
            value={arrondissement}
            onChange={(e) => setArrondissement(e.target.value)}
          />
        </div>
        <div className="filtre-champ">
          <label htmlFor="startStation">Station départ</label>
          <input
            id="startStation"
            type="text"
            placeholder="Nom de station"
            value={stationDepart}
            onChange={(e) => setStationDepart(e.target.value)}
          />
        </div>
        <div className="filtre-champ">
          <label htmlFor="endStation">Station arrivée</label>
          <input
            id="endStation"
            type="text"
            placeholder="Nom de station"
            value={stationArrivee}
            onChange={(e) => setStationArrivee(e.target.value)}
          />
        </div>
        <div className="filtres-actions">
          <button type="submit" className="btn-filtre">
            Rechercher
          </button>
          <button type="button" className="tab-btn" onClick={reinitialiserTableau}>
            Effacer
          </button>
        </div>
      </form>

      {chargement && <p className="etat-info">Chargement des observations...</p>}
      {!chargement && messageErreur && <p className="erreur-bandeau">{messageErreur}</p>}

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
