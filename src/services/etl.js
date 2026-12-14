export const URL_API_ETL = import.meta.env.VITE_API_URL_ETL || 'http://localhost:3000/api/v1';

console.log(URL_API_ETL);


export async function requeteApiPipeline(options = {}) {
  const token = localStorage.getItem('token');

  const entetes = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    entetes.Authorization = `Bearer ${token}`;
  }

  const reponse = await fetch(`${URL_API_ETL}/admin/pipeline/run`, {
    ...options,
    headers: entetes,
  });

  let donnees = null;
  const typeContenu = reponse.headers.get('content-type') || '';
  if (typeContenu.includes('application/json')) {
    donnees = await reponse.json();
  }

  if (reponse.status === 401 && chemin !== '/auth/login') {
    localStorage.removeItem('token');
    throw new Error('Votre session a expiré. Veuillez vous reconnecter.');
  }

  if (!reponse.ok) {
    let msg = `Erreur serveur (${reponse.status})`;
    if (Array.isArray(donnees?.message)) {
      msg = donnees.message.join(', ');
    } else if (donnees?.message) {
      msg = donnees.message;
    }

    const erreur = new Error(msg);
    erreur.status = reponse.status;
    throw erreur;
  }

  return donnees;
}